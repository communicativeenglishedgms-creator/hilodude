import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Gift,
  GraduationCap,
  Home,
  Languages,
  Mic,
  Store,
  TrendingUp,
  User,
  Volume2,
  X,
} from 'lucide-react';
import { useAppStore } from '@/src/store/useAppStore';
import { DataService } from '@/src/services/DataService';
import { SpeechService } from '@/src/services/SpeechService';
import { Buddy3DGuide } from '@/src/components/Avatar/Buddy3DGuide';

interface TourStep {
  id: string;
  target: string;
  title: string;
  text: string;
  icon: typeof Home;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'home',
    target: 'home',
    title: 'Home',
    text: 'This is Home, where you start every day.',
    icon: Home,
  },
  {
    id: 'interview',
    target: 'interview',
    title: 'Interview',
    text: 'Tap Interview to talk with a friendly teacher.',
    icon: Mic,
  },
  {
    id: 'learn',
    target: 'learn',
    title: 'Learn',
    text: 'Tap Learn for fun picture grammar lessons.',
    icon: GraduationCap,
  },
  {
    id: 'practice',
    target: 'practice',
    title: 'Practice',
    text: 'Tap Practice to try quizzes and fix mistakes.',
    icon: BookOpen,
  },
  {
    id: 'real-life-talk',
    target: 'real-life-talk',
    title: 'Real-Life Talk',
    text: 'Tap Real-Life Talk to chat in shops and schools.',
    icon: Store,
  },
  {
    id: 'tamil-zone',
    target: 'tamil-zone',
    title: 'Tamil Zone',
    text: 'Tap Tamil Zone to learn English with Tamil help.',
    icon: Languages,
  },
  {
    id: 'games',
    target: 'games',
    title: 'Games',
    text: 'Tap Games for fun surprises and word challenges.',
    icon: Gift,
  },
  {
    id: 'progress',
    target: 'progress',
    title: 'Progress',
    text: 'Tap Progress to see your stars and streak grow.',
    icon: TrendingUp,
  },
  {
    id: 'profile',
    target: 'profile',
    title: 'Profile',
    text: 'Tap Profile to switch your buddy or replay this tour.',
    icon: User,
  },
];

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function findVisibleTarget(targetName: string): HTMLElement | null {
  const nodes = document.querySelectorAll<HTMLElement>(`[data-tour="${targetName}"]`);
  for (const el of Array.from(nodes)) {
    const r = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    if (style.display !== 'none' && style.visibility !== 'hidden' && r.width > 0 && r.height > 0) {
      return el;
    }
  }
  return null;
}

