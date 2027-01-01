import type { IdleHabit, InterviewState, MouthBeakShape } from '@/src/constants/animalCast';

export interface SpringChannel {
  value: number;
  velocity: number;
}

export interface SpringPose {
  breathY: SpringChannel;
  bodyScaleY: SpringChannel;
  bodyLean: SpringChannel;
  headX: SpringChannel;
  headY: SpringChannel;
  headRot: SpringChannel;
  earL: SpringChannel;
  earR: SpringChannel;
  browL: SpringChannel;
  browR: SpringChannel;
  browTiltL: SpringChannel;
  browTiltR: SpringChannel;
  eyeX: SpringChannel;
  eyeY: SpringChannel;
  blink: SpringChannel;
  happySquint: SpringChannel;
  armLRot: SpringChannel;
  armLY: SpringChannel;
  armRRot: SpringChannel;
  armRY: SpringChannel;
  glassesY: SpringChannel;
  cupLift: SpringChannel;
  ruffle: SpringChannel;
  mouthOpen: SpringChannel;
  mouthSpread: SpringChannel;
  mouthRound: SpringChannel;
  upperLift: SpringChannel;
  tailWag: SpringChannel;
  trunkRot: SpringChannel;
}

export interface MouthTarget {
  open: number;
  spread: number;
  round: number;
  upperLift: number;
}

export const SIX_MOUTH_TARGETS: Record<MouthBeakShape, MouthTarget> = {
  closed: { open: 0, spread: 0, round: 0, upperLift: 0 },
  slight: { open: 0.22, spread: 0.14, round: 0.05, upperLift: 0.07 },
  mid: { open: 0.48, spread: 0.34, round: 0.12, upperLift: 0.14 },
  open: { open: 0.78, spread: 0.56, round: 0.16, upperLift: 0.24 },
  round: { open: 0.62, spread: -0.22, round: 1.0, upperLift: 0.15 },
  wide: { open: 1.0, spread: 0.92, round: 0.08, upperLift: 0.34 },
};

/** Strict joint limits so limbs never cross the chest or face and never dislocate. */
export const JOINT_LIMITS = {
  headX: [-8, 8] as const,
  headY: [-8, 9] as const,
  headRot: [-10, 10] as const,
  bodyLean: [-3, 3] as const,
  bodyScaleY: [0.97, 1.04] as const,
  earRot: [-9, 9] as const,
  armLRot: [-18, 10] as const,
  armRRot: [-10, 18] as const,
  armY: [-14, 6] as const,
  glassesY: [-7, 2] as const,
  tailWag: [-16, 16] as const,
  trunkRot: [-14, 14] as const,
  eyeX: [-8, 8] as const,
  eyeY: [-6, 6] as const,
} as const;

export function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(min, Math.min(max, val));
}

function ch(initial = 0): SpringChannel {
  return { value: initial, velocity: 0 };
}

export function createInitialSpringPose(): SpringPose {
  return {
    breathY: ch(0),
    bodyScaleY: ch(1),
    bodyLean: ch(0),
    headX: ch(0),
    headY: ch(0),
    headRot: ch(0),
    earL: ch(0),
    earR: ch(0),
    browL: ch(0),
    browR: ch(0),
    browTiltL: ch(0),
    browTiltR: ch(0),
    eyeX: ch(0),
    eyeY: ch(0),
    blink: ch(0),
    happySquint: ch(0),
    armLRot: ch(0),
    armLY: ch(0),
    armRRot: ch(0),
    armRY: ch(0),
    glassesY: ch(0),
    cupLift: ch(0),
    ruffle: ch(0),
    mouthOpen: ch(0),
    mouthSpread: ch(0),
    mouthRound: ch(0),
    upperLift: ch(0),
    tailWag: ch(0),
    trunkRot: ch(0),
  };
}

/**
 * Critically-damped spring integrator. Blends smoothly from the current
 * position & velocity and returns to exact rest without snaps or NaN.
 */
