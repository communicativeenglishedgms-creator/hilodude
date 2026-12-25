/**
 * Persistent progress store for the 15 Speaking & Learning Studio activities.
 * Also feeds SkillGarden growth cleanly and works fully offline on phones.
 */

export type StudioFeatureId =
  | 'shadowing'
  | 'sound_coach'
  | 'minimal_pairs'
  | 'sentence_builder'
  | 'picture_describe'
  | 'story_chain'
  | 'listen_retell'
  | 'sixty_sec_talk'
  | 'filler_challenge'
  | 'word_bank'
  | 'say_it_better'
  | 'tamil_bridge'
  | 'phone_call'
  | 'question_game'
  | 'weekly_check';

export interface WordBankEntry {
  id: string;
  word: string;
  meaning: string;
  example: string;
  tamilHint?: string;
  intervalDays: number;
  nextReviewISO: string;
  reviewsDone: number;
  addedAt: string;
}

export interface WeeklyCheckEntry {
  id: string;
  dateISO: string;
  promptId: string;
  promptTitle: string;
  transcript: string;
  wordCount: number;
  fillerCount: number;
  durationSec: number;
}

export interface SpeakingStudioState {
  completedCounts: Partial<Record<StudioFeatureId, number>>;
  totalSessions: number;
  totalMinutes: number;
  lastPracticedISO: string;
  wordBank: WordBankEntry[];
  weeklyChecks: WeeklyCheckEntry[];
  soundPairsMastered: string[];
}

import { DataService } from '@/src/services/DataService';

const STORAGE_KEY = 'hilodude_speaking_studio_v1';
let activeStudioUserId: string | null = null;
let syncTimer: ReturnType<typeof setTimeout> | null = null;

function userStorageKey(userId?: string | null): string {
  const uid = (userId ?? activeStudioUserId ?? '').trim();
  return uid ? `${STORAGE_KEY}:${uid.replace(/[^a-zA-Z0-9_-]/g, '_')}` : STORAGE_KEY;
}

const DEFAULT_WORDS: WordBankEntry[] = [
  {
    id: 'wb-polite',
    word: 'polite',
    meaning: 'Kind and respectful in how you speak',
    example: 'She was polite to the bus conductor.',
    tamilHint: 'மரியாதையான',
    intervalDays: 1,
    nextReviewISO: new Date().toISOString().slice(0, 10),
    reviewsDone: 0,
    addedAt: new Date().toISOString(),
  },
  {
    id: 'wb-curious',
    word: 'curious',
    meaning: 'Wanting to learn and ask questions',
    example: 'Curious students ask good questions.',
    tamilHint: 'ஆர்வமுள்ள',
    intervalDays: 1,
    nextReviewISO: new Date().toISOString().slice(0, 10),
    reviewsDone: 0,
    addedAt: new Date().toISOString(),
  },
  {
    id: 'wb-steady',
    word: 'steady',
    meaning: 'Calm and smooth, not rushing',
    example: 'Keep a steady voice when you speak.',
    tamilHint: 'நிலையான',
    intervalDays: 1,
    nextReviewISO: new Date().toISOString().slice(0, 10),
    reviewsDone: 0,
    addedAt: new Date().toISOString(),
  },
];

function emptyState(): SpeakingStudioState {
  return {
    completedCounts: {},
    totalSessions: 0,
    totalMinutes: 0,
    lastPracticedISO: '',
    wordBank: DEFAULT_WORDS,
    weeklyChecks: [],
    soundPairsMastered: [],
  };
}

function normalizeStudioState(parsed: Partial<SpeakingStudioState> | null | undefined): SpeakingStudioState {
  if (!parsed || typeof parsed !== 'object') return emptyState();
  return {
    completedCounts: parsed.completedCounts || {},
    totalSessions: Number(parsed.totalSessions || 0),
    totalMinutes: Number(parsed.totalMinutes || 0),
    lastPracticedISO: String(parsed.lastPracticedISO || ''),
    wordBank: Array.isArray(parsed.wordBank) && parsed.wordBank.length > 0 ? parsed.wordBank : DEFAULT_WORDS,
    weeklyChecks: Array.isArray(parsed.weeklyChecks) ? parsed.weeklyChecks : [],
    soundPairsMastered: Array.isArray(parsed.soundPairsMastered) ? parsed.soundPairsMastered : [],
  };
}

