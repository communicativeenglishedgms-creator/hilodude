import type { Quiz, QuizQuestion, StudentLevel } from '@/src/types';
import { QUIZ_BANK_JUNIOR } from './quizBankJunior';
import { QUIZ_BANK_SCHOOL } from './quizBankSchool';
import { QUIZ_BANK_COLLEGE } from './quizBankCollege';

export const ALL_QUIZ_QUESTIONS: Record<StudentLevel, QuizQuestion[]> = {
  junior: QUIZ_BANK_JUNIOR,
  school: QUIZ_BANK_SCHOOL,
  college: QUIZ_BANK_COLLEGE,
};

export const TOTAL_QUIZ_COUNT =
  QUIZ_BANK_JUNIOR.length + QUIZ_BANK_SCHOOL.length + QUIZ_BANK_COLLEGE.length;

function seededHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(arr: T[], rng: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function shuffleQuestionOptions(q: QuizQuestion, rng: () => number): QuizQuestion {
  const indexed = q.options.map((opt, idx) => ({ opt, isCorrect: idx === q.correctIndex }));
  const shuffled = shuffleWithRng(indexed, rng);
  return {
    ...q,
    options: shuffled.map((x) => x.opt),
    correctIndex: Math.max(0, shuffled.findIndex((x) => x.isCorrect)),
  };
}

export interface BuildDailyQuizOptions {
  attemptNumber?: number;
  excludeIds?: Iterable<string>;
  weakTopics?: string[];
  size?: number;
  freshSeed?: string;
}

export function buildDailyQuiz(
  level: StudentLevel,
  dateKey: string,
  weakTopicsOrOpts: string[] | BuildDailyQuizOptions = [],
  sizeArg = 10
): Quiz {
  const opts: BuildDailyQuizOptions = Array.isArray(weakTopicsOrOpts)
    ? { weakTopics: weakTopicsOrOpts, size: sizeArg, attemptNumber: 1 }
    : weakTopicsOrOpts;

  const weakTopics = opts.weakTopics || [];
  const size = opts.size ?? sizeArg;
  const attemptNumber = opts.attemptNumber ?? 1;
  const excludeSet = new Set(opts.excludeIds ? Array.from(opts.excludeIds) : []);
  const seedStr = `${dateKey}:${level}:att${attemptNumber}:${opts.freshSeed ?? `${Date.now()}_${Math.random()}`}`;
  const rng = mulberry32(seededHash(seedStr));

  const pool = ALL_QUIZ_QUESTIONS[level] || ALL_QUIZ_QUESTIONS.college;
  const weakSet = new Set(weakTopics.map((t) => t.toLowerCase()));

  // Prefer fresh unseen questions outside the last 3 attempts; gracefully fall back if pool runs low
  const freshPool = pool.filter((q) => !excludeSet.has(q.id));
  const primaryPool = freshPool.length >= size ? freshPool : [...freshPool, ...shuffleWithRng(pool.filter((q) => excludeSet.has(q.id)), rng)];

  const weakPool = shuffleWithRng(
    primaryPool.filter((q) => weakSet.has(q.topic.toLowerCase())),
    rng
  );
  const restPool = shuffleWithRng(
    primaryPool.filter((q) => !weakSet.has(q.topic.toLowerCase())),
    rng
  );

  const chosen: QuizQuestion[] = [];
  const usedFormats = new Set<string>();
  const usedIds = new Set<string>();

  for (const q of weakPool) {
    if (chosen.length >= Math.min(4, size)) break;
    chosen.push(q);
    usedIds.add(q.id);
    if (q.format) usedFormats.add(q.format);
  }

  for (const q of restPool) {
    if (chosen.length >= size) break;
    if (usedIds.has(q.id)) continue;
    if (q.format && usedFormats.has(q.format)) continue;
    chosen.push(q);
    usedIds.add(q.id);
    if (q.format) usedFormats.add(q.format);
  }

  for (const q of restPool) {
    if (chosen.length >= size) break;
    if (usedIds.has(q.id)) continue;
    chosen.push(q);
    usedIds.add(q.id);
  }

  const finalQuestions = shuffleWithRng(chosen, rng).map((q) => shuffleQuestionOptions(q, rng));
  const now = new Date().toISOString();
  return {
    id: `daily_${dateKey}_${level}_${attemptNumber}_${Math.floor(rng() * 10000)}`,
    title: attemptNumber > 1 ? `Daily English Drill #${attemptNumber}` : `Daily English Drill (${dateKey})`,
    level,
    topic: weakTopics.length ? `Mixed + ${weakTopics[0]}` : 'Mixed English Skills',
    audienceType: 'level',
    questions: finalQuestions,
    status: 'published',
    isDaily: true,
    createdAt: now,
    updatedAt: now,
  };
}

export function buildTopicPracticeQuiz(
  level: StudentLevel,
  topic: string,
  size = 10,
  excludeIds?: Iterable<string>
): Quiz {
  const pool = ALL_QUIZ_QUESTIONS[level] || ALL_QUIZ_QUESTIONS.college;
  const key = topic.toLowerCase();
  const matched = pool.filter(
    (q) => q.topic.toLowerCase() === key || (q.format || '').toLowerCase() === key
  );
  const base = matched.length >= 4 ? matched : pool;
  const excludeSet = new Set(excludeIds ? Array.from(excludeIds) : []);
  const fresh = base.filter((q) => !excludeSet.has(q.id));
  const rng = mulberry32(seededHash(`${Date.now()}:${Math.random()}:${topic}:${level}`));
  const ordered = [
    ...shuffleWithRng(fresh, rng),
    ...shuffleWithRng(base.filter((q) => excludeSet.has(q.id)), rng),
  ];
  const now = new Date().toISOString();
  return {
    id: `topic_${key}_${Date.now()}`,
    title: `${topic} Practice`,
    level,
    topic,
    audienceType: 'level',
    questions: ordered.slice(0, size).map((q) => shuffleQuestionOptions(q, rng)),
    status: 'published',
    createdAt: now,
    updatedAt: now,
  };
}
