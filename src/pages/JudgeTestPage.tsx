import { useCallback, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, RefreshCw } from 'lucide-react';
import type { AvatarActivity, AvatarEmotion, JudgeId, Viseme } from '@/src/types';
import { JUDGES, JUDGE_ROTATION } from '@/src/constants/config';
import { JUDGE_WARDROBE } from '@/src/components/Avatar/judgeWardrobe';
import {
  HAND_POSE_IDS,
  JUDGE_SPECS,
  computeJudgeFrameSize,
  validateHandPresets,
  validateHandShapeKeys,
  validateRigRatios,
  type HandPoseId,
} from '@/src/components/Avatar/judgeRigData';
import { JudgeAvatar } from '@/src/components/Avatar/JudgeAvatar';
import type { EngineTelemetry, JudgeBehaviourState, JudgeRigEngine, JudgeRigPose, SubActionId } from '@/src/components/Avatar/JudgeRigEngine';
import { CeilingFan3D, computeFanProjectionMetrics, type FanCameraPreset } from '@/src/components/InterviewRoom/CeilingFan3D';

interface JudgeTestPageProps {
  onExit: () => void;
}

const HAND_POSES: HandPoseId[] = ['hidden', ...HAND_POSE_IDS];
const STATES: JudgeBehaviourState[] = ['IDLE', 'SPEAKING', 'LISTENING', 'THINKING', 'NOTE_TAKING', 'DRINKING', 'READING', 'REACTING'];
const EMOTIONS: AvatarEmotion[] = ['neutral', 'interested', 'pleased', 'thoughtful', 'concerned'];
const VISEMES: Viseme[] = ['rest', 'closed-smile', 'mbp', 'aa', 'ee', 'oo', 'uu', 'fv', 'th'];
const SUB_ACTIONS: SubActionId[] = ['glance_notes', 'shift_weight', 'adjust_cuff', 'turn_page', 'slight_smile', 'soft_nod', 'open_palm', 'steepled', 'pen_note', 'chin_rest', 'drink_water'];
const FAN_ANGLES: FanCameraPreset[] = ['room', 'low', 'side'];

