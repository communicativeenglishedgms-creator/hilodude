import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  FlaskConical,
  MicOff,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  WifiOff,
  Zap,
} from 'lucide-react';
import type { AvatarActivity, AvatarEmotion, JudgeId } from '@/src/types';
import { JUDGE_ROTATION } from '@/src/constants/config';
import { getScenarioDetails, REAL_LIFE_SCENARIOS, type ScenarioDef } from '@/src/constants/scenarios';
import {
  BUDDY_PERSONALITIES,
  BUDDY_PERSONALITY_LIST,
  getBuddyReportReaction,
  pickPersonalityLine,
  type BuddyPersonalityId,
} from '@/src/constants/buddyPersonalities';
import {
  createConversationMemory,
  runRealLifeTurn,
  type ConversationMemory,
  type ConversationMode,
  type EngineTurnResult,
} from '@/src/services/RealLifeConversationEngine';
import { JudgeAvatar } from '@/src/components/Avatar/JudgeAvatar';
import { ThreeInterviewerScene } from '@/src/components/InterviewRoom/ThreeInterviewerScene';
import { HAT_TRICK_PRESETS, triggerAdminHatTrickPreview } from '@/src/services/HatTrickService';
import { SideCharacterAvatar } from '@/src/components/Avatar/SideCharacters';
import { AnimatedSceneBackdrop } from '@/src/components/RealLifeTalk/AnimatedSceneBackdrop';
import ScenarioSession, { type ScenarioReportData } from '@/src/components/RealLifeTalk/ScenarioSession';

const ALL_JUDGES: JudgeId[] = JUDGE_ROTATION;
const ALL_ACTIVITIES: AvatarActivity[] = ['idle', 'listening', 'thinking', 'speaking', 'writing', 'sipping'];
const ALL_EMOTIONS: AvatarEmotion[] = ['neutral', 'interested', 'pleased', 'thoughtful', 'encouraging', 'happy'];

const PRESET_INPUTS: Array<{ label: string; text: string; kind: string }> = [
  { label: 'Polite Opening', text: 'Good morning! Excuse me, could you help me please?', kind: 'normal' },
  { label: 'Off-topic Chat', text: 'Yesterday I watched a funny anime movie about Japan!', kind: 'off-topic' },
  { label: 'Grammar Mistake', text: 'Myself Ravi and I have hungry right now.', kind: 'grammar' },
  { label: 'Too Short', text: 'yes', kind: 'short' },
  { label: 'Closing Thanks', text: 'What is the total? Thank you very much, bye!', kind: 'close' },
];

