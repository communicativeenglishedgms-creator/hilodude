import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Dumbbell,
  Film,
  Mic,
  Play,
  Store,
  Volume2,
  X,
} from 'lucide-react';
import { useAppStore } from '@/src/store/useAppStore';
import { BUDDIES } from '@/src/constants/config';
import { getBuddyLine } from '@/src/constants/buddyLines';
import { BuddyAvatar } from '@/src/components/Avatar/BuddyAvatar';
import { SpeechService } from '@/src/services/SpeechService';

/**
 * Simple, focused Home:
 * - One Continue button
 * - Five choices: Learn, Practice, Speak (Interview & Real-Life), Cinema, My Progress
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

  const [speakOpen, setSpeakOpen] = useState(false);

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

  const choices = [
    {
      id: 'learn',
      label: 'Learn',
      desc: 'Lessons & Tamil zone',
      icon: BookOpen,
      tone: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800',
      onClick: () => setRoute('learn'),
    },
    {
      id: 'practice',
      label: 'Practice',
      desc: 'Quizzes, café, stickers & games',
      icon: Dumbbell,
      tone: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
      onClick: () => setRoute('practice'),
    },
    {
      id: 'speak',
      label: 'Speak',
      desc: 'Interview & real-life talk',
      icon: Mic,
      tone: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800',
      onClick: () => setSpeakOpen(true),
    },
    {
      id: 'cinema',
      label: 'Cinema',
      desc: 'Watch clips & type along',
      icon: Film,
      tone: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
      onClick: () => setRoute('scene-typing'),
    },
    {
      id: 'progress',
      label: 'My Progress',
      desc: 'Scores, badges & history',
      icon: Award,
      tone: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800',
      onClick: () => setRoute('progress'),
    },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Greeting + ONE Continue button */}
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
              className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              <span>Read aloud</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleContinue}
          className="w-full sm:w-auto min-h-[56px] px-8 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-bold text-lg inline-flex items-center justify-center gap-2.5 shadow-sm transition-all shrink-0 whitespace-nowrap cursor-pointer"
        >
          {resumableInterview ? <Play className="w-5 h-5 fill-current" /> : <ArrowRight className="w-5 h-5" />}
          <span>{resumableInterview ? 'Continue Interview' : 'Continue'}</span>
        </button>
      </section>

      {/* FIVE choices only */}
      <section aria-label="Main choices" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {choices.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={item.onClick}
            className="text-left rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 p-5 sm:p-6 shadow-sm hover:-translate-y-0.5 transition-all flex items-start gap-4 cursor-pointer"
          >
            <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${item.tone}`}>
              <item.icon className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white leading-tight">
                {item.label}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {item.desc}
              </p>
            </div>
          </button>
        ))}
      </section>

      {/* Speak chooser: Interview Room or Real-Life Talk */}
      {speakOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Choose speaking mode"
        >
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                Speak
              </h2>
              <button
                type="button"
                onClick={() => setSpeakOpen(false)}
                aria-label="Close"
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={openInterview}
                className="w-full text-left rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 hover:border-indigo-500 p-4 flex items-center gap-3.5 transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-display font-bold text-base text-slate-900 dark:text-white">
                    Interview Room
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Friendly, Job, or Challenge interview with feedback
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={openRealLife}
                className="w-full text-left rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 hover:border-emerald-500 p-4 flex items-center gap-3.5 transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Store className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-display font-bold text-base text-slate-900 dark:text-white">
                    Real-Life Talk
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    20 everyday conversation scenarios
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
