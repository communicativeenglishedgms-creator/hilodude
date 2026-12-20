export interface RankTitle {
  minLevel: number;
  title: string;
  color: string;
  accent: string;
  emblem:
    | 'seed'
    | 'sprout'
    | 'book'
    | 'compass'
    | 'mic'
    | 'wave'
    | 'chat'
    | 'stage'
    | 'scale'
    | 'quill'
    | 'pulse'
    | 'feather'
    | 'ace'
    | 'ribbon'
    | 'silver'
    | 'pillar'
    | 'flame'
    | 'prism'
    | 'nib'
    | 'lantern'
    | 'crown_sm'
    | 'laurel'
    | 'star'
    | 'diamond'
    | 'trophy';
  motto: string;
  xpMultiplier: number; // e.g., 1.0 to 1.2
}

export const MAX_LEVEL = 60;

// Level 1 -> 60 step XP formula: round(100 * level^1.5)
// Level N requires xpForLevelStep(N) to advance from N to N+1.
export function xpForLevelStep(level: number): number {
  const lv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  return Math.round(100 * Math.pow(lv, 1.5));
}

// Precomputed cumulative XP needed to REACH each level (index = level).
// Level 1 starts at 0 XP.
export const LEVEL_THRESHOLDS: number[] = (() => {
  const arr: number[] = [0, 0];
  let sum = 0;
  for (let lv = 1; lv < MAX_LEVEL; lv++) {
    sum += xpForLevelStep(lv);
    arr.push(sum);
  }
  return arr;
})();

export function calcLevelFromXp(xp: number): number {
  const safeXp = Math.max(0, Math.floor(xp || 0));
  let level = 1;
  for (let lv = 2; lv <= MAX_LEVEL; lv++) {
    if (safeXp >= LEVEL_THRESHOLDS[lv]) level = lv;
    else break;
  }
  return level;
}

export function xpIntoLevel(xp: number): {
  level: number;
  current: number;
  needed: number;
  toNext: number;
  pct: number;
  isMax: boolean;
} {
  const safeXp = Math.max(0, Math.floor(xp || 0));
  const level = calcLevelFromXp(safeXp);
  if (level >= MAX_LEVEL) {
    const cap = xpForLevelStep(MAX_LEVEL - 1);
    return { level: MAX_LEVEL, current: cap, needed: cap, toNext: 0, pct: 100, isMax: true };
  }
  const base = LEVEL_THRESHOLDS[level];
  const next = LEVEL_THRESHOLDS[level + 1];
  const needed = Math.max(1, next - base);
  const current = Math.max(0, safeXp - base);
  const toNext = Math.max(0, needed - current);
  const pct = Math.min(100, Math.round((current / needed) * 100));
  return { level, current, needed, toNext, pct, isMax: false };
}