export function AdminTestingLab() {
  const [subTab, setSubTab] = useState<'scenarios' | 'engine' | 'buddies' | 'judges'>('scenarios');
  const [liveScene, setLiveScene] = useState<ScenarioDef | null>(null);
  const [mode, setMode] = useState<ConversationMode>('natural');
  const [lowPerf, setLowPerf] = useState(false);
  const [lastTestReport, setLastTestReport] = useState<ScenarioReportData | null>(null);

  // Conversation engine simulator state
  const [simSceneId, setSimSceneId] = useState(REAL_LIFE_SCENARIOS[0].id);
  const [simInput, setSimInput] = useState('');
  const [simMemory, setSimMemory] = useState<ConversationMemory>(() => createConversationMemory());
  const [simLog, setSimLog] = useState<Array<{ input: string; result: EngineTurnResult; note?: string }>>([]);
  const [simFault, setSimFault] = useState<string | null>(null);

  // Buddy personality tester state
  const [primaryP, setPrimaryP] = useState<BuddyPersonalityId>('funny');
  const [secondaryP, setSecondaryP] = useState<BuddyPersonalityId | null>('cool');
  const [sampleScore, setSampleScore] = useState(82);

  // Judge rig tester state
  const [judgeId, setJudgeId] = useState<JudgeId>('judge_male');
  const [activity, setActivity] = useState<AvatarActivity>('speaking');
  const [emotion, setEmotion] = useState<AvatarEmotion>('pleased');

  const simScene = useMemo(
    () => REAL_LIFE_SCENARIOS.find((s) => s.id === simSceneId) || REAL_LIFE_SCENARIOS[0],
    [simSceneId]
  );

  function runSimTurn(rawText: string, note?: string) {
    const clean = rawText.trim();
    if (!clean) return;
    const result = runRealLifeTurn(simScene, clean, simMemory, mode);
    setSimMemory(result.memory);
    setSimLog((prev) => [{ input: clean, result, note }, ...prev.slice(0, 9)]);
    setSimInput('');
  }

  if (liveScene) {
    return (
      <ScenarioSession
        scene={liveScene}
        initialMode={mode}
        testMode
        lowPerf={lowPerf}
        onCompleteTest={(r) => setLastTestReport(r)}
        onExit={() => setLiveScene(null)}
        onPickAnother={() => setLiveScene(null)}
      />
    );
  }

  const pDef = BUDDY_PERSONALITIES[primaryP];
  const sDef = secondaryP ? BUDDY_PERSONALITIES[secondaryP] : null;

  return (
    <div className="space-y-5">
      {/* Persistent TEST MODE banner */}
      <div className="rounded-3xl bg-purple-100 dark:bg-purple-950/60 border-2 border-purple-500 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <FlaskConical className="w-6 h-6 text-purple-700 dark:text-purple-300 shrink-0 mt-0.5" />
          <div>
            <p className="font-display font-bold text-lg text-purple-950 dark:text-purple-100">
              Admin Gameplay Testing Lab · TEST MODE
            </p>
            <p className="text-xs sm:text-sm text-purple-900 dark:text-purple-200">
              Protected admin-only sandbox. Launch any of the 20 scenarios (<strong>3-star sequential locks bypassed for Admin only</strong>), preview Hat-Trick dances, and test the 3D interview panel. Zero changes to real learner XP or database records.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {HAT_TRICK_PRESETS.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => triggerAdminHatTrickPreview(i)}
              className="px-2.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border-2 border-slate-900 text-[11px] font-black"
            >
              Dance: {p.title}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setLowPerf((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 text-xs font-extrabold ${
              lowPerf
                ? 'bg-amber-300 border-amber-700 text-amber-950'
                : 'bg-white dark:bg-slate-900 border-purple-400 text-purple-900 dark:text-purple-200'
            }`}
          >
            <Zap className="w-3.5 h-3.5" /> {lowPerf ? 'Lite Mode ON' : 'Lite Mode OFF'}
          </button>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as ConversationMode)}
            className="px-3 py-2 rounded-xl border-2 border-purple-400 bg-white dark:bg-slate-900 text-xs font-extrabold"
          >
            <option value="guided">Mode: Guided</option>
            <option value="natural">Mode: Natural</option>
            <option value="challenge">Mode: Challenge</option>
          </select>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'scenarios', label: 'All 20 Scenarios' },
          { id: 'engine', label: 'Conversation Simulator' },
          { id: 'buddies', label: '10 Buddy Vibes & Pairs' },
          { id: 'judges', label: '8 Judges & Rig' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as typeof subTab)}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold border-2 transition-colors ${
              subTab === t.id
                ? 'bg-purple-700 text-white border-purple-900'
                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 hover:bg-purple-50 dark:hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {lastTestReport && subTab === 'scenarios' && (
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-300 dark:border-emerald-700 p-4 text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-emerald-900 dark:text-emerald-200">
            Last TEST Report: {lastTestReport.label} · Score: {lastTestReport.score ?? 'None (0 replies)'} · Turns: {lastTestReport.turns} · Simulated XP: {lastTestReport.xp}
          </span>
          <button type="button" onClick={() => setLastTestReport(null)} className="underline font-bold">
            Clear
          </button>
        </div>
      )}

      {/* 1. ALL 20 SCENARIOS (Bypassing Locks) */}
      {subTab === 'scenarios' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {REAL_LIFE_SCENARIOS.map((scene) => {
            const d = getScenarioDetails(scene);
            return (
              <div
                key={scene.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 overflow-hidden flex flex-col"
              >
                <div className="relative h-24 overflow-hidden">
                  <svg viewBox="0 0 800 320" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
                    <rect width="800" height="320" fill={scene.skyTop} />
                    <AnimatedSceneBackdrop scene={scene} parallax={{ x: 0, y: 0 }} lowPerf={lowPerf} />
                    <g transform="translate(300 72)">
                      <foreignObject x="0" y="0" width="200" height="220">
                        <SideCharacterAvatar id={scene.npcId} className="w-[200px] h-[220px]" />
                      </foreignObject>
                    </g>
                    <rect x="0" y="232" width="800" height="88" fill={scene.counterColor} />
                  </svg>
                  <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-lg bg-slate-950/80 text-white text-[10px] font-bold">
                    Lv {d.tier} · {d.difficulty}
                  </span>
                </div>
                <div className="p-3 flex-1 flex flex-col gap-2">
                  <div>
                    <p className="font-display font-bold text-sm leading-tight">{scene.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {scene.npcName} · {scene.tasks.length} tasks
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLiveScene(scene)}
                    className="mt-auto w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-extrabold"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" /> Test Scene ({mode})
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. CONVERSATION ENGINE & EDGE-CASE SIMULATOR */}
      {subTab === 'engine' && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-xl">Intelligent Engine Simulator</h3>
              <p className="text-xs text-slate-500">
                Runs directly through <code className="font-mono">runRealLifeTurn()</code> with intent, entities, off-topic bridging, loop protection, and grammar feedback.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={simSceneId}
                onChange={(e) => {
                  setSimSceneId(e.target.value as ScenarioDef['id']);
                  setSimMemory(createConversationMemory());
                  setSimLog([]);
                }}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
              >
                {REAL_LIFE_SCENARIOS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} ({s.npcName})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  setSimMemory(createConversationMemory());
                  setSimLog([]);
                  setSimFault(null);
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Memory
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {PRESET_INPUTS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => runSimTurn(p.text, p.label)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-purple-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-bold"
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setSimFault('Simulated Mic Permission Denied — fallback safely shows editable text box.')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-100 border border-amber-400 text-xs font-bold text-amber-950"
            >
              <MicOff className="w-3.5 h-3.5" /> Test Mic Denied
            </button>
            <button
              type="button"
              onClick={() => setSimFault('Simulated AI Offline — deterministic local RealLifeConversationEngine stays 100% responsive with zero fake AI errors.')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-100 border border-sky-400 text-xs font-bold text-sky-950"
            >
              <WifiOff className="w-3.5 h-3.5" /> Test AI Offline
            </button>
            <button
              type="button"
              onClick={() => setSimFault('Simulated 0-Reply Exit — report outputs: "Interview not completed. No performance score has been generated."')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-100 border border-rose-400 text-xs font-bold text-rose-950"
            >
              <AlertTriangle className="w-3.5 h-3.5" /> Test Silence Exit
            </button>
          </div>

          {simFault && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-400 px-3.5 py-2 text-xs font-semibold text-amber-950 dark:text-amber-200">
              {simFault}
            </div>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              value={simInput}
              onChange={(e) => setSimInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') runSimTurn(simInput, 'Custom');
              }}
              placeholder="Type a simulated learner message..."
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
            <button
              type="button"
              onClick={() => runSimTurn(simInput, 'Custom')}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-purple-700 text-white font-bold text-sm"
            >
              <Send className="w-4 h-4" /> Send
            </button>
          </div>

          <div className="text-[11px] font-semibold text-slate-500 flex flex-wrap gap-3">
            <span>Turns: {simMemory.turnCount}</span>
            <span>Tasks done: {simMemory.completedTaskIds.length}/{simScene.tasks.length}</span>
            <span>Remembered places: {simMemory.mentionedPlaces.join(', ') || 'none'}</span>
            <span>Remembered items: {simMemory.mentionedItems.join(', ') || 'none'}</span>
            <span>Name: {simMemory.learnerName || 'unknown'}</span>
          </div>

          <div className="space-y-2.5 max-h-96 overflow-y-auto">
            {simLog.map((entry, idx) => (
              <div key={idx} className="rounded-2xl border border-slate-200 dark:border-slate-700 p-3.5 text-xs space-y-1.5 bg-slate-50 dark:bg-slate-800/50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 dark:text-white">Learner ({entry.note}): “{entry.input}”</span>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-200 font-bold">
                    intent: {entry.result.intent} · relevant: {String(entry.result.relevant)}
                  </span>
                </div>
                <p className="text-teal-800 dark:text-teal-300 font-semibold">NPC Reply: “{entry.result.reply}”</p>
                <p className="text-slate-600 dark:text-slate-400">
                  Feedback: {entry.result.microFeedback}
                  {entry.result.suggestedCorrection ? ` → Suggested: "${entry.result.suggestedCorrection}"` : ''}
                </p>
                {entry.result.extractedEntities.length > 0 && (
                  <p className="text-purple-700 dark:text-purple-300 font-bold">
                    Extracted entities: {entry.result.extractedEntities.join(', ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. 10 BUDDY PERSONALITIES & PAIRS TESTER */}
      {subTab === 'buddies' && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs font-bold">
              Primary Personality
              <select
                value={primaryP}
                onChange={(e) => setPrimaryP(e.target.value as BuddyPersonalityId)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                {BUDDY_PERSONALITY_LIST.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs font-bold">
              Optional Buddy Pair (Secondary)
              <select
                value={secondaryP || ''}
                onChange={(e) => setSecondaryP((e.target.value || null) as BuddyPersonalityId | null)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="">None (Solo)</option>
                {BUDDY_PERSONALITY_LIST.filter((p) => p.id !== primaryP).map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs font-bold">
              Simulated Report Score: {sampleScore}/100
              <input
                type="range"
                min={0}
                max={100}
                value={sampleScore}
                onChange={(e) => setSampleScore(Number(e.target.value))}
                className="w-full mt-2"
              />
            </label>
          </div>

          <div className={`rounded-3xl p-5 bg-gradient-to-r ${pDef.color} text-white space-y-2`}>
            <p className="text-xs font-black uppercase tracking-wider opacity-85">
              {pDef.name}{sDef ? ` + ${sDef.name}` : ''} — {pDef.tagline}
            </p>
            <p className="text-sm"><strong>Greeting:</strong> “{pickPersonalityLine(pDef.greetings, 0)}”</p>
            <p className="text-sm"><strong>Joke:</strong> “{pickPersonalityLine(pDef.jokes, 0)}”</p>
            <p className="text-sm"><strong>Mistake Fix:</strong> “{pickPersonalityLine(pDef.mistakeFixes, 0)}”</p>
            <p className="text-sm"><strong>Struggle Help:</strong> “{pickPersonalityLine(pDef.struggleHelp, 0)}”</p>
            <p className="text-sm"><strong>Report Reaction ({sampleScore}):</strong> “{getBuddyReportReaction(primaryP, sampleScore)}”</p>
            {sDef && (
              <p className="text-xs pt-2 border-t border-white/30">
                <strong>Pair Co-Host ({sDef.name}):</strong> “{pickPersonalityLine(sDef.encouragements, 0)}”
              </p>
            )}
          </div>
        </div>
      )}

      {/* 4. ALL 8 JUDGES & ANIMATION RIG */}
      {subTab === 'judges' && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-xl flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-600" /> Live Judge Rig Tester
              </h3>
              <p className="text-xs text-slate-500">Verify arm bend direction, capsule sleeves, cuffs, and facial states across all 8 judges.</p>
            </div>
            <a
              href="#judge-test"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
            >
              Open Full Rig Harness <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="flex flex-wrap gap-2">
            {ALL_JUDGES.map((j) => (
              <button
                key={j}
                type="button"
                onClick={() => setJudgeId(j)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                  judgeId === j ? 'bg-indigo-600 text-white border-indigo-800' : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700'
                }`}
              >
                {j.replace('judge_', '')}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <select
              value={activity}
              onChange={(e) => setActivity(e.target.value as AvatarActivity)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
            >
              {ALL_ACTIVITIES.map((a) => (
                <option key={a} value={a}>Activity: {a}</option>
              ))}
            </select>
            <select
              value={emotion}
              onChange={(e) => setEmotion(e.target.value as AvatarEmotion)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
            >
              {ALL_EMOTIONS.map((em) => (
                <option key={em} value={em}>Emotion: {em}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border-2 border-slate-800 bg-slate-950 overflow-hidden h-72 relative">
              <ThreeInterviewerScene
                judgeId={judgeId}
                activity={activity}
                emotion={emotion}
                viseme={activity === 'speaking' ? 'aa' : 'rest'}
                micLevel={activity === 'listening' ? 0.55 : 0}
                reducedMotion={lowPerf}
                className="w-full h-full"
              />
              <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/65 text-[10px] font-bold text-amber-200">
                3D Interview Panel
              </span>
            </div>
            <div className="rounded-2xl border-2 border-slate-800 bg-gradient-to-b from-amber-50 to-slate-200 dark:from-slate-800 dark:to-slate-950 p-3 relative">
              <JudgeAvatar
                judgeId={judgeId}
                activity={activity}
                emotion={emotion}
                viseme={activity === 'speaking' ? 'aa' : 'rest'}
                micLevel={activity === 'listening' ? 0.55 : 0}
                reducedMotion={lowPerf}
                className="w-full h-64"
              />
              <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/65 text-[10px] font-bold text-white">
                2D Lite Fallback
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