export function stepSpring(
  channel: SpringChannel,
  target: number,
  stiffness: number,
  damping: number,
  dt: number
): number {
  const safeDt = Math.min(0.033, Math.max(0.001, dt));
  const force = (target - channel.value) * stiffness;
  const accel = force - channel.velocity * damping;
  channel.velocity += accel * safeDt;
  channel.value += channel.velocity * safeDt;
  if (!Number.isFinite(channel.value) || !Number.isFinite(channel.velocity)) {
    channel.value = target;
    channel.velocity = 0;
  }
  return channel.value;
}

/**
 * Strict state priority resolver: speaking > listening > thinking > idle.
 * Guarantees only one active animation state can ever run at a time.
 */
export function resolveActiveState(flags: {
  isSpeaking: boolean;
  isListening: boolean;
  isThinking: boolean;
  requested?: InterviewState;
}): InterviewState {
  if (flags.isSpeaking) {
    if (
      flags.requested === 'greeting' ||
      flags.requested === 'goodbye' ||
      flags.requested === 'happy' ||
      flags.requested === 'surprised' ||
      flags.requested === 'encouraging'
    ) {
      return flags.requested;
    }
    return 'speaking';
  }
  if (flags.isListening) return 'listening';
  if (flags.isThinking) return 'thinking';
  if (
    flags.requested === 'greeting' ||
    flags.requested === 'goodbye' ||
    flags.requested === 'happy' ||
    flags.requested === 'surprised' ||
    flags.requested === 'encouraging'
  ) {
    return flags.requested;
  }
  return 'idle';
}

/**
 * Picks one random idle habit that is never the same habit twice in a row.
 */
export function pickNextIdleHabit(
  allowed: ReadonlyArray<IdleHabit>,
  previous: IdleHabit | null,
  rng: () => number = Math.random
): IdleHabit {
  const nonBreath = allowed.filter((h) => h !== 'breathe');
  const source = nonBreath.length > 0 ? nonBreath : allowed;
  const pool = source.length > 1 ? source.filter((h) => h !== previous) : [...source];
  if (pool.length === 0) return 'breathe';
  const idx = Math.floor(rng() * pool.length) % pool.length;
  return pool[idx];
}

/** Idle pause duration strictly between 3.0s and 8.0s. */
export function nextIdlePauseSeconds(rng: () => number = Math.random): number {
  return 3 + clamp(rng(), 0, 1) * 5;
}

export interface TargetPose {
  breathY: number;
  bodyScaleY: number;
  bodyLean: number;
  headX: number;
  headY: number;
  headRot: number;
  earL: number;
  earR: number;
  browL: number;
  browR: number;
  browTiltL: number;
  browTiltR: number;
  eyeX: number;
  eyeY: number;
  happySquint: number;
  armLRot: number;
  armLY: number;
  armRRot: number;
  armRY: number;
  glassesY: number;
  cupLift: number;
  ruffle: number;
  tailWag: number;
  trunkRot: number;
  showQuill: boolean;
}