// 25 branded rank titles across Levels 1–60
export const RANK_TITLES: RankTitle[] = [
  { minLevel: 1, title: 'Novice', color: '#64748B', accent: '#94A3B8', emblem: 'seed', motto: 'Every strong voice starts with one brave hello.', xpMultiplier: 1.0 },
  { minLevel: 3, title: 'Beginner', color: '#0F766E', accent: '#2DD4BF', emblem: 'sprout', motto: 'Small daily sentences grow big confidence.', xpMultiplier: 1.0 },
  { minLevel: 5, title: 'Learner', color: '#0369A1', accent: '#38BDF8', emblem: 'book', motto: 'Curiosity turns practice into progress.', xpMultiplier: 1.0 },
  { minLevel: 7, title: 'Explorer', color: '#0284C7', accent: '#7DD3FC', emblem: 'compass', motto: 'Trying new words with steady courage.', xpMultiplier: 1.02 },
  { minLevel: 9, title: 'Speaker', color: '#2563EB', accent: '#60A5FA', emblem: 'mic', motto: 'Finding clarity one calm breath at a time.', xpMultiplier: 1.02 },
  { minLevel: 11, title: 'Talker', color: '#4F46E5', accent: '#818CF8', emblem: 'wave', motto: 'Comfortable turning ideas into clear speech.', xpMultiplier: 1.04 },
  { minLevel: 13, title: 'Communicator', color: '#4338CA', accent: '#A5B4FC', emblem: 'chat', motto: 'Listening well and answering with purpose.', xpMultiplier: 1.04 },
  { minLevel: 15, title: 'Presenter', color: '#6D28D9', accent: '#A78BFA', emblem: 'stage', motto: 'Structured answers that hold the room.', xpMultiplier: 1.05 },
  { minLevel: 17, title: 'Debater', color: '#7C3AED', accent: '#C4B5FD', emblem: 'scale', motto: 'Calm under questions, balanced in thought.', xpMultiplier: 1.06 },
  { minLevel: 19, title: 'Storyteller', color: '#9333EA', accent: '#D8B4FE', emblem: 'quill', motto: 'Real examples that make people remember.', xpMultiplier: 1.06 },
  { minLevel: 21, title: 'Confident Voice', color: '#A21CAF', accent: '#E879F9', emblem: 'pulse', motto: 'Steady pace, warm tone, zero rush.', xpMultiplier: 1.08 },
  { minLevel: 23, title: 'Fluent Speaker', color: '#BE185D', accent: '#F472B6', emblem: 'feather', motto: 'Thoughts flow smoothly into sharp English.', xpMultiplier: 1.08 },
  { minLevel: 25, title: 'Interview Ace', color: '#E11D48', accent: '#FB7185', emblem: 'ace', motto: 'Built for formal rooms and tough follow-ups.', xpMultiplier: 1.1 },
  { minLevel: 28, title: 'Panel Favourite', color: '#DC2626', accent: '#F87171', emblem: 'ribbon', motto: 'Polite, concise, and easy to cheer for.', xpMultiplier: 1.1 },
  { minLevel: 31, title: 'Silver Tongue', color: '#475569', accent: '#E2E8F0', emblem: 'silver', motto: 'Graceful phrasing even under pressure.', xpMultiplier: 1.12 },
  { minLevel: 34, title: 'Orator', color: '#EA580C', accent: '#FB923C', emblem: 'pillar', motto: 'Commanding presence with everyday warmth.', xpMultiplier: 1.12 },
  { minLevel: 37, title: 'Persuader', color: '#D97706', accent: '#FBBF24', emblem: 'flame', motto: 'Clear logic delivered with genuine conviction.', xpMultiplier: 1.14 },
  { minLevel: 40, title: 'Eloquent', color: '#CA8A04', accent: '#FDE047', emblem: 'prism', motto: 'Rich vocabulary chosen with effortless restraint.', xpMultiplier: 1.14 },
  { minLevel: 43, title: 'Wordsmith', color: '#15803D', accent: '#4ADE80', emblem: 'nib', motto: 'Crafting crisp, memorable answers on the spot.', xpMultiplier: 1.15 },
  { minLevel: 46, title: 'Mentor', color: '#047857', accent: '#34D399', emblem: 'lantern', motto: 'A calm voice that lifts everyone around you.', xpMultiplier: 1.16 },
  { minLevel: 49, title: 'Master Communicator', color: '#0E7490', accent: '#22D3EE', emblem: 'crown_sm', motto: 'Clarity, poise, and empathy in harmony.', xpMultiplier: 1.17 },
  { minLevel: 52, title: 'Grand Orator', color: '#1D4ED8', accent: '#93C5FD', emblem: 'laurel', motto: 'Inspiring rooms with quiet authority.', xpMultiplier: 1.18 },
  { minLevel: 55, title: 'Legend', color: '#B45309', accent: '#FCD34D', emblem: 'star', motto: 'Consistency forged across dozens of sessions.', xpMultiplier: 1.19 },
  { minLevel: 58, title: 'Grandmaster', color: '#6B21A8', accent: '#F0ABFC', emblem: 'diamond', motto: 'Peak fluency, grace, and self-command.', xpMultiplier: 1.2 },
  { minLevel: 60, title: 'HILODUDE Champion', color: '#991B1B', accent: '#FDE047', emblem: 'trophy', motto: 'Unstoppable voice. Ready for any stage on Earth.', xpMultiplier: 1.2 },
];

export function getRankForLevel(level: number): RankTitle {
  let current = RANK_TITLES[0];
  for (const r of RANK_TITLES) {
    if (level >= r.minLevel) current = r;
    else break;
  }
  return current;
}

export function getNextRank(level: number): RankTitle | null {
  for (const r of RANK_TITLES) {
    if (r.minLevel > level) return r;
  }
  return null;
}

// Unlockable buddy outfits/accessories
export interface BuddyAccessoryOption {
  id: 'none' | 'scarf' | 'glasses' | 'bow' | 'crown' | 'cape' | 'headphones' | 'halo';
  label: string;
  minLevel: number;
  hint: string;
}

