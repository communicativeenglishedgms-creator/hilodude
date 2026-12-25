/**
 * Shared question selection engine with per-account seen tracking:
 * 1. Never repeats a question until the filtered bank is fully used up.
 * 2. Once exhausted, brings back wrong answers first (highest wrongCount, then oldest).
 * 3. Shuffles 4-option choices while balancing the correct index evenly across 0/1/2/3.
 * 4. Works offline with per-user localStorage cache and syncs cleanly to server DB.
 */

import type { QuizFormat, QuizQuestion, StudentLevel } from '@/src/types';
import type { CheckedBankQuestion } from '@/src/constants/banks/types';

export interface SeenRecord {
  bankId: string;
  questionId: string;
  seenCount: number;
  wrongCount: number;
  lastWasWrong: boolean;
  lastSeenAt: string;
}

export type SeenMap = Record<string, SeenRecord>;

const CACHE_PREFIX = 'hilodude_seen_v1';

function cacheKey(userId: string | undefined, bankId: string): string {
  const uid = (userId || 'guest').replace(/[^a-zA-Z0-9_-]/g, '_');
  const bid = bankId.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${CACHE_PREFIX}:${uid}:${bid}`;
}

export function loadSeenLocal(userId: string | undefined, bankId: string): SeenMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(cacheKey(userId, bankId));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as SeenMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveSeenLocal(userId: string | undefined, bankId: string, map: SeenMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(cacheKey(userId, bankId), JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
}

export function mergeSeenRecords(base: SeenMap, incoming: SeenRecord[]): SeenMap {
  const next: SeenMap = { ...base };
  for (const r of incoming) {
    const existing = next[r.questionId];
    if (!existing) {
      next[r.questionId] = r;
    } else {
      const incomingNewer = (r.lastSeenAt || '') >= (existing.lastSeenAt || '');
      next[r.questionId] = {
        bankId: r.bankId,
        questionId: r.questionId,
        seenCount: Math.max(existing.seenCount, r.seenCount),
        wrongCount: Math.max(existing.wrongCount, r.wrongCount),
        lastWasWrong: incomingNewer ? r.lastWasWrong : existing.lastWasWrong,
        lastSeenAt: incomingNewer ? r.lastSeenAt : existing.lastSeenAt,
      };
    }
  }
  return next;
}

export function recordSeenOutcomesLocal(
  userId: string | undefined,
  bankId: string,
  outcomes: Array<{ questionId: string; isCorrect: boolean }>
): SeenMap {
  const current = loadSeenLocal(userId, bankId);
  const now = new Date().toISOString();
  for (const out of outcomes) {
    const prev = current[out.questionId];
    current[out.questionId] = {
      bankId,
      questionId: out.questionId,
      seenCount: (prev?.seenCount || 0) + 1,
      wrongCount: (prev?.wrongCount || 0) + (out.isCorrect ? 0 : 1),
      lastWasWrong: !out.isCorrect,
      lastSeenAt: now,
    };
  }
  saveSeenLocal(userId, bankId, current);
  return current;
}

/** Simple seeded PRNG (mulberry32) so tests and sessions are deterministic when seeded. */
function makeRng(seed?: number): () => number {
  if (seed === undefined) return Math.random;
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleInPlace<T>(arr: T[], rand: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Normalize a CheckedBankQuestion into the shared QuizQuestion shape. */
export function bankQuestionToQuizQuestion(q: CheckedBankQuestion): QuizQuestion {
  const formatMap: Record<CheckedBankQuestion['type'], QuizFormat> = {
    mcq: 'mcq',
    fill_blank: 'fill_blank',
    reorder_words: 'reorder_words',
    listen_choose: 'listen_choose',
    speak_answer: 'speak_answer',
  };
  return {
    id: q.id,
    prompt: q.prompt,
    options: q.options ? [...q.options] : [],
    correctIndex: q.correctIndex ?? 0,
    explanation: q.explanation,
    topic: q.topic || q.bankId,
    format: formatMap[q.type],
    level: q.age,
    age: q.age,
    difficulty: q.difficulty,
    words: q.words ? [...q.words] : undefined,
    answer: q.answer,
    listenText: q.listenText,
    acceptKeywords: q.acceptKeywords ? [...q.acceptKeywords] : undefined,
  };
}

/**
 * Shuffles the 4 options of every 4-choice question and rotates the correct answer
 * so correctIndex values are balanced across 0/1/2/3 inside the session.
 */
export function shuffleOptionsBalanced(
  questions: QuizQuestion[],
  seed?: number
): QuizQuestion[] {
  const rand = makeRng(seed);
  const fourOptIndices: number[] = [];
  questions.forEach((q, idx) => {
    if (Array.isArray(q.options) && q.options.length === 4 && typeof q.correctIndex === 'number') {
      fourOptIndices.push(idx);
    }
  });
  const targetSlots: number[] = fourOptIndices.map((_, i) => i % 4);
  shuffleInPlace(targetSlots, rand);

  const slotByQuestionIdx = new Map<number, number>();
  fourOptIndices.forEach((qIdx, i) => slotByQuestionIdx.set(qIdx, targetSlots[i]));

  return questions.map((q, idx) => {
    const targetSlot = slotByQuestionIdx.get(idx);
    if (targetSlot === undefined || q.options.length !== 4) {
      return q;
    }
    const correctText = q.options[q.correctIndex];
    const distractors = q.options.filter((_, i) => i !== q.correctIndex);
    shuffleInPlace(distractors, rand);
    const nextOptions: string[] = [];
    let dIdx = 0;
    for (let slot = 0; slot < 4; slot++) {
      if (slot === targetSlot) {
        nextOptions.push(correctText);
      } else {
        nextOptions.push(distractors[dIdx++]);
      }
    }
    return {
      ...q,
      options: nextOptions,
      correctIndex: targetSlot,
    };
  });
}

export interface SelectQuestionsParams {
  bank: QuizQuestion[];
  count: number;
  seenMap?: SeenMap;
  age?: StudentLevel | 'all';
  difficulty?: 'easy' | 'medium' | 'hard' | 'all';
  seed?: number;
  preferMixedTypes?: boolean;
}

export interface SelectQuestionsResult {
  questions: QuizQuestion[];
  unseenRemainingBefore: number;
  bankExhausted: boolean;
  wrongFirstUsed: number;
  totalPoolSize: number;
}

export function selectNextQuestions(params: SelectQuestionsParams): SelectQuestionsResult {
  const {
    bank,
    count,
    seenMap = {},
    age = 'all',
    difficulty = 'all',
    seed,
  } = params;

  const rand = makeRng(seed);

  let pool = bank;
  if (age && age !== 'all') {
    const filtered = pool.filter((q) => (q.age || q.level) === age);
    if (filtered.length >= Math.min(count, 4)) {
      pool = filtered;
    }
  }
  if (difficulty && difficulty !== 'all') {
    const filtered = pool.filter((q) => q.difficulty === difficulty);
    if (filtered.length >= Math.min(count, 4)) {
      pool = filtered;
    }
  }

  const unseen = pool.filter((q) => !seenMap[q.id] || seenMap[q.id].seenCount <= 0);
  const seen = pool.filter((q) => seenMap[q.id] && seenMap[q.id].seenCount > 0);

  shuffleInPlace(unseen, rand);

  // Wrong answers first (most recently wrong, highest wrongCount, oldest lastSeenAt)
  const wrongSeen = seen
    .filter((q) => {
      const rec = seenMap[q.id];
      return rec && (rec.lastWasWrong || rec.wrongCount > 0);
    })
    .sort((a, b) => {
      const ra = seenMap[a.id];
      const rb = seenMap[b.id];
      if (ra.lastWasWrong !== rb.lastWasWrong) return ra.lastWasWrong ? -1 : 1;
      if (rb.wrongCount !== ra.wrongCount) return rb.wrongCount - ra.wrongCount;
      return (ra.lastSeenAt || '').localeCompare(rb.lastSeenAt || '');
    });

  const correctSeen = seen
    .filter((q) => {
      const rec = seenMap[q.id];
      return rec && !rec.lastWasWrong && rec.wrongCount === 0;
    })
    .sort((a, b) => (seenMap[a.id].lastSeenAt || '').localeCompare(seenMap[b.id].lastSeenAt || ''));

  const picked: QuizQuestion[] = [];
  const usedIds = new Set<string>();
  let wrongFirstUsed = 0;

  // Prefer unseen questions first; never repeat until bank is exhausted
  for (const q of unseen) {
    if (picked.length >= count) break;
    if (usedIds.has(q.id)) continue;
    picked.push(q);
    usedIds.add(q.id);
  }

  const bankExhausted = unseen.length === 0 || picked.length < count;

  // If exhausted, pull wrong answers first
  if (picked.length < count) {
    for (const q of wrongSeen) {
      if (picked.length >= count) break;
      if (usedIds.has(q.id)) continue;
      picked.push(q);
      usedIds.add(q.id);
      wrongFirstUsed += 1;
    }
  }

  // Then remaining oldest seen questions
  if (picked.length < count) {
    for (const q of correctSeen) {
      if (picked.length >= count) break;
      if (usedIds.has(q.id)) continue;
      picked.push(q);
      usedIds.add(q.id);
    }
  }

  // Balance order lightly so mixed types don't cluster together, then shuffle 4-choice positions evenly
  const balanced = shuffleOptionsBalanced(picked, seed !== undefined ? seed + 7919 : undefined);

  return {
    questions: balanced,
    unseenRemainingBefore: unseen.length,
    bankExhausted,
    wrongFirstUsed,
    totalPoolSize: pool.length,
  };
}

/** Check a learner's word-reordering attempt ignoring extra spaces and trailing punctuation. */
export function normalizeSentenceCheck(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9'\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function checkReorderAnswer(selectedWords: string[], targetAnswer: string): boolean {
  const actual = normalizeSentenceCheck(selectedWords.join(' '));
  const expected = normalizeSentenceCheck(targetAnswer);
  return actual.length > 0 && actual === expected;
}

/** Honest keyword-based spoken/typed answer check (no fake accent or pronunciation scores). */
export function checkSpeakAnswer(
  transcript: string,
  acceptKeywords: string[] = [],
  minWords = 2
): { matched: boolean; hitKeywords: string[]; wordCount: number } {
  const clean = normalizeSentenceCheck(transcript);
  const words = clean ? clean.split(' ').filter(Boolean) : [];
  if (words.length < minWords) {
    return { matched: false, hitKeywords: [], wordCount: words.length };
  }
  if (!acceptKeywords.length) {
    return { matched: words.length >= 3, hitKeywords: [], wordCount: words.length };
  }
  const hitKeywords = acceptKeywords.filter((kw) => {
    const nkw = normalizeSentenceCheck(kw);
    return nkw.length > 0 && clean.includes(nkw);
  });
  return {
    matched: hitKeywords.length >= 1,
    hitKeywords,
    wordCount: words.length,
  };
}

export function getBankSeenStats(bank: Array<{ id: string }>, seenMap: SeenMap): {
  seenCount: number;
  totalCount: number;
  wrongCount: number;
} {
  let seenCount = 0;
  let wrongCount = 0;
  for (const q of bank) {
    const rec = seenMap[q.id];
    if (rec && rec.seenCount > 0) {
      seenCount += 1;
      if (rec.lastWasWrong) wrongCount += 1;
    }
  }
  return { seenCount, totalCount: bank.length, wrongCount };
}
