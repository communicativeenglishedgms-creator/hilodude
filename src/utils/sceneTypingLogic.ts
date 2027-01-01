import type {
  SceneAttemptRecord,
  SceneLevel,
  SceneLine,
  ScenePlayMode,
  SceneProgressCardSummary,
  SceneProgressRecord,
} from '@/src/types/sceneTyping';

export const UNLOCK_ACCURACY_THRESHOLD = 70;

export const PRAISE_WORDS = [
  'Brilliant',
  'Superb',
  'Nailed it',
  'Spot on',
  'Sharp ear',
  'Bravo',
  'Outstanding',
  'Clean catch',
  'Right on cue',
  'Crisp listening',
  'Smooth typing',
] as const;

export function pickPraiseWord(combo: number, seed = 0): string {
  const idx = Math.abs(combo * 3 + seed) % PRAISE_WORDS.length;
  return PRAISE_WORDS[idx];
}

export type CanonicalCinemaMode = 'fill_blanks' | 'full_hints' | 'listen_type';

export const CINEMA_XP_MULTIPLIERS: Record<CanonicalCinemaMode, number> = {
  fill_blanks: 1,
  full_hints: 1.5,
  listen_type: 2,
};

export function normalizeCinemaModeKey(raw?: string | null): CanonicalCinemaMode {
  const v = String(raw || '').trim().toLowerCase();
  if (v === 'listen_type' || v === 'listen' || v === 'challenge' || v === 'expert') return 'listen_type';
  if (v === 'full_hints' || v === 'hints' || v === 'full_line') return 'full_hints';
  return 'fill_blanks';
}

export interface ServerCinemaXpResult {
  xpEarned: number;
  multiplier: number;
  xpAlreadyClaimed: boolean;
  xpNote: string;
}

/**
 * Pure server-side XP computation for Cinema modes:
 * - Multipliers: fill_blanks ×1, full_hints ×1.5, listen_type ×2
 * - Anti-farming: full XP awarded ONLY on the first clear (>= unlockThreshold) of (levelId, mode).
 * - Replays only earn a small improvement bonus if beating previous best accuracy by >= 5 points.
 * - Rejects impossible/empty payloads (totalChars < 3 -> 0 XP).
 */
export function computeServerCinemaXp(params: {
  mode: string;
  accuracy: number;
  stars: number;
  maxCombo: number;
  totalChars: number;
  unlockThreshold?: number;
  priorClearedForMode: boolean;
  priorBestAccuracyForMode: number;
  priorAttemptsForMode: number;
}): ServerCinemaXpResult {
  const canonical = normalizeCinemaModeKey(params.mode);
  const multiplier = CINEMA_XP_MULTIPLIERS[canonical];
  const threshold = params.unlockThreshold || UNLOCK_ACCURACY_THRESHOLD;
  const accuracy = Math.max(0, Math.min(100, Math.round(Number(params.accuracy || 0))));
  const totalChars = Math.max(0, Math.round(Number(params.totalChars || 0)));
  const maxCombo = Math.max(0, Math.round(Number(params.maxCombo || 0)));
  const stars = Math.max(0, Math.min(3, Math.round(Number(params.stars || 0))));

  if (totalChars < 3) {
    return { xpEarned: 0, multiplier, xpAlreadyClaimed: false, xpNote: 'Complete the line to earn XP.' };
  }

  const cleared = accuracy >= threshold;
  const baseXp = Math.min(75, Math.max(10, Math.round(accuracy * 0.4 + stars * 8 + Math.min(12, maxCombo))));

  if (cleared) {
    if (!params.priorClearedForMode) {
      const xpEarned = Math.round(baseXp * multiplier);
      return {
        xpEarned,
        multiplier,
        xpAlreadyClaimed: false,
        xpNote: `First clear in ${canonical.replace('_', ' ')} (×${multiplier} XP)!`,
      };
    }
    const improvement = accuracy - Math.max(0, Number(params.priorBestAccuracyForMode || 0));
    if (improvement >= 5) {
      const xpEarned = Math.min(18, Math.max(3, Math.round(improvement * multiplier)));
      return {
        xpEarned,
        multiplier,
        xpAlreadyClaimed: false,
        xpNote: `New personal best (+${improvement}%) bonus XP.`,
      };
    }
    return {
      xpEarned: 0,
      multiplier,
      xpAlreadyClaimed: true,
      xpNote: 'XP already claimed for this mode — beat your best by 5%+ or try a harder mode!',
    };
  }

  // Not yet cleared: tiny one-time practice reward only on very first try (cannot be farmed)
  if (params.priorAttemptsForMode === 0) {
    return {
      xpEarned: 5,
      multiplier,
      xpAlreadyClaimed: false,
      xpNote: 'Warm-up practice XP — reach 70% to clear and unlock full XP.',
    };
  }
  return {
    xpEarned: 0,
    multiplier,
    xpAlreadyClaimed: true,
    xpNote: 'Reach 70% accuracy to clear and unlock this mode’s XP.',
  };
}

