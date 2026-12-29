import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  getAnimalById,
  type AnimalId,
  type IdleHabit,
  type InterviewState,
  type MouthBeakShape,
} from '@/src/constants/animalCast';
import { AnimalCharacterSvg } from './AnimalCharacters';
import { OfficeBackdropLayer, OfficeDeskLayer } from './AnimalOffices';
import {
  computeResponsiveViewBox,
  computeTargetPose,
  createInitialSpringPose,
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
}

/**
 * Full-bleed layered SVG interview stage with a single 60fps spring-damper
 * animation controller. Mutates SVG DOM refs directly so frames never trigger
 * React re-renders. Uses ResizeObserver + extended office walls so there are
 * zero side bars and zero face/desk cropping from 320px to 1920px.
 */
export function AnimalInterviewScene({
  animalId,
  state = 'idle',
  mouthShape = 'closed',
  forcedHabit = null,
  reducedMotion = false,
  className = '',
  compact = false,
}: AnimalInterviewSceneProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const profile = useMemo(() => getAnimalById(animalId), [animalId]);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewBox, setViewBox] = useState<string>(() => (compact ? '220 90 1160 660' : '0 0 1600 900'));

  // Mutable animation props stored in refs so the 60fps RAF loop stays allocated once
  const stateRef = useRef<InterviewState>(state);
  const mouthShapeRef = useRef<MouthBeakShape>(mouthShape);
  const forcedHabitRef = useRef<IdleHabit | null>(forcedHabit);
  const reducedRef = useRef<boolean>(reducedMotion);
  const habitsRef = useRef<ReadonlyArray<IdleHabit>>(profile.habits);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  useEffect(() => {
    mouthShapeRef.current = mouthShape;
  }, [mouthShape]);
  useEffect(() => {
    forcedHabitRef.current = forcedHabit;
  }, [forcedHabit]);
  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);
  useEffect(() => {
    habitsRef.current = profile.habits;
  }, [profile.habits]);

  // SVG DOM rig refs (zero React renders per frame)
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
  const wingLRef = useRef<SVGGElement | null>(null);
  const wingRRef = useRef<SVGGElement | null>(null);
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

  // ResizeObserver keeps walls full-bleed with zero side bars and face/desk uncropped
  useEffect(() => {
    if (compact) {
      setViewBox('220 80 1160 660');
      return;
    }
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewBox(computeResponsiveViewBox(rect.width, rect.height));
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
  }, [compact]);

  // Single 60fps spring-damper animation controller
  useEffect(() => {
    const pose = createInitialSpringPose();
    const mql =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let rafId = 0;
    let lastTs = 0;
    let simTime = Math.random() * 12; // desync mini previews
    let tabHidden = typeof document !== 'undefined' ? document.hidden : false;

    // Random non-looping idle habit scheduler
    let currentHabit: IdleHabit = 'breathe';
    let lastHabit: IdleHabit | null = null;
    let habitElapsed = 0;
    let habitDuration = 2.6;
    let nextHabitAt = simTime + (compact ? 1.8 + Math.random() * 2.5 : 2.8 + Math.random() * 3.4);

    // Random natural blink scheduler
    let blinkTimer = 0;
    let blinking = false;
    let nextBlinkAt = simTime + 1.8 + Math.random() * 2.8;

    // Random eye glance scheduler
    let glanceX = 0;
    let glanceY = 0;
    let nextGlanceAt = simTime + 2.2 + Math.random() * 3.2;

    const onVisibility = () => {
      tabHidden = document.hidden;
      lastTs = 0; // avoid large dt spike on tab return
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibility);
    }

    const applyMouth = (openAmt: number, spreadAmt: number, roundAmt: number, upperLiftAmt: number) => {
      const clampedOpen = Math.max(0, Math.min(1.05, openAmt));
      const roundNarrow = Math.max(0, roundAmt) * 9;
      const spreadWiden = spreadAmt * 9;

      if (isBird) {
        if (upperBeakRef.current) {
          upperBeakRef.current.setAttribute(
            'transform',
            `translate(0 ${(-upperLiftAmt * 12).toFixed(2)}) rotate(${(-upperLiftAmt * 7.5).toFixed(2)} 800 344)`
          );
        }
        if (lowerBeakRef.current) {
          const dropY = clampedOpen * 23;
          const sx = Math.max(0.7, 1 + spreadWiden * 0.015 - roundAmt * 0.16);
          lowerBeakRef.current.setAttribute(
            'transform',
            `translate(800 350) scale(${sx.toFixed(3)} 1) translate(-800 ${(-350 + dropY).toFixed(2)})`
          );
        }
        if (mouthInnerRef.current) {
          if (clampedOpen < 0.06) {
            mouthInnerRef.current.setAttribute('opacity', '0');
          } else {
            const halfW = Math.max(7, 16 + spreadWiden * 0.65 - roundNarrow * 0.85);
            const drop = 10 + clampedOpen * 28;
            mouthInnerRef.current.setAttribute(
              'd',
              `M ${(800 - halfW).toFixed(1)} 354 Q 800 ${(352 + drop).toFixed(1)} ${(800 + halfW).toFixed(1)} 354 Q 800 ${(350 - upperLiftAmt * 10).toFixed(1)} ${(800 - halfW).toFixed(1)} 354 Z`
            );
            mouthInnerRef.current.setAttribute('opacity', Math.min(1, clampedOpen * 2.2).toFixed(2));
          }
        }
      } else {
        // Mammal jaw / snout / smile
        if (upperBeakRef.current) {
          upperBeakRef.current.setAttribute(
            'transform',
            `translate(0 ${(-upperLiftAmt * 5.5).toFixed(2)})`
          );
        }
        if (lowerBeakRef.current) {
          const dropY = clampedOpen * 22;
          const sx = Math.max(0.68, 1 + spreadWiden * 0.02 - roundAmt * 0.24);
          lowerBeakRef.current.setAttribute(
            'transform',
            `translate(800 380) scale(${sx.toFixed(3)} 1) translate(-800 ${(-380 + dropY).toFixed(2)})`
          );
        }
        if (mouthInnerRef.current) {
          if (clampedOpen < 0.05) {
            mouthInnerRef.current.setAttribute('opacity', '0');
          } else {
            const halfW = Math.max(9, 20 + spreadWiden - roundNarrow);
            const topY = 380 - upperLiftAmt * 4;
            const botY = 382 + clampedOpen * 26 + roundAmt * 6;
            mouthInnerRef.current.setAttribute(
              'd',
              `M ${(800 - halfW).toFixed(1)} ${topY.toFixed(1)} Q 800 ${(botY).toFixed(1)} ${(800 + halfW).toFixed(1)} ${topY.toFixed(1)} Q 800 ${(topY - 4 - roundAmt * 6).toFixed(1)} ${(800 - halfW).toFixed(1)} ${topY.toFixed(1)} Z`
            );
            mouthInnerRef.current.setAttribute('opacity', Math.min(1, clampedOpen * 2.4).toFixed(2));
          }
        }
      }
    };

    const applyLids = (blinkVal: number, squintVal: number) => {
      const topClose = Math.max(0, Math.min(1, blinkVal));
      const botLift = Math.max(0, Math.min(0.65, squintVal * 0.45));
      const topYL = 288 + topClose * 54;
      const topYR = 288 + topClose * 54;
      const ctrlTop = Math.max(284, topYL - 4 + topClose * 10);

      if (lidTopLRef.current) {
        lidTopLRef.current.setAttribute('d', `M 712 284 L 784 284 L 784 ${topYL.toFixed(1)} Q 748 ${ctrlTop.toFixed(1)} 712 ${topYL.toFixed(1)} Z`);
      }
      if (lidTopRRef.current) {
        lidTopRRef.current.setAttribute('d', `M 816 284 L 888 284 L 888 ${topYR.toFixed(1)} Q 852 ${ctrlTop.toFixed(1)} 816 ${topYR.toFixed(1)} Z`);
      }
      const botY = 350 - botLift * 30;
      const botCtrl = botY - botLift * 14;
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

      // Fast, snappy spring for audio-driven mouth shapes (zero sluggish lag, closes fast on silence)
      const mouthStiff = mShape === 'closed' ? 420 : 320;
      const mouthDamp = mShape === 'closed' ? 36 : 26;
      const mOpen = stepSpring(pose.mouthOpen, mTarget.open, mouthStiff, mouthDamp, dt);
      const mSpread = stepSpring(pose.mouthSpread, mTarget.spread, 280, 25, dt);
      const mRound = stepSpring(pose.mouthRound, mTarget.round, 280, 25, dt);
      const mUpper = stepSpring(pose.upperLift, mTarget.upperLift, 300, 26, dt);
      applyMouth(mOpen, mSpread, mRound, mUpper);

      if (isReduced) {
        // Gentle static pose with accurate mouth sync and calm breathing disabled
        applyLids(0, st === 'happy' || st === 'encouraging' ? 0.45 : 0);
        if (torsoRef.current) torsoRef.current.setAttribute('transform', 'translate(0 0)');
        if (headGroupRef.current) headGroupRef.current.setAttribute('transform', 'translate(0 0)');
        if (cupGroupRef.current) cupGroupRef.current.setAttribute('transform', 'translate(0 0)');
        if (quillRef.current) quillRef.current.setAttribute('opacity', st === 'listening' ? '0.9' : '0');
        return;
      }

      // Natural blinking
      if (!blinking && simTime >= nextBlinkAt) {
        blinking = true;
        blinkTimer = 0;
        nextBlinkAt = simTime + (Math.random() < 0.2 ? 0.35 : 2.3 + Math.random() * 3.8);
      }
      let blinkTarget = 0;
      if (blinking) {
        blinkTimer += dt;
        const dur = 0.16;
        if (blinkTimer >= dur) {
          blinking = false;
        } else {
          blinkTarget = Math.sin((blinkTimer / dur) * Math.PI);
        }
      }

      // Random eye glances while idle
      if (st === 'idle' && simTime >= nextGlanceAt) {
        const centerBias = Math.random() < 0.55;
        glanceX = centerBias ? 0 : (Math.random() - 0.5) * 11;
        glanceY = centerBias ? 0 : (Math.random() - 0.5) * 5;
        nextGlanceAt = simTime + 1.8 + Math.random() * 3.5;
      }

      // Forced habit (Admin preview) or random non-looping idle habit
      const forced = forcedHabitRef.current;
      let activeHabit: IdleHabit = 'breathe';
      let habitProgress = 0;

      if (forced) {
        activeHabit = forced;
        habitProgress = 0.5 + 0.35 * Math.sin(simTime * 2.2);
        if (forced === 'glance') {
          glanceX = Math.sin(simTime * 1.9) * 8;
          glanceY = Math.cos(simTime * 1.3) * 3;
        }
      } else if (st === 'idle') {
        if (currentHabit === 'breathe') {
          if (simTime >= nextHabitAt) {
            currentHabit = pickNextIdleHabit(habitsRef.current, lastHabit);
            lastHabit = currentHabit;
            habitElapsed = 0;
            habitDuration =
              currentHabit === 'adjust_glasses' || currentHabit === 'sip_tea'
                ? 2.8
                : currentHabit === 'ruffle'
                  ? 1.65
                  : currentHabit === 'write'
                    ? 3.1
                    : 2.3;
          }
        } else {
          habitElapsed += dt;
          if (habitElapsed >= habitDuration) {
            currentHabit = 'breathe';
            habitElapsed = 0;
            nextHabitAt = simTime + (compact ? 2.4 + Math.random() * 3.2 : 3.2 + Math.random() * 4.5);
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
      });

      // Step every spring channel cleanly from current value (no snaps!)
      const bY = stepSpring(pose.breathY, target.breathY, 72, 13, dt);
      const bSy = stepSpring(pose.bodyScaleY, target.bodyScaleY, 68, 12, dt);
      const bLean = stepSpring(pose.bodyLean, target.bodyLean, 65, 13, dt);
      const hX = stepSpring(pose.headX, target.headX, 90, 14, dt);
      const hY = stepSpring(pose.headY, target.headY, 95, 14, dt);
      const hRot = stepSpring(pose.headRot, target.headRot, 85, 13, dt);
      const eL = stepSpring(pose.earL, target.earL, 120, 14, dt);
      const eR = stepSpring(pose.earR, target.earR, 120, 14, dt);
      const brL = stepSpring(pose.browL, target.browL, 125, 15, dt);
      const brR = stepSpring(pose.browR, target.browR, 125, 15, dt);
      const brTL = stepSpring(pose.browTiltL, target.browTiltL, 120, 15, dt);
      const brTR = stepSpring(pose.browTiltR, target.browTiltR, 120, 15, dt);
      const eyeX = stepSpring(pose.eyeX, target.eyeX, 170, 18, dt);
      const eyeY = stepSpring(pose.eyeY, target.eyeY, 170, 18, dt);
      const blinkVal = stepSpring(pose.blink, blinkTarget, 420, 28, dt);
      const squintVal = stepSpring(pose.happySquint, target.happySquint, 110, 16, dt);
      const wLR = stepSpring(pose.wingLRot, target.wingLRot, 92, 13, dt);
      const wLY = stepSpring(pose.wingLY, target.wingLY, 92, 13, dt);
      const wRR = stepSpring(pose.wingRRot, target.wingRRot, 92, 13, dt);
      const wRY = stepSpring(pose.wingRY, target.wingRY, 92, 13, dt);
      const gY = stepSpring(pose.glassesY, target.glassesY, 150, 16, dt);
      const cupLift = stepSpring(pose.cupLift, target.cupLift, 90, 14, dt);
      const ruffle = stepSpring(pose.ruffle, target.ruffle, 180, 18, dt);
      const tailW = stepSpring(pose.tailWag, target.tailWag, 125, 14, dt);
      const trunkR = stepSpring(pose.trunkRot, target.trunkRot, 85, 13, dt);

      // Apply transforms to SVG DOM refs
      if (torsoRef.current) {
        const rx = ruffle * Math.sin(simTime * 34) * 3.5;
        torsoRef.current.setAttribute(
          'transform',
          `translate(${rx.toFixed(2)} ${bY.toFixed(2)}) rotate(${bLean.toFixed(2)} 800 640) translate(800 640) scale(${(1 + ruffle * 0.025).toFixed(4)} ${bSy.toFixed(4)}) translate(-800 -640)`
        );
      }
      if (headGroupRef.current) {
        headGroupRef.current.setAttribute(
          'transform',
          `translate(${hX.toFixed(2)} ${hY.toFixed(2)}) rotate(${hRot.toFixed(2)} 800 426)`
        );
      }
      if (earLRef.current) {
        earLRef.current.setAttribute('transform', `rotate(${eL.toFixed(2)} 708 232)`);
      }
      if (earRRef.current) {
        earRRef.current.setAttribute('transform', `rotate(${eR.toFixed(2)} 892 232)`);
      }
      if (browLRef.current) {
        browLRef.current.setAttribute('transform', `translate(0 ${brL.toFixed(2)}) rotate(${brTL.toFixed(2)} 748 274)`);
      }
      if (browRRef.current) {
        browRRef.current.setAttribute('transform', `translate(0 ${brR.toFixed(2)}) rotate(${brTR.toFixed(2)} 852 274)`);
      }
      if (pupilsRef.current) {
        pupilsRef.current.setAttribute('transform', `translate(${eyeX.toFixed(2)} ${eyeY.toFixed(2)})`);
      }
      applyLids(blinkVal, squintVal);

      if (wingLRef.current) {
        wingLRef.current.setAttribute('transform', `translate(0 ${wLY.toFixed(2)}) rotate(${wLR.toFixed(2)} 682 468)`);
      }
      if (wingRRef.current) {
        wingRRef.current.setAttribute('transform', `translate(0 ${wRY.toFixed(2)}) rotate(${wRR.toFixed(2)} 918 468)`);
      }
      if (glassesRef.current) {
        glassesRef.current.setAttribute('transform', `translate(0 ${gY.toFixed(2)})`);
      }
      if (tailRef.current) {
        tailRef.current.setAttribute('transform', `rotate(${tailW.toFixed(2)} 910 578)`);
      }
      if (trunkRef.current) {
        trunkRef.current.setAttribute('transform', `rotate(${trunkR.toFixed(2)} 800 364)`);
      }
      if (cupGroupRef.current) {
        // Lift cup cleanly toward character during sip_tea
        const cx = -cupLift * 365;
        const cy = -cupLift * 245;
        const cr = -cupLift * 14;
        cupGroupRef.current.setAttribute(
          'transform',
          `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${cr.toFixed(2)} 1288 668)`
        );
      }
      if (steamRef.current) {
        const lift = (simTime * 14) % 24;
        steamRef.current.setAttribute('transform', `translate(${(Math.sin(simTime * 1.4) * 3).toFixed(1)} ${(-lift).toFixed(1)})`);
        steamRef.current.setAttribute('opacity', (0.14 + Math.sin(simTime * 1.6) * 0.1).toFixed(2));
      }
      if (lampGlowRef.current) {
        lampGlowRef.current.setAttribute('opacity', (0.36 + Math.sin(simTime * 1.3) * 0.05).toFixed(2));
      }
      if (quillRef.current) {
        if (target.showQuill) {
          const qx = Math.sin(simTime * 7.2) * 14;
          const qy = Math.cos(simTime * 14.4) * 3;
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
  }, [animalId, compact, isBird]);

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
      wingLRef,
      wingRRef,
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
      aria-label={`${profile.name}, ${profile.species}, in ${profile.officeName}`}
    >
      <svg
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
      >
        <OfficeBackdropLayer animalId={animalId} uid={uid} />
        <AnimalCharacterSvg animalId={animalId} uid={uid} refs={charRefs} />
        <OfficeDeskLayer
          animalId={animalId}
          name={profile.name}
          uid={uid}
          lampGlowRef={lampGlowRef}
          cupGroupRef={cupGroupRef}
          steamRef={steamRef}
          quillRef={quillRef}
        />
      </svg>
    </div>
  );
}