export function GuidedTour() {
  const { user, route, tourActive, setUser, startTour, closeTour, setRoute } = useAppStore();
  const [stepIdx, setStepIdx] = useState(0);
  const [targetRect, setTargetRect] = useState<Rect | null>(null);
  const [speaking, setSpeaking] = useState(false);

  // Auto-open strictly ONCE for accounts with server flag hasSeenTutorial === false
  useEffect(() => {
    if (!user || !user.onboardingDone || user.hasSeenTutorial) return;
    if (route !== 'home') return;
    if (tourActive) return;
    setStepIdx(0);
    startTour();
  }, [user, route, tourActive, startTour]);

  const step = TOUR_STEPS[stepIdx] || TOUR_STEPS[0];

  const updateTargetPosition = useCallback(() => {
    if (!tourActive) return;
    const el = findVisibleTarget(step.target);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    const read = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setTargetRect({
          top: Math.max(4, r.top - 6),
          left: Math.max(4, r.left - 6),
          width: r.width + 12,
          height: r.height + 12,
        });
      } else {
        setTargetRect(null);
      }
    };
    read();
    window.setTimeout(read, reduced ? 0 : 280);
  }, [tourActive, step.target]);

  useEffect(() => {
    if (!tourActive) return;
    if (route !== 'home') {
      setRoute('home');
      return;
    }
    updateTargetPosition();
    window.addEventListener('resize', updateTargetPosition);
    window.addEventListener('scroll', updateTargetPosition, { passive: true });
    return () => {
      window.removeEventListener('resize', updateTargetPosition);
      window.removeEventListener('scroll', updateTargetPosition);
    };
  }, [tourActive, route, setRoute, updateTargetPosition]);

  // Buddy reads each short sentence aloud automatically
  useEffect(() => {
    if (!tourActive) return;
    setSpeaking(true);
    SpeechService.speak(step.text, {
      rate: 0.92,
      onEnd: () => setSpeaking(false),
    });
    return () => {
      SpeechService.stopSpeaking();
      setSpeaking(false);
    };
  }, [tourActive, step.text]);

  const finishTour = useCallback(async () => {
    SpeechService.stopSpeaking();
    setSpeaking(false);
    closeTour();
    setStepIdx(0);
    if (!user) return;
    if (!user.hasSeenTutorial) {
      setUser({ ...user, hasSeenTutorial: true });
    }
    try {
      const res = await DataService.updateProfile({ hasSeenTutorial: true });
      if (res.user) setUser(res.user);
    } catch {
      // Offline queue in DataService will retry when online
    }
  }, [closeTour, setUser, user]);

  const StepIcon = step.icon;
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === TOUR_STEPS.length - 1;

  // Position buddy card neatly so it stays visible on desktop and phones
  const cardPositionClass = useMemo(() => {
    if (!targetRect || typeof window === 'undefined') {
      return 'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2';
    }
    const placeAbove = targetRect.top > window.innerHeight * 0.52;
    return placeAbove
      ? 'left-1/2 bottom-28 md:bottom-10 -translate-x-1/2'
      : 'left-1/2 bottom-24 md:bottom-10 -translate-x-1/2';
  }, [targetRect]);

  if (!tourActive || !user) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`App tour step ${stepIdx + 1} of ${TOUR_STEPS.length}: ${step.title}`}
      className="fixed inset-0 z-[80]"
    >
      {/* Dim backdrop that clicks do not accidentally dismiss */}
      <div className="fixed inset-0 bg-slate-950/60" />

      {/* Highlight ring around the real UI button */}
      {targetRect && (
        <div
          aria-hidden="true"
          className="fixed z-[81] rounded-2xl pointer-events-none tour-ring-pulse bg-white/10 transition-all duration-200"
          style={{
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
          }}
        />
      )}

      {/* Spoken Buddy Tour Card */}
      <div
        className={`fixed z-[82] w-[calc(100%-2rem)] max-w-md rounded-3xl bg-white dark:bg-slate-900 border-2 border-indigo-500 shadow-2xl p-5 space-y-4 ${cardPositionClass}`}
      >
        <div className="flex items-start gap-3.5">
          <Buddy3DGuide expression={isLast ? 'celebrate' : 'pointing'} speaking={speaking} size="md" />
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 font-mono-num">
                {stepIdx + 1} / {TOUR_STEPS.length}
              </span>
              <button
                type="button"
                onClick={() => void finishTour()}
                aria-label="Skip tour"
                className="min-w-[40px] min-h-[40px] -mr-2 -mt-2 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <h2 className="font-display font-extrabold text-xl flex items-center gap-2 text-slate-900 dark:text-white">
              <StepIcon className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>{step.title}</span>
            </h2>
            <p className="text-base font-bold text-slate-700 dark:text-slate-200 leading-snug">
              {step.text}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setSpeaking(true);
              SpeechService.speak(step.text, {
                rate: 0.92,
                onEnd: () => setSpeaking(false),
              });
            }}
            className="min-h-[48px] px-3.5 rounded-2xl border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-sm font-bold inline-flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Volume2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span>Listen</span>
          </button>

          <button
            type="button"
            onClick={() => void finishTour()}
            className="min-h-[48px] px-3.5 rounded-2xl text-sm font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          >
            Skip
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="min-h-[48px] px-4 rounded-2xl border-2 border-slate-300 dark:border-slate-600 font-extrabold text-sm text-slate-800 dark:text-slate-100 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (isLast) void finishTour();
              else setStepIdx((i) => i + 1);
            }}
            className="min-h-[48px] px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm inline-flex items-center justify-center gap-1.5 shadow-md"
          >
            <span>{isLast ? 'Done' : 'Next'}</span>
            {!isLast && <ArrowRight className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
