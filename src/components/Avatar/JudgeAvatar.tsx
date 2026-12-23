import { useEffect, useMemo, useRef, useState } from 'react';
import type { AvatarActivity, AvatarEmotion, JudgeId, Viseme } from '@/src/types';
import {
  JUDGE_SPECS,
  RIG_VIEWBOX_HEIGHT,
  RIG_VIEWBOX_WIDTH,
  getJudgeArtUrl,
  type JudgeRigSpec,
} from './judgeRigData';
import {
  JudgeRigEngine,
  createInitialJudgePose,
  type EngineDebugOverride,
  type EngineTelemetry,
  type JudgeRigPose,
  type SoundCueType,
} from './JudgeRigEngine';
import { HandRig } from './HandRig';
import { getOutfitById } from './judgeWardrobe';

export interface JudgeAvatarProps {
  judgeId: JudgeId;
  outfitId?: string;
  activity: AvatarActivity;
  emotion: AvatarEmotion;
  viseme: Viseme;
  micLevel: number;
  reducedMotion: boolean;
  showLandmarks?: boolean;
  debugOverride?: EngineDebugOverride;
  engineRef?: React.MutableRefObject<JudgeRigEngine | null>;
  onSoundCue?: (cue: SoundCueType) => void;
  onDrinkChange?: (progress: number) => void;
  onTelemetry?: (t: EngineTelemetry, pose: JudgeRigPose) => void;
  className?: string;
}

// Exact 2-bone IK elbow solver connecting shoulder -> upper arm -> elbow -> forearm -> wrist
function solveTwoBoneElbow(
  sx: number,
  sy: number,
  wx: number,
  wy: number,
  l1: number,
  l2: number,
  bendOutwardSign: number // -1 left side bends outward left, +1 right side bends outward right
): { ex: number; ey: number } {
  const dx = wx - sx;
  const dy = wy - sy;
  const rawDist = Math.hypot(dx, dy);
  const maxReach = Math.max(10, l1 + l2 - 2);
  const minReach = Math.abs(l1 - l2) + 8;
  const d = Math.max(minReach, Math.min(maxReach, rawDist));
  const ux = rawDist > 0.001 ? dx / rawDist : 0;
  const uy = rawDist > 0.001 ? dy / rawDist : 1;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const mx = sx + a * ux;
  const my = sy + a * uy;
  // Perpendicular outward direction (for downward arm uy>0: left=-1 bends left -x, right=+1 bends right +x)
  const px = uy * bendOutwardSign;
  const py = -ux * bendOutwardSign;
  return { ex: mx + h * px, ey: my + h * py };
}

// Tapered eyebrow polygon: innerThick (11u) smoothly tapering to tailThick (5u)
function buildTaperedBrowPath(
  innerX: number,
  innerY: number,
  archX: number,
  archY: number,
  tailX: number,
  tailY: number,
  innerThick: number,
  tailThick: number
): string {
  const midThick = (innerThick + tailThick) * 0.56;
  return [
    `M ${innerX.toFixed(1)} ${(innerY - innerThick * 0.52).toFixed(1)}`,
    `Q ${archX.toFixed(1)} ${(archY - midThick * 0.56).toFixed(1)} ${tailX.toFixed(1)} ${(tailY - tailThick * 0.45).toFixed(1)}`,
    `Q ${(tailX + (tailX > innerX ? 3 : -3)).toFixed(1)} ${tailY.toFixed(1)} ${tailX.toFixed(1)} ${(tailY + tailThick * 0.55).toFixed(1)}`,
    `Q ${archX.toFixed(1)} ${(archY + midThick * 0.46).toFixed(1)} ${innerX.toFixed(1)} ${(innerY + innerThick * 0.48).toFixed(1)}`,
    `Q ${(innerX + (innerX < tailX ? -3 : 3)).toFixed(1)} ${innerY.toFixed(1)} ${innerX.toFixed(1)} ${(innerY - innerThick * 0.52).toFixed(1)} Z`,
  ].join(' ');
}

function buildTaperedLimbSegment(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  w1: number,
  w2: number
): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const p1L = { x: x1 + nx * (w1 * 0.5), y: y1 + ny * (w1 * 0.5) };
  const p1R = { x: x1 - nx * (w1 * 0.5), y: y1 - ny * (w1 * 0.5) };
  const p2L = { x: x2 + nx * (w2 * 0.5), y: y2 + ny * (w2 * 0.5) };
  const p2R = { x: x2 - nx * (w2 * 0.5), y: y2 - ny * (w2 * 0.5) };
  return `M ${p1L.x.toFixed(1)} ${p1L.y.toFixed(1)} L ${p2L.x.toFixed(1)} ${p2L.y.toFixed(1)} L ${p2R.x.toFixed(1)} ${p2R.y.toFixed(1)} L ${p1R.x.toFixed(1)} ${p1R.y.toFixed(1)} Z`;
}

// Smooth two-segment sleeve capsule (shoulder -> elbow cap -> forearm -> wrist).
// Geometrically impossible to pinch, bowtie, or fold inside out at any bend angle.
function CatmullSleeveTube({
  sx,
  sy,
  ex,
  ey,
  wx,
  wy,
  wShoulder = 98,
  wElbow = 82,
  wWrist = 62,
  fill,
  shadow,
  highlight,
}: {
  sx: number;
  sy: number;
  ex: number;
  ey: number;
  wx: number;
  wy: number;
  wShoulder?: number;
  wElbow?: number;
  wWrist?: number;
  fill: string;
  shadow: string;
  highlight: string;
}) {
  const norm = (dx: number, dy: number) => {
    const l = Math.max(1, Math.hypot(dx, dy));
    return { x: -dy / l, y: dx / l, ux: dx / l, uy: dy / l };
  };
  const n1 = norm(ex - sx, ey - sy);
  const n2 = norm(wx - ex, wy - ey);

  const upperD = buildTaperedLimbSegment(sx, sy, ex, ey, wShoulder, wElbow);
  const forearmD = buildTaperedLimbSegment(ex, ey, wx, wy, wElbow * 0.98, wWrist);

  const dot = Math.max(-1, Math.min(1, n1.ux * n2.ux + n1.uy * n2.uy));
  const bendDeg = (Math.acos(dot) * 180) / Math.PI;
  const showWrinkles = bendDeg > 32;

  return (
    <g>
      {/* Upper arm sleeve */}
      <path d={upperD} fill={fill} />
      {/* Soft rounded shoulder cap */}
      <circle cx={sx} cy={sy} r={wShoulder * 0.49} fill={fill} />
      {/* Smooth rounded elbow joint cap — eliminates irregular folding */}
      <circle cx={ex} cy={ey} r={wElbow * 0.49} fill={fill} />
      {/* Forearm sleeve connecting smoothly into cuff */}
      <path d={forearmD} fill={fill} />
      <circle cx={wx} cy={wy} r={wWrist * 0.49} fill={fill} />

      {/* Subtle directional highlight edge along upper arm & forearm */}
      <line
        x1={(sx + n1.x * wShoulder * 0.36).toFixed(1)}
        y1={(sy + n1.y * wShoulder * 0.36).toFixed(1)}
        x2={(ex + n1.x * wElbow * 0.36).toFixed(1)}
        y2={(ey + n1.y * wElbow * 0.36).toFixed(1)}
        stroke={highlight}
        strokeWidth="4.2"
        strokeOpacity="0.14"
        strokeLinecap="round"
      />
      <line
        x1={(ex + n2.x * wElbow * 0.34).toFixed(1)}
        y1={(ey + n2.y * wElbow * 0.34).toFixed(1)}
        x2={(wx + n2.x * wWrist * 0.34).toFixed(1)}
        y2={(wy + n2.y * wWrist * 0.34).toFixed(1)}
        stroke={highlight}
        strokeWidth="3.6"
        strokeOpacity="0.12"
        strokeLinecap="round"
      />

      {/* Soft sleeve seam & elbow bend wrinkle */}
      {showWrinkles && (
        <g stroke={shadow} strokeWidth="2.6" strokeOpacity="0.34" fill="none" strokeLinecap="round">
          <path
            d={`M ${(ex - n1.x * wElbow * 0.24).toFixed(1)} ${(ey - n1.y * wElbow * 0.24).toFixed(1)} Q ${(ex + (n1.ux + n2.ux) * 8).toFixed(1)} ${(ey + (n1.uy + n2.uy) * 8).toFixed(1)} ${(ex + n2.x * wElbow * 0.16).toFixed(1)} ${(ey + n2.y * wElbow * 0.16).toFixed(1)}`}
          />
          <path
            d={`M ${(ex - n2.x * wElbow * 0.18 + n2.ux * 10).toFixed(1)} ${(ey - n2.y * wElbow * 0.18 + n2.uy * 10).toFixed(1)} Q ${(ex + n2.ux * 14).toFixed(1)} ${(ey + n2.uy * 14).toFixed(1)} ${(ex + n2.x * wElbow * 0.1 + n2.ux * 12).toFixed(1)} ${(ey + n2.y * wElbow * 0.1 + n2.uy * 12).toFixed(1)}`}
          />
        </g>
      )}
    </g>
  );
}

// Compute crisp organic radial iris fibers once per judge
function buildIrisFibers(cx: number, cy: number, radius: number) {
  const fibers: Array<{ x1: number; y1: number; x2: number; y2: number; op: number }> = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r1 = radius * 0.42;
    const r2 = radius * (0.86 + (i % 3) * 0.04);
    fibers.push({
      x1: cx + Math.cos(a) * r1,
      y1: cy + Math.sin(a) * r1,
      x2: cx + Math.cos(a) * r2,
      y2: cy + Math.sin(a) * r2,
      op: i % 2 === 0 ? 0.34 : 0.18,
    });
  }
  return fibers;
}

