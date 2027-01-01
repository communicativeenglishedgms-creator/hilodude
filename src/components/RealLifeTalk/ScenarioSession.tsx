import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Circle,
  Flag,
  FlaskConical,
  Gauge,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { getScenarioStars, REAL_LIFE_SCENARIOS, type ScenarioDef } from '@/src/constants/scenarios';
import {
  BUDDY_PERSONALITIES,
  getBuddyReportReaction,
  loadBuddyMemory,
  saveBuddyMemory,
} from '@/src/constants/buddyPersonalities';
import {
  createConversationMemory,
  runRealLifeTurn,
  type ConversationMemory,
  type ConversationMode,
} from '@/src/services/RealLifeConversationEngine';
import { SIDE_CHARACTER_META, SideCharacterAvatar } from '@/src/components/Avatar/SideCharacters';
import { BuddyAvatar } from '@/src/components/Avatar/BuddyAvatar';
import { getTrainingLabel, getTrainingStatus, VERDICT_DISCLAIMER } from '@/src/constants/rubrics';
import { SpeechService, type VoiceMode } from '@/src/services/SpeechService';
import { AmbienceService } from '@/src/services/AmbienceService';
import { DataService } from '@/src/services/DataService';
import { recordWinOutcome } from '@/src/services/HatTrickService';
import { useKeyboardShortcuts } from '@/src/hooks/useKeyboardShortcuts';
import { useAppStore } from '@/src/store/useAppStore';
import { AnimatedSceneBackdrop } from './AnimatedSceneBackdrop';
import { saveScenarioResult, SceneBadgeSvg, StarRow } from './RealLifeTalkHub';

interface TurnMessage {
  id: string;
  role: 'npc' | 'user';
  text: string;
  usedPolite?: boolean;
  relevant?: boolean;
  askedQuestion?: boolean;
  microFeedback?: string;
  suggestedCorrection?: string | null;
  intent?: string;
}

export interface ScenarioReportData {
  completed: boolean;
  partial: boolean;
  score: number | null;
  status: string;
  label: string;
  confidence: number;
  relevance: number;
  vocabulary: number;
  sentenceConstruction: number;
  grammar: number;
  continuity: number;
  questionAsking: number;
  politeness: number;
  clarity: number;
  doneCount: number;
  usefulUsed: string[];
  vocabLearned: string[];
  strongestLines: string[];
  corrections: Array<{ original: string; suggested: string; note: string }>;
  practiceAreas: string[];
  nextMission: ScenarioDef | null;
  xp: number;
  turns: number;
}

interface ScenarioSessionProps {
  scene: ScenarioDef;
  initialMode?: ConversationMode;
  testMode?: boolean;
  lowPerf?: boolean;
  onCompleteTest?: (report: ScenarioReportData) => void;
  onExit: () => void;
  onPickAnother: () => void;
}

const MAX_TURNS = 9;

