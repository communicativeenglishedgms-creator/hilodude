import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  getAnimalById,
  type AnimalId,
  type IdleHabit,
  type InterviewState,
  type MouthBeakShape,
} from '@/src/constants/animalCast';
import { AnimalArmsAndHandsLayer, AnimalBodyAndHeadLayer } from './AnimalCharacters';
import { OfficeBackdropLayer, OfficeDeskLayer, OfficePropsLayer } from './AnimalOffices';
import {
  clamp,
  computeResponsiveViewBox,
  computeTargetPose,
  createInitialSpringPose,
  JOINT_LIMITS,
  nextIdlePauseSeconds,
  pickNextIdleHabit,
  SIX_MOUTH_TARGETS,
  stepSpring,
} from './springRig';

export interface AnimalInterviewSceneProps {
  animalId: AnimalId;
  state?: InterviewState;
  mouthShape?: MouthBeakShape;
  forcedHabit?: IdleHabit | null;
  reducedMotion?: boolean;
  className?: string;
  compact?: boolean;
  portraitBust?: boolean;
  userAudioLevelRef?: { current: number };
  celebrateStreak?: number | null;
}

/**
 * Full-bleed layered SVG interview stage with EXACT layer order:
 *   1. chair & walls (OfficeBackdropLayer)
 *   2. body & neck (AnimalBodyAndHeadLayer)
 *   3. head & face (AnimalBodyAndHeadLayer)
 *   4. desk surface & edge (OfficeDeskLayer)
 *   5. connected arms & resting clasped hands (AnimalArmsAndHandsLayer)
 *   6. foreground props & nameplate (OfficePropsLayer)
 *
 * Uses ONE requestAnimationFrame spring-damper controller with strict joint
 * clamps, 3-8s idle pauses, and zero CSS animations.
 */
