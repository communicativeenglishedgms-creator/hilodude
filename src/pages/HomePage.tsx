import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Clapperboard,
  Languages,
  LineChart,
  MessageSquare,
  Mic,
  MicOff,
  RefreshCw,
  Settings,
  Volume2,
  Wrench,
} from 'lucide-react';
import { useAppStore } from '@/src/store/useAppStore';
import { StudyBuildingMap, type BuildingRoomId } from '@/src/components/Home/StudyBuildingMap';
import { isSpeechRecognitionSupported, SpeechService } from '@/src/services/SpeechService';
import { canOffer3D } from '@/src/utils/deviceCapabilities';
import { todayISO } from '@/src/utils/helpers';
import type { StudyHotspotId } from '@/src/components/HomeStudyRoom/buildStudyRoom';

// Heavy interactive sections load lazily so first home visit stays tiny & fast on slow networks.
const LazyWordOfTheDayCard = lazy(() =>
  import('@/src/components/WordOfTheDay/WordOfTheDayCard').then((m) => ({
    default: m.WordOfTheDayCard,
  })),
);
const LazyStudyRoomCanvas = lazy(() =>
  import('@/src/components/HomeStudyRoom/StudyRoomCanvas').then((m) => ({
    default: m.StudyRoomCanvas,
  })),
);

interface QuickSample {
  question: string;
  modelOutline: string;
}

const LIGHT_WARMUP_QUESTIONS: QuickSample[] = [
  {
    question: 'Tell me briefly about yourself and what you are working on right now.',
    modelOutline: 'Start with your current role or course, add one key strength, and finish with your next goal.',
  },
  {
    question: 'Describe a small problem you solved recently and how you approached it.',
    modelOutline: 'State the problem in one sentence, explain the step you took, and share the result.',
  },
  {
    question: 'Why do you want to improve your spoken English for interviews or daily work?',
    modelOutline: 'Name one real situation where speaking clearly helps you and give one example.',
  },
];

const FEATURED_SCENES: Array<{ id: string; title: string; subtitle: string; level: string }> = [
  { id: 'tea-shop', title: 'Tea Shop Order', subtitle: 'Ask for tea, confirm quantity, and pay politely.', level: 'Easy' },
  { id: 'bus-directions', title: 'Bus Directions', subtitle: 'Ask which stop to take and confirm timing.', level: 'Easy' },
  { id: 'office-intro', title: 'First Day at Work', subtitle: 'Introduce yourself clearly to a new colleague.', level: 'Medium' },
  { id: 'clinic-visit', title: 'Doctor Visit', subtitle: 'Explain simple symptoms and confirm instructions.', level: 'Medium' },
  { id: 'bank-help', title: 'Bank Desk Request', subtitle: 'Ask about an account update or card issue.', level: 'Medium' },
  { id: 'job-call', title: 'Phone Screening Call', subtitle: 'Confirm interview time and ask one clear question.', level: 'Advanced' },
];

const HANDOFF_KEY = 'hilodude_reallife_scenario_id';

function checkSampleAnswer(question: string, answer: string): { status: string; note: string } {
  const cleaned = answer.trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return {
      status: 'No answer entered',
      note: 'Type or speak a short answer in two or three clear sentences.',
    };
  }
  if (words.length < 6) {
    return {
      status: 'Too short',
      note: 'Add one clear reason or example so the listener can follow your point.',
    };
  }
  const qTokens = question
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 4);
  const lower = cleaned.toLowerCase();
  const matched = qTokens.filter((t) => lower.includes(t));
  if (qTokens.length > 0 && matched.length === 0 && words.length < 18) {
    return {
      status: 'Check focus',
      note: 'Answer the question directly first, then add one concrete detail.',
    };
  }
  return {
    status: 'Clear draft',
    note: `You used ${words.length} words. Open the full interview studio for follow-up questions and structure feedback.`,
  };
}

