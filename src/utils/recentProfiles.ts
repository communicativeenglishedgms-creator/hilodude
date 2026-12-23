import type { AppRoute, StudentLevel } from '@/src/types';

export const RECENT_PROFILES_KEY = 'hilodude_recent_profiles_v1';

export interface RecentProfile {
  nameKey: string;
  displayName: string;
  level: StudentLevel;
  levelNumber: number;
  streak: number;
  lastRoute: AppRoute;
  lastUsedAt: string;
}

export function loadRecentProfiles(): RecentProfile[] {
  try {
    const raw = localStorage.getItem(RECENT_PROFILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p) => p && typeof p.displayName === 'string' && p.displayName.trim().length >= 2)
      .slice(0, 6);
  } catch {
    return [];
  }
}

export function saveRecentProfile(profile: Omit<RecentProfile, 'nameKey' | 'lastUsedAt'>): void {
  const cleanName = profile.displayName.trim();
  if (cleanName.length < 2) return;
  const nameKey = cleanName.toLowerCase().replace(/\s+/g, ' ');
  const existing = loadRecentProfiles().filter((p) => p.nameKey !== nameKey);
  const next: RecentProfile[] = [
    {
      nameKey,
      displayName: cleanName,
      level: profile.level,
      levelNumber: profile.levelNumber,
      streak: profile.streak,
      lastRoute: profile.lastRoute,
      lastUsedAt: new Date().toISOString(),
    },
    ...existing,
  ].slice(0, 6);
  try {
    localStorage.setItem(RECENT_PROFILES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage limits
  }
}

export function removeRecentProfile(nameKey: string): void {
  try {
    const next = loadRecentProfiles().filter((p) => p.nameKey !== nameKey);
    localStorage.setItem(RECENT_PROFILES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

/** Suggest a saved account if a returning student mistypes a letter or misses a last name */
export function findClosestRecentProfile(input: string, profiles: RecentProfile[]): RecentProfile | null {
  const q = input.trim().toLowerCase().replace(/\s+/g, ' ');
  if (q.length < 2 || profiles.length === 0) return null;
  if (profiles.some((p) => p.nameKey === q)) return null; // exact match already

  for (const p of profiles) {
    if (p.nameKey.startsWith(q) || q.startsWith(p.nameKey)) return p;
    const firstWord = p.nameKey.split(' ')[0];
    if (firstWord && firstWord === q.split(' ')[0] && q !== p.nameKey) return p;
  }

  // Simple edit-distance <= 2 guard for tiny typos
  const editDist = (a: string, b: string) => {
    const dp: number[][] = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
    for (let i = 0; i <= a.length; i++) dp[i][0] = i;
    for (let j = 0; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      }
    }
    return dp[a.length][b.length];
  };

  let best: RecentProfile | null = null;
  let bestD = 3;
  for (const p of profiles) {
    const d = editDist(q, p.nameKey);
    if (d > 0 && d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}
