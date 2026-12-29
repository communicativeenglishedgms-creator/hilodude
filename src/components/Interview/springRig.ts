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
  wingLRot: SpringChannel;
  wingLY: SpringChannel;
  wingRRot: SpringChannel;
  wingRY: SpringChannel;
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
    wingLRot: ch(0),
    wingLY: ch(0),
    wingRRot: ch(0),
    wingRY: ch(0),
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
 * Critically-damped-friendly spring integrator. Blends smoothly from the
 * current position & velocity so state changes never snap.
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
  return channel.value;
}

/**
 * Picks a random idle habit that is never the exact same habit twice in a row.
 */
export function pickNextIdleHabit(
  allowed: ReadonlyArray<IdleHabit>,
  previous: IdleHabit | null,
  rng: () => number = Math.random
): IdleHabit {
  const pool = allowed.length > 1 ? allowed.filter((h) => h !== previous) : [...allowed];
  if (pool.length === 0) return 'breathe';
  const idx = Math.floor(rng() * pool.length) % pool.length;
  return pool[idx];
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
  wingLRot: number;
  wingLY: number;
  wingRRot: number;
  wingRY: number;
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
}): TargetPose {
  const { state, habit, habitProgress, t, isVoiced, mouthOpenAmt, glanceX, glanceY } = params;
  const env = Math.sin(Math.min(1, Math.max(0, habitProgress)) * Math.PI);
  const breath = Math.sin(t * 1.48);

  const p: TargetPose = {
    breathY: breath * 2.8,
    bodyScaleY: 1 + breath * 0.011,
    bodyLean: 0,
    headX: Math.sin(t * 0.52) * 1.6,
    headY: breath * 1.6,
    headRot: Math.sin(t * 0.39) * 1.3,
    earL: Math.sin(t * 0.8) * 1.5,
    earR: -Math.sin(t * 0.8) * 1.5,
    browL: 0,
    browR: 0,
    browTiltL: 0,
    browTiltR: 0,
    eyeX: glanceX,
    eyeY: glanceY,
    happySquint: 0,
    wingLRot: Math.sin(t * 1.05) * 1.5,
    wingLY: 0,
    wingRRot: -Math.sin(t * 1.05) * 1.5,
    wingRY: 0,
    glassesY: 0,
    cupLift: 0,
    ruffle: 0,
    tailWag: Math.sin(t * 1.6) * 4,
    trunkRot: Math.sin(t * 1.1) * 3,
    showQuill: false,
  };

  if (state === 'idle') {
    if (habit === 'tilt') {
      p.headRot += env * 7.8;
      p.headX += env * 4;
      p.earL -= env * 4;
      p.earR += env * 5;
      p.browL -= env * 2.5;
    } else if (habit === 'ruffle') {
      const shake = Math.sin(habitProgress * Math.PI * 6) * env;
      p.ruffle = Math.abs(shake);
      p.headRot += shake * 6.5;
      p.bodyScaleY += env * 0.024;
      p.wingLRot -= Math.abs(shake) * 14;
      p.wingRRot += Math.abs(shake) * 14;
      p.earL += shake * 8;
      p.earR -= shake * 8;
    } else if (habit === 'adjust_glasses') {
      p.wingLRot = -68 * env;
      p.wingLY = -22 * env;
      p.glassesY = -5 * Math.sin(habitProgress * Math.PI * 2) * env;
      p.headY += 2 * env;
      p.browL -= 2.5 * env;
      p.browR -= 2.5 * env;
    } else if (habit === 'sip_tea') {
      p.cupLift = env;
      p.wingRRot = 52 * env;
      p.wingRY = -18 * env;
      p.headRot -= 5 * env;
      p.headY += 8 * env;
      p.happySquint = 0.35 * env;
      p.trunkRot = -18 * env;
    } else if (habit === 'write') {
      p.showQuill = env > 0.15;
      p.wingRRot = 24 * env + Math.sin(t * 8.5) * 3.5 * env;
      p.headY += 7 * env;
      p.headRot += 3.8 * env;
      p.eyeY = 5.5 * env;
      p.bodyLean = 1.4 * env;
    } else if (habit === 'stretch') {
      p.wingLRot = -52 * env;
      p.wingRRot = 52 * env;
      p.wingLY = -12 * env;
      p.wingRY = -12 * env;
      p.bodyScaleY += 0.032 * env;
      p.headY -= 6 * env;
      p.happySquint = 0.42 * env;
      p.browL -= 4 * env;
      p.browR -= 4 * env;
    }
    return p;
  }

  if (state === 'greeting') {
    p.breathY -= 3;
    p.headRot = -3.8 + Math.sin(t * 3.2) * 2.5;
    p.headY += Math.sin(t * 3.8) * 3;
    p.browL = -6.5;
    p.browR = -6.5;
    p.browTiltL = -5;
    p.browTiltR = 5;
    p.happySquint = 0.3;
    p.wingLRot = -68 + Math.sin(t * 6.8) * 18;
    p.wingLY = -12;
    p.earL = -6;
    p.earR = 6;
    p.tailWag = Math.sin(t * 7.5) * 15;
    p.trunkRot = -24 + Math.sin(t * 4.5) * 10;
  } else if (state === 'speaking') {
    const energy = isVoiced ? Math.max(0.28, mouthOpenAmt) : 0;
    if (isVoiced) {
      p.headRot = Math.sin(t * 3.5) * (2.8 + energy * 2.2);
      p.headY += Math.sin(t * 5.6) * (2 + energy * 2.4);
      p.wingLRot = -22 - Math.sin(t * 3.1) * 12 * energy;
      p.wingRRot = 14 + Math.cos(t * 2.8) * 9 * energy;
      p.browL = -3.8 * energy;
      p.browR = -3.8 * energy;
      p.tailWag = Math.sin(t * 4.2) * 9 * energy;
      p.trunkRot = -10 * energy + Math.sin(t * 3.6) * 6 * energy;
    }
  } else if (state === 'listening') {
    p.bodyLean = 2.0;
    p.bodyScaleY += 0.016;
    p.breathY += 8;
    p.headY += 7 + Math.max(0, Math.sin(t * 2.1)) * 4.5;
    p.headRot = -5.5 + Math.sin(t * 1.45) * 1.4;
    p.browL = -3;
    p.browR = -3;
    p.happySquint = 0.14;
    p.wingLRot = 4;
    p.wingRRot = 24 + Math.sin(t * 7.2) * 3.8;
    p.showQuill = true;
    p.eyeX = 0;
    p.eyeY = 1;
  } else if (state === 'thinking') {
    p.headRot = 7.2 + Math.sin(t * 0.9) * 1.2;
    p.headX = 5;
    p.headY -= 2;
    p.browL = -5.5;
    p.browR = 4.5;
    p.browTiltL = -8;
    p.browTiltR = -9;
    p.earL = 5;
    p.earR = -7;
    p.eyeX = 6.5;
    p.eyeY = -6.0;
    p.wingLRot = -34;
    p.wingLY = -12;
  } else if (state === 'happy') {
    p.headY += Math.sin(t * 6.2) * 5;
    p.headRot = Math.sin(t * 3.1) * 4;
    p.bodyScaleY += 0.025 + Math.sin(t * 6.2) * 0.012;
    p.browL = -8;
    p.browR = -8;
    p.happySquint = 0.72;
    p.wingLRot = -32 + Math.sin(t * 5.2) * 8;
    p.wingRRot = 32 - Math.sin(t * 5.2) * 8;
    p.tailWag = Math.sin(t * 9.5) * 20;
    p.trunkRot = -28 + Math.sin(t * 5) * 9;
  } else if (state === 'encouraging') {
    p.headY += Math.sin(t * 4.4) * 3.8;
    p.headRot = Math.sin(t * 2.2) * 2.6;
    p.browL = -6.5;
    p.browR = -6.5;
    p.browTiltL = -5;
    p.browTiltR = 5;
    p.happySquint = 0.56;
    p.wingLRot = -16 + Math.sin(t * 3.4) * 5;
    p.wingRRot = 16 - Math.sin(t * 3.4) * 5;
    p.tailWag = Math.sin(t * 6) * 14;
  } else if (state === 'goodbye') {
    p.headRot = 3.5 + Math.sin(t * 1.9) * 2.2;
    p.headY += Math.sin(t * 1.9) * 3.5;
    p.browL = -3.5;
    p.browR = -3.5;
    p.happySquint = 0.36;
    p.wingLRot = -60 + Math.sin(t * 3.6) * 16;
    p.wingLY = -10;
    p.trunkRot = -16 + Math.sin(t * 2.8) * 9;
  }

  return p;
}

/**
 * Computes a dynamic SVG viewBox matching the container aspect ratio so:
 * - On wide/laptop/ultrawide screens, architectural walls extend naturally with zero side bars.
 * - On narrow portrait phones, face/ears/wings/desk stay 100% uncropped with ceiling/floor extending cleanly.
 */
export function computeResponsiveViewBox(width: number, height: number): string {
  if (width <= 0 || height <= 0) return '0 0 1600 900';
  const aspect = width / height;
  const safeWidth = 1080; // Keeps x: 260..1340 always visible (full character + core desk props)
  const baseHeight = 900;
  let vbW = baseHeight * aspect;
  let vbH = baseHeight;
  if (vbW < safeWidth) {
    vbW = safeWidth;
    vbH = Math.min(1320, safeWidth / aspect);
  }
  vbW = Math.min(2800, vbW);
  const vbX = 800 - vbW / 2;
  const vbY = Math.max(-220, (baseHeight - vbH) / 2);
  return `${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`;
}
