import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  Home,
  Languages,
  Mic,
  Minimize2,
  Sparkles,
  TrendingUp,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AppRoute } from '@/src/types';
import { useAppStore } from '@/src/store/useAppStore';
import { Buddy3DGuide } from '@/src/components/Avatar/Buddy3DGuide';
import { SpeechService } from '@/src/services/SpeechService';
import { UiSoundService } from '@/src/services/UiSoundService';

const SCREEN_EXPLANATIONS: Record<string, string> = {
  home: 'This is Home. Tap a big card to start talking, learn, or play a game.',
  interview: 'Pick a talking practice or a real-life place like a shop or school.',
  learn: 'Pick a grammar picture lesson. Tap Listen to hear every example.',
  practice: 'Answer fun quiz questions to earn stars and practice English.',
  'grammar-fix': 'Fix small mistakes from your own past answers, one by one.',
  progress: 'Look at your stars, streak days, and how much you have learned.',
  profile: 'Change your buddy, see your badges, or watch the app tour again.',
  'tamil-zone': 'Learn everyday English sentences with clear Tamil help.',
  report: 'Read your score, what went well, and one easy tip for next time.',
};

interface RoamingHelperProps {
  onOpenTamilZone: () => void;
}

/**
 * Side-docked friendly buddy guide.
 * - Stays cleanly at the right edge so it never roams over text or buttons.
 * - Can be minimised to a tiny tab anytime.
 * - Explains the current screen aloud when tapped.
 * - Completely hidden during live interviews and active real-life scenarios.
 */
export function RoamingHelper({ onOpenTamilZone }: RoamingHelperProps) {
  const { user, route, inScenario, tourActive, xpToast, setRoute } = useAppStore();
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [cheering, setCheering] = useState(false);

  // Stop speech cleanly if hidden or navigating
  useEffect(() => {
    setOpen(false);
    setSpeaking(false);
  }, [route, inScenario]);

  // Brief celebratory cheer whenever learner earns XP
  useEffect(() => {
    if (!xpToast) return;
    setCheering(true);
    const id = window.setTimeout(() => setCheering(false), 3200);
    return () => window.clearTimeout(id);
  }, [xpToast]);

  const explanation = useMemo(
    () => SCREEN_EXPLANATIONS[route] || SCREEN_EXPLANATIONS.home,
    [route]
  );

  // Hide completely during interviews, active real-life scenarios, HR dashboard, or while the guided tour is running
  if (!user || route === 'interview-live' || inScenario || tourActive) {
    return null;
  }

  function speakLine(text: string) {
    if (muted) return;
    setSpeaking(true);
    SpeechService.speak(text, {
      rate: 0.92,
      onEnd: () => setSpeaking(false),
    });
  }

  function handleToggleOpen() {
    const next = !open;
    setOpen(next);
    if (next) {
      if (!muted) UiSoundService.play('pop');
      speakLine(explanation);
    } else {
      SpeechService.stopSpeaking();
      setSpeaking(false);
    }
  }

  function handleNavigate(target: AppRoute) {
    SpeechService.stopSpeaking();
    setSpeaking(false);
    setOpen(false);
    setRoute(target);
  }

  if (minimized) {
    return (
      <button
        type="button"
        onClick={() => {
          setMinimized(false);
          setOpen(false);
        }}
        aria-label="Show Buddy helper"
        title="Show Buddy"
        className="fixed right-0 bottom-24 md:bottom-8 z-30 min-h-[48px] min-w-[44px] pl-2.5 pr-2 py-2 rounded-l-2xl bg-indigo-600 text-white shadow-lg border border-r-0 border-indigo-400/50 flex items-center justify-center hover:pr-3 transition-all no-print"
      >
        <Sparkles className="w-5 h-5" />
      </button>
    );
  }

  return (
    <div className="fixed right-3 bottom-24 md:bottom-6 z-30 flex flex-col items-end gap-2.5 no-print">
      {open && (
        <div
          role="dialog"
          aria-label="Buddy screen helper"
          className="w-[300px] sm:w-[320px] max-w-[calc(100vw-1.5rem)] rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
        >
          <div className="px-4 py-3 bg-indigo-600 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-900/30 shrink-0 flex items-center justify-center">
                <Buddy3DGuide expression={speaking ? 'explaining' : 'happy'} speaking={speaking} size="xs" />
              </div>
              <p className="font-display font-bold text-base truncate">Buddy Help</p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const next = !muted;
                  setMuted(next);
                  if (next) {
                    SpeechService.stopSpeaking();
                    setSpeaking(false);
                  }
                }}
                aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center bg-white/15 hover:bg-white/25"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  SpeechService.stopSpeaking();
                  setSpeaking(false);
                  setOpen(false);
                  setMinimized(true);
                }}
                aria-label="Hide Buddy to the side"
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center bg-white/15 hover:bg-white/25"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  SpeechService.stopSpeaking();
                  setSpeaking(false);
                  setOpen(false);
                }}
                aria-label="Close Buddy help"
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center bg-white/15 hover:bg-white/25"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-4 space-y-3">
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100 leading-relaxed">
              {explanation}
            </p>
            <button
              type="button"
              onClick={() => speakLine(explanation)}
              className="w-full min-h-[48px] rounded-2xl bg-sky-50 dark:bg-sky-950/60 border border-sky-300 dark:border-sky-700 text-sky-900 dark:text-sky-200 font-extrabold text-sm inline-flex items-center justify-center gap-2 hover:bg-sky-100 dark:hover:bg-sky-900/60 transition-colors"
            >
              <Volume2 className="w-5 h-5" />
              <span>{speaking ? 'Speaking...' : 'Read this screen'}</span>
            </button>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
              <p className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                Go to
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { label: 'Home', icon: Home, onClick: () => handleNavigate('home') },
                  { label: 'Talk', icon: Mic, onClick: () => handleNavigate('interview') },
                  { label: 'Learn', icon: BookOpen, onClick: () => handleNavigate('learn') },
                  { label: 'Tamil', icon: Languages, onClick: () => { setOpen(false); onOpenTamilZone(); } },
                  { label: 'Stars', icon: TrendingUp, onClick: () => handleNavigate('progress') },
                  { label: 'Me', icon: User, onClick: () => handleNavigate('profile') },
                ].map((nav) => (
                  <button
                    key={nav.label}
                    type="button"
                    onClick={nav.onClick}
                    className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-950 text-xs font-extrabold text-slate-800 dark:text-slate-100 transition-colors"
                  >
                    <nav.icon className="w-4 h-4" />
                    <span>{nav.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compact Side-Docked Buddy Trigger + Quick Minimize */}
      <div className="flex items-center gap-1.5">
        {!open && (
          <button
            type="button"
            onClick={() => setMinimized(true)}
            aria-label="Tuck Buddy to side"
            title="Hide Buddy"
            className="w-8 h-8 rounded-full bg-white/95 dark:bg-slate-800/95 border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 shadow-md flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={handleToggleOpen}
          aria-label="Ask Buddy what this screen does"
          className="w-12 h-12 rounded-full p-0.5 bg-indigo-600 border-2 border-white dark:border-slate-800 shadow-xl hover:scale-105 active:scale-95 transition-transform flex items-center justify-center"
        >
          <div className="w-full h-full rounded-full overflow-hidden bg-slate-900 flex items-center justify-center">
            <Buddy3DGuide expression={cheering ? 'celebrate' : open ? 'explaining' : 'waving'} speaking={speaking} size="xs" />
          </div>
        </button>
      </div>
    </div>
  );
}
