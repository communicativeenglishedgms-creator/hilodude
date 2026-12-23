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
  PauseCircle,
  PlayCircle,
  Sparkles,
  TrendingUp,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import type { AppRoute } from '@/src/types';
import {
  BUDDY_PERSONALITIES,
  BUDDY_PERSONALITY_LIST,
  loadBuddyMemory,
  pickPersonalityLine,
  saveBuddyMemory,
  type BuddyMemoryState,
  type BuddyPersonalityId,
} from '@/src/constants/buddyPersonalities';
import { useAppStore } from '@/src/store/useAppStore';
import { BuddyAvatar } from '@/src/components/Avatar/BuddyAvatar';
import { SpeechService } from '@/src/services/SpeechService';
import { UiSoundService } from '@/src/services/UiSoundService';

type HelperGesture = 'wave' | 'wiggle' | 'bounce' | 'cheer' | 'peek' | 'giggle';

interface HelperChatMsg {
  id: string;
  from: 'buddy' | 'user';
  text: string;
  speaker?: string;
}

const WAYPOINTS: Array<{ id: string; style: string; bubbleAlign: string }> = [
  { id: 'br', style: 'bottom-20 md:bottom-6 right-4 sm:right-6', bubbleAlign: 'right-0 bottom-full mb-3' },
  { id: 'bl', style: 'bottom-20 md:bottom-6 left-4 sm:left-6', bubbleAlign: 'left-0 bottom-full mb-3' },
  { id: 'mr', style: 'bottom-1/3 right-4 sm:right-6', bubbleAlign: 'right-0 bottom-full mb-3' },
];

const GESTURE_LABELS: Record<HelperGesture, string> = {
  wave: 'Hey friend! 👋',
  wiggle: 'Happy dance! 🕺',
  bounce: 'Boing boing! 😄',
  cheer: 'You got this! ⭐',
  peek: 'Peek-a-boo! 👀',
  giggle: 'Hehe! 🤭',
};

interface RoamingHelperProps {
  onOpenTamilZone: () => void;
}

