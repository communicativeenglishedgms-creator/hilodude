import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookMarked,
  CalendarCheck,
  Ear,
  HelpCircle,
  Image as ImageIcon,
  Languages,
  MessageSquareQuote,
  Mic2,
  PhoneCall,
  Puzzle,
  Repeat,
  ShieldAlert,
  Sparkles,
  Sprout,
  Timer,
  Volume2,
} from 'lucide-react';
import {
  getStudioGardenContribution,
  loadStudioState,
  type SpeakingStudioState,
  type StudioFeatureId,
} from '@/src/utils/speakingStudioStore';
import { StudioVoiceActivities } from './StudioVoiceActivities';
import { StudioInteractiveActivities } from './StudioInteractiveActivities';

interface FeatureCard {
  id: StudioFeatureId;
  title: string;
  desc: string;
  icon: typeof Repeat;
  group: 'voice' | 'interactive';
}

export const STUDIO_FEATURES: FeatureCard[] = [
  { id: 'shadowing', title: 'Shadowing', desc: 'Listen & repeat a line to match words', icon: Repeat, group: 'voice' },
  { id: 'sound_coach', title: 'Sound Coach', desc: 'Tips for tricky sounds (no fake score)', icon: Volume2, group: 'voice' },
  { id: 'minimal_pairs', title: 'Minimal Pairs', desc: 'Spot ship/sheep, fan/van by ear', icon: Ear, group: 'voice' },
  { id: 'sentence_builder', title: 'Sentence Builder', desc: 'Tap word tiles to build sentences', icon: Puzzle, group: 'voice' },
  { id: 'picture_describe', title: 'Picture Describe', desc: 'Look at a scene & tell what you see', icon: ImageIcon, group: 'voice' },
  { id: 'story_chain', title: 'Story Chain', desc: 'Create a fun story with your Buddy', icon: MessageSquareQuote, group: 'interactive' },
  { id: 'listen_retell', title: 'Listen & Retell', desc: 'Hear a short story, tell it back', icon: Mic2, group: 'voice' },
  { id: 'sixty_sec_talk', title: '60-Second Talk', desc: 'Speak smoothly with a friendly timer', icon: Timer, group: 'voice' },
  { id: 'filler_challenge', title: 'Filler Challenge', desc: 'Speak cleanly without "um" or "like"', icon: ShieldAlert, group: 'voice' },
  { id: 'word_bank', title: 'Word Bank', desc: 'Save words with gentle spaced review', icon: BookMarked, group: 'interactive' },
  { id: 'say_it_better', title: 'Say It Better', desc: 'Upgrade basic lines to warmer English', icon: Sparkles, group: 'interactive' },
  { id: 'tamil_bridge', title: 'Tamil → English', desc: 'Everyday Tamil phrases in clear English', icon: Languages, group: 'interactive' },
  { id: 'phone_call', title: 'Phone Call', desc: 'Practice polite real-world calls', icon: PhoneCall, group: 'interactive' },
  { id: 'question_game', title: 'Question Game', desc: 'Turn sentences into natural questions', icon: HelpCircle, group: 'interactive' },
  { id: 'weekly_check', title: 'Weekly Check-In', desc: 'Compare your speaking week by week', icon: CalendarCheck, group: 'interactive' },
];

export function SpeakingStudioHub() {
  const [active, setActive] = useState<FeatureCard | null>(null);
  const [studio, setStudio] = useState<SpeakingStudioState>(() => loadStudioState());

  const refresh = () => setStudio(loadStudioState());

  useEffect(() => {
    window.addEventListener('hilodude:studio-updated', refresh);
    return () => window.removeEventListener('hilodude:studio-updated', refresh);
  }, []);

  const garden = getStudioGardenContribution(studio);

  if (active) {
    return (
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            onClick={() => setActive(null)}
            className="min-h-[48px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold text-sm inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" /> All 15 Activities
          </button>
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5">
            <Sprout className="w-4 h-4" /> Done: {studio.completedCounts[active.id] || 0}×
          </span>
        </div>
        <h2 className="font-display font-bold text-xl sm:text-2xl">{active.title}</h2>
        {active.group === 'voice' ? (
          <StudioVoiceActivities featureId={active.id} onComplete={refresh} />
        ) : (
          <StudioInteractiveActivities featureId={active.id} onComplete={refresh} />
        )}
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="font-display font-bold text-xl sm:text-2xl flex items-center gap-2">
            <Sprout className="w-5 h-5 text-emerald-600" />
            15 Speaking &amp; Learning Activities
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Short, fun practice tools made for ages 6 to adult. Every turn waters your Skill Garden.
          </p>
        </div>
        <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3 py-2 rounded-xl shrink-0">
          {garden.totalFeaturesTried}/15 tried · {garden.totalSessions} saved
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {STUDIO_FEATURES.map((f) => {
          const count = studio.completedCounts[f.id] || 0;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setActive(f)}
              className="min-h-[82px] text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 p-4 transition-colors shadow-sm flex items-start gap-3"
            >
              <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-sky-300 flex items-center justify-center shrink-0">
                <f.icon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-base text-slate-900 dark:text-white truncate">{f.title}</span>
                  {count > 0 && <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">{count}×</span>}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">{f.desc}</p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
