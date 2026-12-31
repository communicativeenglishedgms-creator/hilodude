import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Clapperboard,
  Languages,
  LineChart,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  RefreshCw,
  Settings,
  Volume2,
  Wrench,
} from 'lucide-react';
import { useAppStore } from '@/src/store/useAppStore';
import { ENGLISH_INTERVIEW_BANKS } from '@/src/constants/englishInterviewBank';
import { buildDailyQuiz } from '@/src/constants/offlineQuizBank';
import { REAL_LIFE_SCENARIOS } from '@/src/constants/scenarios';
import { getIllustratedWordForDate } from '@/src/constants/illustratedWordBank';
import { REAL_LIFE_SCENARIO_HANDOFF_KEY } from '@/src/components/Town/TownDioramaStaticSvg';
import { WordOfTheDayCard } from '@/src/components/WordOfTheDay/WordOfTheDayCard';
import { isSpeechRecognitionSupported, SpeechService } from '@/src/services/SpeechService';
import { todayISO } from '@/src/utils/helpers';
import type { StudyHotspotId } from '@/src/components/HomeStudyRoom/buildStudyRoom';
import studyRoomStill from '@/src/assets/images/study_room_still_1798705543766.jpg';

const LazyStudyRoomCanvas = lazy(() =>
  import('@/src/components/HomeStudyRoom/StudyRoomCanvas').then((m) => ({
    default: m.StudyRoomCanvas,
  })),
);

function shouldStartWithStillImage(liteMode: boolean, reducedMotion: boolean): boolean {
  if (typeof window === 'undefined') return true;
  if (liteMode || reducedMotion) return true;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;

  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean };
    deviceMemory?: number;
    hardwareConcurrency?: number;
  };
  if (nav.connection?.saveData) return true;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) return true;
  // Serve still image on low-memory or entry-level phones
  if (
    window.innerWidth < 600 &&
    ((typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 3) ||
      (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4))
  ) {
    return true;
  }

  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    return true;
  }

  return false;
}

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
    note: `You used ${words.length} words. Open the full interview studio to practise follow-up questions and structure feedback.`,
  };
}