export function RoamingHelper({ onOpenTamilZone }: RoamingHelperProps) {
  const { user, route, settings, prefs, setRoute } = useAppStore();
  const [mem, setMem] = useState<BuddyMemoryState>(() => loadBuddyMemory());
  const [waypointIdx, setWaypointIdx] = useState(0);
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [showPersonalities, setShowPersonalities] = useState(false);
  const [gesture, setGesture] = useState<HelperGesture>('wave');
  const [bubble, setBubble] = useState<string>('');
  const [hovered, setHovered] = useState(false);

  const primary = BUDDY_PERSONALITIES[mem.primaryPersonality] || BUDDY_PERSONALITIES.funny;
  const secondary = mem.secondaryPersonality ? BUDDY_PERSONALITIES[mem.secondaryPersonality] : null;

  const [messages, setMessages] = useState<HelperChatMsg[]>(() => [
    {
      id: 'init',
      from: 'buddy',
      speaker: primary.name,
      text: `${pickPersonalityLine(primary.greetings)} Stuck somewhere or want a quick laugh? Tap a button below!`,
    },
  ]);

  const idleTimerRef = useRef<number | null>(null);
  const isLiveInterview = route === 'interview-live';

  const currentTip = useMemo(() => {
    if (route === 'learn') {
      return 'Watch the moving pictures, tap "Reveal Hint" if you get stuck, and try the Word Builder game before the quiz!';
    }
    if (route === 'grammar-fix') {
      return 'Spot one clue at a time! Tap the word chips to snap the sentence together, then click Check My Fix.';
    }
    return (
      primary.routeTips[route] ||
      primary.routeTips.home ||
      pickPersonalityLine(primary.struggleHelp)
    );
  }, [primary, route]);

  function updateMem(patch: Partial<BuddyMemoryState>) {
    const next = saveBuddyMemory(patch);
    setMem(next);
    return next;
  }

  useEffect(() => {
    if (!user) return;
    updateMem({ lastVisitedRoute: route });
  }, [route, user?.id]);

  useEffect(() => {
    if (!user || mem.muted) return;
    setBubble(`${pickPersonalityLine(primary.greetings)} 👋`);
    const t = window.setTimeout(() => setBubble(''), 4800);
    return () => window.clearTimeout(t);
  }, [user?.id, mem.primaryPersonality]);

  // Gentle roaming when enabled, idle, and not in live interview / low-perf
  useEffect(() => {
    if (!user || !mem.roamingEnabled || mem.lowPerfMode || open || hovered || minimized || isLiveInterview) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setWaypointIdx((prev) => (prev + 1) % WAYPOINTS.length);
      const gestures: HelperGesture[] = ['wave', 'wiggle', 'bounce', 'cheer', 'peek', 'giggle'];
      setGesture(gestures[Math.floor(Math.random() * gestures.length)]);
    }, 13000);
    return () => window.clearInterval(timer);
  }, [user, mem.roamingEnabled, mem.lowPerfMode, open, hovered, minimized, isLiveInterview]);

  // Friendly idle coach prompt
  useEffect(() => {
    if (!user || !mem.roamingEnabled || mem.muted || open || minimized || isLiveInterview) return;
    const resetIdle = () => {
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = window.setTimeout(() => {
        if (document.hidden) return;
        setGesture('peek');
        setBubble(currentTip);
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
  }, [user, mem.roamingEnabled, mem.muted, open, minimized, isLiveInterview, currentTip]);

  if (!user) return null;

  function triggerGesture(next: HelperGesture, line?: string) {
    setGesture(next);
    if (line && !mem.muted) setBubble(line);
    if (!mem.muted) UiSoundService.play('pop');
  }

  function appendChat(userText: string, buddyText: string, nextGesture: HelperGesture, speaker = primary.name) {
    setMessages((prev) => [
      ...prev.slice(-6),
      { id: `u_${Date.now()}`, from: 'user', text: userText },
      { id: `b_${Date.now() + 1}`, from: 'buddy', speaker, text: buddyText },
    ]);
    triggerGesture(nextGesture);
  }

  function handleJoke() {
    const joke = pickPersonalityLine(primary.jokes);
    appendChat('Tell me a joke!', joke, 'giggle', primary.name);
    if (secondary) {
      window.setTimeout(() => {
        setMessages((prev) => [
          ...prev.slice(-6),
          { id: `s_${Date.now()}`, from: 'buddy', speaker: secondary.name, text: pickPersonalityLine(secondary.encouragements) },
        ]);
      }, 350);
    }
  }

  function handleTip() {
    appendChat('Help me!', currentTip, 'cheer', primary.name);
  }

  function handleFunnyMove() {
    const moves: HelperGesture[] = ['wiggle', 'bounce', 'giggle', 'cheer', 'wave'];
    const move = moves[Math.floor(Math.random() * moves.length)];
    appendChat('Do a move!', `${GESTURE_LABELS[move]} ${pickPersonalityLine(primary.celebrations)}`, move, primary.name);
  }

  function handlePickPrimary(id: BuddyPersonalityId) {
    const nextDef = BUDDY_PERSONALITIES[id];
    updateMem({
      primaryPersonality: id,
      secondaryPersonality: mem.secondaryPersonality === id ? null : mem.secondaryPersonality,
    });
    appendChat(`Switch to ${nextDef.name}`, pickPersonalityLine(nextDef.greetings), 'cheer', nextDef.name);
  }

  function handleToggleSecondary(id: BuddyPersonalityId) {
    if (id === mem.primaryPersonality) return;
    const nextSec = mem.secondaryPersonality === id ? null : id;
    updateMem({ secondaryPersonality: nextSec });
    if (nextSec) {
      const def = BUDDY_PERSONALITIES[nextSec];
      appendChat(`Pair with ${def.name}`, `Duo ready! ${pickPersonalityLine(def.greetings)}`, 'bounce', def.name);
    }
  }

  function handleNavigate(target: AppRoute) {
    setRoute(target);
    setOpen(false);
    triggerGesture('cheer', `Zooming to ${target}! 🚀`);
    window.setTimeout(() => setBubble(''), 2500);
  }

  const gestureAnimClass =
    mem.lowPerfMode
      ? ''
      : gesture === 'wiggle'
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

  if (minimized || isLiveInterview) {
    return (
      <button
        type="button"
        onClick={() => {
          setMinimized(false);
          setOpen(true);
        }}
        title="Open your friendly buddy guide"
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

  const wp = WAYPOINTS[open || !mem.roamingEnabled ? 0 : waypointIdx];

  return (
    <div
      className={`fixed z-40 transition-all ${mem.lowPerfMode ? 'duration-150' : 'duration-[1800ms]'} ease-in-out no-print ${wp.style}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Floating Speech Bubble */}
      {!open && bubble && !mem.muted && (
        <div
          className={`absolute ${wp.bubbleAlign} w-60 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-900 shadow-[3px_3px_0_#0f172a] p-3 text-xs font-bold text-slate-900 dark:text-white leading-snug`}
        >
          <button
            type="button"
            onClick={() => setBubble('')}
            aria-label="Dismiss helper tip"
            className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-rose-500 text-white border border-slate-900 flex items-center justify-center text-[10px]"
          >
            <X className="w-3 h-3" />
          </button>
          <p className="text-[10px] font-black uppercase text-indigo-600 dark:text-amber-300 mb-0.5">
            {primary.name}
          </p>
          <p>{bubble}</p>
        </div>
      )}

      {/* Conversational Helper Panel */}
      {open && (
        <div className="mb-3 w-[320px] sm:w-[350px] max-h-[76vh] flex flex-col rounded-3xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-[3px] border-slate-900 shadow-[5px_5px_0_#0f172a] overflow-hidden">
          <div className={`px-4 py-3 bg-gradient-to-r ${primary.color} text-white border-b-2 border-slate-900 flex items-center justify-between gap-2`}>
            <div className="flex items-center gap-2.5">
              <div className={`w-10 h-10 rounded-full overflow-hidden border-2 border-white bg-amber-100 flex items-center justify-center ${gestureAnimClass}`}>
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
                <p className="font-display font-bold text-sm leading-tight">
                  {primary.name}{secondary ? ` + ${secondary.name.split(' ')[0]}` : ''}
                </p>
                <p className="text-[10px] font-bold opacity-90">{GESTURE_LABELS[gesture]}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => updateMem({ muted: !mem.muted })}
                aria-label={mem.muted ? 'Unmute buddy' : 'Mute buddy'}
                className="p-1.5 rounded-xl bg-white/20 hover:bg-white/30 border border-white/40"
              >
                {mem.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => updateMem({ roamingEnabled: !mem.roamingEnabled })}
                title={mem.roamingEnabled ? 'Pause roaming' : 'Enable roaming'}
                aria-label="Toggle buddy roaming"
                className="p-1.5 rounded-xl bg-white/20 hover:bg-white/30 border border-white/40"
              >
                {mem.roamingEnabled ? <PauseCircle className="w-3.5 h-3.5" /> : <PlayCircle className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => updateMem({ lowPerfMode: !mem.lowPerfMode })}
                title="Toggle Lite Mode"
                aria-label="Toggle Lite Mode"
                className={`p-1.5 rounded-xl border ${mem.lowPerfMode ? 'bg-amber-300 text-slate-900 border-slate-900' : 'bg-white/20 border-white/40'}`}
              >
                <Zap className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setMinimized(true);
                }}
                aria-label="Minimize helper"
                className="p-1.5 rounded-xl bg-white/20 hover:bg-white/30 border border-white/40"
              >
                <Minimize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close helper"
                className="p-1.5 rounded-xl bg-white/20 hover:bg-white/30 border border-white/40"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Toggle 10-Personality Selector */}
          <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 truncate">
              {primary.tagline}
            </span>
            <button
              type="button"
              onClick={() => setShowPersonalities((v) => !v)}
              className="shrink-0 text-[10px] font-extrabold px-2 py-0.5 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-200 border border-indigo-300"
            >
              {showPersonalities ? 'Hide Vibes' : '10 Vibes & Pairs'}
            </button>
          </div>

          {showPersonalities ? (
            <div className="p-3 space-y-2 max-h-56 overflow-y-auto">
              <p className="text-[10px] font-bold text-slate-500">
                Tap a vibe to switch buddy. Tap “+Pair” to invite a second friendly co-host!
              </p>
              <div className="space-y-1.5">
                {BUDDY_PERSONALITY_LIST.map((p) => {
                  const isPrimary = mem.primaryPersonality === p.id;
                  const isSecondary = mem.secondaryPersonality === p.id;
                  return (
                    <div
                      key={p.id}
                      className={`rounded-xl p-2 border flex items-center justify-between gap-2 ${
                        isPrimary
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handlePickPrimary(p.id)}
                        className="text-left flex-1 min-w-0"
                      >
                        <p className="text-xs font-extrabold leading-tight truncate">{p.name}</p>
                        <p className="text-[10px] text-slate-500 truncate">{p.tagline}</p>
                      </button>
                      {!isPrimary && (
                        <button
                          type="button"
                          onClick={() => handleToggleSecondary(p.id)}
                          className={`shrink-0 px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                            isSecondary
                              ? 'bg-emerald-500 text-white border-emerald-700'
                              : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {isSecondary ? 'Paired' : '+Pair'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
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
                    {m.from === 'buddy' && m.speaker && (
                      <p className="text-[9px] font-black uppercase text-indigo-600 dark:text-amber-300 mb-0.5">
                        {m.speaker}
                      </p>
                    )}
                    <p>{m.text}</p>
                    {m.from === 'buddy' && !mem.muted && (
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
          )}

          {/* Fun Actions */}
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
              <Sparkles className="w-3 h-3" /> Move
            </button>
          </div>

          {/* Quick Navigator */}
          <div className="p-3 border-t-2 border-slate-900/10 dark:border-slate-800 space-y-1.5">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
              <Compass className="w-3 h-3" /> Jump Anywhere
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { label: 'Home', icon: Home, onClick: () => handleNavigate('home') },
                { label: 'Interview', icon: Mic, onClick: () => handleNavigate('interview') },
                { label: 'Learn', icon: Sparkles, onClick: () => handleNavigate('learn') },
                { label: 'Practice', icon: BookOpen, onClick: () => handleNavigate('practice') },
                {
                  label: 'Language Learn',
                  icon: Languages,
                  onClick: () => {
                    setOpen(false);
                    onOpenTamilZone();
                  },
                },
                { label: 'Progress', icon: TrendingUp, onClick: () => handleNavigate('progress') },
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

      {/* Roaming Sticker Button */}
      <div className="flex items-end justify-end">
        <button
          type="button"
          onClick={() => {
            setOpen((v) => !v);
            setBubble('');
            triggerGesture('wave');
          }}
          aria-label="Open roaming buddy helper"
          className={`group relative w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full p-0.5 bg-gradient-to-br ${primary.color} border-[3px] border-slate-900 shadow-[4px_4px_0_#0f172a] hover:scale-105 transition-transform ${gestureAnimClass}`}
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
