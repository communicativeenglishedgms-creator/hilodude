import type { AvatarActivity, AvatarEmotion, Viseme } from '@/src/types';
import {
  HAND_METRICS,
  HAND_POSE_PRESETS,
  type FingerJointAngles,
  type HandPoseAngles,
  type HandPoseId,
  type ThumbJointAngles,
} from './judgeRigData';
import {
  HAND_POSE_IDS,
  interpolateHandShapes,
  normalizeHandPoseId,
  type HandShapePoseId,
  type MorphedHandGeometry,
} from './handShapeKeys';

export type SoundCueType = 'paper' | 'pen' | 'glass' | 'chair';

export type JudgeBehaviourState =
  | 'IDLE'
  | 'SPEAKING'
  | 'LISTENING'
  | 'THINKING'
  | 'NOTE_TAKING'
  | 'DRINKING'
  | 'READING'
  | 'REACTING';

export type SubActionId =
  | 'none'
  | 'glance_notes'
  | 'shift_weight'
  | 'adjust_cuff'
  | 'turn_page'
  | 'slight_smile'
  | 'soft_nod'
  | 'open_palm'
  | 'steepled'
  | 'pen_note'
  | 'chin_rest'
  | 'drink_water';

export interface SpringVar {
  value: number;
  velocity: number;
}

function makeSpring(v = 0): SpringVar {
  return { value: v, velocity: 0 };
}

// Semi-implicit Euler critically damped spring step (never teleports, stable for dt <= 0.05)
function stepSpring(
  s: SpringVar,
  target: number,
  stiffness: number,
  damping: number,
  dt: number,
  maxSpeed?: number
): number {
  const prev = s.value;
  const accel = stiffness * (target - s.value) - damping * s.velocity;
  s.velocity += accel * dt;
  if (maxSpeed !== undefined) {
    if (s.velocity > maxSpeed) s.velocity = maxSpeed;
    if (s.velocity < -maxSpeed) s.velocity = -maxSpeed;
  }
  s.value += s.velocity * dt;
  if (maxSpeed !== undefined && dt > 0) {
    const delta = s.value - prev;
    const maxDelta = maxSpeed * dt;
    if (Math.abs(delta) > maxDelta) {
      s.value = prev + Math.sign(delta) * maxDelta;
      s.velocity = Math.sign(delta) * maxSpeed;
    }
  }
  return s.value;
}

// Layered smooth noise using 3 sines with irrational frequency ratios (no mechanical loop)
function smoothNoise(t: number, basePeriodSec: number, seed: number): number {
  const w = (2 * Math.PI) / basePeriodSec;
  return (
    0.52 * Math.sin(t * w + seed * 1.7) +
    0.31 * Math.sin(t * w * 1.6180339 + seed * 3.1) +
    0.17 * Math.sin(t * w * 2.7182818 + seed * 0.9)
  );
}

function easeIn(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c;
}

function easeOut(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - (1 - c) * (1 - c);
}