/**
 * Normalize text for fair dictation comparison:
 * - Convert curly/smart apostrophes & quotes to straight ASCII
 * - Ignore case and punctuation
 * - Collapse whitespace
 */
export function normalizeDictationText(input: string): string {
  return String(input || '')
    .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
    .replace(/[\u2013\u2014]/g, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Normalize a single word token into its typeable alphanumeric letters (keeping apostrophes optional). */
export function normalizeWordLetters(word: string): string {
  return String(word || '')
    .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/** Extract a real 11-char YouTube video ID from a URL or raw ID — returns '' if invalid. */
export function parseYouTubeVideoId(input: string): string {
  const raw = String(input || '').trim();
  if (!raw) return '';
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
  try {
    const u = new URL(raw);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = u.pathname.replace(/^\/+/, '').split('/')[0] || '';
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : '';
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const v = u.searchParams.get('v') || '';
      if (/^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = u.pathname.split('/').filter(Boolean);
      const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live');
      if (embedIdx >= 0 && parts[embedIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[embedIdx + 1])) {
        return parts[embedIdx + 1];
      }
    }
  } catch {
    return '';
  }
  return '';
}

export interface BlankToken {
  wordIndex: number;
  raw: string;
  clean: string;
  isBlank: boolean;
  prefixPunct: string;
  suffixPunct: string;
}

/** Split a dialogue line into letter-box tokens with blankPercent (25% -> 100%) applied deterministically. */
export function tokenizeLineForBlanks(
  line: Pick<SceneLine, 'text' | 'blankRatio' | 'blankWordIndices' | 'lineIndex'>,
  levelBlankPercent: number
): BlankToken[] {
  const words = String(line.text || '').trim().split(/\s+/).filter(Boolean);
  const ratio = Math.min(
    1,
    Math.max(0.25, typeof line.blankRatio === 'number' ? line.blankRatio : levelBlankPercent / 100)
  );

  const blankSet = new Set<number>();
  if (Array.isArray(line.blankWordIndices) && line.blankWordIndices.length > 0) {
    for (const idx of line.blankWordIndices) {
      if (idx >= 0 && idx < words.length) blankSet.add(idx);
    }
  } else if (ratio >= 0.99) {
    words.forEach((_, idx) => blankSet.add(idx));
  } else {
    const typeableIndices = words
      .map((w, idx) => ({ idx, clean: normalizeWordLetters(w) }))
      .filter((x) => x.clean.length > 0);
    const targetCount = Math.max(1, Math.round(typeableIndices.length * ratio));
    // Prefer content words slightly (longer words first, spread deterministically)
    const ranked = [...typeableIndices].sort((a, b) => {
      const scoreA = a.clean.length + ((a.idx + line.lineIndex) % 3) * 0.4;
      const scoreB = b.clean.length + ((b.idx + line.lineIndex) % 3) * 0.4;
      return scoreB - scoreA;
    });
    for (let i = 0; i < Math.min(targetCount, ranked.length); i++) {
      blankSet.add(ranked[i].idx);
    }
  }

  return words.map((raw, wordIndex) => {
    const prefixMatch = raw.match(/^[^a-zA-Z0-9]+/);
    const suffixMatch = raw.match(/[^a-zA-Z0-9]+$/);
    const prefixPunct = prefixMatch ? prefixMatch[0] : '';
    const suffixPunct = suffixMatch && suffixMatch[0].length < raw.length ? suffixMatch[0] : '';
    const clean = normalizeWordLetters(raw);
    return {
      wordIndex,
      raw,
      clean,
      isBlank: clean.length > 0 && blankSet.has(wordIndex),
      prefixPunct,
      suffixPunct,
    };
  });
}

export function computeStars(accuracy: number, unlockThreshold = UNLOCK_ACCURACY_THRESHOLD): 0 | 1 | 2 | 3 {
  if (accuracy >= 92) return 3;
  if (accuracy >= 82) return 2;
  if (accuracy >= unlockThreshold) return 1;
  return 0;
}

export function computeCharAccuracy(totalChars: number, wrongChars: number, hintsUsed: number, skippedChars: number): number {
  const denom = Math.max(1, totalChars + skippedChars);
  const penalties = wrongChars * 0.75 + hintsUsed * 1.2 + skippedChars;
  return Math.max(0, Math.min(100, Math.round(((denom - penalties) / denom) * 100)));
}

export function computeWpm(correctChars: number, activeTypingMs: number): number {
  const minutes = Math.max(1 / 60, activeTypingMs / 60_000);
  if (correctChars <= 0) return 0;
  return Math.min(220, Math.round(correctChars / 5 / minutes));
}

export function formatClockSec(sec: number): string {
  const safe = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Deterministic fixed-rule blank indices for a line (identical on replay, always >= 1 word). */
export function computeDeterministicBlanks(
  text: string,
  lineIndex: number,
  mode: ScenePlayMode
): number[] {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const ratio = mode === 'expert' ? 0.8 : 0.4;
  const typeable = words
    .map((w, idx) => ({ idx, clean: normalizeWordLetters(w) }))
    .filter((x) => x.clean.length > 0);
  if (!typeable.length) return [];
  const targetCount = Math.max(1, Math.min(typeable.length, Math.round(typeable.length * ratio)));
  const ranked = [...typeable].sort((a, b) => {
    const scoreA = a.clean.length + ((a.idx * 7 + lineIndex * 3) % 5) * 0.45;
    const scoreB = b.clean.length + ((b.idx * 7 + lineIndex * 3) % 5) * 0.45;
    return scoreB - scoreA || a.idx - b.idx;
  });
  return ranked.slice(0, targetCount).map((r) => r.idx).sort((a, b) => a - b);
}

/** Pick a blank percent for Easy (40%) or Expert (80%). */
export function getBlankPercentForMode(mode: ScenePlayMode): number {
  return mode === 'expert' ? 80 : 40;
}

export function getBlankPercentForDensity(
  density: 'easy' | 'normal' | 'hard' | undefined,
  fallbackPercent: number
): number {
  if (density === 'easy') return 40;
  if (density === 'normal') return 60;
  if (density === 'hard') return 80;
  return fallbackPercent;
}

const CHAIN_PINNED_PRIORITY = ['kung fu panda', 'toy story', 'rango'];

function getChainPinnedRank(title: string): number {
  const norm = String(title || '').trim().toLowerCase();
  const idx = CHAIN_PINNED_PRIORITY.findIndex((p) => norm === p || norm.startsWith(p));
  return idx >= 0 ? idx : CHAIN_PINNED_PRIORITY.length;
}

/** Single ordered Cinema chain: Kung Fu Panda -> Toy Story -> Rango -> remaining published scenes by orderIndex. */
export function sortSceneLevelsChain<T extends Pick<SceneLevel, 'title' | 'orderIndex'>>(levels: T[]): T[] {
  return [...levels].sort((a, b) => {
    const rankA = getChainPinnedRank(a.title);
    const rankB = getChainPinnedRank(b.title);
    if (rankA !== rankB) return rankA - rankB;
    return Number(a.orderIndex || 0) - Number(b.orderIndex || 0);
  });
}

const PEAK_TIMES_STORAGE_KEY = 'hilodude_cinema_peak_times_v1';
const UNLOCKED_LEVELS_STORAGE_KEY = 'hilodude_cinema_unlocked_v1';

export function readPeakTimeOverrides(): Record<string, number | null> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PEAK_TIMES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number | null>) : {};
  } catch {
    return {};
  }
}

export function readPeakTimeOverride(levelId: string): number | null | undefined {
  const map = readPeakTimeOverrides();
  return Object.prototype.hasOwnProperty.call(map, levelId) ? map[levelId] : undefined;
}

export function savePeakTimeOverride(levelId: string, peakTimeSec: number | null): void {
  if (typeof window === 'undefined' || !levelId) return;
  try {
    const next = readPeakTimeOverrides();
    if (peakTimeSec === null || !Number.isFinite(peakTimeSec) || peakTimeSec < 0) {
      next[levelId] = null;
    } else {
      next[levelId] = Math.round(peakTimeSec * 100) / 100;
    }
    window.localStorage.setItem(PEAK_TIMES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

export function getEffectivePeakTime(level: Pick<SceneLevel, 'id' | 'peakTimeSec'>): number | null {
  const override = readPeakTimeOverride(level.id);
  if (override !== undefined) {
    return typeof override === 'number' && Number.isFinite(override) && override >= 0 ? override : null;
  }
  const serverVal = level.peakTimeSec;
  return typeof serverVal === 'number' && Number.isFinite(serverVal) && serverVal >= 0 ? serverVal : null;
}

export function readUnlockedLevelsSet(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(UNLOCKED_LEVELS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

export function markLevelUnlockedLocal(levelId: string): void {
  if (typeof window === 'undefined' || !levelId) return;
  try {
    const set = readUnlockedLevelsSet();
    set.add(levelId);
    window.localStorage.setItem(UNLOCKED_LEVELS_STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // ignore storage quota errors
  }
}

export interface PeakApplauseDecision {
  trigger: boolean;
  nextHasTriggered: boolean;
}

/**
 * Pure peak-moment applause decision:
 * - Unset/null peakTime never triggers.
 * - Fires exactly once when playback crosses or reaches peakTimeSec.
 * - Resets only when clip restarts/seeks back before peakTimeSec.
 */
export function evaluatePeakApplause(params: {
  currentSec: number;
  lastSec: number;
  peakTimeSec: number | null | undefined;
  hasTriggered: boolean;
  restartDetected?: boolean;
}): PeakApplauseDecision {
  const peak = params.peakTimeSec;
  if (typeof peak !== 'number' || !Number.isFinite(peak) || peak < 0) {
    return { trigger: false, nextHasTriggered: false };
  }
  let triggered = params.hasTriggered;
  // Reset if clip restarted or jumped significantly back before the peak
  if (params.restartDetected || (triggered && params.currentSec < peak - 1.5 && params.lastSec >= peak - 0.5)) {
    triggered = false;
  }
  if (!triggered && params.currentSec >= peak && params.currentSec <= peak + 4) {
    return { trigger: true, nextHasTriggered: true };
  }
  return { trigger: false, nextHasTriggered: triggered };
}

export interface UnlockEvaluation {
  unlocked: boolean;
  remainingTries: number;
  reason: 'open' | 'already_unlocked' | 'stars_unlocked' | 'attempts_unlocked' | 'need_more_tries' | 'need_star';
  message: string;
}

/**
 * Strict unlocking evaluation from the previous level:
 * - Already unlocked stays open forever.
 * - 2 or 3 stars unlocks immediately.
 * - 1 star unlocks from the 3rd completed attempt onward.
 * - 0 stars never unlocks.
 */
export function evaluateUnlockFromPrevious(params: {
  prevTitle: string;
  prevStars: number;
  prevAttemptsCount: number;
  alreadyUnlocked?: boolean;
}): UnlockEvaluation {
  if (params.alreadyUnlocked) {
    return { unlocked: true, remainingTries: 0, reason: 'already_unlocked', message: '' };
  }
  const stars = Math.max(0, Math.min(3, Math.floor(Number(params.prevStars || 0))));
  const attempts = Math.max(0, Math.floor(Number(params.prevAttemptsCount || 0)));
  if (stars >= 2) {
    return { unlocked: true, remainingTries: 0, reason: 'stars_unlocked', message: '' };
  }
  if (stars === 1) {
    if (attempts >= 3) {
      return { unlocked: true, remainingTries: 0, reason: 'attempts_unlocked', message: '' };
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

export function getLevelLockInfo(
  level: SceneLevel,
  allLevels: SceneLevel[],
  progressByLevel: Record<string, SceneProgressRecord | undefined>,
  persistedUnlockedIds?: Set<string>
): { unlocked: boolean; requiredTitle: string; message: string; remainingTries: number; reason: UnlockEvaluation['reason'] } {
  const ordered = sortSceneLevelsChain(allLevels);
  const idx = ordered.findIndex((l) => l.id === level.id);
  if (idx <= 0) {
    return { unlocked: true, requiredTitle: '', message: '', remainingTries: 0, reason: 'open' };
  }
  const selfProg = progressByLevel[level.id];
  const localUnlocked = persistedUnlockedIds ?? readUnlockedLevelsSet();
  const alreadyUnlocked = Boolean(selfProg?.unlocked) || localUnlocked.has(level.id);
  if (alreadyUnlocked) {
    return { unlocked: true, requiredTitle: '', message: '', remainingTries: 0, reason: 'already_unlocked' };
  }

  const prev = ordered[idx - 1];
  const prevProg = progressByLevel[prev.id];
  const prevStars = Math.max(Number(prevProg?.stars || 0), Number(prevProg?.expertStars || 0));
  const prevAttempts = Number(prevProg?.attemptsCount || 0);
  const result = evaluateUnlockFromPrevious({
    prevTitle: prev.title,
    prevStars,
    prevAttemptsCount: prevAttempts,
    alreadyUnlocked: false,
  });

  if (result.unlocked) {
    return { unlocked: true, requiredTitle: '', message: '', remainingTries: 0, reason: result.reason };
  }
  return {
    unlocked: false,
    requiredTitle: prev.title,
    message: result.message,
    remainingTries: result.remainingTries,
    reason: result.reason,
  };
}

/** Single-chain unlocking across all published scenes (skips drafts). */
export function isLevelUnlocked(
  level: SceneLevel,
  allLevels: SceneLevel[],
  progressByLevel: Record<string, SceneProgressRecord | undefined>
): boolean {
  return getLevelLockInfo(level, allLevels, progressByLevel).unlocked;
}

/** Check a typed key against the expected target letter (case-insensitive, straight/curly safe). */
export function isLetterMatch(typedChar: string, expectedChar: string): boolean {
  const a = normalizeWordLetters(typedChar);
  const b = normalizeWordLetters(expectedChar);
  return a.length === 1 && a === b;
}

function parseTimestampToSec(raw: string): number {
  const clean = raw.trim().replace(',', '.');
  const parts = clean.split(':').map((p) => Number(p));
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return Math.round((parts[0] * 3600 + parts[1] * 60 + parts[2]) * 100) / 100;
  }
  if (parts.length === 2 && parts.every((n) => Number.isFinite(n))) {
    return Math.round((parts[0] * 60 + parts[1]) * 100) / 100;
  }
  return 0;
}

/** Clean YouTube sound tags like [Music], (laughs), ♪ while preserving every spoken word. */
function stripSoundTags(text: string): string {
  return String(text || '')
    .replace(/<[^>]+>/g, '')
    .replace(/\[[^\]]{1,40}\]/g, ' ')
    .replace(/\((?:music|applause|laughs?|laughter|sighs?|cheering|groans?|sfx|sound)[^)]*\)/gi, ' ')
    .replace(/[♪♫]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Check if a line is a YouTube chapter heading rather than dialogue. */
function isChapterHeading(line: string): boolean {
  return /^(?:chapter|part|section|act)\s+\d+[:.\-\s]/i.test(line.trim());
}

/**
 * Strip YouTube's glued spoken-time label from the start of a line, e.g.:
 *   "0:0505 secondsThe bus is late again." -> { startSec: 5, text: "The bus is late again." }
 *   "1:021 minute, 2 secondsShall we walk? It is not far." -> { startSec: 62, text: "Shall we walk? It is not far." }
 */
function parseGluedYouTubeLine(line: string): { startSec: number; text: string } | null {
  const m = line.match(
    /^(\d{1,2}:\d{2}(?::\d{2})?)(?:\s*(?:\d+\s*hours?,?\s*)?(?:\d+\s*minutes?,?\s*)?(?:\d+\s*seconds?)?)?\s*(.*)$/i
  );
  if (!m) return null;
  const startSec = parseTimestampToSec(m[1]);
  let rest = m[2] || '';
  // Guard against leading numeric echo right before spoken words like "05 secondsThe"
  rest = rest.replace(/^(?:\d{1,2}\s*)?(?:\d+\s*hours?,?\s*)?(?:\d+\s*minutes?,?\s*)?\d+\s*seconds?\s*/i, '');
  // If no "seconds" unit appeared but the clock repeated glued digits like "0:0505", strip matching 2-digit echo
  if (rest === m[2]) {
    const secPart = m[1].split(':').pop() || '';
    if (secPart && rest.startsWith(secPart) && !/^\d{3}/.test(rest)) {
      const after = rest.slice(secPart.length);
      if (/^[A-Za-z"'\[♪]/.test(after)) rest = after;
    }
  }
  return { startSec, text: stripSoundTags(rest) };
}

/**
 * Parse SRT, WebVTT, OR YouTube "Show transcript" pasted text (including glued spoken-time labels).
 * Never invents lines, words, or timestamps; removes sound tags and chapter headings only.
 */
export function parseSrtOrVtt(content: string, levelId: string): Array<Omit<SceneLine, 'id'>> {
  const text = String(content || '')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/^WEBVTT[^\n]*\n+/i, '')
    .trim();
  if (!text) return [];

  if (text.includes('-->')) {
    const blocks = text.split(/\n{2,}/);
    const out: Array<Omit<SceneLine, 'id'>> = [];

    for (const block of blocks) {
      const lines = block
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) continue;

      let timeLineIdx = -1;
      for (let i = 0; i < Math.min(2, lines.length); i++) {
        if (lines[i].includes('-->')) {
          timeLineIdx = i;
          break;
        }
      }
      if (timeLineIdx === -1) continue;

      const [startRaw, endRawPart] = lines[timeLineIdx].split('-->');
      const endRaw = (endRawPart || '').trim().split(/\s+/)[0];
      const startSec = parseTimestampToSec(startRaw || '');
      const endSec = parseTimestampToSec(endRaw || '');
      if (!(endSec > startSec)) continue;

      const dialogue = stripSoundTags(lines.slice(timeLineIdx + 1).join(' '));
      if (!dialogue || isChapterHeading(dialogue)) continue;

      out.push({
        levelId,
        lineIndex: out.length,
        startSec,
        endSec,
        speaker: 'Speaker',
        text: dialogue,
        translations: {},
      });
    }
    return out;
  }

  // YouTube "Show transcript" pasted text (standalone timestamp, inline, OR glued spoken-time label)
  const rows = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const tsOnlyRe = /^(\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?$/;
  const tsStartRe = /^((\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?)/;
  const rawCues: Array<{ startSec: number; text: string }> = [];
  let pendingStart: number | null = null;
  let pendingText: string[] = [];

  const flush = () => {
    if (pendingStart !== null && pendingText.length > 0) {
      const cleanedText = stripSoundTags(pendingText.join(' '));
      if (cleanedText) rawCues.push({ startSec: pendingStart, text: cleanedText });
    }
    pendingStart = null;
    pendingText = [];
  };

  for (const row of rows) {
    if (isChapterHeading(row)) {
      flush();
      continue;
    }
    if (tsOnlyRe.test(row)) {
      flush();
      pendingStart = parseTimestampToSec(row);
      continue;
    }
    if (tsStartRe.test(row)) {
      const glued = parseGluedYouTubeLine(row);
      if (glued) {
        flush();
        if (glued.text) {
          rawCues.push({ startSec: glued.startSec, text: glued.text });
        } else {
          pendingStart = glued.startSec;
        }
        continue;
      }
    }
    if (pendingStart !== null) {
      const stripped = stripSoundTags(row);
      if (stripped && !isChapterHeading(stripped)) pendingText.push(stripped);
    }
  }
  flush();

  return rawCues
    .filter((c) => c.text.length > 0)
    .map((cue, idx) => {
      const nextStart = rawCues[idx + 1]?.startSec;
      const endSec =
        typeof nextStart === 'number' && nextStart > cue.startSec
          ? Math.round(nextStart * 100) / 100
          : Math.round((cue.startSec + 4) * 100) / 100;
      return {
        levelId,
        lineIndex: idx,
        startSec: cue.startSec,
        endSec,
        speaker: 'Speaker',
        text: cue.text,
        translations: {},
      };
    });
}

/** Merge short transcript fragments into crisp playable sentences (respecting sentence punctuation & max length). */
export function mergeTranscriptFragments(
  cues: Array<Omit<SceneLine, 'id'>>,
  levelId: string,
  maxWords = 14
): Array<Omit<SceneLine, 'id'>> {
  const merged: Array<Omit<SceneLine, 'id'>> = [];

  for (const cue of cues) {
    const cleanText = cue.text.replace(/\s+/g, ' ').trim();
    if (!cleanText) continue;
    const last = merged[merged.length - 1];
    if (!last) {
      merged.push({ ...cue, levelId, lineIndex: 0, text: cleanText });
      continue;
    }
    const combinedWords = `${last.text} ${cleanText}`.split(/\s+/).length;
    const gap = cue.startSec - last.endSec;
    const endsSentence = /[.!?]["']?$/.test(last.text);
    if (endsSentence || combinedWords > maxWords || gap > 1.2) {
      merged.push({ ...cue, levelId, lineIndex: merged.length, text: cleanText });
    } else {
      merged[merged.length - 1] = {
        ...last,
        endSec: Math.max(last.endSec, cue.endSec),
        text: `${last.text} ${cleanText}`,
      };
    }
  }
  return merged;
}

export function extractTopMissedWords(missedWords: string[], limit = 10): string[] {
  const counts = new Map<string, number>();
  for (const w of missedWords) {
    const clean = normalizeWordLetters(w);
    if (clean.length < 2) continue;
    counts.set(clean, (counts.get(clean) || 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([w]) => w);
}

/** Rule-based progress card wording built strictly from real numbers (2 compliments, 2 weaknesses, 3 tips, varied vs recent). */
export function buildRuleBasedProgressCard(
  attempt: Pick<
    SceneAttemptRecord,
    'accuracy' | 'wpm' | 'maxCombo' | 'hintsUsed' | 'skippedCount' | 'wrongChars' | 'totalChars' | 'missedWords'
  >,
  lastFive: SceneAttemptRecord[]
): SceneProgressCardSummary {
  const seed = Math.abs(
    lastFive.length * 7 + attempt.accuracy * 3 + attempt.totalChars + attempt.wrongChars * 5 + attempt.maxCombo
  );
  const pick = (pool: string[], offset = 0) => pool[(seed + offset) % pool.length];

  const prevAvg =
    lastFive.length > 0
      ? Math.round(lastFive.reduce((s, a) => s + a.accuracy, 0) / lastFive.length)
      : null;
  const delta = prevAvg !== null ? attempt.accuracy - prevAvg : null;
  const topMissed = extractTopMissedWords(attempt.missedWords, 4);
  const wpmVal = Math.max(0, Math.round(Number(attempt.wpm || 0)));

  const headline =
    attempt.accuracy >= 92
      ? pick(['Top-tier listening round', 'Sharp ears from start to finish', 'Clean, confident performance'])
      : attempt.accuracy >= 82
        ? pick(['Strong rhythm and recall', 'Steady listening flow', 'Solid control through the scene'])
        : attempt.accuracy >= UNLOCK_ACCURACY_THRESHOLD
          ? pick(['Level cleared — next scene unlocked', 'Scene passed and ready to push higher', 'Cleared the gate — nice work'])
          : pick(['Good warm-up — run it once more', 'First pass complete — build rhythm now', 'Strong practice run — try again for 70%']);

  const compliments: string[] = [
    delta !== null && delta > 0
      ? `You hit ${attempt.accuracy}% — up ${delta} points from your last ${lastFive.length} average (${prevAvg}%).`
      : pick([
          `You completed ${attempt.totalChars} typed letters at ${attempt.accuracy}% accuracy.`,
          `You kept focus across ${attempt.totalChars} characters and finished with ${attempt.accuracy}% accuracy.`,
          `Your accuracy held at ${attempt.accuracy}% across ${attempt.totalChars} letters in this clip.`,
        ]),
    wpmVal > 0
      ? pick([
          `Your active typing speed reached ${wpmVal} WPM with a best combo of ${attempt.maxCombo}×.`,
          `While typing, you averaged ${wpmVal} WPM and chained ${attempt.maxCombo} clean letters in a row.`,
        ], 1)
      : pick([
          `Your longest mistake-free streak reached ${attempt.maxCombo} letters.`,
          `You built a ${attempt.maxCombo}-letter combo while following natural dialogue pace.`,
        ], 1),
  ];

  const weaknesses: string[] = [
    topMissed.length > 0
      ? pick([
          `Words that tripped you up: ${topMissed.slice(0, 3).join(', ')}.`,
          `Tricky spellings this round: ${topMissed.slice(0, 3).join(', ')}.`,
          `Revisit these words from the clip: ${topMissed.slice(0, 3).join(', ')}.`,
        ])
      : pick([
          `You recorded ${attempt.wrongChars} wrong key${attempt.wrongChars === 1 ? '' : 's'} during the scene.`,
          `Keep an eye on minor slips — ${attempt.wrongChars} mistyped key${attempt.wrongChars === 1 ? '' : 's'} appeared.`,
        ]),
    attempt.skippedCount > 0 || attempt.hintsUsed > 0
      ? `You leaned on ${attempt.hintsUsed} hint${attempt.hintsUsed === 1 ? '' : 's'} and skipped ${attempt.skippedCount} line${attempt.skippedCount === 1 ? '' : 's'}.`
      : pick([
          attempt.accuracy < 90
            ? 'Faster speech lines caused brief pauses — try listening once before typing.'
            : 'Ready for a harder pass — switch to Expert mode to test recall without faint letters.',
          wpmVal > 0 && wpmVal < 28
            ? `Typing pace was ${wpmVal} WPM; aim for smoother word flow without stopping mid-phrase.`
            : 'Keep building consistency across consecutive fast lines.',
        ], 2),
  ];

  const tips: string[] = [
    topMissed.length > 0
      ? `Run the 30-second drill below to lock in ${topMissed.slice(0, 2).join(' and ')}.`
      : 'Replay the same clip in Expert mode to train pure ear-to-keyboard recall.',
    pick([
      'Press Tab to replay a line once while keeping every letter you already typed.',
      'Use Shift+Tab for 0.75× slow playback on fast connected speech.',
      'Tap Esc anytime to pause and catch your breath — typing still works while paused.',
    ], 1),
    pick([
      'Try typing along before the line ends so the clip flows straight into the next sentence.',
      'Wait one beat on tricky endings (-ed, -s) so you catch plural and past-tense sounds.',
      'After clearing at 70%+, push for 92%+ accuracy to earn all three stars.',
    ], 2),
  ];

  return {
    headline,
    compliment: compliments[0],
    compliments,
    weakness: weaknesses[0],
    weaknesses,
    tip: tips[0],
    tips,
    source: 'rule-based',
  };
}

export function validateSceneLevel(level: SceneLevel): { ok: boolean; issues: string[] } {
  const issues: string[] = [];
  if (!level.title.trim()) issues.push('Missing level title.');
  if (level.provider === 'youtube') {
    if (!parseYouTubeVideoId(level.youtubeVideoId)) {
      issues.push('No valid 11-character YouTube video ID attached yet.');
    }
    if (level.embedStatus !== 'ok') {
      issues.push(
        level.embedStatus === 'failed'
          ? `YouTube embed check failed (${level.embedNote || 'replace link'}).`
          : 'Run the embed check before publishing this scene.'
      );
    }
  }
  if (level.provider === 'html5' && !/^https?:\/\/|^\/assets\//i.test(level.videoUrl.trim())) {
    issues.push('No valid self-hosted video URL attached yet.');
  }
  if (!level.isOriginalPractice && level.provider !== 'speech') {
    const segLen = Number(level.clipEnd || 0) - Number(level.clipStart || 0);
    if (!(segLen >= 50 && segLen <= 120)) {
      issues.push(`Clip segment must be 50–120 seconds (currently ${Math.max(0, Math.round(segLen))}s).`);
    }
  }
  if (!Array.isArray(level.lines) || level.lines.length === 0) {
    issues.push('No dialogue lines added yet. Import an SRT/VTT file or add lines manually.');
  } else {
    let prevEnd = -1;
    level.lines.forEach((line, idx) => {
      if (!line.text.trim()) issues.push(`Line ${idx + 1} is empty.`);
      if (level.provider !== 'speech') {
        if (!(line.endSec > line.startSec)) {
          issues.push(`Line ${idx + 1} has invalid timestamps (${line.startSec}s → ${line.endSec}s).`);
        }
        if (idx > 0 && line.startSec + 0.05 < prevEnd) {
          issues.push(`Line ${idx + 1} overlaps the previous line timestamp.`);
        }
        prevEnd = Math.max(prevEnd, line.endSec);
      }
    });
  }
  return { ok: issues.length === 0, issues };
}
