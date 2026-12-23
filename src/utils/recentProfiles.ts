import type { StudentLevel } from '@/src/types';

export interface SavedProfileCard {
  id: string;
  name: string;
  level: StudentLevel;
  completedLessons: number;
  totalLessons: number;
  streak: number;
  xp: number;
  progressPct: number;
  lastActiveAt: string;
}

const STORAGE_KEY = 'hilodude_saved_profile_cards_v5';
const MAX_CARDS = 8;

export function loadSavedProfileCards(): SavedProfileCard[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((c): c is SavedProfileCard => Boolean(c && typeof c.name === 'string' && c.name.trim()))
      .slice(0, MAX_CARDS);
  } catch {
    return [];
  }
}

/** Saves non-sensitive profile summary metadata ONLY. Never stores PINs or tokens. */
export function saveProfileCard(card: Omit<SavedProfileCard, 'lastActiveAt'>): SavedProfileCard[] {
  if (typeof window === 'undefined') return [];
  const existing = loadSavedProfileCards();
  const normalizedName = card.name.trim().toLowerCase();
  const entry: SavedProfileCard = {
    id: card.id,
    name: card.name.trim(),
    level: card.level,
    completedLessons: Math.max(0, Math.floor(card.completedLessons)),
    totalLessons: Math.max(1, Math.floor(card.totalLessons)),
    streak: Math.max(0, Math.floor(card.streak)),
    xp: Math.max(0, Math.floor(card.xp)),
    progressPct: Math.max(0, Math.min(100, Math.round(card.progressPct))),
    lastActiveAt: new Date().toISOString(),
  };
  const next = [entry, ...existing.filter((c) => c.name.trim().toLowerCase() !== normalizedName && c.id !== card.id)].slice(
    0,
    MAX_CARDS
  );
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function removeProfileCard(id: string): SavedProfileCard[] {
  if (typeof window === 'undefined') return [];
  const next = loadSavedProfileCards().filter((c) => c.id !== id);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

/** Returns matching saved profile if name is identical or likely a typo (Typo Guard). */
export function findMatchingSavedProfile(inputName: string, cards: SavedProfileCard[]): SavedProfileCard | null {
  const clean = inputName.trim().toLowerCase().replace(/\s+/g, ' ');
  if (clean.length < 2) return null;
  for (const card of cards) {
    const target = card.name.trim().toLowerCase().replace(/\s+/g, ' ');
    if (clean === target) return card;
    const dist = levenshtein(clean, target);
    const maxLen = Math.max(clean.length, target.length);
    if (maxLen >= 4 && dist <= (maxLen >= 8 ? 2 : 1)) {
      return card;
    }
  }
  return null;
}
