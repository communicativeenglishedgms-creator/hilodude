import { useMemo, useState } from 'react';
import {
  ArrowRight,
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
 * Bright, playful, picture-first Home page:
 * 1. Hero: waving buddy in lively scene, "Hi, {name}!", one huge Continue/Start button
 * 2. Word of the Day (large illustrated card)
 * 3. Five big animated picture tiles (Speak, Cinema, Learn, Practice, Progress)
 * 4. Today's mission (3 tappable picture steps with ticks)
 * 5. Streak flame and next badge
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
    document.getElementById('home-word-of-day')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
  }

  const tiles = [
    {
      id: 'speak',
      title: 'Speak',
      hook: 'Meet your animal interviewer',
      art: <SpeakTileArt reducedMotion={reducedMotion} />,
      ring: 'hover:border-indigo-400 dark:hover:border-indigo-400',
      onClick: () => setSpeakOpen(true),
    },
    {
      id: 'cinema',
      title: 'Cinema',
      hook: 'Type movie lines',
      art: <CinemaTileArt reducedMotion={reducedMotion} />,
      ring: 'hover:border-amber-400 dark:hover:border-amber-400',
      onClick: () => setRoute('scene-typing'),
    },
    {
      id: 'learn',
      title: 'Learn',
      hook: 'Grammar made easy',
      art: <LearnTileArt reducedMotion={reducedMotion} />,
      ring: 'hover:border-sky-400 dark:hover:border-sky-400',
      onClick: () => setRoute('learn'),
    },
    {
      id: 'practice',
      title: 'Practice',
      hook: 'Play and win',
      art: <PracticeTileArt reducedMotion={reducedMotion} />,
      ring: 'hover:border-emerald-400 dark:hover:border-emerald-400',
      onClick: () => setRoute('practice'),
    },
    {
      id: 'progress',
      title: 'Progress',
      hook: 'See yourself grow',
      art: <ProgressTileArt reducedMotion={reducedMotion} />,
      ring: 'hover:border-violet-400 dark:hover:border-violet-400',
      onClick: () => setRoute('progress'),
    },
  ];

  const missions = [
    {
      id: 'word',
      label: 'Learn today’s word',
      done: missionWordDone,
      icon: <MissionWordIcon />,
      onClick: scrollToWordOfTheDay,
    },
    {
      id: 'practice',
      label: 'Win a quick quiz',
      done: missionPracticeDone,
      icon: <MissionPracticeIcon />,
      onClick: () => setRoute('practice'),
    },
    {
      id: 'speak',
      label: 'Have a short talk',
      done: missionSpeakDone,
      icon: <MissionSpeakIcon />,
      onClick: () => setSpeakOpen(true),
    },
  ];

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 sm:space-y-7 pb-6">
      {/* 1. HERO: Waving Buddy in Lively Scene + "Hi, {name}!" + One Huge Button */}
      <section className="relative overflow-hidden rounded-3xl border-2 border-slate-900/15 dark:border-slate-700 shadow-lg min-h-[210px] sm:min-h-[235px] flex items-center">
        <HeroBuddyBackdrop reducedMotion={reducedMotion} />

        <div className="relative z-10 w-full px-5 py-6 sm:px-9 sm:py-8 flex flex-col sm:flex-row items-center justify-between gap-5">
          <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 text-center sm:text-left min-w-0">
            <div className="relative shrink-0">
              <div className={reducedMotion ? '' : 'buddy-float'}>
                <BuddyAvatar
                  buddyId={user.buddyId}
                  size="lg"
                  accessory={String(prefs?.buddyAccessory || 'none')}
                  customBuddies={settings.customBuddies}
                  onTap={() => SpeechService.speak(`Hi ${user.displayName}! Ready to play?`, { rate: 0.96 })}
                />
              </div>
              <div className="absolute -top-2 -right-3 pointer-events-none">
                <WavingHandBadge reducedMotion={reducedMotion} />
              </div>
            </div>

            <div className="min-w-0 space-y-1">
              <h1 className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-slate-900 dark:text-white drop-shadow-[0_1px_0_rgba(255,255,255,0.65)] dark:drop-shadow-none">
                Hi, {user.displayName}!
              </h1>
              <p className="text-base sm:text-lg font-bold text-slate-800/90 dark:text-slate-200">
                {resumableInterview ? 'Pick up right where you left off' : 'Let’s speak & play today'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handlePrimaryStart}
            className="w-full sm:w-auto min-h-[60px] px-10 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-display font-extrabold text-xl sm:text-2xl inline-flex items-center justify-center gap-3 shadow-xl border-2 border-indigo-900/20 transition-all shrink-0 whitespace-nowrap cursor-pointer"
          >
            {resumableInterview ? <Play className="w-6 h-6 fill-current" /> : <ArrowRight className="w-6 h-6" />}
            <span>{resumableInterview ? 'Continue' : 'Start'}</span>
          </button>
        </div>
      </section>

      {/* 2. WORD OF THE DAY (large illustrated card) */}
      <div id="home-word-of-day">
        <WordOfTheDayCard compact />
      </div>

      {/* 3. FIVE BIG ANIMATED PICTURE TILES */}
      <section aria-label="Main activities" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
        {tiles.map((tile, idx) => (
          <button
            key={tile.id}
            type="button"
            onClick={tile.onClick}
            className={`group text-left rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-3 sm:p-3.5 shadow-sm hover:-translate-y-1 hover:shadow-md transition-all flex flex-col gap-2.5 min-h-[48px] cursor-pointer ${tile.ring} ${
              idx === 4 ? 'col-span-2 sm:col-span-1' : ''
            }`}
          >
            <div className="w-full aspect-[4/3] overflow-hidden rounded-2xl">
              {tile.art}
            </div>
            <div className="px-1 pb-1">
              <h2 className="font-display font-extrabold text-xl text-slate-900 dark:text-white leading-tight">
                {tile.title}
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
                {tile.hook}
              </p>
            </div>
          </button>
        ))}
      </section>

      {/* 4. TODAY'S MISSION (3 picture steps with ticks) */}
      <section
        aria-label="Today's mission"
        className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
            Today&apos;s mission
          </h2>
          <span className="font-mono-num text-sm font-extrabold text-emerald-700 dark:text-emerald-300">
            {doneCount} / 3 done
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {missions.map((step) => (
            <button
              key={step.id}
              type="button"
              onClick={step.onClick}
              className={`min-h-[64px] w-full rounded-2xl border-2 px-4 py-3 flex items-center gap-3 text-left transition-all cursor-pointer ${
                step.done
                  ? 'border-emerald-400 bg-emerald-50/80 dark:border-emerald-700 dark:bg-emerald-950/40'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50 hover:border-indigo-400'
              }`}
            >
              {step.icon}
              <span className="flex-1 min-w-0 font-bold text-sm sm:text-base text-slate-900 dark:text-white leading-snug">
                {step.label}
              </span>
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border-2 ${
                  step.done
                    ? 'bg-emerald-500 border-emerald-600 text-white'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-transparent'
                }`}
                aria-hidden="true"
              >
                <Check className="w-5 h-5 stroke-[3]" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 5. STREAK FLAME & NEXT BADGE */}
      <section
        aria-label="Streak and next badge"
        className="grid grid-cols-1 sm:grid-cols-2 gap-4"
      >
        <div className="rounded-3xl bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-950/40 dark:to-amber-950/30 border-2 border-orange-200 dark:border-orange-900/60 p-5 flex items-center gap-4 shadow-sm">
          <StreakFlameArt reducedMotion={reducedMotion} active={user.streak > 0} />
          <div>
            <p className="font-display font-extrabold text-3xl font-mono-num text-orange-900 dark:text-orange-200 leading-none">
              {user.streak} {user.streak === 1 ? 'day' : 'days'}
            </p>
            <p className="text-sm font-bold text-orange-800/80 dark:text-orange-300/90 mt-1">
              {user.streak > 0 ? 'Keep your flame bright!' : 'Start your streak today!'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setRoute('progress')}
          className="text-left rounded-3xl bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950/40 dark:to-violet-950/30 border-2 border-indigo-200 dark:border-indigo-900/60 p-5 flex items-center gap-4 shadow-sm hover:border-indigo-400 transition-colors cursor-pointer"
        >
          <div className="shrink-0">
            <BadgeArtwork badge={nextBadge} earned={false} size={56} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
              Next badge
            </p>
            <p className="font-display font-extrabold text-xl text-slate-900 dark:text-white truncate">
              {nextBadge.name}
            </p>
            <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 truncate">
              {nextBadge.hint}
            </p>
          </div>
        </button>
      </section>

      {/* Speak chooser: Interview Room or Real-Life Talk (2 taps max!) */}
      {speakOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Choose speaking mode"
        >
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
                Speak
              </h2>
              <button
                type="button"
                onClick={() => setSpeakOpen(false)}
                aria-label="Close"
                className="min-w-[48px] min-h-[48px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={openInterview}
                className="min-h-[68px] w-full text-left rounded-2xl border-2 border-indigo-200 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/45 hover:border-indigo-500 p-4 flex items-center gap-3.5 transition-colors cursor-pointer"
              >
                <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Briefcase className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
                    Interview Room
                  </p>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Chat with 7 animal interviewers
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={openRealLife}
                className="min-h-[68px] w-full text-left rounded-2xl border-2 border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/45 hover:border-emerald-500 p-4 flex items-center gap-3.5 transition-colors cursor-pointer"
              >
                <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Store className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
                    Real-Life Talk
                  </p>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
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