export default function ScenarioSession({
  scene,
  testMode = false,
  lowPerf: initialLowPerf,
  onCompleteTest,
  onExit,
  onPickAnother,
}: ScenarioSessionProps) {
  const { user, settings, prefs, pushToast } = useAppStore();
  const level = user?.level || 'school';
  const npcMeta = SIDE_CHARACTER_META[scene.npcId];
  const initialBuddyMem = useMemo(() => loadBuddyMemory(), []);

  // Priority 3: All 20 Real-Life Scenarios play strictly in Challenge Mode only.
  const mode: ConversationMode = 'challenge';
  const [lowPerf, setLowPerf] = useState<boolean>(initialLowPerf ?? initialBuddyMem.lowPerfMode);
  const [started, setStarted] = useState(false);
  const [memory, setMemory] = useState<ConversationMemory>(() => createConversationMemory());
  const [messages, setMessages] = useState<TurnMessage[]>([]);
  const [taskQuotes, setTaskQuotes] = useState<Record<string, string>>({});
  const [input, setInput] = useState('');
  const [micStatus, setMicStatus] = useState<'idle' | 'listening' | 'processing' | 'denied'>('idle');
  const [activeTaskMic, setActiveTaskMic] = useState<string | null>(null);
  const [interimHint, setInterimHint] = useState('');
  const [npcSpeaking, setNpcSpeaking] = useState(false);
  const [voiceMode, setVoiceMode] = useState<VoiceMode>(() => SpeechService.getVoiceMode());
  const [roleSwapped, setRoleSwapped] = useState(false);
  const [muted, setMuted] = useState(() => AmbienceService.isMuted());
  const [finished, setFinished] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [reportTargetText, setReportTargetText] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('Not suitable or confusing');
  const [reportSubmitting, setReportSubmitting] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const userTurnCount = useMemo(() => messages.filter((m) => m.role === 'user').length, [messages]);
  const lastNpcText = useMemo(() => {
    const npcs = messages.filter((m) => m.role === 'npc');
    return npcs.length ? npcs[npcs.length - 1].text : scene.openingLine;
  }, [messages, scene.openingLine]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const unsub = SpeechService.onModeChange((next) => setVoiceMode(next));
    return () => {
      unsub();
      SpeechService.stopSpeaking();
      SpeechService.stopListening();
      AmbienceService.stopSceneAmbience();
    };
  }, []);

  function toggleLowPerf() {
    const next = !lowPerf;
    setLowPerf(next);
    if (!testMode) saveBuddyMemory({ lowPerfMode: next });
  }

  function speakNpc(text: string, slow = false) {
    if (muted) return;
    setNpcSpeaking(true);
    AmbienceService.setDucked(true);
    const baseRate = npcMeta.voiceRate || 1.0;
    SpeechService.speak(text, {
      voiceProfileId: scene.npcId,
      voiceId: scene.npcId,
      pitch: npcMeta.voicePitch,
      rate: slow ? 0.78 : level === 'junior' ? Math.max(0.84, baseRate - 0.08) : baseRate,
      emotion: npcMeta.voiceStyle,
      preferFemale: npcMeta.preferFemale,
      onEnd: () => {
        setNpcSpeaking(false);
        AmbienceService.setDucked(false);
      },
    });
  }

  function handleStart() {
    setStarted(true);
    setMemory(createConversationMemory());
    setTaskQuotes({});
    AmbienceService.startSceneAmbience(scene.id);
    const opening: TurnMessage = { id: 'npc_0', role: 'npc', text: scene.openingLine };
    setMessages([opening]);
    speakNpc(scene.openingLine);
  }

  function toggleMute() {
    const next = AmbienceService.toggleMute();
    setMuted(next);
    if (next) SpeechService.stopSpeaking();
  }

  async function handleSubmitSafetyReport() {
    if (!reportTargetText || reportSubmitting) return;
    setReportSubmitting(true);
    try {
      await DataService.submitSafetyReport({
        context: `scenario:${scene.id}`,
        messageText: reportTargetText,
        reason: reportReason,
      });
      pushToast('Thank you — this reply was flagged for review.', 'success');
    } catch {
      pushToast('Could not send report right now. Please try again.', 'error');
    } finally {
      setReportSubmitting(false);
      setReportTargetText(null);
      setReportReason('Not suitable or confusing');
    }
  }

  useKeyboardShortcuts(
    [
      {
        key: ' ',
        handler: () => {
          if (started && !finished) handleToggleMic();
        },
      },
      {
        key: 'r',
        handler: () => {
          if (started && !finished) speakNpc(lastNpcText, false);
        },
      },
      {
        key: 's',
        handler: () => {
          if (started && !finished) speakNpc(lastNpcText, true);
        },
      },
      {
        key: 't',
        handler: () => {
          if (started && !finished) inputRef.current?.focus();
        },
      },
      { key: 'm', handler: () => toggleMute() },
      {
        key: 'escape',
        handler: () => {
          if (reportTargetText) setReportTargetText(null);
          else onExit();
        },
      },
    ],
    !finished
  );

  function handleToggleMic(forTaskId?: string) {
    if (micStatus === 'listening') {
      setMicStatus('processing');
      SpeechService.stopListening();
      window.setTimeout(() => setMicStatus('idle'), 350);
      setActiveTaskMic(null);
      setInterimHint('');
      return;
    }
    if (!started) {
      handleStart();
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
        setMicStatus('denied');
        setActiveTaskMic(null);
        setInterimHint('');
        pushToast('Mic permission blocked or unavailable — type your answer instead.', 'info');
      },
      onEnd: () => {
        setMicStatus((prev) => (prev === 'denied' ? 'denied' : 'idle'));
        setActiveTaskMic(null);
        setInterimHint('');
      },
    });
    if (ok) {
      setMicStatus('listening');
      pushToast(
        forTaskId
          ? 'Listening! Speak your task sentence, review it, then tap Send.'
          : 'Listening! Speak clearly — edit the text if needed before sending.',
        'info'
      );
    } else {
      setMicStatus('denied');
      setActiveTaskMic(null);
      pushToast('Voice input is not supported in this browser — type your reply below.', 'info');
    }
  }

  function computeMissionReport(allMessages: TurnMessage[], quotes: Record<string, string>): ScenarioReportData {
    const userMsgs = allMessages.filter((m) => m.role === 'user');
    const doneCount = Object.keys(quotes).length;
    const allTasksDone = doneCount === scene.tasks.length;
    const nextMission =
      REAL_LIFE_SCENARIOS.find((s) => s.id !== scene.id && (s.tierLevel ?? 1) >= (scene.tierLevel ?? 1)) ||
      REAL_LIFE_SCENARIOS.find((s) => s.id !== scene.id) ||
      null;

    if (userMsgs.length === 0) {
      return {
        completed: false,
        partial: false,
        score: null,
        status: 'not_completed',
        label: 'Not Completed',
        confidence: 0,
        relevance: 0,
        vocabulary: 0,
        sentenceConstruction: 0,
        grammar: 0,
        continuity: 0,
        questionAsking: 0,
        politeness: 0,
        clarity: 0,
        doneCount: 0,
        usefulUsed: [],
        vocabLearned: scene.vocabHints ?? [],
        strongestLines: [],
        corrections: [],
        practiceAreas: ['Tap Start Talking and answer at least one turn using mic or text.'],
        nextMission: scene,
        xp: 0,
        turns: 0,
      };
    }

    const partial = !allTasksDone && userMsgs.length < 4;
    const politeCount = userMsgs.filter((m) => m.usedPolite).length;
    const relevantCount = userMsgs.filter((m) => m.relevant !== false).length;
    const questionCount = userMsgs.filter((m) => m.askedQuestion).length;
    const totalWords = userMsgs.reduce((acc, m) => acc + m.text.split(/\s+/).filter(Boolean).length, 0);
    const avgWords = totalWords / userMsgs.length;
    const uniqueWords = new Set(
      userMsgs
        .flatMap((m) => m.text.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/))
        .filter((w) => w.length > 2)
    );
    const corrections = userMsgs
      .filter((m) => m.suggestedCorrection)
      .map((m) => ({
        original: m.text,
        suggested: m.suggestedCorrection!,
        note: m.microFeedback || 'Smoother natural phrasing.',
      }));

    const taskPct = scene.tasks.length ? (doneCount / scene.tasks.length) * 100 : 0;
    const politeness = Math.min(100, Math.round((politeCount / Math.max(1, Math.min(3, userMsgs.length))) * 100));
    const relevance = Math.round((relevantCount / userMsgs.length) * 100);
    const clarity = Math.min(100, Math.round((avgWords / 7) * 100));
    const vocabulary = Math.min(100, Math.round((uniqueWords.size / 18) * 100));
    const sentenceConstruction = Math.min(100, Math.round(avgWords >= 5 ? 82 + Math.min(18, (avgWords - 5) * 4) : avgWords * 16));
    const grammar = Math.max(35, Math.min(100, Math.round(100 - corrections.length * 14)));
    const continuity = Math.min(100, Math.round((userMsgs.length / 4) * 70 + (relevance / 100) * 30));
    const questionAsking = Math.min(100, Math.round((questionCount / Math.max(1, Math.min(2, userMsgs.length))) * 100));
    const confidence = Math.round(clarity * 0.4 + politeness * 0.3 + continuity * 0.3);

    const score = Math.round(
      taskPct * 0.32 +
        relevance * 0.16 +
        politeness * 0.14 +
        sentenceConstruction * 0.12 +
        grammar * 0.1 +
        vocabulary * 0.08 +
        questionAsking * 0.08
    );
    const status = getTrainingStatus(score);
    const label = partial ? 'PARTIALLY COMPLETED' : getTrainingLabel(status, level);

    const usefulUsed = scene.usefulPhrases.filter((p) => {
      const tokens = p.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/).filter((t) => t.length > 3);
      return userMsgs.some((m) => tokens.filter((t) => m.text.toLowerCase().includes(t)).length >= 2);
    });

    const strongestLines = [...userMsgs]
      .sort((a, b) => (b.text.length + (b.usedPolite ? 25 : 0)) - (a.text.length + (a.usedPolite ? 25 : 0)))
      .slice(0, 2)
      .map((m) => m.text);

    const practiceAreas: string[] = [];
    if (doneCount < scene.tasks.length) practiceAreas.push('Complete every mission checklist goal.');
    if (politeness < 65) practiceAreas.push('Add polite openers like "Excuse me", "Could you...", and "Thank you".');
    if (questionAsking < 50) practiceAreas.push('Ask at least one curious follow-up question.');
    if (corrections.length > 0) practiceAreas.push('Review the suggested sentence upgrades below.');
    if (avgWords < 5) practiceAreas.push('Expand replies into full 5–8 word sentences.');
    if (practiceAreas.length === 0) practiceAreas.push('Try Challenge Mode next to handle surprise twists!');

    return {
      completed: true,
      partial,
      score,
      status,
      label,
      confidence,
      relevance,
      vocabulary,
      sentenceConstruction,
      grammar,
      continuity,
      questionAsking,
      politeness,
      clarity,
      doneCount,
      usefulUsed,
      vocabLearned: scene.vocabHints ?? scene.usefulPhrases.slice(0, 4),
      strongestLines,
      corrections,
      practiceAreas,
      nextMission,
      xp: partial ? Math.max(10, Math.round(score * 0.35)) : Math.max(20, Math.round(score * 0.65)),
      turns: userMsgs.length,
    };
  }

  function finishMission(finalMsgs: TurnMessage[], finalQuotes: Record<string, string>) {
    SpeechService.stopListening();
    setMicStatus('idle');
    const report = computeMissionReport(finalMsgs, finalQuotes);
    if (testMode) {
      onCompleteTest?.(report);
      pushToast('TEST MODE: Report generated without modifying learner XP or saved history.', 'info');
    } else if (report.completed && report.score !== null) {
      const earnedStars = getScenarioStars(report.score, report.doneCount, scene.tasks.length);
      saveScenarioResult(scene.id, {
        bestScore: report.score,
        stars: earnedStars,
        status: report.label,
        tasksDone: report.doneCount,
        tasksTotal: scene.tasks.length,
        badgeName: scene.badgeName,
      });
      const streakRes = recordWinOutcome(earnedStars === 3, scene.title);
      const mem = loadBuddyMemory();
      saveBuddyMemory({
        recentTopics: Array.from(new Set([scene.title, ...mem.recentTopics])).slice(0, 8),
        recentAchievements: !report.partial
          ? Array.from(new Set([scene.badgeName, ...mem.recentAchievements])).slice(0, 8)
          : mem.recentAchievements,
      });
      pushToast(
        earnedStars >= 2
          ? streakRes.isHatTrick
            ? `HAT-TRICK ${streakRes.streak}x! Superstar dance unlocked!`
            : `${earnedStars} STARS! Next place unlocked! (+${report.xp} XP)`
          : `${earnedStars} star earned. Earn 2 stars (65%+) to unlock the next place!`,
        earnedStars >= 2 ? 'success' : 'info'
      );
    }
    setFinished(true);
  }

  function handleSend(rawText?: string) {
    const text = (rawText ?? input).trim();
    if (!text || finished) return;
    if (micStatus === 'listening') {
      SpeechService.stopListening();
      setMicStatus('idle');
    }
    setInput('');
    setInterimHint('');

    const result = runRealLifeTurn(scene, text, memory, mode);
    const nextQuotes = { ...taskQuotes };
    for (const id of result.newlyDoneIds) {
      if (!nextQuotes[id]) nextQuotes[id] = text;
    }

    const userMsg: TurnMessage = {
      id: `user_${Date.now()}`,
      role: 'user',
      text,
      usedPolite: result.usedPolite,
      relevant: result.relevant,
      askedQuestion: result.askedQuestion,
      microFeedback: result.microFeedback,
      suggestedCorrection: result.suggestedCorrection,
      intent: result.intent,
    };
    const npcMsg: TurnMessage = {
      id: `npc_${Date.now() + 1}`,
      role: 'npc',
      text: result.reply,
    };

    const nextMessages = [...messages, userMsg, npcMsg];
    setMemory(result.memory);
    setTaskQuotes(nextQuotes);
    setMessages(nextMessages);
    speakNpc(result.reply);

    const nextUserCount = userTurnCount + 1;
    const allTasksDone = Object.keys(nextQuotes).length === scene.tasks.length;
    if (nextUserCount >= MAX_TURNS || (allTasksDone && nextUserCount >= 4)) {
      window.setTimeout(() => finishMission(nextMessages, nextQuotes), 1200);
    }
  }

  if (finished) {
    const report = computeMissionReport(messages, taskQuotes);
    const buddyMem = loadBuddyMemory();
    const buddyDef = BUDDY_PERSONALITIES[buddyMem.primaryPersonality];
    const buddyReactionLine =
      report.score === null
        ? buddyDef.struggleHelp[0]
        : getBuddyReportReaction(buddyMem.primaryPersonality, report.score);

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        {testMode && (
          <div className="rounded-2xl bg-purple-100 dark:bg-purple-950/60 border-2 border-purple-500 px-4 py-2.5 flex items-center gap-2 text-xs font-extrabold text-purple-900 dark:text-purple-200">
            <FlaskConical className="w-4 h-4" />
            TEST MODE — This report is a simulation and did NOT modify real learner XP or saved records.
          </div>
        )}

        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 shadow-[5px_5px_0_#0f172a] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
            <SceneBadgeSvg scene={scene} size={90} />
            <div className="space-y-1.5 flex-1">
              <p className="text-xs font-extrabold uppercase tracking-widest text-teal-600 dark:text-teal-400">
                Mission Report · {scene.title} · {mode.toUpperCase()} MODE
              </p>
              <h1 className="font-display font-bold text-3xl">{scene.badgeName}</h1>
              {report.score === null ? (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 text-sm font-bold">
                  <AlertTriangle className="w-4 h-4" />
                  Not Completed
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex justify-center sm:justify-start">
                    <StarRow
                      count={getScenarioStars(report.score, report.doneCount, scene.tasks.length)}
                      size={22}
                    />
                  </div>
                  <div className="inline-flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-bold ${
                        report.partial
                          ? 'bg-amber-200 dark:bg-amber-950/70 text-amber-950 dark:text-amber-200'
                          : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200'
                      }`}
                    >
                      <Award className="w-4 h-4" />
                      {report.label} · {report.score}/100
                    </span>
                    <span className="px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 text-xs font-extrabold">
                      {testMode ? 'Simulated ' : '+'}{report.xp} XP
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {getScenarioStars(report.score, report.doneCount, scene.tasks.length) >= 2
                      ? '2+ Stars Earned — Next place is now UNLOCKED!'
                      : 'Tip: Reach 65%+ to earn 2 stars and unlock the next place.'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Honest 0-reply Guard */}
          {report.score === null ? (
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/35 border-2 border-rose-300 dark:border-rose-800 p-5 text-center space-y-2">
              <p className="font-display font-bold text-lg text-rose-900 dark:text-rose-100">
                Interview not completed. No performance score has been generated.
              </p>
              <p className="text-sm text-rose-800 dark:text-rose-200">
                Tap Replay Scene and share at least one spoken or typed reply so we can analyze your real communication skills.
              </p>
            </div>
          ) : (
            <>
              {/* Personality-matched Buddy Reaction */}
              <div className={`rounded-3xl p-4 sm:p-5 border-2 border-slate-900 bg-gradient-to-r ${buddyDef.color} text-white flex flex-col sm:flex-row items-center gap-4`}>
                <div className="w-16 h-16 rounded-full overflow-hidden border-[3px] border-white bg-amber-100 flex items-center justify-center shrink-0">
                  <BuddyAvatar
                    buddyId={user?.buddyId || 'balu'}
                    emotion={report.score >= 78 ? 'happy' : report.score >= 52 ? 'pleased' : 'encouraging'}
                    size="sm"
                    interactive={false}
                    accessory={String(prefs?.buddyAccessory || 'none')}
                    customBuddies={settings.customBuddies}
                    className="!w-14 !h-14"
                  />
                </div>
                <div className="flex-1 text-center sm:text-left space-y-0.5">
                  <p className="text-[11px] font-black uppercase tracking-wider text-white/85">
                    {buddyDef.name} Reaction
                  </p>
                  <p className="font-display font-bold text-base sm:text-lg leading-snug">
                    “{buddyReactionLine}”
                  </p>
                </div>
              </div>

              {/* Readiness Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                  <span>{report.partial ? 'Partial Session Progress' : 'Overall Performance'}</span>
                  <span>{report.score}/100 ({report.turns} turn{report.turns === 1 ? '' : 's'})</span>
                </div>
                <div className="h-4 rounded-full bg-slate-200 dark:bg-slate-800 border border-slate-900/20 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${Math.max(8, report.score)}%`,
                      background: report.score >= 75 ? '#10B981' : report.score >= 52 ? '#F59E0B' : '#F43F5E',
                    }}
                  />
                </div>
              </div>

              {/* Detailed 8-Metric Evidence Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                {[
                  { label: 'Confidence', val: report.confidence, color: 'text-indigo-600' },
                  { label: 'Relevance', val: report.relevance, color: 'text-teal-600' },
                  { label: 'Vocabulary', val: report.vocabulary, color: 'text-violet-600' },
                  { label: 'Sentences', val: report.sentenceConstruction, color: 'text-sky-600' },
                  { label: 'Grammar', val: report.grammar, color: 'text-emerald-600' },
                  { label: 'Continuity', val: report.continuity, color: 'text-amber-600' },
                  { label: 'Questions', val: report.questionAsking, color: 'text-pink-600' },
                  { label: 'Politeness', val: report.politeness, color: 'text-orange-600' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3 border border-slate-200 dark:border-slate-700"
                  >
                    {report.score === null || report.turns === 0 ? (
                      <p className="text-xs font-bold text-slate-500 dark:text-slate-400 py-1.5">Not scored yet</p>
                    ) : (
                      <p className={`font-display font-bold text-xl ${item.color}`}>{item.val}%</p>
                    )}
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{item.label}</p>
                  </div>
                ))}
              </div>

              {/* Strongest Responses */}
              {report.strongestLines.length > 0 && (
                <div className="space-y-2">
                  <h2 className="font-display font-bold text-base flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                    <Sparkles className="w-4 h-4" /> Strongest Responses
                  </h2>
                  <ul className="space-y-1.5">
                    {report.strongestLines.map((line, i) => (
                      <li key={i} className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2 text-sm italic">
                        “{line}”
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Suggested Corrections */}
              {report.corrections.length > 0 && (
                <div className="space-y-2">
                  <h2 className="font-display font-bold text-base text-amber-700 dark:text-amber-300">
                    Suggested Corrections &amp; Polish
                  </h2>
                  <div className="space-y-2">
                    {report.corrections.map((c, i) => (
                      <div key={i} className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3 text-xs sm:text-sm space-y-1">
                        <p className="line-through text-slate-500">“{c.original}”</p>
                        <p className="font-bold text-emerald-800 dark:text-emerald-300">→ “{c.suggested}”</p>
                        <p className="text-[11px] text-amber-900 dark:text-amber-200">{c.note}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Objectives with Real Quotes */}
              <div className="space-y-2.5">
                <h2 className="font-display font-bold text-base">Objectives Done &amp; Missed</h2>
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
                              Evidence: “{quote}”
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

              {/* Vocab & Practice Areas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-4 space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                    Useful Vocabulary
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {report.vocabLearned.map((v) => (
                      <span key={v} className="px-2.5 py-1 rounded-full bg-teal-100 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200 text-xs font-bold">
                        {v}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-4 space-y-1.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                    What to Practice Next
                  </h3>
                  <ul className="text-xs space-y-1 text-slate-700 dark:text-slate-300 list-disc pl-4">
                    {report.practiceAreas.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                  {report.nextMission && (
                    <p className="text-[11px] font-bold text-orange-700 dark:text-orange-300 pt-1">
                      Suggested next mission: {report.nextMission.title}
                    </p>
                  )}
                </div>
              </div>
            </>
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
                setMemory(createConversationMemory());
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
        if (lowPerf) return;
        const rx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 14;
        const ry = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 8;
        setParallax({ x: rx, y: ry });
      }}
    >
      {testMode && (
        <div className="rounded-2xl bg-purple-100 dark:bg-purple-950/60 border-2 border-purple-500 px-4 py-2 flex items-center justify-between text-xs font-extrabold text-purple-900 dark:text-purple-200">
          <span className="inline-flex items-center gap-1.5">
            <FlaskConical className="w-4 h-4" /> TEST MODE — No real XP or learner records changed
          </span>
          <span className="uppercase">{mode}</span>
        </div>
      )}

      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-800 dark:border-slate-700 text-sm font-bold"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl border-2 border-orange-500 bg-orange-50 dark:bg-orange-950/50 text-[11px] font-extrabold text-orange-800 dark:text-orange-200">
            Challenge Mode
          </span>
          <span
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border ${
              voiceMode === 'neural'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-700 dark:text-emerald-200'
                : 'bg-amber-50 border-amber-300 text-amber-900 dark:bg-amber-950/40 dark:border-amber-700 dark:text-amber-200'
            }`}
          >
            {voiceMode === 'neural' ? 'Neural voice' : 'Browser voice backup'}
          </span>

          {started && (
            <>
              <button
                type="button"
                onClick={() => speakNpc(lastNpcText, false)}
                aria-label="Repeat last reply"
                className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[40px] rounded-xl bg-white dark:bg-slate-900 border-2 border-slate-800 dark:border-slate-700 text-xs font-bold"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Repeat
              </button>
              <button
                type="button"
                onClick={() => speakNpc(lastNpcText, true)}
                aria-label="Play last reply slowly"
                className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[40px] rounded-[6px] bg-[var(--nb-paper-card)] border border-[var(--hd-rule)] text-xs font-bold cursor-pointer"
              >
                <Gauge className="w-3.5 h-3.5" /> Slow
              </button>
              <button
                type="button"
                aria-pressed={roleSwapped}
                onClick={() => {
                  const next = !roleSwapped;
                  setRoleSwapped(next);
                  pushToast(
                    next
                      ? `Swapped roles: practise speaking as ${scene.npcName}.`
                      : 'Swapped back: speaking as yourself.',
                    'info',
                  );
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-2 min-h-[40px] rounded-[6px] border text-xs font-bold cursor-pointer ${
                  roleSwapped
                    ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                    : 'bg-[var(--nb-paper-card)] border-[var(--hd-rule)] text-[var(--nb-ink)]'
                }`}
              >
                {roleSwapped ? `Role: ${scene.npcName}` : 'Swap role'}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={toggleLowPerf}
            title="Toggle Lite / Low-Performance Mode"
            className={`p-2 min-h-[40px] rounded-xl border-2 text-xs font-bold ${
              lowPerf
                ? 'bg-amber-200 border-amber-700 text-amber-950'
                : 'bg-white dark:bg-slate-900 border-slate-800 dark:border-slate-700'
            }`}
          >
            <Zap className="w-4 h-4" />
          </button>

          {started && (
            <button
              type="button"
              onClick={() => finishMission(messages, taskQuotes)}
              className="px-4 py-2 min-h-[40px] rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs border-2 border-slate-900"
            >
              Finish Mission
            </button>
          )}
        </div>
      </div>

      {/* Main Split Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Living Animated Scene + NPC */}
        <div className="lg:col-span-2 rounded-3xl border-2 border-slate-900 overflow-hidden shadow-[5px_5px_0_#0f172a] bg-slate-900 relative min-h-[340px] flex flex-col">
          <div className="relative h-64 sm:h-72 overflow-hidden">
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
              <AnimatedSceneBackdrop scene={scene} parallax={parallax} lowPerf={lowPerf} />

              {/* NPC centered behind counter */}
              <g transform={`translate(290 ${68 + (npcSpeaking ? -2 : 0)})`}>
                <foreignObject x="0" y="0" width="220" height="240">
                  <SideCharacterAvatar id={scene.npcId} speaking={npcSpeaking} className="w-[220px] h-[240px]" />
                </foreignObject>
              </g>

              {/* Foreground counter */}
              <rect x="0" y="232" width="800" height="88" fill={scene.counterColor} />
              <rect x="0" y="232" width="800" height="10" fill={scene.accentColor} opacity="0.88" />
            </svg>

            <div className="absolute top-3 left-3 px-3 py-1.5 rounded-xl bg-slate-950/75 text-white text-xs font-bold backdrop-blur-xs">
              {scene.title} · {scene.npcName}
            </div>
            <div className="absolute top-3 right-3 px-3 py-1.5 rounded-xl bg-slate-950/75 text-amber-300 text-xs font-bold backdrop-blur-xs">
              Turn {Math.min(userTurnCount + 1, MAX_TURNS)} / {MAX_TURNS}
            </div>
          </div>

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
              <div ref={scrollRef} className="flex-1 max-h-64 overflow-y-auto p-4 space-y-3">
                {messages.map((m) => (
                  <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                        m.role === 'user'
                          ? 'bg-teal-600 text-white rounded-br-sm'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-sm'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 mb-0.5">
                        <p className="text-[10px] font-bold uppercase opacity-70">
                          {m.role === 'user' ? 'You' : scene.npcName}
                        </p>
                        {m.role === 'npc' && (
                          <button
                            type="button"
                            onClick={() => setReportTargetText(m.text)}
                            title="Report this reply"
                            aria-label="Report this reply"
                            className="text-slate-400 hover:text-rose-600 transition-colors"
                          >
                            <Flag className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      {m.text}
                    </div>
                  </div>
                ))}
              </div>

              {/* Enhanced Mic Status Strip */}
              {micStatus === 'listening' && (
                <div className="px-4 py-1.5 bg-rose-50 dark:bg-rose-950/40 border-t border-rose-200 dark:border-rose-800 flex items-center justify-between text-xs font-bold text-rose-700 dark:text-rose-200">
                  <span className="inline-flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                    {activeTaskMic ? 'Listening for task...' : 'Listening...'}
                    {interimHint && <span className="font-normal italic opacity-85">“{interimHint}”</span>}
                  </span>
                  <button type="button" onClick={() => handleToggleMic()} className="underline">Stop</button>
                </div>
              )}
              {micStatus === 'processing' && (
                <div className="px-4 py-1.5 bg-indigo-50 dark:bg-indigo-950/40 border-t border-indigo-200 dark:border-indigo-800 text-xs font-bold text-indigo-700 dark:text-indigo-200">
                  Processing your speech... review below and tap Send!
                </div>
              )}
              {micStatus === 'denied' && (
                <div className="px-4 py-1.5 bg-amber-50 dark:bg-amber-950/40 border-t border-amber-300 dark:border-amber-800 text-xs font-semibold text-amber-900 dark:text-amber-200">
                  Microphone permission denied or unavailable — you can safely type your answer below.
                </div>
              )}

              {/* Editable Transcript + Input Bar */}
              <div className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleMic()}
                  aria-label={micStatus === 'listening' ? 'Stop microphone' : 'Tap to Speak'}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl border-2 shrink-0 font-extrabold text-xs transition-all ${
                    micStatus === 'listening'
                      ? 'bg-rose-500 text-white border-rose-700 animate-pulse shadow-[0_0_0_4px_rgba(244,63,94,0.22)]'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white border-slate-900 shadow-[2px_2px_0_#0f172a]'
                  }`}
                >
                  {micStatus === 'listening' ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span className="hidden sm:inline">{micStatus === 'listening' ? 'Stop' : 'Tap to Speak'}</span>
                </button>
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSend();
                  }}
                  placeholder={`Speak or type your reply to ${scene.npcName}...`}
                  className="flex-1 min-h-[48px] px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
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
              const isTaskListening = micStatus === 'listening' && activeTaskMic === t.id;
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
                    <div className="pl-6 flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleMic(t.id)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-xl border text-[11px] font-extrabold transition-all shrink-0 ${
                          isTaskListening
                            ? 'bg-rose-500 text-white border-rose-700 animate-pulse'
                            : 'bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-200 border-indigo-300 dark:border-indigo-700'
                        }`}
                      >
                        {isTaskListening ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                        {isTaskListening ? 'Stop' : 'Speak Goal'}
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Challenge Mode: hints and corrections appear only in your final report.
          </p>
        </aside>
      </div>

      {reportTargetText && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="scenario-report-title"
            className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 shadow-2xl p-6 space-y-4"
          >
            <h2 id="scenario-report-title" className="font-display font-bold text-xl flex items-center gap-2">
              <Flag className="w-5 h-5 text-rose-600" /> Report a Reply
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 rounded-xl p-3 italic">
              “{reportTargetText}”
            </p>
            <label className="block space-y-1 text-sm font-semibold">
              <span>What went wrong?</span>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full min-h-[48px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option>Not suitable or confusing</option>
                <option>Unkind or scary wording</option>
                <option>Wrong or off-topic answer</option>
                <option>Other safety concern</option>
              </select>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTargetText(null)}
                className="px-4 py-2.5 min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 font-bold text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitSafetyReport}
                disabled={reportSubmitting}
                className="px-5 py-2.5 min-h-[48px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm disabled:opacity-50"
              >
                {reportSubmitting ? 'Sending...' : 'Send Report'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
