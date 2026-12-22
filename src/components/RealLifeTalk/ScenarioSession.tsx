import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  Award,
  RotateCcw,
} from 'lucide-react';
import { matchScenarioReply, type ScenarioDef } from '@/src/constants/scenarios';
import { SIDE_CHARACTER_META, SideCharacterAvatar } from '@/src/components/Avatar/SideCharacters';
import { BuddyAvatar } from '@/src/components/Avatar/BuddyAvatar';
import { getTrainingLabel, getTrainingStatus, VERDICT_DISCLAIMER } from '@/src/constants/rubrics';
import { SpeechService } from '@/src/services/SpeechService';
import { AmbienceService } from '@/src/services/AmbienceService';
import { useAppStore } from '@/src/store/useAppStore';
import { saveScenarioResult, SceneBadgeSvg } from './RealLifeTalkHub';

interface TurnMessage {
  id: string;
  role: 'npc' | 'user';
  text: string;
  usedPolite?: boolean;
}

interface ScenarioSessionProps {
  scene: ScenarioDef;
  onExit: () => void;
  onPickAnother: () => void;
}

const MAX_TURNS = 9;

export default function ScenarioSession({ scene, onExit, onPickAnother }: ScenarioSessionProps) {
  const { user, settings, prefs, pushToast } = useAppStore();
  const level = user?.level || 'school';
  const showHints = level === 'junior' || level === 'school';
  const npcMeta = SIDE_CHARACTER_META[scene.npcId];

  const [started, setStarted] = useState(false);
  const [messages, setMessages] = useState<TurnMessage[]>([]);
  const [taskQuotes, setTaskQuotes] = useState<Record<string, string>>({});
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [activeTaskMic, setActiveTaskMic] = useState<string | null>(null);
  const [interimHint, setInterimHint] = useState('');
  const [npcSpeaking, setNpcSpeaking] = useState(false);
  const [muted, setMuted] = useState(() => AmbienceService.isMuted());
  const [finished, setFinished] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const userTurnCount = useMemo(() => messages.filter((m) => m.role === 'user').length, [messages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    return () => {
      SpeechService.stopSpeaking();
      SpeechService.stopListening();
      AmbienceService.stopSceneAmbience();
    };
  }, []);

  function speakNpc(text: string) {
    setNpcSpeaking(true);
    AmbienceService.setDucked(true);
    SpeechService.speak(text, {
      pitch: npcMeta.voicePitch,
      rate: level === 'junior' ? 0.9 : 0.97,
      preferFemale: npcMeta.preferFemale,
      onEnd: () => {
        setNpcSpeaking(false);
        AmbienceService.setDucked(false);
      },
    });
  }

  function handleStart() {
    setStarted(true);
    AmbienceService.startSceneAmbience(scene.id);
    const opening: TurnMessage = { id: 'npc_0', role: 'npc', text: scene.openingLine };
    setMessages([opening]);
    speakNpc(scene.openingLine);
  }

  function toggleMute() {
    const next = AmbienceService.toggleMute();
    setMuted(next);
  }

  function handleToggleMic(forTaskId?: string) {
    if (listening) {
      SpeechService.stopListening();
      setListening(false);
      setActiveTaskMic(null);
      setInterimHint('');
      return;
    }
    if (!started) {
      setStarted(true);
      AmbienceService.startSceneAmbience(scene.id);
      if (messages.length === 0) {
        setMessages([{ id: 'npc_0', role: 'npc', text: scene.openingLine }]);
      }
    }
    SpeechService.stopSpeaking();
    setNpcSpeaking(false);
    setActiveTaskMic(forTaskId ?? null);
    setInterimHint('');
    const ok = SpeechService.startListening({
      onTranscript: (finalText, interim) => {
        const combined = (finalText + (interim ? ' ' + interim : '')).trim();
        setInput(combined);
        setInterimHint(interim || '');
      },
      onError: () => {
        setListening(false);
        setActiveTaskMic(null);
        setInterimHint('');
      },
      onEnd: () => {
        setListening(false);
        setActiveTaskMic(null);
        setInterimHint('');
      },
    });
    if (ok) {
      setListening(true);
      pushToast(
        forTaskId
          ? 'Listening! Speak your sentence for that task, then tap Send.'
          : 'Mic is ON! Speak clearly — your words will appear in the box.',
        'info'
      );
    } else {
      setActiveTaskMic(null);
      pushToast('Voice input unavailable in this browser — type your reply below.', 'info');
    }
  }

  function computeMissionReport(allMessages: TurnMessage[], quotes: Record<string, string>) {
    const userMsgs = allMessages.filter((m) => m.role === 'user');
    const politeCount = userMsgs.filter((m) => m.usedPolite).length;
    const totalWords = userMsgs.reduce((acc, m) => acc + m.text.split(/\s+/).filter(Boolean).length, 0);
    const uniqueWords = new Set(
      userMsgs
        .flatMap((m) => m.text.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/))
        .filter((w) => w.length > 2)
    );
    const doneCount = Object.keys(quotes).length;
    const taskPct = scene.tasks.length ? (doneCount / scene.tasks.length) * 100 : 0;
    const politeness = Math.min(100, Math.round(userMsgs.length ? (politeCount / Math.max(1, Math.min(3, userMsgs.length))) * 100 : 0));
    const clarity = Math.min(100, Math.round(Math.min(100, (totalWords / Math.max(1, userMsgs.length * 7)) * 100)));
    const vocabulary = Math.min(100, Math.round((uniqueWords.size / 18) * 100));
    const score = Math.round(taskPct * 0.45 + politeness * 0.25 + clarity * 0.15 + vocabulary * 0.15);
    const status = getTrainingStatus(score);
    const label = getTrainingLabel(status, level);
    const usefulUsed = scene.usefulPhrases.filter((p) => {
      const tokens = p.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/).filter((t) => t.length > 3);
      return userMsgs.some((m) => tokens.filter((t) => m.text.toLowerCase().includes(t)).length >= 2);
    });
    return { score, status, label, politeness, clarity, vocabulary, doneCount, usefulUsed, xp: Math.max(15, Math.round(score * 0.6)) };
  }

  function finishMission(finalMsgs: TurnMessage[], finalQuotes: Record<string, string>) {
    SpeechService.stopListening();
    setListening(false);
    const report = computeMissionReport(finalMsgs, finalQuotes);
    saveScenarioResult(scene.id, {
      bestScore: report.score,
      status: report.label,
      tasksDone: report.doneCount,
      tasksTotal: scene.tasks.length,
      badgeName: scene.badgeName,
    });
    pushToast(`+${report.xp} XP earned! Badge: ${scene.badgeName}`, 'success');
    setFinished(true);
  }

  function handleSend(rawText?: string) {
    const text = (rawText ?? input).trim();
    if (!text || finished) return;
    if (listening) {
      SpeechService.stopListening();
      setListening(false);
    }
    setInput('');

    const matched = matchScenarioReply(scene, text, userTurnCount);
    const nextQuotes = { ...taskQuotes };
    for (const id of matched.newlyDoneIds) {
      if (!nextQuotes[id]) nextQuotes[id] = text;
    }

    const userMsg: TurnMessage = {
      id: `user_${Date.now()}`,
      role: 'user',
      text,
      usedPolite: matched.usedPolite,
    };
    const npcMsg: TurnMessage = {
      id: `npc_${Date.now() + 1}`,
      role: 'npc',
      text: matched.reply,
    };

    const nextMessages = [...messages, userMsg, npcMsg];
    setTaskQuotes(nextQuotes);
    setMessages(nextMessages);
    speakNpc(matched.reply);

    const nextUserCount = userTurnCount + 1;
    const allTasksDone = Object.keys(nextQuotes).length === scene.tasks.length;
    if (nextUserCount >= MAX_TURNS || (allTasksDone && nextUserCount >= 4)) {
      window.setTimeout(() => finishMission(nextMessages, nextQuotes), 1200);
    }
  }

  if (finished) {
    const report = computeMissionReport(messages, taskQuotes);
    const buddyJoke =
      report.score >= 80
        ? {
            title: 'WHOA! Double Finger-Guns Legend! 😎',
            line: `Wait a second — even ${scene.npcName} almost handed you the keys to the ${scene.title}! Smooth talking, super polite, zero stage fright!`,
            gesture: 'Salute + Victory Wiggle',
            bg: 'from-emerald-100 via-amber-100 to-sky-100 dark:from-emerald-950/50 dark:via-amber-950/40 dark:to-sky-950/50 border-emerald-400',
          }
        : report.score >= 55
        ? {
            title: 'Heyy! Not Bad, Almost a Superstar! 🤭',
            line: `My ears did a happy little dance! You handled ${scene.npcName} nicely — just sneak in one more polite phrase next time and I’ll buy you imaginary samosas!`,
            gesture: 'Playful Elbow Bump + Wink',
            bg: 'from-amber-100 via-pink-100 to-violet-100 dark:from-amber-950/50 dark:via-pink-950/40 dark:to-violet-950/50 border-amber-400',
          }
        : {
            title: 'Ooh, Warm-Up Mode Activated! 😄',
            line: `Hahaha did your tongue take a tiny coffee break? No worries pal! Every champ starts shy — tap Replay, hit that bright Mic button, and surprise ${scene.npcName}!`,
            gesture: 'Cheeky Giggle + High-Five Cheer',
            bg: 'from-rose-100 via-orange-100 to-amber-100 dark:from-rose-950/50 dark:via-orange-950/40 dark:to-amber-950/50 border-rose-400',
          };
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 shadow-[5px_5px_0_#0f172a] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
            <SceneBadgeSvg scene={scene} size={92} />
            <div className="space-y-1 flex-1">
              <p className="text-xs font-extrabold uppercase tracking-widest text-teal-600 dark:text-teal-400">
                Mission Report · {scene.title}
              </p>
              <h1 className="font-display font-bold text-3xl">{scene.badgeName}</h1>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 text-sm font-bold">
                <Award className="w-4 h-4" />
                {report.label} · {report.score}/100 · +{report.xp} XP
              </div>
            </div>
          </div>

          {/* Playful Buddy Kidding Reaction & Gesture Card */}
          <div className={`rounded-3xl p-4 sm:p-5 border-2 bg-gradient-to-r flex flex-col sm:flex-row items-center gap-4 ${buddyJoke.bg}`}>
            <div className="relative shrink-0 buddy-bounce">
              <div className="w-20 h-20 rounded-full overflow-hidden border-[3px] border-slate-900 shadow-[3px_3px_0_#0f172a] bg-amber-100 dark:bg-indigo-900 flex items-center justify-center">
                <BuddyAvatar
                  buddyId={user?.buddyId || 'balu'}
                  emotion={report.score >= 80 ? 'happy' : report.score >= 55 ? 'pleased' : 'encouraging'}
                  size="sm"
                  interactive={false}
                  accessory={String(prefs?.buddyAccessory || 'none')}
                  customBuddies={settings.customBuddies}
                  className="!w-16 !h-16"
                />
              </div>
              <span className="absolute -bottom-1 -right-1 px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border-2 border-slate-900 text-[10px] font-black uppercase">
                {report.score >= 80 ? '10/10' : report.score >= 55 ? 'Nice!' : 'Try!'}
              </span>
            </div>
            <div className="flex-1 text-center sm:text-left space-y-1">
              <p className="font-display font-bold text-lg text-slate-900 dark:text-white leading-tight">
                {buddyJoke.title}
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-snug">
                {buddyJoke.line}
              </p>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                Gesture: {buddyJoke.gesture}
              </p>
            </div>
          </div>

          {/* Training progress meter */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
              <span>Mission Readiness</span>
              <span>{report.label}</span>
            </div>
            <div className="h-4 rounded-full bg-slate-200 dark:bg-slate-800 border border-slate-900/20 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${Math.max(8, report.score)}%`,
                  background: report.score >= 75 ? '#10B981' : report.score >= 55 ? '#F59E0B' : '#F43F5E',
                }}
              />
            </div>
          </div>

          {/* Sub-scores */}
          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              { label: 'Politeness', val: report.politeness, color: 'text-emerald-600' },
              { label: 'Clarity', val: report.clarity, color: 'text-sky-600' },
              { label: 'Vocabulary', val: report.vocabulary, color: 'text-violet-600' },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3.5 border border-slate-200 dark:border-slate-700">
                <p className={`font-display font-bold text-2xl ${item.color}`}>{item.val}%</p>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{item.label}</p>
              </div>
            ))}
          </div>

          {/* Task evidence */}
          <div className="space-y-2.5">
            <h2 className="font-display font-bold text-lg">Tasks Done &amp; Missed</h2>
            <ul className="space-y-2">
              {scene.tasks.map((task) => {
                const quote = taskQuotes[task.id];
                return (
                  <li
                    key={task.id}
                    className={`rounded-2xl p-3 border text-sm flex items-start gap-2.5 ${
                      quote
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                        : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {quote ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-semibold">{task.label}</p>
                      {quote ? (
                        <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-0.5">
                          You said: “{quote}”
                        </p>
                      ) : (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Try next time: “{task.hintPhrase}”
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {report.usefulUsed.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                Useful Phrases You Used
              </h3>
              <div className="flex flex-wrap gap-2">
                {report.usefulUsed.map((p) => (
                  <span key={p} className="px-3 py-1 rounded-full bg-teal-100 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200 text-xs font-bold">
                    {p}
                  </span>
                ))}
              </div>
            </div>
          )}

          <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center pt-2 border-t border-slate-100 dark:border-slate-800">
            {VERDICT_DISCLAIMER}
          </p>

          <div className="flex flex-wrap gap-3 justify-center">
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setTaskQuotes({});
                setFinished(false);
                setStarted(false);
              }}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl border-2 border-slate-800 dark:border-slate-300 font-bold text-sm"
            >
              <RotateCcw className="w-4 h-4" /> Replay Scene
            </button>
            <button
              type="button"
              onClick={onPickAnother}
              className="px-6 py-3 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-[3px_3px_0_#0f172a]"
            >
              Choose Another Place
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="max-w-5xl mx-auto space-y-4"
      onMouseMove={(e) => {
        const rx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 14;
        const ry = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 8;
        setParallax({ x: rx, y: ry });
      }}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-800 dark:border-slate-700 text-sm font-bold"
        >
          <ArrowLeft className="w-4 h-4" /> Scenes
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute scene ambience' : 'Mute scene ambience'}
            className="p-2 rounded-xl bg-white dark:bg-slate-900 border-2 border-slate-800 dark:border-slate-700"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-teal-600" />}
          </button>
          {started && (
            <button
              type="button"
              onClick={() => finishMission(messages, taskQuotes)}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs border-2 border-slate-900"
            >
              Finish Mission
            </button>
          )}
        </div>
      </div>

      {/* Main Split Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Illustrated Parallax Scene + NPC */}
        <div className="lg:col-span-2 rounded-3xl border-2 border-slate-900 overflow-hidden shadow-[5px_5px_0_#0f172a] bg-slate-900 relative min-h-[340px] flex flex-col">
          <div className="relative h-64 sm:h-72 overflow-hidden">
            {/* Illustrated Parallax Background SVG */}
            <svg
              viewBox="0 0 800 320"
              className="absolute inset-0 w-full h-full object-cover"
              preserveAspectRatio="xMidYMid slice"
            >
              <defs>
                <linearGradient id={`sky_${scene.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={scene.skyTop} />
                  <stop offset="100%" stopColor={scene.skyBottom} />
                </linearGradient>
              </defs>
              <rect width="800" height="320" fill={`url(#sky_${scene.id})`} />
              {/* Distant shapes with gentle parallax */}
              <g transform={`translate(${-parallax.x * 0.6} ${-parallax.y * 0.4})`}>
                <rect x="0" y="130" width="800" height="190" fill={scene.wallColor} opacity="0.88" />
                {scene.id === 'grocery' && (
                  <>
                    <path d="M0 95 Q40 120 80 95 Q120 120 160 95 Q200 120 240 95 Q280 120 320 95 Q360 120 400 95 Q440 120 480 95 Q520 120 560 95 Q600 120 640 95 Q680 120 720 95 Q760 120 800 95 L800 50 L0 50 Z" fill="#EA580C" />
                    <circle cx="150" cy="215" r="18" fill="#EF4444" />
                    <circle cx="180" cy="218" r="16" fill="#F97316" />
                    <circle cx="620" cy="215" r="19" fill="#22C55E" />
                    <circle cx="655" cy="218" r="15" fill="#EAB308" />
                  </>
                )}
                {scene.id === 'railway' && (
                  <>
                    <rect x="60" y="145" width="210" height="58" rx="6" fill="#1E3A8A" />
                    <text x="165" y="180" textAnchor="middle" fill="#FDE047" fontSize="18" fontWeight="bold">PLATFORM 3</text>
                    <g>
                      <rect x="520" y="150" width="260" height="72" rx="10" fill="#2563EB" />
                      <rect x="540" y="164" width="44" height="24" rx="4" fill="#DBEAFE" />
                      <rect x="598" y="164" width="44" height="24" rx="4" fill="#DBEAFE" />
                      <rect x="656" y="164" width="44" height="24" rx="4" fill="#DBEAFE" />
                      <animateTransform attributeName="transform" type="translate" values="80 0; 0 0; 0 0; 80 0" dur="14s" repeatCount="indefinite" />
                    </g>
                  </>
                )}
                {scene.id === 'restaurant' && (
                  <>
                    <circle cx="160" cy="95" r="26" fill="#FDE68A" opacity="0.7" />
                    <circle cx="640" cy="95" r="26" fill="#FDE68A" opacity="0.7" />
                    <path d="M160 120 Q155 100 165 80" stroke="#FFF" strokeWidth="2.5" fill="none" opacity="0.55" />
                    <rect x="90" y="155" width="120" height="75" rx="8" fill="#7C2D36" opacity="0.25" />
                    <rect x="590" y="155" width="120" height="75" rx="8" fill="#7C2D36" opacity="0.25" />
                  </>
                )}
                {scene.id === 'clinic' && (
                  <>
                    <rect x="115" y="150" width="110" height="70" rx="10" fill="#CCFBF1" stroke="#0F766E" strokeWidth="3" />
                    <rect x="164" y="165" width="12" height="40" rx="2" fill="#0F766E" />
                    <rect x="150" y="179" width="40" height="12" rx="2" fill="#0F766E" />
                    <rect x="580" y="150" width="140" height="80" rx="8" fill="#E0F2FE" />
                  </>
                )}
                {scene.id === 'airport' && (
                  <>
                    <path d="M110 85 L155 72 L135 89 L160 93 L122 96 Z" fill="#FFFFFF" opacity="0.85">
                      <animateTransform attributeName="transform" type="translate" from="-180 0" to="780 -20" dur="18s" repeatCount="indefinite" />
                    </path>
                    <rect x="540" y="145" width="190" height="58" rx="6" fill="#0F172A" />
                    <text x="635" y="179" textAnchor="middle" fill="#FDE047" fontSize="16" fontWeight="bold">GATE 7B · ON TIME</text>
                  </>
                )}
                {scene.id === 'bank' && (
                  <>
                    <rect x="100" y="145" width="140" height="85" rx="6" fill="#CBD5E1" />
                    <rect x="560" y="145" width="150" height="52" rx="6" fill="#1E293B" />
                    <text x="635" y="177" textAnchor="middle" fill="#38BDF8" fontSize="15" fontWeight="bold">COUNTER 02</text>
                  </>
                )}
                {scene.id === 'hotel' && (
                  <>
                    <circle cx="400" cy="60" r="18" fill="#FDE68A" opacity="0.6" />
                    <rect x="90" y="140" width="160" height="90" rx="8" fill="#6B21A8" opacity="0.18" />
                    <rect x="550" y="140" width="160" height="90" rx="8" fill="#6B21A8" opacity="0.18" />
                  </>
                )}
                {scene.id === 'bus_stand' && (
                  <>
                    <rect x="70" y="142" width="180" height="54" rx="6" fill="#B45309" />
                    <text x="160" y="175" textAnchor="middle" fill="#FEF08A" fontSize="16" fontWeight="bold">BAY 3 · 24A</text>
                    <g>
                      <rect x="530" y="150" width="230" height="72" rx="12" fill="#EA580C" />
                      <rect x="548" y="164" width="44" height="24" rx="4" fill="#FEF9C3" />
                      <rect x="606" y="164" width="44" height="24" rx="4" fill="#FEF9C3" />
                      <rect x="664" y="164" width="44" height="24" rx="4" fill="#FEF9C3" />
                    </g>
                  </>
                )}
                {scene.id === 'bookshop' && (
                  <>
                    <rect x="65" y="128" width="175" height="98" rx="6" fill="#9A3412" opacity="0.22" />
                    <rect x="82" y="144" width="18" height="32" rx="2" fill="#F59E0B" />
                    <rect x="104" y="138" width="18" height="38" rx="2" fill="#10B981" />
                    <rect x="126" y="148" width="18" height="28" rx="2" fill="#3B82F6" />
                    <rect x="560" y="128" width="175" height="98" rx="6" fill="#9A3412" opacity="0.22" />
                    <rect x="580" y="144" width="22" height="34" rx="2" fill="#EC4899" />
                    <rect x="608" y="138" width="22" height="40" rx="2" fill="#8B5CF6" />
                  </>
                )}
                {scene.id === 'post_office' && (
                  <>
                    <rect x="85" y="146" width="150" height="58" rx="6" fill="#991B1B" />
                    <text x="160" y="180" textAnchor="middle" fill="#FEF08A" fontSize="15" fontWeight="bold">SPEED POST</text>
                    <rect x="595" y="140" width="54" height="84" rx="14" fill="#DC2626" />
                    <rect x="606" y="160" width="32" height="8" rx="2" fill="#1E293B" />
                  </>
                )}
                {scene.id === 'library' && (
                  <>
                    <rect x="75" y="120" width="150" height="106" rx="6" fill="#0F766E" opacity="0.22" />
                    <rect x="575" y="120" width="150" height="106" rx="6" fill="#0F766E" opacity="0.22" />
                    <rect x="100" y="145" width="16" height="30" rx="2" fill="#0D9488" />
                    <rect x="120" y="140" width="16" height="35" rx="2" fill="#F59E0B" />
                    <rect x="140" y="148" width="16" height="27" rx="2" fill="#6366F1" />
                    <rect x="600" y="140" width="16" height="35" rx="2" fill="#EC4899" />
                    <rect x="620" y="146" width="16" height="29" rx="2" fill="#14B8A6" />
                  </>
                )}
                {scene.id === 'birthday_party' && (
                  <>
                    <path d="M0 78 Q120 120 240 78 Q360 120 480 78 Q600 120 800 84" fill="none" stroke="#F43F5E" strokeWidth="4" />
                    <circle cx="135" cy="145" r="24" fill="#F43F5E" opacity="0.85" />
                    <circle cx="178" cy="128" r="22" fill="#FACC15" opacity="0.85" />
                    <circle cx="628" cy="140" r="24" fill="#38BDF8" opacity="0.85" />
                    <circle cx="668" cy="158" r="20" fill="#A855F7" opacity="0.85" />
                    <path d="M135 169 L140 218 M178 150 L174 218 M628 164 L632 218 M668 178 L664 218" stroke="#94A3B8" strokeWidth="2" />
                  </>
                )}
              </g>

              {/* NPC centered behind counter */}
              <g transform={`translate(290 ${70 + (npcSpeaking ? -2 : 0)})`}>
                <foreignObject x="0" y="0" width="220" height="240">
                  <SideCharacterAvatar id={scene.npcId} speaking={npcSpeaking} className="w-[220px] h-[240px]" />
                </foreignObject>
              </g>

              {/* Foreground counter */}
              <rect x="0" y="232" width="800" height="88" fill={scene.counterColor} />
              <rect x="0" y="232" width="800" height="10" fill={scene.accentColor} opacity="0.85" />
            </svg>

            {/* Scene title pill */}
            <div className="absolute top-3 left-3 px-3 py-1.5 rounded-xl bg-slate-950/75 text-white text-xs font-bold backdrop-blur-xs">
              {scene.title} · {scene.npcName}
            </div>
            <div className="absolute top-3 right-3 px-3 py-1.5 rounded-xl bg-slate-950/75 text-amber-300 text-xs font-bold backdrop-blur-xs">
              Turn {Math.min(userTurnCount + 1, MAX_TURNS)} / {MAX_TURNS}
            </div>
          </div>

          {/* Start Overlay or Dialogue */}
          {!started ? (
            <div className="flex-1 p-6 bg-white dark:bg-slate-900 flex flex-col items-center justify-center text-center gap-4">
              <div>
                <h2 className="font-display font-bold text-2xl">{scene.title}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{scene.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={handleStart}
                className="px-7 py-3.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-base border-2 border-slate-900 shadow-[4px_4px_0_#0f172a]"
              >
                Start Talking with {scene.npcName}
              </button>
            </div>
          ) : (
            <div className="flex-1 bg-white dark:bg-slate-900 flex flex-col">
              <div ref={scrollRef} className="flex-1 max-h-60 overflow-y-auto p-4 space-y-3">
                {messages.map((m) => (
                  <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[82%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                        m.role === 'user'
                          ? 'bg-teal-600 text-white rounded-br-sm'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-sm'
                      }`}
                    >
                      <p className="text-[10px] font-bold uppercase opacity-70 mb-0.5">
                        {m.role === 'user' ? 'You' : scene.npcName}
                      </p>
                      {m.text}
                    </div>
                  </div>
                ))}
              </div>

              {/* Key phrase chips (Junior & School) */}
              {showHints && (
                <div className="px-4 py-2 bg-amber-50/70 dark:bg-amber-950/20 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-1.5">
                  {scene.keyPhrases.map((phrase) => (
                    <button
                      key={phrase}
                      type="button"
                      onClick={() => handleSend(phrase)}
                      className="px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 text-[11px] font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100"
                    >
                      {phrase}
                    </button>
                  ))}
                </div>
              )}

              {/* Listening helper strip */}
              {listening && (
                <div className="px-4 py-1.5 bg-rose-50 dark:bg-rose-950/40 border-t border-rose-200 dark:border-rose-800 flex items-center justify-between text-xs font-bold text-rose-700 dark:text-rose-200">
                  <span className="inline-flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                    {activeTaskMic ? 'Listening for task answer...' : 'Listening! Speak into your microphone...'}
                    {interimHint && <span className="font-normal italic opacity-80">“{interimHint}”</span>}
                  </span>
                  <button type="button" onClick={() => handleToggleMic()} className="underline">Stop</button>
                </div>
              )}

              {/* Input bar */}
              <div className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleMic()}
                  aria-label={listening ? 'Stop microphone' : 'Speak answer'}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl border-2 shrink-0 font-extrabold text-xs transition-all ${
                    listening
                      ? 'bg-rose-500 text-white border-rose-700 animate-pulse shadow-[0_0_0_4px_rgba(244,63,94,0.22)]'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white border-slate-900 shadow-[2px_2px_0_#0f172a]'
                  }`}
                >
                  {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span className="hidden sm:inline">{listening ? 'Stop' : 'Speak'}</span>
                </button>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSend();
                  }}
                  placeholder={`Tap Speak or type your reply to ${scene.npcName}...`}
                  className="flex-1 px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <button
                  type="button"
                  onClick={() => handleSend()}
                  disabled={!input.trim()}
                  aria-label="Send reply"
                  className="p-3 rounded-2xl bg-teal-600 disabled:opacity-40 text-white border-2 border-slate-900 shrink-0"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Mission Checklist Sidebar */}
        <aside className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 shadow-[5px_5px_0_#0f172a] p-5 space-y-4">
          <div className="flex items-center gap-3">
            <SceneBadgeSvg scene={scene} size={48} />
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-orange-600">Mission Tasks</p>
              <h3 className="font-display font-bold text-lg leading-tight">
                {Object.keys(taskQuotes).length} / {scene.tasks.length} Done
              </h3>
            </div>
          </div>

          <ul className="space-y-2.5">
            {scene.tasks.map((t) => {
              const done = Boolean(taskQuotes[t.id]);
              const isTaskListening = listening && activeTaskMic === t.id;
              return (
                <li
                  key={t.id}
                  className={`p-3 rounded-2xl border text-xs space-y-1.5 transition-all ${
                    done
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <span className={`font-bold flex-1 ${done ? 'text-emerald-900 dark:text-emerald-200 line-through' : ''}`}>
                      {t.label}
                    </span>
                  </div>
                  {!done && (
                    <div className="pl-6 flex flex-wrap items-center justify-between gap-2">
                      {showHints && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 flex-1 min-w-[120px]">
                          Hint: “{t.hintPhrase}”
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleMic(t.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px] font-extrabold transition-all shrink-0 ${
                          isTaskListening
                            ? 'bg-rose-500 text-white border-rose-700 animate-pulse'
                            : 'bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-200 border-indigo-300 dark:border-indigo-700'
                        }`}
                      >
                        {isTaskListening ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                        {isTaskListening ? 'Stop' : 'Speak Task'}
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </div>
  );
}
