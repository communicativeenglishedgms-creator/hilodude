import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Blocks,
  BookOpen,
  CheckCircle2,
  Clock,
  LayoutTemplate,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Search,
  Share2,
  Volume2,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  GRAMMAR_COURSES,
  GRAMMAR_LESSONS,
  getLessonById,
  getLessonsForCourse,
  getRecommendedLessons,
  type CourseId,
  type GrammarLesson,
} from '@/src/constants/grammarLessons';
import { LESSON_BANKS } from '@/src/constants/banks';
import {
  bankQuestionToQuizQuestion,
  checkReorderAnswer,
  checkSpeakAnswer,
  getBankSeenStats,
  loadSeenLocal,
  mergeSeenRecords,
  recordSeenOutcomesLocal,
  saveSeenLocal,
  selectNextQuestions,
  type SeenMap,
} from '@/src/utils/questionSelector';
import {
  FourChoiceGrid,
  getQuestionFormatLabel,
  ListenPromptBar,
  ReorderWordsInput,
  shuffleWordTiles,
  SpeakAnswerInput,
} from '@/src/components/Practice/MixedQuestionInputs';
import { DataService } from '@/src/services/DataService';
import type { QuizQuestion, StudentLevel } from '@/src/types';
import { LessonStage } from '@/src/components/Learn/LessonStage';
import { Buddy3DGuide, type BuddyExpression } from '@/src/components/Avatar/Buddy3DGuide';
import { TamilHelpButton } from '@/src/components/TamilHelp/TamilHelpButton';
import { SpeechService } from '@/src/services/SpeechService';
import {
  loadLearningStats,
  recordQuizOutcome,
  getTopWeakTopics,
  PLATFORM_BADGES,
  type LearningStatsState,
} from '@/src/utils/learningStats';
import { saveProfileCard } from '@/src/utils/recentProfiles';
import { useAppStore } from '@/src/store/useAppStore';

const SPEEDS = [0.75, 1, 1.25, 1.5] as const;

const COURSE_ICONS = {
  blocks: Blocks,
  layout: LayoutTemplate,
  clock: Clock,
  sparkles: BookOpen,
  mic: Mic,
  wrench: Wrench,
};

const SESSION_QUIZ_SIZE = 10;

function shuffleWords(words: string[]): string[] {
  const arr = [...words];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (i * 7 + 3) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.join(' ') === words.join(' ') && arr.length > 1) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

