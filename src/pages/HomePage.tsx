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
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    observer.observe(node);
    const safety = window.setTimeout(() => setVisible(true), 450);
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
 * Editorial Home page — zero invented metrics.
 * Order:
 * 1. Hero — live draggable Living English Time Slider demo + headline + primary CTA
 * 2. Scroll scenes — Living English, Speak, Cinema
 * 3. Word of the Day — clear illustrated daily word
 * 4. Your progress — real streak, level, XP, next badge
 * 5. How it works — 3 clear steps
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
    <div className="w-full space-y-16 sm:space-y-24 pb-12">
      {/* 1. HERO: Live draggable Living English demo beside crisp editorial headline */}
      <section
        aria-label="Welcome"
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pt-2 sm:pt-4"
      >
        <div className="lg:col-span-5 space-y-6 text-left">
          <p className="text-xs font-mono-num font-semibold tracking-wider text-blue-700 dark:text-blue-400">
            Welcome back, {user.displayName}
          </p>

          <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-[3.5rem] tracking-tight leading-[1.05] text-slate-900 dark:text-white">
            Don’t just learn English. See how it works.
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-lg">
            Move words in five interactive grammar experiments, practise speaking with five interviewers, and train your ear line by line with movie scenes.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={() => openLearnTab('living')}
              className="min-h-[48px] px-6 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-semibold text-sm sm:text-base inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Explore Living English</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            {resumableInterview ? (
              <button
                type="button"
                onClick={handleResumeInterview}
                className="min-h-[48px] px-4 text-sm font-semibold text-slate-800 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400 inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>Resume interview</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openLearnTab('library')}
                className="min-h-[48px] px-3 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                Open Lesson Library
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
        {/* Scene 01: Living English (interactive Place It preview) */}
        <ScrollScene
          reducedMotion={reducedMotion}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center border-t border-slate-200 dark:border-slate-800 pt-12"
        >
          <div className="lg:col-span-7 space-y-3 order-2 lg:order-1">
            <PlaceItScene preposition={previewPrep} reducedMotion={reducedMotion} />
            <div
              className="grid grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-xl p-1 bg-white dark:bg-slate-900 gap-1"
              role="group"
              aria-label="Quick preposition preview"
            >
              {(['in', 'on', 'under', 'behind'] as const).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setPreviewPrep(pos)}
                  className={`min-h-[40px] rounded-lg text-xs font-mono-num font-semibold transition-colors cursor-pointer ${
                    previewPrep === pos
                      ? 'bg-blue-700 text-white dark:bg-blue-600'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4 order-1 lg:order-2">
            <p className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">
              01 · Living English
            </p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight leading-tight text-slate-900 dark:text-white">
              Change the words. Change the meaning.
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Five interactive labs — Time Slider, Place It, Who Did What, Politeness Dial, and Break and Fix — with spoken examples and optional Tamil help.
            </p>
            <button
              type="button"
              onClick={() => openLearnTab('living')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline underline-offset-4 cursor-pointer min-h-[44px]"
            >
              Start experimenting
              <ArrowUpRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </ScrollScene>

        {/* Scene 02: Speak */}
        <ScrollScene
          reducedMotion={reducedMotion}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center border-t border-slate-200 dark:border-slate-800 pt-12"
        >
          <div className="lg:col-span-5 space-y-4">
            <p className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">
              02 · Speak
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
              <ArrowUpRight className="w-4 h-4 shrink-0" />
            </button>
          </div>

          <div className="lg:col-span-7">
            <button
              type="button"
              onClick={() => setSpeakOpen(true)}
              className="group block w-full rounded-[18px] border border-slate-200 dark:border-slate-800 overflow-hidden cursor-pointer hover:border-blue-600 transition-colors"
              aria-label="Open Speak modes"
            >
              <div className={`w-full aspect-[16/9] ${reducedMotion ? '' : 'transition-transform duration-300 group-hover:scale-[1.015]'}`}>
                <SpeakTileArt reducedMotion={reducedMotion} />
              </div>
            </button>
          </div>
        </ScrollScene>

        {/* Scene 03: Cinema */}
        <ScrollScene
          reducedMotion={reducedMotion}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center border-t border-slate-200 dark:border-slate-800 pt-12"
        >
          <div className="lg:col-span-7 order-2 lg:order-1">
            <button
              type="button"
              onClick={() => setRoute('scene-typing')}
              className="group block w-full rounded-[18px] border border-slate-200 dark:border-slate-800 overflow-hidden cursor-pointer hover:border-blue-600 transition-colors"
              aria-label="Open Movie Cinema"
            >
              <div className={`w-full aspect-[16/10] ${reducedMotion ? '' : 'transition-transform duration-300 group-hover:scale-[1.015]'}`}>
                <CinemaTileArt reducedMotion={reducedMotion} />
              </div>
            </button>
          </div>

          <div className="lg:col-span-5 space-y-4 order-1 lg:order-2">
            <p className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">
              03 · Cinema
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
              <ArrowUpRight className="w-4 h-4 shrink-0" />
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
        className="border-t border-slate-200 dark:border-slate-800 pt-12 space-y-6"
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

        <div className="grid grid-cols-1 md:grid-cols-3 border border-slate-200 dark:border-slate-800 rounded-[18px] bg-white dark:bg-slate-900 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800 overflow-hidden">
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
            <p className="text-xs font-mono-num text-slate-500 dark:text-slate-400">Level and experience</p>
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

      {/* 5. HOW IT WORKS */}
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
            Built for clear daily practice using visual grammar experiments, structured lessons, and live speaking feedback.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2 border-t border-slate-300 dark:border-slate-700 pt-4">
            <p className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">01</p>
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Move words and watch meaning change
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Explore time, position, word order, tone, and grammar repair inside Living English.
            </p>
          </div>
          <div className="space-y-2 border-t border-slate-300 dark:border-slate-700 pt-4">
            <p className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">02</p>
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Hear it clearly in English and Tamil
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Listen to any sentence aloud and expand optional Tamil explanations whenever you want extra clarity.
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