function EyeLayer({
  side,
  spec,
  pose,
  uid,
}: {
  side: 'left' | 'right';
  spec: JudgeRigSpec;
  pose: JudgeRigPose;
  uid: string;
}) {
  const isLeft = side === 'left';
  const cx = isLeft ? spec.eyes.leftCx : spec.eyes.rightCx;
  const cy = spec.head.eyeLine;
  const ew = spec.eyes.width; // 66u
  const halfW = ew / 2;
  const halfH = spec.eyes.openHeight / 2; // 15u
  const irisR = spec.eyes.irisDiameter / 2; // 17u
  const pupilR = pose.pupilDiameter / 2;

  // Emotion adjustments (Section 2): interested lifts upper 2u; pleased raises lower 3u (Duchenne smile)
  const emoUpperLift = pose.emotionWeights.interested * 2.0;
  const emoLowerLift = pose.emotionWeights.pleased * 3.0;
  const openTopY = -halfH - emoUpperLift;
  const openBotY = halfH - emoLowerLift;

  // Blink sweep: upper lid descends over full opening; lower lid rises 15%
  const closeRange = openBotY - openTopY;
  const upperLidEdgeY = openTopY + pose.blink * closeRange * 0.88 + irisR * 2 * spec.eyes.upperLidCover * (1 - pose.blink);
  const lowerLidEdgeY = openBotY - pose.lowerLidBlink * closeRange;
  const clipId = `eyeClip-${side}-${uid}`;
  const irisGradId = `irisGrad-${side}-${uid}`;
  const scleraGradId = `scleraGrad-${side}-${uid}`;
  const pal = spec.palette;
  const fibers = useMemo(() => buildIrisFibers(0, 0, irisR), [irisR]);
  const sign = isLeft ? 1 : -1;

  // Almond eye contour
  const eyeContourD = `M ${-halfW} 0 Q ${-halfW * 0.48} ${openTopY * 1.18} 0 ${openTopY} Q ${halfW * 0.48} ${openTopY * 1.18} ${halfW} 0 Q ${halfW * 0.45} ${openBotY * 1.15} 0 ${openBotY} Q ${-halfW * 0.45} ${openBotY * 1.15} ${-halfW} 0 Z`;

  return (
    <g transform={`translate(${cx}, ${cy})`} data-part={`eye-${side}`}>
      <defs>
        <clipPath id={clipId}>
          <path d={eyeContourD} />
        </clipPath>
        <radialGradient id={irisGradId} cx="46%" cy="44%" r="55%">
          <stop offset="0%" stopColor={pal.irisInner} />
          <stop offset="68%" stopColor={pal.irisOuter} />
          <stop offset="92%" stopColor="#140D08" />
          <stop offset="100%" stopColor="#090604" />
        </radialGradient>
        <radialGradient id={scleraGradId} cx="50%" cy="48%" r="60%">
          <stop offset="0%" stopColor="#F4F1EC" />
          <stop offset="72%" stopColor="#ECE7DF" />
          <stop offset="100%" stopColor="#D3CCC2" />
        </radialGradient>
      </defs>

      {/* 1. Eye socket shadow (18u larger than eye, 12% darker than skin) */}
      <ellipse
        cx={sign * -2}
        cy={-2}
        rx={halfW + 18}
        ry={halfH + 16}
        fill={pal.skinDeepShadow}
        opacity="0.14"
      />

      {/* Clipped interior of eye */}
      <g clipPath={`url(#${clipId})`}>
        {/* 2. Off-white sclera (#F4F1EC with subtle grey corners, never pure white) */}
        <path d={eyeContourD} fill={`url(#${scleraGradId})`} />

        {/* Subtle pinkish inner tear duct */}
        <ellipse cx={sign * (halfW - 4)} cy={1.5} rx={5.5} ry={4.2} fill="#C98A82" opacity="0.55" />

        {/* Soft shadow cast by upper eyelid onto sclera */}
        <rect x={-halfW - 4} y={openTopY - 4} width={ew + 8} height={9} fill="#2A1C16" opacity="0.18" />

        {/* 3. Moving Iris + Pupil + Dual Catchlights (clamped ±9u H, ±6u V) */}
        <g transform={`translate(${pose.eyeX.toFixed(2)}, ${pose.eyeY.toFixed(2)})`}>
          <circle cx="0" cy="0" r={irisR} fill={`url(#${irisGradId})`} />
          {/* Fine radial iris lines */}
          {fibers.map((f, idx) => (
            <line
              key={idx}
              x1={f.x1}
              y1={f.y1}
              x2={f.x2}
              y2={f.y2}
              stroke={pal.irisInner}
              strokeWidth="0.9"
              opacity={f.op}
            />
          ))}
          {/* Limbal dark edge ring */}
          <circle cx="0" cy="0" r={irisR - 0.8} fill="none" stroke="#100A06" strokeWidth="1.6" opacity="0.55" />
          {/* Dynamic pupil (12–17u diameter) */}
          <circle cx="0" cy="0" r={pupilR} fill="#0B0908" />
          {/* Catchlight 1: 7u soft rectangle upper-left */}
          <rect
            x={-6.8}
            y={-8.2}
            width={7}
            height={5.8}
            rx={2.2}
            fill="#FFFFFF"
            opacity="0.90"
            transform="rotate(-14 -3.3 -5.3)"
          />
          {/* Catchlight 2: 3u dot lower-right */}
          <circle cx={5.4} cy={5.2} r={1.6} fill="#FFFFFF" opacity="0.62" />
        </g>

        {/* 4. Upper eyelid skin shape covering 15–20% of iris + blink sweep */}
        <path
          d={`M ${-halfW - 6} ${openTopY - 26} L ${halfW + 6} ${openTopY - 26} L ${halfW + 6} ${upperLidEdgeY + 2} Q 0 ${upperLidEdgeY - (1 - pose.blink) * 6.5} ${-halfW - 6} ${upperLidEdgeY + 2} Z`}
          fill={pal.skinMid}
        />
        {/* 5. Lower eyelid skin lift on blink or Duchenne smile */}
        <path
          d={`M ${-halfW - 6} ${openBotY + 24} L ${halfW + 6} ${openBotY + 24} L ${halfW + 6} ${lowerLidEdgeY - 1} Q 0 ${lowerLidEdgeY + (1 - pose.blink) * 2.5} ${-halfW - 6} ${lowerLidEdgeY - 1} Z`}
          fill={pal.skinBase}
          opacity={pose.blink > 0.05 || emoLowerLift > 0.2 ? '0.96' : '0.45'}
        />
      </g>

      {/* Subtle lower waterline & lid contour */}
      <path
        d={`M ${-halfW + 2} 1 Q 0 ${lowerLidEdgeY + 1.8} ${halfW - 2} 1`}
        fill="none"
        stroke="#E4D6CD"
        strokeWidth="1.4"
        opacity="0.55"
      />
      <path
        d={`M ${-halfW + 4} 3.2 Q 0 ${openBotY + 5.2} ${halfW - 4} 3.2`}
        fill="none"
        stroke={pal.skinShadow}
        strokeWidth="1.8"
        strokeOpacity="0.44"
        strokeLinecap="round"
      />

      {/* Upper eyelashes — thicker at outer corner (not spiky for males) */}
      <path
        d={`M ${-halfW - 1} ${Math.min(2, openTopY + pose.blink * closeRange * 0.85 + 3)} Q 0 ${upperLidEdgeY - (1 - pose.blink) * 5.2} ${halfW + 1} ${Math.min(2, openTopY + pose.blink * closeRange * 0.85 + 3)}`}
        fill="none"
        stroke="#1C1411"
        strokeWidth={spec.eyes.lashThickness}
        strokeLinecap="round"
      />
      {/* Subtle outer corner thickness accent */}
      <path
        d={
          isLeft
            ? `M ${-halfW - 2.5} ${openTopY * 0.35} Q ${-halfW * 0.72} ${upperLidEdgeY - 2} ${-halfW * 0.42} ${upperLidEdgeY - 4}`
            : `M ${halfW + 2.5} ${openTopY * 0.35} Q ${halfW * 0.72} ${upperLidEdgeY - 2} ${halfW * 0.42} ${upperLidEdgeY - 4}`
        }
        fill="none"
        stroke="#140D0B"
        strokeWidth={spec.eyes.lashThickness * 1.15}
        strokeLinecap="round"
        opacity={pose.blink > 0.7 ? '0.4' : '0.92'}
      />

      {/* Visible upper eyelid crease line 10u above lid (thickness 3u, darker than skin) */}
      <path
        d={`M ${-halfW + 4} ${openTopY - 6} Q 0 ${openTopY - 12} ${halfW - 4} ${openTopY - 6}`}
        fill="none"
        stroke={pal.skinDeepShadow}
        strokeWidth="3"
        strokeOpacity="0.34"
        strokeLinecap="round"
      />
    </g>
  );
}

function LandmarkOverlay({ spec }: { spec: JudgeRigSpec }) {
  const h = spec.head;
  const lines: Array<{ y: number; label: string; color: string }> = [
    { y: h.skullTop, label: `skull top (${h.skullTop})`, color: '#38BDF8' },
    { y: h.hairline, label: `hairline (${h.hairline})`, color: '#60A5FA' },
    { y: h.browLine, label: `brow (${h.browLine})`, color: '#A78BFA' },
    { y: h.eyeLine, label: `eye line (${h.eyeLine})`, color: '#34D399' },
    { y: h.noseBase, label: `nose base (${h.noseBase})`, color: '#FBBF24' },
    { y: h.mouthLine, label: `mouth (${h.mouthLine})`, color: '#F472B6' },
    { y: h.chinBottom, label: `chin (${h.chinBottom})`, color: '#FB7185' },
    { y: spec.neck.collarTopY, label: `collar (${spec.neck.collarTopY})`, color: '#F59E0B' },
    { y: spec.shoulders.leftY, label: `shoulders (${spec.shoulders.leftY}/${spec.shoulders.rightY})`, color: '#2DD4BF' },
  ];

  return (
    <g data-layer="landmarks" pointerEvents="none" fontFamily="IBM Plex Mono, monospace" fontSize="14">
      {/* Center vertical axis */}
      <line x1={h.cx} y1={100} x2={h.cx} y2={820} stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="8 6" opacity="0.7" />
      {/* Head width bounding box */}
      <rect
        x={h.cx - h.width / 2}
        y={h.skullTop}
        width={h.width}
        height={h.chinBottom - h.skullTop}
        fill="none"
        stroke="#38BDF8"
        strokeWidth="1.8"
        strokeDasharray="6 6"
        opacity="0.75"
      />
      {/* Horizontal anatomical guide lines */}
      {lines.map((ln) => (
        <g key={ln.label}>
          <line x1={80} y1={ln.y} x2={920} y2={ln.y} stroke={ln.color} strokeWidth="1.2" strokeDasharray="5 5" opacity="0.7" />
          <rect x={82} y={ln.y - 16} width={165} height={15} rx={3} fill="rgba(15,23,42,0.78)" />
          <text x={88} y={ln.y - 4} fill={ln.color} fontSize="11">
            {ln.label}
          </text>
        </g>
      ))}
      {/* Jaw angle keypoints */}
      <circle cx={h.cx - h.jawAngleHalfW} cy={h.jawAngleY} r={5} fill="#FB7185" />
      <circle cx={h.cx + h.jawAngleHalfW} cy={h.jawAngleY} r={5} fill="#FB7185" />
      {/* Eye centers & span */}
      <rect
        x={spec.eyes.leftCx - spec.eyes.width / 2}
        y={h.eyeLine - spec.eyes.openHeight / 2}
        width={spec.eyes.width}
        height={spec.eyes.openHeight}
        fill="none"
        stroke="#34D399"
        strokeWidth="1.6"
      />
      <rect
        x={spec.eyes.rightCx - spec.eyes.width / 2}
        y={h.eyeLine - spec.eyes.openHeight / 2}
        width={spec.eyes.width}
        height={spec.eyes.openHeight}
        fill="none"
        stroke="#34D399"
        strokeWidth="1.6"
      />
      {/* Head pivot crosshair */}
      <circle cx={h.pivotX} cy={h.pivotY} r={8} fill="none" stroke="#FACC15" strokeWidth="2.5" />
      <line x1={h.pivotX - 14} y1={h.pivotY} x2={h.pivotX + 14} y2={h.pivotY} stroke="#FACC15" strokeWidth="2" />
      <line x1={h.pivotX} y1={h.pivotY - 14} x2={h.pivotX} y2={h.pivotY + 14} stroke="#FACC15" strokeWidth="2" />
      <text x={h.pivotX + 14} y={h.pivotY + 5} fill="#FACC15" fontSize="12">
        head pivot ({h.pivotX},{h.pivotY})
      </text>
      {/* Shoulder points */}
      <circle cx={spec.shoulders.leftX} cy={spec.shoulders.leftY} r={7} fill="#2DD4BF" />
      <circle cx={spec.shoulders.rightX} cy={spec.shoulders.rightY} r={7} fill="#2DD4BF" />
      {/* Neck width span */}
      <line
        x1={h.cx - spec.neck.topWidth / 2}
        y1={spec.neck.collarTopY - 22}
        x2={h.cx + spec.neck.topWidth / 2}
        y2={spec.neck.collarTopY - 22}
        stroke="#F59E0B"
        strokeWidth="2.5"
      />
      <text x={h.cx - 40} y={spec.neck.collarTopY - 28} fill="#F59E0B" fontSize="12">
        neck {spec.neck.topWidth}u
      </text>
    </g>
  );
}