export function LearnHub() {
  const { user, pushToast } = useAppStore();
  const [stats, setStats] = useState<LearningStatsState>(() => loadLearningStats());
  const [selectedCourse, setSelectedCourse] = useState<CourseId | null>(null);
  const [levelFilter, setLevelFilter] = useState<'All' | 'Beginner' | 'Intermediate' | 'Advanced'>('All');
  const [search, setSearch] = useState('');
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);

  // Inside lesson player
  const [mode, setMode] = useState<'learn' | 'builder' | 'quiz' | 'summary'>('learn');
  const [sceneIdx, setSceneIdx] = useState(0);
  const [narrationSpeed, setNarrationSpeed] = useState<number>(1);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [activeWordIdx, setActiveWordIdx] = useState(-1);
  const [buddyExpr, setBuddyExpr] = useState<BuddyExpression>('explaining');
  const [speechUnavailable, setSpeechUnavailable] = useState(false);

  // Word Builder state
  const [builderPool, setBuilderPool] = useState<string[]>([]);
  const [builderPicked, setBuilderPicked] = useState<string[]>([]);
  const [builderStatus, setBuilderStatus] = useState<null | 'right' | 'wrong'>(null);

  // Quiz state (from 40-question checked banks with seen/wrong persistence)
  const [quizAgeFilter, setQuizAgeFilter] = useState<'all' | StudentLevel>('all');
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizOutcomes, setQuizOutcomes] = useState<Array<{ questionId: string; isCorrect: boolean }>>([]);
  const [seenByLesson, setSeenByLesson] = useState<Record<string, SeenMap>>({});
  const [quizWrongFirstCount, setQuizWrongFirstCount] = useState(0);
  const [qIdx, setQIdx] = useState(0);
  const [selectedOptIdx, setSelectedOptIdx] = useState<number | null>(null);
  const [arrangePool, setArrangePool] = useState<string[]>([]);
  const [arrangePicked, setArrangePicked] = useState<string[]>([]);
  const [speakText, setSpeakText] = useState('');
  const [qFeedback, setQFeedback] = useState<null | 'right' | 'wrong'>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [quizStartMs, setQuizStartMs] = useState<number>(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [earnedPoints, setEarnedPoints] = useState(0);
  const [newBadgeIds, setNewBadgeIds] = useState<string[]>([]);
  const timerRef = useRef<number | null>(null);

  const activeLesson = activeLessonId ? getLessonById(activeLessonId) || null : null;

  const narrationWords = useMemo(() => {
    if (!activeLesson) return [];
    return activeLesson.narrationEn.split(/\s+/).filter(Boolean);
  }, [activeLesson]);

  // Hydrate seen questions from account DB on sign-in
  useEffect(() => {
    if (!user?.id) return;
    let alive = true;
    void DataService.getSeenQuestions()
      .then((res) => {
        if (!alive || !Array.isArray(res?.records)) return;
        const grouped: Record<string, SeenMap> = {};
        for (const r of res.records) {
          if (!grouped[r.bankId]) grouped[r.bankId] = {};
          grouped[r.bankId][r.questionId] = r;
        }
        setSeenByLesson((prev) => {
          const next: Record<string, SeenMap> = { ...prev };
          for (const [bid, recMap] of Object.entries(grouped)) {
            const local = loadSeenLocal(user.id, bid);
            const merged = mergeSeenRecords(local, Object.values(recMap));
            saveSeenLocal(user.id, bid, merged);
            next[bid] = merged;
          }
          return next;
        });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user?.id]);

  useEffect(() => {
    return () => {
      SpeechService.stopSpeaking();
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  // Sync saved login card progress whenever stats change
  useEffect(() => {
    if (!user) return;
    const completed = stats.completedLessons.length;
    const total = GRAMMAR_LESSONS.length;
    saveProfileCard({
      id: user.id,
      name: user.displayName,
      level: user.level,
      completedLessons: completed,
      totalLessons: total,
      streak: user.streak || 0,
      xp: user.xp || stats.totalPoints,
      progressPct: Math.min(100, Math.round((completed / total) * 100)),
    });
  }, [stats, user]);

  function stopNarration() {
    SpeechService.stopSpeaking();
    setIsSpeaking(false);
    setIsPaused(false);
    setActiveWordIdx(-1);
    setBuddyExpr('normal');
  }

  function startNarration(lesson: GrammarLesson, fromWordIdx = 0) {
    const words = lesson.narrationEn.split(/\s+/).filter(Boolean);
    const slice = words.slice(fromWordIdx).join(' ');
    if (!slice) return;
    setSpeechUnavailable(false);
    setIsSpeaking(true);
    setIsPaused(false);
    setActiveWordIdx(fromWordIdx);
    setBuddyExpr('explaining');

    const hasSynth = typeof window !== 'undefined' && 'speechSynthesis' in window;
    if (!hasSynth) {
      setSpeechUnavailable(true);
    }

    SpeechService.speak(slice, {
      englishOnly: true,
      rate: narrationSpeed,
      onWord: (_w, charIdx) => {
        const prefix = slice.slice(0, Math.max(0, charIdx)).trim();
        const offset = prefix ? prefix.split(/\s+/).length : 0;
        setActiveWordIdx(Math.min(words.length - 1, fromWordIdx + offset));
      },
      onEnd: () => {
        setIsSpeaking(false);
        setIsPaused(false);
        setBuddyExpr('happy');
      },
    });
  }

  function handlePlayPause() {
    if (!activeLesson) return;
    if (!isSpeaking) {
      startNarration(activeLesson, activeWordIdx > 0 && activeWordIdx < narrationWords.length - 1 ? activeWordIdx : 0);
      return;
    }
    if (isPaused) {
      SpeechService.resumeSpeaking();
      setIsPaused(false);
      setBuddyExpr('explaining');
    } else {
      SpeechService.pauseSpeaking();
      setIsPaused(true);
      setBuddyExpr('thinking');
    }
  }

  function handleRestartNarration() {
    if (!activeLesson) return;
    SpeechService.stopSpeaking();
    setActiveWordIdx(0);
    window.setTimeout(() => startNarration(activeLesson, 0), 40);
  }

  function handleScrub(wordIndex: number) {
    if (!activeLesson) return;
    setActiveWordIdx(wordIndex);
    if (isSpeaking) {
      SpeechService.stopSpeaking();
      startNarration(activeLesson, wordIndex);
    }
  }

  function openLesson(lesson: GrammarLesson) {
    stopNarration();
    setActiveLessonId(lesson.id);
    setMode('learn');
    setSceneIdx(0);
    setActiveWordIdx(-1);
    setBuddyExpr('waving');
    setBuilderPool(shuffleWords(lesson.wordBuilder.words));
    setBuilderPicked([]);
    setBuilderStatus(null);
    setQIdx(0);
    setSelectedOptIdx(null);
    setSpeakText('');
    setQuizQuestions([]);
    setQuizOutcomes([]);
    setQFeedback(null);
    setCorrectCount(0);
    setWrongCount(0);
    setNewBadgeIds([]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startQuiz(lesson: GrammarLesson, ageOverride?: 'all' | StudentLevel) {
    stopNarration();
    const ageChoice = ageOverride ?? quizAgeFilter;
    const rawBank = (LESSON_BANKS[lesson.id] || []).map(bankQuestionToQuizQuestion);
    const localSeen = seenByLesson[lesson.id] || loadSeenLocal(user?.id, lesson.id);
    const selected = selectNextQuestions({
      bank: rawBank,
      count: Math.min(SESSION_QUIZ_SIZE, rawBank.length || SESSION_QUIZ_SIZE),
      seenMap: localSeen,
      age: ageChoice,
    });
    const list = selected.questions;
    setQuizQuestions(list);
    setQuizOutcomes([]);
    setQuizWrongFirstCount(selected.wrongFirstUsed);
    setMode('quiz');
    setQIdx(0);
    setCorrectCount(0);
    setWrongCount(0);
    setSelectedOptIdx(null);
    setSpeakText('');
    setQFeedback(null);
    setQuizStartMs(Date.now());
    setElapsedSec(0);
    setBuddyExpr('thinking');
    const first = list[0];
    if (first?.format === 'reorder_words' && first.words) {
      setArrangePool(shuffleWordTiles(first.words));
      setArrangePicked([]);
    }
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
  }

  function moveBuilderWord(word: string, from: 'pool' | 'picked', idx: number) {
    if (builderStatus === 'right') return;
    setBuilderStatus(null);
    if (from === 'pool') {
      setBuilderPool((p) => p.filter((_, i) => i !== idx));
      setBuilderPicked((p) => [...p, word]);
    } else {
      setBuilderPicked((p) => p.filter((_, i) => i !== idx));
      setBuilderPool((p) => [...p, word]);
    }
  }

  function checkBuilder(lesson: GrammarLesson) {
    const attempt = builderPicked.join(' ').replace(/\s+/g, ' ').trim();
    const target = lesson.wordBuilder.answer.replace(/\s+/g, ' ').trim();
    if (attempt.toLowerCase() === target.toLowerCase()) {
      setBuilderStatus('right');
      setBuddyExpr('celebrate');
      pushToast('Awesome! You built the sentence cleanly!', 'success');
    } else {
      setBuilderStatus('wrong');
      setBuddyExpr('encourage');
    }
  }

  function selectArrangeWord(word: string, from: 'pool' | 'picked', idx: number) {
    if (qFeedback) return;
    if (from === 'pool') {
      setArrangePool((p) => p.filter((_, i) => i !== idx));
      setArrangePicked((p) => [...p, word]);
    } else {
      setArrangePicked((p) => p.filter((_, i) => i !== idx));
      setArrangePool((p) => [...p, word]);
    }
  }

  function submitQuizAnswer(q: QuizQuestion) {
    if (qFeedback) return;
    let isRight = false;
    if (q.format === 'reorder_words') {
      if (arrangePicked.length === 0) return;
      isRight = checkReorderAnswer(arrangePicked, q.answer || (q.words || []).join(' '));
    } else if (q.format === 'speak_answer') {
      if (!speakText.trim()) return;
      isRight = checkSpeakAnswer(speakText, q.acceptKeywords || []).matched;
    } else {
      if (selectedOptIdx === null) return;
      isRight = selectedOptIdx === q.correctIndex;
    }
    setQuizOutcomes((prev) => [...prev, { questionId: q.id, isCorrect: isRight }]);
    setQFeedback(isRight ? 'right' : 'wrong');
    if (isRight) {
      setCorrectCount((c) => c + 1);
      setBuddyExpr('celebrate');
    } else {
      setWrongCount((w) => w + 1);
      setBuddyExpr('encourage');
    }
  }

  function nextQuestion(lesson: GrammarLesson) {
    SpeechService.stopSpeaking();
    SpeechService.stopListening();
    const total = quizQuestions.length;
    const nextIdx = qIdx + 1;
    if (nextIdx >= total) {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      const spent = Math.max(10, Math.round((Date.now() - quizStartMs) / 1000) || elapsedSec);
      setElapsedSec(spent);

      // Persist seen & wrong outcomes per account (never repeats until bank is exhausted)
      const updatedSeen = recordSeenOutcomesLocal(user?.id, lesson.id, quizOutcomes);
      setSeenByLesson((prev) => ({ ...prev, [lesson.id]: updatedSeen }));
      if (user?.id && quizOutcomes.length > 0) {
        void DataService.recordSeenQuestions(
          quizOutcomes.map((o) => ({ bankId: lesson.id, questionId: o.questionId, isCorrect: o.isCorrect }))
        ).catch(() => {});
      }

      const { stats: updated, newlyUnlocked, pointsEarned } = recordQuizOutcome({
        topic: lesson.topicKey,
        correct: correctCount,
        total: Math.max(1, total),
        secondsSpent: spent,
        lessonId: lesson.id,
        isSpeakingLesson: lesson.courseId === 'speaking',
        streak: user?.streak || 0,
      });
      setEarnedPoints(pointsEarned);
      setStats(updated);
      setNewBadgeIds(newlyUnlocked.map((b) => b.id));
      setMode('summary');
      setBuddyExpr('clapping');

      if (newlyUnlocked.length > 0) {
        const names = newlyUnlocked.map((b) => b.title).join(', ');
        pushToast(`Badge unlocked: ${names}!`, 'success');
      }
      return;
    }

    const upcoming = quizQuestions[nextIdx];
    setQIdx(nextIdx);
    setSelectedOptIdx(null);
    setSpeakText('');
    setQFeedback(null);
    setBuddyExpr('thinking');
    if (upcoming.format === 'reorder_words' && upcoming.words) {
      setArrangePool(shuffleWordTiles(upcoming.words));
      setArrangePicked([]);
    }
  }

  // Lesson of the day + continue learning
  const nextIncompleteLesson =
    GRAMMAR_LESSONS.find((l) => !stats.completedLessons.includes(l.id)) || GRAMMAR_LESSONS[0];
  const daySeed = new Date().getDate() % GRAMMAR_LESSONS.length;
  const lessonOfTheDay = GRAMMAR_LESSONS[daySeed];

  const filteredLessons = useMemo(() => {
    const q = search.trim().toLowerCase();
    return GRAMMAR_LESSONS.filter((l) => {
      if (selectedCourse && l.courseId !== selectedCourse) return false;
      if (levelFilter !== 'All' && l.level !== levelFilter) return false;
      if (q && !`${l.title} ${l.subtitle} ${l.topicKey}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [selectedCourse, levelFilter, search]);

  const weakTopics = getTopWeakTopics(stats, 3);
  const completedCount = stats.completedLessons.length;
  const totalLessons = GRAMMAR_LESSONS.length;
  const overallPct = Math.round((completedCount / totalLessons) * 100);

  /* ==================== ACTIVE LESSON PLAYER ==================== */
  if (activeLesson) {
    const currentQ = quizQuestions[qIdx] || null;
    const lessonBank = LESSON_BANKS[activeLesson.id] || [];
    const lessonSeenStats = getBankSeenStats(
      lessonBank,
      seenByLesson[activeLesson.id] || loadSeenLocal(user?.id, activeLesson.id)
    );
    const accuracy = Math.round(
      (correctCount / Math.max(1, correctCount + wrongCount)) * 100,
    );
    const recommended = getRecommendedLessons(
      weakTopics.map((w) => w.topic),
      stats.completedLessons,
      3,
    );

    return (
      <div className="space-y-5 max-w-4xl mx-auto">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              stopNarration();
              setActiveLessonId(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
            All Lessons
          </button>

          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="px-2.5 py-1 rounded-lg bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200">
              {activeLesson.level}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> {activeLesson.durationMin} min
            </span>
          </div>
        </div>

        {/* Lesson header */}
        <div className="rounded-lg bg-[#1C2E4A] text-[#F6F0E4] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 border border-[var(--hd-rule)]">
          <div className="space-y-1">
            <h1 className="font-display font-bold text-2xl sm:text-3xl">{activeLesson.title}</h1>
            <p className="text-sm text-[#DCE6F2]">{activeLesson.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['learn', 'Watch & Learn'],
                ['builder', 'Build Sentence'],
                ['quiz', 'Quiz'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (id === 'quiz') {
                    startQuiz(activeLesson);
                  } else {
                    stopNarration();
                    setMode(id);
                  }
                }}
                className={`px-3.5 py-2 rounded-[4px] text-xs font-bold transition-colors cursor-pointer ${
                  mode === id
                    ? 'bg-[#D9432F] text-[#F6F0E4]'
                    : 'bg-white/15 hover:bg-white/25 text-white'
                }`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                const url = `${window.location.origin}/?lesson=${encodeURIComponent(activeLesson.id)}`;
                if (navigator.clipboard?.writeText) {
                  void navigator.clipboard.writeText(url).then(
                    () => pushToast('Lesson link copied to share.', 'success'),
                    () => pushToast(`Share URL: ${url}`, 'info'),
                  );
                } else {
                  pushToast(`Share URL: ${url}`, 'info');
                }
              }}
              className="px-3 py-2 rounded-[4px] text-xs font-bold bg-white/15 hover:bg-white/25 text-white inline-flex items-center gap-1.5 cursor-pointer"
              aria-label="Copy link to share this lesson"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </button>
          </div>
        </div>

        {/* MODE: LEARN */}
        {mode === 'learn' && (
          <div className="space-y-5">
            <LessonStage
              lesson={activeLesson}
              sceneIdx={sceneIdx}
              onSelectScene={setSceneIdx}
              speaking={isSpeaking && !isPaused}
              buddyExpression={buddyExpr}
              narrationWords={narrationWords}
              activeWordIdx={activeWordIdx}
            />

            {/* Voice Narration Control Deck */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-4 space-y-3 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePlayPause}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold transition-colors"
                  >
                    {isSpeaking && !isPaused ? (
                      <>
                        <Pause className="w-4 h-4" /> Pause
                      </>
                    ) : isPaused ? (
                      <>
                        <Play className="w-4 h-4" /> Resume
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" /> Play Buddy Voice
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleRestartNarration}
                    className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Restart
                  </button>
                </div>

                {/* Speed buttons */}
                <div className="flex items-center gap-1">
                  <span className="text-[11px] font-bold text-slate-500 mr-1">Speed</span>
                  {SPEEDS.map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => {
                        setNarrationSpeed(sp);
                        if (isSpeaking && !isPaused) {
                          SpeechService.stopSpeaking();
                          startNarration(activeLesson, Math.max(0, activeWordIdx));
                        }
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                        narrationSpeed === sp
                          ? 'bg-[#0c1a3a] text-sky-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Timeline scrubber */}
              <div className="flex items-center gap-3">
                <span className="text-[11px] font-mono-num text-slate-500 w-10">
                  {Math.max(0, activeWordIdx + 1)}/{narrationWords.length}
                </span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, narrationWords.length - 1)}
                  value={Math.max(0, activeWordIdx)}
                  onChange={(e) => handleScrub(Number(e.target.value))}
                  aria-label="Narration timeline"
                  className="flex-1 accent-blue-600"
                />
              </div>

              {speechUnavailable && (
                <p className="text-xs text-amber-700 dark:text-amber-300 font-semibold">
                  Browser speech playback is unavailable on this device. Follow the highlighted captions above!
                </p>
              )}
            </div>

            {/* Golden Rule & Real-life Examples */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/35 border border-blue-200 dark:border-blue-800 p-5 space-y-2">
                <p className="text-xs font-black uppercase tracking-wider text-blue-700 dark:text-sky-300">
                  Quick Rule
                </p>
                <p className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                  {activeLesson.ruleSummary}
                </p>
              </div>
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-5 space-y-2.5">
                <p className="text-xs font-black uppercase tracking-wider text-slate-500">
                  Real-Life Examples
                </p>
                {activeLesson.examples.map((ex) => (
                  <div key={ex.en} className="flex items-start justify-between gap-2 text-sm">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">{ex.en}</p>
                      <p className="text-xs text-slate-500">
                        {ex.context} · <span className="text-blue-600 dark:text-sky-400 font-semibold">{ex.focus}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => SpeechService.speak(ex.en, { englishOnly: true, rate: narrationSpeed })}
                      aria-label={`Listen to ${ex.en}`}
                      className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 text-blue-700 dark:text-sky-300 shrink-0"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  stopNarration();
                  setMode('builder');
                }}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-blue-700 hover:bg-blue-800 text-white font-bold shadow-md"
              >
                Try Interactive Word Builder <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* MODE: WORD BUILDER */}
        {mode === 'builder' && (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-5 sm:p-7 space-y-5 shadow-md">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-sky-400">
                  Interactive Practice
                </p>
                <h2 className="font-display font-bold text-xl sm:text-2xl mt-0.5">
                  {activeLesson.wordBuilder.prompt}
                </h2>
              </div>
              <Buddy3DGuide expression={buddyExpr} size="sm" />
            </div>

            {/* Answer Tray */}
            <div
              className={`min-h-[68px] rounded-2xl border-2 border-dashed p-3 flex flex-wrap gap-2 items-center ${
                builderStatus === 'right'
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                  : builderStatus === 'wrong'
                    ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/35 quiz-wiggle-no'
                    : 'border-blue-300 dark:border-blue-700 bg-slate-50 dark:bg-slate-800/60'
              }`}
            >
              {builderPicked.length === 0 ? (
                <span className="text-xs font-semibold text-slate-400">
                  Tap words below to build your sentence…
                </span>
              ) : (
                builderPicked.map((w, i) => (
                  <button
                    key={`${w}-picked-${i}`}
                    type="button"
                    onClick={() => moveBuilderWord(w, 'picked', i)}
                    className="px-3.5 py-2 rounded-xl bg-blue-700 text-white font-bold text-sm shadow-sm hover:bg-blue-800 active:scale-95"
                  >
                    {w}
                  </button>
                ))
              )}
            </div>

            {/* Word Pool */}
            <div className="flex flex-wrap gap-2.5 justify-center py-2">
              {builderPool.map((w, i) => (
                <button
                  key={`${w}-pool-${i}`}
                  type="button"
                  onClick={() => moveBuilderWord(w, 'pool', i)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-blue-100 dark:bg-slate-800 dark:hover:bg-blue-900 border-2 border-slate-300 dark:border-slate-600 font-bold text-sm transition-transform active:scale-95"
                >
                  {w}
                </button>
              ))}
            </div>

            {builderStatus === 'right' && (
              <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 p-4 flex items-center gap-3 quiz-pop-yes">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <p className="text-sm font-bold text-emerald-800 dark:text-emerald-200">
                  Perfect! {activeLesson.wordBuilder.tip}
                </p>
              </div>
            )}

            {builderStatus === 'wrong' && (
              <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-700 p-4 space-y-1">
                <p className="text-sm font-bold text-rose-700 dark:text-rose-200">
                  Close! Try reordering the tiles.
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Hint: {activeLesson.wordBuilder.tip}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setBuilderPool(shuffleWords(activeLesson.wordBuilder.words));
                    setBuilderPicked([]);
                    setBuilderStatus(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold"
                >
                  Reset
                </button>
                <TamilHelpButton
                  compact
                  englishText={activeLesson.wordBuilder.answer}
                  tamilExplanation={activeLesson.tamilExplanation}
                  tamilExample={activeLesson.tamilExample}
                  highlights={activeLesson.highlights}
                />
              </div>

              {builderStatus === 'right' ? (
                <button
                  type="button"
                  onClick={() => startQuiz(activeLesson)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  Start 10-Question Practice <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => checkBuilder(activeLesson)}
                    disabled={builderPicked.length === 0}
                    className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-sm font-bold"
                  >
                    Check Sentence
                  </button>
                  <button
                    type="button"
                    onClick={() => startQuiz(activeLesson)}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                  >
                    Skip to Quiz
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODE: 10-QUESTION MIXED PRACTICE FROM 40-QUESTION CHECKED BANK */}
        {mode === 'quiz' && currentQ && (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-5 sm:p-7 space-y-5 shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-[#0c1a3a] text-sky-300">
                    Q{qIdx + 1} / {quizQuestions.length}
                  </span>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    {getQuestionFormatLabel(currentQ)}
                  </span>
                  <span className="text-[11px] font-mono-num font-bold text-blue-700 dark:text-sky-300 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md">
                    {lessonSeenStats.seenCount}/{lessonSeenStats.totalCount} seen
                  </span>
                  {quizWrongFirstCount > 0 && (
                    <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded-md">
                      Reviewing missed items first
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {(['all', 'junior', 'school', 'college'] as const).map((ag) => (
                    <button
                      key={ag}
                      type="button"
                      onClick={() => {
                        setQuizAgeFilter(ag);
                        startQuiz(activeLesson, ag);
                      }}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase transition-colors ${
                        quizAgeFilter === ag
                          ? 'bg-blue-700 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {ag === 'all' ? 'All Ages' : ag}
                    </button>
                  ))}
                </div>
              </div>
              <Buddy3DGuide expression={buddyExpr} size="sm" />
            </div>

            <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-600 to-sky-400 rounded-full transition-all duration-500"
                style={{ width: `${Math.round(((qIdx + (qFeedback ? 1 : 0)) / Math.max(1, quizQuestions.length)) * 100)}%` }}
              />
            </div>

            {currentQ.format === 'listen_choose' && currentQ.listenText && (
              <ListenPromptBar text={currentQ.listenText} />
            )}

            <h2 className="font-display font-bold text-lg sm:text-xl text-slate-900 dark:text-white">
              {currentQ.prompt}
            </h2>

            {currentQ.format === 'reorder_words' ? (
              <ReorderWordsInput
                pool={arrangePool}
                picked={arrangePicked}
                disabled={Boolean(qFeedback)}
                onMove={selectArrangeWord}
                onReset={() => {
                  setArrangePool(shuffleWordTiles(currentQ.words || []));
                  setArrangePicked([]);
                }}
              />
            ) : currentQ.format === 'speak_answer' ? (
              <SpeakAnswerInput
                value={speakText}
                onChange={setSpeakText}
                disabled={Boolean(qFeedback)}
                keywords={currentQ.acceptKeywords}
                sampleAnswer={currentQ.answer}
              />
            ) : (
              <FourChoiceGrid
                options={currentQ.options}
                correctIndex={currentQ.correctIndex}
                selectedIndex={selectedOptIdx}
                locked={Boolean(qFeedback)}
                onSelect={setSelectedOptIdx}
              />
            )}

            {qFeedback && (
              <div
                className={`rounded-2xl p-4 border flex items-start gap-3 ${
                  qFeedback === 'right'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700'
                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700'
                }`}
              >
                {qFeedback === 'right' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div className="text-sm">
                  <p className={`font-extrabold ${qFeedback === 'right' ? 'text-emerald-800 dark:text-emerald-200' : 'text-rose-800 dark:text-rose-200'}`}>
                    {qFeedback === 'right'
                      ? 'Great job!'
                      : `Good try! Correct answer: ${
                          currentQ.format === 'reorder_words' || currentQ.format === 'speak_answer'
                            ? currentQ.answer || ''
                            : currentQ.options[currentQ.correctIndex] || ''
                        }`}
                  </p>
                  <p className="text-slate-700 dark:text-slate-300 mt-0.5">{currentQ.explanation}</p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <TamilHelpButton
                compact
                englishText={currentQ.prompt}
                tamilExplanation={activeLesson.tamilExplanation}
                tamilExample={activeLesson.tamilExample}
                highlights={activeLesson.highlights}
              />
              {!qFeedback ? (
                <button
                  type="button"
                  onClick={() => submitQuizAnswer(currentQ)}
                  disabled={
                    currentQ.format === 'reorder_words'
                      ? arrangePicked.length === 0
                      : currentQ.format === 'speak_answer'
                        ? speakText.trim().length < 2
                        : selectedOptIdx === null
                  }
                  className="px-6 py-3 rounded-2xl bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white font-bold"
                >
                  Check Answer
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => nextQuestion(activeLesson)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  {qIdx + 1 >= quizQuestions.length ? 'See Results' : 'Next Question'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* MODE: SUMMARY */}
        {mode === 'summary' && (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 sm:p-8 text-center space-y-6 shadow-xl quiz-pop-yes">
            <div className="flex justify-center">
              <Buddy3DGuide expression="celebrate" size="xl" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                Lesson Complete!
              </p>
              <h2 className="font-display font-bold text-3xl text-slate-900 dark:text-white">
                {activeLesson.title}
              </h2>
              <p className="text-sm text-slate-500">
                Awesome work! Your lesson progress and points have been saved.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {[
                ['Score', `${correctCount}/${Math.max(1, quizQuestions.length)}`],
                ['Correct', String(correctCount)],
                ['Incorrect', String(wrongCount)],
                ['Accuracy', `${accuracy}%`],
                ['Time', `${elapsedSec}s`],
                ['Points', `+${earnedPoints}`],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3"
                >
                  <p className="text-[10px] font-black uppercase text-slate-500">{label}</p>
                  <p className="font-display font-bold text-xl font-mono-num text-blue-700 dark:text-sky-300">
                    {val}
                  </p>
                </div>
              ))}
            </div>

            {newBadgeIds.length > 0 && (
              <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 p-4 flex items-center justify-center gap-3">
                <Award className="w-6 h-6 text-amber-600 shrink-0" />
                <div className="text-left text-sm">
                  <p className="font-extrabold text-amber-900 dark:text-amber-200">
                    New Badge Unlocked!
                  </p>
                  <p className="text-amber-800 dark:text-amber-300">
                    {newBadgeIds
                      .map((id) => PLATFORM_BADGES.find((b) => b.id === id)?.title || id)
                      .join(', ')}
                  </p>
                </div>
              </div>
            )}

            {/* Recommended Next Lessons */}
            <div className="text-left space-y-2.5 pt-2">
              <p className="text-xs font-black uppercase tracking-wider text-slate-500">
                Recommended Next Lessons
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {recommended.map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => openLesson(rec)}
                    className="rounded-2xl p-3.5 text-left bg-blue-50/70 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-950/70 border border-blue-200 dark:border-blue-800 transition-colors"
                  >
                    <p className="font-display font-bold text-sm text-slate-900 dark:text-white">
                      {rec.title}
                    </p>
                    <p className="text-[11px] text-slate-500 line-clamp-1">{rec.subtitle}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => startQuiz(activeLesson)}
                className="px-5 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 font-bold text-sm"
              >
                Retry Quiz
              </button>
              <button
                type="button"
                onClick={() => setActiveLessonId(null)}
                className="px-6 py-3 rounded-2xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-sm"
              >
                Back to Learn Hub
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ==================== MAIN LEARN HUB ==================== */
  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="rounded-[28px] bg-gradient-to-br from-[#0a1633] via-[#102554] to-[#1e3a8a] text-white p-6 sm:p-8 shadow-xl overflow-hidden relative">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-center">
          <div className="space-y-3">
            <p className="text-[11px] font-black uppercase tracking-widest text-sky-300 inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" /> Interactive Learn Hub · 24 Animated Lessons
            </p>
            <h1 className="font-display font-bold text-3xl sm:text-4xl leading-tight">
              Learn English Step by Step with Buddy
            </h1>
            <p className="text-sm sm:text-base text-blue-100 max-w-xl">
              Watch animated word tiles, tense timelines, and mistake fixes. Tap the Tamil help button inside any lesson whenever you want a quick explanation.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => openLesson(nextIncompleteLesson)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm shadow-lg"
              >
                Continue: {nextIncompleteLesson.title} <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => openLesson(lessonOfTheDay)}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-bold text-sm"
              >
                <BookOpen className="w-4 h-4 text-sky-300" /> Lesson of the Day
              </button>
            </div>
            <div className="pt-2 max-w-sm space-y-1">
              <div className="flex justify-between text-xs font-bold text-blue-200">
                <span>Course Progress</span>
                <span className="font-mono-num">
                  {completedCount}/{totalLessons} lessons ({overallPct}%)
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 to-amber-300 rounded-full transition-all duration-700"
                  style={{ width: `${overallPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="hidden md:flex flex-col items-center justify-center">
            <Buddy3DGuide expression="waving" size="xl" />
          </div>
        </div>
      </section>

      {/* 6 Course Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white">
            6 Core Courses
          </h2>
          {selectedCourse && (
            <button
              type="button"
              onClick={() => setSelectedCourse(null)}
              className="text-xs font-extrabold text-blue-700 dark:text-sky-300 hover:underline"
            >
              Show All Courses
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {GRAMMAR_COURSES.map((course) => {
            const lessons = getLessonsForCourse(course.id);
            const done = lessons.filter((l) => stats.completedLessons.includes(l.id)).length;
            const pct = Math.round((done / Math.max(1, lessons.length)) * 100);
            const active = selectedCourse === course.id;
            const Icon = COURSE_ICONS[course.icon];
            const circ = 2 * Math.PI * 16;
            return (
              <button
                key={course.id}
                type="button"
                onClick={() => setSelectedCourse(active ? null : course.id)}
                className={`text-left rounded-3xl p-5 border-2 transition-all hover:-translate-y-0.5 shadow-sm ${
                  active
                    ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/50 shadow-md'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${course.gradient} text-white flex items-center justify-center shadow-sm`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <svg viewBox="0 0 40 40" className="w-10 h-10 -rotate-90 shrink-0">
                    <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="4" className="text-slate-200 dark:text-slate-700" />
                    <circle
                      cx="20"
                      cy="20"
                      r="16"
                      fill="none"
                      stroke="#2563eb"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={circ}
                      strokeDashoffset={circ - (pct / 100) * circ}
                    />
                  </svg>
                </div>
                <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  {course.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-snug">
                  {course.tagline}
                </p>
                <div className="flex items-center justify-between text-[11px] font-bold mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <span className={course.accent}>{course.level}</span>
                  <span className="font-mono-num text-slate-500">
                    {done}/{lessons.length} done
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filters & Search */}
      <section className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-0 sm:min-w-[200px] sm:max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lessons (e.g. tenses, modals)…"
            className="w-full min-h-[48px] pl-10 pr-4 py-2.5 rounded-[8px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-base font-medium focus:border-blue-600"
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
          {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => setLevelFilter(lv)}
              className={`min-h-[48px] px-4 rounded-[8px] text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                levelFilter === lv
                  ? 'bg-[#1D4ED8] text-white'
                  : 'btn-secondary'
              }`}
            >
              {lv}
            </button>
          ))}
        </div>
      </section>

      {/* Lesson Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredLessons.map((lesson) => {
          const isDone = stats.completedLessons.includes(lesson.id);
          const course = GRAMMAR_COURSES.find((c) => c.id === lesson.courseId);
          return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => openLesson(lesson)}
              className="text-left rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-sky-300">
                    {course?.title}
                  </span>
                  {isDone ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <span className="text-[11px] font-bold text-slate-400 font-mono-num">
                      {lesson.durationMin}m
                    </span>
                  )}
                </div>
                <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white leading-tight">
                  {lesson.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-snug">
                  {lesson.subtitle}
                </p>
              </div>
              <div className="flex items-center justify-between text-xs font-bold pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">{lesson.level}</span>
                <span className="text-blue-700 dark:text-sky-300 inline-flex items-center gap-1">
                  {isDone ? 'Review' : 'Start'} <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          );
        })}
      </section>
    </div>
  );
}
