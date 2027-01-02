/**
 * Single shared source of truth for Cinema level unlocking, ordering, and numbering.
 * Used identically by both client UI (src/utils/sceneTypingLogic.ts)
 * and server API (server/sceneTypingHelpers.ts).
 */

export const CINEMA_UNLOCK_THRESHOLD = 70;

export type UnlockReason =
  | 'open'
  | 'already_unlocked'
  | 'stars_unlocked'
  | 'attempts_unlocked'
  | 'need_more_tries'
  | 'need_star';

export interface UnlockEvaluation {
  unlocked: boolean;
  remainingTries: number;
  reason: UnlockReason;
  message: string;
}

export interface CinemaChainLevel {
  id: string;
  title: string;
  orderIndex?: number;
  unlockThreshold?: number;
}

export interface CinemaChainProgress {
  bestAccuracy?: number;
  expertBestAccuracy?: number;
  bestScore?: number;
  expertBestScore?: number;
  stars?: number;
  expertStars?: number;
  attemptsCount?: number;
  unlocked?: boolean;
}

export function computeCinemaStars(
  accuracy: number,
  unlockThreshold = CINEMA_UNLOCK_THRESHOLD
): 0 | 1 | 2 | 3 {
  const safeAcc = Math.max(0, Math.min(100, Number(accuracy || 0)));
  if (safeAcc >= 92) return 3;
  if (safeAcc >= 82) return 2;
  if (safeAcc >= unlockThreshold) return 1;
  return 0;
}

/**
 * Exact Cinema unlock rule:
 * - Level 1 (first in chain) is always open.
 * - Any level already earned/unlocked stays open permanently (never re-locked).
 * - 2 or 3 stars on the immediately preceding level opens the next level immediately.
 * - 1 star opens the next level after 3 completed attempts (>= 3).
 * - 0 stars never opens the next level.
 */
export function evaluateUnlockFromPrevious(params: {
  prevTitle: string;
  prevStars: number;
  prevAttemptsCount: number;
  alreadyUnlocked?: boolean;
}): UnlockEvaluation {
  if (params.alreadyUnlocked) {
    return {
      unlocked: true,
      remainingTries: 0,
      reason: 'already_unlocked',
      message: '',
    };
  }
  const stars = Math.max(0, Math.min(3, Math.floor(Number(params.prevStars || 0))));
  const attempts = Math.max(0, Math.floor(Number(params.prevAttemptsCount || 0)));

  if (stars >= 2) {
    return {
      unlocked: true,
      remainingTries: 0,
      reason: 'stars_unlocked',
      message: '',
    };
  }

  if (stars === 1) {
    if (attempts >= 3) {
      return {
        unlocked: true,
        remainingTries: 0,
        reason: 'attempts_unlocked',
        message: '',
      };
    }
    const remaining = 3 - attempts;
    const tryWord = remaining === 1 ? 'try' : 'tries';
    return {
      unlocked: false,
      remainingTries: remaining,
      reason: 'need_more_tries',
      message: `Complete ${params.prevTitle} with 2+ stars, or finish ${remaining} more ${tryWord} (${attempts}/3 done)`,
    };
  }

  return {
    unlocked: false,
    remainingTries: 3,
    reason: 'need_star',
    message: `Earn 2+ stars on ${params.prevTitle}, or 1 star across 3 completed tries`,
  };
}

/**
 * Merge a newly completed attempt into an existing progress record.
 * Guarantees a lower score NEVER overwrites a higher score or higher star count.
 */