export const BUDDY_ACCESSORIES: BuddyAccessoryOption[] = [
  { id: 'none', label: 'Classic Look', minLevel: 1, hint: 'Default' },
  { id: 'scarf', label: 'Scholar Scarf', minLevel: 5, hint: 'Unlock at Level 5' },
  { id: 'glasses', label: 'Smart Glasses', minLevel: 8, hint: 'Unlock at Level 8' },
  { id: 'bow', label: 'Stage Bowtie', minLevel: 14, hint: 'Unlock at Level 14' },
  { id: 'headphones', label: 'Studio Headset', minLevel: 20, hint: 'Unlock at Level 20' },
  { id: 'cape', label: 'Orator Cape', minLevel: 30, hint: 'Unlock at Level 30' },
  { id: 'crown', label: 'Golden Crown', minLevel: 45, hint: 'Unlock at Level 45' },
  { id: 'halo', label: 'Champion Glow', minLevel: 58, hint: 'Unlock at Level 58' },
];

// Unlockable Profile avatar backgrounds
export interface ProfileBgOption {
  id: 'indigo_desk' | 'sunrise_quad' | 'emerald_garden' | 'slate_studio' | 'amber_library' | 'royal_hall';
  label: string;
  minLevel: number;
  className: string;
  accentHex: string;
}

export const PROFILE_BACKGROUNDS: ProfileBgOption[] = [
  { id: 'indigo_desk', label: 'Study Indigo', minLevel: 1, className: 'from-indigo-600 via-indigo-700 to-slate-900', accentHex: '#4F46E5' },
  { id: 'emerald_garden', label: 'Campus Courtyard', minLevel: 4, className: 'from-emerald-600 via-teal-700 to-slate-900', accentHex: '#0D9488' },
  { id: 'sunrise_quad', label: 'Morning Sunrise', minLevel: 12, className: 'from-amber-500 via-orange-600 to-rose-800', accentHex: '#EA580C' },
  { id: 'slate_studio', label: 'Broadcast Studio', minLevel: 22, className: 'from-slate-700 via-slate-800 to-zinc-950', accentHex: '#334155' },
  { id: 'amber_library', label: 'Grand Library', minLevel: 35, className: 'from-amber-700 via-stone-800 to-slate-950', accentHex: '#B45309' },
  { id: 'royal_hall', label: 'Champion Hall', minLevel: 50, className: 'from-violet-700 via-indigo-800 to-amber-700', accentHex: '#7C3AED' },
];

// Unified XP Reward Table (used by both UI breakdowns and server validation)
export const XP_REWARDS = {
  PER_SPOKEN_ANSWER: 8,
  INTERVIEW_BASE: {
    5: 40,
    8: 65,
    12: 95,
    unlimited: 110,
  },
  INTERVIEW_SCORE_BONUS_HIGH: 35, // score >= 85
  INTERVIEW_SCORE_BONUS_GOOD: 20, // score >= 70
  QUIZ_PER_CORRECT: 4,
  QUIZ_FIRST_TODAY_BONUS: 20,
  QUIZ_PERFECT_BONUS: 25,
  WORD_OF_DAY: 10,
  WORD_MINI_QUIZ_BONUS: 10,
  GRAMMAR_FIX_PER_ITEM: 5,
  GRAMMAR_FIX_SESSION: 20,
  STREAK_DAILY_BONUS: 10,
  DAILY_GOAL_BONUS: 20,
} as const;

export function getLevelPerksSummary(level: number): string[] {
  const perks: string[] = [];
  const rank = getRankForLevel(level);
  const multPct = Math.round((rank.xpMultiplier - 1) * 100);
  if (multPct > 0) perks.push(`+${multPct}% Bonus XP multiplier (${rank.title})`);
  else perks.push('Base XP rate — reach Level 7 for +2% XP bonus');

  if (level >= 10) perks.push('Weekly Streak Freeze active (protects 1 missed day/week)');
  else perks.push('Unlock Weekly Streak Freeze at Level 10');

  const unlockedAcc = BUDDY_ACCESSORIES.filter((a) => level >= a.minLevel && a.id !== 'none').length;
  perks.push(`${unlockedAcc}/${BUDDY_ACCESSORIES.length - 1} buddy outfits unlocked`);

  const unlockedBg = PROFILE_BACKGROUNDS.filter((b) => level >= b.minLevel).length;
  perks.push(`${unlockedBg}/${PROFILE_BACKGROUNDS.length} profile backgrounds unlocked`);
  return perks;
}

export function applyXpMultiplier(baseXp: number, level: number): { total: number; bonus: number; multPct: number } {
  const rank = getRankForLevel(level);
  const mult = rank.xpMultiplier;
  const total = Math.round(baseXp * mult);
  return {
    total,
    bonus: Math.max(0, total - baseXp),
    multPct: Math.round((mult - 1) * 100),
  };
}
