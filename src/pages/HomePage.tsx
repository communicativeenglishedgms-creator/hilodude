import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Check,
  Play,
  Store,
  X,
} from 'lucide-react';
import { useAppStore } from '@/src/store/useAppStore';
import { BADGES, resolveBadgeId } from '@/src/constants/badges';
import { BuddyAvatar } from '@/src/components/Avatar/BuddyAvatar';
import { BadgeArtwork } from '@/src/components/Badges/BadgeArtwork';
import { WordOfTheDayCard } from '@/src/components/WordOfTheDay/WordOfTheDayCard';
import {
  CinemaTileArt,
  HeroBuddyBackdrop,
  LearnTileArt,
  MissionPracticeIcon,
  MissionSpeakIcon,
  MissionWordIcon,
  PracticeTileArt,
  ProgressTileArt,
  SpeakTileArt,
  StreakFlameArt,
  WavingHandBadge,
} from '@/src/components/Home/HomeArtwork';
import { SpeechService } from '@/src/services/SpeechService';
import { todayISO } from '@/src/utils/helpers';

/**
 * Lightweight scroll-reveal wrapper using compositor-only transform & opacity.
 * Immediately visible when reduced motion is enabled or IntersectionObserver is absent.
 */
function GallerySection({
  children,
  reducedMotion,
  className = '',
  id,
  ariaLabel,
}: {
  children: React.ReactNode;
  reducedMotion: boolean;
  className?: string;
  id?: string;
  ariaLabel?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(
    () => reducedMotion || typeof window === 'undefined' || !('IntersectionObserver' in window)
  );

  useEffect(() => {
    if (reducedMotion || visible) return;
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );
    observer.observe(node);
    // Safety timer so content is never trapped invisible
    const safety = window.setTimeout(() => setVisible(true), 600);
    return () => {
      observer.disconnect();
      window.clearTimeout(safety);
    };
  }, [reducedMotion, visible]);

  return (
    <section
      ref={ref}
      id={id}
      aria-label={ariaLabel}
      className={`${className} ${
        reducedMotion
          ? ''
          : 'transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]'
      } ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
    >
      {children}
    </section>
  );
}

/**
 * Curated motion-design gallery Home page:
 * 1. Hero — confident typography, clear purpose line, waving buddy stage, single primary CTA
 * 2. Live feature showcase — large bento cards with finished SVG previews
 * 3. Word of the Day — illustrated daily card
 * 4. Today's plan — 3 live-tracked steps
 * 5. Progress — real streak, level, XP, and next badge (no invented stats)
 * 6. About this project — skills covered and how it works
 */
export function HomePage() {
  const {
    user,
    resumableInterview,
    settings,
    prefs,
    reducedMotion,
    learnedWords,
    attempts,
    reports,
    setRoute,
    setActiveSetup,
    setInterviewStartPhase,
  } = useAppStore();

  const [speakOpen, setSpeakOpen] = useState(false);

  const today = todayISO();

  const missionWordDone = useMemo(
    () => learnedWords.some((w) => w.dateKey === today),
    [learnedWords, today]
  );
  const missionPracticeDone = useMemo(
    () => attempts.some((a) => (a.completedAt || '').startsWith(today)),
    [attempts, today]
  );
  const missionSpeakDone = useMemo(
    () => reports.some((r) => (r.createdAt || '').startsWith(today)),
    [reports, today]
  );

  const nextBadge = useMemo(() => {
    const owned = new Set((user?.badges || []).map(resolveBadgeId));
    return BADGES.find((b) => !b.secret && !owned.has(b.id)) || BADGES[0];
  }, [user?.badges]);

  if (!user) return null;

  const doneCount = [missionWordDone, missionPracticeDone, missionSpeakDone].filter(Boolean).length;

  function handlePrimaryStart() {
    if (resumableInterview) {
      setActiveSetup({
        topicType: resumableInterview.topicType,
        subject: (resumableInterview.subject || undefined) as never,
        questionLimit: resumableInterview.questionLimit,
        cameraEnabled: false,
        audioOnly: true,
        typedMode: false,
        judgeId: resumableInterview.judgeId,
        resumeInterview: resumableInterview,
      });
      setRoute('interview-live');
      return;
    }
    setInterviewStartPhase('setup');
    setRoute('interview');
  }

  function openInterview() {
    setSpeakOpen(false);
    setInterviewStartPhase('setup');
    setRoute('interview');
  }

  function openRealLife() {
    setSpeakOpen(false);
    setInterviewStartPhase('reallife');
    setRoute('interview');
  }

  function scrollToWordOfTheDay() {
    document
      .getElementById('home-word-of-day')
      ?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
  }

  const featuredPrimary = [
    {
      id: 'speak',
      title: 'Speak',
      meta: '5 interviewers · Voice & camera',
      hook: 'Practice realistic interviews and everyday conversations with feedback grounded in what you actually said.',
      art: <SpeakTileArt reducedMotion={reducedMotion} />,
      span: 'lg:col-span-7',
      onClick: () => setSpeakOpen(true),
    },
    {
      id: 'cinema',
      title: 'Cinema',
      meta: '3 modes · Fill, Hints & Listen',
      hook: 'Train listening and typing accuracy line by line with real movie dialogue and progressive dictation modes.',
      art: <CinemaTileArt reducedMotion={reducedMotion} />,
      span: 'lg:col-span-5',
      onClick: () => setRoute('scene-typing'),
    },
  ];

  const featuredSecondary = [
    {
      id: 'learn',
      title: 'Learn',
      meta: 'Grammar & structure',
      hook: 'Clear visual explanations that turn tricky English rules into everyday habits.',
      art: <LearnTileArt reducedMotion={reducedMotion} />,
      onClick: () => setRoute('learn'),
    },
    {
      id: 'practice',
      title: 'Practice',
      meta: 'Quizzes & drills',
      hook: 'Short focused rounds designed to reinforce speed, recall, and sentence clarity.',
      art: <PracticeTileArt reducedMotion={reducedMotion} />,
      onClick: () => setRoute('practice'),
    },
    {
      id: 'progress',
      title: 'Progress',
      meta: 'Scores & reports',
      hook: 'Review past interview transcripts, accuracy trends, and earned milestones.',
      art: <ProgressTileArt reducedMotion={reducedMotion} />,
      onClick: () => setRoute('progress'),
    },
  ];

  const planSteps = [
    {
      id: 'word',
      label: 'Learn today’s word',
      detail: 'Listen, check meaning, and save',
      done: missionWordDone,
      icon: <MissionWordIcon />,
      onClick: scrollToWordOfTheDay,
    },
    {
      id: 'practice',
      label: 'Complete a practice quiz',
      detail: 'One quick drill to sharpen accuracy',
      done: missionPracticeDone,
      icon: <MissionPracticeIcon />,
      onClick: () => setRoute('practice'),
    },
    {
      id: 'speak',
      label: 'Finish a speaking round',
      detail: 'Interview Room or Real-Life Talk',
      done: missionSpeakDone,
      icon: <MissionSpeakIcon />,
      onClick: () => setSpeakOpen(true),
    },
  ];

  const skillsCovered = [
    {
      title: 'Speaking & Pronunciation',
      desc: 'Voice-first interview rounds across HR, college, job, teamwork, and debate topics.',
    },
    {
      title: 'Active Listening',
      desc: 'Replayable movie dictation across three difficulty modes without guessing from hints.',
    },
    {
      title: 'Grammar & Structure',
      desc: 'Structured visual lessons paired with interactive correction exercises.',
    },
    {
      title: 'Everyday Vocabulary',
      desc: 'Curated daily words with clear illustrations, Tamil support, and short examples.',
    },
  ];

  const howItWorks = [
    {
      num: '01.',
      title: 'Choose a focus',
      desc: 'Start an interview round, enter the cinema hall, or pick a short grammar lesson.',
    },
    {
      num: '02.',
      title: 'Respond naturally',
      desc: 'Speak into your microphone or type your answers with calm, clear prompts.',
    },
    {
      num: '03.',
      title: 'Review honest feedback',
      desc: 'See relevance checks, transcripts, accuracy scores, and weak lines worth replaying.',
    },
  ];

  return (
    <div className="w-full max-w-6xl mx-auto space-y-10 sm:space-y-12 pb-10">
      {/* 1. HERO: Curated studio stage with confident typography, clear purpose line & single CTA */}
      <section
        aria-label="Welcome"
        className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-900 shadow-sm"
      >
        <HeroBuddyBackdrop reducedMotion={reducedMotion} />

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 items-center gap-6 px-6 py-8 sm:px-10 sm:py-11">
          <div className="md:col-span-8 space-y-4 text-center md:text-left">
            <p className="text-xs sm:text-sm font-semibold tracking-wide text-indigo-700 dark:text-indigo-300">
              English Fluency Studio
            </p>
            <h1 className="font-display font-extrabold text-3xl sm:text-5xl lg:text-[3.25rem] tracking-tight leading-[1.08] text-slate-900 dark:text-white">
              Hi, {user.displayName}.
            </h1>
            <p className="text-base sm:text-lg text-slate-700 dark:text-slate-300 max-w-xl mx-auto md:mx-0 leading-relaxed">
              {resumableInterview
                ? 'Your previous speaking session is ready whenever you want to continue.'
                : 'Practical English speaking, listening, and grammar — built for daily fluency.'}
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-center md:items-start gap-3 justify-center md:justify-start">
              <button
                type="button"
                onClick={handlePrimaryStart}
                className="w-full sm:w-auto min-h-[52px] px-8 py-3 rounded-xl bg-slate-900 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 active:scale-[0.99] text-white font-display font-bold text-lg inline-flex items-center justify-center gap-2.5 transition-[background-color,transform] duration-200 whitespace-nowrap cursor-pointer"
              >
                {resumableInterview ? <Play className="w-5 h-5 fill-current" /> : <ArrowRight className="w-5 h-5" />}
                <span>{resumableInterview ? 'Continue session' : 'Start speaking'}</span>
              </button>
            </div>
          </div>

          <div className="md:col-span-4 flex items-center justify-center">
            <div className="relative">
              <div className={reducedMotion ? '' : 'buddy-float'}>
                <BuddyAvatar
                  buddyId={user.buddyId}
                  size="lg"
                  accessory={String(prefs?.buddyAccessory || 'none')}
                  customBuddies={settings.customBuddies}
                  onTap={() => SpeechService.speak(`Hi ${user.displayName}! Ready to practice?`, { rate: 0.96 })}
                />
              </div>
              <div className="absolute -top-2 -right-3 pointer-events-none">
                <WavingHandBadge reducedMotion={reducedMotion} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. LIVE FEATURE SHOWCASE: Curated gallery bento grid with finished SVG previews */}
      <GallerySection reducedMotion={reducedMotion} ariaLabel="Main activities" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white">
            Practice gallery
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Choose a studio room to begin
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {featuredPrimary.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`${item.span} group text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 overflow-hidden transition-[border-color,transform] duration-200 hover:-translate-y-0.5 flex flex-col cursor-pointer`}
            >
              <div className="w-full aspect-[16/9] overflow-hidden border-b border-slate-100 dark:border-slate-800">
                <div className={`w-full h-full ${reducedMotion ? '' : 'transition-transform duration-300 group-hover:scale-[1.025]'}`}>
                  {item.art}
                </div>
              </div>
              <div className="p-5 sm:p-6 flex flex-col gap-1.5 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors shrink-0" />
                </div>
                <p className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
                  {item.meta}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-0.5">
                  {item.hook}
                </p>
              </div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {featuredSecondary.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className="group text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 overflow-hidden transition-[border-color,transform] duration-200 hover:-translate-y-0.5 flex flex-col cursor-pointer"
            >
              <div className="w-full aspect-[14/9] overflow-hidden border-b border-slate-100 dark:border-slate-800">
                <div className={`w-full h-full ${reducedMotion ? '' : 'transition-transform duration-300 group-hover:scale-[1.03]'}`}>
                  {item.art}
                </div>
              </div>
              <div className="p-5 flex flex-col gap-1 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-lg sm:text-xl text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors shrink-0" />
                </div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {item.meta}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-snug pt-0.5">
                  {item.hook}
                </p>
              </div>
            </button>
          ))}
        </div>
      </GallerySection>

      {/* 3. WORD OF THE DAY (illustrated card) */}
      <GallerySection reducedMotion={reducedMotion} id="home-word-of-day" ariaLabel="Word of the day">
        <WordOfTheDayCard compact />
      </GallerySection>

      {/* 4. TODAY'S PLAN (3 live-tracked steps) */}
      <GallerySection
        reducedMotion={reducedMotion}
        ariaLabel="Today's plan"
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-5"
      >
        <div className="flex items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
              Today&apos;s plan
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Three small steps to keep momentum steady
            </p>
          </div>
          <span className="font-mono-num text-sm font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
            {doneCount} / 3 completed
          </span>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {planSteps.map((step) => (
            <button
              key={step.id}
              type="button"
              onClick={step.onClick}
              className="w-full min-h-[68px] py-4 flex items-center gap-4 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 -mx-2 px-2 rounded-xl transition-colors cursor-pointer"
            >
              {step.icon}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-base text-slate-900 dark:text-white leading-snug">
                  {step.label}
                </p>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  {step.detail}
                </p>
              </div>
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${
                  step.done
                    ? 'bg-emerald-600 border-emerald-700 text-white'
                    : 'bg-transparent border-slate-300 dark:border-slate-600 text-transparent'
                }`}
                aria-hidden="true"
              >
                <Check className="w-4 h-4 stroke-[3]" />
              </span>
            </button>
          ))}
        </div>
      </GallerySection>

      {/* 5. PROGRESS (real streak, level, XP, and next badge — zero invented stats) */}
      <GallerySection reducedMotion={reducedMotion} ariaLabel="Your progress" className="space-y-4">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-3 flex items-end justify-between gap-3">
          <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Your progress
          </h2>
          <button
            type="button"
            onClick={() => setRoute('progress')}
            className="text-sm font-semibold text-indigo-700 dark:text-indigo-300 hover:underline whitespace-nowrap cursor-pointer"
          >
            View full report
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Streak */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex items-center gap-4">
            <StreakFlameArt reducedMotion={reducedMotion} active={user.streak > 0} />
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Current streak
              </p>
              <p className="font-display font-bold text-2xl font-mono-num text-slate-900 dark:text-white leading-tight">
                {user.streak} {user.streak === 1 ? 'day' : 'days'}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {user.streak > 0 ? 'Active daily practice' : 'Complete a step to begin'}
              </p>
            </div>
          </div>

          {/* Real Level & XP */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-center">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Level & experience
            </p>
            <p className="font-display font-bold text-2xl font-mono-num text-slate-900 dark:text-white leading-tight mt-0.5">
              Level {user.level}
            </p>
            <p className="font-mono-num text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              {user.xp} XP earned
            </p>
          </div>

          {/* Next badge */}
          <button
            type="button"
            onClick={() => setRoute('progress')}
            className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 p-5 flex items-center gap-4 transition-colors cursor-pointer"
          >
            <div className="shrink-0">
              <BadgeArtwork badge={nextBadge} earned={false} size={52} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Next badge
              </p>
              <p className="font-display font-bold text-lg text-slate-900 dark:text-white truncate">
                {nextBadge.name}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                {nextBadge.hint}
              </p>
            </div>
          </button>
        </div>
      </GallerySection>

      {/* 6. ABOUT THIS PROJECT (skills covered & how it works — strictly honest, zero invented claims) */}
      <GallerySection
        reducedMotion={reducedMotion}
        ariaLabel="About this project"
        className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-6 sm:p-9 space-y-8"
      >
        <div className="max-w-2xl space-y-2">
          <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white">
            About this project
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            HILO DUDE is an everyday English practice studio built around realistic speaking prompts,
            movie-scene listening drills, visual grammar guides, and honest progress tracking.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-2 border-t border-slate-200 dark:border-slate-800">
          {skillsCovered.map((skill) => (
            <div key={skill.title} className="space-y-1.5">
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                {skill.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {skill.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-slate-200 dark:border-slate-800">
          {howItWorks.map((step) => (
            <div key={step.num} className="space-y-1">
              <p className="font-mono-num text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                {step.num}
              </p>
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                {step.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </GallerySection>

      {/* Speak chooser: Interview Room or Real-Life Talk */}
      {speakOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Choose speaking mode"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
                Speak
              </h2>
              <button
                type="button"
                onClick={() => setSpeakOpen(false)}
                aria-label="Close"
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={openInterview}
                className="min-h-[68px] w-full text-left rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-500 bg-slate-50 dark:bg-slate-800/60 p-4 flex items-center gap-3.5 transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-display font-bold text-lg text-slate-900 dark:text-white">
                    Interview Room
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Chat with 5 animal interviewers
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={openRealLife}
                className="min-h-[68px] w-full text-left rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-500 bg-slate-50 dark:bg-slate-800/60 p-4 flex items-center gap-3.5 transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Store className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-display font-bold text-lg text-slate-900 dark:text-white">
                    Real-Life Talk
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    20 everyday speaking scenes
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