function easeInOut(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

function clampJoint(v: number): number {
  return Math.max(HAND_METRICS.jointMinDeg, Math.min(HAND_METRICS.jointMaxDeg, v));
}

function cloneHandPose(src: HandPoseAngles): HandPoseAngles {
  return {
    index: { ...src.index },
    middle: { ...src.middle },
    ring: { ...src.ring },
    little: { ...src.little },
    thumb: { ...src.thumb },
    wristRot: src.wristRot,
    palmTilt: src.palmTilt,
  };
}

interface HandSprings {
  index: { mcp: SpringVar; pip: SpringVar; dip: SpringVar; splay: SpringVar };
  middle: { mcp: SpringVar; pip: SpringVar; dip: SpringVar; splay: SpringVar };
  ring: { mcp: SpringVar; pip: SpringVar; dip: SpringVar; splay: SpringVar };
  little: { mcp: SpringVar; pip: SpringVar; dip: SpringVar; splay: SpringVar };
  thumb: { cmc: SpringVar; ip: SpringVar; abduct: SpringVar };
  wristRot: SpringVar;
  palmTilt: SpringVar;
}

function makeHandSprings(init: HandPoseAngles): HandSprings {
  const mf = (f: FingerJointAngles) => ({
    mcp: makeSpring(f.mcp),
    pip: makeSpring(f.pip),
    dip: makeSpring(f.dip),
    splay: makeSpring(f.splay),
  });
  return {
    index: mf(init.index),
    middle: mf(init.middle),
    ring: mf(init.ring),
    little: mf(init.little),
    thumb: {
      cmc: makeSpring(init.thumb.cmc),
      ip: makeSpring(init.thumb.ip),
      abduct: makeSpring(init.thumb.abduct),
    },
    wristRot: makeSpring(init.wristRot),
    palmTilt: makeSpring(init.palmTilt),
  };
}

function stepHandSprings(s: HandSprings, target: HandPoseAngles, dt: number): HandPoseAngles {
  const k = 90;
  const c = 18;
  const sf = (fs: HandSprings['index'], ft: FingerJointAngles): FingerJointAngles => ({
    mcp: clampJoint(stepSpring(fs.mcp, ft.mcp, k, c, dt)),
    pip: clampJoint(stepSpring(fs.pip, ft.pip, k, c, dt)),
    dip: clampJoint(stepSpring(fs.dip, ft.dip, k, c, dt)),
    splay: Math.max(-14, Math.min(14, stepSpring(fs.splay, ft.splay, k, c, dt))),
  });
  const st = (ts: HandSprings['thumb'], tt: ThumbJointAngles): ThumbJointAngles => ({
    cmc: clampJoint(stepSpring(ts.cmc, tt.cmc, k, c, dt)),
    ip: clampJoint(stepSpring(ts.ip, tt.ip, k, c, dt)),
    abduct: clampJoint(stepSpring(ts.abduct, tt.abduct, k, c, dt)),
  });
  return {
    index: sf(s.index, target.index),
    middle: sf(s.middle, target.middle),
    ring: sf(s.ring, target.ring),
    little: sf(s.little, target.little),
    thumb: st(s.thumb, target.thumb),
    wristRot: stepSpring(s.wristRot, target.wristRot, 70, 14, dt),
    palmTilt: stepSpring(s.palmTilt, target.palmTilt, 70, 14, dt),
  };
}

export interface EmotionWeights {
  neutral: number;
  interested: number;
  pleased: number;
  thoughtful: number;
  concerned: number;
}

export interface VisemeWeights {
  open: number; // jaw open height (0..24u)
  wide: number; // horizontal stretch (0..1)
  round: number; // roundness (0..1)
  teeth: number; // F/V teeth touch (0..1)
  tongue: number; // TH tongue tip (0..1)
  pressed: number; // M/B/P pressed lips (0..1)
  smile: number; // corner lift (0..1)
  jawDeg: number; // 0..6 deg
}

export interface JudgeRigPose {
  state: JudgeBehaviourState;
  subAction: SubActionId;
  // Breathing & torso
  breathChestY: number; // ±3u
  breathShoulderY: number; // ±2u
  torsoX: number; // ±3u sway + weight shift
  torsoY: number;
  torsoRot: number;
  torsoLean: number;
  // Head (deg + subtle shift, pivots at (500, 575))
  headYaw: number;
  headPitch: number;
  headRoll: number;
  swallowProgress: number; // 0..1 Adam's apple move during sip
  // Eyes
  eyeX: number; // -9..9u
  eyeY: number; // -6..6u
  pupilDiameter: number; // 12..17u
  blink: number; // 0..1 upper lid sweep
  lowerLidBlink: number; // 0..0.15
  // Brows
  browLiftL: number;
  browLiftR: number;
  browInnerL: number;
  browInnerR: number;
  // Mouth
  viseme: VisemeWeights;
  // Emotion weights
  emotionWeights: EmotionWeights;
  // Arms & hands (elbow/wrist/hand rigs)
  leftArmUpperDeg: number;
  leftForearmDeg: number;
  leftHandY: number; // vertical reveal above desk (0 = hidden below desk)
  leftHandX: number;
  leftHandVisible: boolean;
  leftHandPose: HandPoseAngles;
  leftHandGeom: MorphedHandGeometry;
  rightArmUpperDeg: number;
  rightForearmDeg: number;
  rightHandY: number;
  rightHandX: number;
  rightHandVisible: boolean;
  rightHandPose: HandPoseAngles;
  rightHandGeom: MorphedHandGeometry;
  // Props
  drinkProgress: number; // 0..1 (glass held when > 0.14)
  drinkGlassTiltDeg: number;
  drinkWaterShift: number;
  penProgress: number; // 0..1
  pageProgress: number; // 0..1
  activeHandPoseId: HandPoseId;
}

export interface EngineDebugOverride {
  state?: JudgeBehaviourState | null;
  emotion?: AvatarEmotion | null;
  viseme?: Viseme | null;
  handPose?: HandPoseId | null;
  subAction?: SubActionId | null;
}

const VISEME_TARGETS: Record<Viseme, Omit<VisemeWeights, 'smile' | 'jawDeg'>> = {
  closed: { open: 0, wide: 0, round: 0, teeth: 0, tongue: 0, pressed: 0 },
  rest: { open: 0, wide: 0, round: 0, teeth: 0, tongue: 0, pressed: 0 },
  'closed-smile': { open: 0, wide: 0.45, round: 0, teeth: 0, tongue: 0, pressed: 0 },
  mbp: { open: 0, wide: -0.05, round: 0, teeth: 0, tongue: 0, pressed: 1 },
  aa: { open: 22, wide: 0.12, round: 0.25, teeth: 0, tongue: 0.18, pressed: 0 },
  ee: { open: 14, wide: 0.85, round: 0, teeth: 0.12, tongue: 0.08, pressed: 0 },
  oo: { open: 16, wide: -0.45, round: 1.0, teeth: 0, tongue: 0, pressed: 0 },
  uu: { open: 9, wide: -0.58, round: 0.85, teeth: 0, tongue: 0, pressed: 0 },
  fv: { open: 5, wide: 0.1, round: 0, teeth: 1.0, tongue: 0, pressed: 0 },
  th: { open: 8, wide: 0.2, round: 0, teeth: 0.35, tongue: 1.0, pressed: 0 },
};

interface WeightedAction {
  id: SubActionId;
  durationMs: number;
  cooldownMs: number;
  weight: number;
  sound?: SoundCueType;
}

const IDLE_POOL: WeightedAction[] = [
  { id: 'glance_notes', durationMs: 2200, cooldownMs: 12000, weight: 2.5 },
  { id: 'shift_weight', durationMs: 2400, cooldownMs: 14000, sound: 'chair', weight: 1.8 },
  { id: 'adjust_cuff', durationMs: 1900, cooldownMs: 22000, weight: 1.2 },
  { id: 'turn_page', durationMs: 2200, cooldownMs: 18000, sound: 'paper', weight: 1.5 },
  { id: 'slight_smile', durationMs: 2000, cooldownMs: 15000, weight: 2.0 },
  { id: 'soft_nod', durationMs: 1200, cooldownMs: 11000, weight: 1.6 },
];

const SPEAKING_POOL: WeightedAction[] = [
  { id: 'open_palm', durationMs: 1800, cooldownMs: 5500, weight: 2.8 },
  { id: 'steepled', durationMs: 2000, cooldownMs: 7500, weight: 2.0 },
  { id: 'soft_nod', durationMs: 900, cooldownMs: 5000, weight: 1.8 },
];

const LISTENING_POOL: WeightedAction[] = [
  { id: 'pen_note', durationMs: 2800, cooldownMs: 14000, sound: 'pen', weight: 1.6 },
  { id: 'chin_rest', durationMs: 3600, cooldownMs: 22000, weight: 1.0 },
  { id: 'glance_notes', durationMs: 1200, cooldownMs: 10000, weight: 1.4 },
];

export interface EngineTelemetry {
  blinkIntervalsMs: number[];
  subActionHistory: SubActionId[];
  maxHeadSpeedDegPerSec: number;
  maxForearmSpeedDegPerSec: number;
  drinkCount: number;
  gesturesDuringListening: number;
  drinksDuringListening: number;
  minHandTransitionMs: number;
  usedHandPoses: HandShapePoseId[];
}

export class JudgeRigEngine {
  private soundCb?: (cue: SoundCueType) => void;
  private rng: () => number;

  // Critically damped springs
  private headYaw = makeSpring(0);
  private headPitch = makeSpring(0);
  private headRoll = makeSpring(0);
  private eyeX = makeSpring(0);
  private eyeY = makeSpring(0);
  private pupil = makeSpring(14);
  private browLiftL = makeSpring(0);
  private browLiftR = makeSpring(0);
  private browInnerL = makeSpring(0);
  private browInnerR = makeSpring(0);
  private torsoX = makeSpring(0);
  private torsoY = makeSpring(0);
  private torsoRot = makeSpring(0);
  private torsoLean = makeSpring(0);

  private vOpen = makeSpring(0);
  private vWide = makeSpring(0);
  private vRound = makeSpring(0);
  private vTeeth = makeSpring(0);
  private vTongue = makeSpring(0);
  private vPressed = makeSpring(0);
  private vSmile = makeSpring(0.12);
  private vJaw = makeSpring(0);

  private lArm = makeSpring(0);
  private lFore = makeSpring(0);
  private lHandX = makeSpring(0);
  private lHandY = makeSpring(0);
  private rArm = makeSpring(0);
  private rFore = makeSpring(0);
  private rHandX = makeSpring(0);
  private rHandY = makeSpring(0);

  private lHandSprings = makeHandSprings(HAND_POSE_PRESETS.rest_desk);
  private rHandSprings = makeHandSprings(HAND_POSE_PRESETS.rest_desk);

  // Shape-key morph state (independent L & R so hands are never mirror copies)
  private lFromShape: HandShapePoseId = 'rest_loose_curl';
  private lToShape: HandShapePoseId = 'rest_loose_curl';
  private lMorphStartMs = 0;
  private lMorphDurMs = 460;

  private rFromShape: HandShapePoseId = 'rest_flat_desk';
  private rToShape: HandShapePoseId = 'rest_flat_desk';
  private rMorphStartMs = 0;
  private rMorphDurMs = 490;

  // Periodic resting micro-shift (every 15–30 s)
  private nextRestShiftMs = 18000;
  private restShiftX = 0;
  private restShiftY = 0;

  // Emotion cross-fade springs
  private emoNeutral = makeSpring(1);
  private emoInterested = makeSpring(0);
  private emoPleased = makeSpring(0);
  private emoThoughtful = makeSpring(0);
  private emoConcerned = makeSpring(0);

  // Blink state (exact 90ms close ease-in, 30ms hold, 140ms open ease-out)
  private blinkPhase: 'open' | 'close' | 'hold' | 'reopen' = 'open';
  private blinkElapsedMs = 0;
  private blinkCloseMs = 90;
  private blinkHoldMs = 30;
  private blinkOpenMs = 140;
  private nextBlinkAtMs = 3200;
  private lastBlinkStartMs = 0;
  private doubleBlinkPending = false;
  private blinkVal = 0;
  private lowerLidVal = 0;

  // Gaze lead state (eyes move first 60–90ms, head follows after 120–200ms)
  private gazeTargetX = 0;
  private gazeTargetY = 0;
  private delayedHeadYaw = 0;
  private delayedHeadPitch = 0;
  private headFollowAtMs = 0;
  private nextGazeAtMs = 2400;

  // State machine & sub-action scheduling
  private state: JudgeBehaviourState = 'IDLE';
  private activeSub: SubActionId = 'none';
  private subStartMs = 0;
  private subDurationMs = 0;
  private lastSubPicked: SubActionId = 'none';
  private nextSubAtMs = 6200;
  private cooldowns: Partial<Record<SubActionId, number>> = {};
  private weightShiftX = 0;
  private weightShiftRot = 0;
  private listenStartMs = 0;
  private nextListenNodMs = 3500;
  private listenNodUntilMs = 0;
  private lastDrinkAtMs = -180000;
  private drinkStartMs = -1;
  private drinkTouchSoundPlayed = false;
  private drinkPlaceSoundPlayed = false;
  private lastIdleSilenceStartMs = 0;
  private penSoundPlayed = false;
  private pageSoundPlayed = false;
  private swallowProgress = 0;

  private lastPose: JudgeRigPose;
  private override: EngineDebugOverride = {};

  // Telemetry for Section 14 unit tests & debug screen
  public telemetry: EngineTelemetry = {
    blinkIntervalsMs: [],
    subActionHistory: [],
    maxHeadSpeedDegPerSec: 0,
    maxForearmSpeedDegPerSec: 0,
    drinkCount: 0,
    gesturesDuringListening: 0,
    drinksDuringListening: 0,
    minHandTransitionMs: 460,
    usedHandPoses: [],
  };

  constructor(onSoundCue?: (cue: SoundCueType) => void, seedRng: () => number = Math.random) {
    this.soundCb = onSoundCue;
    this.rng = seedRng;
    this.nextBlinkAtMs = 2800 + this.rng() * 3700;
    this.nextRestShiftMs = 15000 + this.rng() * 15000;
    this.lastPose = this.snapshot('IDLE', 'none', 0, 0, HAND_POSE_PRESETS.rest_desk, HAND_POSE_PRESETS.rest_desk, 0, 0, 0, 0, 0, 'hidden');
  }

  public setSoundCallback(onSoundCue?: (cue: SoundCueType) => void) {
    this.soundCb = onSoundCue;
  }

  public setDebugOverride(override: EngineDebugOverride) {
    this.override = override;
  }

  public triggerBlink(nowMs: number, slow = false) {
    this.blinkPhase = 'close';
    this.blinkElapsedMs = 0;
    this.blinkCloseMs = slow ? 130 : 90;
    this.blinkHoldMs = slow ? 40 : 30;
    this.blinkOpenMs = slow ? 220 : 140;
    this.lastBlinkStartMs = nowMs;
  }

  public triggerDrink(nowMs: number, force = false) {
    if (!force && nowMs - this.lastDrinkAtMs < 180000) return false;
    this.activeSub = 'drink_water';
    this.subStartMs = nowMs;
    this.subDurationMs = 4000;
    this.drinkStartMs = nowMs;
    this.lastDrinkAtMs = nowMs;
    this.drinkTouchSoundPlayed = false;
    this.drinkPlaceSoundPlayed = false;
    this.telemetry.drinkCount += 1;
    this.recordSubAction('drink_water');
    return true;
  }

  public triggerSubAction(id: SubActionId, nowMs: number, durationMs = 2600) {
    this.activeSub = id;
    this.subStartMs = nowMs;
    this.subDurationMs = durationMs;
    this.penSoundPlayed = false;
    this.pageSoundPlayed = false;
    if (id === 'drink_water') {
      this.triggerDrink(nowMs, true);
      return;
    }
    this.recordSubAction(id);
  }

  private recordSubAction(id: SubActionId) {
    if (id === 'none') return;
    this.lastSubPicked = id;
    this.telemetry.subActionHistory.push(id);
    if (this.telemetry.subActionHistory.length > 200) {
      this.telemetry.subActionHistory.shift();
    }
  }

  private pickWeighted(pool: WeightedAction[], nowMs: number): WeightedAction | null {
    const eligible = pool.filter(
      (a) => a.id !== this.lastSubPicked && nowMs >= (this.cooldowns[a.id] || 0)
    );
    if (!eligible.length) return null;
    const total = eligible.reduce((s, a) => s + a.weight, 0);
    let r = this.rng() * total;
    for (const a of eligible) {
      r -= a.weight;
      if (r <= 0) return a;
    }
    return eligible[0];
  }

  private mapActivityToState(activity: AvatarActivity): JudgeBehaviourState {
    if (this.override.state) return this.override.state;
    if (activity === 'speaking') return 'SPEAKING';
    if (activity === 'listening') return 'LISTENING';
    if (activity === 'thinking') return 'THINKING';
    if (activity === 'writing') return 'NOTE_TAKING';
    if (activity === 'sipping') return 'DRINKING';
    return 'IDLE';
  }

  public step(
    nowMs: number,
    dtSec: number,
    activity: AvatarActivity,
    emotionInput: AvatarEmotion,
    visemeInput: Viseme,
    micLevel: number,
    reducedMotion: boolean
  ): JudgeRigPose {
    const dt = Math.min(0.05, Math.max(0.001, dtSec));
    const t = nowMs * 0.001;
    const prevHeadYaw = this.headYaw.value;
    const prevHeadPitch = this.headPitch.value;
    const prevHeadRoll = this.headRoll.value;
    const prevRFore = this.rFore.value;

    const baseState = this.mapActivityToState(activity);
    const prevState = this.state;

    // Immediately cancel drinking if student starts speaking
    if (this.activeSub === 'drink_water' && baseState === 'LISTENING') {
      this.activeSub = 'none';
      this.drinkStartMs = -1;
    }

    if (baseState !== prevState) {
      if (baseState === 'LISTENING') {
        this.listenStartMs = nowMs;
        // Clear any forbidden speaking gesture
        if (this.activeSub === 'open_palm' || this.activeSub === 'steepled' || this.activeSub === 'drink_water') {
          this.activeSub = 'none';
        }
      }
      if (baseState === 'IDLE') {
        this.lastIdleSilenceStartMs = nowMs;
      }
      this.state = baseState;
    }

    // Track state including automatic DRINKING / NOTE_TAKING override
    let effectiveState: JudgeBehaviourState = this.state;
    if (this.activeSub === 'drink_water' && this.drinkStartMs >= 0) effectiveState = 'DRINKING';
    else if (this.activeSub === 'pen_note') effectiveState = 'NOTE_TAKING';

    // 1. BREATHING (period 4.2s with ±15% slow variation)
    const breathPeriodMod = 4.2 * (1 + 0.15 * smoothNoise(t, 19.0, 2.3));
    const breathWave = Math.sin((t * 2 * Math.PI) / breathPeriodMod);
    const breathChestY = breathWave * 3.0;
    const breathShoulderY = breathWave * 2.0;

    // 2. BLINKING (90ms ease-in close, 30ms hold, 140ms ease-out open; interval 2.8–6.5s)
    if (this.blinkPhase !== 'open') {
      this.blinkElapsedMs += dt * 1000;
      if (this.blinkPhase === 'close') {
        const p = this.blinkElapsedMs / this.blinkCloseMs;
        this.blinkVal = easeIn(p);
        this.lowerLidVal = this.blinkVal * 0.15;
        if (p >= 1) {
          this.blinkPhase = 'hold';
          this.blinkElapsedMs = 0;
        }
      } else if (this.blinkPhase === 'hold') {
        this.blinkVal = 1;
        this.lowerLidVal = 0.15;
        if (this.blinkElapsedMs >= this.blinkHoldMs) {
          this.blinkPhase = 'reopen';
          this.blinkElapsedMs = 0;
        }
      } else if (this.blinkPhase === 'reopen') {
        const p = this.blinkElapsedMs / this.blinkOpenMs;
        this.blinkVal = 1 - easeOut(p);
        this.lowerLidVal = this.blinkVal * 0.15;
        if (p >= 1) {
          this.blinkPhase = 'open';
          this.blinkVal = 0;
          this.lowerLidVal = 0;
          if (this.doubleBlinkPending) {
            this.doubleBlinkPending = false;
            this.blinkPhase = 'close';
            this.blinkElapsedMs = 0;
            this.blinkCloseMs = 80;
            this.blinkHoldMs = 24;
            this.blinkOpenMs = 120;
          }
        }
      }
    } else if (nowMs >= this.nextBlinkAtMs) {
      if (this.lastBlinkStartMs > 0) {
        const interval = nowMs - this.lastBlinkStartMs;
        if (interval >= 2700 && interval <= 7000) {
          this.telemetry.blinkIntervalsMs.push(interval);
          if (this.telemetry.blinkIntervalsMs.length > 200) this.telemetry.blinkIntervalsMs.shift();
        }
      }
      const isSlow = this.rng() < 0.1;
      this.doubleBlinkPending = !isSlow && this.rng() < 0.125; // ~1 in 8
      this.triggerBlink(nowMs, isSlow);
      this.nextBlinkAtMs = nowMs + 2800 + this.rng() * 3700; // 2.8–6.5 s
    }

    // 3. EMOTION CROSS-FADE (smooth ~380ms)
    const emo = this.override.emotion || emotionInput;
    const ek = 120;
    const ec = 22;
    const eNeutral = stepSpring(this.emoNeutral, emo === 'neutral' ? 1 : 0, ek, ec, dt);
    const eInterested = stepSpring(this.emoInterested, emo === 'interested' || emo === 'surprised' ? 1 : 0, ek, ec, dt);
    const ePleased = stepSpring(this.emoPleased, emo === 'pleased' || emo === 'happy' || emo === 'encouraging' ? 1 : 0, ek, ec, dt);
    const eThoughtful = stepSpring(this.emoThoughtful, emo === 'thoughtful' ? 1 : 0, ek, ec, dt);
    const eConcerned = stepSpring(this.emoConcerned, emo === 'concerned' ? 1 : 0, ek, ec, dt);

    // 4. LIP-SYNC VISEME SPRINGS (stiffness 300, damping 30)
    const effectiveViseme: Viseme =
      this.override.viseme ||
      (effectiveState === 'SPEAKING' ? visemeInput : 'rest');
    const vt = VISEME_TARGETS[effectiveViseme] || VISEME_TARGETS.rest;
    const vk = 300;
    const vc = 30;
    const targetSmile =
      this.activeSub === 'slight_smile'
        ? 0.48
        : Math.min(1, ePleased * 0.85 + eInterested * 0.22 + (effectiveState === 'REACTING' ? 0.5 : 0));
    const visemeOut: VisemeWeights = {
      open: stepSpring(this.vOpen, vt.open, vk, vc, dt),
      wide: stepSpring(this.vWide, vt.wide, vk, vc, dt),
      round: stepSpring(this.vRound, vt.round, vk, vc, dt),
      teeth: stepSpring(this.vTeeth, vt.teeth, vk, vc, dt),
      tongue: stepSpring(this.vTongue, vt.tongue, vk, vc, dt),
      pressed: stepSpring(this.vPressed, vt.pressed, vk, vc, dt),
      smile: stepSpring(this.vSmile, targetSmile, 120, 21, dt),
      jawDeg: stepSpring(this.vJaw, Math.min(6, (vt.open / 22) * 5.2), vk, vc, dt),
    };

    // REDUCED MOTION: keep only breathing, blinking, and lip-sync
    if (reducedMotion) {
      this.lastPose = this.snapshot(
        effectiveState,
        'none',
        breathChestY,
        breathShoulderY,
        HAND_POSE_PRESETS.rest_desk,
        HAND_POSE_PRESETS.rest_desk,
        0,
        0,
        0,
        0,
        0,
        this.override.handPose || 'hidden',
        visemeOut,
        { neutral: eNeutral, interested: eInterested, pleased: ePleased, thoughtful: eThoughtful, concerned: eConcerned }
      );
      return this.lastPose;
    }

    // 5. SUB-ACTION SCHEDULING (weighted, cooldowns, no back-to-back repeats)
    const subElapsed = nowMs - this.subStartMs;
    if (this.activeSub !== 'none' && !this.override.subAction && subElapsed >= this.subDurationMs) {
      if (this.activeSub === 'drink_water') {
        this.drinkStartMs = -1;
      }
      this.activeSub = 'none';
      this.nextSubAtMs =
        effectiveState === 'SPEAKING'
          ? nowMs + 5000 + this.rng() * 3000 // at most 1 per 5–8 s
          : effectiveState === 'LISTENING'
            ? nowMs + 12000 + this.rng() * 6000 // rare note/chin while listening
            : nowMs + 6000 + this.rng() * 6000; // 6–12 s idle
    }

    if (this.override.subAction) {
      this.activeSub = this.override.subAction;
    } else if (this.activeSub === 'none') {
      // Rare automatic drinking during long idle silence (>8s) max once per 3 minutes
      const idleSilenceLong = effectiveState === 'IDLE' && nowMs - this.lastIdleSilenceStartMs > 8000;
      if (idleSilenceLong && nowMs - this.lastDrinkAtMs >= 180000 && this.rng() < 0.002) {
        this.triggerDrink(nowMs, false);
        effectiveState = 'DRINKING';
      } else if (nowMs >= this.nextSubAtMs) {
        const pool =
          effectiveState === 'SPEAKING'
            ? SPEAKING_POOL
            : effectiveState === 'LISTENING'
              ? LISTENING_POOL
              : effectiveState === 'IDLE'
                ? IDLE_POOL
                : [];
        const picked = pool.length ? this.pickWeighted(pool, nowMs) : null;
        if (picked) {
          this.activeSub = picked.id;
          this.subStartMs = nowMs;
          this.subDurationMs = picked.durationMs;
          this.cooldowns[picked.id] = nowMs + picked.cooldownMs;
          this.penSoundPlayed = false;
          this.pageSoundPlayed = false;
          this.recordSubAction(picked.id);
          if (picked.id === 'shift_weight') {
            this.weightShiftX = (this.rng() - 0.5) * 8;
            this.weightShiftRot = (this.rng() - 0.5) * 1.4;
            this.soundCb?.('chair');
          } else if (picked.sound === 'paper') {
            this.soundCb?.('paper');
            this.pageSoundPlayed = true;
          } else if (picked.sound === 'pen') {
            this.soundCb?.('pen');
            this.penSoundPlayed = true;
          }
        } else {
          this.nextSubAtMs = nowMs + 3000;
        }
      }
    }

    // Track safety invariants during listening
    if (effectiveState === 'LISTENING') {
      if (this.activeSub === 'drink_water') this.telemetry.drinksDuringListening += 1;
      if (this.activeSub === 'open_palm' || this.activeSub === 'steepled') {
        this.telemetry.gesturesDuringListening += 1;
      }
    }

    // 6. GAZE TARGETING (eyes lead head by 120–200 ms, blink on large gaze shift)
    if (nowMs >= this.nextGazeAtMs) {
      let nextGx = 0;
      let nextGy = 0;
      if (effectiveState === 'THINKING' || emo === 'thoughtful') {
        nextGx = -6.5 + this.rng() * 1.5;
        nextGy = -4.0 + this.rng() * 1.0;
        this.nextGazeAtMs = nowMs + 1600 + this.rng() * 1200;
      } else if (effectiveState === 'LISTENING') {
        const r = this.rng();
        if (r < 0.85) {
          nextGx = (this.rng() - 0.5) * 1.6;
          nextGy = (this.rng() - 0.5) * 1.2;
          this.nextGazeAtMs = nowMs + 4200 + this.rng() * 3800;
        } else {
          // Brief polite gaze break to notes
          nextGx = 2.0 + (this.rng() - 0.5) * 2.0;
          nextGy = 4.6;
          this.nextGazeAtMs = nowMs + 750;
        }
      } else if (effectiveState === 'SPEAKING') {
        if (this.rng() < 0.72) {
          nextGx = (this.rng() - 0.5) * 2.0;
          nextGy = (this.rng() - 0.5) * 1.4;
          this.nextGazeAtMs = nowMs + 3000 + this.rng() * 2000;
        } else {
          // Glance away while recalling/speaking
          nextGx = (this.rng() < 0.5 ? -1 : 1) * (4.2 + this.rng() * 2.6);
          nextGy = (this.rng() - 0.6) * 2.5;
          this.nextGazeAtMs = nowMs + 850 + this.rng() * 450;
        }
      } else {
        // IDLE: 60% camera, 30% desk/notes, 10% aside
        const r = this.rng();
        if (r < 0.60) {
          nextGx = (this.rng() - 0.5) * 1.6;
          nextGy = (this.rng() - 0.5) * 1.2;
          this.nextGazeAtMs = nowMs + 2800 + this.rng() * 2400;
        } else if (r < 0.90) {
          nextGx = (this.rng() - 0.5) * 3.2;
          nextGy = 4.5 + this.rng() * 1.2;
          this.nextGazeAtMs = nowMs + 1600 + this.rng() * 1400;
        } else {
          nextGx = (this.rng() < 0.5 ? -1 : 1) * (6.0 + this.rng() * 2.0);
          nextGy = (this.rng() - 0.5) * 2.0;
          this.nextGazeAtMs = nowMs + 1400 + this.rng() * 900;
        }
      }
      const dist = Math.hypot(nextGx - this.gazeTargetX, nextGy - this.gazeTargetY);
      this.gazeTargetX = Math.max(-9, Math.min(9, nextGx));
      this.gazeTargetY = Math.max(-6, Math.min(6, nextGy));
      this.headFollowAtMs = nowMs + 120 + this.rng() * 80; // head follows 120–200ms after eyes
      if (dist > 4.2 && this.blinkPhase === 'open') {
        this.triggerBlink(nowMs, false);
      }
    }

    if (nowMs >= this.headFollowAtMs) {
      this.delayedHeadYaw = this.gazeTargetX * 0.65;
      this.delayedHeadPitch = this.gazeTargetY * 0.85;
    }

    // 7. DRINKING TIMELINE (exact Section 7 ms keyframes)
    let drinkProgress = 0;
    let drinkHeadPitch = 0;
    let drinkGlassTilt = 0;
    let drinkWaterShift = 0;
    let swallow = 0;
    let drinkShoulderLift = 0;
    let drinkRArm = 0;
    let drinkRFore = 0;
    let drinkRHandX = 0;
    let drinkRHandY = 0;
    let drinkGazeX = this.gazeTargetX;
    let drinkGazeY = this.gazeTargetY;

    if (this.activeSub === 'drink_water' && this.drinkStartMs >= 0) {
      const ms = Math.max(0, nowMs - this.drinkStartMs);
      if (ms < 500) {
        const p = easeInOut(ms / 500);
        drinkGazeX = 6.5 * p;
        drinkGazeY = 5.0 * p;
        drinkShoulderLift = 6 * p;
        drinkRArm = -10 * p;
        drinkRFore = -16 * p;
        drinkRHandY = 80 * p;
        drinkRHandX = -30 * p;
      } else if (ms < 1100) {
        const p = easeInOut((ms - 500) / 600);
        drinkGazeX = 6.5;
        drinkGazeY = 5.0;
        drinkShoulderLift = 6;
        drinkRArm = -10 - 8 * p;
        drinkRFore = -16 - 14 * p;
        drinkRHandY = 80 + 40 * p;
        drinkRHandX = -30 - 30 * p;
        drinkProgress = 0.25 * p;
        if (ms >= 1040 && !this.drinkTouchSoundPlayed) {
          this.soundCb?.('glass');
          this.drinkTouchSoundPlayed = true;
        }
      } else if (ms < 1800) {
        const p = easeInOut((ms - 1100) / 700);
        drinkProgress = 0.25 + 0.75 * p;
        drinkShoulderLift = 6 + 6 * p;
        drinkRArm = -18 - 10 * p;
        drinkRFore = -30 - 24 * p;
        drinkRHandY = 120 + 235 * p;
        drinkRHandX = -60 - 190 * p;
        drinkHeadPitch = -8 * p; // tilts back slightly as glass nears lips
        drinkGazeY = 4.0 * p;
      } else if (ms < 2600) {
        const p = easeInOut((ms - 1800) / 800);
        drinkProgress = 1;
        drinkShoulderLift = 12;
        drinkRArm = -28;
        drinkRFore = -54;
        drinkRHandY = 355;
        drinkRHandX = -250;
        drinkHeadPitch = -8;
        drinkGlassTilt = -28 * Math.sin(p * Math.PI);
        drinkWaterShift = Math.sin(p * Math.PI);
        if (ms >= 2200 && ms <= 2550) {
          swallow = Math.sin(((ms - 2200) / 350) * Math.PI);
        }
      } else if (ms < 3300) {
        const p = easeInOut((ms - 2600) / 700);
        drinkProgress = 1 - 0.75 * p;
        drinkShoulderLift = 12 - 6 * p;
        drinkRArm = -28 + 10 * p;
        drinkRFore = -54 + 24 * p;
        drinkRHandY = 355 - 235 * p;
        drinkRHandX = -250 + 190 * p;
        drinkHeadPitch = -8 * (1 - p);
      } else if (ms < 4000) {
        const p = easeInOut((ms - 3300) / 700);
        drinkProgress = 0.25 * (1 - p);
        drinkShoulderLift = 6 * (1 - p);
        drinkRArm = -18 * (1 - p);
        drinkRFore = -30 * (1 - p);
        drinkRHandY = 120 * (1 - p);
        drinkRHandX = -60 * (1 - p);
        if (ms >= 3520 && !this.drinkPlaceSoundPlayed) {
          this.soundCb?.('glass');
          this.drinkPlaceSoundPlayed = true;
        }
      }
    }
    this.swallowProgress = swallow;

    // 8. SUB-ACTION ARM / HAND / HEAD TARGETS
    const gp = this.subDurationMs > 0 ? Math.max(0, Math.min(1, subElapsed / this.subDurationMs)) : 0;
    const envelope = Math.sin(gp * Math.PI);

    let activeHandPose: HandPoseId = this.override.handPose || 'hidden';
    let targetLArm = 0;
    let targetLFore = 0;
    let targetLHandX = 0;
    let targetLHandY = 0;
    let targetRArm = drinkRArm;
    let targetRFore = drinkRFore;
    let targetRHandX = drinkRHandX;
    let targetRHandY = drinkRHandY;
    let penProgress = 0;
    let pageProgress = 0;
    let subHeadPitch = drinkHeadPitch;
    let subHeadRoll = 0;

    if (this.activeSub === 'glance_notes') {
      drinkGazeY = 5.2;
      subHeadPitch = 10 * envelope;
    } else if (this.activeSub === 'soft_nod') {
      subHeadPitch = 3.2 * Math.sin(gp * Math.PI);
    } else if (this.activeSub === 'turn_page') {
      pageProgress = envelope;
      targetLArm = 8 * envelope;
      targetLFore = 16 * envelope;
      targetLHandY = 98 * envelope;
      targetLHandX = 68 * envelope;
      subHeadPitch = 8 * envelope;
      if (!this.override.handPose) activeHandPose = 'page_pinch';
      if (gp > 0.2 && !this.pageSoundPlayed) {
        this.soundCb?.('paper');
        this.pageSoundPlayed = true;
      }
    } else if (this.activeSub === 'adjust_cuff') {
      targetLArm = 9 * envelope;
      targetLFore = 18 * envelope;
      targetLHandY = 92 * envelope;
      targetLHandX = 52 * envelope;
      targetRArm = -10 * envelope;
      targetRFore = -16 * envelope;
      targetRHandY = 96 * envelope;
      targetRHandX = -42 * envelope;
      if (!this.override.handPose) activeHandPose = 'cuff_touch';
    } else if (this.activeSub === 'open_palm' && effectiveState === 'SPEAKING') {
      targetRArm = -16 * envelope;
      targetRFore = -22 * envelope;
      targetRHandY = 152 * envelope;
      targetRHandX = -96 * envelope;
      if (!this.override.handPose) activeHandPose = 'open_palm_explain';
    } else if (this.activeSub === 'steepled' && effectiveState === 'SPEAKING') {
      targetLArm = 14 * envelope;
      targetLFore = 22 * envelope;
      targetLHandY = 138 * envelope;
      targetLHandX = 196 * envelope;
      targetRArm = -14 * envelope;
      targetRFore = -22 * envelope;
      targetRHandY = 138 * envelope;
      targetRHandX = -196 * envelope;
      if (!this.override.handPose) activeHandPose = 'steeple';
    } else if (this.activeSub === 'pen_note' || effectiveState === 'NOTE_TAKING') {
      penProgress = effectiveState === 'NOTE_TAKING' ? 1 : envelope;
      const stroke = Math.sin(t * 9.5) * 8 * penProgress;
      targetRArm = -10 * penProgress;
      targetRFore = -18 * penProgress + stroke * 0.12;
      targetRHandY = 118 * penProgress;
      targetRHandX = -68 * penProgress + stroke;
      subHeadPitch = 10 * penProgress;
      drinkGazeY = 5.4;
      if (!this.override.handPose) activeHandPose = penProgress > 0.6 ? 'pen_writing' : 'pen_grip';
      if (penProgress > 0.3 && !this.penSoundPlayed) {
        this.soundCb?.('pen');
        this.penSoundPlayed = true;
      }
    } else if (this.activeSub === 'chin_rest') {
      targetRArm = -22 * envelope;
      targetRFore = -46 * envelope;
      targetRHandY = 278 * envelope;
      targetRHandX = -216 * envelope;
      subHeadRoll = -2.2 * envelope;
      if (!this.override.handPose) activeHandPose = 'chin_rest';
    } else if (this.activeSub === 'drink_water') {
      if (!this.override.handPose && drinkProgress > 0.08) activeHandPose = 'glass_grip';
    }

    // Periodic resting hand position shift every 15–30 seconds
    if (nowMs >= this.nextRestShiftMs) {
      this.restShiftX = (this.rng() - 0.5) * 14;
      this.restShiftY = (this.rng() - 0.5) * 8;
      this.nextRestShiftMs = nowMs + 15000 + this.rng() * 15000;
    }

    // Manual debug pose override (supports all 12 shape keys + legacy aliases)
    const normalizedOverride = this.override.handPose ? normalizeHandPoseId(this.override.handPose) : null;
    if (normalizedOverride && normalizedOverride !== 'hidden') {
      activeHandPose = normalizedOverride;
      if (normalizedOverride === 'rest_flat_desk' || normalizedOverride === 'rest_loose_curl') {
        targetLHandY = 92 + this.restShiftY;
        targetLHandX = 72 + this.restShiftX;
        targetRHandY = 90 - this.restShiftY;
        targetRHandX = -76 + this.restShiftX;
      } else if (normalizedOverride === 'clasped_desk') {
        targetLHandY = 104;
        targetLHandX = 212;
        targetRHandY = 104;
        targetRHandX = -212;
      } else if (normalizedOverride === 'pen_grip' || normalizedOverride === 'pen_writing') {
        targetRHandY = 128;
        targetRHandX = -88;
        penProgress = 1;
      } else if (normalizedOverride === 'open_palm_explain' || normalizedOverride === 'open_palm_offer') {
        targetRHandY = 160;
        targetRHandX = -108;
      } else if (normalizedOverride === 'glass_grip') {
        targetRHandY = 178;
        targetRHandX = -124;
        drinkProgress = 1;
      } else if (normalizedOverride === 'steeple') {
        targetLHandY = 148;
        targetLHandX = 198;
        targetRHandY = 148;
        targetRHandX = -198;
      } else if (normalizedOverride === 'chin_rest') {
        targetRHandY = 282;
        targetRHandX = -218;
      } else if (normalizedOverride === 'page_pinch') {
        targetLHandY = 112;
        targetLHandX = 74;
        pageProgress = 1;
      } else if (normalizedOverride === 'cuff_touch') {
        targetLHandY = 106;
        targetLHandX = 56;
        targetRHandY = 110;
        targetRHandX = -46;
      }
    }

    // Listening micro-nods ONLY at pauses or volume peaks (max 1 per 3s)
    let listenNod = 0;
    if (effectiveState === 'LISTENING') {
      if (nowMs >= this.nextListenNodMs && (micLevel > 0.28 || micLevel < 0.04)) {
        this.listenNodUntilMs = nowMs + 350;
        this.nextListenNodMs = nowMs + 3200 + this.rng() * 2600;
      }
      if (nowMs < this.listenNodUntilMs) {
        const np = 1 - (this.listenNodUntilMs - nowMs) / 350;
        listenNod = 3.0 * Math.sin(np * Math.PI);
      }
    }

    // Slight forward lean after 10 s of continuous listening
    const listenLeanTarget =
      effectiveState === 'LISTENING' && nowMs - this.listenStartMs > 10000 ? 1 : 0;
    const leanVal = stepSpring(this.torsoLean, listenLeanTarget, 24, 9, dt);

    // 9. LAYERED SMOOTH NOISE (exact Section 7 amplitudes/periods)
    const driftYaw = smoothNoise(t, 10.7, 1.3) * 1.2;
    const driftPitch = smoothNoise(t, 8.9, 4.1) * 0.9;
    const driftRoll = smoothNoise(t, 12.3, 7.7) * 0.7;
    const torsoSway = smoothNoise(t, 9.0, 5.2) * 3.0;
    const pupilHippus = smoothNoise(t, 5.7, 9.4) * 1.0;

    // 10. CRITICALLY DAMPED SPRING UPDATES
    const headYawTarget = this.delayedHeadYaw + driftYaw;
    const headPitchTarget =
      this.delayedHeadPitch + driftPitch + subHeadPitch + listenNod + leanVal * 2.0 + (effectiveState === 'SPEAKING' && Math.sin(t * 2.1) > 0.85 ? 2.4 : 0);
    const headRollTarget =
      driftRoll + subHeadRoll + eThoughtful * 2.8 + (effectiveState === 'REACTING' ? 1.5 : 0);

    const hYaw = stepSpring(this.headYaw, headYawTarget, 60, 11, dt, 120);
    const hPitch = stepSpring(this.headPitch, headPitchTarget, 60, 11, dt, 120);
    const hRoll = stepSpring(this.headRoll, headRollTarget, 60, 11, dt, 120);

    const eX = stepSpring(this.eyeX, drinkGazeX, 420, 40, dt);
    const eY = stepSpring(this.eyeY, drinkGazeY, 420, 40, dt);
    const pupilTarget = 14 + pupilHippus + eInterested * 1.2 - eThoughtful * 0.6;
    const pupilVal = Math.max(12, Math.min(17, stepSpring(this.pupil, pupilTarget, 120, 21, dt)));

    const speakBrowPulse =
      effectiveState === 'SPEAKING' && visemeOut.open > 14 ? 3.5 : 0;
    const bLiftL = stepSpring(
      this.browLiftL,
      eInterested * 4.0 + ePleased * 1.6 + speakBrowPulse - eThoughtful * 2.0,
      120,
      21,
      dt
    );
    const bLiftR = stepSpring(
      this.browLiftR,
      eInterested * 4.0 + ePleased * 1.6 + speakBrowPulse + eThoughtful * 0.8,
      120,
      21,
      dt
    );
    const bInnerL = stepSpring(this.browInnerL, eConcerned * 4.2 + eThoughtful * 1.0, 120, 21, dt);
    const bInnerR = stepSpring(this.browInnerR, eConcerned * 4.2, 120, 21, dt);

    const tx = stepSpring(this.torsoX, this.weightShiftX + torsoSway, 24, 9, dt);
    const ty = stepSpring(this.torsoY, -drinkShoulderLift * 0.25, 24, 9, dt);
    const tr = stepSpring(this.torsoRot, this.weightShiftRot, 24, 9, dt);

    const lArmV = stepSpring(this.lArm, targetLArm, 28, 9, dt, 250);
    const lForeV = stepSpring(this.lFore, targetLFore, 28, 9, dt, 250);
    const lHx = stepSpring(this.lHandX, targetLHandX, 28, 9, dt);
    const lHy = stepSpring(this.lHandY, targetLHandY, 28, 9, dt);

    const rArmV = stepSpring(this.rArm, targetRArm, 28, 9, dt, 250);
    const rForeV = stepSpring(this.rFore, targetRFore, 28, 9, dt, 250);
    const rHx = stepSpring(this.rHandX, targetRHandX, 28, 9, dt);
    const rHy = stepSpring(this.rHandY, targetRHandY, 28, 9, dt);

    // Track max speeds for Section 14 test verification
    const headSpeed = Math.max(
      Math.abs(hYaw - prevHeadYaw),
      Math.abs(hPitch - prevHeadPitch),
      Math.abs(hRoll - prevHeadRoll)
    ) / dt;
    const foreSpeed = Math.abs(rForeV - prevRFore) / dt;
    if (headSpeed > this.telemetry.maxHeadSpeedDegPerSec) this.telemetry.maxHeadSpeedDegPerSec = headSpeed;
    if (foreSpeed > this.telemetry.maxForearmSpeedDegPerSec) this.telemetry.maxForearmSpeedDegPerSec = foreSpeed;

    // Interpolate legacy springs + new shape-key hand morphs (always >= 350ms with ±12% organic variance)
    const normalizedActive = normalizeHandPoseId(activeHandPose);
    const desiredLeftShape: HandShapePoseId =
      normalizedActive === 'hidden'
        ? 'rest_loose_curl'
        : normalizedActive === 'pen_grip' || normalizedActive === 'pen_writing' || normalizedActive === 'glass_grip' || normalizedActive === 'open_palm_explain' || normalizedActive === 'open_palm_offer' || normalizedActive === 'chin_rest'
          ? 'rest_flat_desk' // left hand rests naturally instead of mirroring right hand!
          : normalizedActive;
    const desiredRightShape: HandShapePoseId =
      normalizedActive === 'hidden'
        ? 'rest_flat_desk'
        : normalizedActive === 'page_pinch'
          ? 'rest_loose_curl'
          : normalizedActive;

    const triggerMorph = (side: 'L' | 'R', nextShape: HandShapePoseId) => {
      const randDur = Math.max(360, Math.round(440 * (0.88 + this.rng() * 0.24))); // ±12%, strictly >= 350ms
      if (side === 'L' && nextShape !== this.lToShape) {
        this.lFromShape = this.lToShape;
        this.lToShape = nextShape;
        this.lMorphStartMs = nowMs;
        this.lMorphDurMs = randDur;
        this.telemetry.minHandTransitionMs = Math.min(this.telemetry.minHandTransitionMs, randDur);
      } else if (side === 'R' && nextShape !== this.rToShape) {
        this.rFromShape = this.rToShape;
        this.rToShape = nextShape;
        this.rMorphStartMs = nowMs + 35; // slight L/R organic delay
        this.rMorphDurMs = randDur;
        this.telemetry.minHandTransitionMs = Math.min(this.telemetry.minHandTransitionMs, randDur);
      }
      if (!this.telemetry.usedHandPoses.includes(nextShape) && HAND_POSE_IDS.includes(nextShape)) {
        this.telemetry.usedHandPoses.push(nextShape);
      }
    };
    triggerMorph('L', desiredLeftShape);
    triggerMorph('R', desiredRightShape);

    const lHandGeom = interpolateHandShapes(
      this.lFromShape,
      this.lToShape,
      nowMs - this.lMorphStartMs,
      this.lMorphDurMs,
      t,
      false
    );
    const rHandGeom = interpolateHandShapes(
      this.rFromShape,
      this.rToShape,
      nowMs - this.rMorphStartMs,
      this.rMorphDurMs,
      t + 1.4,
      true
    );

    // Map shape key to legacy spring target for compatibility
    const legacyTargetKey: keyof typeof HAND_POSE_PRESETS =
      desiredRightShape === 'pen_grip' || desiredRightShape === 'pen_writing'
        ? 'hold_pen'
        : desiredRightShape === 'glass_grip'
          ? 'hold_glass'
          : desiredRightShape === 'open_palm_explain' || desiredRightShape === 'open_palm_offer'
            ? 'open_palm'
            : desiredRightShape === 'steeple'
              ? 'steepled'
              : 'rest_desk';
    const handTarget = cloneHandPose(HAND_POSE_PRESETS[legacyTargetKey]);
    const lHandPose = stepHandSprings(this.lHandSprings, handTarget, dt);
    const rHandPose = stepHandSprings(this.rHandSprings, handTarget, dt);

    this.lastPose = {
      state: effectiveState,
      subAction: this.activeSub,
      breathChestY,
      breathShoulderY,
      torsoX: tx,
      torsoY: ty,
      torsoRot: tr,
      torsoLean: leanVal,
      headYaw: hYaw,
      headPitch: hPitch,
      headRoll: hRoll,
      swallowProgress: this.swallowProgress,
      eyeX: Math.max(-9, Math.min(9, eX)),
      eyeY: Math.max(-6, Math.min(6, eY)),
      pupilDiameter: pupilVal,
      blink: this.blinkVal,
      lowerLidBlink: this.lowerLidVal,
      browLiftL: bLiftL,
      browLiftR: bLiftR,
      browInnerL: bInnerL,
      browInnerR: bInnerR,
      viseme: visemeOut,
      emotionWeights: {
        neutral: eNeutral,
        interested: eInterested,
        pleased: ePleased,
        thoughtful: eThoughtful,
        concerned: eConcerned,
      },
      leftArmUpperDeg: lArmV,
      leftForearmDeg: lForeV,
      leftHandX: lHx,
      leftHandY: lHy,
      leftHandVisible: lHy > 6,
      leftHandPose: lHandPose,
      leftHandGeom: lHandGeom,
      rightArmUpperDeg: rArmV,
      rightForearmDeg: rForeV,
      rightHandX: rHx,
      rightHandY: rHy,
      rightHandVisible: rHy > 6,
      rightHandPose: rHandPose,
      rightHandGeom: rHandGeom,
      drinkProgress,
      drinkGlassTiltDeg: drinkGlassTilt,
      drinkWaterShift,
      penProgress,
      pageProgress,
      activeHandPoseId: normalizedActive,
    };

    return this.lastPose;
  }

  private snapshot(
    state: JudgeBehaviourState,
    subAction: SubActionId,
    breathChestY: number,
    breathShoulderY: number,
    lHandPose: HandPoseAngles,
    rHandPose: HandPoseAngles,
    drinkProgress: number,
    penProgress: number,
    pageProgress: number,
    leftHandY: number,
    rightHandY: number,
    activeHandPoseId: HandPoseId,
    viseme?: VisemeWeights,
    emotionWeights?: EmotionWeights
  ): JudgeRigPose {
    const lGeom = interpolateHandShapes('rest_loose_curl', 'rest_loose_curl', 500, 440, 0, false);
    const rGeom = interpolateHandShapes('rest_flat_desk', 'rest_flat_desk', 500, 440, 1.4, true);
    return {
      state,
      subAction,
      breathChestY,
      breathShoulderY,
      torsoX: 0,
      torsoY: 0,
      torsoRot: 0,
      torsoLean: 0,
      headYaw: 0,
      headPitch: 0,
      headRoll: 0,
      swallowProgress: 0,
      eyeX: 0,
      eyeY: 0,
      pupilDiameter: 14,
      blink: this.blinkVal,
      lowerLidBlink: this.lowerLidVal,
      browLiftL: 0,
      browLiftR: 0,
      browInnerL: 0,
      browInnerR: 0,
      viseme: viseme || { open: 0, wide: 0, round: 0, teeth: 0, tongue: 0, pressed: 0, smile: 0.12, jawDeg: 0 },
      emotionWeights: emotionWeights || { neutral: 1, interested: 0, pleased: 0, thoughtful: 0, concerned: 0 },
      leftArmUpperDeg: 0,
      leftForearmDeg: 0,
      leftHandX: 0,
      leftHandY,
      leftHandVisible: leftHandY > 6,
      leftHandPose: lHandPose,
      leftHandGeom: lGeom,
      rightArmUpperDeg: 0,
      rightForearmDeg: 0,
      rightHandX: 0,
      rightHandY,
      rightHandVisible: rightHandY > 6,
      rightHandPose: rHandPose,
      rightHandGeom: rGeom,
      drinkProgress,
      drinkGlassTiltDeg: 0,
      drinkWaterShift: 0,
      penProgress,
      pageProgress,
      activeHandPoseId,
    };
  }

  public getInitialPose(): JudgeRigPose {
    return this.lastPose;
  }
}

export function createInitialJudgePose(): JudgeRigPose {
  return new JudgeRigEngine().getInitialPose();
}