function mergeStudioStates(local: SpeakingStudioState, remote: SpeakingStudioState): SpeakingStudioState {
  const counts: Partial<Record<StudioFeatureId, number>> = { ...remote.completedCounts };
  for (const [k, v] of Object.entries(local.completedCounts)) {
    const key = k as StudioFeatureId;
    counts[key] = Math.max(Number(counts[key] || 0), Number(v || 0));
  }
  const wordMap = new Map<string, WordBankEntry>();
  for (const w of [...remote.wordBank, ...local.wordBank]) {
    const k = w.word.toLowerCase();
    const prev = wordMap.get(k);
    if (!prev || (w.reviewsDone || 0) >= (prev.reviewsDone || 0)) {
      wordMap.set(k, w);
    }
  }
  const checkMap = new Map<string, WeeklyCheckEntry>();
  for (const c of [...remote.weeklyChecks, ...local.weeklyChecks]) {
    checkMap.set(c.id, c);
  }
  const mastered = Array.from(new Set([...remote.soundPairsMastered, ...local.soundPairsMastered]));
  return {
    completedCounts: counts,
    totalSessions: Math.max(local.totalSessions, remote.totalSessions),
    totalMinutes: Math.max(local.totalMinutes, remote.totalMinutes),
    lastPracticedISO: local.lastPracticedISO >= remote.lastPracticedISO ? local.lastPracticedISO : remote.lastPracticedISO,
    wordBank: Array.from(wordMap.values()).slice(0, 120),
    weeklyChecks: Array.from(checkMap.values())
      .sort((a, b) => (b.dateISO || '').localeCompare(a.dateISO || ''))
      .slice(0, 24),
    soundPairsMastered: mastered,
  };
}

export function setActiveStudioUser(userId: string | null): void {
  activeStudioUserId = userId ? userId.trim() : null;
}

export async function hydrateStudioFromAccount(userId: string | null): Promise<SpeakingStudioState> {
  setActiveStudioUser(userId);
  const local = loadStudioState();
  if (!userId || typeof window === 'undefined') return local;
  try {
    const res = await DataService.getPracticeState();
    if (res?.state && typeof res.state === 'object') {
      const remote = normalizeStudioState(res.state as Partial<SpeakingStudioState>);
      const merged = mergeStudioStates(local, remote);
      saveStudioState(merged, false);
      return merged;
    }
    if (local.totalSessions > 0 || local.weeklyChecks.length > 0 || local.wordBank.length > DEFAULT_WORDS.length) {
      void DataService.savePracticeState(local).catch(() => {});
    }
  } catch {
    // offline or unauthenticated — keep local cache cleanly
  }
  return local;
}

function scheduleRemoteSync(state: SpeakingStudioState): void {
  if (!activeStudioUserId || typeof window === 'undefined') return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    void DataService.savePracticeState(state).catch(() => {
      // queued automatically by DataService when offline
    });
  }, 600);
}

export function loadStudioState(): SpeakingStudioState {
  if (typeof window === 'undefined') return emptyState();
  try {
    const raw = window.localStorage.getItem(userStorageKey()) || window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    return normalizeStudioState(JSON.parse(raw) as Partial<SpeakingStudioState>);
  } catch {
    return emptyState();
  }
}

export function saveStudioState(state: SpeakingStudioState, syncToServer = true): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(userStorageKey(), JSON.stringify(state));
    window.dispatchEvent(new CustomEvent('hilodude:studio-updated'));
    if (syncToServer) {
      scheduleRemoteSync(state);
    }
  } catch {
    // ignore storage quota errors
  }
}

export function recordStudioPractice(
  featureId: StudioFeatureId,
  minutes = 2
): SpeakingStudioState {
  const prev = loadStudioState();
  const next: SpeakingStudioState = {
    ...prev,
    completedCounts: {
      ...prev.completedCounts,
      [featureId]: (prev.completedCounts[featureId] || 0) + 1,
    },
    totalSessions: prev.totalSessions + 1,
    totalMinutes: prev.totalMinutes + Math.max(1, Math.round(minutes)),
    lastPracticedISO: new Date().toISOString().slice(0, 10),
  };
  saveStudioState(next);
  return next;
}