export function AnimalInterviewScene({
  animalId,
  state = 'idle',
  mouthShape = 'closed',
  forcedHabit = null,
  reducedMotion = false,
  className = '',
  compact = false,
  portraitBust = false,
  userAudioLevelRef,
  celebrateStreak = null,
}: AnimalInterviewSceneProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const profile = useMemo(() => getAnimalById(animalId), [animalId]);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewBox, setViewBox] = useState<string>(() =>
    portraitBust ? '496 106 608 588' : compact ? '460 112 680 560' : '0 0 1600 900'
  );

  // Mutable animation props stored in refs so ONE RAF loop stays alive cleanly
  const stateRef = useRef<InterviewState>(state);
  const mouthShapeRef = useRef<MouthBeakShape>(mouthShape);
  const forcedHabitRef = useRef<IdleHabit | null>(forcedHabit);
  const reducedRef = useRef<boolean>(reducedMotion);
  const habitsRef = useRef<ReadonlyArray<IdleHabit>>(profile.habits);

  useEffect(() => { stateRef.current = state; }, [state]);
  useEffect(() => { mouthShapeRef.current = mouthShape; }, [mouthShape]);
  useEffect(() => { forcedHabitRef.current = forcedHabit; }, [forcedHabit]);
  useEffect(() => { reducedRef.current = reducedMotion; }, [reducedMotion]);
  useEffect(() => { habitsRef.current = profile.habits; }, [profile.habits]);

  // SVG DOM rig refs (zero React re-renders per animation frame)
  const torsoRef = useRef<SVGGElement | null>(null);
  const headGroupRef = useRef<SVGGElement | null>(null);
  const earLRef = useRef<SVGGElement | null>(null);
  const earRRef = useRef<SVGGElement | null>(null);
  const browLRef = useRef<SVGGElement | null>(null);
  const browRRef = useRef<SVGGElement | null>(null);
  const pupilsRef = useRef<SVGGElement | null>(null);
  const lidTopLRef = useRef<SVGPathElement | null>(null);
  const lidTopRRef = useRef<SVGPathElement | null>(null);
  const lidBotLRef = useRef<SVGPathElement | null>(null);
  const lidBotRRef = useRef<SVGPathElement | null>(null);
  const armLRef = useRef<SVGGElement | null>(null);
  const armRRef = useRef<SVGGElement | null>(null);
  const glassesRef = useRef<SVGGElement | null>(null);
  const upperBeakRef = useRef<SVGGElement | null>(null);
  const lowerBeakRef = useRef<SVGGElement | null>(null);
  const mouthInnerRef = useRef<SVGPathElement | null>(null);
  const tailRef = useRef<SVGGElement | null>(null);
  const trunkRef = useRef<SVGGElement | null>(null);
  const lampGlowRef = useRef<SVGCircleElement | null>(null);
  const cupGroupRef = useRef<SVGGElement | null>(null);
  const steamRef = useRef<SVGGElement | null>(null);
  const quillRef = useRef<SVGGElement | null>(null);

  const isBird = animalId === 'hoot';

  // Responsive viewBox matching container aspect ratio
  useEffect(() => {
    if (portraitBust) {
      setViewBox('496 106 608 588');
      return;
    }
    if (compact) {
      setViewBox('460 112 680 560');
      return;
    }
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const aspect = rect.width / rect.height;
        const mode = aspect < 0.85 ? 'closeup' : 'full';
        setViewBox(computeResponsiveViewBox(rect.width, rect.height, mode));
      }
    };
    update();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [compact, portraitBust]);

  // Single 60fps spring-damper animation controller (skip loop entirely for static portraitBust cards)
  useEffect(() => {
    if (portraitBust) return;

    const pose = createInitialSpringPose();
    const mql =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let rafId = 0;
    let lastTs = 0;
    let simTime = 0;
    let tabHidden = typeof document !== 'undefined' ? document.hidden : false;

    // One idle habit at a time with 3.0s to 8.0s pauses
    let currentHabit: IdleHabit = 'breathe';
    let lastHabit: IdleHabit | null = null;
    let habitElapsed = 0;
    let habitDuration = 2.4;
    let nextHabitAt = nextIdlePauseSeconds();

    // Natural blinks
    let blinkTimer = 0;
    let blinking = false;
    let nextBlinkAt = 2.2 + Math.random() * 3.0;

    // Subtle eye glances
    let glanceX = 0;
    let glanceY = 0;
    let nextGlanceAt = 3.0 + Math.random() * 3.5;

    const onVisibility = () => {
      tabHidden = document.hidden;
      lastTs = 0;
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibility);
    }

    const applyMouth = (openAmt: number, spreadAmt: number, roundAmt: number, upperLiftAmt: number) => {
      const clampedOpen = clamp(openAmt, 0, 1.05);
      const roundNarrow = clamp(roundAmt, 0, 1) * 9;
      const spreadWiden = clamp(spreadAmt, -0.5, 1) * 9;

      if (isBird) {
        if (upperBeakRef.current) {
          upperBeakRef.current.setAttribute(
            'transform',
            `translate(0 ${(-upperLiftAmt * 11).toFixed(2)}) rotate(${(-upperLiftAmt * 7).toFixed(2)} 800 344)`
          );
        }
        if (lowerBeakRef.current) {
          const dropY = clampedOpen * 22;
          const sx = clamp(1 + spreadWiden * 0.015 - roundAmt * 0.16, 0.72, 1.18);
          lowerBeakRef.current.setAttribute(
            'transform',
            `translate(800 350) scale(${sx.toFixed(3)} 1) translate(-800 ${(-350 + dropY).toFixed(2)})`
          );
        }
        if (mouthInnerRef.current) {
          if (clampedOpen < 0.06) {
            mouthInnerRef.current.setAttribute('opacity', '0');
          } else {
            const halfW = clamp(16 + spreadWiden * 0.65 - roundNarrow * 0.85, 7, 26);
            const drop = 10 + clampedOpen * 26;
            mouthInnerRef.current.setAttribute(
              'd',
              `M ${(800 - halfW).toFixed(1)} 354 Q 800 ${(352 + drop).toFixed(1)} ${(800 + halfW).toFixed(1)} 354 Q 800 ${(350 - upperLiftAmt * 9).toFixed(1)} ${(800 - halfW).toFixed(1)} 354 Z`
            );
            mouthInnerRef.current.setAttribute('opacity', clamp(clampedOpen * 2.2, 0, 1).toFixed(2));
          }
        }
      } else {
        if (upperBeakRef.current) {
          upperBeakRef.current.setAttribute('transform', `translate(0 ${(-upperLiftAmt * 5).toFixed(2)})`);
        }
        if (lowerBeakRef.current) {
          const dropY = clampedOpen * 21;
          const sx = clamp(1 + spreadWiden * 0.02 - roundAmt * 0.24, 0.7, 1.2);
          lowerBeakRef.current.setAttribute(
            'transform',
            `translate(800 380) scale(${sx.toFixed(3)} 1) translate(-800 ${(-380 + dropY).toFixed(2)})`
          );
        }
        if (mouthInnerRef.current) {
          if (clampedOpen < 0.05) {
            mouthInnerRef.current.setAttribute('opacity', '0');
          } else {
            const halfW = clamp(20 + spreadWiden - roundNarrow, 9, 31);
            const topY = 380 - upperLiftAmt * 4;
            const botY = 382 + clampedOpen * 24 + roundAmt * 5;
            mouthInnerRef.current.setAttribute(
              'd',
              `M ${(800 - halfW).toFixed(1)} ${topY.toFixed(1)} Q 800 ${botY.toFixed(1)} ${(800 + halfW).toFixed(1)} ${topY.toFixed(1)} Q 800 ${(topY - 4 - roundAmt * 5).toFixed(1)} ${(800 - halfW).toFixed(1)} ${topY.toFixed(1)} Z`
            );
            mouthInnerRef.current.setAttribute('opacity', clamp(clampedOpen * 2.4, 0, 1).toFixed(2));
          }
        }
      }
    };

    const applyLids = (blinkVal: number, squintVal: number) => {
      const topClose = clamp(blinkVal, 0, 1);
      const botLift = clamp(squintVal * 0.48, 0, 0.68);
      const topY = 288 + topClose * 50;
      // Curved quadratic blink lid so closed/squinted eyes look soft & friendly
      const ctrlTop = topY + (1 - topClose * 0.35) * -8 + topClose * 18;

      if (lidTopLRef.current) {
        lidTopLRef.current.setAttribute('d', `M 712 284 L 784 284 L 784 ${topY.toFixed(1)} Q 748 ${ctrlTop.toFixed(1)} 712 ${topY.toFixed(1)} Z`);
      }
      if (lidTopRRef.current) {
        lidTopRRef.current.setAttribute('d', `M 816 284 L 888 284 L 888 ${topY.toFixed(1)} Q 852 ${ctrlTop.toFixed(1)} 816 ${topY.toFixed(1)} Z`);
      }
      const botY = 350 - botLift * 28;
      const botCtrl = botY - botLift * 18;
      if (lidBotLRef.current) {
        lidBotLRef.current.setAttribute('d', `M 712 350 L 784 350 L 784 ${botY.toFixed(1)} Q 748 ${botCtrl.toFixed(1)} 712 ${botY.toFixed(1)} Z`);
      }
      if (lidBotRRef.current) {
        lidBotRRef.current.setAttribute('d', `M 816 350 L 888 350 L 888 ${botY.toFixed(1)} Q 852 ${botCtrl.toFixed(1)} 816 ${botY.toFixed(1)} Z`);
      }
    };

    const tick = (ts: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (tabHidden) return;

      const dt = lastTs === 0 ? 0.016 : Math.min(0.033, (ts - lastTs) / 1000);
      lastTs = ts;
      simTime += dt;

      const isReduced = reducedRef.current || Boolean(mql?.matches);
      const st = stateRef.current;
      const mShape = mouthShapeRef.current;
      const mTarget = SIX_MOUTH_TARGETS[mShape] || SIX_MOUTH_TARGETS.closed;
      const isVoiced = mShape !== 'closed';

      const mOpen = stepSpring(pose.mouthOpen, mTarget.open, mShape === 'closed' ? 420 : 320, mShape === 'closed' ? 36 : 26, dt);
      const mSpread = stepSpring(pose.mouthSpread, mTarget.spread, 280, 25, dt);
      const mRound = stepSpring(pose.mouthRound, mTarget.round, 280, 25, dt);
      const mUpper = stepSpring(pose.upperLift, mTarget.upperLift, 300, 26, dt);
      applyMouth(mOpen, mSpread, mRound, mUpper);

      if (isReduced) {
        applyLids(0, st === 'happy' || st === 'encouraging' ? 0.45 : 0);
        if (torsoRef.current) torsoRef.current.setAttribute('transform', 'translate(0 0)');
        if (headGroupRef.current) headGroupRef.current.setAttribute('transform', 'translate(0 0)');
        if (armLRef.current) armLRef.current.setAttribute('transform', 'translate(0 0)');
        if (armRRef.current) armRRef.current.setAttribute('transform', 'translate(0 0)');
        if (cupGroupRef.current) cupGroupRef.current.setAttribute('transform', 'translate(0 0)');
        if (quillRef.current) quillRef.current.setAttribute('opacity', st === 'listening' ? '0.9' : '0');
        return;
      }

      if (!blinking && simTime >= nextBlinkAt) {
        blinking = true;
        blinkTimer = 0;
        nextBlinkAt = simTime + (Math.random() < 0.18 ? 0.35 : 2.6 + Math.random() * 4.0);
      }
      let blinkTarget = 0;
      if (blinking) {
        blinkTimer += dt;
        if (blinkTimer >= 0.16) {
          blinking = false;
        } else {
          blinkTarget = Math.sin((blinkTimer / 0.16) * Math.PI);
        }
      }

      if (st === 'idle' && simTime >= nextGlanceAt) {
        const centerBias = Math.random() < 0.6;
        glanceX = centerBias ? 0 : (Math.random() - 0.5) * 10;
        glanceY = centerBias ? 0 : (Math.random() - 0.5) * 4.5;
        nextGlanceAt = simTime + 2.4 + Math.random() * 3.8;
      }

      // Single idle habit with strict 3-8s pause between habits
      const forced = forcedHabitRef.current;
      let activeHabit: IdleHabit = 'breathe';
      let habitProgress = 0;

      if (forced) {
        activeHabit = forced;
        habitProgress = 0.5 + 0.35 * Math.sin(simTime * 2.1);
        if (forced === 'glance') {
          glanceX = Math.sin(simTime * 1.8) * 7;
          glanceY = Math.cos(simTime * 1.2) * 3;
        }
      } else if (st === 'idle') {
        if (currentHabit === 'breathe') {
          if (simTime >= nextHabitAt) {
            currentHabit = pickNextIdleHabit(habitsRef.current, lastHabit);
            lastHabit = currentHabit;
            habitElapsed = 0;
            habitDuration =
              currentHabit === 'adjust_glasses' || currentHabit === 'sip_tea'
                ? 2.4
                : currentHabit === 'ruffle'
                  ? 1.5
                  : currentHabit === 'write'
                    ? 2.6
                    : 2.0;
          }
        } else {
          habitElapsed += dt;
          if (habitElapsed >= habitDuration) {
            currentHabit = 'breathe';
            habitElapsed = 0;
            nextHabitAt = simTime + nextIdlePauseSeconds();
          } else {
            activeHabit = currentHabit;
            habitProgress = habitElapsed / habitDuration;
          }
        }
      } else {
        currentHabit = 'breathe';
        habitElapsed = 0;
      }

      const target = computeTargetPose({
        state: st,
        habit: activeHabit,
        habitProgress,
        t: simTime,
        isVoiced,
        mouthOpenAmt: mOpen,
        glanceX,
        glanceY,
        userAudioLevel: userAudioLevelRef?.current ?? 0,
      });

      const bY = clamp(stepSpring(pose.breathY, target.breathY, 72, 13, dt), -8, 8);
      const bSy = clamp(stepSpring(pose.bodyScaleY, target.bodyScaleY, 68, 12, dt), JOINT_LIMITS.bodyScaleY[0], JOINT_LIMITS.bodyScaleY[1]);
      const bLean = clamp(stepSpring(pose.bodyLean, target.bodyLean, 65, 13, dt), JOINT_LIMITS.bodyLean[0], JOINT_LIMITS.bodyLean[1]);
      const hX = clamp(stepSpring(pose.headX, target.headX, 90, 14, dt), JOINT_LIMITS.headX[0], JOINT_LIMITS.headX[1]);
      const hY = clamp(stepSpring(pose.headY, target.headY, 95, 14, dt), JOINT_LIMITS.headY[0], JOINT_LIMITS.headY[1]);
      const hRot = clamp(stepSpring(pose.headRot, target.headRot, 85, 13, dt), JOINT_LIMITS.headRot[0], JOINT_LIMITS.headRot[1]);
      const eL = clamp(stepSpring(pose.earL, target.earL, 120, 14, dt), JOINT_LIMITS.earRot[0], JOINT_LIMITS.earRot[1]);
      const eR = clamp(stepSpring(pose.earR, target.earR, 120, 14, dt), JOINT_LIMITS.earRot[0], JOINT_LIMITS.earRot[1]);
      const brL = stepSpring(pose.browL, target.browL, 125, 15, dt);
      const brR = stepSpring(pose.browR, target.browR, 125, 15, dt);
      const brTL = stepSpring(pose.browTiltL, target.browTiltL, 120, 15, dt);
      const brTR = stepSpring(pose.browTiltR, target.browTiltR, 120, 15, dt);
      const eyeX = clamp(stepSpring(pose.eyeX, target.eyeX, 170, 18, dt), JOINT_LIMITS.eyeX[0], JOINT_LIMITS.eyeX[1]);
      const eyeY = clamp(stepSpring(pose.eyeY, target.eyeY, 170, 18, dt), JOINT_LIMITS.eyeY[0], JOINT_LIMITS.eyeY[1]);
      const blinkVal = stepSpring(pose.blink, blinkTarget, 420, 28, dt);
      const squintVal = stepSpring(pose.happySquint, target.happySquint, 110, 16, dt);
      const aLR = clamp(stepSpring(pose.armLRot, target.armLRot, 92, 14, dt), JOINT_LIMITS.armLRot[0], JOINT_LIMITS.armLRot[1]);
      const aLY = clamp(stepSpring(pose.armLY, target.armLY, 92, 14, dt), JOINT_LIMITS.armY[0], JOINT_LIMITS.armY[1]);
      const aRR = clamp(stepSpring(pose.armRRot, target.armRRot, 92, 14, dt), JOINT_LIMITS.armRRot[0], JOINT_LIMITS.armRRot[1]);
      const aRY = clamp(stepSpring(pose.armRY, target.armRY, 92, 14, dt), JOINT_LIMITS.armY[0], JOINT_LIMITS.armY[1]);
      const gY = clamp(stepSpring(pose.glassesY, target.glassesY, 150, 16, dt), JOINT_LIMITS.glassesY[0], JOINT_LIMITS.glassesY[1]);
      const cupLift = clamp(stepSpring(pose.cupLift, target.cupLift, 90, 14, dt), 0, 0.7);
      const ruffle = clamp(stepSpring(pose.ruffle, target.ruffle, 180, 18, dt), 0, 1);
      const tailW = clamp(stepSpring(pose.tailWag, target.tailWag, 125, 14, dt), JOINT_LIMITS.tailWag[0], JOINT_LIMITS.tailWag[1]);
      const trunkR = clamp(stepSpring(pose.trunkRot, target.trunkRot, 85, 13, dt), JOINT_LIMITS.trunkRot[0], JOINT_LIMITS.trunkRot[1]);

      if (torsoRef.current) {
        const rx = ruffle * Math.sin(simTime * 30) * 2.5;
        torsoRef.current.setAttribute(
          'transform',
          `translate(${rx.toFixed(2)} ${bY.toFixed(2)}) rotate(${bLean.toFixed(2)} 800 660) translate(800 660) scale(${(1 + ruffle * 0.016).toFixed(4)} ${bSy.toFixed(4)}) translate(-800 -660)`
        );
      }
      if (headGroupRef.current) {
        headGroupRef.current.setAttribute(
          'transform',
          `translate(${hX.toFixed(2)} ${hY.toFixed(2)}) rotate(${hRot.toFixed(2)} 800 444)`
        );
      }
      if (earLRef.current) earLRef.current.setAttribute('transform', `rotate(${eL.toFixed(2)} 708 232)`);
      if (earRRef.current) earRRef.current.setAttribute('transform', `rotate(${eR.toFixed(2)} 892 232)`);
      if (browLRef.current) browLRef.current.setAttribute('transform', `translate(0 ${brL.toFixed(2)}) rotate(${brTL.toFixed(2)} 748 274)`);
      if (browRRef.current) browRRef.current.setAttribute('transform', `translate(0 ${brR.toFixed(2)}) rotate(${brTR.toFixed(2)} 852 274)`);
      if (pupilsRef.current) pupilsRef.current.setAttribute('transform', `translate(${eyeX.toFixed(2)} ${eyeY.toFixed(2)})`);
      applyLids(blinkVal, squintVal);

      // Arms pivot strictly from shoulder sockets (696, 482) and (904, 482)
      if (armLRef.current) {
        armLRef.current.setAttribute('transform', `translate(0 ${(bY * 0.45 + aLY).toFixed(2)}) rotate(${aLR.toFixed(2)} 696 482)`);
      }
      if (armRRef.current) {
        armRRef.current.setAttribute('transform', `translate(0 ${(bY * 0.45 + aRY).toFixed(2)}) rotate(${aRR.toFixed(2)} 904 482)`);
      }
      if (glassesRef.current) glassesRef.current.setAttribute('transform', `translate(0 ${gY.toFixed(2)})`);
      if (tailRef.current) tailRef.current.setAttribute('transform', `rotate(${tailW.toFixed(2)} 912 576)`);
      if (trunkRef.current) trunkRef.current.setAttribute('transform', `rotate(${trunkR.toFixed(2)} 800 366)`);
      if (cupGroupRef.current) {
        // Coordinated gentle lift near the desk edge so the cup never teleports across the scene
        cupGroupRef.current.setAttribute(
          'transform',
          `translate(${(-cupLift * 54).toFixed(1)} ${(-cupLift * 36).toFixed(1)}) rotate(${(-cupLift * 8).toFixed(2)} 1306 670)`
        );
      }
      if (steamRef.current) {
        const lift = (simTime * 14) % 24;
        steamRef.current.setAttribute('transform', `translate(${(Math.sin(simTime * 1.4) * 3).toFixed(1)} ${(-lift).toFixed(1)})`);
        steamRef.current.setAttribute('opacity', (0.14 + Math.sin(simTime * 1.6) * 0.08).toFixed(2));
      }
      if (lampGlowRef.current) {
        lampGlowRef.current.setAttribute('opacity', (0.34 + Math.sin(simTime * 1.2) * 0.04).toFixed(2));
      }
      if (quillRef.current) {
        if (target.showQuill) {
          const qx = Math.sin(simTime * 6.5) * 10;
          const qy = Math.cos(simTime * 13) * 2.5;
          quillRef.current.setAttribute('opacity', '1');
          quillRef.current.setAttribute('transform', `translate(${qx.toFixed(1)} ${qy.toFixed(1)})`);
        } else {
          quillRef.current.setAttribute('opacity', '0');
        }
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibility);
      }
    };
  }, [animalId, compact, isBird, portraitBust, userAudioLevelRef]);

  const charRefs = useMemo(
    () => ({
      torsoRef,
      headGroupRef,
      earLRef,
      earRRef,
      browLRef,
      browRRef,
      pupilsRef,
      lidTopLRef,
      lidTopRRef,
      lidBotLRef,
      lidBotRRef,
      armLRef,
      armRRef,
      glassesRef,
      upperBeakRef,
      lowerBeakRef,
      mouthInnerRef,
      tailRef,
      trunkRef,
    }),
    []
  );

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden select-none bg-[#231812] ${className}`}
      role="img"
      aria-label={`${profile.name}, ${profile.species}`}
    >
      <svg
        viewBox={viewBox}
        preserveAspectRatio={portraitBust ? 'xMidYMid meet' : 'xMidYMid slice'}
        className="w-full h-full block"
      >
        {/* 1. Chair & Office Walls */}
        <OfficeBackdropLayer animalId={animalId} uid={uid} />
        {/* 2 & 3. Connected Body, Neck & Head */}
        <AnimalBodyAndHeadLayer animalId={animalId} uid={uid} refs={charRefs} expression={portraitBust ? 'idle' : state} />
        {/* 4. Desk Surface & Edge */}
        <OfficeDeskLayer animalId={animalId} uid={uid} />
        {/* 5. Connected Arms & Resting Hands in front of Desk Edge */}
        <AnimalArmsAndHandsLayer animalId={animalId} refs={charRefs} />
        {/* 6. Foreground Desk Props & Nameplate */}
        <OfficePropsLayer
          animalId={animalId}
          name={profile.name}
          uid={uid}
          lampGlowRef={lampGlowRef}
          cupGroupRef={cupGroupRef}
          steamRef={steamRef}
          quillRef={quillRef}
        />

        {/* 7. Crisp original anime expression & achievement FX (transform + opacity only, no glow/blur) */}
        {!portraitBust && !reducedMotion && (
          <g pointerEvents="none" aria-hidden="true">
            {(state === 'happy' || Boolean(celebrateStreak)) && (
              <g>
                {/* Brief radiating speed lines along outer frame edges */}
                <g className="anime-line-burst" stroke="#FFF4C8" strokeWidth="3.5" strokeLinecap="round" opacity="0.55">
                  <line x1="250" y1="120" x2="430" y2="210" />
                  <line x1="1350" y1="120" x2="1170" y2="210" />
                  <line x1="190" y1="280" x2="410" y2="310" />
                  <line x1="1410" y1="280" x2="1190" y2="310" />
                  <line x1="260" y1="450" x2="450" y2="410" />
                  <line x1="1340" y1="450" x2="1150" y2="410" />
                </g>
                {/* Crisp 4-point sparkles */}
                <g className="anime-sparkle" fill="#FFE79A">
                  <path d="M 610 210 L 615 225 L 630 230 L 615 235 L 610 250 L 605 235 L 590 230 L 605 225 Z" />
                  <path d="M 992 190 L 997 205 L 1012 210 L 997 215 L 992 230 L 987 215 L 972 210 L 987 205 Z" />
                </g>
                <g className="anime-sparkle anime-sparkle-delay" fill="#FFFDF0">
                  <path d="M 556 306 L 560 317 L 571 321 L 560 325 L 556 336 L 552 325 L 541 321 L 552 317 Z" />
                  <path d="M 1038 292 L 1042 303 L 1053 307 L 1042 311 L 1038 322 L 1034 311 L 1023 307 L 1034 303 Z" />
                </g>
              </g>
            )}

            {state === 'surprised' && (
              <g className="anime-pop" transform="translate(966 196)">
                <line x1="0" y1="20" x2="22" y2="-16" stroke="#FFE38A" strokeWidth="6" strokeLinecap="round" />
                <line x1="28" y1="30" x2="62" y2="6" stroke="#FFE38A" strokeWidth="5.5" strokeLinecap="round" />
                <line x1="36" y1="54" x2="72" y2="48" stroke="#FFF4C8" strokeWidth="4.5" strokeLinecap="round" />
                <circle cx="-10" cy="6" r="4.5" fill="#FFE38A" />
              </g>
            )}

            {state === 'thinking' && (
              <g transform="translate(954 198)" fill="#F7ECD6" stroke="#5A3F2B" strokeWidth="2.5">
                <circle cx="0" cy="46" r="7" className="anime-dot anime-dot-1" />
                <circle cx="24" cy="24" r="10.5" className="anime-dot anime-dot-2" />
                <circle cx="54" cy="-2" r="14" className="anime-dot anime-dot-3" />
              </g>
            )}

            {state === 'listening' && (
              <g transform="translate(944 268)" fill="none" stroke="#9FE6C3" strokeWidth="4.5" strokeLinecap="round">
                <path d="M 8 18 Q 22 42 8 66" className="anime-listen-arc anime-listen-arc-1" />
                <path d="M 28 6 Q 48 42 28 78" className="anime-listen-arc anime-listen-arc-2" />
              </g>
            )}

            {state === 'encouraging' && (
              <g className="anime-sparkle" fill="#FFD39E">
                <path d="M 604 268 L 608 278 L 618 282 L 608 286 L 604 296 L 600 286 L 590 282 L 600 278 Z" />
                <path d="M 996 268 L 1000 278 L 1010 282 L 1000 286 L 996 296 L 992 286 L 982 282 L 992 278 Z" />
              </g>
            )}
          </g>
        )}
      </svg>

      {!portraitBust && Boolean(celebrateStreak) && (
        <div
          role="status"
          aria-live="polite"
          className={`pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-xl bg-[#2B1F14]/95 border border-amber-400/80 text-amber-200 text-xs sm:text-sm font-bold tracking-wide flex items-center gap-1.5 shadow-md ${
            reducedMotion ? '' : 'streak-banner-in'
          }`}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" className="text-amber-300 shrink-0" fill="currentColor">
            <path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2L12 2z" />
          </svg>
          <span>{celebrateStreak} great answers in a row</span>
        </div>
      )}
    </div>
  );
}