export function JudgeAvatar({
  judgeId,
  outfitId,
  activity,
  emotion,
  viseme,
  micLevel,
  reducedMotion,
  showLandmarks = false,
  debugOverride,
  engineRef: externalEngineRef,
  onSoundCue,
  onDrinkChange,
  onTelemetry,
  className = '',
}: JudgeAvatarProps) {
  const spec = JUDGE_SPECS[judgeId] || JUDGE_SPECS.judge_male;
  const activeOutfit = getOutfitById(judgeId, outfitId);
  const pal = {
    ...spec.palette,
    suitBase: activeOutfit.suitBase,
    suitMid: activeOutfit.suitMid,
    suitDark: activeOutfit.suitDark,
    suitHighlight: activeOutfit.suitHighlight,
    shirt: activeOutfit.shirt,
    accent: activeOutfit.accent,
    accentDark: activeOutfit.accentDark,
    metal: activeOutfit.metal,
  };
  const uid = judgeId;

  const internalEngineRef = useRef<JudgeRigEngine | null>(null);
  const [pose, setPose] = useState<JudgeRigPose>(createInitialJudgePose);
  const [useRasterPack, setUseRasterPack] = useState(false);

  const activityRef = useRef(activity);
  const emotionRef = useRef(emotion);
  const visemeRef = useRef(viseme);
  const micRef = useRef(micLevel);
  const reducedRef = useRef(reducedMotion);
  const drinkCbRef = useRef(onDrinkChange);
  const telemetryCbRef = useRef(onTelemetry);

  activityRef.current = activity;
  emotionRef.current = emotion;
  visemeRef.current = viseme;
  micRef.current = micLevel;
  reducedRef.current = reducedMotion;
  drinkCbRef.current = onDrinkChange;
  telemetryCbRef.current = onTelemetry;

  // Section 11: quiet optional probe for /public/judges/<judge-id>/head.webp
  useEffect(() => {
    let active = true;
    const probe = new Image();
    probe.onload = () => {
      if (active) setUseRasterPack(true);
    };
    probe.onerror = () => {
      if (active) setUseRasterPack(false);
    };
    probe.src = getJudgeArtUrl(judgeId, 'head.webp');
    return () => {
      active = false;
    };
  }, [judgeId]);

  useEffect(() => {
    if (!internalEngineRef.current) {
      internalEngineRef.current = new JudgeRigEngine(onSoundCue);
    } else {
      internalEngineRef.current.setSoundCallback(onSoundCue);
    }
    if (externalEngineRef) externalEngineRef.current = internalEngineRef.current;
  }, [onSoundCue, externalEngineRef]);

  useEffect(() => {
    if (internalEngineRef.current) {
      internalEngineRef.current.setDebugOverride(debugOverride || {});
    }
  }, [debugOverride]);

  useEffect(() => {
    if (!internalEngineRef.current) {
      internalEngineRef.current = new JudgeRigEngine(onSoundCue);
      if (externalEngineRef) externalEngineRef.current = internalEngineRef.current;
    }
    let raf = 0;
    let last = performance.now();
    let lastEmit = 0;
    let lastDrink = -1;

    const tick = (now: number) => {
      if (!document.hidden && internalEngineRef.current) {
        const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
        const next = internalEngineRef.current.step(
          now,
          dt,
          activityRef.current,
          emotionRef.current,
          visemeRef.current,
          micRef.current,
          reducedRef.current
        );
        if (now - lastEmit >= 16) {
          setPose({ ...next });
          telemetryCbRef.current?.(internalEngineRef.current.telemetry, next);
          lastEmit = now;
        }
        if (Math.abs(next.drinkProgress - lastDrink) > 0.01) {
          lastDrink = next.drinkProgress;
          drinkCbRef.current?.(next.drinkProgress);
        }
      }
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const h = spec.head;
  const cx = h.cx;
  const hw = h.width / 2; // 150u male
  const nTopHalf = spec.neck.topWidth / 2; // 90u male
  const nBaseHalf = spec.neck.baseWidth / 2; // 105u male
  const sh = spec.shoulders;
  const jawHalf = h.jawAngleHalfW;
  const chinHalf = h.chinWidth / 2;

  // Dynamic mouth values from spring-smoothed viseme weights
  const mv = pose.viseme;
  const mouthHalfW = spec.mouth.restWidth / 2 * (1 + mv.wide * 0.24 - mv.round * 0.42);
  const mouthOpen = Math.max(0, mv.open);
  const cornerLift = mv.smile * 7.5 - pose.emotionWeights.concerned * 3.0;
  const mouthY = spec.mouth.lineY;
  const upperLipH = spec.mouth.upperLipH;
  const lowerLipH = spec.mouth.lowerLipH;

  // Subtle head transform around skull base pivot (500, 575)
  const headTranslateX = pose.headYaw * 0.85;
  const headTranslateY = pose.headPitch * 0.72 + pose.breathShoulderY * 0.3;
  const headRotateDeg = pose.headRoll + pose.headYaw * 0.14 + spec.asymmetryDeg;

  // Glasses follow head turn with subtle parallax
  const glassesShiftX = pose.headYaw * 0.48;

  // Brow coordinates & true tapered polygons (11u inner tapering to 5u tail)
  const bW = spec.brows.width;
  const bInnerY = spec.brows.innerY;
  const bArchY = spec.brows.archY;
  const leftBrowD = buildTaperedBrowPath(
    cx - 24,
    bInnerY - pose.browLiftL - pose.browInnerL,
    cx - 24 - bW * 0.46,
    bArchY - pose.browLiftL,
    cx - 24 - bW,
    bInnerY + 2 - pose.browLiftL * 0.7,
    spec.brows.innerThick,
    spec.brows.tailThick
  );
  const rightBrowD = buildTaperedBrowPath(
    cx + 24,
    bInnerY + spec.browAsymY - pose.browLiftR - pose.browInnerR,
    cx + 24 + bW * 0.46,
    bArchY + spec.browAsymY - pose.browLiftR,
    cx + 24 + bW,
    bInnerY + 2 + spec.browAsymY - pose.browLiftR * 0.7,
    spec.brows.innerThick,
    spec.brows.tailThick
  );
  const leftBrowSpine = `M ${cx - 26} ${(bInnerY - pose.browLiftL - pose.browInnerL).toFixed(1)} Q ${cx - 24 - bW * 0.46} ${(bArchY - pose.browLiftL).toFixed(1)} ${cx - 22 - bW} ${(bInnerY + 2 - pose.browLiftL * 0.7).toFixed(1)}`;
  const rightBrowSpine = `M ${cx + 26} ${(bInnerY + spec.browAsymY - pose.browLiftR - pose.browInnerR).toFixed(1)} Q ${cx + 24 + bW * 0.46} ${(bArchY + spec.browAsymY - pose.browLiftR).toFixed(1)} ${cx + 22 + bW} ${(bInnerY + 2 + spec.browAsymY - pose.browLiftR * 0.7).toFixed(1)}`;

  // Optional layered raster mode (Section 11)
  if (useRasterPack) {
    return (
      <svg
        viewBox={`0 0 ${RIG_VIEWBOX_WIDTH} ${RIG_VIEWBOX_HEIGHT}`}
        className={`select-none overflow-visible ${className}`}
        role="img"
        aria-label={`${spec.name}, English interviewer`}
      >
        <g transform={`translate(${pose.torsoX.toFixed(2)}, ${(pose.torsoY + pose.breathChestY).toFixed(2)}) rotate(${pose.torsoRot.toFixed(2)} ${cx} 950)`}>
          <image href={getJudgeArtUrl(judgeId, 'torso.webp')} x="0" y="0" width="1000" height="1200" />
          <image href={getJudgeArtUrl(judgeId, 'neck.webp')} x="0" y="0" width="1000" height="1200" />
          <g transform={`translate(${headTranslateX.toFixed(2)}, ${headTranslateY.toFixed(2)}) rotate(${headRotateDeg.toFixed(2)} ${h.pivotX} ${h.pivotY})`}>
            <image href={getJudgeArtUrl(judgeId, 'head.webp')} x="0" y="0" width="1000" height="1200" />
            <image href={getJudgeArtUrl(judgeId, 'eyes-sclera.webp')} x="0" y="0" width="1000" height="1200" />
            <image href={getJudgeArtUrl(judgeId, 'iris.webp')} x={pose.eyeX} y={pose.eyeY} width="1000" height="1200" />
            <image href={getJudgeArtUrl(judgeId, 'eyelid-upper.webp')} x="0" y={pose.blink * 24} width="1000" height="1200" />
            <image href={getJudgeArtUrl(judgeId, 'eyelid-lower.webp')} x="0" y={-pose.lowerLidBlink * 14} width="1000" height="1200" />
            <image href={getJudgeArtUrl(judgeId, 'brow-left.webp')} x="0" y={-pose.browLiftL} width="1000" height="1200" />
            <image href={getJudgeArtUrl(judgeId, 'brow-right.webp')} x="0" y={-pose.browLiftR} width="1000" height="1200" />
            <image
              href={getJudgeArtUrl(
                judgeId,
                mv.open > 14 ? 'mouth-a.webp' : mv.round > 0.5 ? 'mouth-o.webp' : mv.wide > 0.4 ? 'mouth-e.webp' : mv.pressed > 0.5 ? 'mouth-m.webp' : 'mouth-rest.webp'
              )}
              x="0"
              y="0"
              width="1000"
              height="1200"
            />
            <image href={getJudgeArtUrl(judgeId, 'hair.webp')} x="0" y="0" width="1000" height="1200" />
          </g>
          {(pose.leftHandVisible || pose.rightHandVisible) && (
            <image href={getJudgeArtUrl(judgeId, 'hand-rest.webp')} x="0" y={-Math.max(pose.leftHandY, pose.rightHandY) * 0.25} width="1000" height="1200" />
          )}
        </g>
        {showLandmarks && <LandmarkOverlay spec={spec} />}
      </svg>
    );
  }

  return (
    <svg
      viewBox={`0 0 ${RIG_VIEWBOX_WIDTH} ${RIG_VIEWBOX_HEIGHT}`}
      className={`select-none overflow-visible ${className}`}
      role="img"
      aria-label={`${spec.name}, English interviewer`}
    >
      <defs>
        {/* Subtle procedural skin grain texture */}
        <filter id={`skinNoise-${uid}`} x="0%" y="0%" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="2" stitchTiles="stitch" result="noise" />
          <feColorMatrix type="saturate" values="0" in="noise" result="mono" />
          <feComponentTransfer in="mono" result="faint">
            <feFuncA type="linear" slope="0.035" />
          </feComponentTransfer>
          <feBlend in="SourceGraphic" in2="faint" mode="overlay" />
        </filter>

        {/* 3-tone directional skin gradient (warm key light upper-left, soft rim right) */}
        <radialGradient id={`faceGrad-${uid}`} cx="38%" cy="32%" r="72%">
          <stop offset="0%" stopColor={pal.skinHighlight} />
          <stop offset="46%" stopColor={pal.skinBase} />
          <stop offset="82%" stopColor={pal.skinMid} />
          <stop offset="100%" stopColor={pal.skinShadow} />
        </radialGradient>

        <linearGradient id={`neckGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={pal.skinShadow} />
          <stop offset="22%" stopColor={pal.skinMid} />
          <stop offset="44%" stopColor={pal.skinBase} />
          <stop offset="76%" stopColor={pal.skinMid} />
          <stop offset="100%" stopColor={pal.skinShadow} />
        </linearGradient>

        <linearGradient id={`underJawShadow-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={pal.skinDeepShadow} stopOpacity="0.48" />
          <stop offset="55%" stopColor={pal.skinDeepShadow} stopOpacity="0.18" />
          <stop offset="100%" stopColor={pal.skinDeepShadow} stopOpacity="0" />
        </linearGradient>

        <linearGradient id={`suitGrad-${uid}`} x1="12%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor={pal.suitHighlight} />
          <stop offset="32%" stopColor={pal.suitBase} />
          <stop offset="78%" stopColor={pal.suitMid} />
          <stop offset="100%" stopColor={pal.suitDark} />
        </linearGradient>

        <linearGradient id={`hairGrad-${uid}`} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor={pal.hairHighlight} />
          <stop offset="38%" stopColor={pal.hairBase} />
          <stop offset="100%" stopColor={pal.hairDark} />
        </linearGradient>

        <linearGradient id={`lensReflect-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="34%" stopColor="#FFFFFF" stopOpacity="0.03" />
          <stop offset="100%" stopColor="#C8E4F8" stopOpacity="0.10" />
        </linearGradient>
      </defs>

      {/* Main animated torso group (cropped cleanly behind desk edge) */}
      <g
        data-part="torso"
        transform={`translate(${pose.torsoX.toFixed(2)}, ${(pose.torsoY + pose.breathChestY * 0.45).toFixed(2)}) rotate(${pose.torsoRot.toFixed(2)} ${cx} 960)`}
      >
        {/* Back hair / low bun behind neck for Prof. Kavitha Rao */}
        {spec.isFemale && (
          <g transform={`translate(${headTranslateX.toFixed(2)}, ${headTranslateY.toFixed(2)}) rotate(${headRotateDeg.toFixed(2)} ${h.pivotX} ${h.pivotY})`}>
            <ellipse cx={cx} cy={h.eyeLine + 32} rx={hw + 22} ry={200} fill={pal.hairDark} />
            <ellipse cx={cx} cy={h.chinBottom + 24} rx={88} ry={58} fill={pal.hairBase} />
            <path d={`M ${cx - 64} ${h.chinBottom + 4} Q ${cx} ${h.chinBottom - 18} ${cx + 64} ${h.chinBottom + 4}`} fill="none" stroke={pal.hairHighlight} strokeWidth="5" opacity="0.25" />
          </g>
        )}

        {/* SHOULDERS & CHEST (720u wide male, trapezius sloping smoothly from neck with 6u asymmetry) */}
        <g
          data-part="shoulders"
          transform={`translate(0, ${pose.breathShoulderY.toFixed(2)})`}
        >
          {/* Jacket torso body with slight V taper */}
          <path
            d={`M ${sh.leftX - 24} 1180
                L ${sh.leftX} ${sh.leftY + 110}
                Q ${sh.leftX + 18} ${sh.leftY - 8} ${sh.trapTopLeftX - 75} ${sh.trapTopY + 34}
                L ${sh.trapTopLeftX} ${sh.trapTopY}
                L ${sh.trapTopRightX} ${sh.trapTopY}
                L ${sh.trapTopRightX + 75} ${sh.trapTopY + 34}
                Q ${sh.rightX - 18} ${sh.rightY - 8} ${sh.rightX} ${sh.rightY + 110}
                L ${sh.rightX + 24} 1180 Z`}
            fill={`url(#suitGrad-${uid})`}
          />

          {/* Soft shoulder rim lights & tailoring seams */}
          <path
            d={`M ${sh.leftX + 14} ${sh.leftY + 72} Q ${sh.leftX + 34} ${sh.leftY - 2} ${sh.trapTopLeftX - 68} ${sh.trapTopY + 38} L ${sh.trapTopLeftX} ${sh.trapTopY + 6}`}
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.14"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d={`M ${sh.rightX - 14} ${sh.rightY + 72} Q ${sh.rightX - 34} ${sh.rightY - 2} ${sh.trapTopRightX + 68} ${sh.trapTopY + 38} L ${sh.trapTopRightX} ${sh.trapTopY + 6}`}
            fill="none"
            stroke="#DCEEFF"
            strokeOpacity="0.10"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Subtle fabric folds at shoulders */}
          <path d={`M ${sh.leftX + 74} ${sh.leftY + 28} Q ${sh.leftX + 94} ${sh.leftY + 120} ${sh.leftX + 82} ${sh.leftY + 240}`} fill="none" stroke={pal.suitDark} strokeWidth="5" opacity="0.38" />
          <path d={`M ${sh.rightX - 74} ${sh.rightY + 28} Q ${sh.rightX - 94} ${sh.rightY + 120} ${sh.rightX - 82} ${sh.rightY + 240}`} fill="none" stroke={pal.suitDark} strokeWidth="5" opacity="0.38" />

          {/* NECK (180u top -> 210u base, behind jaw y=540 down to collar y=665) */}
          <g data-part="neck">
            <path
              d={`M ${cx - nTopHalf} ${spec.neck.behindJawY}
                  Q ${cx - nTopHalf - 4} ${(spec.neck.behindJawY + spec.neck.collarBaseY) / 2} ${cx - nBaseHalf} ${spec.neck.collarBaseY + 12}
                  L ${cx + nBaseHalf} ${spec.neck.collarBaseY + 12}
                  Q ${cx + nTopHalf + 4} ${(spec.neck.behindJawY + spec.neck.collarBaseY) / 2} ${cx + nTopHalf} ${spec.neck.behindJawY} Z`}
              fill={`url(#neckGrad-${uid})`}
            />
            {/* Shaded under-jaw zone (40u tall under chin) */}
            <ellipse
              cx={cx}
              cy={h.chinBottom + 12}
              rx={nTopHalf * 0.96}
              ry={36}
              fill={`url(#underJawShadow-${uid})`}
            />
            {/* Sternocleidomastoid diagonals to collarbone notch (500, 668) */}
            <path
              d={`M ${cx - nTopHalf + 24} ${h.chinBottom + 2} Q ${cx - 42} ${spec.neck.collarTopY - 12} ${cx - 10} ${spec.neck.collarBaseY + 3}`}
              fill="none"
              stroke={pal.skinShadow}
              strokeWidth="4.5"
              strokeOpacity="0.28"
              strokeLinecap="round"
            />
            <path
              d={`M ${cx + nTopHalf - 24} ${h.chinBottom + 2} Q ${cx + 42} ${spec.neck.collarTopY - 12} ${cx + 10} ${spec.neck.collarBaseY + 3}`}
              fill="none"
              stroke={pal.skinShadow}
              strokeWidth="4.5"
              strokeOpacity="0.24"
              strokeLinecap="round"
            />
            {/* Subtle Adam's apple on males (moves slightly up/down when swallowing) */}
            {spec.hasAdamsApple && (
              <ellipse
                cx={cx}
                cy={h.chinBottom + 44 - pose.swallowProgress * 12}
                rx={13}
                ry={8}
                fill={pal.skinHighlight}
                opacity="0.34"
              />
            )}
          </g>

          {/* COLLAR & ATTIRE — 8 swappable outfit styles, all wrapped >=14u over neck */}
          {activeOutfit.style === 'shirt_tie' && (
            <g data-part={`attire-${activeOutfit.id}`}>
              <path d={`M ${cx - nBaseHalf - 6} ${spec.neck.collarTopY + 12} L ${cx} 960 L ${cx + nBaseHalf + 6} ${spec.neck.collarTopY + 12} L ${cx} ${spec.neck.collarBaseY + 26} Z`} fill={pal.shirt} />
              <path d={`M ${cx - nTopHalf - activeOutfit.collarOverlap} ${spec.neck.collarTopY + 12} L ${cx - nTopHalf + 8} ${spec.neck.collarTopY - 8} L ${cx} ${spec.neck.collarBaseY + 24} L ${cx - 46} ${spec.neck.collarBaseY + 46} Z`} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.8" />
              <path d={`M ${cx + nTopHalf + activeOutfit.collarOverlap} ${spec.neck.collarTopY + 12} L ${cx + nTopHalf - 8} ${spec.neck.collarTopY - 8} L ${cx} ${spec.neck.collarBaseY + 24} L ${cx + 46} ${spec.neck.collarBaseY + 46} Z`} fill="#ECEFF4" stroke="#CBD5E1" strokeWidth="1.8" />
              <path d={`M ${cx - 24} 682 L ${cx + 24} 682 L ${cx + 17} 718 L ${cx - 17} 718 Z`} fill={pal.accentDark} />
              <path d={`M ${cx - 16} 718 L ${cx + 16} 718 L ${cx + 34} 955 L ${cx} 995 L ${cx - 34} 955 Z`} fill={pal.accent} />
              <path d={`M ${cx - nBaseHalf - 6} ${spec.neck.collarTopY + 12} L ${cx - 205} 795 L ${cx - 148} 824 L ${cx - 182} 846 L ${cx - 12} 1060 L ${cx} 1030 L ${cx - 102} 724 Z`} fill={pal.suitDark} />
              <path d={`M ${cx + nBaseHalf + 6} ${spec.neck.collarTopY + 12} L ${cx + 205} 795 L ${cx + 148} 824 L ${cx + 182} 846 L ${cx + 12} 1060 L ${cx} 1030 L ${cx + 102} 724 Z`} fill={pal.suitDark} />
              {activeOutfit.accessory === 'pocket_square' && (
                <>
                  <path d={`M ${cx + 145} 878 L ${cx + 258} 878 L ${cx + 258} 898 L ${cx + 145} 898 Z`} fill={pal.suitDark} />
                  <path d={`M ${cx + 160} 878 L ${cx + 188} 838 L ${cx + 212} 868 L ${cx + 232} 846 L ${cx + 244} 878 Z`} fill="#F1F5F9" />
                </>
              )}
              {activeOutfit.accessory === 'pocket_pen' && (
                <rect x={cx + 195} y={822} width="12" height="58" rx="4" fill={pal.metal} stroke={pal.suitDark} strokeWidth="2" />
              )}
            </g>
          )}

          {activeOutfit.style === 'blazer_open' && (
            <g data-part={`attire-${activeOutfit.id}`}>
              <path d={`M ${cx - nBaseHalf - 4} ${spec.neck.collarTopY + 10} L ${cx} 960 L ${cx + nBaseHalf + 4} ${spec.neck.collarTopY + 10} Q ${cx} ${spec.neck.collarBaseY + 46} ${cx - nBaseHalf - 4} ${spec.neck.collarTopY + 10} Z`} fill={pal.shirt} />
              <path d={`M ${cx - 64} ${spec.neck.collarTopY + 14} Q ${cx} ${spec.neck.collarBaseY + 62} ${cx + 64} ${spec.neck.collarTopY + 14}`} fill="none" stroke={pal.metal} strokeWidth="3.5" />
              <circle cx={cx} cy={spec.neck.collarBaseY + 39} r={5.5} fill={pal.metal} />
              <path d={`M ${cx - nTopHalf - activeOutfit.collarOverlap} ${spec.neck.collarTopY + 8} L ${cx - 196} 800 L ${cx - 140} 830 L ${cx - 172} 850 L ${cx - 18} 1050 L ${cx} 1020 L ${cx - 94} 718 Z`} fill={pal.suitDark} />
              <path d={`M ${cx + nTopHalf + activeOutfit.collarOverlap} ${spec.neck.collarTopY + 8} L ${cx + 196} 800 L ${cx + 140} 830 L ${cx + 172} 850 L ${cx + 18} 1050 L ${cx} 1020 L ${cx + 94} 718 Z`} fill={pal.suitDark} />
              <path d={`M ${cx - 94} 718 L ${cx - 18} 1050 M ${cx + 94} 718 L ${cx + 18} 1050`} stroke={pal.suitHighlight} strokeWidth="3" opacity="0.6" />
              {activeOutfit.accessory === 'brooch' && (
                <circle cx={cx - 134} cy={862} r={14} fill={pal.metal} stroke={pal.accentDark} strokeWidth="3" />
              )}
            </g>
          )}

          {activeOutfit.style === 'sweater_vest' && (
            <g data-part={`attire-${activeOutfit.id}`}>
              <path d={`M ${cx - nBaseHalf - 6} ${spec.neck.collarTopY + 10} L ${cx} 800 L ${cx + nBaseHalf + 6} ${spec.neck.collarTopY + 10} L ${cx} ${spec.neck.collarBaseY + 26} Z`} fill={pal.shirt} />
              <path d={`M ${cx - nTopHalf - activeOutfit.collarOverlap} ${spec.neck.collarTopY + 12} L ${cx - nTopHalf + 6} ${spec.neck.collarTopY - 8} L ${cx} ${spec.neck.collarBaseY + 22} L ${cx - 46} ${spec.neck.collarBaseY + 46} Z`} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.8" />
              <path d={`M ${cx + nTopHalf + activeOutfit.collarOverlap} ${spec.neck.collarTopY + 12} L ${cx + nTopHalf - 6} ${spec.neck.collarTopY - 8} L ${cx} ${spec.neck.collarBaseY + 22} L ${cx + 46} ${spec.neck.collarBaseY + 46} Z`} fill="#E8EDF2" stroke="#CBD5E1" strokeWidth="1.8" />
              <path d={`M ${cx - 20} 682 L ${cx + 20} 682 L ${cx + 14} 714 L ${cx - 14} 714 Z`} fill="#5B242B" />
              <path d={`M ${cx - 14} 714 L ${cx + 14} 714 L ${cx + 24} 810 L ${cx} 830 L ${cx - 24} 810 Z`} fill="#702D36" />
              <path d={`M ${cx - 124} 670 L ${cx - 88} 704 L ${cx} 842 L ${cx + 88} 704 L ${cx + 124} 670 L ${cx + 165} 1180 L ${cx - 165} 1180 Z`} fill={pal.accent} />
              <path d={`M ${cx - 94} 696 L ${cx} 848 L ${cx + 94} 696`} fill="none" stroke={pal.accentDark} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
              <path d={`M ${cx - nBaseHalf - 6} ${spec.neck.collarTopY + 12} L ${cx - 210} 800 L ${cx - 154} 830 L ${cx - 186} 852 L ${cx - 22} 1090 L ${cx - 110} 722 Z`} fill={pal.suitDark} />
              <path d={`M ${cx + nBaseHalf + 6} ${spec.neck.collarTopY + 12} L ${cx + 210} 800 L ${cx + 154} 830 L ${cx + 186} 852 L ${cx + 22} 1090 L ${cx + 110} 722 Z`} fill={pal.suitDark} />
            </g>
          )}

          {activeOutfit.style === 'saree_drape' && (
            <g data-part={`attire-${activeOutfit.id}`}>
              {/* Blouse neckline */}
              <path d={`M ${cx - nTopHalf - activeOutfit.collarOverlap} ${spec.neck.collarTopY + 10} Q ${cx} ${spec.neck.collarBaseY + 72} ${cx + nTopHalf + activeOutfit.collarOverlap} ${spec.neck.collarTopY + 10} L ${cx + 180} 1180 L ${cx - 180} 1180 Z`} fill={pal.shirt} />
              {/* Diagonal handloom saree pallu drape */}
              <path d={`M ${cx - 265} 715 C ${cx - 120} 670 ${cx + 60} 760 ${cx + 285} 1090 L ${cx + 285} 1190 L ${cx - 180} 1190 L ${cx - 320} 780 Z`} fill={pal.suitBase} />
              {/* Woven gold kasavu border */}
              <path d={`M ${cx - 252} 718 C ${cx - 112} 678 ${cx + 72} 768 ${cx + 275} 1075`} fill="none" stroke={pal.accent} strokeWidth="22" opacity="0.92" />
              <path d={`M ${cx - 242} 726 C ${cx - 102} 686 ${cx + 80} 776 ${cx + 266} 1090`} fill="none" stroke={pal.metal} strokeWidth="5" opacity="0.85" />
              {/* Small brooch pinning the drape */}
              <circle cx={cx - 135} cy={788} r={14} fill={pal.metal} stroke={pal.accentDark} strokeWidth="3.5" />
              <circle cx={cx - 135} cy={788} r={6} fill="#FFF7E2" />
            </g>
          )}

          {activeOutfit.style === 'bandhgala' && (
            <g data-part={`attire-${activeOutfit.id}`}>
              {/* Crisp Mandarin/Nehru stand collar wrapping neck >=14u */}
              <path d={`M ${cx - nTopHalf - activeOutfit.collarOverlap} ${spec.neck.collarTopY - 10} Q ${cx} ${spec.neck.collarTopY + 14} ${cx + nTopHalf + activeOutfit.collarOverlap} ${spec.neck.collarTopY - 10} L ${cx + nBaseHalf + 8} ${spec.neck.collarBaseY + 14} Q ${cx} ${spec.neck.collarBaseY + 34} ${cx - nBaseHalf - 8} ${spec.neck.collarBaseY + 14} Z`} fill={pal.suitDark} stroke={pal.suitHighlight} strokeWidth="2.5" />
              {/* Center placket & subtle antique brass buttons */}
              <line x1={cx} y1={spec.neck.collarBaseY + 26} x2={cx} y2={1160} stroke={pal.suitDark} strokeWidth="6" />
              {[750, 825, 900, 975].map((by) => (
                <circle key={by} cx={cx} cy={by} r={9} fill={pal.metal} stroke={pal.accentDark} strokeWidth="2" />
              ))}
              {/* Pocket square */}
              <path d={`M ${cx + 148} 868 L ${cx + 252} 868 L ${cx + 252} 888 L ${cx + 148} 888 Z`} fill={pal.suitDark} />
              <path d={`M ${cx + 164} 868 L ${cx + 190} 828 L ${cx + 218} 856 L ${cx + 236} 838 L ${cx + 244} 868 Z`} fill={pal.accent} opacity="0.92" />
            </g>
          )}

          {activeOutfit.style === 'hr_lanyard' && (
            <g data-part={`attire-${activeOutfit.id}`}>
              <path d={`M ${cx - nBaseHalf - 6} ${spec.neck.collarTopY + 10} L ${cx} 990 L ${cx + nBaseHalf + 6} ${spec.neck.collarTopY + 10} Z`} fill={pal.shirt} />
              {/* Pencil-cut blazer lapels */}
              <path d={`M ${cx - nTopHalf - activeOutfit.collarOverlap} ${spec.neck.collarTopY + 8} L ${cx - 196} 800 L ${cx - 140} 828 L ${cx - 168} 850 L ${cx - 16} 1055 L ${cx - 94} 718 Z`} fill={pal.suitDark} />
              <path d={`M ${cx + nTopHalf + activeOutfit.collarOverlap} ${spec.neck.collarTopY + 8} L ${cx + 196} 800 L ${cx + 140} 828 L ${cx + 168} 850 L ${cx + 16} 1055 L ${cx + 94} 718 Z`} fill={pal.suitDark} />
              {/* Corporate ID lanyard */}
              <path d={`M ${cx - 72} ${spec.neck.collarTopY + 8} L ${cx} 900 L ${cx + 72} ${spec.neck.collarTopY + 8}`} fill="none" stroke={pal.accent} strokeWidth="14" strokeLinejoin="round" />
              <rect x={cx - 38} y={898} width="76" height="96" rx="10" fill="#FFFFFF" stroke={pal.accentDark} strokeWidth="4" />
              <rect x={cx - 26} y={912} width="52" height="14" rx="4" fill={pal.accent} />
              <circle cx={cx} cy={952} r={14} fill="#CBD5E1" />
              <rect x={cx - 22} y={972} width="44" height="8" rx="4" fill="#94A3B8" />
            </g>
          )}

          {activeOutfit.style === 'turban_blazer' && (
            <g data-part={`attire-${activeOutfit.id}`}>
              <path d={`M ${cx - nBaseHalf - 6} ${spec.neck.collarTopY + 12} L ${cx} 960 L ${cx + nBaseHalf + 6} ${spec.neck.collarTopY + 12} L ${cx} ${spec.neck.collarBaseY + 26} Z`} fill={pal.shirt} />
              <path d={`M ${cx - nTopHalf - activeOutfit.collarOverlap} ${spec.neck.collarTopY + 12} L ${cx - nTopHalf + 8} ${spec.neck.collarTopY - 8} L ${cx} ${spec.neck.collarBaseY + 24} L ${cx - 46} ${spec.neck.collarBaseY + 46} Z`} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.8" />
              <path d={`M ${cx + nTopHalf + activeOutfit.collarOverlap} ${spec.neck.collarTopY + 12} L ${cx + nTopHalf - 8} ${spec.neck.collarTopY - 8} L ${cx} ${spec.neck.collarBaseY + 24} L ${cx + 46} ${spec.neck.collarBaseY + 46} Z`} fill="#ECEFF4" stroke="#CBD5E1" strokeWidth="1.8" />
              <path d={`M ${cx - 22} 682 L ${cx + 22} 682 L ${cx + 16} 718 L ${cx - 16} 718 Z`} fill={pal.accentDark} />
              <path d={`M ${cx - 15} 718 L ${cx + 15} 718 L ${cx + 32} 955 L ${cx} 990 L ${cx - 32} 955 Z`} fill={pal.accent} />
              <path d={`M ${cx - nBaseHalf - 6} ${spec.neck.collarTopY + 12} L ${cx - 208} 798 L ${cx - 148} 826 L ${cx - 184} 848 L ${cx - 12} 1065 L ${cx - 104} 724 Z`} fill={pal.suitDark} />
              <path d={`M ${cx + nBaseHalf + 6} ${spec.neck.collarTopY + 12} L ${cx + 208} 798 L ${cx + 148} 826 L ${cx + 184} 848 L ${cx + 12} 1065 L ${cx + 104} 724 Z`} fill={pal.suitDark} />
              {/* Pocket square */}
              <path d={`M ${cx + 152} 878 L ${cx + 252} 878 L ${cx + 252} 898 L ${cx + 152} 898 Z`} fill={pal.suitDark} />
              <path d={`M ${cx + 166} 878 L ${cx + 194} 838 L ${cx + 216} 868 L ${cx + 234} 848 L ${cx + 244} 878 Z`} fill={activeOutfit.turbanColor || '#1E3A5F'} />
            </g>
          )}

          {activeOutfit.style === 'cardigan_chain' && (
            <g data-part={`attire-${activeOutfit.id}`}>
              {/* Blouse under soft knit cardigan */}
              <path d={`M ${cx - nBaseHalf - 6} ${spec.neck.collarTopY + 10} L ${cx} 1020 L ${cx + nBaseHalf + 6} ${spec.neck.collarTopY + 10} Z`} fill={pal.shirt} />
              <path d={`M ${cx - nTopHalf - activeOutfit.collarOverlap} ${spec.neck.collarTopY + 10} Q ${cx - 40} 760 ${cx - 10} 1120 L ${cx - 210} 1120 L ${cx - 150} 760 Z`} fill={pal.suitDark} />
              <path d={`M ${cx + nTopHalf + activeOutfit.collarOverlap} ${spec.neck.collarTopY + 10} Q ${cx + 40} 760 ${cx + 10} 1120 L ${cx + 210} 1120 L ${cx + 150} 760 Z`} fill={pal.suitDark} />
              {/* Cardigan knit buttons */}
              {[840, 910, 980].map((by) => (
                <circle key={by} cx={cx - 32} cy={by} r={9} fill={pal.accent} />
              ))}
            </g>
          )}
        </g>

        {/* HEAD GROUP (pivots at skull base (500, 575)) */}
        <g
          data-part="head"
          transform={`translate(${headTranslateX.toFixed(2)}, ${headTranslateY.toFixed(2)}) rotate(${headRotateDeg.toFixed(2)} ${h.pivotX} ${h.pivotY})`}
        >
          {/* Ears (top 330, bottom 450, 28u wide at x=336 / 664) */}
          <g data-part="ears">
            <path
              d={`M ${spec.ears.leftX + spec.ears.width} ${spec.ears.top + 8} Q ${spec.ears.leftX - 8} ${spec.ears.top - 6} ${spec.ears.leftX - 2} ${(spec.ears.top + spec.ears.bottom) / 2} Q ${spec.ears.leftX + 2} ${spec.ears.bottom + 4} ${spec.ears.leftX + spec.ears.width} ${spec.ears.bottom - 4} Z`}
              fill={pal.skinMid}
            />
            <path
              d={`M ${spec.ears.leftX + 16} ${spec.ears.top + 28} Q ${spec.ears.leftX + 6} ${(spec.ears.top + spec.ears.bottom) / 2} ${spec.ears.leftX + 18} ${spec.ears.bottom - 24}`}
              fill="none"
              stroke={pal.skinDeepShadow}
              strokeWidth="4"
              strokeOpacity="0.45"
              strokeLinecap="round"
            />
            <path
              d={`M ${spec.ears.rightX - spec.ears.width} ${spec.ears.top + 8} Q ${spec.ears.rightX + 8} ${spec.ears.top - 6} ${spec.ears.rightX + 2} ${(spec.ears.top + spec.ears.bottom) / 2} Q ${spec.ears.rightX - 2} ${spec.ears.bottom + 4} ${spec.ears.rightX - spec.ears.width} ${spec.ears.bottom - 4} Z`}
              fill={pal.skinShadow}
            />
            <path
              d={`M ${spec.ears.rightX - 16} ${spec.ears.top + 28} Q ${spec.ears.rightX - 6} ${(spec.ears.top + spec.ears.bottom) / 2} ${spec.ears.rightX - 18} ${spec.ears.bottom - 24}`}
              fill="none"
              stroke={pal.skinDeepShadow}
              strokeWidth="4"
              strokeOpacity="0.45"
              strokeLinecap="round"
            />
            {spec.hasEarrings && (
              <>
                <circle cx={spec.ears.leftX + 8} cy={spec.ears.bottom + 4} r={10} fill="#F4EAD4" stroke={pal.metal} strokeWidth="3.5" />
                <circle cx={spec.ears.rightX - 8} cy={spec.ears.bottom + 4} r={10} fill="#F4EAD4" stroke={pal.metal} strokeWidth="3.5" />
              </>
            )}
          </g>

          {/* Face contour: defined oval with jaw angle points at (372,470)/(628,470), chin 90u, cheekbones 300u at y=395 */}
          <path
            d={`M ${cx - hw} ${h.cheekY - 58}
                C ${cx - hw} ${h.skullTop - 8} ${cx + hw} ${h.skullTop - 8} ${cx + hw} ${h.cheekY - 58}
                C ${cx + hw} ${h.cheekY + 34} ${cx + jawHalf} ${h.jawAngleY} ${cx + jawHalf - 8} ${h.jawAngleY + 14}
                C ${cx + jawHalf - 34} ${h.chinBottom - 16} ${cx + chinHalf} ${h.chinBottom} ${cx} ${h.chinBottom}
                C ${cx - chinHalf} ${h.chinBottom} ${cx - jawHalf + 34} ${h.chinBottom - 16} ${cx - jawHalf + 8} ${h.jawAngleY + 14}
                C ${cx - jawHalf} ${h.jawAngleY} ${cx - hw} ${h.cheekY + 34} ${cx - hw} ${h.cheekY - 58} Z`}
            fill={`url(#faceGrad-${uid})`}
            filter={`url(#skinNoise-${uid})`}
          />

          {/* Soft forehead highlight (key light upper-left) */}
          <ellipse cx={cx - 24} cy={h.hairline + 62} rx={68} ry={34} fill={pal.skinHighlight} opacity="0.28" />

          {/* Cheek blush (lifts softly during Duchenne smile) */}
          <g transform={`translate(0, ${(-pose.emotionWeights.pleased * 4.5).toFixed(1)})`}>
            <ellipse cx={cx - 96} cy={h.cheekY + 26} rx={42} ry={24} fill={pal.cheekBlush} opacity={spec.isFemale ? '0.26' : '0.13'} />
            <ellipse cx={cx + 96} cy={h.cheekY + 26} rx={42} ry={24} fill={pal.cheekBlush} opacity={spec.isFemale ? '0.26' : '0.13'} />
          </g>

          {/* Subtle nose & brow ambient shadow from upper-left key light */}
          <path
            d={`M ${cx + 22} ${h.browLine + 6} Q ${cx + 12} ${h.eyeLine + 24} ${cx + 38} ${h.noseBase - 6} L ${cx + 24} ${h.noseBase + 8} L ${cx + 8} ${h.noseBase - 8} Z`}
            fill={pal.skinDeepShadow}
            opacity="0.11"
          />

          {/* Light stubble for Dr. Arvind Mehta */}
          {spec.hasStubble && (
            <path
              d={`M ${cx - jawHalf + 10} ${h.jawAngleY - 20}
                  Q ${cx - jawHalf + 26} ${h.chinBottom - 8} ${cx} ${h.chinBottom}
                  Q ${cx + jawHalf - 26} ${h.chinBottom - 8} ${cx + jawHalf - 10} ${h.jawAngleY - 20}
                  Q ${cx + 90} ${h.mouthLine + 22} ${cx} ${h.mouthLine + 36}
                  Q ${cx - 90} ${h.mouthLine + 22} ${cx - jawHalf + 10} ${h.jawAngleY - 20} Z`}
              fill="#261C18"
              opacity="0.16"
            />
          )}

          {/* Subtle laugh lines & forehead lines */}
          <g stroke={pal.skinDeepShadow} fill="none" strokeLinecap="round">
            <path d={`M ${cx - 72} ${h.cheekY + 46} Q ${cx - 88} ${h.mouthLine + 8} ${cx - 64} ${h.mouthLine + 24}`} strokeWidth="2.5" opacity={judgeId === 'judge_prof' ? '0.26' : '0.15'} />
            <path d={`M ${cx + 72} ${h.cheekY + 46} Q ${cx + 88} ${h.mouthLine + 8} ${cx + 64} ${h.mouthLine + 24}`} strokeWidth="2.5" opacity={judgeId === 'judge_prof' ? '0.26' : '0.15'} />
            {judgeId === 'judge_prof' && (
              <>
                <path d={`M ${cx - 68} ${h.hairline + 42} Q ${cx} ${h.hairline + 34} ${cx + 68} ${h.hairline + 42}`} strokeWidth="2.2" opacity="0.22" />
                <path d={`M ${cx - 56} ${h.hairline + 62} Q ${cx} ${h.hairline + 56} ${cx + 56} ${h.hairline + 62}`} strokeWidth="2" opacity="0.18" />
              </>
            )}
          </g>

          {/* Optional traditional bindi for Prof. Kavitha Rao */}
          {spec.hasBindi && (
            <circle cx={cx} cy={h.browLine - 16} r={6} fill="#8E283B" opacity="0.92" />
          )}

          {/* EYES (large, detailed, layered, clearly readable!) */}
          <EyeLayer side="left" spec={spec} pose={pose} uid={uid} />
          <EyeLayer side="right" spec={spec} pose={pose} uid={uid} />

          {/* BROWS (true tapered polygon: 11u inner tapering to 5u tail, hair-stroke texture) */}
          <g data-part="brows">
            <path d={leftBrowD} fill={pal.brow} />
            <path d={rightBrowD} fill={pal.brow} />
            {/* Fine tapered hair-stroke highlights */}
            <path d={leftBrowSpine} fill="none" stroke={pal.hairHighlight} strokeWidth="2.2" strokeDasharray="5 7" opacity="0.38" strokeLinecap="round" />
            <path d={rightBrowSpine} fill="none" stroke={pal.hairHighlight} strokeWidth="2.2" strokeDasharray="5 7" opacity="0.38" strokeLinecap="round" />
          </g>

          {/* Rectangular glasses for Mr. Daniel Fernandes (eyes remain unshrunk & visible!) */}
          {spec.hasGlasses && (
            <g data-part="glasses" transform={`translate(${glassesShiftX.toFixed(1)}, 0)`}>
              <rect
                x={spec.eyes.leftCx - 48}
                y={h.eyeLine - 28}
                width={96}
                height={56}
                rx={10}
                fill={`url(#lensReflect-${uid})`}
                stroke={pal.glassFrame}
                strokeWidth="7.5"
              />
              <rect
                x={spec.eyes.rightCx - 48}
                y={h.eyeLine - 28}
                width={96}
                height={56}
                rx={10}
                fill={`url(#lensReflect-${uid})`}
                stroke={pal.glassFrame}
                strokeWidth="7.5"
              />
              {/* Bridge */}
              <path
                d={`M ${spec.eyes.leftCx + 48} ${h.eyeLine - 6} Q ${cx} ${h.eyeLine - 16} ${spec.eyes.rightCx - 48} ${h.eyeLine - 6}`}
                fill="none"
                stroke={pal.glassFrame}
                strokeWidth="6.5"
              />
              {/* Temples */}
              <line x1={spec.eyes.leftCx - 48} y1={h.eyeLine - 10} x2={spec.ears.leftX + 10} y2={h.eyeLine - 12} stroke={pal.glassFrame} strokeWidth="6" />
              <line x1={spec.eyes.rightCx + 48} y1={h.eyeLine - 10} x2={spec.ears.rightX - 10} y2={h.eyeLine - 12} stroke={pal.glassFrame} strokeWidth="6" />
              {/* Soft diagonal glass glint */}
              <path d={`M ${spec.eyes.leftCx - 30} ${h.eyeLine - 20} L ${spec.eyes.leftCx - 12} ${h.eyeLine + 18}`} stroke="#FFFFFF" strokeWidth="5" strokeOpacity="0.16" strokeLinecap="round" />
              <path d={`M ${spec.eyes.rightCx - 30} ${h.eyeLine - 20} L ${spec.eyes.rightCx - 12} ${h.eyeLine + 18}`} stroke="#FFFFFF" strokeWidth="5" strokeOpacity="0.16" strokeLinecap="round" />
            </g>
          )}

          {/* NOSE (bridge 360–430, base width 64u, nostrils at y=440) */}
          <g data-part="nose">
            {/* Soft side shadow */}
            <path
              d={`M ${cx + 6} ${spec.nose.bridgeTop} Q ${cx + 12} ${spec.nose.bridgeBottom - 20} ${cx + spec.nose.baseWidth / 2} ${spec.nose.nostrilY - 6} L ${cx} ${spec.nose.nostrilY + 8} Z`}
              fill={pal.skinShadow}
              opacity="0.22"
            />
            {/* Bridge highlight (light from upper-left) */}
            <path
              d={`M ${cx - 5} ${spec.nose.bridgeTop + 4} Q ${cx - 7} ${(spec.nose.bridgeTop + spec.nose.bridgeBottom) / 2} ${cx - 3} ${spec.nose.bridgeBottom - 4}`}
              fill="none"
              stroke={pal.skinHighlight}
              strokeWidth="6.5"
              strokeOpacity="0.52"
              strokeLinecap="round"
            />
            {/* Soft under-tip shadow */}
            <ellipse cx={cx} cy={spec.nose.nostrilY + 6} rx={spec.nose.baseWidth / 2 - 4} ry={10} fill={pal.skinDeepShadow} opacity="0.28" />
            {/* Tip highlight */}
            <ellipse cx={cx - 4} cy={spec.nose.bridgeBottom + 2} rx={12} ry={8} fill={pal.skinHighlight} opacity="0.48" />
            {/* Nostrils */}
            <ellipse cx={cx - 17} cy={spec.nose.nostrilY} rx={9} ry={4.6} fill={pal.skinDeepShadow} opacity="0.65" transform={`rotate(12 ${cx - 17} ${spec.nose.nostrilY})`} />
            <ellipse cx={cx + 17} cy={spec.nose.nostrilY} rx={9} ry={4.6} fill={pal.skinDeepShadow} opacity="0.65" transform={`rotate(-12 ${cx + 17} ${spec.nose.nostrilY})`} />
          </g>

          {/* MOUTH & JAW (pivots near ears, max 6 deg rotation) */}
          <g
            data-part="mouth"
            transform={`rotate(${(mv.jawDeg * 0.28).toFixed(2)} ${cx} ${h.jawAngleY - 65})`}
          >
            {/* Subtle philtrum */}
            <path d={`M ${cx - 9} ${h.noseBase + 4} Q ${cx} ${h.noseBase + 16} ${cx + 9} ${h.noseBase + 4}`} fill="none" stroke={pal.skinShadow} strokeWidth="2.6" strokeOpacity="0.25" />

            {/* Soft mouth corner shadows */}
            <circle cx={cx - mouthHalfW - 4} cy={mouthY - cornerLift * 0.5} r={8} fill={pal.skinDeepShadow} opacity="0.16" />
            <circle cx={cx + mouthHalfW + 4} cy={mouthY - cornerLift * 0.5} r={8} fill={pal.skinDeepShadow} opacity="0.16" />

            {/* Open mouth cavity (thin off-white teeth strip + tongue on open sounds / TH) */}
            {mouthOpen > 1.2 && (
              <g>
                <path
                  d={`M ${cx - mouthHalfW + 4} ${mouthY - cornerLift * 0.5}
                      Q ${cx} ${mouthY - mouthOpen * 0.25} ${cx + mouthHalfW - 4} ${mouthY - cornerLift * 0.5}
                      Q ${cx} ${mouthY + mouthOpen + 2} ${cx - mouthHalfW + 4} ${mouthY - cornerLift * 0.5} Z`}
                  fill="#3A1517"
                />
                {/* Thin off-white upper teeth strip (never a bright white bar!) */}
                <rect
                  x={cx - mouthHalfW * 0.62}
                  y={mouthY - Math.min(2.5, mouthOpen * 0.14)}
                  width={mouthHalfW * 1.24}
                  height={Math.min(7.5, Math.max(2.6, mv.teeth * 7 + mouthOpen * 0.22))}
                  rx={2.5}
                  fill="#E8E3D8"
                  opacity={mouthOpen > 2.5 || mv.teeth > 0.3 ? '0.92' : '0.4'}
                />
                {/* Tongue only on open sounds or TH */}
                {(mv.tongue > 0.25 || mouthOpen > 13) && (
                  <ellipse
                    cx={cx}
                    cy={mouthY + mouthOpen * 0.65 + mv.tongue * 3}
                    rx={mouthHalfW * (0.42 + mv.tongue * 0.1)}
                    ry={Math.max(4, mouthOpen * 0.36)}
                    fill="#B86464"
                    opacity={Math.min(0.95, 0.4 + mv.tongue * 0.55)}
                  />
                )}
              </g>
            )}

            {/* Upper lip (10u tall) */}
            <path
              d={`M ${cx - mouthHalfW} ${(mouthY - cornerLift * 0.55).toFixed(1)}
                  Q ${cx - mouthHalfW * 0.45} ${(mouthY - upperLipH - mouthOpen * 0.16).toFixed(1)} ${cx} ${(mouthY - upperLipH * 0.65 - mouthOpen * 0.16).toFixed(1)}
                  Q ${cx + mouthHalfW * 0.45} ${(mouthY - upperLipH - mouthOpen * 0.16).toFixed(1)} ${cx + mouthHalfW} ${(mouthY - cornerLift * 0.55).toFixed(1)}
                  Q ${cx} ${(mouthY + (mv.pressed > 0.4 ? 1.5 : -mouthOpen * 0.14)).toFixed(1)} ${cx - mouthHalfW} ${(mouthY - cornerLift * 0.55).toFixed(1)} Z`}
              fill={pal.lipUpper}
              stroke={pal.lipLine}
              strokeWidth="1.2"
              strokeOpacity="0.38"
            />
            {/* Lower lip (14u tall) */}
            <path
              d={`M ${cx - mouthHalfW * 0.94} ${(mouthY - cornerLift * 0.45 + mouthOpen * 0.18).toFixed(1)}
                  Q ${cx} ${(mouthY + mouthOpen * 0.85 + lowerLipH).toFixed(1)} ${cx + mouthHalfW * 0.94} ${(mouthY - cornerLift * 0.45 + mouthOpen * 0.18).toFixed(1)}
                  Q ${cx} ${(mouthY + mouthOpen * 0.82 + 2).toFixed(1)} ${cx - mouthHalfW * 0.94} ${(mouthY - cornerLift * 0.45 + mouthOpen * 0.18).toFixed(1)} Z`}
              fill={pal.lipLower}
              stroke={pal.lipLine}
              strokeWidth="1.0"
              strokeOpacity="0.28"
            />
            {/* Soft lower-lip highlight */}
            <ellipse
              cx={cx}
              cy={mouthY + mouthOpen * 0.82 + lowerLipH * 0.48}
              rx={mouthHalfW * 0.28}
              ry={2.8}
              fill="#FFFFFF"
              opacity="0.20"
            />
            {/* Soft shadow under lower lip */}
            <path
              d={`M ${cx - 24} ${(mouthY + mouthOpen * 0.85 + lowerLipH + 10).toFixed(1)} Q ${cx} ${(mouthY + mouthOpen * 0.85 + lowerLipH + 18).toFixed(1)} ${cx + 24} ${(mouthY + mouthOpen * 0.85 + lowerLipH + 10).toFixed(1)}`}
              fill="none"
              stroke={pal.skinDeepShadow}
              strokeWidth="5"
              strokeOpacity="0.22"
              strokeLinecap="round"
            />
          </g>

          {/* HAIR (3–4 overlapping layered shapes + soft highlight strands — never a flat helmet) */}
          <g data-part="hair">
            {judgeId === 'judge_male' && (
              <>
                {/* Modern tapered executive crop with lifted side-sweep */}
                <path
                  d={`M ${cx - hw - 1} ${h.browLine + 6} C ${cx - hw - 8} ${h.skullTop - 26} ${cx - 58} ${h.skullTop - 48} ${cx + 20} ${h.skullTop - 46} C ${cx + hw + 10} ${h.skullTop - 32} ${cx + hw + 8} ${h.skullTop + 82} ${cx + hw + 1} ${h.browLine + 8} C ${cx + hw - 6} ${h.hairline + 34} ${cx + 98} ${h.hairline + 4} ${cx + 38} ${h.hairline + 8} C ${cx - 18} ${h.hairline + 12} ${cx - 82} ${h.hairline + 4} ${cx - hw + 10} ${h.hairline + 36} Z`}
                  fill={`url(#hairGrad-${uid})`}
                />
                {/* Sweeping modern textured quiff/wave */}
                <path
                  d={`M ${cx - 96} ${h.hairline + 14} C ${cx - 64} ${h.skullTop - 38} ${cx + 56} ${h.skullTop - 46} ${cx + 122} ${h.hairline + 6} C ${cx + 76} ${h.hairline - 12} ${cx - 14} ${h.hairline + 4} ${cx - 96} ${h.hairline + 14} Z`}
                  fill={pal.hairBase}
                />
                {/* Clean side part & neat tapered silver temples */}
                <path d={`M ${cx - 54} ${h.skullTop - 20} Q ${cx - 46} ${h.hairline - 6} ${cx - 40} ${h.hairline + 12}`} stroke={pal.hairDark} strokeWidth="3.5" opacity="0.58" fill="none" strokeLinecap="round" />
                <path d={`M ${cx - hw + 4} ${h.browLine - 16} Q ${cx - hw + 15} ${h.hairline + 54} ${cx - hw + 21} ${h.hairline + 24}`} stroke={pal.hairGrey} strokeWidth="6" strokeLinecap="round" opacity="0.48" fill="none" />
                <path d={`M ${cx + hw - 4} ${h.browLine - 16} Q ${cx + hw - 15} ${h.hairline + 54} ${cx + hw - 21} ${h.hairline + 24}`} stroke={pal.hairGrey} strokeWidth="6" strokeLinecap="round" opacity="0.48" fill="none" />
                {/* Glossy modern highlight ribbon */}
                <path d={`M ${cx - 72} ${h.skullTop + 4} Q ${cx + 4} ${h.skullTop - 28} ${cx + 76} ${h.skullTop + 2}`} stroke={pal.hairHighlight} strokeWidth="4.5" opacity="0.42" fill="none" strokeLinecap="round" />
                <path d={`M ${cx - 28} ${h.skullTop + 18} Q ${cx + 30} ${h.skullTop - 4} ${cx + 88} ${h.hairline + 2}`} stroke={pal.hairHighlight} strokeWidth="3" opacity="0.32" fill="none" strokeLinecap="round" />
              </>
            )}

            {judgeId === 'judge_female' && (
              <>
                {/* Modern soft side-parted curtain wave */}
                <path
                  d={`M ${cx - hw - 16} ${h.eyeLine + 24} C ${cx - hw - 20} ${h.skullTop - 26} ${cx - 60} ${h.skullTop - 46} ${cx + 6} ${h.skullTop - 46} C ${cx + 64} ${h.skullTop - 46} ${cx + hw + 20} ${h.skullTop - 26} ${cx + hw + 16} ${h.eyeLine + 24} C ${cx + hw + 2} ${h.hairline + 42} ${cx + 78} ${h.hairline + 8} ${cx + 10} ${h.hairline + 12} C ${cx - 58} ${h.hairline + 8} ${cx - hw - 2} ${h.hairline + 42} ${cx - hw - 16} ${h.eyeLine + 24} Z`}
                  fill={`url(#hairGrad-${uid})`}
                />
                {/* Soft curtain sweep & delicate face-framing layers */}
                <path d={`M ${cx - 24} ${h.skullTop - 34} Q ${cx - 16} ${h.hairline - 12} ${cx - 10} ${h.hairline + 12}`} stroke={pal.hairDark} strokeWidth="3.5" opacity="0.52" fill="none" strokeLinecap="round" />
                <path d={`M ${cx - 98} ${h.skullTop + 20} Q ${cx - 28} ${h.skullTop - 18} ${cx + 58} ${h.skullTop + 4}`} stroke={pal.hairHighlight} strokeWidth="5" opacity="0.36" fill="none" strokeLinecap="round" />
                <path d={`M ${cx + 18} ${h.skullTop + 2} Q ${cx + 90} ${h.skullTop + 20} ${cx + 126} ${h.hairline + 42}`} stroke={pal.hairHighlight} strokeWidth="4" opacity="0.3" fill="none" strokeLinecap="round" />
              </>
            )}

            {judgeId === 'judge_prof' && (
              <>
                {/* Modern refined swept silver-streaked academic crop */}
                <path
                  d={`M ${cx - hw - 1} ${h.browLine + 6} C ${cx - hw - 8} ${h.skullTop - 22} ${cx - 60} ${h.skullTop - 44} ${cx + 8} ${h.skullTop - 42} C ${cx + 68} ${h.skullTop - 42} ${cx + hw + 10} ${h.skullTop - 20} ${cx + hw + 1} ${h.browLine + 6} C ${cx + hw - 10} ${h.hairline + 32} ${cx + 92} ${h.hairline + 6} ${cx + 30} ${h.hairline + 14} C ${cx - 24} ${h.hairline + 6} ${cx - 86} ${h.hairline + 24} ${cx - hw + 10} ${h.hairline + 34} Z`}
                  fill={`url(#hairGrad-${uid})`}
                />
                <path d={`M ${cx - 48} ${h.skullTop - 18} Q ${cx - 42} ${h.hairline - 6} ${cx - 34} ${h.hairline + 10}`} stroke={pal.hairDark} strokeWidth="3" opacity="0.5" fill="none" strokeLinecap="round" />
                <path d={`M ${cx - 86} ${h.skullTop + 12} Q ${cx - 14} ${h.skullTop - 22} ${cx + 76} ${h.skullTop + 10}`} stroke={pal.hairGrey} strokeWidth="5.5" opacity="0.52" fill="none" strokeLinecap="round" />
                <path d={`M ${cx - 46} ${h.skullTop + 34} Q ${cx + 16} ${h.skullTop + 6} ${cx + 82} ${h.hairline + 8}`} stroke={pal.hairHighlight} strokeWidth="3.8" opacity="0.44" fill="none" strokeLinecap="round" />
              </>
            )}

            {(judgeId === 'judge_meera' || judgeId === 'judge_priya' || judgeId === 'judge_lakshmi') && (
              <>
                {/* Modern glossy side-parted sleek bob / soft wave */}
                <path
                  d={`M ${cx - hw - 16} ${h.eyeLine + 24} C ${cx - hw - 20} ${h.skullTop - 26} ${cx - 60} ${h.skullTop - 46} ${cx + 4} ${h.skullTop - 46} C ${cx + 62} ${h.skullTop - 46} ${cx + hw + 20} ${h.skullTop - 26} ${cx + hw + 16} ${h.eyeLine + 24} C ${cx + hw + 2} ${h.hairline + 42} ${cx + 76} ${h.hairline + 8} ${cx + 10} ${h.hairline + 12} C ${cx - 60} ${h.hairline + 8} ${cx - hw - 2} ${h.hairline + 42} ${cx - hw - 16} ${h.eyeLine + 24} Z`}
                  fill={`url(#hairGrad-${uid})`}
                />
                <path d={`M ${cx - 26} ${h.skullTop - 32} Q ${cx - 18} ${h.hairline - 10} ${cx - 12} ${h.hairline + 10}`} stroke={pal.hairDark} strokeWidth="3" opacity="0.45" fill="none" strokeLinecap="round" />
                <path d={`M ${cx - 90} ${h.skullTop + 18} Q ${cx - 20} ${h.skullTop - 16} ${cx + 64} ${h.skullTop + 8}`} stroke={pal.hairHighlight} strokeWidth="4.8" opacity="0.38" fill="none" strokeLinecap="round" />
                {judgeId === 'judge_lakshmi' && (
                  <>
                    {/* Delicate beaded spectacle chain */}
                    <path d={`M ${cx - hw - 2} ${h.eyeLine + 6} Q ${cx - hw - 16} 475 ${cx - 122} 578`} fill="none" stroke={pal.metal} strokeWidth="3" strokeDasharray="3 5" opacity="0.88" />
                    <path d={`M ${cx + hw + 2} ${h.eyeLine + 6} Q ${cx + hw + 16} 475 ${cx + 122} 578`} fill="none" stroke={pal.metal} strokeWidth="3" strokeDasharray="3 5" opacity="0.88" />
                  </>
                )}
              </>
            )}

            {judgeId === 'judge_imran' && (
              <>
                {/* Crisp modern tapered crop with clean side sweep */}
                <path
                  d={`M ${cx - hw - 1} ${h.browLine + 6} C ${cx - hw - 8} ${h.skullTop - 24} ${cx - 56} ${h.skullTop - 44} ${cx + 12} ${h.skullTop - 42} C ${cx + 66} ${h.skullTop - 42} ${cx + hw + 10} ${h.skullTop - 22} ${cx + hw + 1} ${h.browLine + 6} C ${cx + hw - 10} ${h.hairline + 34} ${cx + 82} ${h.hairline + 8} ${cx + 16} ${h.hairline + 12} C ${cx - 52} ${h.hairline + 10} ${cx - hw + 8} ${h.hairline + 34} ${cx - hw - 1} ${h.browLine + 6} Z`}
                  fill={`url(#hairGrad-${uid})`}
                />
                <path d={`M ${cx - 64} ${h.skullTop + 10} Q ${cx + 4} ${h.skullTop - 20} ${cx + 72} ${h.skullTop + 8}`} stroke={pal.hairHighlight} strokeWidth="4" opacity="0.34" fill="none" strokeLinecap="round" />
                {/* Neat trimmed salt-and-pepper beard */}
                <path
                  d={`M ${cx - jawHalf + 6} ${h.jawAngleY - 22} Q ${cx - jawHalf - 2} ${h.chinBottom - 4} ${cx} ${h.chinBottom + 18} Q ${cx + jawHalf + 2} ${h.chinBottom - 4} ${cx + jawHalf - 6} ${h.jawAngleY - 22} Q ${cx + 68} ${h.mouthLine + 20} ${cx + 42} ${h.mouthLine + 22} L ${cx - 42} ${h.mouthLine + 22} Q ${cx - 68} ${h.mouthLine + 20} ${cx - jawHalf + 6} ${h.jawAngleY - 22} Z`}
                  fill={pal.hairBase}
                  opacity="0.72"
                />
              </>
            )}

            {judgeId === 'judge_harpreet' && (
              <>
                {/* Crisp formal Sikh Dastar / Turban */}
                <path
                  d={`M ${cx - hw - 24} ${h.browLine + 12} C ${cx - hw - 36} ${h.skullTop - 40} ${cx - 95} ${h.skullTop - 92} ${cx} ${h.skullTop - 86} C ${cx + 95} ${h.skullTop - 92} ${cx + hw + 36} ${h.skullTop - 40} ${cx + hw + 24} ${h.browLine + 12} C ${cx + 100} ${h.hairline + 16} ${cx + 22} ${h.hairline + 58} ${cx} ${h.hairline + 62} C ${cx - 22} ${h.hairline + 58} ${cx - 100} ${h.hairline + 16} ${cx - hw - 24} ${h.browLine + 12} Z`}
                  fill={activeOutfit.turbanColor || '#1E3A5F'}
                />
                {/* Layered diagonal turban folds */}
                <path d={`M ${cx - hw - 8} ${h.hairline + 26} Q ${cx - 20} ${h.skullTop - 22} ${cx + hw + 10} ${h.hairline - 12}`} fill="none" stroke="#FFFFFF" strokeWidth="4" opacity="0.16" />
                <path d={`M ${cx - hw - 14} ${h.hairline + 52} Q ${cx - 12} ${h.hairline - 14} ${cx + hw + 14} ${h.hairline + 16}`} fill="none" stroke="#0F172A" strokeWidth="4" opacity="0.22" />
                {/* Full neat beard */}
                <path
                  d={`M ${cx - jawHalf + 4} ${h.jawAngleY - 26} Q ${cx - jawHalf - 6} ${h.chinBottom + 2} ${cx} ${h.chinBottom + 28} Q ${cx + jawHalf + 6} ${h.chinBottom + 2} ${cx + jawHalf - 4} ${h.jawAngleY - 26} Q ${cx + 76} ${h.mouthLine + 20} ${cx + 46} ${h.mouthLine + 22} L ${cx - 46} ${h.mouthLine + 22} Q ${cx - 76} ${h.mouthLine + 20} ${cx - jawHalf + 4} ${h.jawAngleY - 26} Z`}
                  fill={pal.hairBase}
                  opacity="0.82"
                />
              </>
            )}
          </g>
        </g>

        {/* CONNECTED 2-BONE IK SLEEVE CAPSULES + TAILORED CUFFS + SHAPE-KEY MORPHED HANDS */}
        {pose.leftHandVisible && (() => {
          const sx = spec.arms.leftShoulderX;
          const sy = spec.arms.shoulderY + pose.breathShoulderY;
          const wx = spec.arms.leftShoulderX + 20 + pose.leftHandX;
          const wy = 1020 - pose.leftHandY;
          const elbow = solveTwoBoneElbow(sx, sy, wx, wy, spec.arms.upperLength, spec.arms.forearmLength, -1);
          let ang = (Math.atan2(wy - elbow.ey, wx - elbow.ex) * 180) / Math.PI + 90;
          if (ang > 180) ang -= 360;
          if (ang < -180) ang += 360;
          const forearmTiltDeg = Math.max(-22, Math.min(22, ang * 0.2));
          return (
            <g data-part="left-arm-chain">
              <CatmullSleeveTube
                sx={sx}
                sy={sy}
                ex={elbow.ex}
                ey={elbow.ey}
                wx={wx}
                wy={wy + 16}
                fill={`url(#suitGrad-${uid})`}
                shadow={pal.suitDark}
                highlight="#FFFFFF"
              />
              <g transform={`translate(${wx.toFixed(1)}, ${wy.toFixed(1)}) rotate(${forearmTiltDeg.toFixed(1)})`}>
                <rect x="-26" y="4" width="52" height="14" rx="5" fill="#F8FAFC" opacity="0.92" stroke={pal.suitDark} strokeWidth="1.4" strokeOpacity="0.25" />
                <HandRig
                  side="left"
                  geometry={pose.leftHandGeom}
                  palette={pal}
                  uid={uid}
                  showPage={pose.pageProgress > 0.14}
                  isFemale={spec.isFemale}
                />
              </g>
            </g>
          );
        })()}

        {pose.rightHandVisible && (() => {
          const sx = spec.arms.rightShoulderX;
          const sy = spec.arms.shoulderY + pose.breathShoulderY;
          const wx = spec.arms.rightShoulderX - 20 + pose.rightHandX;
          const wy = 1020 - pose.rightHandY;
          const elbow = solveTwoBoneElbow(sx, sy, wx, wy, spec.arms.upperLength, spec.arms.forearmLength, 1);
          let ang = (Math.atan2(wy - elbow.ey, wx - elbow.ex) * 180) / Math.PI + 90;
          if (ang > 180) ang -= 360;
          if (ang < -180) ang += 360;
          const forearmTiltDeg = Math.max(-22, Math.min(22, ang * 0.2));
          return (
            <g data-part="right-arm-chain">
              <CatmullSleeveTube
                sx={sx}
                sy={sy}
                ex={elbow.ex}
                ey={elbow.ey}
                wx={wx}
                wy={wy + 16}
                fill={`url(#suitGrad-${uid})`}
                shadow={pal.suitDark}
                highlight="#DCEEFF"
              />
              <g transform={`translate(${wx.toFixed(1)}, ${wy.toFixed(1)}) rotate(${(forearmTiltDeg + pose.drinkGlassTiltDeg).toFixed(1)})`}>
                <rect x="-26" y="4" width="52" height="14" rx="5" fill="#F8FAFC" opacity="0.92" stroke={pal.suitDark} strokeWidth="1.4" strokeOpacity="0.25" />
                <HandRig
                  side="right"
                  geometry={pose.rightHandGeom}
                  palette={pal}
                  uid={uid}
                  showPen={pose.penProgress > 0.14}
                  showGlass={pose.drinkProgress > 0.14}
                  isFemale={spec.isFemale}
                />
              </g>
            </g>
          );
        })()}
      </g>

      {showLandmarks && <LandmarkOverlay spec={spec} />}
    </svg>
  );
}
