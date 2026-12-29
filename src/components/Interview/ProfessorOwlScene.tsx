import { useEffect, useId, useRef } from 'react';
import type { BeakShape, OwlState } from '@/src/constants/professorOwl';

export interface ProfessorOwlSceneProps {
  state?: OwlState;
  beakShape?: BeakShape;
  reducedMotion?: boolean;
  /** Optional audio level (0..1) for subtle head bounce during speech */
  audioLevel?: number;
  className?: string;
  /** Compact variant trims nothing from the SVG frame; keeps aspect cleanly */
  showNameplate?: boolean;
}

interface RigPose {
  breathY: number;
  bodyScaleY: number;
  bodyLean: number;
  headX: number;
  headY: number;
  headRot: number;
  tuftL: number;
  tuftR: number;
  browL: number;
  browR: number;
  browTiltL: number;
  browTiltR: number;
  eyeX: number;
  eyeY: number;
  blink: number; // 0 = open, 1 = closed
  happySquint: number; // 0..1 lower lid lift
  wingLRot: number;
  wingLWave: number;
  wingRRot: number;
  wingRNote: number;
  beakOpen: number; // 0..1
  beakSpread: number; // 0..1
  upperLift: number; // 0..1
}

const BEAK_TARGETS: Record<BeakShape, { open: number; spread: number; lift: number }> = {
  closed: { open: 0, spread: 0, lift: 0 },
  slight: { open: 0.24, spread: 0.14, lift: 0.08 },
  mid: { open: 0.5, spread: 0.36, lift: 0.16 },
  open: { open: 0.78, spread: 0.58, lift: 0.24 },
  wide: { open: 1.0, spread: 0.88, lift: 0.32 },
};