export function computeTargetPose(params: {
  state: InterviewState;
  habit: IdleHabit;
  habitProgress: number; // 0..1 envelope through active habit
  t: number;
  isVoiced: boolean;
  mouthOpenAmt: number;
  glanceX: number;
  glanceY: number;
  userAudioLevel?: number;
}): TargetPose {
  const { state, habit, habitProgress, t, isVoiced, mouthOpenAmt, glanceX, glanceY, userAudioLevel = 0 } = params;
  const env = Math.sin(clamp(habitProgress, 0, 1) * Math.PI);
  const breath = Math.sin(t * 1.42);
  const listenAmp = clamp(userAudioLevel, 0, 1);

  // Resting pose: both arms smoothly resting on desk with hands clasped together in front of desk edge
  const p: TargetPose = {
    breathY: breath * 2.4,
    bodyScaleY: 1 + breath * 0.009,
    bodyLean: 0,
    headX: Math.sin(t * 0.48) * 1.2,
    headY: breath * 1.4,
    headRot: Math.sin(t * 0.36) * 1.1,
    earL: Math.sin(t * 0.72) * 1.4,
    earR: -Math.sin(t * 0.72) * 1.4,
    browL: 0,
    browR: 0,
    browTiltL: 0,
    browTiltR: 0,
    eyeX: glanceX,
    eyeY: glanceY,
    happySquint: 0,
    armLRot: 0,
    armLY: 0,
    armRRot: 0,
    armRY: 0,
    glassesY: 0,
    cupLift: 0,
    ruffle: 0,
    tailWag: Math.sin(t * 1.5) * 3.5,
    trunkRot: Math.sin(t * 1.0) * 2.5,
    showQuill: false,
  };

  if (state === 'idle') {
    if (habit === 'tilt') {
      p.headRot += env * 7.2;
      p.headX += env * 3.5;
      p.earL -= env * 3.8;
      p.earR += env * 4.2;
      p.browL -= env * 2.0;
    } else if (habit === 'ruffle') {
      const shake = Math.sin(habitProgress * Math.PI * 6) * env;
      p.ruffle = Math.abs(shake) * 0.65;
      p.headRot += shake * 5.2;
      p.bodyScaleY += env * 0.018;
      p.armLRot = -Math.abs(shake) * 5;
      p.armRRot = Math.abs(shake) * 5;
      p.earL += shake * 6;
      p.earR -= shake * 6;
    } else if (habit === 'adjust_glasses') {
      // Subtle elbow lift kept safely on desk side — never crosses face or chest
      p.armLRot = -11 * env;
      p.armLY = -7 * env;
      p.glassesY = -4.5 * Math.sin(habitProgress * Math.PI * 2) * env;
      p.headY += 1.5 * env;
      p.browL -= 2.0 * env;
      p.browR -= 2.0 * env;
    } else if (habit === 'sip_tea') {
      p.cupLift = env * 0.6;
      p.armRRot = 12 * env;
      p.armRY = -10 * env;
      p.headRot -= 4.8 * env;
      p.headY += 4.5 * env;
      p.happySquint = 0.32 * env;
      p.trunkRot = -9 * env;
    } else if (habit === 'write') {
      p.showQuill = env > 0.15;
      p.armRRot = 7 * env;
      p.headY += 5.5 * env;
      p.headRot += 3.2 * env;
      p.eyeY = 4.5 * env;
      p.bodyLean = 1.1 * env;
    } else if (habit === 'stretch') {
      p.armLRot = -10 * env;
      p.armRRot = 10 * env;
      p.armLY = -4 * env;
      p.armRY = -4 * env;
      p.bodyScaleY += 0.022 * env;
      p.headY -= 4.5 * env;
      p.happySquint = 0.35 * env;
      p.browL -= 3.2 * env;
      p.browR -= 3.2 * env;
    }
  } else if (state === 'greeting') {
    p.breathY -= 2.2;
    p.headRot = -3.2 + Math.sin(t * 2.8) * 2.0;
    p.headY += Math.sin(t * 3.2) * 2.2;
    p.browL = -5.5;
    p.browR = -5.5;
    p.browTiltL = -4;
    p.browTiltR = 4;
    p.happySquint = 0.28;
    p.armLRot = -12 + Math.sin(t * 5.2) * 4;
    p.armLY = -6;
    p.earL = -5;
    p.earR = 5;
    p.tailWag = Math.sin(t * 6.0) * 12;
    p.trunkRot = -10 + Math.sin(t * 3.6) * 4;
  } else if (state === 'speaking') {
    const energy = isVoiced ? clamp(mouthOpenAmt, 0.25, 1) : 0;
    if (isVoiced) {
      // Natural conversational asymmetry + gentle head/shoulder follow-through
      const cadenceA = Math.sin(t * 2.9);
      const cadenceB = Math.cos(t * 2.25 + 0.7);
      p.headRot = cadenceA * (2.6 + energy * 2.2) + Math.sin(t * 1.4) * 1.1;
      p.headY += Math.sin(t * 5.2) * (2.0 + energy * 2.4);
      p.headX += cadenceB * (1.2 + energy * 1.0);
      p.bodyLean = cadenceA * 0.75 * energy;
      // Asymmetric grounded hand emphasis on the desk — never crosses face/chest
      p.armLRot = -2.5 - Math.max(0, cadenceA) * 5.5 * energy;
      p.armRRot = 3.0 + Math.max(0, cadenceB) * 6.5 * energy;
      p.armLY = -2.5 * Math.max(0, cadenceA) * energy;
      p.armRY = -3.8 * Math.max(0, cadenceB) * energy;
      p.browL = -3.4 * energy + Math.sin(t * 2.1) * 1.0 * energy;
      p.browR = -3.1 * energy;
      p.happySquint = 0.14 * energy;
      p.tailWag = Math.sin(t * 3.8) * 7 * energy;
      p.trunkRot = -6 * energy + Math.sin(t * 3.2) * 4 * energy;
    }
  } else if (state === 'listening') {
    // Attentive micro-nods driven directly by the user's live microphone level
    const nodPulse = Math.max(0, Math.sin(t * 2.1)) * 2.4 + listenAmp * 5.2 * (0.65 + 0.35 * Math.sin(t * 5.8));
    p.bodyLean = 1.5 + listenAmp * 0.9;
    p.bodyScaleY += 0.012 + listenAmp * 0.006;
    p.breathY += 3.5 + listenAmp * 1.4;
    p.headY += 2.6 + nodPulse;
    p.headRot = -3.4 + Math.sin(t * 1.25) * 1.3 + listenAmp * 1.4;
    p.browL = -2.4 - listenAmp * 2.2;
    p.browR = -2.4 - listenAmp * 2.2;
    p.earL = -listenAmp * 4.5;
    p.earR = listenAmp * 4.5;
    p.happySquint = 0.16 + listenAmp * 0.16;
    p.armRRot = 4 * Math.sin(t * 4.6) * (0.4 + 0.6 * (1 - listenAmp * 0.3));
    p.showQuill = true;
    p.eyeX = Math.sin(t * 0.7) * 0.8;
    p.eyeY = 0.8 + listenAmp * 0.6;
  } else if (state === 'thinking') {
    p.headRot = 6.2 + Math.sin(t * 0.85) * 1.1;
    p.headX = 4.2;
    p.headY -= 1.8;
    p.browL = -4.5;
    p.browR = 3.8;
    p.browTiltL = -7;
    p.browTiltR = -8;
    p.earL = 4.5;
    p.earR = -6;
    p.eyeX = 5.5;
    p.eyeY = -4.8;
    p.armLRot = -6;
    p.armLY = -3;
  } else if (state === 'happy') {
    p.headY += Math.sin(t * 5.4) * 3.8;
    p.headRot = Math.sin(t * 2.8) * 3.2;
    p.bodyScaleY += 0.018 + Math.sin(t * 5.4) * 0.009;
    p.browL = -6.5;
    p.browR = -6.5;
    p.happySquint = 0.68;
    p.armLRot = -7;
    p.armRRot = 7;
    p.tailWag = Math.sin(t * 7.5) * 14;
    p.trunkRot = -11 + Math.sin(t * 4.2) * 3;
  } else if (state === 'surprised') {
    p.headY += -5.5 + Math.sin(t * 7.2) * 1.4;
    p.headRot = -2.2;
    p.bodyLean = -1.6;
    p.bodyScaleY += 0.024;
    p.browL = -10.5;
    p.browR = -10.5;
    p.browTiltL = -5;
    p.browTiltR = 5;
    p.earL = -10;
    p.earR = 10;
    p.eyeX = 0;
    p.eyeY = -1.2;
    p.happySquint = 0;
    p.armLRot = -10;
    p.armRRot = 10;
    p.armLY = -5;
    p.armRY = -5;
    p.tailWag = Math.sin(t * 9.0) * 10;
    p.trunkRot = -14;
  } else if (state === 'encouraging') {
    p.headY += Math.sin(t * 4.0) * 3.2;
    p.headRot = Math.sin(t * 2.0) * 2.2;
    p.browL = -5.2;
    p.browR = -5.2;
    p.browTiltL = -4;
    p.browTiltR = 4;
    p.happySquint = 0.52;
    p.armLRot = -4;
    p.armRRot = 4;
    p.tailWag = Math.sin(t * 5.2) * 11;
  } else if (state === 'goodbye') {
    p.headRot = 3.0 + Math.sin(t * 1.8) * 1.8;
    p.headY += Math.sin(t * 1.8) * 2.8;
    p.browL = -3.0;
    p.browR = -3.0;
    p.happySquint = 0.34;
    p.armLRot = -12 + Math.sin(t * 3.4) * 4;
    p.armLY = -6;
    p.trunkRot = -8 + Math.sin(t * 2.6) * 5;
  }

  // Enforce strict joint limits across all states
  p.bodyLean = clamp(p.bodyLean, JOINT_LIMITS.bodyLean[0], JOINT_LIMITS.bodyLean[1]);
  p.bodyScaleY = clamp(p.bodyScaleY, JOINT_LIMITS.bodyScaleY[0], JOINT_LIMITS.bodyScaleY[1]);
  p.headX = clamp(p.headX, JOINT_LIMITS.headX[0], JOINT_LIMITS.headX[1]);
  p.headY = clamp(p.headY, JOINT_LIMITS.headY[0], JOINT_LIMITS.headY[1]);
  p.headRot = clamp(p.headRot, JOINT_LIMITS.headRot[0], JOINT_LIMITS.headRot[1]);
  p.earL = clamp(p.earL, JOINT_LIMITS.earRot[0], JOINT_LIMITS.earRot[1]);
  p.earR = clamp(p.earR, JOINT_LIMITS.earRot[0], JOINT_LIMITS.earRot[1]);
  p.armLRot = clamp(p.armLRot, JOINT_LIMITS.armLRot[0], JOINT_LIMITS.armLRot[1]);
  p.armRRot = clamp(p.armRRot, JOINT_LIMITS.armRRot[0], JOINT_LIMITS.armRRot[1]);
  p.armLY = clamp(p.armLY, JOINT_LIMITS.armY[0], JOINT_LIMITS.armY[1]);
  p.armRY = clamp(p.armRY, JOINT_LIMITS.armY[0], JOINT_LIMITS.armY[1]);
  p.glassesY = clamp(p.glassesY, JOINT_LIMITS.glassesY[0], JOINT_LIMITS.glassesY[1]);
  p.tailWag = clamp(p.tailWag, JOINT_LIMITS.tailWag[0], JOINT_LIMITS.tailWag[1]);
  p.trunkRot = clamp(p.trunkRot, JOINT_LIMITS.trunkRot[0], JOINT_LIMITS.trunkRot[1]);
  p.eyeX = clamp(p.eyeX, JOINT_LIMITS.eyeX[0], JOINT_LIMITS.eyeX[1]);
  p.eyeY = clamp(p.eyeY, JOINT_LIMITS.eyeY[0], JOINT_LIMITS.eyeY[1]);

  return p;
}

