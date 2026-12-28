import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Clock,
  Coffee,
  Gamepad2,
  GraduationCap,
  Headphones,
  Mic,
  Repeat,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Sticker,
  Target,
  Timer,
  Trophy,
  Wrench,
} from 'lucide-react';
import type { ManagedQuestion, Quiz, QuizQuestion } from '@/src/types';
import { useAppStore } from '@/src/store/useAppStore';
import { buildDailyQuiz, buildTopicPracticeQuiz, TOTAL_QUIZ_COUNT } from '@/src/constants/offlineQuizBank';
import { ALL_LESSON_BANK_QUESTIONS, PRACTICE_TYPE_BANKS } from '@/src/constants/banks';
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
import { hydrateStudioFromAccount } from '@/src/utils/speakingStudioStore';
import {
  FourChoiceGrid,
  getQuestionFormatLabel,
  ListenPromptBar,
  ReorderWordsInput,
  shuffleWordTiles,
  SpeakAnswerInput,
} from '@/src/components/Practice/MixedQuestionInputs';
import { DataService } from '@/src/services/DataService';
import { loadQuestionBank, PROVENANCE_META } from '@/src/services/QuestionBankService';
import { recordQuizOutcome } from '@/src/utils/learningStats';
import { todayISO } from '@/src/utils/helpers';
import { GRAMMAR_TOPICS } from '@/src/constants/config';
import { Buddy3DGuide } from '@/src/components/Avatar/Buddy3DGuide';
import { WordOfTheDayCard } from '@/src/components/WordOfTheDay/WordOfTheDayCard';
import { SpeakingDrillsTab } from '@/src/components/Practice/SpeakingDrillsTab';
import { SpeakingStudioHub } from '@/src/components/SpeakingStudio/SpeakingStudioHub';
import { FunLearningHub } from '@/src/components/FunLearning/FunLearningHub';
import type { FunActivityId } from '@/src/constants/funLearningBanks';
import { TodaysMissionCard } from '@/src/components/Eagerness/TodaysMissionCard';
import type { ArcadeTab } from '@/src/components/Surprise/SurpriseArcadeModal';

const SurpriseArcadeModal = lazy(() => import('@/src/components/Surprise/SurpriseArcadeModal'));

function toQuizQuestions(items: ManagedQuestion[]): QuizQuestion[] {
  return items.map((item) => ({
    id: item.id,
    prompt: item.prompt,
    options: [...item.options],
    correctIndex: item.correctIndex,
    explanation: `${item.explanation} [${PROVENANCE_META[item.provenance].label}${item.exam ? ` · ${item.exam}` : ''}${item.year ? ` ${item.year}` : ''}]`,
    topic: item.topic,
  }));
}