function lerp(cur: number, target: number, alpha: number): number {
  return cur + (target - cur) * alpha;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function setPivotTransform(
  el: SVGGElement | null,
  px: number,
  py: number,
  tx: number,
  ty: number,
  rotDeg: number,
  sx = 1,
  sy = 1
) {
  if (!el) return;
  el.setAttribute(
    'transform',
    `translate(${(px + tx).toFixed(2)} ${(py + ty).toFixed(2)}) rotate(${rotDeg.toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${(-px).toFixed(2)} ${(-py).toFixed(2)})`
  );
}

export function ProfessorOwlScene({
  state = 'idle',
  beakShape = 'closed',
  reducedMotion = false,
  audioLevel = 0,
  className = '',
  showNameplate = true,
}: ProfessorOwlSceneProps) {
  const uid = useId().replace(/:/g, '');
  const stateRef = useRef<OwlState>(state);
  const beakRef = useRef<BeakShape>(beakShape);
  const reducedRef = useRef<boolean>(reducedMotion);
  const audioRef = useRef<number>(audioLevel);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  useEffect(() => {
    beakRef.current = beakShape;
  }, [beakShape]);
  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);
  useEffect(() => {
    audioRef.current = audioLevel;
  }, [audioLevel]);

  // Direct SVG group refs for compositor-smooth 60fps updates without React re-renders
  const torsoRef = useRef<SVGGElement | null>(null);
  const headGroupRef = useRef<SVGGElement | null>(null);
  const tuftLRef = useRef<SVGGElement | null>(null);
  const tuftRRef = useRef<SVGGElement | null>(null);
  const browLRef = useRef<SVGGElement | null>(null);
  const browRRef = useRef<SVGGElement | null>(null);
  const pupilsRef = useRef<SVGGElement | null>(null);
  const lidTopLRef = useRef<SVGPathElement | null>(null);
  const lidTopRRef = useRef<SVGPathElement | null>(null);
  const lidBotLRef = useRef<SVGPathElement | null>(null);
  const lidBotRRef = useRef<SVGPathElement | null>(null);
  const wingLRef = useRef<SVGGElement | null>(null);
  const wingRRef = useRef<SVGGElement | null>(null);
  const quillRef = useRef<SVGGElement | null>(null);
  const upperBeakRef = useRef<SVGGElement | null>(null);
  const lowerBeakRef = useRef<SVGGElement | null>(null);
  const mouthInnerRef = useRef<SVGPathElement | null>(null);
  const steamRef = useRef<SVGGElement | null>(null);
  const lampGlowRef = useRef<SVGCircleElement | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const pose: RigPose = {
      breathY: 0,
      bodyScaleY: 1,
      bodyLean: 0,
      headX: 0,
      headY: 0,
      headRot: 0,
      tuftL: 0,
      tuftR: 0,
      browL: 0,
      browR: 0,
      browTiltL: 0,
      browTiltR: 0,
      eyeX: 0,
      eyeY: 0,
      blink: 0,
      happySquint: 0,
      wingLRot: 0,
      wingLWave: 0,
      wingRRot: 0,
      wingRNote: 0,
      beakOpen: 0,
      beakSpread: 0,
      upperLift: 0,
    };

    let rafId = 0;
    let lastTs = performance.now();
    let t = 0;

    // Random blink scheduler
    let nextBlinkAt = 2.4 + Math.random() * 2.5;
    let blinkStartAt = -1;

    // Random glance scheduler
    let nextGlanceAt = 3.2 + Math.random() * 3.0;
    let glanceHoldUntil = -1;
    let glanceTargetX = 0;
    let glanceTargetY = 0;

    // Random ear tuft twitch
    let nextTwitchAt = 4.0 + Math.random() * 3.8;
    let twitchStartAt = -1;

    const applyStaticReducedFrame = () => {
      const st = stateRef.current;
      const bt = BEAK_TARGETS[beakRef.current];
      const beakOpen = st === 'speaking' || beakRef.current !== 'closed' ? bt.open : 0;
      const beakSpread = st === 'speaking' || beakRef.current !== 'closed' ? bt.spread : 0;
      const lift = st === 'speaking' || beakRef.current !== 'closed' ? bt.lift : 0;

      setPivotTransform(torsoRef.current, 800, 620, 0, 0, 0, 1, 1);
      setPivotTransform(headGroupRef.current, 800, 390, 0, 0, st === 'thinking' ? 5 : st === 'listening' ? -4 : 0);
      setPivotTransform(wingLRef.current, 678, 495, 0, 0, st === 'greeting' || st === 'goodbye' ? -42 : 0);
      setPivotTransform(wingRRef.current, 922, 495, 0, 0, st === 'listening' ? 14 : 0);
      setPivotTransform(upperBeakRef.current, 800, 336, 0, -lift * 3.5, 0, 1 + beakSpread * 0.08, 1);
      setPivotTransform(lowerBeakRef.current, 800, 354, 0, beakOpen * 16, 0, 1 + beakSpread * 0.14, 1 + beakOpen * 0.2);

      if (mouthInnerRef.current) {
        const mh = 1 + beakOpen * 22;
        const mw = 11 + beakSpread * 11;
        mouthInnerRef.current.setAttribute(
          'd',
          `M ${(800 - mw).toFixed(1)} 348 Q 800 ${(344 + mh * 1.15).toFixed(1)} ${(800 + mw).toFixed(1)} 348 Q 800 ${(344 - mh * 0.25).toFixed(1)} ${(800 - mw).toFixed(1)} 348 Z`
        );
        mouthInnerRef.current.setAttribute('opacity', beakOpen > 0.05 ? '1' : '0');
      }
      if (quillRef.current) {
        quillRef.current.setAttribute('opacity', st === 'listening' ? '1' : '0');
      }
    };

    const tick = (now: number) => {
      const dt = clamp((now - lastTs) / 1000, 0.001, 0.05);
      lastTs = now;
      t += dt;

      if (reducedRef.current || prefersReduced) {
        applyStaticReducedFrame();
        rafId = requestAnimationFrame(tick);
        return;
      }

      const st = stateRef.current;
      const shape = beakRef.current;
      const isActivelyVoiced = shape !== 'closed' || audioRef.current > 0.03;
      const bt = BEAK_TARGETS[shape];

      // Smooth blink trigger
      if (t >= nextBlinkAt && blinkStartAt < 0) {
        blinkStartAt = t;
        nextBlinkAt = t + 2.8 + Math.random() * 3.4;
      }
      let blinkTarget = 0;
      if (blinkStartAt >= 0) {
        const elapsed = t - blinkStartAt;
        if (elapsed < 0.085) blinkTarget = elapsed / 0.085;
        else if (elapsed < 0.175) blinkTarget = 1;
        else if (elapsed < 0.28) blinkTarget = 1 - (elapsed - 0.175) / 0.105;
        else {
          blinkTarget = 0;
          blinkStartAt = -1;
        }
      }

      // Natural eye glances
      if (st === 'idle') {
        if (t >= nextGlanceAt) {
          glanceTargetX = (Math.random() - 0.5) * 9;
          glanceTargetY = (Math.random() - 0.5) * 4;
          glanceHoldUntil = t + 0.9 + Math.random() * 0.9;
          nextGlanceAt = t + 3.6 + Math.random() * 3.2;
        }
        if (t > glanceHoldUntil) {
          glanceTargetX = 0;
          glanceTargetY = 0;
        }
      } else if (st === 'thinking') {
        glanceTargetX = 6.5;
        glanceTargetY = -6.0;
      } else {
        glanceTargetX = Math.sin(t * 0.7) * 1.4;
        glanceTargetY = 0;
      }

      // Ear tuft twitch
      if (t >= nextTwitchAt && twitchStartAt < 0) {
        twitchStartAt = t;
        nextTwitchAt = t + 4.5 + Math.random() * 4.5;
      }
      let twitch = 0;
      if (twitchStartAt >= 0) {
        const elapsed = t - twitchStartAt;
        if (elapsed < 0.28) {
          twitch = Math.sin((elapsed / 0.28) * Math.PI * 2) * 5.5;
        } else {
          twitchStartAt = -1;
        }
      }

      // Base gentle breathing
      const breathPhase = Math.sin(t * 1.45);
      let targetBreathY = breathPhase * 2.8;
      let targetBodyScaleY = 1 + breathPhase * 0.011;
      let targetBodyLean = 0;
      let targetHeadX = Math.sin(t * 0.55) * 1.8;
      let targetHeadY = breathPhase * 1.5;
      let targetHeadRot = Math.sin(t * 0.42) * 1.2;
      let targetTuftL = twitch;
      let targetTuftR = -twitch * 0.6;
      let targetBrowL = 0;
      let targetBrowR = 0;
      let targetBrowTiltL = 0;
      let targetBrowTiltR = 0;
      let targetSquint = 0;
      let targetWingLRot = Math.sin(t * 1.1) * 1.6;
      let targetWingRRot = -Math.sin(t * 1.1) * 1.6;
      let noteVisible = false;

      if (st === 'greeting') {
        targetBreathY += -3;
        targetHeadRot = -3.5 + Math.sin(t * 3.1) * 2.4;
        targetHeadY += Math.sin(t * 3.6) * 2.8;
        targetBrowL = -6;
        targetBrowR = -6;
        targetBrowTiltL = -5;
        targetBrowTiltR = 5;
        targetSquint = 0.28;
        targetWingLRot = -62 + Math.sin(t * 6.8) * 17;
        targetTuftL = -6;
        targetTuftR = 6;
      } else if (st === 'speaking') {
        const energy = isActivelyVoiced ? Math.max(0.25, bt.open) : 0;
        if (isActivelyVoiced) {
          targetHeadRot = Math.sin(t * 3.4) * (2.6 + energy * 1.8);
          targetHeadY += Math.sin(t * 5.2) * (1.8 + energy * 2.0);
          targetWingLRot = -18 - Math.sin(t * 3.0) * 10 * energy;
          targetWingRRot = 11 + Math.cos(t * 2.6) * 7 * energy;
          targetBrowL = -3.5 * energy;
          targetBrowR = -3.5 * energy;
        } else {
          // Speaking state paused on silence: return smoothly to calm still poise
          targetHeadRot = Math.sin(t * 0.5) * 1.0;
          targetWingLRot = 0;
          targetWingRRot = 0;
        }
      } else if (st === 'listening') {
        targetBodyLean = 2.0;
        targetBodyScaleY += 0.015;
        targetBreathY += 8;
        targetHeadY += 7 + Math.max(0, Math.sin(t * 2.1)) * 4.5;
        targetHeadRot = -5.5 + Math.sin(t * 1.5) * 1.4;
        targetBrowL = -3;
        targetBrowR = -3;
        targetSquint = 0.14;
        targetWingLRot = 4;
        // Right wing gently jotting notes
        targetWingRRot = 24 + Math.sin(t * 7.2) * 3.8;
        noteVisible = true;
      } else if (st === 'thinking') {
        targetHeadRot = 6.8 + Math.sin(t * 0.9) * 1.2;
        targetHeadX = 5;
        targetHeadY += -2;
        targetBrowL = -5.5;
        targetBrowR = 4.2;
        targetBrowTiltL = -8;
        targetBrowTiltR = -9;
        targetTuftL = 4;
        targetTuftR = -7;
        targetWingLRot = -20; // chin-thought gesture hint
        targetWingRRot = 6;
      } else if (st === 'encouraging') {
        targetHeadY += Math.sin(t * 4.8) * 3.8;
        targetHeadRot = Math.sin(t * 2.4) * 2.5;
        targetBrowL = -7;
        targetBrowR = -7;
        targetBrowTiltL = -6;
        targetBrowTiltR = 6;
        targetSquint = 0.58;
        targetTuftL = -7;
        targetTuftR = 7;
        targetWingLRot = -14 + Math.sin(t * 3.5) * 4;
        targetWingRRot = 14 - Math.sin(t * 3.5) * 4;
      } else if (st === 'goodbye') {
        targetHeadRot = 3.2 + Math.sin(t * 1.8) * 2.2;
        targetHeadY += Math.sin(t * 1.8) * 3.5;
        targetBrowL = -3.5;
        targetBrowR = -3.5;
        targetSquint = 0.34;
        targetWingLRot = -56 + Math.sin(t * 3.4) * 15;
        targetWingRRot = 4;
      }

      // Exponential smoothing for silky blending between states
      const smooth = 1 - Math.exp(-8.5 * dt);
      const beakSmooth = 1 - Math.exp(-26 * dt);

      pose.breathY = lerp(pose.breathY, targetBreathY, smooth);
      pose.bodyScaleY = lerp(pose.bodyScaleY, targetBodyScaleY, smooth);
      pose.bodyLean = lerp(pose.bodyLean, targetBodyLean, smooth);
      pose.headX = lerp(pose.headX, targetHeadX, smooth);
      pose.headY = lerp(pose.headY, targetHeadY, smooth);
      pose.headRot = lerp(pose.headRot, targetHeadRot, smooth);
      pose.tuftL = lerp(pose.tuftL, targetTuftL, smooth);
      pose.tuftR = lerp(pose.tuftR, targetTuftR, smooth);
      pose.browL = lerp(pose.browL, targetBrowL, smooth);
      pose.browR = lerp(pose.browR, targetBrowR, smooth);
      pose.browTiltL = lerp(pose.browTiltL, targetBrowTiltL, smooth);
      pose.browTiltR = lerp(pose.browTiltR, targetBrowTiltR, smooth);
      pose.eyeX = lerp(pose.eyeX, glanceTargetX, 1 - Math.exp(-12 * dt));
      pose.eyeY = lerp(pose.eyeY, glanceTargetY, 1 - Math.exp(-12 * dt));
      pose.blink = lerp(pose.blink, blinkTarget, 1 - Math.exp(-32 * dt));
      pose.happySquint = lerp(pose.happySquint, targetSquint, smooth);
      pose.wingLRot = lerp(pose.wingLRot, targetWingLRot, 1 - Math.exp(-9.5 * dt));
      pose.wingRRot = lerp(pose.wingRRot, targetWingRRot, 1 - Math.exp(-9.5 * dt));
      pose.beakOpen = lerp(pose.beakOpen, bt.open, beakSmooth);
      pose.beakSpread = lerp(pose.beakSpread, bt.spread, beakSmooth);
      pose.upperLift = lerp(pose.upperLift, bt.lift, beakSmooth);

      // Apply SVG transforms
      setPivotTransform(
        torsoRef.current,
        800,
        620,
        0,
        pose.breathY,
        pose.bodyLean,
        1 + (pose.bodyScaleY - 1) * -0.45,
        pose.bodyScaleY
      );
      setPivotTransform(headGroupRef.current, 800, 392, pose.headX, pose.headY, pose.headRot);
      setPivotTransform(tuftLRef.current, 725, 224, 0, 0, pose.tuftL);
      setPivotTransform(tuftRRef.current, 875, 224, 0, 0, pose.tuftR);
      setPivotTransform(browLRef.current, 748, 286, 0, pose.browL, pose.browTiltL);
      setPivotTransform(browRRef.current, 852, 286, 0, pose.browR, pose.browTiltR);

      if (pupilsRef.current) {
        pupilsRef.current.setAttribute(
          'transform',
          `translate(${pose.eyeX.toFixed(2)} ${pose.eyeY.toFixed(2)})`
        );
      }

      // Eyelids (upper lid closes on blink; lower lid lifts warmly on encouraging/greeting)
      const topLidDrop = pose.blink * 56;
      const botLidLift = pose.happySquint * 21;
      if (lidTopLRef.current) {
        lidTopLRef.current.setAttribute(
          'd',
          `M 712 288 Q 748 ${(284 + topLidDrop * 0.45).toFixed(1)} 784 288 L 784 ${(288 + topLidDrop).toFixed(1)} Q 748 ${(288 + topLidDrop + 4).toFixed(1)} 712 ${(288 + topLidDrop).toFixed(1)} Z`
        );
      }
      if (lidTopRRef.current) {
        lidTopRRef.current.setAttribute(
          'd',
          `M 816 288 Q 852 ${(284 + topLidDrop * 0.45).toFixed(1)} 888 288 L 888 ${(288 + topLidDrop).toFixed(1)} Q 852 ${(288 + topLidDrop + 4).toFixed(1)} 816 ${(288 + topLidDrop).toFixed(1)} Z`
        );
      }
      if (lidBotLRef.current) {
        lidBotLRef.current.setAttribute(
          'd',
          `M 712 350 L 784 350 L 784 ${(350 - botLidLift).toFixed(1)} Q 748 ${(350 - botLidLift - 12).toFixed(1)} 712 ${(350 - botLidLift).toFixed(1)} Z`
        );
      }
      if (lidBotRRef.current) {
        lidBotRRef.current.setAttribute(
          'd',
          `M 816 350 L 888 350 L 888 ${(350 - botLidLift).toFixed(1)} Q 852 ${(350 - botLidLift - 12).toFixed(1)} 816 ${(350 - botLidLift).toFixed(1)} Z`
        );
      }

      setPivotTransform(wingLRef.current, 678, 495, 0, 0, pose.wingLRot);
      setPivotTransform(wingRRef.current, 922, 495, 0, 0, pose.wingRRot);

      if (quillRef.current) {
        quillRef.current.setAttribute('opacity', noteVisible ? '1' : '0');
        if (noteVisible) {
          const jx = Math.sin(t * 14) * 5;
          const jy = Math.cos(t * 11) * 2.5;
          quillRef.current.setAttribute('transform', `translate(${jx.toFixed(2)} ${jy.toFixed(2)})`);
        }
      }

      // 5-shape beak articulation
      setPivotTransform(
        upperBeakRef.current,
        800,
        336,
        0,
        -pose.upperLift * 4.2,
        0,
        1 + pose.beakSpread * 0.08,
        1
      );
      setPivotTransform(
        lowerBeakRef.current,
        800,
        354,
        0,
        pose.beakOpen * 18.5,
        0,
        1 + pose.beakSpread * 0.16,
        1 + pose.beakOpen * 0.24
      );
      if (mouthInnerRef.current) {
        const mh = 1 + pose.beakOpen * 24;
        const mw = 12 + pose.beakSpread * 12;
        mouthInnerRef.current.setAttribute(
          'd',
          `M ${(800 - mw).toFixed(1)} 348 Q 800 ${(344 + mh * 1.15).toFixed(1)} ${(800 + mw).toFixed(1)} 348 Q 800 ${(344 - mh * 0.25).toFixed(1)} ${(800 - mw).toFixed(1)} 348 Z`
        );
        mouthInnerRef.current.setAttribute('opacity', pose.beakOpen > 0.04 ? '1' : '0');
      }

      // Ambient warm study details: teacup steam & lamp breathing glow
      if (steamRef.current) {
        const sy = ((t * 12) % 24) * -1;
        const op = 0.22 + Math.sin(t * 1.8) * 0.12;
        steamRef.current.setAttribute('transform', `translate(${(Math.sin(t * 1.4) * 3).toFixed(2)} ${sy.toFixed(2)})`);
        steamRef.current.setAttribute('opacity', op.toFixed(2));
      }
      if (lampGlowRef.current) {
        lampGlowRef.current.setAttribute('opacity', (0.38 + Math.sin(t * 1.1) * 0.04).toFixed(3));
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl bg-[#221712] shadow-inner select-none ${className}`}
      style={{ aspectRatio: '16 / 9' }}
    >
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full block"
        role="img"
        aria-label={`Professor Owl in his wooden academic study, currently ${state}`}
      >
        <defs>
          {/* Office Gradients */}
          <linearGradient id={`${uid}-wall`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B2B22" />
            <stop offset="52%" stopColor="#2F2119" />
            <stop offset="100%" stopColor="#1E140F" />
          </linearGradient>
          <linearGradient id={`${uid}-panel`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4A3426" />
            <stop offset="100%" stopColor="#2C1E16" />
          </linearGradient>
          <linearGradient id={`${uid}-window-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F5D59E" />
            <stop offset="48%" stopColor="#E9B87A" />
            <stop offset="100%" stopColor="#A28D6E" />
          </linearGradient>
          <linearGradient id={`${uid}-sunbeam`} x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFE9B5" stopOpacity="0.26" />
            <stop offset="65%" stopColor="#FFD98E" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#FFD98E" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${uid}-chair`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6D2824" />
            <stop offset="55%" stopColor="#4B1917" />
            <stop offset="100%" stopColor="#2A0D0C" />
          </linearGradient>
          <linearGradient id={`${uid}-desk-top`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8E5B34" />
            <stop offset="45%" stopColor="#6C4121" />
            <stop offset="100%" stopColor="#4B2B14" />
          </linearGradient>
          <linearGradient id={`${uid}-desk-front`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#563119" />
            <stop offset="100%" stopColor="#2E190C" />
          </linearGradient>
          <linearGradient id={`${uid}-brass`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F3D27A" />
            <stop offset="50%" stopColor="#C49134" />
            <stop offset="100%" stopColor="#7C5314" />
          </linearGradient>
          <linearGradient id={`${uid}-lamp-shade`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2F7D57" />
            <stop offset="60%" stopColor="#1A5438" />
            <stop offset="100%" stopColor="#113825" />
          </linearGradient>
          <radialGradient id={`${uid}-lamp-glow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFE19A" stopOpacity="0.95" />
            <stop offset="48%" stopColor="#F2B857" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#F2B857" stopOpacity="0" />
          </radialGradient>

          {/* Professor Owl Gradients */}
          <radialGradient id={`${uid}-feather-body`} cx="50%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#9B6E47" />
            <stop offset="55%" stopColor="#744B2B" />
            <stop offset="100%" stopColor="#4A2E1A" />
          </radialGradient>
          <radialGradient id={`${uid}-feather-head`} cx="45%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#B28154" />
            <stop offset="52%" stopColor="#7E512E" />
            <stop offset="100%" stopColor="#4D2E18" />
          </radialGradient>
          <radialGradient id={`${uid}-disc`} cx="50%" cy="46%" r="55%">
            <stop offset="0%" stopColor="#FFF5E2" />
            <stop offset="70%" stopColor="#EFE0C6" />
            <stop offset="100%" stopColor="#CBB089" />
          </radialGradient>
          <linearGradient id={`${uid}-waistcoat`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#355844" />
            <stop offset="65%" stopColor="#264132" />
            <stop offset="100%" stopColor="#192C22" />
          </linearGradient>
          <linearGradient id={`${uid}-wing`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8B5E38" />
            <stop offset="60%" stopColor="#5B391E" />
            <stop offset="100%" stopColor="#3B2311" />
          </linearGradient>
          <linearGradient id={`${uid}-beak-top`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F0B749" />
            <stop offset="65%" stopColor="#CE8A20" />
            <stop offset="100%" stopColor="#9C600C" />
          </linearGradient>
          <linearGradient id={`${uid}-beak-bot`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C8821D" />
            <stop offset="100%" stopColor="#8A520B" />
          </linearGradient>
          <radialGradient id={`${uid}-iris`} cx="45%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#FFD261" />
            <stop offset="55%" stopColor="#D8841E" />
            <stop offset="100%" stopColor="#7C3C08" />
          </radialGradient>
          <linearGradient id={`${uid}-rim`} x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFE7B0" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#FFE7B0" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${uid}-curtain`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6B2724" />
            <stop offset="50%" stopColor="#8C3833" />
            <stop offset="100%" stopColor="#521B19" />
          </linearGradient>
          <clipPath id={`${uid}-eye-l-clip`}>
            <circle cx="748" cy="316" r="28" />
          </clipPath>
          <clipPath id={`${uid}-eye-r-clip`}>
            <circle cx="852" cy="316" r="28" />
          </clipPath>
          <filter id={`${uid}-soft-shadow`} x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#100906" floodOpacity="0.45" />
          </filter>
        </defs>

        {/* ====== 1. STUDY WALLS & PANELING ====== */}
        <g id="office-walls">
          <rect x="0" y="0" width="1600" height="900" fill={`url(#${uid}-wall)`} />
          {/* Upper crown molding */}
          <rect x="0" y="0" width="1600" height="28" fill="#543B2B" />
          <rect x="0" y="28" width="1600" height="6" fill="#23160F" />
          {/* Raised wainscoting panels across back wall */}
          {[430, 725, 1020].map((px) => (
            <g key={px}>
              <rect x={px} y="76" width="250" height="390" rx="4" fill={`url(#${uid}-panel)`} stroke="#5F4534" strokeWidth="3" />
              <rect x={px + 18} y="94" width="214" height="354" rx="2" fill="none" stroke="#241710" strokeWidth="3" />
            </g>
          ))}
          {/* Dado rail */}
          <rect x="0" y="486" width="1600" height="16" fill="#5A3F2E" />
          <rect x="0" y="502" width="1600" height="6" fill="#20140E" />
          <rect x="0" y="508" width="1600" height="392" fill="#281B14" />
        </g>

        {/* ====== 2. LEFT BOOKSHELF ====== */}
        <g id="office-bookshelf" filter={`url(#${uid}-soft-shadow)`}>
          <rect x="52" y="64" width="320" height="580" rx="8" fill="#3C2518" stroke="#62402A" strokeWidth="5" />
          <rect x="68" y="80" width="288" height="548" fill="#21140D" />
          {/* Shelves */}
          {[198, 326, 454, 582].map((sy) => (
            <g key={sy}>
              <rect x="66" y={sy} width="292" height="14" fill="#553622" />
              <rect x="66" y={sy + 14} width="292" height="4" fill="#180D08" />
            </g>
          ))}
          {/* Row 1 Books */}
          {[
            [82, 102, 24, 96, '#7C2B28'],
            [110, 114, 28, 84, '#294E3E'],
            [142, 96, 22, 102, '#2B4263'],
            [168, 118, 32, 80, '#B58336'],
            [204, 106, 26, 92, '#5F3A52'],
            [234, 110, 22, 88, '#D7C4A3'],
            [262, 120, 42, 78, '#6B3E26'],
          ].map(([x, y, w, h, c], idx) => (
            <g key={idx}>
              <rect x={x as number} y={y as number} width={w as number} height={h as number} rx="2" fill={c as string} />
              <rect x={(x as number) + 4} y={(y as number) + 12} width={(w as number) - 8} height="3" fill="#E8C97E" opacity="0.55" />
              <rect x={(x as number) + 4} y={(y as number) + (h as number) - 14} width={(w as number) - 8} height="2.5" fill="#E8C97E" opacity="0.45" />
            </g>
          ))}
          {/* Brass globe on shelf 2 */}
          <g transform="translate(132 276)">
            <path d="M -22 48 L 22 48 L 12 36 L -12 36 Z" fill={`url(#${uid}-brass)`} />
            <path d="M 0 36 L 0 24" stroke="#C9993B" strokeWidth="5" />
            <circle cx="0" cy="-6" r="34" fill="#3B6D67" stroke={`url(#${uid}-brass)`} strokeWidth="3.5" />
            <path d="M -18 -20 Q -4 -6 14 -24 M -22 6 Q 0 -4 20 12" stroke="#D9B675" strokeWidth="4" fill="none" opacity="0.65" />
          </g>
          {/* Row 2 Books */}
          {[
            [196, 232, 24, 94, '#8A402A'],
            [224, 242, 28, 84, '#2E4F5E'],
            [256, 224, 26, 102, '#4A3623'],
            [286, 244, 24, 82, '#C99B43'],
            [314, 236, 26, 90, '#6E2630'],
          ].map(([x, y, w, h, c], idx) => (
            <rect key={idx} x={x as number} y={y as number} width={w as number} height={h as number} rx="2" fill={c as string} />
          ))}
          {/* Row 3 Books (some gently leaning) */}
          {[
            [82, 356, 28, 98, '#2C3F59'],
            [114, 370, 22, 84, '#8C5B2E'],
            [140, 348, 30, 106, '#5D2426'],
            [174, 366, 26, 88, '#3B634B'],
            [206, 360, 24, 94, '#D9C8AA'],
          ].map(([x, y, w, h, c], idx) => (
            <rect key={idx} x={x as number} y={y as number} width={w as number} height={h as number} rx="2" fill={c as string} />
          ))}
          <rect x="268" y="362" width="22" height="92" rx="2" fill="#703628" transform="rotate(-14 279 454)" />
          <rect x="308" y="358" width="24" height="96" rx="2" fill="#2A4D3E" />
          {/* Trailing potted ivy perched atop shelf */}
          <g transform="translate(310 64)">
            <path d="M -22 0 L 22 0 L 16 -24 L -16 -24 Z" fill="#9E5736" />
            <path d="M -28 -24 Q -6 -52 14 -32 Q 30 -44 36 -20 Q 10 -12 -28 -24 Z" fill="#3B6E47" />
            <path d="M -20 -20 Q -36 16 -14 48 M 18 -18 Q 36 12 22 38" stroke="#4D8A58" strokeWidth="5" fill="none" strokeLinecap="round" />
            <ellipse cx="-24" cy="18" rx="9" ry="5" fill="#4E8E5A" transform="rotate(-24 -24 18)" />
            <ellipse cx="-14" cy="44" rx="8" ry="4.5" fill="#3F784B" transform="rotate(20 -14 44)" />
            <ellipse cx="26" cy="24" rx="8" ry="4.5" fill="#4E8E5A" transform="rotate(24 26 24)" />
          </g>
        </g>

        {/* ====== 3. FRAMED CERTIFICATES ====== */}
        <g id="office-certificates" filter={`url(#${uid}-soft-shadow)`}>
          {/* Certificate 1 */}
          <g transform="translate(1058 142)">
            <rect x="0" y="0" width="166" height="126" rx="4" fill="#4D301D" stroke={`url(#${uid}-brass)`} strokeWidth="4" />
            <rect x="12" y="12" width="142" height="102" fill="#F2E4C8" />
            <rect x="19" y="19" width="128" height="88" fill="none" stroke="#9B7544" strokeWidth="1.5" />
            <line x1="36" y1="38" x2="130" y2="38" stroke="#4B3828" strokeWidth="4" opacity="0.7" />
            <line x1="48" y1="54" x2="118" y2="54" stroke="#6E563F" strokeWidth="2.5" opacity="0.6" />
            <line x1="38" y1="68" x2="128" y2="68" stroke="#6E563F" strokeWidth="2" opacity="0.5" />
            <circle cx="116" cy="88" r="11" fill="#A02B2B" />
            <path d="M 111 98 L 107 109 L 116 105 L 125 109 L 121 98" fill="#852020" />
          </g>
          {/* Certificate 2 */}
          <g transform="translate(1082 296)">
            <rect x="0" y="0" width="122" height="148" rx="4" fill="#4D301D" stroke={`url(#${uid}-brass)`} strokeWidth="4" />
            <rect x="10" y="10" width="102" height="128" fill="#EDE0C2" />
            <circle cx="61" cy="40" r="14" fill="none" stroke="#B48636" strokeWidth="3" />
            <line x1="28" y1="70" x2="94" y2="70" stroke="#4B3828" strokeWidth="3.5" opacity="0.68" />
            <line x1="34" y1="86" x2="88" y2="86" stroke="#6E563F" strokeWidth="2" opacity="0.5" />
            <line x1="28" y1="100" x2="94" y2="100" stroke="#6E563F" strokeWidth="2" opacity="0.5" />
            <circle cx="61" cy="120" r="9" fill="#C49134" />
          </g>
        </g>

        {/* ====== 4. ARCHED SUNLIT WINDOW ====== */}
        <g id="office-window">
          <path d="M 1300 470 L 1300 185 A 120 120 0 0 1 1540 185 L 1540 470 Z" fill={`url(#${uid}-window-sky)`} />
          {/* Soft garden silhouette outside */}
          <path d="M 1300 420 Q 1345 340 1405 395 Q 1465 320 1540 385 L 1540 470 L 1300 470 Z" fill="#6D7A52" opacity="0.48" />
          {/* Window mullions */}
          <path d="M 1300 470 L 1300 185 A 120 120 0 0 1 1540 185 L 1540 470 Z" fill="none" stroke="#3F2A1C" strokeWidth="16" />
          <line x1="1420" y1="68" x2="1420" y2="470" stroke="#3F2A1C" strokeWidth="8" />
          <line x1="1300" y1="220" x2="1540" y2="220" stroke="#3F2A1C" strokeWidth="8" />
          <line x1="1300" y1="344" x2="1540" y2="344" stroke="#3F2A1C" strokeWidth="8" />
          {/* Window sill */}
          <rect x="1282" y="468" width="276" height="22" rx="4" fill="#593C29" />
          {/* Soft curtains framing window */}
          <path d="M 1272 60 Q 1326 180 1296 472 L 1258 472 Q 1274 260 1258 60 Z" fill={`url(#${uid}-curtain)`} />
          <path d="M 1568 60 Q 1514 180 1544 472 L 1582 472 Q 1566 260 1582 60 Z" fill={`url(#${uid}-curtain)`} />
          {/* Diagonal golden sunlight shaft across the study */}
          <polygon points="1300,150 1540,320 960,820 560,820" fill={`url(#${uid}-sunbeam)`} />
        </g>

        {/* ====== 5. TUFTED LEATHER WINGBACK CHAIR ====== */}
        <g id="office-chair" filter={`url(#${uid}-soft-shadow)`}>
          {/* Chair wings */}
          <path d="M 556 320 Q 560 220 650 205 L 675 560 L 580 560 Q 542 440 556 320 Z" fill="#461614" />
          <path d="M 1044 320 Q 1040 220 950 205 L 925 560 L 1020 560 Q 1058 440 1044 320 Z" fill="#461614" />
          {/* Main tufted backrest */}
          <path d="M 608 210 Q 800 165 992 210 Q 1022 390 1002 620 L 598 620 Q 578 390 608 210 Z" fill={`url(#${uid}-chair)`} stroke="#2A0D0C" strokeWidth="6" />
          {/* Rolled leather top edge highlight */}
          <path d="M 624 218 Q 800 180 976 218" fill="none" stroke="#9B4A42" strokeWidth="6" opacity="0.45" strokeLinecap="round" />
          {/* Diamond tuft seams & brass buttons */}
          {[
            [680, 290], [740, 250], [860, 250], [920, 290],
            [664, 372], [936, 372],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="5.5" fill="#2A0C0B" stroke="#7E352E" strokeWidth="1.5" />
          ))}
        </g>

        {/* ====== 6. PROFESSOR OWL (BEHIND DESK) ====== */}
        <g id="professor-owl">
          {/* Layer: Back Wings contour */}
          <g id="owl-wings-back" data-layer="wings-back">
            <ellipse cx="800" cy="542" rx="158" ry="120" fill="#3D2413" opacity="0.7" />
          </g>

          {/* Animated Torso Group */}
          <g ref={torsoRef} id="owl-torso-rig">
            {/* Layer: Body */}
            <g id="owl-body" data-layer="body">
              <path
                d="M 672 440 Q 656 540 688 642 Q 800 664 912 642 Q 944 540 928 440 Q 800 412 672 440 Z"
                fill={`url(#${uid}-feather-body)`}
              />
              {/* Warm sunlit rim on owl's right shoulder */}
              <path
                d="M 906 436 Q 940 526 914 624"
                fill="none"
                stroke={`url(#${uid}-rim)`}
                strokeWidth="12"
                strokeLinecap="round"
              />
              {/* Subtle feather texture scallops */}
              <g stroke="#432815" strokeWidth="2.4" fill="none" opacity="0.32" strokeLinecap="round">
                <path d="M 702 478 Q 714 490 726 478 M 874 478 Q 886 490 898 478" />
                <path d="M 692 522 Q 704 534 716 522 M 884 522 Q 896 534 908 522" />
              </g>
            </g>

            {/* Layer: Waistcoat, collared shirt, bow tie & pocket-watch chain */}
            <g id="owl-waistcoat" data-layer="waistcoat">
              {/* Crisp ivory shirt front */}
              <path d="M 744 432 L 800 546 L 856 432 Q 800 416 744 432 Z" fill="#F8F1E3" />
              {/* Shirt collar flaps */}
              <path d="M 742 426 L 800 462 L 774 474 L 728 442 Z" fill="#FFF9EE" stroke="#DDD0B8" strokeWidth="1.5" />
              <path d="M 858 426 L 800 462 L 826 474 L 872 442 Z" fill="#FFF9EE" stroke="#DDD0B8" strokeWidth="1.5" />
              {/* Tailored tweed waistcoat panels */}
              <path
                d="M 706 440 L 748 434 L 800 542 L 852 434 L 894 440 Q 912 544 892 640 L 708 640 Q 688 544 706 440 Z"
                fill={`url(#${uid}-waistcoat)`}
                stroke="#16261E"
                strokeWidth="3"
              />
              {/* Lapel highlights */}
              <path d="M 748 434 L 800 542 L 784 550 L 726 448 Z" fill="#436D54" opacity="0.55" />
              <path d="M 852 434 L 800 542 L 816 550 L 874 448 Z" fill="#436D54" opacity="0.55" />
              {/* Silk burgundy bow tie */}
              <g transform="translate(800 462)">
                <path d="M -8 0 L -42 -18 Q -48 0 -42 18 Z" fill="#8C2629" stroke="#4D1113" strokeWidth="2" />
                <path d="M 8 0 L 42 -18 Q 48 0 42 18 Z" fill="#8C2629" stroke="#4D1113" strokeWidth="2" />
                <path d="M -32 -8 L -14 -2 M 32 -8 L 14 -2" stroke="#C54D50" strokeWidth="2" opacity="0.5" />
                <rect x="-11" y="-11" width="22" height="22" rx="6" fill="#A12E31" stroke="#4D1113" strokeWidth="2" />
              </g>
              {/* Brass waistcoat buttons */}
              <circle cx="800" cy="560" r="6" fill={`url(#${uid}-brass)`} stroke="#5E3E11" strokeWidth="1" />
              <circle cx="800" cy="592" r="6" fill={`url(#${uid}-brass)`} stroke="#5E3E11" strokeWidth="1" />
              <circle cx="800" cy="624" r="6" fill={`url(#${uid}-brass)`} stroke="#5E3E11" strokeWidth="1" />
              {/* Pocket-watch chain */}
              <path d="M 800 594 Q 848 626 882 586" fill="none" stroke={`url(#${uid}-brass)`} strokeWidth="3.5" strokeDasharray="5 3" />
              <path d="M 862 584 L 896 588" stroke="#16261E" strokeWidth="4" strokeLinecap="round" />
            </g>

            {/* Layer: Owl's left wing (viewer's left — waves warmly in greeting/goodbye!) */}
            <g ref={wingLRef} id="owl-wing-left" data-layer="wing-left">
              <path
                d="M 696 448 Q 628 480 618 576 Q 614 636 664 654 Q 698 660 704 590 Q 708 524 696 448 Z"
                fill={`url(#${uid}-wing)`}
                stroke="#2F1B0E"
                strokeWidth="3"
              />
              {/* Wing feather layering */}
              <g stroke="#2F1B0E" strokeWidth="2.4" fill="none" opacity="0.48" strokeLinecap="round">
                <path d="M 664 494 Q 638 532 634 574" />
                <path d="M 680 510 Q 656 548 652 598" />
                <path d="M 692 536 Q 674 574 670 622" />
              </g>
              {/* Crisp shirt cuff peek at wingtip */}
              <path d="M 632 584 Q 666 592 690 582" stroke="#F6EFE2" strokeWidth="6" fill="none" opacity="0.22" />
            </g>

            {/* Layer: Owl's right wing (viewer's right — writes notes in listening!) */}
            <g ref={wingRRef} id="owl-wing-right" data-layer="wing-right">
              <path
                d="M 904 448 Q 972 480 982 576 Q 986 636 936 654 Q 902 660 896 590 Q 892 524 904 448 Z"
                fill={`url(#${uid}-wing)`}
                stroke="#2F1B0E"
                strokeWidth="3"
              />
              <g stroke="#2F1B0E" strokeWidth="2.4" fill="none" opacity="0.48" strokeLinecap="round">
                <path d="M 936 494 Q 962 532 966 574" />
                <path d="M 920 510 Q 944 548 948 598" />
                <path d="M 908 536 Q 926 574 930 622" />
              </g>
              {/* Warm sunlit rim on right wing */}
              <path d="M 930 462 Q 978 518 972 596" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="7" strokeLinecap="round" />
            </g>

            {/* Layer: Feet (rest neatly near top edge of desk, visible subtly as owl leans forward) */}
            <g id="owl-feet" data-layer="feet">
              <g transform="translate(744 636)">
                <ellipse cx="-14" cy="0" rx="10" ry="16" fill="#C98A2B" stroke="#7A4C0E" strokeWidth="2" />
                <ellipse cx="0" cy="-2" rx="10" ry="18" fill="#DDA03C" stroke="#7A4C0E" strokeWidth="2" />
                <ellipse cx="14" cy="0" rx="10" ry="16" fill="#C98A2B" stroke="#7A4C0E" strokeWidth="2" />
              </g>
              <g transform="translate(856 636)">
                <ellipse cx="-14" cy="0" rx="10" ry="16" fill="#C98A2B" stroke="#7A4C0E" strokeWidth="2" />
                <ellipse cx="0" cy="-2" rx="10" ry="18" fill="#DDA03C" stroke="#7A4C0E" strokeWidth="2" />
                <ellipse cx="14" cy="0" rx="10" ry="16" fill="#C98A2B" stroke="#7A4C0E" strokeWidth="2" />
              </g>
            </g>

            {/* Animated Head Group */}
            <g ref={headGroupRef} id="owl-head-rig">
              {/* Layer: Ear Tufts */}
              <g id="owl-ear-tufts" data-layer="ear-tufts">
                <g ref={tuftLRef}>
                  <path d="M 738 232 Q 702 182 666 154 Q 684 218 708 258 Z" fill="#5E3A20" stroke="#351E10" strokeWidth="2.5" />
                  <path d="M 720 226 Q 696 196 678 172" stroke="#9C6E44" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.6" />
                </g>
                <g ref={tuftRRef}>
                  <path d="M 862 232 Q 898 182 934 154 Q 916 218 892 258 Z" fill="#5E3A20" stroke="#351E10" strokeWidth="2.5" />
                  <path d="M 880 226 Q 904 196 922 172" stroke="#D1A26A" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.7" />
                </g>
              </g>

              {/* Layer: Head */}
              <g id="owl-head" data-layer="head">
                <ellipse cx="800" cy="328" rx="134" ry="122" fill={`url(#${uid}-feather-head)`} stroke="#361E10" strokeWidth="3" />
                {/* Crown feather tufts */}
                <path d="M 762 216 Q 778 234 794 216 Q 806 234 824 216 Q 838 234 852 220" stroke="#4D2D16" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.55" />
                {/* Soft amber rim lighting on sunlit side */}
                <path d="M 896 248 Q 934 316 912 390" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="9" strokeLinecap="round" />
              </g>

              {/* Layer: Facial Disc */}
              <g id="owl-facial-disc" data-layer="facial-disc">
                <path
                  d="M 800 426 Q 716 420 688 354 Q 674 294 724 252 Q 768 234 800 264 Q 832 234 876 252 Q 926 294 912 354 Q 884 420 800 426 Z"
                  fill={`url(#${uid}-disc)`}
                  stroke="#9C7850"
                  strokeWidth="3"
                />
                {/* Delicate radial feather lines inside disc */}
                <g stroke="#B89B73" strokeWidth="1.6" opacity="0.38" strokeLinecap="round">
                  <path d="M 702 324 L 686 322 M 706 346 L 690 352 M 718 370 L 704 380" />
                  <path d="M 898 324 L 914 322 M 894 346 L 910 352 M 882 370 L 896 380" />
                </g>
              </g>

              {/* Eyes white base */}
              <g id="owl-eyes-base">
                <circle cx="748" cy="316" r="28" fill="#FFFDF6" stroke="#7A5635" strokeWidth="2.5" />
                <circle cx="852" cy="316" r="28" fill="#FFFDF6" stroke="#7A5635" strokeWidth="2.5" />
              </g>

              {/* Layer: Irises */}
              <g id="owl-irises" data-layer="irises">
                <circle cx="748" cy="316" r="22" fill={`url(#${uid}-iris)`} />
                <circle cx="852" cy="316" r="22" fill={`url(#${uid}-iris)`} />
              </g>

              {/* Layer: Pupils (animated glance inside clipped eye sockets) */}
              <g ref={pupilsRef} id="owl-pupils" data-layer="pupils">
                <g clipPath={`url(#${uid}-eye-l-clip)`}>
                  <circle cx="748" cy="316" r="11.5" fill="#18120E" />
                  <circle cx="742" cy="309" r="5" fill="#FFFDF4" opacity="0.95" />
                  <circle cx="754" cy="322" r="2.4" fill="#FFE8BC" opacity="0.7" />
                </g>
                <g clipPath={`url(#${uid}-eye-r-clip)`}>
                  <circle cx="852" cy="316" r="11.5" fill="#18120E" />
                  <circle cx="846" cy="309" r="5" fill="#FFFDF4" opacity="0.95" />
                  <circle cx="858" cy="322" r="2.4" fill="#FFE8BC" opacity="0.7" />
                </g>
              </g>

              {/* Layer: Eyelids (clipped to eyes for crisp blinks & happy squints) */}
              <g id="owl-eyelids" data-layer="eyelids">
                <g clipPath={`url(#${uid}-eye-l-clip)`}>
                  <path ref={lidTopLRef} d="M 712 288 Q 748 284 784 288 L 784 288 Q 748 288 712 288 Z" fill="#6F492A" />
                  <path ref={lidBotLRef} d="M 712 350 L 784 350 L 784 350 Q 748 350 712 350 Z" fill="#E8D6B7" />
                </g>
                <g clipPath={`url(#${uid}-eye-r-clip)`}>
                  <path ref={lidTopRRef} d="M 816 288 Q 852 284 888 288 L 888 288 Q 852 288 816 288 Z" fill="#6F492A" />
                  <path ref={lidBotRRef} d="M 816 350 L 888 350 L 888 350 Q 852 350 816 350 Z" fill="#E8D6B7" />
                </g>
              </g>

              {/* Layer: Brows */}
              <g id="owl-brows" data-layer="brows">
                <g ref={browLRef}>
                  <path
                    d="M 702 284 Q 738 260 784 278"
                    fill="none"
                    stroke="#52321A"
                    strokeWidth="12"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 704 280 Q 738 258 782 274"
                    fill="none"
                    stroke="#966A43"
                    strokeWidth="4"
                    strokeLinecap="round"
                    opacity="0.65"
                  />
                </g>
                <g ref={browRRef}>
                  <path
                    d="M 898 284 Q 862 260 816 278"
                    fill="none"
                    stroke="#52321A"
                    strokeWidth="12"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 896 280 Q 862 258 818 274"
                    fill="none"
                    stroke="#C89660"
                    strokeWidth="4"
                    strokeLinecap="round"
                    opacity="0.7"
                  />
                </g>
              </g>

              {/* Layer: Round Professor Glasses */}
              <g id="owl-glasses" data-layer="glasses">
                {/* Temple arms */}
                <line x1="680" y1="312" x2="710" y2="314" stroke="#B68731" strokeWidth="4.5" strokeLinecap="round" />
                <line x1="920" y1="312" x2="890" y2="314" stroke="#B68731" strokeWidth="4.5" strokeLinecap="round" />
                {/* Nose bridge */}
                <path d="M 784 314 Q 800 302 816 314" fill="none" stroke={`url(#${uid}-brass)`} strokeWidth="5.5" strokeLinecap="round" />
                {/* Left lens */}
                <circle cx="748" cy="316" r="35.5" fill="#FFFDF5" fillOpacity="0.09" stroke={`url(#${uid}-brass)`} strokeWidth="6" />
                <path d="M 728 298 L 740 288" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.38" />
                {/* Right lens */}
                <circle cx="852" cy="316" r="35.5" fill="#FFFDF5" fillOpacity="0.09" stroke={`url(#${uid}-brass)`} strokeWidth="6" />
                <path d="M 832 298 L 844 288" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.38" />
              </g>

              {/* Inner open mouth cavity behind beak halves */}
              <path ref={mouthInnerRef} d="M 788 348 Q 800 348 812 348 Z" fill="#3B1A16" opacity="0" />

              {/* Layer: Lower Beak */}
              <g ref={lowerBeakRef} id="owl-lower-beak" data-layer="lower-beak">
                <path
                  d="M 781 350 Q 800 392 819 350 Q 800 345 781 350 Z"
                  fill={`url(#${uid}-beak-bot)`}
                  stroke="#6D3E08"
                  strokeWidth="2.4"
                />
              </g>

              {/* Layer: Upper Beak */}
              <g ref={upperBeakRef} id="owl-upper-beak" data-layer="upper-beak">
                <path
                  d="M 776 348 Q 800 318 824 348 Q 800 374 776 348 Z"
                  fill={`url(#${uid}-beak-top)`}
                  stroke="#6D3E08"
                  strokeWidth="2.4"
                />
                {/* Beak ridge highlight */}
                <path d="M 800 330 L 800 358" stroke="#FFE294" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
                {/* Tiny nostrils */}
                <ellipse cx="791" cy="340" rx="2.1" ry="1.3" fill="#6D3E08" opacity="0.65" />
                <ellipse cx="809" cy="340" rx="2.1" ry="1.3" fill="#6D3E08" opacity="0.65" />
              </g>
            </g>
          </g>
        </g>

        {/* ====== 7. WOODEN PARTNER'S DESK & PROPS (IN FRONT OF OWL) ====== */}
        <g id="office-desk" filter={`url(#${uid}-soft-shadow)`}>
          {/* Desk top surface */}
          <polygon points="0,636 1600,636 1600,720 0,720" fill={`url(#${uid}-desk-top)`} />
          {/* Wood grain highlights */}
          <g stroke="#3F220F" strokeWidth="2" opacity="0.22">
            <line x1="80" y1="658" x2="1520" y2="658" />
            <line x1="160" y1="686" x2="1440" y2="686" />
            <line x1="40" y1="706" x2="1560" y2="706" />
          </g>
          {/* Desk bullnose rim */}
          <rect x="0" y="716" width="1600" height="22" fill="#462612" />
          <rect x="0" y="716" width="1600" height="4" fill="#A97449" opacity="0.55" />
          {/* Desk front cabinetry */}
          <rect x="0" y="738" width="1600" height="162" fill={`url(#${uid}-desk-front)`} />
          {/* Recessed desk panels */}
          {[90, 560, 1130].map((px, i) => (
            <rect
              key={px}
              x={px}
              y="766"
              width={i === 1 ? 480 : 380}
              height="108"
              rx="6"
              fill="#3F2312"
              stroke="#683D22"
              strokeWidth="3"
            />
          ))}

          {/* Green banker's brass lamp (Left) */}
          <g id="desk-lamp" transform="translate(278 654)">
            {/* Warm ambient glow */}
            <circle ref={lampGlowRef} cx="20" cy="-64" r="190" fill={`url(#${uid}-lamp-glow)`} opacity="0.38" />
            {/* Base */}
            <ellipse cx="0" cy="8" rx="68" ry="18" fill="#1C0E06" opacity="0.45" />
            <ellipse cx="0" cy="2" rx="62" ry="16" fill={`url(#${uid}-brass)`} stroke="#5B3B0C" strokeWidth="2" />
            {/* Stem */}
            <path d="M 0 -4 L 0 -106 Q 0 -132 24 -132" fill="none" stroke={`url(#${uid}-brass)`} strokeWidth="14" strokeLinecap="round" />
            {/* Classic emerald shade */}
            <path d="M -42 -112 Q 20 -166 90 -112 L 80 -80 Q 22 -102 -36 -80 Z" fill={`url(#${uid}-lamp-shade)`} stroke="#0B291B" strokeWidth="3" />
            {/* Soft bulb glare underneath */}
            <ellipse cx="24" cy="-84" rx="46" ry="10" fill="#FFE8A6" opacity="0.88" />
            {/* Pull chain */}
            <line x1="6" y1="-88" x2="6" y2="-48" stroke="#E8C76A" strokeWidth="2.5" />
            <circle cx="6" cy="-46" r="4.5" fill={`url(#${uid}-brass)`} />
          </g>

          {/* Stacked papers & notepad (Center-Right) */}
          <g id="desk-papers" transform="translate(970 656)">
            <polygon points="-24,24 148,18 164,46 -8,52" fill="#231209" opacity="0.4" />
            <polygon points="-20,16 146,10 158,38 -8,44" fill="#EFE4CC" stroke="#B7A384" strokeWidth="1.5" />
            <polygon points="-14,6 152,0 162,28 -4,34" fill="#FAF2E2" stroke="#C4B191" strokeWidth="1.5" />
            <g stroke="#8E795E" strokeWidth="2" opacity="0.55">
              <line x1="12" y1="12" x2="128" y2="9" />
              <line x1="16" y1="20" x2="112" y2="17" />
              <line x1="18" y1="27" x2="132" y2="24" />
            </g>
          </g>

          {/* Animated feather quill shown when Professor Owl is taking notes (`listening`) */}
          <g ref={quillRef} id="owl-quill" opacity="0">
            <g transform="translate(1015 650) rotate(-32)">
              <path d="M 0 0 Q -12 -46 6 -94 Q 32 -52 12 0 Z" fill="#F8F1E1" stroke="#C6B598" strokeWidth="2" />
              <path d="M 6 -94 L 2 24" stroke="#8C6238" strokeWidth="3.5" strokeLinecap="round" />
              <polygon points="0,20 4,20 2,34" fill="#2C1D13" />
            </g>
          </g>

          {/* Inkwell & resting quill (Right) */}
          <g id="desk-inkwell" transform="translate(1196 664)">
            <ellipse cx="0" cy="14" rx="28" ry="10" fill="#1B0E07" opacity="0.45" />
            <rect x="-22" y="-12" width="44" height="24" rx="6" fill="#26323C" stroke="#536878" strokeWidth="2" />
            <rect x="-12" y="-22" width="24" height="12" rx="3" fill={`url(#${uid}-brass)`} />
            <path d="M 4 -18 Q 34 -68 58 -92 Q 52 -48 16 -12 Z" fill="#EDE4CF" stroke="#B6A382" strokeWidth="1.5" />
          </g>

          {/* Steaming porcelain teacup (Right) */}
          <g id="desk-teacup" transform="translate(1338 668)">
            <ellipse cx="0" cy="16" rx="48" ry="13" fill="#1B0E07" opacity="0.45" />
            <ellipse cx="0" cy="10" rx="44" ry="11" fill="#F3ECE0" stroke="#BFB19C" strokeWidth="2" />
            <path d="M -28 -26 L 28 -26 L 22 10 Q 0 18 -22 10 Z" fill="#FAF4EA" stroke="#C4B6A0" strokeWidth="2" />
            <path d="M 25 -18 Q 48 -18 44 0 Q 40 8 22 4" fill="none" stroke="#FAF4EA" strokeWidth="6" />
            <ellipse cx="0" cy="-26" rx="27" ry="6" fill="#6F3C1E" />
            <g ref={steamRef} stroke="#FFF7E8" strokeWidth="3.5" fill="none" strokeLinecap="round" opacity="0.28">
              <path d="M -10 -36 Q -18 -56 -8 -74" />
              <path d="M 6 -38 Q 16 -58 6 -78" />
            </g>
          </g>

          {/* Brass desk nameplate */}
          {showNameplate && (
            <g id="desk-nameplate" transform="translate(800 694)">
              <polygon points="-148,20 148,20 132,-18 -132,-18" fill="#2A160B" stroke={`url(#${uid}-brass)`} strokeWidth="3" />
              <polygon points="-136,12 136,12 122,-11 -122,-11" fill={`url(#${uid}-brass)`} opacity="0.18" />
              <text
                x="0"
                y="7"
                textAnchor="middle"
                fill="#F5D57C"
                fontFamily="Georgia, 'Times New Roman', serif"
                fontSize="24"
                fontWeight="700"
                letterSpacing="1.6"
              >
                PROFESSOR OWL
              </text>
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}