export function addWordToBank(entry: {
  word: string;
  meaning: string;
  example: string;
  tamilHint?: string;
}): SpeakingStudioState {
  const prev = loadStudioState();
  const cleanWord = entry.word.trim();
  if (!cleanWord) return prev;
  const exists = prev.wordBank.some((w) => w.word.toLowerCase() === cleanWord.toLowerCase());
  if (exists) return prev;
  const nextWord: WordBankEntry = {
    id: `wb-${Date.now()}`,
    word: cleanWord,
    meaning: entry.meaning.trim() || 'Saved for speaking practice',
    example: entry.example.trim() || `I can use "${cleanWord}" in a sentence.`,
    tamilHint: entry.tamilHint?.trim(),
    intervalDays: 1,
    nextReviewISO: new Date().toISOString().slice(0, 10),
    reviewsDone: 0,
    addedAt: new Date().toISOString(),
  };
  const next: SpeakingStudioState = {
    ...prev,
    wordBank: [nextWord, ...prev.wordBank].slice(0, 120),
  };
  saveStudioState(next);
  return next;
}

export function reviewWordInBank(id: string, remembered: boolean): SpeakingStudioState {
  const prev = loadStudioState();
  const steps = [1, 3, 7, 14, 30];
  const updated = prev.wordBank.map((w) => {
    if (w.id !== id) return w;
    const nextReviews = remembered ? w.reviewsDone + 1 : 0;
    const nextDays = remembered ? steps[Math.min(steps.length - 1, nextReviews)] : 1;
    const due = new Date();
    due.setDate(due.getDate() + nextDays);
    return {
      ...w,
      reviewsDone: nextReviews,
      intervalDays: nextDays,
      nextReviewISO: due.toISOString().slice(0, 10),
    };
  });
  const next = { ...prev, wordBank: updated };
  saveStudioState(next);
  return next;
}

export function removeWordFromBank(id: string): SpeakingStudioState {
  const prev = loadStudioState();
  const next = { ...prev, wordBank: prev.wordBank.filter((w) => w.id !== id) };
  saveStudioState(next);
  return next;
}

export function saveWeeklyCheck(entry: Omit<WeeklyCheckEntry, 'id' | 'dateISO'>): SpeakingStudioState {
  const prev = loadStudioState();
  const full: WeeklyCheckEntry = {
    ...entry,
    id: `wc-${Date.now()}`,
    dateISO: new Date().toISOString().slice(0, 10),
  };
  const next: SpeakingStudioState = {
    ...prev,
    weeklyChecks: [full, ...prev.weeklyChecks].slice(0, 24),
  };
  saveStudioState(next);
  return recordStudioPractice('weekly_check', 2);
}

/** Computes gentle Skill Garden watering scores (0..10 scale) from studio practice. */
export function getStudioGardenContribution(state: SpeakingStudioState) {
  const c = state.completedCounts;
  const clamp = (n: number) => Math.min(10, Math.max(0, Math.round(n * 10) / 10));
  const fluencyCount =
    (c.shadowing || 0) + (c.sixty_sec_talk || 0) + (c.story_chain || 0);
  const understandingCount =
    (c.listen_retell || 0) + (c.minimal_pairs || 0) + (c.question_game || 0);
  const pausesCount = (c.sound_coach || 0) + (c.phone_call || 0) + (c.shadowing || 0);
  const fillersCount = (c.filler_challenge || 0) + (c.sixty_sec_talk || 0) + (c.weekly_check || 0);
  const vocabCount =
    (c.word_bank || 0) + (c.say_it_better || 0) + (c.tamil_bridge || 0) + (c.picture_describe || 0) + (c.sentence_builder || 0);

  return {
    fluencySessions: fluencyCount,
    understandingSessions: understandingCount,
    pausesSessions: pausesCount,
    fillersSessions: fillersCount,
    vocabSessions: vocabCount,
    totalFeaturesTried: Object.values(c).filter((v) => (v || 0) > 0).length,
    totalSessions: state.totalSessions,
    growth: {
      fluency: clamp(fluencyCount * 1.4),
      understanding: clamp(understandingCount * 1.4),
      pauses: clamp(pausesCount * 1.4),
      fillers: clamp(fillersCount * 1.6),
      vocabulary: clamp(vocabCount * 1.1),
    },
  };
}