export function PracticePage() {
  const {
    user,
    prefs,
    attempts,
    assignedQuizzes,
    grammarProgress,
    recentQuizIdHistory,
    recordQuizAttemptIds,
    setRoute,
    setGrammarFixTopic,
    addAttempt,
    applyXpResult,
    pushToast,
  } = useAppStore();

  const [activeFunActivity, setActiveFunActivity] = useState<FunActivityId | null>(null);
  const [arcadeTab, setArcadeTab] = useState<ArcadeTab | null>(null);

  const [runningQuiz, setRunningQuiz] = useState<Quiz | null>(null);
  const [activeBankId, setActiveBankId] = useState<string>('practice-mixed');
  const [seenMap, setSeenMap] = useState<SeenMap>({});
  const [qIdx, setQIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [nonChoiceLocked, setNonChoiceLocked] = useState(false);
  const [nonChoiceCorrect, setNonChoiceCorrect] = useState<boolean | null>(null);
  const [arrangePool, setArrangePool] = useState<string[]>([]);
  const [arrangePicked, setArrangePicked] = useState<string[]>([]);
  const [speakText, setSpeakText] = useState('');
  const [answers, setAnswers] = useState<Array<{ questionId: string; topic: string; selectedIndex: number; correctIndex: number; isCorrect: boolean }>>([]);
  const [finished, setFinished] = useState(false);
  const [timedLimitSec, setTimedLimitSec] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [startMs, setStartMs] = useState<number>(0);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const timerRef = useRef<number | null>(null);

  // Sync Speaking Studio & seen-question history with signed-in account
  useEffect(() => {
    void hydrateStudioFromAccount(user?.id || null);
    if (!user?.id) return;
    let alive = true;
    void DataService.getSeenQuestions()
      .then((res) => {
        if (!alive || !Array.isArray(res?.records)) return;
        const local = loadSeenLocal(user.id, 'practice-all');
        const merged = mergeSeenRecords(local, res.records);
        saveSeenLocal(user.id, 'practice-all', merged);
        setSeenMap(merged);
      })
      .catch(() => {
        if (alive) setSeenMap(loadSeenLocal(user.id, 'practice-all'));
      });
    return () => {
      alive = false;
    };
  }, [user?.id]);

  const bank = useMemo(() => loadQuestionBank().filter((q) => q.status === 'approved'), [runningQuiz]);
  const bankMap = useMemo(() => new Map(bank.map((b) => [b.id, b])), [bank]);
  const verifiedCount = bank.filter((b) => b.provenance === 'verified_pyq').length;
  const repeatedCount = bank.filter((b) => b.repeated).length;

  useEffect(() => {
    if (!runningQuiz || finished || timedLimitSec === null) return;
    timerRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [runningQuiz, finished, timedLimitSec]);

  const weakTopics = useMemo(() => {
    const map: Record<string, { right: number; total: number }> = {};
    for (const a of attempts) {
      for (const ans of a.answers || []) {
        const k = ans.topic || 'grammar';
        if (!map[k]) map[k] = { right: 0, total: 0 };
        map[k].total += 1;
        if (ans.isCorrect) map[k].right += 1;
      }
    }
    return Object.entries(map)
      .filter(([, v]) => v.total >= 2 && v.right / v.total < 0.7)
      .sort((a, b) => a[1].right / a[1].total - b[1].right / b[1].total)
      .map(([k]) => k);
  }, [attempts]);

  const dailyAttemptsToday = useMemo(
    () => attempts.filter((a) => a.isDaily && a.completedAt.startsWith(todayISO())).length,
    [attempts]
  );
  const dailyDoneToday = dailyAttemptsToday > 0;
  const excludeIds = useMemo(() => new Set(recentQuizIdHistory.flat()), [recentQuizIdHistory]);

  function prepareQuestionInputs(question?: QuizQuestion) {
    setSelected(null);
    setNonChoiceLocked(false);
    setNonChoiceCorrect(null);
    setSpeakText('');
    if (question?.format === 'reorder_words' && question.words) {
      setArrangePool(shuffleWordTiles(question.words));
      setArrangePicked([]);
    } else {
      setArrangePool([]);
      setArrangePicked([]);
    }
  }

  function startQuiz(q: Quiz, timerSeconds: number | null = null, bankId = 'practice-all') {
    if (timerRef.current) window.clearInterval(timerRef.current);
    setActiveBankId(bankId);
    setRunningQuiz(q);
    setQIdx(0);
    setAnswers([]);
    setFinished(false);
    setTimedLimitSec(timerSeconds);
    setSecondsLeft(timerSeconds || 0);
    setStartMs(Date.now());
    setElapsedSec(0);
    prepareQuestionInputs(q.questions[0]);
  }

  function startCheckedBankQuiz(bankKey: string, title: string, size = 10) {
    const raw = PRACTICE_TYPE_BANKS[bankKey] || ALL_LESSON_BANK_QUESTIONS;
    const pool = raw.map(bankQuestionToQuizQuestion);
    const localSeen = { ...loadSeenLocal(user?.id, 'practice-all'), ...seenMap };
    const picked = selectNextQuestions({
      bank: pool,
      count: Math.min(size, pool.length),
      seenMap: localSeen,
      age: 'all',
    });
    const now = new Date().toISOString();
    startQuiz(
      {
        id: `bank_${bankKey}_${Date.now()}`,
        title,
        topic: bankKey.replace(/_/g, ' '),
        level: user?.level || 'college',
        audienceType: 'all',
        status: 'published',
        questions: picked.questions,
        createdAt: now,
        updatedAt: now,
      },
      null,
      `practice-${bankKey}`
    );
  }

  function startFreshDailyQuiz() {
    const q = buildDailyQuiz(user?.level || 'college', todayISO(), {
      attemptNumber: dailyAttemptsToday + 1,
      excludeIds,
      weakTopics,
      size: 10,
      freshSeed: `${Date.now()}_${Math.random()}`,
    });
    startQuiz(q);
  }

  function startManagedMode(mode: 'pyq' | 'repeated' | 'mixed') {
    const pool =
      mode === 'pyq'
        ? bank.filter((b) => b.provenance === 'verified_pyq')
        : mode === 'repeated'
          ? bank.filter((b) => b.repeated)
          : bank;
    if (pool.length === 0) {
      pushToast(
        mode === 'pyq'
          ? 'No Verified Previous-Year papers uploaded by admin yet. Try AI Practice or Repeated Questions!'
          : 'No questions available in this filter yet.',
        'warning',
      );
      return;
    }
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 10);
    const now = new Date().toISOString();
    startQuiz({
      id: `${mode}_${Date.now()}`,
      title:
        mode === 'pyq'
          ? 'Verified Previous-Year Questions'
          : mode === 'repeated'
            ? 'Frequently Repeated Questions'
            : 'Mixed Grammar Practice',
      topic: mode === 'pyq' ? 'Verified PYQ' : mode === 'repeated' ? 'High-Frequency' : 'Mixed Grammar',
      level: user?.level || 'college',
      audienceType: 'all',
      status: 'published',
      questions: toQuizQuestions(shuffled),
      createdAt: now,
      updatedAt: now,
    });
  }

  function startTimedTest() {
    const q = buildDailyQuiz(user?.level || 'college', todayISO(), {
      attemptNumber: Date.now() % 1000,
      weakTopics,
      size: 10,
      freshSeed: `timed_${Date.now()}`,
    });
    startQuiz({ ...q, title: 'Timed Grammar Sprint (3 min)' }, 180);
  }

  function startMockExam() {
    const q = buildDailyQuiz(user?.level || 'college', todayISO(), {
      attemptNumber: Date.now() % 1000,
      weakTopics,
      size: 15,
      freshSeed: `mock_${Date.now()}`,
    });
    startQuiz({ ...q, title: 'Full Mock Examination (15 Qs · 6 min)' }, 360);
  }

  function startWeakRevision() {
    const targetTopic = weakTopics[0] || 'tenses';
    const q = buildTopicPracticeQuiz(user?.level || 'college', targetTopic, 10, excludeIds);
    startQuiz({ ...q, title: `Weak-Topic Revision: ${targetTopic}` });
  }

  function startRandomQuiz() {
    const q = buildDailyQuiz(user?.level || 'college', todayISO(), {
      attemptNumber: Math.floor(Math.random() * 10000),
      size: 8,
      freshSeed: `rand_${Date.now()}_${Math.random()}`,
    });
    startQuiz({ ...q, title: 'Random Quick Quiz' });
  }

  async function chooseOption(idx: number) {
    if (!runningQuiz || selected !== null) return;
    const question = runningQuiz.questions[qIdx];
    const isCorrect = idx === question.correctIndex;
    setSelected(idx);
    setAnswers((prev) => [
      ...prev,
      {
        questionId: question.id,
        topic: question.topic,
        selectedIndex: idx,
        correctIndex: question.correctIndex,
        isCorrect,
      },
    ]);
  }

  function submitNonChoiceAnswer(question: QuizQuestion) {
    if (nonChoiceLocked) return;
    let isCorrect = false;
    if (question.format === 'reorder_words') {
      if (arrangePicked.length === 0) return;
      isCorrect = checkReorderAnswer(arrangePicked, question.answer || (question.words || []).join(' '));
    } else if (question.format === 'speak_answer') {
      if (!speakText.trim()) return;
      isCorrect = checkSpeakAnswer(speakText, question.acceptKeywords || []).matched;
    }
    setNonChoiceLocked(true);
    setNonChoiceCorrect(isCorrect);
    setAnswers((prev) => [
      ...prev,
      {
        questionId: question.id,
        topic: question.topic,
        selectedIndex: isCorrect ? 0 : -1,
        correctIndex: 0,
        isCorrect,
      },
    ]);
  }

  async function nextQuestion() {
    if (!runningQuiz || !user) return;
    if (qIdx + 1 < runningQuiz.questions.length) {
      const nextQ = runningQuiz.questions[qIdx + 1];
      setQIdx((i) => i + 1);
      prepareQuestionInputs(nextQ);
      return;
    }

    if (timerRef.current) window.clearInterval(timerRef.current);
    const spent = Math.max(5, Math.round((Date.now() - startMs) / 1000));
    setElapsedSec(spent);

    const score = answers.filter((a) => a.isCorrect).length;
    const total = runningQuiz.questions.length;
    recordQuizAttemptIds(runningQuiz.questions.map((q) => q.id));

    // Persist seen & wrong outcomes per account (shared across Practice sessions)
    const outcomes = answers.map((a) => ({ questionId: a.questionId, isCorrect: a.isCorrect }));
    const updatedSeen = recordSeenOutcomesLocal(user.id, 'practice-all', outcomes);
    setSeenMap(updatedSeen);
    void DataService.recordSeenQuestions(
      outcomes.map((o) => ({ bankId: activeBankId, questionId: o.questionId, isCorrect: o.isCorrect }))
    ).catch(() => {});

    recordQuizOutcome({
      topic: runningQuiz.topic || 'grammar',
      correct: score,
      total,
      secondsSpent: spent,
      streak: user.streak || 0,
    });
    setFinished(true);
    try {
      const saved = await DataService.saveQuizAttempt({
        quizId: runningQuiz.id,
        quizTitle: runningQuiz.title,
        isDaily: Boolean(runningQuiz.isDaily),
        score,
        total,
        answers,
      });
      addAttempt(
        {
          id: saved.id,
          quizId: runningQuiz.id,
          quizTitle: runningQuiz.title,
          userId: user.id,
          userName: user.displayName,
          level: user.level,
          isDaily: Boolean(runningQuiz.isDaily),
          score,
          total,
          accuracy: saved.accuracy,
          answers,
          completedAt: new Date().toISOString(),
        },
        saved.user
      );
      applyXpResult({
        xpGain: saved.xpGain,
        oldLevel: saved.oldLevel,
        newLevel: saved.newLevel,
        newBadges: saved.newBadges,
        breakdown: saved.breakdown,
        user: saved.user,
      });
      pushToast(`Quiz saved! +${saved.xpGain} XP`, 'success');
    } catch {
      pushToast('Quiz finished! Syncing when back online.', 'warning');
    }
  }

  if (runningQuiz && finished) {
    const score = answers.filter((a) => a.isCorrect).length;
    const total = runningQuiz.questions.length;
    const incorrect = Math.max(0, answers.length - score);
    const pct = Math.round((score / Math.max(1, total)) * 100);
    const spent = elapsedSec || Math.max(5, Math.round((Date.now() - startMs) / 1000));
    return (
      <div className="max-w-xl mx-auto rounded-[32px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-7 sm:p-8 text-center shadow-lg space-y-5 quiz-pop-yes">
        <div className="flex justify-center">
          <Buddy3DGuide expression={pct >= 70 ? 'celebrate' : 'encourage'} size="xl" />
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-4xl font-mono-num">
          {score} / {total} ({pct}%)
        </h1>
        <p className="text-slate-600 dark:text-slate-400 text-sm">
          {pct >= 80 ? 'Sharp accuracy! You are building real exam instincts.' : 'Great practice — every review locks the rule in faster.'}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
          {[
            ['Correct', String(score)],
            ['Incorrect', String(incorrect)],
            ['Time', `${spent}s`],
            ['Points', `+${score * 15}`],
          ].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3">
              <p className="text-[10px] font-black uppercase text-slate-500">{k}</p>
              <p className="font-display font-bold text-lg font-mono-num text-blue-700 dark:text-sky-300">{v}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap justify-center gap-3 pt-1">
          <button onClick={() => setRunningQuiz(null)} className="px-6 py-3 rounded-2xl bg-blue-700 hover:bg-blue-800 text-white font-bold">
            Back to Practice
          </button>
          <button onClick={() => setRoute('learn')} className="px-6 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold">
            Review Lessons
          </button>
        </div>
      </div>
    );
  }

  if (runningQuiz) {
    const q = runningQuiz.questions[qIdx];
    const bankItem = bankMap.get(q.id);
    const pMeta = bankItem ? PROVENANCE_META[bankItem.provenance] : null;
    const isNonChoice = q.format === 'reorder_words' || q.format === 'speak_answer';
    const isAnswered = isNonChoice ? nonChoiceLocked : selected !== null;
    const isRightSelected = isNonChoice ? Boolean(nonChoiceCorrect) : selected !== null && selected === q.correctIndex;
    const progressPct = Math.round(((qIdx + (isAnswered ? 1 : 0)) / Math.max(1, runningQuiz.questions.length)) * 100);
    return (
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="flex items-center justify-between text-sm font-semibold gap-3">
          <button onClick={() => setRunningQuiz(null)} className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
            Exit quiz
          </button>
          <div className="flex items-center gap-3">
            {timedLimitSec !== null && (
              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono-num font-bold ${secondsLeft <= 30 ? 'bg-rose-100 text-rose-700 animate-pulse' : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-sky-200'}`}>
                <Timer className="w-3.5 h-3.5" />
                {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
              </span>
            )}
            <span className="font-mono-num text-blue-700 dark:text-sky-300">
              {qIdx + 1} / {runningQuiz.questions.length}
            </span>
          </div>
        </div>

        <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-blue-600 to-teal-500 rounded-full transition-all duration-300" style={{ width: `${progressPct}%` }} />
        </div>

        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
              <span>{q.topic}</span>
              {pMeta && (
                <span className={`px-2 py-0.5 rounded-md border text-[10px] font-black ${pMeta.badgeClass}`}>
                  {pMeta.shortLabel}
                </span>
              )}
              {q.format && <span className="text-slate-400">· {getQuestionFormatLabel(q)}</span>}
            </div>
            <Buddy3DGuide
              expression={!isAnswered ? 'thinking' : isRightSelected ? 'celebrate' : 'encourage'}
              size="xs"
            />
          </div>

          {q.passage && (
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4 text-sm italic text-slate-700 dark:text-slate-300 border border-teal-200/80 dark:border-teal-800/60">
              {q.passage}
            </div>
          )}

          {q.format === 'listen_choose' && q.listenText && (
            <ListenPromptBar text={q.listenText} />
          )}

          <h2 className="font-display font-bold text-xl sm:text-2xl leading-snug">{q.prompt}</h2>

          {q.format === 'reorder_words' ? (
            <ReorderWordsInput
              pool={arrangePool}
              picked={arrangePicked}
              disabled={nonChoiceLocked}
              onMove={(word, from, idx) => {
                if (nonChoiceLocked) return;
                if (from === 'pool') {
                  setArrangePool((p) => p.filter((_, i) => i !== idx));
                  setArrangePicked((p) => [...p, word]);
                } else {
                  setArrangePicked((p) => p.filter((_, i) => i !== idx));
                  setArrangePool((p) => [...p, word]);
                }
              }}
              onReset={() => {
                setArrangePool(shuffleWordTiles(q.words || []));
                setArrangePicked([]);
              }}
            />
          ) : q.format === 'speak_answer' ? (
            <SpeakAnswerInput
              value={speakText}
              onChange={setSpeakText}
              disabled={nonChoiceLocked}
              keywords={q.acceptKeywords}
              sampleAnswer={q.answer}
            />
          ) : (
            <FourChoiceGrid
              options={q.options}
              correctIndex={q.correctIndex}
              selectedIndex={selected}
              locked={selected !== null}
              onSelect={(i) => void chooseOption(i)}
            />
          )}

          {isNonChoice && !nonChoiceLocked && (
            <button
              type="button"
              onClick={() => submitNonChoiceAnswer(q)}
              disabled={q.format === 'reorder_words' ? arrangePicked.length === 0 : speakText.trim().length < 2}
              className="w-full py-3 rounded-2xl bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white font-bold"
            >
              Check Answer
            </button>
          )}

          {isAnswered && (
            <div className="pt-2 space-y-4">
              <div className={`rounded-2xl p-4 text-sm ${isRightSelected ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200' : 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'}`}>
                <strong className="mr-1">{isRightSelected ? 'Correct!' : 'Good try!'}</strong>
                {isNonChoice && !isRightSelected && q.answer ? `Answer: ${q.answer}. ` : ''}
                {q.explanation}
              </div>
              <button
                onClick={() => void nextQuestion()}
                className="w-full py-3.5 rounded-2xl bg-blue-700 hover:bg-blue-800 text-white font-bold flex items-center justify-center gap-2"
              >
                {qIdx + 1 >= runningQuiz.questions.length ? 'See Score' : 'Next Question'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </section>
      </div>
    );
  }

  if (activeFunActivity && user) {
    return (
      <FunLearningHub
        userId={user.id}
        buddyId={user.buddyId}
        accessory={String(prefs?.buddyAccessory || 'none')}
        initialActivity={activeFunActivity}
        onBack={() => setActiveFunActivity(null)}
      />
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display font-bold text-3xl sm:text-4xl">Practice Centre</h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1">
          {TOTAL_QUIZ_COUNT}+ curated grammar questions, timed sprints, mock exams, and everyday activities.
        </p>
      </div>

      {/* Daily mission moved inside Practice */}
      <TodaysMissionCard onOpenSurprise={(tab) => setArcadeTab(tab || 'story')} />

      {/* Café, Sticker Room & Surprise Arcade moved from Home */}
      <section className="space-y-3" aria-label="More activities">
        <h2 className="font-display font-bold text-xl flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          More Activities
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveFunActivity('cafe');
              window.scrollTo(0, 0);
            }}
            className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-400 p-4 flex items-center gap-3 shadow-sm cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Coffee className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display font-bold text-sm text-slate-900 dark:text-white">Buddy Café</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Everyday café dialogues</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveFunActivity('room_stickers');
              window.scrollTo(0, 0);
            }}
            className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-400 p-4 flex items-center gap-3 shadow-sm cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Sticker className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display font-bold text-sm text-slate-900 dark:text-white">Sticker Room</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Saved badges &amp; room items</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setArcadeTab('story')}
            className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-violet-400 p-4 flex items-center gap-3 shadow-sm cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display font-bold text-sm text-slate-900 dark:text-white">Surprise Arcade</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Quick speaking mini-games</p>
            </div>
          </button>
        </div>
      </section>

      {/* Word of the Day */}
      <WordOfTheDayCard />

      {/* Speaking & Listening Studio: Fluency, Read-Aloud & Listen-then-Answer */}
      <SpeakingDrillsTab />

      {/* Guided Speaking & Learning Activities */}
      <SpeakingStudioHub />

      {/* Daily Quiz Hero */}
      <section className="rounded-[28px] bg-gradient-to-br from-[#0a1633] via-[#122b61] to-teal-700 text-white p-7 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 shadow-lg">
        <div className="space-y-2 max-w-xl">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-xl">
            <Sparkles className="w-3.5 h-3.5" />
            {dailyDoneToday ? `Attempt #${dailyAttemptsToday + 1} today · Fresh questions` : 'Attempt #1 today · 10 questions'}
          </span>
          <h2 className="font-display font-bold text-2xl sm:text-3xl">Daily English Quiz</h2>
          <p className="text-blue-100 text-sm">
            {weakTopics.length > 0
              ? `Fresh shuffled set weighted gently toward: ${weakTopics.slice(0, 2).join(', ')}.`
              : 'Fresh every attempt — mixed grammar, idioms, prepositions, passages & usage.'}
          </p>
        </div>
        <button
          onClick={startFreshDailyQuiz}
          className="px-7 py-4 rounded-2xl bg-amber-400 text-slate-950 hover:bg-amber-300 font-extrabold text-base shadow-lg shrink-0 whitespace-nowrap"
        >
          {dailyDoneToday ? 'Start Fresh Attempt' : 'Start Daily Quiz'}
        </button>
      </section>

      {/* Practice Modes Grid */}
      <section className="space-y-3">
        <h2 className="font-display font-bold text-xl flex items-center gap-2">
          <Target className="w-5 h-5 text-blue-700 dark:text-sky-300" />
          Choose a Practice Mode
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {[
            {
              title: 'Verified Previous-Year',
              desc: verifiedCount > 0 ? `${verifiedCount} admin-verified exam questions ready.` : 'Waiting for admin paper upload (zero fake PYQs).',
              icon: ShieldCheck,
              tone: 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50',
              onClick: () => startManagedMode('pyq'),
            },
            {
              title: 'Frequently Repeated',
              desc: `${repeatedCount} high-yield grammar patterns students miss most.`,
              icon: Repeat,
              tone: 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50',
              onClick: () => startManagedMode('repeated'),
            },
            {
              title: 'Timed Sprint (3 min)',
              desc: '10 questions against the clock for fast exam instincts.',
              icon: Timer,
              tone: 'text-blue-700 dark:text-sky-300 bg-blue-50 dark:bg-blue-950/50',
              onClick: startTimedTest,
            },
            {
              title: 'Mock Examination',
              desc: '15 mixed questions · 6-minute realistic exam simulation.',
              icon: Trophy,
              tone: 'text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50',
              onClick: startMockExam,
            },
            {
              title: 'Weak-Topic Revision',
              desc: weakTopics.length > 0 ? `Focus on ${weakTopics[0]} right now.` : 'Smart practice on tricky core rules.',
              icon: Clock,
              tone: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50',
              onClick: startWeakRevision,
            },
            {
              title: 'Mixed / Random Quiz',
              desc: 'Quick 8-question surprise mix from across the bank.',
              icon: Shuffle,
              tone: 'text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50',
              onClick: startRandomQuiz,
            },
          ].map((m) => (
            <button
              key={m.title}
              type="button"
              onClick={m.onClick}
              className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 p-4 transition-all hover:-translate-y-0.5 space-y-2 shadow-sm"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${m.tone}`}>
                <m.icon className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">{m.title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">{m.desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Assigned by Teacher */}
      {assignedQuizzes.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-indigo-600" />
            From My Teacher
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {assignedQuizzes.map((qz) => (
              <button
                key={qz.id}
                onClick={() => startQuiz(qz)}
                className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-indigo-400 transition-colors"
              >
                <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">{qz.topic}</p>
                <h3 className="font-display font-bold text-lg mt-0.5">{qz.title}</h3>
                <p className="text-xs text-slate-500 mt-1">{qz.questions.length} questions{qz.dueDate ? ` · Due ${qz.dueDate}` : ''}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Fix My Mistakes Grammar Deck */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Wrench className="w-5 h-5 text-amber-500" />
            Fix My Mistakes
          </h2>
          <button
            onClick={() => {
              setGrammarFixTopic(null);
              setRoute('grammar-fix');
            }}
            className="text-sm font-bold text-amber-600 dark:text-amber-400 hover:underline"
          >
            Start full drill →
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {GRAMMAR_TOPICS.map((t) => {
            const gp = grammarProgress.find((g) => g.topic === t.id);
            const pct = gp?.masteryPct || 0;
            return (
              <button
                key={t.id}
                onClick={() => {
                  setGrammarFixTopic(t.id);
                  setRoute('grammar-fix');
                }}
                className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 hover:border-amber-400 transition-colors space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">{t.label}</span>
                  <span className="text-xs font-mono-num font-bold text-slate-500">{pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-amber-500 rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.tip}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Mixed-Type Checked Practice Banks */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-600 dark:text-sky-300" />
            Mixed Skill Banks (No Repeats)
          </h2>
          <span className="text-xs font-mono-num font-bold text-slate-500">
            {getBankSeenStats(ALL_LESSON_BANK_QUESTIONS, seenMap).seenCount}/{ALL_LESSON_BANK_QUESTIONS.length} seen
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { key: 'mixed_all', title: 'Full Mixed Set', desc: `${PRACTICE_TYPE_BANKS.mixed_all.length} checked Qs across all 5 types`, icon: Shuffle },
            { key: 'reorder_words', title: 'Reorder Words', desc: `${PRACTICE_TYPE_BANKS.reorder_words.length} tap-tile sentence puzzles`, icon: BookOpen },
            { key: 'listen_choose', title: 'Listen & Choose', desc: `${PRACTICE_TYPE_BANKS.listen_choose.length} audio listening items`, icon: Headphones },
            { key: 'speak_answer', title: 'Speak the Answer', desc: `${PRACTICE_TYPE_BANKS.speak_answer.length} mic & sentence drills`, icon: Mic },
          ].map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => startCheckedBankQuiz(m.key, m.title, 10)}
              className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 p-4 transition-all hover:-translate-y-0.5 space-y-1.5 shadow-sm"
            >
              <m.icon className="w-5 h-5 text-blue-700 dark:text-sky-300" />
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">{m.title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{m.desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Topic Drills */}
      <section className="space-y-3">
        <h2 className="font-display font-bold text-xl flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-teal-600" />
          Topic Drills (40+ Questions Each)
        </h2>
        <div className="flex flex-wrap gap-2.5">
          {['tenses', 'articles', 'prepositions', 'subject-verb', 'word choice', 'speaking', 'grammar', 'spelling', 'idiom', 'one_word', 'gk'].map((tp) => {
            const countLabel = PRACTICE_TYPE_BANKS[tp]?.length;
            return (
              <button
                key={tp}
                onClick={() => {
                  if (PRACTICE_TYPE_BANKS[tp]) {
                    startCheckedBankQuiz(tp, `${tp.replace(/_/g, ' ')} Practice`, 10);
                  } else {
                    startQuiz(buildTopicPracticeQuiz(user?.level || 'college', tp, 10, excludeIds), null, `topic-${tp}`);
                  }
                }}
                className="px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 text-sm font-semibold capitalize transition-colors"
              >
                {tp.replace(/_/g, ' ')}
                {countLabel ? <span className="ml-1.5 text-[11px] font-mono-num text-slate-400">{countLabel}</span> : null}
              </button>
            );
          })}
        </div>
      </section>

      {arcadeTab && (
        <Suspense fallback={null}>
          <SurpriseArcadeModal initialTab={arcadeTab} onClose={() => setArcadeTab(null)} />
        </Suspense>
      )}
    </div>
  );
}