export function HomePage() {
  const {
    user,
    theme,
    liteMode,
    reducedMotion,
    reports,
    grammarProgress,
    learnedWords,
    wordStreak,
    setRoute,
    setInterviewStartPhase,
    setWorldMode,
  } = useAppStore();

  const today = todayISO();
  const isDark = theme === 'dark';

  // Default to the crisp SVG study building map; 3D loads ONLY on capable devices when user opts in.
  const [show3D, setShow3D] = useState(false);
  const [offer3D, setOffer3D] = useState(false);
  useEffect(() => {
    setOffer3D(canOffer3D(liteMode, reducedMotion));
  }, [liteMode, reducedMotion]);

  // Real saved progress summary (no invented scores or mock counts)
  const topicsPractised = useMemo(
    () => grammarProgress.filter((g) => g.attemptCount > 0 || g.fixedCount > 0).length,
    [grammarProgress],
  );
  const reportScores = useMemo(
    () =>
      reports
        .slice()
        .reverse()
        .map((r) => r.overallScore)
        .filter((s): s is number => typeof s === 'number' && Number.isFinite(s) && s > 0),
    [reports],
  );
  const currentStreak = Math.max(user?.streak || 0, wordStreak || 0);

  // Lazy-load today's real Word of the Day for the rooftop calendar (keeps entry JS tiny)
  const [todayWord, setTodayWord] = useState<string | null>(null);
  const todayDateLabel = useMemo(() => {
    const parsed = new Date(`${today}T00:00:00`);
    return Number.isNaN(parsed.getTime())
      ? today
      : parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }, [today]);

  useEffect(() => {
    let active = true;
    import('@/src/constants/illustratedWordBank')
      .then((mod) => {
        if (!active) return;
        const hidden = useAppStore.getState().settings?.hiddenWordIds || [];
        const entry = mod.getIllustratedWordForDate(today, hidden);
        setTodayWord(entry.word);
      })
      .catch(() => {
        // leave calendar label neutral when offline/unavailable
      });
    return () => {
      active = false;
    };
  }, [today]);

  // Sample interview warm-up (voice requested ONLY when user clicks)
  const [sampleIdx, setSampleIdx] = useState(0);
  const sampleQ = LIGHT_WARMUP_QUESTIONS[sampleIdx] || LIGHT_WARMUP_QUESTIONS[0];
  const [sampleAnswer, setSampleAnswer] = useState('');
  const [sampleResult, setSampleResult] = useState<{ status: string; note: string } | null>(null);
  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);
  const [openingInterview, setOpeningInterview] = useState(false);
  const mountedRef = useRef(true);

  // Optional 3-question check loads offlineQuizBank dynamically ONLY when clicked
  const [quickQuizItems, setQuickQuizItems] = useState<
    Array<{ id: string; prompt: string; options: string[]; correctIndex: number; explanation: string }>
  | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [quizSeed, setQuizSeed] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      SpeechService.stopListening();
    };
  }, []);

  const loadQuickQuiz = async (nextSeed: number) => {
    setQuizLoading(true);
    setQuizError(null);
    try {
      const mod = await import('@/src/constants/offlineQuizBank');
      const level = user?.level || 'college';
      const built = mod.buildDailyQuiz(level, today, {
        size: 3,
        attemptNumber: nextSeed + 1,
        freshSeed: `home_${level}_${today}_${nextSeed}`,
      });
      if (mountedRef.current) {
        setQuickQuizItems(built.questions);
        setAnswers({});
        setQuizSeed(nextSeed);
      }
    } catch {
      if (mountedRef.current) {
        setQuizError('Could not load the quick check right now. You can open full lessons instead.');
      }
    } finally {
      if (mountedRef.current) setQuizLoading(false);
    }
  };

  const handleSampleMic = () => {
    if (listening) {
      SpeechService.stopListening();
      setListening(false);
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      setMicNote('Voice input is not supported in this browser. You can type your answer below.');
      return;
    }
    setMicNote(null);
    const ok = SpeechService.startListening({
      lang: 'en-IN',
      onTranscript: (finalText, interim) => {
        if (!mountedRef.current) return;
        const combined = `${finalText} ${interim}`.trim();
        if (combined) setSampleAnswer(combined);
      },
      onError: () => {
        if (!mountedRef.current) return;
        setListening(false);
        setMicNote('Microphone access was unavailable. Please type your answer instead.');
      },
      onEnd: () => {
        if (!mountedRef.current) return;
        setListening(false);
      },
    });
    if (ok) setListening(true);
    else setMicNote('Could not start microphone. Please type your answer below.');
  };

  const openInterview = useCallback(() => {
    if (openingInterview) return;
    setOpeningInterview(true);
    setWorldMode('interview');
    setInterviewStartPhase('setup');
    setRoute('interview');
  }, [openingInterview, setInterviewStartPhase, setRoute, setWorldMode]);

  const openScenario = (scenarioId: string) => {
    try {
      window.sessionStorage.setItem(HANDOFF_KEY, scenarioId);
    } catch {
      // ignore blocked storage
    }
    setWorldMode('talk');
    setInterviewStartPhase('reallife');
    setRoute('interview');
  };

  const handleRoomSelect = useCallback(
    (room: BuildingRoomId | StudyHotspotId) => {
      if (room === 'interview') {
        openInterview();
      } else if (room === 'learn') {
        setWorldMode('vocab');
        setRoute('learn');
      } else if (room === 'talk') {
        setWorldMode('talk');
        setInterviewStartPhase('reallife');
        setRoute('interview');
      } else if (room === 'cinema') {
        setRoute('scene-typing');
      } else if (room === 'tamil') {
        setWorldMode('tamil');
        setRoute('tamil-zone');
      } else if (room === 'progress') {
        setRoute('progress');
      } else if (room === 'word') {
        document.getElementById('home-word-of-the-day')?.scrollIntoView({
          behavior: reducedMotion || liteMode ? 'auto' : 'smooth',
        });
      }
    },
    [liteMode, openInterview, reducedMotion, setInterviewStartPhase, setRoute, setWorldMode],
  );

  const directoryItems: Array<{
    title: string;
    description: string;
    actionLabel: string;
    Icon: typeof Mic;
    onOpen: () => void;
  }> = [
    {
      title: 'Mock Interview Studio',
      description: 'Role-based questions, follow-ups, voice or typed answers, and saved reports.',
      actionLabel: 'Open interviews',
      Icon: Mic,
      onOpen: openInterview,
    },
    {
      title: 'Real-Life Talk',
      description: 'Everyday conversation scenes with levels, branching routes, and slow audio.',
      actionLabel: 'Choose a scenario',
      Icon: MessageSquare,
      onOpen: () => handleRoomSelect('talk'),
    },
    {
      title: 'Learning & Living English',
      description: 'Visual bookshelf, 24 structured lessons, and interactive sentence builder.',
      actionLabel: 'Open learning',
      Icon: BookOpen,
      onOpen: () => handleRoomSelect('learn'),
    },
    {
      title: 'Tamil Zone',
      description: 'Tamil-to-English word order practice, everyday phrases, and Tanglish help.',
      actionLabel: 'Open Tamil zone',
      Icon: Languages,
      onOpen: () => handleRoomSelect('tamil'),
    },
    {
      title: 'Cinema Practice',
      description: 'Subtitles, phrase strip, slow replay, shadowing, and video quality choice.',
      actionLabel: 'Open cinema',
      Icon: Clapperboard,
      onOpen: () => handleRoomSelect('cinema'),
    },
    {
      title: 'Daily Practice & Word Bank',
      description: 'Full Word of the Day calendar, saved vocabulary, and local review drills.',
      actionLabel: 'Open practice',
      Icon: CalendarDays,
      onOpen: () => setRoute('practice'),
    },
    {
      title: 'Grammar Fix',
      description: 'Short sentence correction exercises focusing on common speaking mistakes.',
      actionLabel: 'Open grammar fix',
      Icon: Wrench,
      onOpen: () => setRoute('grammar-fix'),
    },
    {
      title: 'Progress & Reports',
      description: 'Skill map from real saved work, weekly goal, and shareable teacher summary.',
      actionLabel: 'View progress',
      Icon: LineChart,
      onOpen: () => setRoute('progress'),
    },
    {
      title: 'Profile & Offline Packs',
      description: 'Level preference, Lite mode, theme switch, and downloadable offline packs.',
      actionLabel: 'Open settings',
      Icon: Settings,
      onOpen: () => setRoute('profile'),
    },
  ];

  const answeredCount = quickQuizItems
    ? quickQuizItems.filter((q) => answers[q.id] !== undefined).length
    : 0;
  const correctCount = quickQuizItems
    ? quickQuizItems.filter((q) => answers[q.id] === q.correctIndex).length
    : 0;

  return (
    <div className="space-y-10 sm:space-y-14">
      {/* 1. OPENING — Readable text and main actions first, beside the illustrated study building */}
      <section aria-labelledby="home-opening-title" className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        <div className="lg:col-span-5 space-y-5">
          <h1
            id="home-opening-title"
            className="font-display font-bold text-[clamp(1.75rem,4.2vw,2.9rem)] leading-[1.08] text-[var(--nb-ink)]"
          >
            Practise clear English for interviews and daily life
          </h1>
          <p className="text-[clamp(1rem,1.35vw,1.1rem)] text-[var(--nb-ink-soft)] leading-relaxed max-w-xl">
            A day of speaking: step from your study desk into lessons, real-life conversations, cinema phrases, Tamil word order, and mock interviews.
          </p>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
            <button
              type="button"
              onClick={openInterview}
              aria-busy={openingInterview}
              disabled={openingInterview}
              className="w-full sm:w-auto min-h-[52px] px-6 btn-primary text-base font-bold inline-flex items-center justify-center gap-2.5"
            >
              <Mic className="w-5 h-5 shrink-0" />
              <span>{openingInterview ? 'Opening interview…' : 'Start mock interview'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleRoomSelect('learn')}
              className="w-full sm:w-auto min-h-[52px] px-5 btn-secondary text-base font-bold inline-flex items-center justify-center gap-2"
            >
              <span>Start a lesson</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>

          {/* Real saved counts only */}
          <dl className="grid grid-cols-3 gap-2.5 pt-1 max-w-md">
            <div className="nb-surface border border-[var(--hd-rule)] px-3 py-2.5">
              <dt className="text-xs font-semibold text-[var(--nb-ink-soft)]">Streak</dt>
              <dd className="font-display font-bold text-xl font-mono-num text-[var(--nb-ink)]">
                {currentStreak} {currentStreak === 1 ? 'day' : 'days'}
              </dd>
            </div>
            <div className="nb-surface border border-[var(--hd-rule)] px-3 py-2.5">
              <dt className="text-xs font-semibold text-[var(--nb-ink-soft)]">Topics</dt>
              <dd className="font-display font-bold text-xl font-mono-num text-[var(--nb-ink)]">
                {topicsPractised}
              </dd>
            </div>
            <div className="nb-surface border border-[var(--hd-rule)] px-3 py-2.5">
              <dt className="text-xs font-semibold text-[var(--nb-ink-soft)]">Reports</dt>
              <dd className="font-display font-bold text-xl font-mono-num text-[var(--nb-ink)]">
                {reports.length}
              </dd>
            </div>
          </dl>
        </div>

        {/* Illustrated study building map (cutaway on tablet/desktop, stacked room cards on phones) */}
        <div className="lg:col-span-7 space-y-3">
          {show3D && offer3D ? (
            <div className="relative w-full h-[260px] sm:h-[340px] lg:h-[380px] rounded-[6px] overflow-hidden border border-[var(--hd-rule)] bg-[var(--nb-paper-muted)]">
              <Suspense
                fallback={
                  <StudyBuildingMap
                    completedLessons={topicsPractised}
                    reportScores={reportScores}
                    todayWord={todayWord}
                    todayDateLabel={todayDateLabel}
                    onSelectRoom={handleRoomSelect}
                  />
                }
              >
                <LazyStudyRoomCanvas
                  darkMode={isDark}
                  reducedMotion={reducedMotion}
                  wordText={todayWord || 'Speak'}
                  wordMeaning="Clear everyday English"
                  onSelectTarget={handleRoomSelect}
                  onFallbackToStill={() => setShow3D(false)}
                />
              </Suspense>
            </div>
          ) : (
            <StudyBuildingMap
              completedLessons={topicsPractised}
              reportScores={reportScores}
              todayWord={todayWord}
              todayDateLabel={todayDateLabel}
              onSelectRoom={handleRoomSelect}
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={openInterview}
              aria-busy={openingInterview}
              disabled={openingInterview}
              className="min-h-[48px] px-5 btn-primary text-sm sm:text-base font-bold inline-flex items-center gap-2"
            >
              <Mic className="w-4 h-4 shrink-0" />
              <span>{openingInterview ? 'Opening interview…' : 'Start mock interview'}</span>
            </button>

            {offer3D && (
              <button
                type="button"
                onClick={() => setShow3D((v) => !v)}
                className="min-h-[48px] px-3.5 rounded-[8px] border border-[var(--hd-rule)] bg-[var(--nb-paper-card)] text-xs sm:text-sm font-bold text-[var(--nb-ink-soft)] hover:text-[var(--nb-ink)] cursor-pointer"
              >
                {show3D ? 'Show building map' : 'Open 3D view'}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 2. INTERVIEW PRACTICE — Lightweight warm-up question */}
      <section aria-labelledby="home-interview-title" className="nb-surface border border-[var(--hd-rule)] p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 id="home-interview-title" className="font-display font-bold text-2xl sm:text-3xl text-[var(--nb-ink)]">
              Interview practice
            </h2>
            <p className="text-sm sm:text-base text-[var(--nb-ink-soft)]">
              Warm up with one question by typing or speaking when ready
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSampleIdx((i) => (i + 1) % LIGHT_WARMUP_QUESTIONS.length);
              setSampleAnswer('');
              setSampleResult(null);
            }}
            className="min-h-[48px] px-4 btn-secondary text-sm font-bold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Next question</span>
          </button>
        </div>

        <div className="rounded-[6px] bg-[var(--nb-paper)] border border-[var(--hd-rule)] p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="font-display font-bold text-lg sm:text-xl text-[var(--nb-ink)]">
            {sampleQ.question}
          </p>
          <button
            type="button"
            onClick={() => SpeechService.speak(sampleQ.question, { lang: 'en-IN', rate: 0.9 })}
            className="min-h-[48px] px-4 btn-secondary text-sm font-bold inline-flex items-center gap-1.5"
          >
            <Volume2 className="w-4 h-4" />
            <span>Hear question</span>
          </button>
        </div>

        <div className="space-y-2.5">
          <label htmlFor="home-interview-input" className="sr-only">
            Your answer
          </label>
          <textarea
            id="home-interview-input"
            rows={3}
            value={sampleAnswer}
            onChange={(e) => {
              setSampleAnswer(e.target.value);
              if (sampleResult) setSampleResult(null);
            }}
            placeholder="Write two or three clear sentences, or tap Answer by voice."
            className="w-full rounded-[6px] border border-[var(--hd-rule)] bg-[var(--nb-paper)] px-4 py-3 text-base text-[var(--nb-ink)] placeholder:text-[var(--nb-ink-soft)]/70"
          />

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              onClick={handleSampleMic}
              className={`w-full sm:w-auto min-h-[48px] px-4 text-sm font-bold inline-flex items-center justify-center gap-2 ${
                listening ? 'nb-btn nb-btn-red' : 'btn-secondary'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4 shrink-0" /> : <Mic className="w-4 h-4 shrink-0" />}
              <span>{listening ? 'Stop mic' : 'Answer by voice'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSampleResult(checkSampleAnswer(sampleQ.question, sampleAnswer))}
              className="w-full sm:w-auto min-h-[48px] px-5 btn-secondary text-sm font-bold inline-flex items-center justify-center gap-2"
            >
              <span>Check answer</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
            <button
              type="button"
              onClick={openInterview}
              aria-busy={openingInterview}
              disabled={openingInterview}
              className="w-full sm:w-auto min-h-[48px] px-5 btn-secondary text-sm font-bold sm:ml-auto inline-flex items-center justify-center gap-2"
            >
              <span>Open interview studio</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>

          {micNote && <p className="text-sm text-[var(--nb-ink-soft)]">{micNote}</p>}

          {sampleResult && (
            <div
              role="status"
              className="rounded-[6px] bg-[var(--nb-paper-muted)] border border-[var(--hd-rule)] px-4 py-3 text-sm space-y-1"
            >
              <p className="font-bold text-[var(--nb-ink)]">{sampleResult.status}</p>
              <p className="text-[var(--nb-ink-soft)]">{sampleResult.note}</p>
              <p className="text-[var(--nb-ink-soft)]">
                Suggested outline: <span className="text-[var(--nb-ink)]">{sampleQ.modelOutline}</span>
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 3. LEARNING — On-demand 3-question check so home loads cleanly on slow phones */}
      <section aria-labelledby="home-learning-title" className="nb-surface border border-[var(--hd-rule)] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 id="home-learning-title" className="font-display font-bold text-2xl sm:text-3xl text-[var(--nb-ink)]">
              Learning
            </h2>
            <p className="text-sm sm:text-base text-[var(--nb-ink-soft)]">
              Load a quick three-question check, browse the lesson bookshelf, or study through Tamil
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleRoomSelect('learn')}
              className="min-h-[48px] px-4 btn-secondary text-sm font-bold inline-flex items-center gap-1.5"
            >
              <span>Open bookshelf</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleRoomSelect('tamil')}
              className="min-h-[48px] px-4 btn-secondary text-sm font-bold inline-flex items-center gap-1.5"
            >
              <span>Tamil zone</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!quickQuizItems ? (
          <div className="rounded-[6px] bg-[var(--nb-paper)] border border-[var(--hd-rule)] p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--nb-ink-soft)]">
              Quick check loads on demand to save mobile data on slow networks.
            </p>
            <button
              type="button"
              disabled={quizLoading}
              onClick={() => void loadQuickQuiz(quizSeed)}
              className="min-h-[48px] px-5 btn-secondary text-sm font-bold inline-flex items-center gap-2"
            >
              <span>{quizLoading ? 'Loading questions…' : 'Start 3-question check'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-[var(--nb-ink)]">
                Three-question check
              </span>
              <div className="flex items-center gap-3">
                {answeredCount > 0 && (
                  <span className="text-sm font-mono-num font-bold text-[var(--nb-ink)]">
                    Score: {correctCount} / {quickQuizItems.length}
                  </span>
                )}
                <button
                  type="button"
                  disabled={quizLoading}
                  onClick={() => void loadQuickQuiz(quizSeed + 1)}
                  className="min-h-[44px] px-3.5 btn-secondary text-sm font-bold inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>New questions</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {quickQuizItems.map((q) => {
                const picked = answers[q.id];
                const isDone = picked !== undefined;
                return (
                  <div
                    key={q.id}
                    className="rounded-[6px] bg-[var(--nb-paper)] border border-[var(--hd-rule)] p-4 flex flex-col gap-3"
                  >
                    <p className="font-bold text-sm sm:text-base text-[var(--nb-ink)] leading-snug">
                      {q.prompt}
                    </p>
                    <div className="space-y-2 mt-auto">
                      {q.options.map((opt, oi) => {
                        const chosen = picked === oi;
                        const isRight = oi === q.correctIndex;
                        return (
                          <button
                            key={oi}
                            type="button"
                            disabled={isDone}
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                            className={`w-full min-h-[44px] px-3 py-2 text-left text-sm font-semibold rounded-[6px] border transition-colors cursor-pointer ${
                              isDone
                                ? isRight
                                  ? 'bg-[#2F6B4F] text-[#F6F0E4] border-[#2F6B4F]'
                                  : chosen
                                    ? 'bg-[#C83A28] text-[#F6F0E4] border-[#C83A28]'
                                    : 'bg-[var(--nb-paper-card)] text-[var(--nb-ink-soft)] border-[var(--hd-rule)]'
                                : 'bg-[var(--nb-paper-card)] text-[var(--nb-ink)] border-[var(--hd-rule)] hover:border-[#1D4ED8]'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {isDone && (
                      <p className="text-xs text-[var(--nb-ink-soft)] leading-relaxed border-t border-[var(--hd-rule)] pt-2">
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {quizError && <p className="text-sm text-[#C83A28] font-semibold">{quizError}</p>}
      </section>

      {/* 4. REAL-LIFE TALK — Lightweight preview cards */}
      <section aria-labelledby="home-talk-title" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 id="home-talk-title" className="font-display font-bold text-2xl sm:text-3xl text-[var(--nb-ink)]">
              Real-Life Talk
            </h2>
            <p className="text-sm sm:text-base text-[var(--nb-ink-soft)]">
              Illustrated everyday scenes with branching conversations, role swap, and slow audio
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleRoomSelect('talk')}
            className="w-full sm:w-auto min-h-[48px] px-5 btn-secondary text-sm font-bold inline-flex items-center justify-center gap-2"
          >
            <span>Choose a scenario</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {FEATURED_SCENES.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => openScenario(sc.id)}
              className="nb-surface border border-[var(--hd-rule)] hover:border-[#1D4ED8] p-4 text-left flex flex-col gap-2 cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-lg text-[var(--nb-ink)]">
                  {sc.title}
                </h3>
                <span className="text-xs font-bold font-mono-num text-[var(--nb-ink-soft)]">
                  {sc.level}
                </span>
              </div>
              <p className="text-sm text-[var(--nb-ink-soft)] leading-relaxed flex-1">
                {sc.subtitle}
              </p>
              <span className="text-sm font-bold text-[#C83A28] dark:text-[#EC6956] inline-flex items-center gap-1">
                Open scene <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 5. CINEMA — Screening room frame preview */}
      <section aria-labelledby="home-cinema-title" className="nb-surface border border-[var(--hd-rule)] p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-3">
          <h2 id="home-cinema-title" className="font-display font-bold text-2xl sm:text-3xl text-[var(--nb-ink)]">
            Cinema
          </h2>
          <p className="text-base text-[var(--nb-ink-soft)] leading-relaxed">
            Follow dialogue with subtitles, a quick phrase strip under the video, line repeat, shadowing, and a Low data quality switch.
          </p>
          <button
            type="button"
            onClick={() => handleRoomSelect('cinema')}
            className="w-full sm:w-auto min-h-[48px] px-5 btn-secondary text-sm font-bold inline-flex items-center justify-center gap-2"
          >
            <span>Open Cinema</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
        <div className="lg:col-span-5 rounded-[6px] bg-[#16243E] text-[#F6F0E4] p-5 border border-[var(--hd-rule)] space-y-3">
          <p className="text-xs font-bold font-mono-num text-[#F2DFB6]">SCREENING ROOM</p>
          <p className="font-display font-bold text-lg leading-snug">
            “Could you repeat that slowly, please?”
          </p>
          <div className="flex flex-wrap gap-2 text-xs font-semibold text-[#E8DFCE]">
            <span className="px-2.5 py-1 rounded-[4px] border border-[#3B527A]">Subtitles</span>
            <span className="px-2.5 py-1 rounded-[4px] border border-[#3B527A]">Line repeat</span>
            <span className="px-2.5 py-1 rounded-[4px] border border-[#3B527A]">Low data mode</span>
          </div>
        </div>
      </section>

      {/* 6. WORD OF THE DAY — Lazy-loaded turning calendar page */}
      <div id="home-word-of-the-day">
        <Suspense
          fallback={
            <section className="nb-surface border border-[var(--hd-rule)] p-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-xl text-[var(--nb-ink)]">Word of the Day</h2>
                <p className="text-sm text-[var(--nb-ink-soft)]">Loading today’s calendar page…</p>
              </div>
              <button
                type="button"
                onClick={() => setRoute('practice')}
                className="min-h-[48px] px-4 btn-secondary text-sm font-bold"
              >
                Open Word Bank
              </button>
            </section>
          }
        >
          <LazyWordOfTheDayCard compact />
        </Suspense>
        <p className="mt-2 text-xs text-[var(--nb-ink-soft)]">
          Learned so far: <span className="font-mono-num font-bold text-[var(--nb-ink)]">{learnedWords.length}</span> words ·{' '}
          <button
            type="button"
            onClick={() => setRoute('practice')}
            className="font-bold text-[#1D4ED8] dark:text-[#7FB6D9] underline underline-offset-2 cursor-pointer"
          >
            Open saved words and archive
          </button>
        </p>
      </div>

      {/* 7. EVERYTHING IN HILO DUDE */}
      <section aria-labelledby="home-directory-title" className="space-y-5">
        <div className="space-y-1">
          <h2 id="home-directory-title" className="font-display font-bold text-2xl sm:text-3xl text-[var(--nb-ink)]">
            Everything in HILO DUDE
          </h2>
          <p className="text-sm sm:text-base text-[var(--nb-ink-soft)]">
            Direct access to every room and offline setting
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {directoryItems.map(({ title, description, actionLabel, Icon, onOpen }) => (
            <button
              key={title}
              type="button"
              onClick={onOpen}
              className="nb-surface border border-[var(--hd-rule)] hover:border-[#1D4ED8] p-4 text-left flex flex-col gap-2 cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-[4px] bg-[var(--nb-paper-muted)] text-[var(--nb-ink)] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </span>
                <h3 className="font-display font-bold text-base sm:text-lg text-[var(--nb-ink)]">
                  {title}
                </h3>
              </div>
              <p className="text-sm text-[var(--nb-ink-soft)] leading-relaxed flex-1">
                {description}
              </p>
              <span className="text-sm font-bold text-[#1D4ED8] dark:text-[#7FB6D9] inline-flex items-center gap-1">
                {actionLabel} <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
