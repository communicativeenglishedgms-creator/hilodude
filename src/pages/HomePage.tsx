import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Play,
  Store,
  X,
} from 'lucide-react';
import { useAppStore } from '@/src/store/useAppStore';
import { BADGES, resolveBadgeId } from '@/src/constants/badges';
import { BadgeArtwork } from '@/src/components/Badges/BadgeArtwork';
import { WordOfTheDayCard } from '@/src/components/WordOfTheDay/WordOfTheDayCard';
import { HeroTimeSliderDemo } from '@/src/components/LivingEnglish/HeroTimeSliderDemo';
import { PlaceItScene } from '@/src/components/LivingEnglish/LivingEnglishScenes';
import {
  CinemaTileArt,
  SpeakTileArt,
  StreakFlameArt,
} from '@/src/components/Home/HomeArtwork';
import { LEARN_TAB_HANDOFF_KEY, type LearnTabId } from '@/src/components/Learn/LearnHub';

/**
 * Calm scroll-reveal wrapper using compositor-only transform & opacity.
 * Immediately visible when reduced motion is enabled or IntersectionObserver is absent.
 */
function ScrollScene({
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
    const safety = window.setTimeout(() => setVisible(true), 500);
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
 * Editorial Home page:
 * 1. Hero — live draggable Living English Time Slider demo + plain headline + single primary CTA
 * 2. Feature scroll scenes — Living English, Real-Life Missions, Speak, Cinema
 * 3. Word of the Day — clear illustrated daily word
 * 4. Progress — real streak, level, XP, and next badge (no invented numbers)
 * 5. How it works — 3 plain steps
 */
export function HomePage() {
  const {
    user,
    resumableInterview,
    reducedMotion,
    setRoute,
    setActiveSetup,
    setInterviewStartPhase,
  } = useAppStore();

  const [speakOpen, setSpeakOpen] = useState(false);
  const [previewPrep, setPreviewPrep] = useState<'in' | 'on' | 'under' | 'behind'>('on');

  const nextBadge = useMemo(() => {
    const owned = new Set((user?.badges || []).map(resolveBadgeId));
    return BADGES.find((b) => !b.secret && !owned.has(b.id)) || BADGES[0];
  }, [user?.badges]);

  if (!user) return null;

  function openLearnTab(tab: LearnTabId) {
    try {
      window.sessionStorage.setItem(LEARN_TAB_HANDOFF_KEY, tab);
    } catch {
      // ignore storage issues
    }
    setRoute('learn');
  }

  function handleResumeInterview() {
    if (!resumableInterview) return;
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

  return (
    <div className="w-full max-w-6xl mx-auto space-y-16 sm:space-y-20 pb-14">
      {/* 1. HERO: Live draggable Living English demo right beside clear purpose copy */}
      <section
        aria-label="Welcome"
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center pt-2 sm:pt-4"
      >
        <div className="lg:col-span-5 space-y-5 text-left">
          <p className="text-xs font-mono-num font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
            HILO DUDE · Welcome back, {user.displayName}
          </p>

          <h1 className="font-display font-bold text-4xl sm:text-5xl tracking-tight leading-[1.06] text-slate-900 dark:text-white">
            See how English works before you speak it.
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-lg">
            Drag a sentence in time, read real everyday documents, speak with five interviewers, and practise movie lines at your own pace.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => openLearnTab('living')}
              className="min-h-[50px] px-7 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-display font-bold text-base inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Open Living English</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {resumableInterview ? (
              <button
                type="button"
                onClick={handleResumeInterview}
                className="min-h-[50px] px-5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm font-semibold inline-flex items-center gap-2 hover:border-blue-600 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume interview</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openLearnTab('missions')}
                className="min-h-[50px] px-4 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                Try Real-Life Missions
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-7">
          <HeroTimeSliderDemo />
        </div>
      </section>

      {/* 2. FEATURE SCROLL SCENES */}
      <div aria-label="Main activities" className="space-y-16 sm:space-y-24">
        {/* Scene A: Living English (interactive teaser) */}
        <ScrollScene
          reducedMotion={reducedMotion}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center border-t border-slate-200 dark:border-slate-800 pt-12"
        >
          <div className="lg:col-span-6 space-y-3 order-2 lg:order-1">
            <PlaceItScene preposition={previewPrep} reducedMotion={reducedMotion} />
            <div className="flex flex-wrap gap-2 justify-center" role="group" aria-label="Quick preposition preview">
              {(['in', 'on', 'under', 'behind'] as const).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setPreviewPrep(pos)}
                  className={`min-h-[38px] px-3.5 rounded-lg border text-xs font-mono-num font-semibold uppercase transition-colors cursor-pointer ${
                    previewPrep === pos
                      ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-400'
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4 order-1 lg:order-2">
            <p className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">
              01 · Living English
            </p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight leading-tight text-slate-900 dark:text-white">
              Grammar you can push, swap, and repair.
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-lg">
              Five rule-based labs — Time Slider, Place It, Who Did What, Politeness Dial, and Break and Fix — with spoken audio and Tamil help on every sentence.
            </p>
            <button
              type="button"
              onClick={() => openLearnTab('living')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline underline-offset-4 cursor-pointer min-h-[44px]"
            >
              Explore all 5 labs
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </ScrollScene>

        {/* Scene B: Real-Life Missions */}
        <ScrollScene
          reducedMotion={reducedMotion}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center border-t border-slate-200 dark:border-slate-800 pt-12"
        >
          <div className="lg:col-span-5 space-y-4">
            <p className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">
              02 · Real-Life Missions
            </p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight leading-tight text-slate-900 dark:text-white">
              Read tickets, emails, and labels without guessing.
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Tap any part of a practice bus ticket, job email, medicine label, bank message, or interview invite to hear it and learn its meaning.
            </p>
            <button
              type="button"
              onClick={() => openLearnTab('missions')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline underline-offset-4 cursor-pointer min-h-[44px]"
            >
              Open practice documents
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-[#FDFCFA] dark:bg-slate-900 overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-mono-num text-slate-500 dark:text-slate-400">
                <span>Practice example · Express Bus Ticket</span>
                <span>CMBT → Coimbatore</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
                <div className="p-5 space-y-1">
                  <p className="text-xs font-mono-num text-slate-500 dark:text-slate-400">Departure</p>
                  <p className="font-display font-bold text-xl text-slate-900 dark:text-white font-mono-num">21:30</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">Arrive 15 mins early</p>
                </div>
                <div className="p-5 space-y-1 bg-blue-50/70 dark:bg-blue-950/35">
                  <p className="text-xs font-mono-num text-blue-700 dark:text-blue-400">Platform</p>
                  <p className="font-display font-bold text-xl text-blue-900 dark:text-blue-100">Bay B · 4</p>
                  <p className="text-xs text-blue-800/80 dark:text-blue-200/80">Where you board</p>
                </div>
                <div className="p-5 space-y-1">
                  <p className="text-xs font-mono-num text-slate-500 dark:text-slate-400">Seat</p>
                  <p className="font-display font-bold text-xl text-slate-900 dark:text-white font-mono-num">L12</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">Lower window berth</p>
                </div>
              </div>
            </div>
          </div>
        </ScrollScene>

        {/* Scene C: Speak */}
        <ScrollScene
          reducedMotion={reducedMotion}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center border-t border-slate-200 dark:border-slate-800 pt-12"
        >
          <div className="lg:col-span-7 order-2 lg:order-1">
            <button
              type="button"
              onClick={() => setSpeakOpen(true)}
              className="group block w-full rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden cursor-pointer hover:border-blue-600 transition-colors"
              aria-label="Open Speak modes"
            >
              <div className={`w-full aspect-[16/9] ${reducedMotion ? '' : 'transition-transform duration-300 group-hover:scale-[1.02]'}`}>
                <SpeakTileArt reducedMotion={reducedMotion} />
              </div>
            </button>
          </div>

          <div className="lg:col-span-5 space-y-4 order-1 lg:order-2">
            <p className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">
              03 · Speak
            </p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight leading-tight text-slate-900 dark:text-white">
              Answer out loud and get honest feedback.
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Practise HR, college, job, teamwork, and debate rounds with 5 animal interviewers, or step into 20 everyday speaking scenes.
            </p>
            <button
              type="button"
              onClick={() => setSpeakOpen(true)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline underline-offset-4 cursor-pointer min-h-[44px]"
            >
              Choose a speaking room
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </ScrollScene>

        {/* Scene D: Cinema */}
        <ScrollScene
          reducedMotion={reducedMotion}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center border-t border-slate-200 dark:border-slate-800 pt-12"
        >
          <div className="lg:col-span-5 space-y-4">
            <p className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">
              04 · Cinema
            </p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight leading-tight text-slate-900 dark:text-white">
              Train your ear line by line with movie scenes.
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Choose Fill the Blanks, Full Line with Hints, or Listen and Type. Replay any line slowly and unlock the next scene at 70% accuracy.
            </p>
            <button
              type="button"
              onClick={() => setRoute('scene-typing')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline underline-offset-4 cursor-pointer min-h-[44px]"
            >
              Enter the cinema hall
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-7">
            <button
              type="button"
              onClick={() => setRoute('scene-typing')}
              className="group block w-full rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden cursor-pointer hover:border-blue-600 transition-colors"
              aria-label="Open Movie Cinema"
            >
              <div className={`w-full aspect-[16/10] ${reducedMotion ? '' : 'transition-transform duration-300 group-hover:scale-[1.02]'}`}>
                <CinemaTileArt reducedMotion={reducedMotion} />
              </div>
            </button>
          </div>
        </ScrollScene>
      </div>

      {/* 3. WORD OF THE DAY */}
      <ScrollScene
        reducedMotion={reducedMotion}
        id="home-word-of-day"
        ariaLabel="Word of the day"
        className="border-t border-slate-200 dark:border-slate-800 pt-12"
      >
        <WordOfTheDayCard compact />
      </ScrollScene>

      {/* 4. PROGRESS (real account values only — zero invented statistics) */}
      <ScrollScene
        reducedMotion={reducedMotion}
        ariaLabel="Your progress"
        className="border-t border-slate-200 dark:border-slate-800 pt-12 space-y-5"
      >
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            Your progress
          </h2>
          <button
            type="button"
            onClick={() => setRoute('progress')}
            className="text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            View reports
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800 overflow-hidden">
          <div className="p-6 flex items-center gap-4">
            <StreakFlameArt reducedMotion={reducedMotion} active={user.streak > 0} />
            <div>
              <p className="text-xs font-mono-num text-slate-500 dark:text-slate-400">Daily streak</p>
              <p className="font-display font-bold text-2xl font-mono-num text-slate-900 dark:text-white">
                {user.streak} {user.streak === 1 ? 'day' : 'days'}
              </p>
            </div>
          </div>

          <div className="p-6 flex flex-col justify-center">
            <p className="text-xs font-mono-num text-slate-500 dark:text-slate-400">Level & experience</p>
            <p className="font-display font-bold text-2xl font-mono-num text-slate-900 dark:text-white">
              Level {user.level}
            </p>
            <p className="text-sm font-mono-num text-slate-600 dark:text-slate-400">
              {user.xp} XP earned
            </p>
          </div>

          <button
            type="button"
            onClick={() => setRoute('progress')}
            className="p-6 flex items-center gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
          >
            <div className="shrink-0">
              <BadgeArtwork badge={nextBadge} earned={false} size={52} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-mono-num text-slate-500 dark:text-slate-400">Next badge</p>
              <p className="font-display font-bold text-lg text-slate-900 dark:text-white truncate">
                {nextBadge.name}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                {nextBadge.hint}
              </p>
            </div>
          </button>
        </div>
      </ScrollScene>

      {/* 5. HOW IT WORKS (no invented numbers, awards, or testimonials) */}
      <ScrollScene
        reducedMotion={reducedMotion}
        ariaLabel="How it works"
        className="border-t border-slate-200 dark:border-slate-800 pt-12 space-y-6"
      >
        <div className="max-w-2xl space-y-2">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            How it works
          </h2>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Built for clear daily practice using rule-based visual scenes, real reading tasks, and honest speaking feedback.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2 border-t border-slate-300 dark:border-slate-700 pt-4">
            <p className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">01</p>
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Move a word or tap a clause
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Use Living English sliders and Real-Life Missions to connect words directly with what happens in the scene.
            </p>
          </div>
          <div className="space-y-2 border-t border-slate-300 dark:border-slate-700 pt-4">
            <p className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">02</p>
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Hear it clearly in English and Tamil
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Play any sentence aloud and toggle plain Tamil explanations whenever you want extra clarity.
            </p>
          </div>
          <div className="space-y-2 border-t border-slate-300 dark:border-slate-700 pt-4">
            <p className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">03</p>
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Practise speaking and listening
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Carry what you saw straight into the Interview Room, Real-Life Talk, and Movie Cinema.
            </p>
          </div>
        </div>
      </ScrollScene>

      {/* Speak chooser dialog */}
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
                className="min-h-[68px] w-full text-left rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-600 bg-slate-50 dark:bg-slate-800/60 p-4 flex items-center gap-3.5 transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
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
                className="min-h-[68px] w-full text-left rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-600 bg-slate-50 dark:bg-slate-800/60 p-4 flex items-center gap-3.5 transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-lg bg-slate-800 dark:bg-slate-700 text-white flex items-center justify-center shrink-0">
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
