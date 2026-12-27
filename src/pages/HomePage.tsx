import { lazy, Suspense, useMemo, useState } from 'react';
import { ArrowRight, Play, Volume2 } from 'lucide-react';
import { useAppStore } from '@/src/store/useAppStore';
import { BUDDIES } from '@/src/constants/config';
import { getBuddyLine } from '@/src/constants/buddyLines';
import { BuddyAvatar } from '@/src/components/Avatar/BuddyAvatar';
import { EnglishTownMap, type TownBuildingId } from '@/src/components/Town/EnglishTownMap';
import { FunLearningHub } from '@/src/components/FunLearning/FunLearningHub';
import type { FunActivityId } from '@/src/constants/funLearningBanks';
import { TodaysMissionCard } from '@/src/components/Eagerness/TodaysMissionCard';
import type { ArcadeTab } from '@/src/components/Surprise/SurpriseArcadeModal';
import { SpeechService } from '@/src/services/SpeechService';

const SurpriseArcadeModal = lazy(() => import('@/src/components/Surprise/SurpriseArcadeModal'));

/**
 * Clean, single-purpose Home:
 * 1. Buddy greeting (one time)
 * 2. One Continue button
 * 3. Today's mission
 * 4. One interactive English Town map (the ONLY way-finder — zero duplicate menus/cards)
 */
export function HomePage() {
  const {
    user,
    resumableInterview,
    settings,
    prefs,
    setRoute,
    setActiveSetup,
    setInterviewStartPhase,
  } = useAppStore();

  const [activeFunActivity, setActiveFunActivity] = useState<FunActivityId | null>(null);
  const [arcadeTab, setArcadeTab] = useState<ArcadeTab | null>(null);

  const greeting = useMemo(() => {
    if (!user) return '';
    const hour = new Date().getHours();
    const sit = hour >= 21 || hour < 5 ? 'night' : user.streak >= 3 ? 'streak' : 'greeting';
    return getBuddyLine(user.buddyId, sit, user.displayName);
  }, [user?.buddyId, user?.displayName, user?.streak]);

  if (!user) return null;

  const buddy = BUDDIES[user.buddyId] || BUDDIES.balu;

  function handleContinue() {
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

  function handleEnterTownBuilding(id: TownBuildingId) {
    switch (id) {
      case 'interview':
        setInterviewStartPhase('setup');
        setRoute('interview');
        break;
      case 'scenarios':
        setInterviewStartPhase('reallife');
        setRoute('interview');
        break;
      case 'school':
        setRoute('learn');
        break;
      case 'practice':
        setRoute('practice');
        break;
      case 'cinema':
        setRoute('scene-typing');
        break;
      case 'cafe':
        setActiveFunActivity('cafe');
        window.scrollTo(0, 0);
        break;
      case 'house':
        setActiveFunActivity('room_stickers');
        window.scrollTo(0, 0);
        break;
    }
  }

  if (activeFunActivity) {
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
    <div className="space-y-5">
      {/* 1. Buddy Greeting + 2. One Continue Button */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-4 text-center sm:text-left min-w-0">
          <div className="shrink-0">
            <BuddyAvatar
              buddyId={user.buddyId}
              size="md"
              accessory={String(prefs?.buddyAccessory || 'none')}
              customBuddies={settings.customBuddies}
              onTap={() => SpeechService.speak(greeting, { rate: 0.96 })}
            />
          </div>
          <div className="min-w-0 space-y-1">
            <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white">
              Hi, {user.displayName}!
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-snug">
              {buddy.name}: “{greeting}”
            </p>
            <button
              type="button"
              onClick={() => SpeechService.speak(`Hi ${user.displayName}! ${greeting}`, { rate: 0.96 })}
              className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              <Volume2 className="w-4 h-4" />
              <span>Read aloud</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleContinue}
          className="w-full sm:w-auto min-h-[56px] px-8 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-bold text-lg inline-flex items-center justify-center gap-2.5 shadow-sm transition-all shrink-0 whitespace-nowrap"
        >
          {resumableInterview ? <Play className="w-5 h-5 fill-current" /> : <ArrowRight className="w-5 h-5" />}
          <span>{resumableInterview ? 'Continue Interview' : 'Continue'}</span>
        </button>
      </section>

      {/* 3. Today's Mission */}
      <TodaysMissionCard onOpenSurprise={(tab) => setArcadeTab(tab || 'story')} />

      {/* 4. ONE Interactive English Town Map (the ONLY way-finder) */}
      <EnglishTownMap
        buddyId={user.buddyId}
        accessory={String(prefs?.buddyAccessory || 'none')}
        onEnterBuilding={handleEnterTownBuilding}
      />

      {arcadeTab && (
        <Suspense fallback={null}>
          <SurpriseArcadeModal initialTab={arcadeTab} onClose={() => setArcadeTab(null)} />
        </Suspense>
      )}
    </div>
  );
}