/**
 * Computes a dynamic SVG viewBox matching the container aspect ratio so:
 * - Wide laptops/desktops show the full office with zero side bars.
 * - Portrait phones show a close, crisp view of head, shoulders, and hands on the desk.
 * - All 7 target viewports (360x800, 390x844, 768x1024, 1024x768, 844x390, 1366x768, 1920x1080) stay uncropped.
 */
export function computeResponsiveViewBox(
  width: number,
  height: number,
  mode: 'full' | 'closeup' | 'portrait_bust' = 'full'
): string {
  if (mode === 'portrait_bust') {
    return '496 106 608 588';
  }
  if (width <= 0 || height <= 0) return '0 0 1600 900';
  const aspect = width / height;

  if (mode === 'closeup' || aspect < 0.85) {
    // Frame head, ears, mane, shoulders, and hands on the desk edge without cropping
    const minW = 720;
    const minH = 660;
    let vbW = minW;
    let vbH = vbW / aspect;
    if (vbH < minH) {
      vbH = minH;
      vbW = vbH * aspect;
    }
    vbW = Math.min(1800, vbW);
    vbH = Math.min(980, vbH);
    const vbX = 800 - vbW / 2;
    const vbY = clamp(106 + (620 - vbH) * 0.25, -140, 112);
    return `${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`;
  }

  const safeWidth = 1080; // Keeps x: 260..1340 always visible (full character + core desk props)
  const baseHeight = 900;
  let vbW = baseHeight * aspect;
  let vbH = baseHeight;
  if (vbW < safeWidth) {
    vbW = safeWidth;
    vbH = Math.min(1260, safeWidth / aspect);
  }
  vbW = Math.min(2800, vbW);
  const vbX = 800 - vbW / 2;
  const vbY = Math.max(-220, (baseHeight - vbH) / 2);
  return `${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`;
}