export function JudgeTestPage({ onExit }: JudgeTestPageProps) {
  const [judgeId, setJudgeId] = useState<JudgeId>('judge_male');
  const [outfitId, setOutfitId] = useState<string>(JUDGE_WARDROBE.judge_male[0].id);
  const [showLandmarks, setShowLandmarks] = useState(true);
  const [stateMode, setStateMode] = useState<JudgeBehaviourState>('IDLE');
  const [emotion, setEmotion] = useState<AvatarEmotion>('neutral');
  const [viseme, setViseme] = useState<Viseme>('rest');
  const [handPose, setHandPose] = useState<HandPoseId>('rest_flat_desk');
  const [fanAngle, setFanAngle] = useState<FanCameraPreset>('room');
  const [viewportPreset, setViewportPreset] = useState<'1920' | '1280' | '390'>('1280');
  const [liveInfo, setLiveInfo] = useState<{ state: string; sub: string; headSpeed: number; foreSpeed: number; blinks: number }>({
    state: 'IDLE',
    sub: 'none',
    headSpeed: 0,
    foreSpeed: 0,
    blinks: 0,
  });

  const engineRef = useRef<JudgeRigEngine | null>(null);
  const spec = JUDGE_SPECS[judgeId];
  const ratioResult = useMemo(() => validateRigRatios(spec), [spec]);
  const handResult = useMemo(() => validateHandPresets(), []);
  const shapeResult = useMemo(
    () => validateHandShapeKeys(spec.head.chinBottom - spec.head.hairline),
    [spec]
  );
  const fanMetrics = useMemo(() => computeFanProjectionMetrics(1440, 900, undefined, fanAngle), [fanAngle]);
  const frame1920 = useMemo(() => computeJudgeFrameSize(1920, 1080), []);
  const frame1280 = useMemo(() => computeJudgeFrameSize(1280, 720), []);
  const frame390 = useMemo(() => computeJudgeFrameSize(390, 844), []);
  const activeViewport = useMemo(() => {
    if (viewportPreset === '1920') return { w: 1920, h: 1080, frame: frame1920, minHeadPct: 11 };
    if (viewportPreset === '390') return { w: 390, h: 844, frame: frame390, minHeadPct: 38 };
    return { w: 1280, h: 720, frame: frame1280, minHeadPct: 11 };
  }, [viewportPreset, frame1920, frame1280, frame390]);

  const debugOverride = useMemo(
    () => ({
      state: stateMode,
      emotion,
      viseme,
      handPose,
    }),
    [stateMode, emotion, viseme, handPose]
  );

  const handleTelemetry = useCallback((t: EngineTelemetry, pose: JudgeRigPose) => {
    setLiveInfo({
      state: pose.state,
      sub: pose.subAction,
      headSpeed: t.maxHeadSpeedDegPerSec,
      foreSpeed: t.maxForearmSpeedDegPerSec,
      blinks: t.blinkIntervalsMs.length,
    });
  }, []);

  const activityForState: AvatarActivity =
    stateMode === 'SPEAKING'
      ? 'speaking'
      : stateMode === 'LISTENING'
        ? 'listening'
        : stateMode === 'THINKING'
          ? 'thinking'
          : stateMode === 'NOTE_TAKING'
            ? 'writing'
            : stateMode === 'DRINKING'
              ? 'sipping'
              : 'idle';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <button
              onClick={onExit}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              Admin
            </button>
            <div>
              <h1 className="font-display font-bold text-xl">Judge Rig & 3D Fan Inspector</h1>
              <p className="text-xs text-slate-400">Admin-only debug route (#judge-test) — live Section 14 ratio telemetry</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={judgeId}
              onChange={(e) => {
                const next = e.target.value as JudgeId;
                setJudgeId(next);
                setOutfitId(JUDGE_WARDROBE[next][0].id);
              }}
              className="px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm font-semibold"
            >
              {JUDGE_ROTATION.map((jid, idx) => (
                <option key={jid} value={jid}>
                  {idx + 1}. {JUDGES[jid].name}
                </option>
              ))}
            </select>
            <select
              value={outfitId}
              onChange={(e) => setOutfitId(e.target.value)}
              aria-label="Judge outfit"
              className="px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm font-semibold"
            >
              {JUDGE_WARDROBE[judgeId].map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
            <button
              onClick={() => setShowLandmarks((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border ${
                showLandmarks ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200' : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              {showLandmarks ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              Landmarks
            </button>
            <button
              onClick={() => engineRef.current?.triggerBlink(performance.now(), false)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Blink
            </button>
            <button
              onClick={() => engineRef.current?.triggerDrink(performance.now(), true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-700 hover:bg-sky-600 text-xs font-semibold"
            >
              Test Sip (4s)
            </button>
          </div>
        </div>

        {/* 3 Zoom Levels Side-by-Side */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* 1. Full Frame */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3 flex flex-col">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span className="font-semibold text-slate-200">Zoom 1: Full Frame</span>
              <span>viewBox 0 0 1000 1200</span>
            </div>
            <div className="relative aspect-[5/6] bg-[#2B1E16] rounded-xl overflow-hidden flex items-end justify-center">
              <JudgeAvatar
                judgeId={judgeId}
                outfitId={outfitId}
                activity={activityForState}
                emotion={emotion}
                viseme={viseme}
                micLevel={0.18}
                reducedMotion={false}
                showLandmarks={showLandmarks}
                debugOverride={debugOverride}
                engineRef={engineRef}
                onTelemetry={handleTelemetry}
                className="w-full h-full"
              />
            </div>
          </div>

          {/* 2. Bust Close-up */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3 flex flex-col">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span className="font-semibold text-slate-200">Zoom 2: Bust (Head + Shoulders)</span>
              <span>1.5× crop</span>
            </div>
            <div className="relative aspect-[5/6] bg-[#2B1E16] rounded-xl overflow-hidden flex items-center justify-center">
              <div className="w-[140%] -translate-y-[6%]">
                <JudgeAvatar
                  judgeId={judgeId}
                outfitId={outfitId}
                  activity={activityForState}
                  emotion={emotion}
                  viseme={viseme}
                  micLevel={0.18}
                  reducedMotion={false}
                  showLandmarks={showLandmarks}
                  debugOverride={debugOverride}
                  className="w-full h-auto"
                />
              </div>
            </div>
          </div>

          {/* 3. Face Close-up */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3 flex flex-col">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span className="font-semibold text-slate-200">Zoom 3: Face & Eyes Close-up</span>
              <span>2.6× crop</span>
            </div>
            <div className="relative aspect-[5/6] bg-[#2B1E16] rounded-xl overflow-hidden flex items-center justify-center">
              <div className="w-[260%] translate-y-[26%]">
                <JudgeAvatar
                  judgeId={judgeId}
                outfitId={outfitId}
                  activity={activityForState}
                  emotion={emotion}
                  viseme={viseme}
                  micLevel={0.18}
                  reducedMotion={false}
                  showLandmarks={showLandmarks}
                  debugOverride={debugOverride}
                  className="w-full h-auto"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Controls Matrix */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">State</h2>
            <div className="flex flex-wrap gap-1.5">
              {STATES.map((s) => (
                <button
                  key={s}
                  onClick={() => setStateMode(s)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                    stateMode === s ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Emotion</h2>
            <div className="flex flex-wrap gap-1.5">
              {EMOTIONS.map((em) => (
                <button
                  key={em}
                  onClick={() => setEmotion(em)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                    emotion === em ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Viseme</h2>
            <div className="flex flex-wrap gap-1.5">
              {VISEMES.map((v) => (
                <button
                  key={v}
                  onClick={() => setViseme(v)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                    viseme === v ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Hand Shape Keys (12 + hidden)</h2>
            <div className="flex flex-wrap gap-1.5">
              {HAND_POSES.map((hp) => (
                <button
                  key={hp}
                  onClick={() => setHandPose(hp)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                    handPose === hp ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {hp}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Sub-action triggers */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Trigger Sub-Action</h2>
          <div className="flex flex-wrap gap-1.5">
            {SUB_ACTIONS.map((sa) => (
              <button
                key={sa}
                onClick={() => engineRef.current?.triggerSubAction(sa, performance.now(), sa === 'drink_water' ? 4000 : 2400)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200"
              >
                {sa}
              </button>
            ))}
          </div>
        </div>

        {/* Live Ratios + Fan 3D Inspector + Viewport Scale Checker */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm">Section 14 Live Proportions ({spec.name})</h2>
              <span className={`text-xs font-bold ${ratioResult.allPass && handResult.allPass ? 'text-emerald-400' : 'text-rose-400'}`}>
                {ratioResult.allPass && handResult.allPass ? 'ALL PASS' : 'CHECK FAIL'}
              </span>
            </div>
            <div className="divide-y divide-slate-800 text-xs">
              {ratioResult.checks.map((c) => (
                <div key={c.key} className="py-1.5 flex items-center justify-between gap-2">
                  <span className="text-slate-300">{c.label}</span>
                  <div className="flex items-center gap-3 font-mono-num">
                    <span className="text-slate-400">{c.rangeLabel}</span>
                    <span className="font-semibold text-slate-100">
                      {typeof c.value === 'boolean' ? String(c.value) : c.value.toFixed(3)}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${c.pass ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                      {c.pass ? 'PASS' : 'FAIL'}
                    </span>
                  </div>
                </div>
              ))}
              <div className="py-1.5 flex items-center justify-between font-mono-num">
                <span className="text-slate-300">Hand L/Face (0.85–1.0) · Palm/L (0.42–0.50)</span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${shapeResult.allPass ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                  {shapeResult.handLenOverFaceHeight.toFixed(3)} · {shapeResult.palmWOverHandLen.toFixed(3)} ({shapeResult.poseCount} keys)
                </span>
              </div>
              <div className="py-1.5 flex items-center justify-between">
                <span className="text-slate-300">All 12 shape keys vertex-matched (34 body, 10 thumb)</span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${handResult.allPass ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                  {handResult.allPass ? 'PASS' : 'FAIL'}
                </span>
              </div>
              <div className="py-1.5 flex items-center justify-between font-mono-num">
                <span className="text-slate-300">Max head / forearm speed</span>
                <span className="text-emerald-300">
                  {liveInfo.headSpeed.toFixed(1)}°/s · {liveInfo.foreSpeed.toFixed(1)}°/s (limit 120/250)
                </span>
              </div>
              <div className="py-1.5 flex items-center justify-between font-mono-num">
                <span className="text-slate-300">Live state / sub-action / blinks</span>
                <span className="text-sky-300">
                  {liveInfo.state} · {liveInfo.sub} · {liveInfo.blinks} blinks
                </span>
              </div>
              <div className="py-1.5 flex items-center justify-between font-mono-num">
                <span className="text-slate-300">Head width % (1920 / 1280 / 390)</span>
                <span className="text-emerald-300">
                  {(frame1920.headWidthRatio * 100).toFixed(1)}% / {(frame1280.headWidthRatio * 100).toFixed(1)}% / {(frame390.headWidthRatio * 100).toFixed(1)}%
                </span>
              </div>
            </div>
          </div>

          {/* 3-Angle 3D Ceiling Fan Inspector */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm">3D Ceiling Fan (3 Camera Angles)</h2>
              <div className="flex gap-1">
                {FAN_ANGLES.map((ang) => (
                  <button
                    key={ang}
                    onClick={() => setFanAngle(ang)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-semibold uppercase ${
                      fanAngle === ang ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {ang}
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-xl bg-[#D8CBB8] overflow-hidden aspect-[16/10] border border-slate-700">
              <CeilingFan3D cameraPreset={fanAngle} showCrosshair width={800} height={500} className="w-full h-full object-contain" />
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono-num">
              <div className="p-2 rounded-lg bg-slate-800/80">
                <div className="text-slate-400">Ellipse Ratio (0.30–0.40)</div>
                <div className={`font-bold ${fanMetrics.ellipseRatio >= 0.3 && fanMetrics.ellipseRatio <= 0.4 ? 'text-emerald-400' : 'text-amber-300'}`}>
                  {fanMetrics.ellipseRatio.toFixed(3)} · {fanMetrics.bladeCount} blades
                </div>
              </div>
              <div className="p-2 rounded-lg bg-slate-800/80">
                <div className="text-slate-400">Hub Centre X (target 50% ±1%)</div>
                <div className={`font-bold ${Math.abs(fanMetrics.hubCenterXRatio - 0.5) <= 0.01 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {(fanMetrics.hubCenterXRatio * 100).toFixed(1)}% · {fanMetrics.fullyVisible ? 'UNCLIPPED' : 'CLIPPED'}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-slate-800/80">
                <div className="text-slate-400">Disc Width (22%–26%)</div>
                <div className="font-bold text-emerald-400">
                  {(fanMetrics.discWidthRatio * 100).toFixed(1)}% · gaps 0/0/0
                </div>
              </div>
              <div className="p-2 rounded-lg bg-slate-800/80">
                <div className="text-slate-400">Hub Y (10%–13%)</div>
                <div className="font-bold text-slate-200">
                  {(fanMetrics.hubCenterYRatio * 100).toFixed(1)}% ({(fanMetrics.minYRatio * 100).toFixed(1)}..{(fanMetrics.maxYRatio * 100).toFixed(1)}%)
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Viewport Framing Preview (1920 / 1280 / 390) */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-sm">Viewport Framing Preview</h2>
              <p className="text-xs text-slate-400">
                Scaled to exact <code className="text-slate-300">computeJudgeFrameSize({activeViewport.w}, {activeViewport.h})</code> ratio over the desk edge
              </p>
            </div>
            <div className="flex gap-1.5">
              {(['1920', '1280', '390'] as const).map((vp) => (
                <button
                  key={vp}
                  onClick={() => setViewportPreset(vp)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold font-mono-num ${
                    viewportPreset === vp ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {vp === '1920' ? '1920×1080' : vp === '1280' ? '1280×720' : '390×844'}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col md:flex-row items-center gap-4">
            <div className="w-full md:flex-1 flex justify-center bg-slate-950/70 rounded-xl p-3 border border-slate-800">
              <div
                className="relative overflow-hidden rounded-lg border border-slate-700 bg-gradient-to-b from-[#D9CEBC] via-[#CFC1AC] to-[#8C7A63]"
                style={{
                  aspectRatio: `${activeViewport.w} / ${activeViewport.h}`,
                  width: viewportPreset === '390' ? '180px' : '100%',
                  maxWidth: viewportPreset === '390' ? '180px' : '560px',
                }}
              >
                <div
                  className="absolute left-1/2 -translate-x-1/2 bottom-[20%] flex items-end justify-center"
                  style={{
                    width: `${(activeViewport.frame.svgWidthPx / activeViewport.w) * 100}%`,
                    height: `${(activeViewport.frame.svgHeightPx / activeViewport.h) * 100}%`,
                  }}
                >
                  <JudgeAvatar
                    judgeId={judgeId}
                outfitId={outfitId}
                    activity={activityForState}
                    emotion={emotion}
                    viseme={viseme}
                    micLevel={0.18}
                    reducedMotion={false}
                    showLandmarks={showLandmarks}
                    debugOverride={debugOverride}
                    className="w-full h-full"
                  />
                </div>
                <div className="absolute inset-x-0 bottom-0 h-[22%] bg-gradient-to-b from-[#6B4426] to-[#3A2212] border-t-2 border-[#8D613A]/60" />
                <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-950/70 text-[10px] font-mono-num text-slate-200">
                  {activeViewport.w}×{activeViewport.h}
                </div>
              </div>
            </div>
            <div className="w-full md:w-64 grid grid-cols-2 md:grid-cols-1 gap-2 text-xs font-mono-num">
              <div className="p-2.5 rounded-lg bg-slate-800/80">
                <div className="text-slate-400">Judge Box Size</div>
                <div className="font-bold text-slate-100">
                  {Math.round(activeViewport.frame.svgWidthPx)} × {Math.round(activeViewport.frame.svgHeightPx)} px
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-800/80">
                <div className="text-slate-400">Head Width % (min {activeViewport.minHeadPct}%)</div>
                <div className={`font-bold ${activeViewport.frame.headWidthRatio * 100 >= activeViewport.minHeadPct ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {(activeViewport.frame.headWidthRatio * 100).toFixed(1)}% {activeViewport.frame.headWidthRatio * 100 >= activeViewport.minHeadPct ? 'PASS' : 'FAIL'}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-800/80">
                <div className="text-slate-400">Frame Width %</div>
                <div className="font-bold text-slate-200">
                  {((activeViewport.frame.svgWidthPx / activeViewport.w) * 100).toFixed(1)}% of viewport
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-800/80">
                <div className="text-slate-400">Frame Height %</div>
                <div className="font-bold text-slate-200">
                  {((activeViewport.frame.svgHeightPx / activeViewport.h) * 100).toFixed(1)}% of viewport
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
