import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Home,
  Languages,
  Laugh,
  Lightbulb,
  MessageCircle,
  Mic,
  Minimize2,
  Sparkles,
  TrendingUp,
  User,
  Volume2,
  X,
} from 'lucide-react';
import type { AppRoute } from '@/src/types';
import { useAppStore } from '@/src/store/useAppStore';
import { BuddyAvatar } from '@/src/components/Avatar/BuddyAvatar';
import { SpeechService } from '@/src/services/SpeechService';
import { UiSoundService } from '@/src/services/UiSoundService';

type HelperGesture = 'wave' | 'wiggle' | 'bounce' | 'cheer' | 'peek' | 'giggle';

interface HelperChatMsg {
  id: string;
  from: 'buddy' | 'user';
  text: string;
  tamil?: string;
}

const WAYPOINTS: Array<{ id: string; style: string; bubbleAlign: string }> = [
  { id: 'br', style: 'bottom-20 md:bottom-6 right-4 sm:right-6', bubbleAlign: 'right-0 bottom-full mb-3' },
  { id: 'bl', style: 'bottom-20 md:bottom-6 left-4 sm:left-6', bubbleAlign: 'left-0 bottom-full mb-3' },
  { id: 'mr', style: 'bottom-1/3 right-4 sm:right-6', bubbleAlign: 'right-0 bottom-full mb-3' },
  { id: 'tl', style: 'top-20 left-4 sm:left-6', bubbleAlign: 'left-0 top-full mt-3' },
  { id: 'tr', style: 'top-20 right-4 sm:right-6', bubbleAlign: 'right-0 top-full mt-3' },
];

const GESTURE_LABELS: Record<HelperGesture, string> = {
  wave: 'Hey friend! 👋',
  wiggle: 'Happy dance! 🕺',
  bounce: 'Boing boing! 😄',
  cheer: 'You got this! ⭐',
  peek: 'Peek-a-boo! 👀',
  giggle: 'Hehe! 🤭',
};

const FUNNY_JOKES = [
  'Why did the grammar book go to the doctor? Because it had too many tense moments! 😄',
  'What do you call a sleeping dictionary? A pillow full of words! 🤭',
  'Why was the English teacher wearing sunglasses? Because her students were SO bright! 😎',
  'Don’t worry about tiny mistakes — even dictionaries get updated every year! 🎉',
  'If you speak English while eating samosas, is that a crunchy accent? Asking for a friend! 😂',
];

const TEACHING_TIPS: Partial<Record<AppRoute, string[]>> = {
  home: [
    'Start with a quick 5-question interview or visit 12 Everyday Places in Real-Life Talk!',
    'Tap any shortcut below if you want to explore Practice, Progress, or the separate Tamil Zone.',
  ],
  interview: [
    'Pick 5 questions for a warm-up! Use the bright Mic button inside the room.',
    'Feeling stuck? Answer at least one question before tapping End to get a detailed report!',
  ],
  'interview-live': [
    'Take one slow breath before speaking. Short clear sentences beat rushing every time!',
    'Pause for 2 seconds with "That’s a great question, let me think..." — pros love it!',
  ],
  practice: [
    'Try the Daily Quiz once a day to keep your friendly streak fire glowing!',
  ],
  'grammar-fix': [
    'Read both sentences aloud — your ears catch grammar tricks faster than your eyes!',
  ],
  progress: [
    'Look at your latest score trend! Even +2% growth is worth a happy dance!',
  ],
  report: [
    'Pick just ONE mistake from your report to practice today — small steps win big!',
  ],
  profile: [
    'Customize your level and buddy anytime to match your comfort zone.',
  ],
};

interface RoamingHelperProps {
  onOpenTamilZone: () => void;
}