export function mergeBestProgress(
  prev: CinemaChainProgress | undefined,
  next: { accuracy: number; score: number; stars: number; isHarderMode: boolean }
): {
  bestAccuracy: number;
  bestScore: number;
  stars: number;
  expertBestAccuracy: number;
  expertBestScore: number;
  expertStars: number;
  attemptsCount: number;
  combinedStars: number;
} {
  const bestAccuracy = Math.max(Number(prev?.bestAccuracy || 0), Math.max(0, next.accuracy));
  const bestScore = next.isHarderMode
    ? Number(prev?.bestScore || 0)
    : Math.max(Number(prev?.bestScore || 0), Math.max(0, next.score));
  const stars = next.isHarderMode
    ? Number(prev?.stars || 0)
    : Math.max(Number(prev?.stars || 0), Math.max(0, Math.min(3, next.stars)));
  const expertBestAccuracy = next.isHarderMode
    ? Math.max(Number(prev?.expertBestAccuracy || 0), Math.max(0, next.accuracy))
    : Number(prev?.expertBestAccuracy || 0);
  const expertBestScore = next.isHarderMode
    ? Math.max(Number(prev?.expertBestScore || 0), Math.max(0, next.score))
    : Number(prev?.expertBestScore || 0);
  const expertStars = next.isHarderMode
    ? Math.max(Number(prev?.expertStars || 0), Math.max(0, Math.min(3, next.stars)))
    : Number(prev?.expertStars || 0);
  const attemptsCount = Math.max(0, Number(prev?.attemptsCount || 0)) + 1;
  return {
    bestAccuracy,
    bestScore,
    stars,
    expertBestAccuracy,
    expertBestScore,
    expertStars,
    attemptsCount,
    combinedStars: Math.max(stars, expertStars),
  };
}

/**
 * Evaluate lock state for a level inside an ordered chain.
 * Uses the exact same rule on both client and server:
 * - No later level can open while an earlier level is locked UNLESS already earned.
 */
export function evaluateLevelLockInChain(params: {
  levelId: string;
  orderedLevels: CinemaChainLevel[];
  getProgress: (levelId: string) => CinemaChainProgress | undefined;
  persistedUnlockedIds?: Set<string>;
}): UnlockEvaluation & { requiredTitle: string } {
  const idx = params.orderedLevels.findIndex((l) => l.id === params.levelId);
  if (idx <= 0) {
    return {
      unlocked: true,
      requiredTitle: '',
      remainingTries: 0,
      reason: 'open',
      message: '',
    };
  }

  const selfProg = params.getProgress(params.levelId);
  const alreadyUnlocked =
    Boolean(selfProg?.unlocked) || Boolean(params.persistedUnlockedIds?.has(params.levelId));
  if (alreadyUnlocked) {
    return {
      unlocked: true,
      requiredTitle: '',
      remainingTries: 0,
      reason: 'already_unlocked',
      message: '',
    };
  }

  const prev = params.orderedLevels[idx - 1];
  const prevLock = evaluateLevelLockInChain({
    levelId: prev.id,
    orderedLevels: params.orderedLevels,
    getProgress: params.getProgress,
    persistedUnlockedIds: params.persistedUnlockedIds,
  });

  // Never allow skipping over a locked earlier level unless already earned
  if (!prevLock.unlocked) {
    return {
      unlocked: false,
      requiredTitle: prev.title,
      remainingTries: 3,
      reason: 'need_star',
      message: `Unlock ${prev.title} first`,
    };
  }

  const prevProg = params.getProgress(prev.id);
  const prevStars = Math.max(Number(prevProg?.stars || 0), Number(prevProg?.expertStars || 0));
  const prevAttempts = Number(prevProg?.attemptsCount || 0);
  const evalRes = evaluateUnlockFromPrevious({
    prevTitle: prev.title,
    prevStars,
    prevAttemptsCount: prevAttempts,
    alreadyUnlocked: false,
  });

  return {
    ...evalRes,
    requiredTitle: evalRes.unlocked ? '' : prev.title,
  };
}

/** Canonical display number (#01, #02, ...) based on the full ordered chain. */
export function formatCinemaLevelNumber(orderedIndex: number): string {
  return String(Math.max(0, orderedIndex) + 1).padStart(2, '0');
}

/** Return the single "UP NEXT" unlocked level ID that has not yet earned 2+ stars, or null when all are mastered. */
export function findNextUpLevelId(params: {
  orderedLevels: CinemaChainLevel[];
  getProgress: (levelId: string) => CinemaChainProgress | undefined;
  persistedUnlockedIds?: Set<string>;
  isAdmin?: boolean;
}): string | null {
  for (const lvl of params.orderedLevels) {
    const lock = params.isAdmin
      ? { unlocked: true }
      : evaluateLevelLockInChain({
          levelId: lvl.id,
          orderedLevels: params.orderedLevels,
          getProgress: params.getProgress,
          persistedUnlockedIds: params.persistedUnlockedIds,
        });
    if (!lock.unlocked) continue;
    const prog = params.getProgress(lvl.id);
    const stars = Math.max(Number(prog?.stars || 0), Number(prog?.expertStars || 0));
    if (stars < 2) return lvl.id;
  }
  return null;
}
