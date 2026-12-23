export interface LessonBadgeDef {
  id: 'first-lesson' | 'grammar-explorer' | 'seven-day-streak' | 'perfect-quiz' | 'speaking-champion' | 'learning-master';
  title: string;
  description: string;
  accent: string;
}

export const PLATFORM_BADGES: LessonBadgeDef[] = [
  {
    id: 'first-lesson',
    title: 'First Lesson',
    description: 'Completed your very first animated English lesson.',
    accent: '#3B82F6',
  },
  {
    id: 'grammar-explorer',
    title: 'Grammar Explorer',
    description: 'Completed at least 6 animated lessons across grammar courses.',
    accent: '#8B5CF6',
  },
  {
    id: 'seven-day-streak',
    title: 'Seven-Day Streak',
    description: 'Practised English for 7 days in a row.',
    accent: '#F59E0B',
  },
  {
    id: 'perfect-quiz',
    title: 'Perfect Quiz',
    description: 'Scored 100% on a lesson or practice quiz.',
    accent: '#10B981',
  },
  {
    id: 'speaking-champion',
    title: 'Speaking Champion',
    description: 'Completed the Speaking Skills course or 3+ speaking interviews.',
    accent: '#EC4899',
  },
  {
    id: 'learning-master',
    title: 'Learning Master',
    description: 'Completed all 24 animated lessons across every course.',
    accent: '#06B6D4',
  },
];

export interface LearningStatsState {
  completedLessons: string[];
  totalPoints: number;
  totalMinutes: number;
  quizzesCompleted: number;
  perfectQuizCount: number;
  correctAnswers: number;
  totalAnswers: number;
  weakTopics: Record<string, { wrong: number; total: number }>;
  unlockedBadges: string[];
}

const STATS_KEY = 'hilodude_learning_stats_v5';

const DEFAULT_STATS: LearningStatsState = {
  completedLessons: [],
  totalPoints: 0,
  totalMinutes: 0,
  quizzesCompleted: 0,
  perfectQuizCount: 0,
  correctAnswers: 0,
  totalAnswers: 0,
  weakTopics: {},
  unlockedBadges: [],
};

export function loadLearningStats(): LearningStatsState {
  if (typeof window === 'undefined') return DEFAULT_STATS;
  try {
    const raw = window.localStorage.getItem(STATS_KEY);
    if (!raw) return DEFAULT_STATS;
    const p = JSON.parse(raw) as Partial<LearningStatsState>;
    return {
      completedLessons: Array.isArray(p.completedLessons) ? p.completedLessons : [],
      totalPoints: Number(p.totalPoints) || 0,
      totalMinutes: Number(p.totalMinutes) || 0,
      quizzesCompleted: Number(p.quizzesCompleted) || 0,
      perfectQuizCount: Number(p.perfectQuizCount) || 0,
      correctAnswers: Number(p.correctAnswers) || 0,
      totalAnswers: Number(p.totalAnswers) || 0,
      weakTopics: p.weakTopics && typeof p.weakTopics === 'object' ? p.weakTopics : {},
      unlockedBadges: Array.isArray(p.unlockedBadges) ? p.unlockedBadges : [],
    };
  } catch {
    return DEFAULT_STATS;
  }
}

export function saveLearningStats(next: LearningStatsState): LearningStatsState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STATS_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  }
  return next;
}

export function recordQuizOutcome(input: {
  topic: string;
  correct: number;
  total: number;
  secondsSpent: number;
  lessonId?: string;
  isSpeakingLesson?: boolean;
  streak?: number;
  interviewsCount?: number;
}): { stats: LearningStatsState; newlyUnlocked: LessonBadgeDef[]; pointsEarned: number } {
  const prev = loadLearningStats();
  const pointsEarned = input.correct * 15 + (input.correct === input.total && input.total > 0 ? 25 : 0);
  const weakTopics = { ...prev.weakTopics };
  const wrong = Math.max(0, input.total - input.correct);
  const prevTopic = weakTopics[input.topic] || { wrong: 0, total: 0 };
  weakTopics[input.topic] = {
    wrong: prevTopic.wrong + wrong,
    total: prevTopic.total + input.total,
  };

  const completedLessons =
    input.lessonId && !prev.completedLessons.includes(input.lessonId)
      ? [...prev.completedLessons, input.lessonId]
      : [...prev.completedLessons];

  const speakingDone = completedLessons.filter((id) => id.startsWith('spk-')).length;

  const next: LearningStatsState = {
    completedLessons,
    totalPoints: prev.totalPoints + pointsEarned,
    totalMinutes: prev.totalMinutes + Math.max(1, Math.round(input.secondsSpent / 60)),
    quizzesCompleted: prev.quizzesCompleted + 1,
    perfectQuizCount: prev.perfectQuizCount + (input.correct === input.total && input.total > 0 ? 1 : 0),
    correctAnswers: prev.correctAnswers + input.correct,
    totalAnswers: prev.totalAnswers + input.total,
    weakTopics,
    unlockedBadges: [...prev.unlockedBadges],
  };

  const newlyUnlocked: LessonBadgeDef[] = [];
  const checkUnlock = (id: LessonBadgeDef['id'], cond: boolean) => {
    if (cond && !next.unlockedBadges.includes(id)) {
      next.unlockedBadges.push(id);
      const found = PLATFORM_BADGES.find((b) => b.id === id);
      if (found) newlyUnlocked.push(found);
    }
  };

  checkUnlock('first-lesson', completedLessons.length >= 1);
  checkUnlock('grammar-explorer', completedLessons.length >= 6);
  checkUnlock('seven-day-streak', (input.streak || 0) >= 7);
  checkUnlock('perfect-quiz', next.perfectQuizCount >= 1);
  checkUnlock('speaking-champion', speakingDone >= 4 || (input.interviewsCount || 0) >= 3);
  checkUnlock('learning-master', completedLessons.length >= 24);

  saveLearningStats(next);
  return { stats: next, newlyUnlocked, pointsEarned };
}

export function getTopWeakTopics(stats: LearningStatsState, limit = 3): Array<{ topic: string; errorRate: number }> {
  return Object.entries(stats.weakTopics)
    .filter(([, v]) => v.total >= 2 && v.wrong > 0)
    .map(([topic, v]) => ({ topic, errorRate: Math.round((v.wrong / v.total) * 100) }))
    .sort((a, b) => b.errorRate - a.errorRate)
    .slice(0, limit);
}