export function HomePage() {
  const {
    user,
    settings,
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

  const level = user?.level || 'college';
  const today = todayISO();
  const isDark = theme === 'dark';

  // Lazy 3D study room gate (text renders first; Lite mode & weak devices keep still photo)
  const [mount3d, setMount3d] = useState(false);
  const [forceStill, setForceStill] = useState(false);
  const useStill = liteMode || reducedMotion || forceStill || !mount3d;

  useEffect(() => {
    if (shouldStartWithStillImage(liteMode, reducedMotion)) {
      setMount3d(false);
      return;
    }
    const timer = window.setTimeout(() => setMount3d(true), 120);
    return () => window.clearTimeout(timer);
  }, [liteMode, reducedMotion]);

  const handleFallbackToStill = useCallback(() => {
    setForceStill(true);
    setMount3d(false);
  }, []);

  // Real today's Word for the 3D desk calendar texture
  const todayWord = useMemo(
    () => getIllustratedWordForDate(today, settings.hiddenWordIds || []),
    [today, settings.hiddenWordIds],
  );

  // Saved real progress summary
  const topicsPractised = useMemo(
    () => grammarProgress.filter((g) => g.attemptCount > 0 || g.fixedCount > 0).length,
    [grammarProgress],
  );
  const currentStreak = Math.max(user?.streak || 0, wordStreak || 0);

  // Section 2: Sample Interview question (voice requested ONLY when user clicks)
  const sampleQuestions = useMemo(
    () => (ENGLISH_INTERVIEW_BANKS[level] || ENGLISH_INTERVIEW_BANKS.college).slice(0, 8),
    [level],
  );
  const [sampleIdx, setSampleIdx] = useState(0);
  const sampleQ = sampleQuestions[sampleIdx] || sampleQuestions[0];
  const [sampleAnswer, setSampleAnswer] = useState('');
  const [sampleResult, setSampleResult] = useState<{ status: string; note: string } | null>(null);
  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);
  const [openingInterview, setOpeningInterview] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      SpeechService.stopListening();
    };
  }, []);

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

  // Section 3: 3-question Learning challenge from checked local quiz bank
  const [challengeSeed, setChallengeSeed] = useState(0);
  const challengeQuiz = useMemo(
    () =>
      buildDailyQuiz(level, today, {
        size: 3,
        attemptNumber: challengeSeed + 1,
        freshSeed: `home_${level}_${today}_${challengeSeed}`,
      }),
    [level, today, challengeSeed],
  );
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const answeredCount = challengeQuiz.questions.filter((q) => answers[q.id] !== undefined).length;
  const correctCount = challengeQuiz.questions.filter(
    (q) => answers[q.id] === q.correctIndex,
  ).length;

  // Section 4: Real-Life Talk scenario picker
  const featuredScenarios = useMemo(() => REAL_LIFE_SCENARIOS.slice(0, 6), []);

  const openScenario = (scenarioId: string) => {
    try {
      window.sessionStorage.setItem(REAL_LIFE_SCENARIO_HANDOFF_KEY, scenarioId);
    } catch {
      // sessionStorage may be blocked in private iframes
    }
    setWorldMode('talk');
    setInterviewStartPhase('reallife');
    setRoute('interview');
  };

  const openInterview = () => {
    if (openingInterview) return;
    setOpeningInterview(true);
    setWorldMode('interview');
    setInterviewStartPhase('setup');
    setRoute('interview');
  };

  const handle3dTarget = useCallback(
    (target: StudyHotspotId) => {
      if (target === 'interview') {
        openInterview();
      } else if (target === 'learn') {
        setWorldMode('vocab');
        setRoute('learn');
      } else if (target === 'talk') {
        setWorldMode('talk');
        setInterviewStartPhase('reallife');
        setRoute('interview');
      } else if (target === 'cinema') {
        setRoute('scene-typing');
      } else if (target === 'word') {
        document.getElementById('home-word-of-the-day')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reducedMotion],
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
      description: '20 everyday conversation scenes with difficulty levels and practical tasks.',
      actionLabel: 'Choose a scenario',
      Icon: MessageSquare,
      onOpen: () => {
        setWorldMode('talk');
        setInterviewStartPhase('reallife');
        setRoute('interview');
      },
    },
    {
      title: 'Living English & Lessons',
      description: 'Interactive sentence experiments and 24 structured lessons with unlimited review.',
      actionLabel: 'Open learning',
      Icon: BookOpen,
      onOpen: () => {
        setWorldMode('vocab');
        setRoute('learn');
      },
    },
    {
      title: 'Learn English Through Tamil',
      description: 'Clear Tamil explanations, sentence patterns, and everyday pronunciation support.',
      actionLabel: 'Open Tamil zone',
      Icon: Languages,
      onOpen: () => {
        setWorldMode('tamil');
        setRoute('tamil-zone');
      },
    },
    {
      title: 'Movie Cinema Practice',
      description: 'Subtitles, replay, slow playback, shadowing, and saved dialogue phrases.',
      actionLabel: 'Open cinema',
      Icon: Clapperboard,
      onOpen: () => setRoute('scene-typing'),
    },
    {
      title: 'Daily Practice & Word Bank',
      description: 'Full Word of the Day archive, saved vocabulary list, and mixed local drills.',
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
      title: 'Progress & Teacher Report',
      description: 'Saved streaks, weak areas, recommended next steps, and printable summary.',
      actionLabel: 'View progress',
      Icon: LineChart,
      onOpen: () => setRoute('progress'),
    },
    {
      title: 'Profile & Settings',
      description: 'Level preference, Lite mode, theme switch, and saved account details.',
      actionLabel: 'Open settings',
      Icon: Settings,
      onOpen: () => setRoute('profile'),
    },
  ];

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* 1. OPENING — Heading, one sentence, Start mock interview button, interactive study room, next section peeking into view */}
      <section aria-labelledby="home-opening-title" className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        <div className="lg:col-span-5 space-y-5">
          <h1
            id="home-opening-title"
            className="font-display font-bold text-[clamp(1.75rem,4.5vw,3rem)] leading-[1.1] text-[var(--nb-ink)]"
          >
            Practise clear English for interviews and daily life
          </h1>
          <p className="text-[clamp(1rem,1.4vw,1.125rem)] text-[var(--nb-ink-soft)] leading-relaxed max-w-xl">
            Build calm, accurate speaking habits through structured interviews, interactive lessons, real-life dialogues, and Tamil explanations.
          </p>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
            <button
              type="button"
              onClick={openInterview}
              aria-busy={openingInterview}
              disabled={openingInterview}
              className="w-full sm:w-auto min-h-[52px] px-6 btn-primary text-base font-bold inline-flex items-center justify-center gap-2.5"
            >
              {openingInterview ? (
                <Loader2 className="w-5 h-5 animate-spin shrink-0" />
              ) : (
                <Mic className="w-5 h-5 shrink-0" />
              )}
              <span>{openingInterview ? 'Opening interview…' : 'Start mock interview'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setWorldMode('vocab');
                setRoute('learn');
              }}
              className="w-full sm:w-auto min-h-[52px] px-5 btn-secondary text-base font-bold inline-flex items-center justify-center gap-2"
            >
              <span>Start a lesson</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>

          {/* Saved real progress & daily streak (from store only) */}
          <dl className="grid grid-cols-3 gap-2.5 pt-2 max-w-md">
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

        {/* Interactive 3D Study Room + accessible standard navigation buttons */}
        <div className="lg:col-span-7 space-y-2.5">
          <div className="relative w-full h-[260px] sm:h-[340px] lg:h-[380px] rounded-[4px] overflow-hidden border border-[var(--hd-rule)] bg-[var(--nb-paper-muted)]">
            {useStill ? (
              <img
                src={studyRoomStill}
                alt="Study desk prepared with notebook, book, and chairs"
                className="w-full h-full object-cover"
              />
            ) : (
              <Suspense
                fallback={
                  <img
                    src={studyRoomStill}
                    alt="Study desk prepared with notebook, book, and chairs"
                    className="w-full h-full object-cover"
                  />
                }
              >
                <LazyStudyRoomCanvas
                  darkMode={isDark}
                  reducedMotion={reducedMotion}
                  wordText={todayWord.word}
                  wordMeaning={todayWord.meaning}
                  onSelectTarget={handle3dTarget}
                  onFallbackToStill={handleFallbackToStill}
                />
              </Suspense>
            )}
          </div>

          <div className="flex flex-wrap gap-2" aria-label="Study room shortcuts">
            {(
              [
                ['interview', 'Desk: Interview'],
                ['learn', 'Book: Learning'],
                ['talk', 'Chairs: Real-Life Talk'],
                ['cinema', 'Screen: Cinema'],
                ['word', 'Calendar: Word of the Day'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => handle3dTarget(id)}
                className="min-h-[48px] px-3.5 btn-secondary text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
              >
                <span>{label}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. INTERVIEW PRACTICE — One sample question answered by voice or typing */}
      <section aria-labelledby="home-interview-title" className="nb-surface border border-[var(--hd-rule)] p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 id="home-interview-title" className="font-display font-bold text-2xl sm:text-3xl text-[var(--nb-ink)]">
              Interview practice
            </h2>
            <p className="text-sm sm:text-base text-[var(--nb-ink-soft)]">
              Try one question here by typing or clicking the microphone when ready
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSampleIdx((i) => (i + 1) % sampleQuestions.length);
              setSampleAnswer('');
              setSampleResult(null);
            }}
            className="min-h-[48px] px-4 btn-secondary text-sm font-bold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Next question</span>
          </button>
        </div>

        <div className="rounded-[4px] bg-[var(--nb-paper)] border border-[var(--hd-rule)] p-4 flex flex-wrap items-center justify-between gap-3">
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
            placeholder="Write a two- or three-sentence answer, or use the microphone button below."
            className="w-full rounded-[4px] border border-[var(--hd-rule)] bg-[var(--nb-paper)] px-4 py-3 text-base text-[var(--nb-ink)] placeholder:text-[var(--nb-ink-soft)]/70"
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
              className="rounded-[4px] bg-[var(--nb-paper-muted)] border border-[var(--hd-rule)] px-4 py-3 text-sm space-y-1"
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

      {/* 3. LEARNING — 3-question challenge, lessons, and the Tamil zone */}
      <section aria-labelledby="home-learning-title" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 id="home-learning-title" className="font-display font-bold text-2xl sm:text-3xl text-[var(--nb-ink)]">
              Learning
            </h2>
            <p className="text-sm sm:text-base text-[var(--nb-ink-soft)]">
              Complete a quick three-question check, open full lessons, or study through Tamil
            </p>
          </div>
          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => {
                setWorldMode('vocab');
                setRoute('learn');
              }}
              className="w-full sm:w-auto min-h-[48px] px-5 btn-secondary text-sm font-bold inline-flex items-center justify-center gap-2"
            >
              <span>Start a lesson</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => {
                setWorldMode('tamil');
                setRoute('tamil-zone');
              }}
              className="w-full sm:w-auto min-h-[48px] px-5 btn-secondary text-sm font-bold inline-flex items-center justify-center gap-2"
            >
              <span>Open Tamil zone</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>

        <div className="nb-surface border border-[var(--hd-rule)] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display font-bold text-lg text-[var(--nb-ink)]">
              Three-question challenge
            </h3>
            <div className="flex items-center gap-3">
              {answeredCount > 0 && (
                <span className="text-sm font-mono-num font-bold text-[var(--nb-ink)]">
                  Score: {correctCount} / {challengeQuiz.questions.length}
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  setChallengeSeed((s) => s + 1);
                  setAnswers({});
                }}
                className="min-h-[48px] px-4 btn-secondary text-sm font-bold inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>New questions</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {challengeQuiz.questions.map((q) => {
              const picked = answers[q.id];
              const isDone = picked !== undefined;
              return (
                <div
                  key={q.id}
                  className="rounded-[4px] bg-[var(--nb-paper)] border border-[var(--hd-rule)] p-4 flex flex-col gap-3"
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
                          className={`w-full min-h-[40px] px-3 py-2 text-left text-sm font-semibold rounded-[4px] border transition-colors cursor-pointer ${
                            isDone
                              ? isRight
                                ? 'bg-[#2F6B4F] text-[#F6F0E4] border-[#2F6B4F]'
                                : chosen
                                  ? 'bg-[#D9432F] text-[#F6F0E4] border-[#D9432F]'
                                  : 'bg-[var(--nb-paper-card)] text-[var(--nb-ink-soft)] border-[var(--hd-rule)]'
                              : 'bg-[var(--nb-paper-card)] text-[var(--nb-ink)] border-[var(--hd-rule)] hover:border-[#3D7EA6]'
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
      </section>

      {/* 4. REAL-LIFE TALK — Choose a scenario */}
      <section aria-labelledby="home-talk-title" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 id="home-talk-title" className="font-display font-bold text-2xl sm:text-3xl text-[var(--nb-ink)]">
              Real-Life Talk
            </h2>
            <p className="text-sm sm:text-base text-[var(--nb-ink-soft)]">
              Choose an everyday situation to practise natural English with no locked levels
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setWorldMode('talk');
              setInterviewStartPhase('reallife');
              setRoute('interview');
            }}
            className="w-full sm:w-auto min-h-[48px] px-5 btn-secondary text-sm font-bold inline-flex items-center justify-center gap-2"
          >
            <span>Choose a scenario</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {featuredScenarios.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => openScenario(sc.id)}
              className="nb-surface border border-[var(--hd-rule)] hover:border-[#3D7EA6] p-4 text-left flex flex-col gap-2 cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-lg text-[var(--nb-ink)]">
                  {sc.title}
                </h3>
                <span className="text-xs font-bold text-[#2F6485] dark:text-[#7FB6D9]">
                  {sc.difficulty || 'Easy'}
                </span>
              </div>
              <p className="text-sm text-[var(--nb-ink-soft)] leading-relaxed flex-1">
                {sc.subtitle}
              </p>
              <span className="text-sm font-bold text-[#D9432F] dark:text-[#EC6956] inline-flex items-center gap-1">
                Start scene <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 5. CINEMA — Calm preview of the existing feature */}
      <section aria-labelledby="home-cinema-title" className="nb-surface border border-[var(--hd-rule)] p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-3">
          <h2 id="home-cinema-title" className="font-display font-bold text-2xl sm:text-3xl text-[var(--nb-ink)]">
            Cinema
          </h2>
          <p className="text-base text-[var(--nb-ink-soft)] leading-relaxed">
            Practise listening and typing real dialogue lines with subtitles, slow 0.75× playback, instant replay, shadowing drills, and saved phrases from your sessions.
          </p>
          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setRoute('scene-typing')}
              className="w-full sm:w-auto min-h-[48px] px-5 btn-secondary text-sm font-bold inline-flex items-center justify-center gap-2"
            >
              <span>Open Cinema</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
        <div className="lg:col-span-5 rounded-[4px] bg-[#1C1B19] text-[#F6F0E4] p-5 border border-[var(--hd-rule)] space-y-3">
          <p className="text-xs font-bold text-[#7FB6D9]">Dialogue practice preview</p>
          <p className="font-display font-bold text-lg leading-snug">
            “Could you repeat that slowly, please?”
          </p>
          <div className="flex flex-wrap gap-2 text-xs font-semibold text-[#C9C0AE]">
            <span className="px-2.5 py-1 rounded-[4px] bg-[#2D2A25]">Subtitles</span>
            <span className="px-2.5 py-1 rounded-[4px] bg-[#2D2A25]">0.75× slow replay</span>
            <span className="px-2.5 py-1 rounded-[4px] bg-[#2D2A25]">Saved phrases</span>
          </div>
        </div>
      </section>

      {/* 6. WORD OF THE DAY — Meaning, Tamil meaning, example, pronunciation */}
      <div id="home-word-of-the-day">
        <WordOfTheDayCard compact />
        <p className="mt-2 text-xs text-[var(--nb-ink-soft)]">
          Learned so far: <span className="font-mono-num font-bold text-[var(--nb-ink)]">{learnedWords.length}</span> words ·{' '}
          <button
            type="button"
            onClick={() => setRoute('practice')}
            className="font-bold text-[#2F6485] dark:text-[#7FB6D9] underline underline-offset-2 cursor-pointer"
          >
            Open saved words and quiz
          </button>
        </p>
      </div>

      {/* 7. EVERYTHING IN HILO DUDE — Complete feature directory */}
      <section aria-labelledby="home-directory-title" className="space-y-5">
        <div className="space-y-1">
          <h2 id="home-directory-title" className="font-display font-bold text-2xl sm:text-3xl text-[var(--nb-ink)]">
            Everything in HILO DUDE
          </h2>
          <p className="text-sm sm:text-base text-[var(--nb-ink-soft)]">
            Direct access to every learning tool in your account
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {directoryItems.map(({ title, description, actionLabel, Icon, onOpen }) => (
            <button
              key={title}
              type="button"
              onClick={onOpen}
              className="nb-surface border border-[var(--hd-rule)] hover:border-[#3D7EA6] p-4 text-left flex flex-col gap-2 cursor-pointer transition-colors"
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
              <span className="text-sm font-bold text-[#2F6485] dark:text-[#7FB6D9] inline-flex items-center gap-1">
                {actionLabel} <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