export function RoamingHelper({ onOpenTamilZone }: RoamingHelperProps) {
  const { user, route, settings, prefs, setRoute } = useAppStore();
  const [waypointIdx, setWaypointIdx] = useState(0);
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [gesture, setGesture] = useState<HelperGesture>('wave');
  const [bubble, setBubble] = useState<string>('');
  const [hovered, setHovered] = useState(false);
  const [messages, setMessages] = useState<HelperChatMsg[]>(() => [
    {
      id: 'init',
      from: 'buddy',
      text: `Heyy ${user?.displayName || 'friend'}! I’m your roaming buddy! Stuck somewhere, want a laugh, or need help jumping to another page? Tap any button below!`,
    },
  ]);

  const idleTimerRef = useRef<number | null>(null);
  const isLiveInterview = route === 'interview-live';

  const currentTip = useMemo(() => {
    const list = TEACHING_TIPS[route] || TEACHING_TIPS.home!;
    return list[Math.floor(Math.random() * list.length)];
  }, [route]);

  // Keep greeting fresh if user logs in as a different learner
  useEffect(() => {
    if (!user) return;
    setBubble(`Hi ${user.displayName}! Need a hand? Tap me! 👋`);
    const t = window.setTimeout(() => setBubble(''), 4800);
    return () => window.clearTimeout(t);
  }, [user?.id, user?.displayName]);

  // Gentle roaming around safe screen edges (pauses when open, hovered, minimized, live interview, or tab hidden)
  useEffect(() => {
    if (!user || open || hovered || minimized || isLiveInterview) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setWaypointIdx((prev) => (prev + 1) % 3); // Keep roaming smoothly across br, bl, mr so nav bar stays clear
      const gestures: HelperGesture[] = ['wave', 'wiggle', 'bounce', 'cheer', 'peek', 'giggle'];
      setGesture(gestures[Math.floor(Math.random() * gestures.length)]);
    }, 13000);
    return () => window.clearInterval(timer);
  }, [user, open, hovered, minimized, isLiveInterview]);

  // Friendly struggle / idle coach prompt after 24s of inactivity
  useEffect(() => {
    if (!user || open || minimized || isLiveInterview) return;
    const resetIdle = () => {
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = window.setTimeout(() => {
        if (document.hidden) return;
        const prompts = [
          `Hey ${user.displayName}, need help? Tap me for a quick tip!`,
          'Want a quick English speaking tip? Tap me!',
          'Feeling shy? Let’s laugh at a tiny joke first — tap me!',
          currentTip,
        ];
        setGesture('peek');
        setBubble(prompts[Math.floor(Math.random() * prompts.length)]);
      }, 24000);
    };
    resetIdle();
    window.addEventListener('pointerdown', resetIdle, { passive: true });
    window.addEventListener('keydown', resetIdle, { passive: true });
    return () => {
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
      window.removeEventListener('pointerdown', resetIdle);
      window.removeEventListener('keydown', resetIdle);
    };
  }, [user, open, minimized, isLiveInterview, currentTip]);

  if (!user) return null;

  function triggerGesture(next: HelperGesture, line?: string) {
    setGesture(next);
    if (line) setBubble(line);
    UiSoundService.play('pop');
  }

  function appendChat(userText: string, buddyText: string, nextGesture: HelperGesture, tamil?: string) {
    setMessages((prev) => [
      ...prev.slice(-6),
      { id: `u_${Date.now()}`, from: 'user', text: userText },
      { id: `b_${Date.now() + 1}`, from: 'buddy', text: buddyText, tamil },
    ]);
    triggerGesture(nextGesture);
  }

  function handleJoke() {
    const joke = FUNNY_JOKES[Math.floor(Math.random() * FUNNY_JOKES.length)];
    appendChat('Tell me a joke!', joke, 'giggle');
  }

  function handleTip() {
    const list = TEACHING_TIPS[route] || TEACHING_TIPS.home!;
    const tip = list[Math.floor(Math.random() * list.length)];
    appendChat('Teach me something!', tip, 'cheer');
  }

  function handleFunnyMove() {
    const moves: HelperGesture[] = ['wiggle', 'bounce', 'giggle', 'cheer', 'wave'];
    const move = moves[Math.floor(Math.random() * moves.length)];
    appendChat('Do a funny move!', `${GESTURE_LABELS[move]} High-five from your pocket buddy!`, move);
  }

  function handleNavigate(target: AppRoute) {
    setRoute(target);
    setOpen(false);
    triggerGesture('cheer', `Zooming to ${target}! 🚀`);
    window.setTimeout(() => setBubble(''), 2500);
  }

  const gestureAnimClass =
    gesture === 'wiggle'
      ? 'helper-wiggle'
      : gesture === 'bounce'
      ? 'buddy-bounce'
      : gesture === 'giggle'
      ? 'helper-giggle'
      : gesture === 'peek'
      ? 'helper-peek'
      : gesture === 'cheer'
      ? 'buddy-squash'
      : 'buddy-float';

  // Tiny tucked button during live interview or when minimized
  if (minimized || isLiveInterview) {
    return (
      <button
        type="button"
        onClick={() => {
          setMinimized(false);
          setOpen(true);
        }}
        title="Open your friendly helper buddy"
        className="fixed bottom-20 md:bottom-5 right-4 z-40 w-12 h-12 rounded-full overflow-hidden border-[3px] border-slate-900 shadow-[3px_3px_0_#0f172a] bg-amber-100 dark:bg-indigo-900 flex items-center justify-center hover:scale-110 transition-transform no-print"
      >
        <BuddyAvatar
          buddyId={user.buddyId}
          size="sm"
          interactive={false}
          accessory={String(prefs?.buddyAccessory || 'none')}
          customBuddies={settings.customBuddies}
          className="!w-10 !h-10"
        />
      </button>
    );
  }

  const wp = WAYPOINTS[open ? 0 : waypointIdx];

  return (
    <div
      className={`fixed z-40 transition-all duration-[1800ms] ease-in-out no-print ${wp.style}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Floating Speech Bubble when closed */}
      {!open && bubble && (
        <div
          className={`absolute ${wp.bubbleAlign} w-60 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-900 shadow-[3px_3px_0_#0f172a] p-3 text-xs font-bold text-slate-900 dark:text-white leading-snug animate-fade-in`}
        >
          <button
            type="button"
            onClick={() => setBubble('')}
            aria-label="Dismiss helper tip"
            className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-rose-500 text-white border border-slate-900 flex items-center justify-center text-[10px]"
          >
            <X className="w-3 h-3" />
          </button>
          <p>{bubble}</p>
        </div>
      )}

      {/* Conversational Helper + Navigator Panel */}
      {open && (
        <div className="mb-3 w-[310px] sm:w-[340px] max-h-[70vh] flex flex-col rounded-3xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-[3px] border-slate-900 shadow-[5px_5px_0_#0f172a] overflow-hidden">
          <div className="px-4 py-3 bg-gradient-to-r from-amber-300 via-pink-200 to-sky-200 dark:from-indigo-950 dark:via-purple-950 dark:to-teal-950 border-b-2 border-slate-900 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className={`w-10 h-10 rounded-full overflow-hidden border-2 border-slate-900 bg-amber-100 dark:bg-indigo-900 flex items-center justify-center ${gestureAnimClass}`}>
                <BuddyAvatar
                  buddyId={user.buddyId}
                  size="sm"
                  interactive={false}
                  accessory={String(prefs?.buddyAccessory || 'none')}
                  customBuddies={settings.customBuddies}
                  className="!w-9 !h-9"
                />
              </div>
              <div>
                <p className="font-display font-bold text-sm leading-tight text-slate-900 dark:text-white">
                  Buddy Guide
                </p>
                <p className="text-[11px] font-bold text-indigo-800 dark:text-amber-300">
                  {GESTURE_LABELS[gesture]}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setMinimized(true);
                }}
                aria-label="Minimize helper"
                className="p-1.5 rounded-xl bg-white/80 dark:bg-slate-800 border border-slate-900"
              >
                <Minimize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close helper"
                className="p-1.5 rounded-xl bg-white/80 dark:bg-slate-800 border border-slate-900"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Mini Chat Stream */}
          <div className="p-3 space-y-2 max-h-48 overflow-y-auto bg-gradient-to-b from-amber-50/40 to-sky-50/40 dark:from-slate-950/30 dark:to-slate-900/30">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[88%] px-3 py-2 rounded-2xl text-xs leading-snug border ${
                    m.from === 'user'
                      ? 'bg-indigo-600 text-white border-slate-900 font-semibold'
                      : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-300 dark:border-slate-700 font-semibold'
                  }`}
                >
                  {m.tamil && (
                    <p className="text-[11px] font-bold text-indigo-700 dark:text-amber-300 mb-0.5">{m.tamil}</p>
                  )}
                  <p>{m.text}</p>
                  {m.from === 'buddy' && (
                    <button
                      type="button"
                      onClick={() => SpeechService.speak(m.text, { rate: 0.94 })}
                      className="mt-1 inline-flex items-center gap-1 text-[10px] font-extrabold text-teal-700 dark:text-teal-300 hover:underline"
                    >
                      <Volume2 className="w-3 h-3" /> Hear me
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Fun Conversation Buttons */}
          <div className="px-3 py-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={handleTip}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 border border-amber-400 text-[11px] font-extrabold text-amber-900 dark:text-amber-200"
            >
              <Lightbulb className="w-3 h-3" /> Tip
            </button>
            <button
              type="button"
              onClick={handleJoke}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-pink-100 hover:bg-pink-200 dark:bg-pink-950/60 border border-pink-400 text-[11px] font-extrabold text-pink-900 dark:text-pink-200"
            >
              <Laugh className="w-3 h-3" /> Joke
            </button>
            <button
              type="button"
              onClick={handleFunnyMove}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-violet-100 hover:bg-violet-200 dark:bg-violet-950/60 border border-violet-400 text-[11px] font-extrabold text-violet-900 dark:text-violet-200"
            >
              <Sparkles className="w-3 h-3" /> Funny Move
            </button>
          </div>

          {/* Quick Navigator Shortcuts */}
          <div className="p-3 border-t-2 border-slate-900/10 dark:border-slate-800 space-y-1.5">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <Compass className="w-3 h-3" /> Jump Anywhere
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { label: 'Home', icon: Home, onClick: () => handleNavigate('home') },
                { label: 'Interview', icon: Mic, onClick: () => handleNavigate('interview') },
                { label: 'Practice', icon: BookOpen, onClick: () => handleNavigate('practice') },
                {
                  label: 'Tamil Zone',
                  icon: Languages,
                  onClick: () => {
                    setOpen(false);
                    onOpenTamilZone();
                  },
                },
                { label: 'Progress', icon: TrendingUp, onClick: () => handleNavigate('progress') },
                { label: 'Profile', icon: User, onClick: () => handleNavigate('profile') },
              ].map((nav) => (
                <button
                  key={nav.label}
                  type="button"
                  onClick={nav.onClick}
                  className="flex flex-col items-center gap-0.5 py-1.5 px-1 rounded-xl bg-slate-100 hover:bg-amber-200 dark:bg-slate-800 dark:hover:bg-indigo-900 border border-slate-900/20 text-[10px] font-extrabold text-slate-800 dark:text-slate-100 transition-colors"
                >
                  <nav.icon className="w-3.5 h-3.5" />
                  {nav.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Roaming Comic Sticker Avatar Button */}
      <div className="flex items-end justify-end">
        <button
          type="button"
          onClick={() => {
            setOpen((v) => !v);
            setBubble('');
            triggerGesture('wave');
          }}
          aria-label="Open roaming buddy helper"
          className={`group relative w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full p-0.5 bg-gradient-to-br from-amber-300 via-pink-400 to-sky-400 border-[3px] border-slate-900 shadow-[4px_4px_0_#0f172a] hover:scale-105 transition-transform ${gestureAnimClass}`}
        >
          <div className="w-full h-full rounded-full overflow-hidden bg-amber-100 dark:bg-indigo-900 flex items-center justify-center">
            <BuddyAvatar
              buddyId={user.buddyId}
              emotion={gesture === 'cheer' ? 'happy' : 'neutral'}
              size="sm"
              interactive={false}
              accessory={String(prefs?.buddyAccessory || 'none')}
              customBuddies={settings.customBuddies}
              className="!w-14 !h-14"
            />
          </div>
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border-2 border-slate-900 text-[9px] font-black uppercase text-slate-900 dark:text-white whitespace-nowrap shadow-[1px_1px_0_#0f172a] inline-flex items-center gap-0.5">
            <MessageCircle className="w-2.5 h-2.5 text-orange-500" /> Guide
          </span>
        </button>
      </div>
    </div>
  );
}
