import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { AvatarActivity, AvatarEmotion, JudgeId, Viseme } from '@/src/types';
import { JUDGES } from '@/src/constants/config';

export type StageComposition =
  | 'laptop'
  | 'tablet-portrait'
  | 'phone-portrait'
  | 'phone-landscape';

interface IllustratedOfficeProps {
  judgeId: JudgeId;
  activity: AvatarActivity;
  emotion: AvatarEmotion;
  viseme: Viseme;
  reducedMotion?: boolean;
  lookingAtFile?: boolean;
  noddingPulse?: boolean;
  /** Optional deterministic overrides for visual QA preview (#interview-preview) */
  forceBlink?: boolean;
  forceSpeaking?: boolean;
  hideNameplate?: boolean;
  /** Optional explicit composition mode (otherwise auto-measured from container) */
  compositionOverride?: StageComposition;
  className?: string;
}

export type ExpressionState =
  | 'neutral'
  | 'blink'
  | 'mouth_small'
  | 'mouth_open'
  | 'smile'
  | 'listening'
  | 'thinking';

export const EXPRESSION_STATES: ExpressionState[] = [
  'neutral',
  'blink',
  'mouth_small',
  'mouth_open',
  'smile',
  'listening',
  'thinking',
];

type CharacterSlug = 'ananya' | 'rohan' | 'nandhini' | 'karthik';

function mapJudgeToSlug(judgeId: JudgeId): CharacterSlug {
  if (judgeId === 'judge_karthik') return 'karthik';
  if (judgeId === 'judge_male' || judgeId === 'judge_imran' || judgeId === 'judge_harpreet') return 'rohan';
  if (judgeId === 'judge_prof' || judgeId === 'judge_meera' || judgeId === 'judge_lakshmi') return 'nandhini';
  return 'ananya';
}

/**
 * Single master anatomical skeleton coordinate system (center X = 640).
 * Every layer (chair, hair, continuous torso/arms, neck, face, desk, paper,
 * forearms, cuffs, and clasped hands) is anchored to these exact points.
 */
const SK = {
  cx: 640,
  hairTopY: 164,
  skullTopY: 184,
  browY: 256,
  eyeY: 274,
  eyeL: 612,
  eyeR: 668,
  earTopY: 264,
  earBotY: 304,
  noseBaseY: 304,
  mouthY: 326,
  chinY: 362,
  neckTopY: 344,
  neckBaseY: 416,
  headPivotY: 376,
  shoulderL: { x: 516, y: 424 },
  shoulderR: { x: 764, y: 424 },
  elbowL: { x: 484, y: 522 },
  elbowR: { x: 796, y: 522 },
  wristL: { x: 590, y: 586 },
  wristR: { x: 690, y: 586 },
  handsCy: 584,
  deskTopY: 550,
  deskFrontY: 636,
  breatheAnchorY: 590,
} as const;

interface CharacterPalette {
  wallTop: string;
  wallBottom: string;
  wallFill: string;
  wainscot: string;
  skin: string;
  skinMid: string;
  skinShade: string;
  skinDeep: string;
  cheekWarm: string;
  hairDeep: string;
  hairBase: string;
  hairMid: string;
  hairHighlight: string;
  hairSilver?: string;
  eyeIrisOuter: string;
  eyeIrisInner: string;
  eyeRim: string;
  lipUpper: string;
  lipLower: string;
  outfitPrimary: string;
  outfitShade: string;
  outfitDeep: string;
  outfitLight: string;
  outfitSecondary: string;
  outfitSecondaryShade: string;
  accent: string;
  deskTop: string;
  deskFront: string;
}

const PALETTES: Record<CharacterSlug, CharacterPalette> = {
  ananya: {
    wallTop: '#F6EEE3',
    wallBottom: '#E3D0B6',
    wallFill: '#E8D8C1',
    wainscot: '#C3A580',
    skin: '#D69B74',
    skinMid: '#C3865F',
    skinShade: '#A66A48',
    skinDeep: '#844F32',
    cheekWarm: '#C96F62',
    hairDeep: '#160E0A',
    hairBase: '#251711',
    hairMid: '#3C251A',
    hairHighlight: '#633E2C',
    eyeIrisOuter: '#351E11',
    eyeIrisInner: '#784E30',
    eyeRim: '#1E1109',
    lipUpper: '#964945',
    lipLower: '#B45F5A',
    outfitPrimary: '#1A6665',
    outfitShade: '#134D4C',
    outfitDeep: '#0D3635',
    outfitLight: '#28807E',
    outfitSecondary: '#F6E7CC',
    outfitSecondaryShade: '#DCC39B',
    accent: '#D4983A',
    deskTop: '#8C5834',
    deskFront: '#59331B',
  },
  rohan: {
    wallTop: '#EBF0F6',
    wallBottom: '#CFDCE9',
    wallFill: '#D4DFEB',
    wainscot: '#97A8BC',
    skin: '#C78B65',
    skinMid: '#B47651',
    skinShade: '#975E3D',
    skinDeep: '#78472C',
    cheekWarm: '#B86A5A',
    hairDeep: '#141110',
    hairBase: '#231D1A',
    hairMid: '#3A302B',
    hairHighlight: '#5A4D44',
    eyeIrisOuter: '#2F1C10',
    eyeIrisInner: '#6D472D',
    eyeRim: '#1A110B',
    lipUpper: '#8A4E44',
    lipLower: '#A46257',
    outfitPrimary: '#223A54',
    outfitShade: '#182A3E',
    outfitDeep: '#101C2A',
    outfitLight: '#335272',
    outfitSecondary: '#E3EDF8',
    outfitSecondaryShade: '#BECFDF',
    accent: '#3B82A6',
    deskTop: '#7B4E2F',
    deskFront: '#4E2F1A',
  },
  nandhini: {
    wallTop: '#F4EBE8',
    wallBottom: '#DFCBC6',
    wallFill: '#E2CFCA',
    wainscot: '#B4938A',
    skin: '#AC724F',
    skinMid: '#99603F',
    skinShade: '#7C482C',
    skinDeep: '#5D331E',
    cheekWarm: '#A8564B',
    hairDeep: '#121012',
    hairBase: '#1F1B1D',
    hairMid: '#363034',
    hairHighlight: '#5A5256',
    hairSilver: '#BCB8BE',
    eyeIrisOuter: '#29170D',
    eyeIrisInner: '#5E3D26',
    eyeRim: '#160D08',
    lipUpper: '#7D3539',
    lipLower: '#994B4F',
    outfitPrimary: '#6D2136',
    outfitShade: '#4F1626',
    outfitDeep: '#360D19',
    outfitLight: '#892E47',
    outfitSecondary: '#D8A24A',
    outfitSecondaryShade: '#B57E2B',
    accent: '#E8C57D',
    deskTop: '#6E4226',
    deskFront: '#442614',
  },
  karthik: {
    wallTop: '#EAEFE8',
    wallBottom: '#CFD9CE',
    wallFill: '#D2DCD1',
    wainscot: '#96A593',
    skin: '#BC805A',
    skinMid: '#A86C47',
    skinShade: '#8B5536',
    skinDeep: '#6C3E24',
    cheekWarm: '#AD6152',
    hairDeep: '#111214',
    hairBase: '#1E2024',
    hairMid: '#35383D',
    hairHighlight: '#565A61',
    eyeIrisOuter: '#2B1A0F',
    eyeIrisInner: '#634129',
    eyeRim: '#170E08',
    lipUpper: '#834940',
    lipLower: '#9E5E53',
    outfitPrimary: '#293F3A',
    outfitShade: '#1D2D29',
    outfitDeep: '#121E1B',
    outfitLight: '#3B5750',
    outfitSecondary: '#F1F4F1',
    outfitSecondaryShade: '#CFD7CF',
    accent: '#C9964B',
    deskTop: '#7A4C2C',
    deskFront: '#4C2D18',
  },
};

const DUST_PARTICLES = [
  { x: 185, y: 162, r: 1.9, d: '0s' },
  { x: 245, y: 238, r: 1.6, d: '1.2s' },
  { x: 305, y: 192, r: 2.1, d: '2.1s' },
  { x: 360, y: 300, r: 1.7, d: '0.7s' },
  { x: 252, y: 365, r: 1.8, d: '2.8s' },
  { x: 400, y: 215, r: 1.4, d: '1.6s' },
];

const BOOKS_TOP = [
  { x: 1044, y: 138, w: 17, h: 68, c: '#B44C43' },
  { x: 1063, y: 149, w: 15, h: 57, c: '#2F6B68' },
  { x: 1080, y: 134, w: 19, h: 72, c: '#D09B3E' },
  { x: 1101, y: 153, w: 15, h: 53, c: '#39557A' },
  { x: 1118, y: 143, w: 17, h: 63, c: '#7C4D5D' },
  { x: 1138, y: 156, w: 16, h: 50, c: '#5B7048', tilt: 8 },
];

const BOOKS_MID = [
  { x: 1044, y: 244, w: 18, h: 64, c: '#34495E' },
  { x: 1064, y: 256, w: 15, h: 52, c: '#C67B47' },
  { x: 1082, y: 240, w: 19, h: 68, c: '#486E58' },
  { x: 1104, y: 250, w: 16, h: 58, c: '#8D3E4B' },
  { x: 1122, y: 258, w: 18, h: 50, c: '#2D5A7B' },
  { x: 1143, y: 247, w: 15, h: 61, c: '#B68A40' },
  { x: 1161, y: 252, w: 20, h: 56, c: '#4A5568' },
  { x: 1184, y: 244, w: 18, h: 64, c: '#7B4E3C' },
];

/**
 * Woven 3-strand interlocking braid sections for Ananya.
 * Each section renders left, right, and center curved overlapping plaits that
 * taper organically from the shoulder down to a gold hair tie and tassel.
 */
const BRAID_SECTIONS = [
  { y: 374, x: 567, w: 13.5, h: 19, tilt: 7 },
  { y: 392, x: 564, w: 13.0, h: 19, tilt: 6 },
  { y: 410, x: 561, w: 12.2, h: 18.5, tilt: 5 },
  { y: 428, x: 558, w: 11.4, h: 18, tilt: 4 },
  { y: 445, x: 556, w: 10.6, h: 17, tilt: 3 },
  { y: 461, x: 554, w: 9.7, h: 16, tilt: 2 },
  { y: 476, x: 552.5, w: 8.8, h: 15, tilt: 1.5 },
  { y: 490, x: 551.5, w: 7.8, h: 14, tilt: 1 },
];

function detectComposition(width: number, height: number): StageComposition {
  if (height <= 420 && width > height) return 'phone-landscape';
  if (width < 600 && height >= width) return 'phone-portrait';
  if (width < 920 && height >= width) return 'tablet-portrait';
  if (width / Math.max(1, height) >= 2.65) return 'phone-landscape';
  return 'laptop';
}

function computeViewBox(
  composition: StageComposition,
  width: number,
  height: number
): string {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const ar = safeW / safeH;

  if (composition === 'phone-portrait') {
    // Head, generous headroom, shoulders, forearms, clasped hands fill the stage.
    // Ensure desk stays <= 25% of stage height and elbows (476..804) always fit.
    const minW = 430;
    const vbW = Math.max(minW, 560 * ar);
    const vbH = vbW / ar;
    // Place desk top (y=550) so bottom desk band is <= 23% on tall phones
    const maxDeskBand = Math.min(148, vbH * 0.24);
    const vbBottom = SK.deskTopY + maxDeskBand;
    const vbTop = Math.min(132, vbBottom - vbH);
    const finalBottom = vbTop + vbH;
    // Guard against crown clipping on very short portrait viewports (e.g. 320x568)
    const adjustedTop = vbTop > 130 ? 128 : vbTop;
    const adjustedH = finalBottom - adjustedTop;
    const adjustedW = adjustedH * ar;
    const vbX = SK.cx - adjustedW / 2;
    return `${vbX.toFixed(1)} ${adjustedTop.toFixed(1)} ${adjustedW.toFixed(1)} ${adjustedH.toFixed(1)}`;
  }

  if (composition === 'tablet-portrait') {
    // Tighter office composition, character dead center, clock/certificates/lamp visible
    const vbH = 660;
    const vbW = Math.max(620, vbH * ar);
    const actualH = vbW / ar;
    const vbTop = 640 - actualH * 0.94;
    const vbX = SK.cx - vbW / 2;
    return `${vbX.toFixed(1)} ${Math.min(52, vbTop).toFixed(1)} ${vbW.toFixed(1)} ${actualH.toFixed(1)}`;
  }

  if (composition === 'phone-landscape') {
    // Wide compact framing with full headroom above hair crown and desk in bottom quarter
    const vbH = 568;
    const vbW = vbH * ar;
    const vbTop = 104;
    const vbX = SK.cx - vbW / 2;
    return `${vbX.toFixed(1)} ${vbTop.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`;
  }

  // Laptop & landscape tablet: full office with full-bleed wall extending past sides
  const vbH = 720;
  const vbW = vbH * ar;
  const vbTop = 0;
  const vbX = SK.cx - vbW / 2;
  return `${vbX.toFixed(1)} ${vbTop.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`;
}

/**
 * Pure layered SVG 2D interview office stage.
 * Zero external artwork files required.
 * Single anatomical skeleton coordinate system with edge-to-edge room background,
 * continuous torso/arms/forearms, relaxed clasped hands, multi-strand hair/braid,
 * and dedicated responsive compositions across phone, tablet, and laptop viewports.
 */
export function IllustratedOffice({
  judgeId,
  activity,
  emotion,
  viseme,
  reducedMotion = false,
  lookingAtFile = false,
  noddingPulse = false,
  forceBlink = false,
  forceSpeaking = false,
  hideNameplate = false,
  compositionOverride,
  className = '',
}: IllustratedOfficeProps) {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const judge = JUDGES[judgeId] || JUDGES.judge_female;
  const firstName = (judge?.name || 'Ananya').split(/\s+/)[0];
  const roleLabel = judge?.title || 'Interviewer';
  const slug = mapJudgeToSlug(judgeId);
  const p = PALETTES[slug];

  const [autoBlinking, setAutoBlinking] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [nowTime, setNowTime] = useState(() => new Date());
  const [stageSize, setStageSize] = useState({ w: 1280, h: 720 });
  const stageRef = useRef<HTMLDivElement | null>(null);

  const isBlinking = forceBlink || autoBlinking;
  const isSpeaking = forceSpeaking || activity === 'speaking';
  const activeViseme: Viseme = forceSpeaking ? (viseme === 'rest' ? 'aa' : viseme) : viseme;
  const idPrefix = `${reactId}-${slug}`;

  // Observe container dimensions to select true responsive composition with zero side bars
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 4 && rect.height > 4) {
        setStageSize((prev) =>
          Math.abs(prev.w - rect.width) > 1 || Math.abs(prev.h - rect.height) > 1
            ? { w: rect.width, h: rect.height }
            : prev
        );
      }
    };

    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const composition: StageComposition =
    compositionOverride ?? detectComposition(stageSize.w, stageSize.h);
  const hideSideFurniture = composition === 'phone-portrait';
  const hideOuterFurniture = composition === 'tablet-portrait';
  const computedViewBox = useMemo(
    () => computeViewBox(composition, stageSize.w, stageSize.h),
    [composition, stageSize.w, stageSize.h]
  );

  // Live real-time wall clock (skip interval churn inside static preview matrix frames)
  useEffect(() => {
    if (compositionOverride) return;
    const tick = window.setInterval(() => setNowTime(new Date()), 1000);
    return () => window.clearInterval(tick);
  }, [compositionOverride]);

  // Natural quick ~130ms blink (< 0.2s) every 3.2–5.9s; eyes always open otherwise
  useEffect(() => {
    if (reducedMotion || forceBlink) {
      setAutoBlinking(false);
      return;
    }
    let timeoutId: number | null = null;
    let openId: number | null = null;

    const scheduleNext = () => {
      const delay = 3200 + Math.random() * 2700;
      timeoutId = window.setTimeout(() => {
        setAutoBlinking(true);
        openId = window.setTimeout(() => {
          setAutoBlinking(false);
          scheduleNext();
        }, 130);
      }, delay);
    };

    scheduleNext();
    return () => {
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      if (openId !== null) window.clearTimeout(openId);
      setAutoBlinking(false);
    };
  }, [reducedMotion, forceBlink]);

  const activeState: ExpressionState = useMemo(() => {
    if (isSpeaking) {
      if (activeViseme === 'aa' || activeViseme === 'oo' || activeViseme === 'ee' || activeViseme === 'uu') {
        return 'mouth_open';
      }
      if (activeViseme === 'fv' || activeViseme === 'mbp' || activeViseme === 'th') {
        return 'mouth_small';
      }
      if (activeViseme === 'closed-smile') return 'smile';
      if (isBlinking) return 'blink';
      return 'neutral';
    }
    if (isBlinking) return 'blink';
    if (activity === 'thinking') return 'thinking';
    if (activity === 'listening') return 'listening';
    if (emotion === 'pleased' || emotion === 'encouraging') return 'smile';
    return 'neutral';
  }, [activeViseme, activity, emotion, isBlinking, isSpeaking]);

  // Real-time clock hand angles
  const seconds = nowTime.getSeconds();
  const minutes = nowTime.getMinutes() + seconds / 60;
  const hours = (nowTime.getHours() % 12) + minutes / 60;
  const secDeg = seconds * 6;
  const minDeg = minutes * 6;
  const hrDeg = hours * 30;

  // Cohesive subtle head motion — head, neck, ears, hair & features rotate around middle of neck (<= 4 deg)
  const rawHeadTilt = lookingAtFile
    ? 4.0
    : activity === 'listening'
      ? -1.6
      : activity === 'thinking'
        ? 2.2
        : noddingPulse
          ? 1.6
          : forceSpeaking
            ? -1.1
            : 0;
  const headTilt = Math.max(-4, Math.min(4, rawHeadTilt));
  const headDropY = lookingAtFile ? 4.0 : noddingPulse ? 2.0 : 0;
  const browLift =
    activity === 'listening' || emotion === 'encouraging'
      ? -2.0
      : activity === 'thinking'
        ? 1.4
        : 0;
  const pupilY = lookingAtFile ? 2.4 : activity === 'thinking' ? -1.1 : 0;

  const headTransform = `translate(0px, ${headDropY}px) rotate(${headTilt}deg)`;
  const headStyle = {
    transformOrigin: `${SK.cx}px ${SK.headPivotY}px`,
    transform: headTransform,
    transition: reducedMotion ? undefined : 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    setParallax({ x: Math.max(-1, Math.min(1, nx)), y: Math.max(-1, Math.min(1, ny)) });
  };

  // Audio-driven natural lips & viseme shapes
  const renderMouth = () => {
    const cx = SK.cx;
    const cy = SK.mouthY;

    if (isSpeaking && (activeViseme === 'aa' || activeViseme === 'oo')) {
      const rx = activeViseme === 'oo' ? 9.5 : 15.2;
      const ry = activeViseme === 'oo' ? 8.8 : 9.8;
      return (
        <g>
          {/* Soft philtrum */}
          <path d={`M ${cx - 3.5} ${cy - 14} Q ${cx - 2} ${cy - 8} ${cx - 2.5} ${cy - 4.5} M ${cx + 3.5} ${cy - 14} Q ${cx + 2} ${cy - 8} ${cx + 2.5} ${cy - 4.5}`} fill="none" stroke={p.skinShade} strokeWidth="0.9" opacity="0.28" strokeLinecap="round" />
          {/* Open cavity */}
          <path
            d={`M ${cx - rx} ${cy} Q ${cx} ${cy - ry * 0.62} ${cx + rx} ${cy} Q ${cx} ${cy + ry * 1.48} ${cx - rx} ${cy} Z`}
            fill="#4B1919"
          />
          {/* Upper teeth arc */}
          <path
            d={`M ${cx - rx * 0.72} ${cy - 0.5} Q ${cx} ${cy - ry * 0.42} ${cx + rx * 0.72} ${cy - 0.5} Q ${cx} ${cy + 2.4} ${cx - rx * 0.72} ${cy - 0.5} Z`}
            fill="#F7F1E8"
          />
          {/* Soft tongue hint */}
          <ellipse cx={cx} cy={cy + ry * 0.72} rx={rx * 0.46} ry={ry * 0.34} fill="#BC6260" />
          {/* Lip border */}
          <path
            d={`M ${cx - rx - 1.5} ${cy} Q ${cx - rx * 0.42} ${cy - ry * 0.85} ${cx} ${cy - ry * 0.5} Q ${cx + rx * 0.42} ${cy - ry * 0.85} ${cx + rx + 1.5} ${cy}`}
            fill="none"
            stroke={p.lipUpper}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d={`M ${cx - rx - 1} ${cy + 0.5} Q ${cx} ${cy + ry * 1.55} ${cx + rx + 1} ${cy + 0.5}`}
            fill="none"
            stroke={p.lipLower}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </g>
      );
    }

    if (isSpeaking && (activeViseme === 'ee' || activeViseme === 'uu')) {
      const w = activeViseme === 'uu' ? 11 : 16.5;
      const h = activeViseme === 'uu' ? 7 : 6.2;
      return (
        <g>
          <path
            d={`M ${cx - w} ${cy} Q ${cx} ${cy - h * 0.45} ${cx + w} ${cy} Q ${cx} ${cy + h * 1.35} ${cx - w} ${cy} Z`}
            fill="#4D1B1A"
          />
          {activeViseme === 'ee' && (
            <path d={`M ${cx - w * 0.7} ${cy + 0.4} L ${cx + w * 0.7} ${cy + 0.4}`} stroke="#F7F1E8" strokeWidth="2.8" strokeLinecap="round" />
          )}
          <path d={`M ${cx - w} ${cy} Q ${cx} ${cy - h * 0.5} ${cx + w} ${cy}`} fill="none" stroke={p.lipUpper} strokeWidth="2.4" strokeLinecap="round" />
          <path d={`M ${cx - w} ${cy + 0.5} Q ${cx} ${cy + h * 1.4} ${cx + w} ${cy + 0.5}`} fill="none" stroke={p.lipLower} strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );
    }

    if (isSpeaking && (activeViseme === 'fv' || activeViseme === 'mbp' || activeViseme === 'th')) {
      return (
        <g>
          <path
            d={`M ${cx - 14.5} ${cy + 0.6} Q ${cx - 7} ${cy - 3.6} ${cx} ${cy - 1.4} Q ${cx + 7} ${cy - 3.6} ${cx + 14.5} ${cy + 0.6} Q ${cx} ${cy + 2.8} ${cx - 14.5} ${cy + 0.6} Z`}
            fill={p.lipUpper}
          />
          <path d={`M ${cx - 14} ${cy + 1.4} Q ${cx} ${cy + 6.5} ${cx + 14} ${cy + 1.4}`} fill="none" stroke={p.lipLower} strokeWidth="3.4" strokeLinecap="round" />
        </g>
      );
    }

    if (emotion === 'pleased' || emotion === 'encouraging' || activeViseme === 'closed-smile' || activity === 'listening') {
      return (
        <g>
          <path
            d={`M ${cx - 18.5} ${cy - 1.2} Q ${cx - 8.5} ${cy - 5.8} ${cx} ${cy - 2.6} Q ${cx + 8.5} ${cy - 5.8} ${cx + 18.5} ${cy - 1.2} Q ${cx} ${cy + 3.2} ${cx - 18.5} ${cy - 1.2} Z`}
            fill={p.lipUpper}
            opacity="0.92"
          />
          {/* Lower lip body */}
          <path
            d={`M ${cx - 16.5} ${cy - 0.5} Q ${cx} ${cy + 10.6} ${cx + 16.5} ${cy - 0.5} Q ${cx} ${cy + 3.6} ${cx - 16.5} ${cy - 0.5} Z`}
            fill={p.lipLower}
            opacity="0.9"
          />
          {/* Gentle parting seam & subtle lower lip light */}
          <path d={`M ${cx - 18.2} ${cy - 1.2} Q ${cx} ${cy + 3.8} ${cx + 18.2} ${cy - 1.2}`} fill="none" stroke="#5D2422" strokeWidth="1.25" strokeLinecap="round" opacity="0.65" />
          <path d={`M ${cx - 5.5} ${cy + 5.2} Q ${cx} ${cy + 6.8} ${cx + 5.5} ${cy + 5.2}`} fill="none" stroke="#FFE9DF" strokeWidth="1.1" opacity="0.32" strokeLinecap="round" />
          {/* Soft dimple corner crease */}
          <path d={`M ${cx - 20.5} ${cy - 2.4} Q ${cx - 19} ${cy - 0.8} ${cx - 18} ${cy - 0.4} M ${cx + 20.5} ${cy - 2.4} Q ${cx + 19} ${cy - 0.8} ${cx + 18} ${cy - 0.4}`} fill="none" stroke={p.skinShade} strokeWidth="1.1" opacity="0.4" strokeLinecap="round" />
        </g>
      );
    }

    return (
      <g>
        <path
          d={`M ${cx - 16} ${cy + 0.4} Q ${cx - 7.5} ${cy - 4.0} ${cx} ${cy - 1.4} Q ${cx + 7.5} ${cy - 4.0} ${cx + 16} ${cy + 0.4} Q ${cx} ${cy + 2.6} ${cx - 16} ${cy + 0.4} Z`}
          fill={p.lipUpper}
          opacity="0.92"
        />
        <path
          d={`M ${cx - 14.2} ${cy + 0.6} Q ${cx} ${cy + 8.0} ${cx + 14.2} ${cy + 0.6} Q ${cx} ${cy + 2.8} ${cx - 14.2} ${cy + 0.6} Z`}
          fill={p.lipLower}
          opacity="0.88"
        />
        <path d={`M ${cx - 15.8} ${cy + 0.5} Q ${cx} ${cy + 2.8} ${cx + 15.8} ${cy + 0.5}`} fill="none" stroke="#5B2422" strokeWidth="1.15" strokeLinecap="round" opacity="0.58" />
        <path d={`M ${cx - 4.8} ${cy + 4.5} Q ${cx} ${cy + 5.7} ${cx + 4.8} ${cy + 4.5}`} fill="none" stroke="#FFE9DF" strokeWidth="1.0" opacity="0.28" strokeLinecap="round" />
      </g>
    );
  };

  /**
   * Ananya's authentic three-strand interlocking woven braid.
   * Never a row of circles — alternating curved left/center/right teardrop plaits
   * smoothly tapering from behind the ear over the left shoulder into a gold tie & tassel.
   */
  const renderAnanyaBraid = () => (
    <g
      style={{
        transformOrigin: '574px 352px',
        transform: `rotate(${headTilt * -0.45}deg)`,
        transition: reducedMotion ? undefined : 'transform 420ms ease-out',
      }}
    >
      {/* Root hair strand tucking seamlessly behind left cheek/jaw into braid start */}
      <path
        d="M 580 318 C 562 336, 558 358, 560 378 C 570 382, 582 374, 586 352 Z"
        fill={p.hairDeep}
      />
      <path
        d="M 578 326 C 568 342, 564 358, 566 374 C 574 374, 582 364, 584 344 Z"
        fill={p.hairBase}
      />

      {/* Interlocking three-strand woven plaits */}
      {BRAID_SECTIONS.map((sec, idx) => {
        const { x, y, w, h, tilt } = sec;
        const leftFront = idx % 2 === 0;
        const leftStrand = (
          <path
            d={`M ${x - w * 0.95} ${y - h * 0.25}
                C ${x - w * 1.15} ${y + h * 0.28}, ${x - w * 0.35} ${y + h * 0.72}, ${x + w * 0.18} ${y + h * 0.52}
                C ${x + w * 0.3} ${y + h * 0.08}, ${x - w * 0.22} ${y - h * 0.44}, ${x - w * 0.95} ${y - h * 0.25} Z`}
            fill={idx % 3 === 0 ? p.hairBase : p.hairMid}
            stroke={p.hairDeep}
            strokeWidth="1.2"
          />
        );
        const rightStrand = (
          <path
            d={`M ${x + w * 0.95} ${y - h * 0.25}
                C ${x + w * 1.15} ${y + h * 0.28}, ${x + w * 0.35} ${y + h * 0.72}, ${x - w * 0.18} ${y + h * 0.52}
                C ${x - w * 0.3} ${y + h * 0.08}, ${x + w * 0.22} ${y - h * 0.44}, ${x + w * 0.95} ${y - h * 0.25} Z`}
            fill={idx % 3 === 1 ? p.hairBase : p.hairMid}
            stroke={p.hairDeep}
            strokeWidth="1.2"
          />
        );
        return (
          <g key={idx} transform={`rotate(${tilt} ${x} ${y})`}>
            {leftFront ? (
              <>
                {rightStrand}
                {leftStrand}
                <path
                  d={`M ${x - w * 0.65} ${y - h * 0.06} Q ${x - w * 0.22} ${y + h * 0.24} ${x + w * 0.04} ${y + h * 0.34}`}
                  fill="none"
                  stroke={p.hairHighlight}
                  strokeWidth="2.0"
                  opacity="0.52"
                  strokeLinecap="round"
                />
              </>
            ) : (
              <>
                {leftStrand}
                {rightStrand}
                <path
                  d={`M ${x + w * 0.65} ${y - h * 0.06} Q ${x + w * 0.22} ${y + h * 0.24} ${x - w * 0.04} ${y + h * 0.34}`}
                  fill="none"
                  stroke={p.hairHighlight}
                  strokeWidth="2.0"
                  opacity="0.46"
                  strokeLinecap="round"
                />
              </>
            )}
          </g>
        );
      })}

      {/* Slim gold hair tie */}
      <rect x="543.5" y="497" width="15.5" height="6" rx="3" fill={p.accent} stroke="#9A6A1E" strokeWidth="0.9" />
      <circle cx="551.2" cy="500" r="1.5" fill="#FBE5AE" />

      {/* Feathered silky braid tassel tapering smoothly to a fine tip */}
      <path
        d="M 546 503 C 541 516, 542 532, 547 544 C 549 536, 550 526, 551 519 C 553 529, 554 538, 556 546 C 561 533, 560 515, 556 503 Z"
        fill={`url(#${idPrefix}-hair-main)`}
      />
      <path d="M 550 505 C 548 518, 549 530, 552 541" fill="none" stroke={p.hairHighlight} strokeWidth="1.2" opacity="0.5" strokeLinecap="round" />
    </g>
  );

  /**
   * Unbroken forearms flowing smoothly from the elbows across the desk edge,
   * with attached angled sleeves & cuffs, ONE soft blurred contact shadow, and
   * relaxed clasped hands resting calmly together on the desk/folder.
   */
  const renderForearmsAndClaspedHands = () => {
    const sleeveColor = p.outfitPrimary;
    const sleeveDark = p.outfitShade;
    const cuffFill =
      slug === 'ananya' || slug === 'nandhini' ? p.outfitSecondary : p.outfitSecondary;
    const cuffTrim =
      slug === 'ananya' || slug === 'nandhini' ? p.accent : p.outfitSecondaryShade;

    return (
      <g>
        {/* ONE soft feathered contact shadow right beneath both clasped hands & wrists */}
        <ellipse
          cx="640"
          cy="606"
          rx="96"
          ry="13"
          fill="#261409"
          opacity="0.34"
          filter={`url(#${idPrefix}-softShadow)`}
        />

        {/* LEFT FOREARM (continuous from elbow at 482,522 → wrist at 592,586) */}
        <g>
          {/* Sleeve body wrapping seamlessly from elbow across desk edge */}
          <path
            d={`M 479 522
                C 476 550, 488 578, 524 590
                L 582 608
                L 592 570
                L 534 552
                C 526 548, 524 536, 524 522
                Q 501 516 479 522 Z`}
            fill={sleeveColor}
          />
          {/* Subtle sleeve fold shading */}
          <path
            d="M 484 532 C 488 558, 502 576, 532 588 L 578 602 L 580 595 C 534 580, 506 566, 498 532 Z"
            fill={sleeveDark}
            opacity="0.6"
          />
          <path d="M 518 548 C 522 556, 532 562, 548 567" fill="none" stroke={p.outfitDeep} strokeWidth="1.8" opacity="0.32" strokeLinecap="round" />
          <path d="M 502 536 C 510 554, 528 566, 562 576" fill="none" stroke={p.outfitLight} strokeWidth="1.5" opacity="0.3" strokeLinecap="round" />
          {/* Angled attached cuff following the forearm (no white vertical stub) */}
          <path
            d="M 578 608 L 591 611 L 601 573 L 588 569 Z"
            fill={cuffFill}
            stroke={cuffTrim}
            strokeWidth="1.3"
          />
          <circle cx="589" cy="596" r="1.8" fill={cuffTrim} />
          {/* Left wrist skin emerging seamlessly from inside cuff */}
          <path
            d="M 591 609 C 606 610, 619 606, 630 598 L 626 572 C 614 570, 603 571, 599 573 Z"
            fill={`url(#${idPrefix}-skin)`}
          />
        </g>

        {/* RIGHT FOREARM (continuous from elbow at 798,522 → wrist at 688,586) */}
        <g>
          <path
            d={`M 801 522
                C 804 550, 792 578, 756 590
                L 698 608
                L 688 570
                L 746 552
                C 754 548, 756 536, 756 522
                Q 779 516 801 522 Z`}
            fill={sleeveColor}
          />
          <path
            d="M 796 532 C 792 558, 778 576, 748 588 L 702 602 L 700 595 C 746 580, 774 566, 782 532 Z"
            fill={sleeveDark}
            opacity="0.6"
          />
          <path d="M 762 548 C 758 556, 748 562, 732 567" fill="none" stroke={p.outfitDeep} strokeWidth="1.8" opacity="0.32" strokeLinecap="round" />
          <path d="M 778 536 C 770 554, 752 566, 718 576" fill="none" stroke={p.outfitLight} strokeWidth="1.5" opacity="0.3" strokeLinecap="round" />
          {/* Angled attached cuff following the right forearm */}
          <path
            d="M 702 608 L 689 611 L 679 573 L 692 569 Z"
            fill={cuffFill}
            stroke={cuffTrim}
            strokeWidth="1.3"
          />
          <circle cx="691" cy="596" r="1.8" fill={cuffTrim} />
          {/* Right wrist skin emerging seamlessly from inside cuff */}
          <path
            d="M 689 609 C 674 610, 661 606, 650 598 L 654 572 C 666 570, 677 571, 681 573 Z"
            fill={`url(#${idPrefix}-skin)`}
          />
        </g>

        {/* RELAXED CLASPED HANDS — one cohesive natural gesture resting on desk/paper */}
        <g>
          {/* Back hand (left palm & softly tucked fingers) */}
          <path
            d="M 606 574
               C 622 564, 646 565, 658 576
               C 666 586, 662 604, 644 607
               C 626 610, 608 606, 604 594 Z"
            fill={p.skinMid}
            stroke={p.skinShade}
            strokeWidth="0.9"
          />
          {/* Left thumb nestled warmly near center top */}
          <path
            d="M 618 572 C 626 563, 642 563, 648 570 C 646 575, 634 577, 622 577 Z"
            fill={p.skin}
            stroke={p.skinShade}
            strokeWidth="0.9"
          />

          {/* Subtle ambient occlusion shadow where right hand overlaps left */}
          <path
            d="M 632 576 C 624 584, 622 596, 632 606 L 642 606 C 632 594, 634 584, 642 574 Z"
            fill={p.skinDeep}
            opacity="0.24"
          />

          {/* Front hand (right palm smoothly draping over left hand) */}
          <path
            d="M 678 574
               C 662 567, 644 568, 634 576
               C 626 583, 625 595, 632 603
               C 644 608, 664 607, 678 601 Z"
            fill={`url(#${idPrefix}-skin)`}
          />

          {/* Four clear gently curled fingers resting across left hand */}
          <g stroke={p.skinShade} strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round">
            {/* Index finger */}
            <path
              d="M 646 575 C 634 574, 624 577, 620 582 C 620 586, 626 587, 636 586 C 642 585, 648 584, 652 582"
              fill={p.skin}
            />
            {/* Middle finger */}
            <path
              d="M 647 583 C 632 582, 620 585, 618 590 C 618 594, 626 595, 636 594 C 644 593, 650 591, 653 589"
              fill={p.skin}
            />
            {/* Ring finger */}
            <path
              d="M 648 590 C 634 590, 623 592, 622 597 C 623 601, 631 602, 640 600 C 647 599, 652 597, 655 595"
              fill={p.skinMid}
            />
            {/* Pinky finger */}
            <path
              d="M 649 597 C 638 597, 629 599, 628 603 C 630 606, 638 607, 645 605 C 651 604, 655 602, 657 600"
              fill={p.skinMid}
            />
            {/* Right thumb resting cleanly forward over top edge */}
            <path
              d="M 664 573 C 654 564, 640 564, 634 571 C 632 575, 638 579, 648 578 C 655 577, 661 577, 665 577"
              fill={p.skin}
            />
          </g>

          {/* Warm subtle highlights on knuckles & folded thumb */}
          <path d="M 644 571 Q 652 569 658 573" fill="none" stroke="#F8E2D0" strokeWidth="1.2" opacity="0.38" strokeLinecap="round" />
          <path d="M 654 582 Q 659 587 657 595" fill="none" stroke="#F8E2D0" strokeWidth="1.2" opacity="0.24" strokeLinecap="round" />
        </g>
      </g>
    );
  };

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setParallax({ x: 0, y: 0 })}
      className={`relative w-full h-full overflow-hidden select-none ${className}`}
      style={{ background: `linear-gradient(180deg, ${p.wallTop} 0%, ${p.wallBottom} 100%)` }}
      data-interviewer-slug={slug}
      data-expression-state={activeState}
      data-composition={composition}
    >
      {/* Full-bleed seamless ambient wall backdrop (prevents any side bars on first paint) */}
      <svg
        viewBox="0 0 1280 720"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        <defs>
          <linearGradient id={`${idPrefix}-bgWall`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.wallTop} />
            <stop offset="76%" stopColor={p.wallBottom} />
            <stop offset="100%" stopColor={p.deskFront} />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="1280" height="720" fill={`url(#${idPrefix}-bgWall)`} />
      </svg>

      {/* Main single-coordinate-system SVG scene */}
      <svg
        viewBox={computedViewBox}
        preserveAspectRatio="xMidYMid meet"
        className="relative w-full h-full block"
        role="img"
        aria-label={`${firstName} seated in a warm furnished interview office`}
      >
        <defs>
          <linearGradient id={`${idPrefix}-wall`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.wallTop} />
            <stop offset="100%" stopColor={p.wallBottom} />
          </linearGradient>
          <linearGradient id={`${idPrefix}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6FB1E4" />
            <stop offset="65%" stopColor="#B8DCF2" />
            <stop offset="100%" stopColor="#FBE6BF" />
          </linearGradient>
          <linearGradient id={`${idPrefix}-sun`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF3C7" stopOpacity="0.28" />
            <stop offset="65%" stopColor="#FFE8B0" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#FFE8B0" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={`${idPrefix}-lampGlow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFE8A3" stopOpacity="0.52" />
            <stop offset="50%" stopColor="#FFD270" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#FFD270" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${idPrefix}-skin`} x1="0.2" y1="0.08" x2="0.85" y2="0.92">
            <stop offset="0%" stopColor={p.skin} />
            <stop offset="58%" stopColor={p.skinMid} />
            <stop offset="100%" stopColor={p.skinShade} />
          </linearGradient>
          <linearGradient id={`${idPrefix}-neck`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.skinDeep} />
            <stop offset="34%" stopColor={p.skinShade} />
            <stop offset="100%" stopColor={p.skinMid} />
          </linearGradient>
          <linearGradient id={`${idPrefix}-hair-main`} x1="0.12" y1="0" x2="0.88" y2="1">
            <stop offset="0%" stopColor={p.hairMid} />
            <stop offset="46%" stopColor={p.hairBase} />
            <stop offset="100%" stopColor={p.hairDeep} />
          </linearGradient>
          <linearGradient id={`${idPrefix}-hair-sheen`} x1="0" y1="0" x2="1" y2="0.2">
            <stop offset="0%" stopColor={p.hairHighlight} stopOpacity="0" />
            <stop offset="38%" stopColor={p.hairHighlight} stopOpacity="0.72" />
            <stop offset="66%" stopColor={p.hairHighlight} stopOpacity="0.32" />
            <stop offset="100%" stopColor={p.hairHighlight} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${idPrefix}-outfit`} x1="0.15" y1="0" x2="0.85" y2="1">
            <stop offset="0%" stopColor={p.outfitLight} />
            <stop offset="48%" stopColor={p.outfitPrimary} />
            <stop offset="100%" stopColor={p.outfitShade} />
          </linearGradient>
          <linearGradient id={`${idPrefix}-stubble`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.hairBase} stopOpacity="0" />
            <stop offset="45%" stopColor={p.hairBase} stopOpacity="0.12" />
            <stop offset="100%" stopColor={p.hairBase} stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id={`${idPrefix}-beard`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.hairMid} stopOpacity="0.35" />
            <stop offset="28%" stopColor={p.hairBase} stopOpacity="0.82" />
            <stop offset="100%" stopColor={p.hairDeep} stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id={`${idPrefix}-deskTop`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.deskTop} />
            <stop offset="100%" stopColor="#5C361B" />
          </linearGradient>
          <linearGradient id={`${idPrefix}-deskFront`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.deskFront} />
            <stop offset="100%" stopColor="#2E1A0D" />
          </linearGradient>
          <radialGradient id={`${idPrefix}-iris`} cx="45%" cy="40%" r="55%">
            <stop offset="0%" stopColor={p.eyeIrisInner} />
            <stop offset="65%" stopColor={p.eyeIrisOuter} />
            <stop offset="100%" stopColor={p.eyeRim} />
          </radialGradient>
          <radialGradient id={`${idPrefix}-cheek`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={p.cheekWarm} stopOpacity="0.18" />
            <stop offset="100%" stopColor={p.cheekWarm} stopOpacity="0" />
          </radialGradient>
          <filter id={`${idPrefix}-shadow`} x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#2A1B12" floodOpacity="0.16" />
          </filter>
          <filter id={`${idPrefix}-softShadow`} x="-25%" y="-60%" width="150%" height="220%">
            <feGaussianBlur stdDeviation="4.5" />
          </filter>
          <clipPath id={`${idPrefix}-winClip`}>
            <rect x="48" y="68" width="276" height="328" rx="8" />
          </clipPath>
          <clipPath id={`${idPrefix}-eyeClipL`}>
            <path d={`M ${SK.eyeL - 13} ${SK.eyeY} Q ${SK.eyeL} ${SK.eyeY - 9.5} ${SK.eyeL + 12.5} ${SK.eyeY + 0.5} Q ${SK.eyeL} ${SK.eyeY + 8.5} ${SK.eyeL - 13} ${SK.eyeY} Z`} />
          </clipPath>
          <clipPath id={`${idPrefix}-eyeClipR`}>
            <path d={`M ${SK.eyeR - 12.5} ${SK.eyeY + 0.5} Q ${SK.eyeR} ${SK.eyeY - 9.5} ${SK.eyeR + 13} ${SK.eyeY} Q ${SK.eyeR} ${SK.eyeY + 8.5} ${SK.eyeR - 12.5} ${SK.eyeY + 0.5} Z`} />
          </clipPath>
        </defs>

        {/* LAYER 0: ROOM WALL & FURNITURE (edge-to-edge bleed, zero side bars) */}
        <g
          style={
            reducedMotion
              ? undefined
              : {
                  transform: `translate(${parallax.x * -3}px, ${parallax.y * -1.5}px)`,
                  transition: 'transform 220ms ease-out',
                }
          }
        >
          {/* Massive full-bleed wall */}
          <rect x="-1600" y="-700" width="4480" height="2200" fill={`url(#${idPrefix}-wall)`} />

          {/* Subtle warm room wainscoting spanning full width */}
          <rect x="-1600" y="438" width="4480" height="180" fill={p.wainscot} opacity="0.22" />
          <line x1="-1600" y1="438" x2="2880" y2="438" stroke="#8C6D50" strokeWidth="4.5" opacity="0.38" />
          <line x1="-1600" y1="442.5" x2="2880" y2="442.5" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.36" />
          {[-260, -60, 140, 340, 540, 740, 940, 1140, 1340, 1540].map((px) => (
            <rect key={px} x={px} y="460" width="166" height="82" rx="5" fill="none" stroke="#8C6D50" strokeWidth="1.8" opacity="0.18" />
          ))}

          {/* Full room sunlight wash when side furniture is visible */}
          {!hideSideFurniture && (
            <>
              {!hideOuterFurniture && (
                <>
                  {/* Window & linen curtains (far left) */}
                  <g filter={`url(#${idPrefix}-shadow)`}>
                    <rect x="36" y="56" width="300" height="352" rx="12" fill="#FFFBF4" stroke="#CBB69D" strokeWidth="4" />
                    <g clipPath={`url(#${idPrefix}-winClip)`}>
                      <rect x="48" y="68" width="276" height="328" fill={`url(#${idPrefix}-sky)`} />
                      <circle cx="272" cy="134" r="38" fill="#FFF7DC" opacity="0.86" />
                      <g fill="#FFFFFF" opacity="0.72">
                        <ellipse cx="128" cy="138" rx="44" ry="14" />
                        <ellipse cx="158" cy="129" rx="26" ry="14" />
                        <ellipse cx="242" cy="190" rx="34" ry="11" />
                      </g>
                      <path d="M 48 330 Q 94 286 138 318 Q 186 274 228 316 Q 278 284 324 328 L 324 396 L 48 396 Z" fill="#6D9B6E" opacity="0.8" />
                      <path d="M 48 354 Q 112 326 176 350 Q 254 322 324 352 L 324 396 L 48 396 Z" fill="#4D7850" opacity="0.86" />
                    </g>
                    <rect x="182" y="68" width="10" height="328" fill="#FFFBF4" />
                    <rect x="48" y="226" width="276" height="10" fill="#FFFBF4" />
                    <rect x="24" y="402" width="324" height="16" rx="4" fill="#EFE4D5" stroke="#BFA98E" strokeWidth="2" />
                    <path d="M 38 50 Q 60 186 52 406 L 26 406 Q 20 218 20 50 Z" fill="#EFE3CE" opacity="0.92" />
                    <path d="M 334 50 Q 312 186 320 406 L 346 406 Q 352 218 352 50 Z" fill="#EFE3CE" opacity="0.92" />
                    <rect x="16" y="44" width="340" height="8" rx="4" fill="#7D5A3E" />
                  </g>

                  {/* Soft sunlight beam */}
                  <polygon points="48,72 324,72 580,560 96,560" fill={`url(#${idPrefix}-sun)`} pointerEvents="none" />

                  {/* Gentle dust motes */}
                  {!reducedMotion &&
                    DUST_PARTICLES.map((pt, i) => (
                      <circle
                        key={i}
                        cx={pt.x}
                        cy={pt.y}
                        r={pt.r}
                        fill="#FFF8DF"
                        opacity="0.48"
                        style={{ animation: `gentleFloat 5.5s ease-in-out ${pt.d} infinite` }}
                      />
                    ))}

                  {/* Left floor plant */}
                  <g transform="translate(116, 496)">
                    <ellipse cx="0" cy="54" rx="46" ry="10" fill="#2B1C12" opacity="0.18" />
                    <path d="M -4 4 Q -46 -50 -24 -106 Q 2 -60 2 4 Z" fill="#3D7044" />
                    <path d="M 4 6 Q 52 -46 34 -112 Q 4 -64 0 6 Z" fill="#4E8954" />
                    <path d="M 0 0 Q -18 -74 -2 -128 Q 16 -76 2 0 Z" fill="#5FA064" />
                    <path d="M -6 10 Q -68 -14 -58 -62 Q -22 -32 -4 10 Z" fill="#34633B" />
                    <path d="M 6 10 Q 64 -16 60 -66 Q 24 -32 4 10 Z" fill="#457C4B" />
                    <path d="M -32 -8 L 32 -8 L 24 52 L -24 52 Z" fill="#C97352" />
                    <rect x="-37" y="-15" width="74" height="13" rx="5" fill="#D88362" />
                  </g>
                </>
              )}

              {/* Real-time analog wall clock */}
              <g transform="translate(432, 134)" filter={`url(#${idPrefix}-shadow)`}>
                <circle cx="0" cy="0" r="40" fill="#5B3D28" />
                <circle cx="0" cy="0" r="34" fill="#FFFDF8" stroke="#D8B372" strokeWidth="2.2" />
                {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                  <line
                    key={deg}
                    x1="0"
                    y1={deg % 90 === 0 ? -29 : -30}
                    x2="0"
                    y2={deg % 90 === 0 ? -22 : -26}
                    stroke="#433226"
                    strokeWidth={deg % 90 === 0 ? 2.5 : 1.3}
                    transform={`rotate(${deg})`}
                  />
                ))}
                <line x1="0" y1="4" x2="0" y2="-16" stroke="#2D2017" strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${hrDeg})`} />
                <line x1="0" y1="5" x2="0" y2="-23" stroke="#2D2017" strokeWidth="2.2" strokeLinecap="round" transform={`rotate(${minDeg})`} />
                <line x1="0" y1="6" x2="0" y2="-26" stroke="#C44D42" strokeWidth="1.2" strokeLinecap="round" transform={`rotate(${secDeg})`} />
                <circle cx="0" cy="0" r="3.2" fill="#C44D42" />
              </g>

              {/* Framed certificates */}
              <g transform="translate(772, 114)" filter={`url(#${idPrefix}-shadow)`}>
                <rect x="0" y="0" width="84" height="108" rx="4" fill="#4D3321" />
                <rect x="7" y="7" width="70" height="94" fill="#FAF4E6" />
                <rect x="13" y="13" width="58" height="82" fill="none" stroke="#C9A258" strokeWidth="1.3" />
                <line x1="22" y1="32" x2="62" y2="32" stroke="#6E5D4E" strokeWidth="2.3" />
                <line x1="20" y1="45" x2="64" y2="45" stroke="#9B8977" strokeWidth="1.5" />
                <line x1="24" y1="54" x2="60" y2="54" stroke="#9B8977" strokeWidth="1.5" />
                <circle cx="42" cy="76" r="8" fill="#D4A248" />
                <polygon points="38,83 35,93 42,88 49,93 46,83" fill="#A63A3A" />
              </g>
              <g transform="translate(868, 140)" filter={`url(#${idPrefix}-shadow)`}>
                <rect x="0" y="0" width="68" height="86" rx="4" fill="#4D3321" />
                <rect x="6" y="6" width="56" height="74" fill="#FAF4E6" />
                <rect x="11" y="11" width="46" height="64" fill="none" stroke="#7A9284" strokeWidth="1.2" />
                <line x1="18" y1="28" x2="50" y2="28" stroke="#5A665E" strokeWidth="2" />
                <line x1="16" y1="39" x2="52" y2="39" stroke="#8C9990" strokeWidth="1.4" />
                <line x1="20" y1="47" x2="48" y2="47" stroke="#8C9990" strokeWidth="1.4" />
                <circle cx="34" cy="61" r="5" fill="#C99A46" />
              </g>

              {/* Tall wooden bookshelf — cleanly separated right of desk lamp (x >= 1030) */}
              {!hideOuterFurniture && (
                <g filter={`url(#${idPrefix}-shadow)`}>
                  <rect x="1030" y="92" width="218" height="458" rx="6" fill="#6D4428" />
                  <rect x="1038" y="100" width="202" height="442" fill="#492C19" />
                  <rect x="1038" y="206" width="202" height="12" fill="#7D4F2E" />
                  <rect x="1038" y="308" width="202" height="12" fill="#7D4F2E" />
                  <rect x="1038" y="410" width="202" height="12" fill="#7D4F2E" />
                  {[...BOOKS_TOP, ...BOOKS_MID].map((b, idx) => (
                    <g key={idx} transform={'tilt' in b && b.tilt ? `rotate(${b.tilt} ${b.x} ${b.y + b.h})` : undefined}>
                      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="2" fill={b.c} />
                      <line x1={b.x + 3} y1={b.y + 8} x2={b.x + b.w - 3} y2={b.y + 8} stroke="#FFFFFF" strokeWidth="1.4" opacity="0.32" />
                      <line x1={b.x + 3} y1={b.y + b.h - 10} x2={b.x + b.w - 3} y2={b.y + b.h - 10} stroke="#FFFFFF" strokeWidth="1.4" opacity="0.28" />
                    </g>
                  ))}
                  {/* Globe safely resting on top right bookshelf shelf — completely clear of lamp */}
                  <g transform="translate(1196, 170)">
                    <path d="M -14 28 Q 0 38 14 28" fill="none" stroke="#D2A75A" strokeWidth="3" />
                    <line x1="0" y1="22" x2="0" y2="34" stroke="#D2A75A" strokeWidth="3" />
                    <rect x="-12" y="32" width="24" height="5" rx="2" fill="#9E7432" />
                    <circle cx="0" cy="0" r="20" fill="#5B9EB0" stroke="#D2A75A" strokeWidth="2.5" />
                    <path d="M -10 -10 Q -2 -4 6 -12 Q 12 0 4 10 Q -6 12 -10 2 Z" fill="#7AA86E" />
                  </g>
                  <g transform="translate(1106, 382)">
                    <rect x="-16" y="4" width="32" height="24" rx="4" fill="#D8CFC2" />
                    <path d="M -2 4 Q -18 -18 -6 -28 Q 2 -14 0 4 Z" fill="#4D7F52" />
                    <path d="M 2 4 Q 20 -16 10 -26 Q 0 -10 0 4 Z" fill="#649664" />
                  </g>
                  <g transform="translate(1182, 368)">
                    <rect x="-12" y="0" width="24" height="42" rx="3" fill="#B58E63" />
                    <line x1="-12" y1="12" x2="12" y2="12" stroke="#E8D8C3" strokeWidth="2" />
                  </g>
                </g>
              )}
            </>
          )}
        </g>

        {/* LAYER 1: OFFICE CHAIR (anchored squarely behind character) */}
        <g filter={`url(#${idPrefix}-shadow)`}>
          <rect x="530" y="276" width="220" height="284" rx="48" fill="#3A2D28" />
          <rect x="544" y="292" width="192" height="252" rx="40" fill="#493933" />
          <rect x="556" y="306" width="168" height="224" rx="32" fill="none" stroke="#3B2E29" strokeWidth="2" opacity="0.55" />
        </g>

        {/* CHARACTER UPPER GROUP (breathing anchored strictly at desk line y=550 so joints lock & desk stays still) */}
        <g
          className={reducedMotion ? undefined : 'svg-breathe'}
          style={{
            transformOrigin: `${SK.cx}px ${SK.deskTopY}px`,
          }}
        >
          {/* LAYER 2: BACK HAIR (shares headStyle so hair and face ALWAYS move together) */}
          <g style={headStyle}>
            {slug === 'ananya' && (
              <g>
                {/* Rich layered wavy back mass curving softly behind shoulders */}
                <path
                  d="M 558 228
                     C 536 278, 526 336, 534 402
                     C 538 438, 548 468, 566 476
                     C 574 452, 578 442, 594 456
                     L 686 456
                     C 700 444, 706 458, 718 474
                     C 736 458, 746 428, 750 390
                     C 754 328, 744 274, 722 228 Z"
                  fill={`url(#${idPrefix}-hair-main)`}
                />
                {/* Organic feathered wavy outer locks — zero straight cut-off edges */}
                <path
                  d="M 728 310 C 756 348, 760 398, 744 446 C 738 422, 738 378, 718 332 Z"
                  fill={p.hairDeep}
                />
                <path
                  d="M 552 308 C 524 348, 520 398, 536 444 C 544 414, 546 372, 562 326 Z"
                  fill={p.hairBase}
                />
                <path
                  d="M 716 272 C 742 308, 748 358, 738 408"
                  fill="none"
                  stroke={p.hairMid}
                  strokeWidth="5"
                  opacity="0.55"
                  strokeLinecap="round"
                />
              </g>
            )}

            {slug === 'nandhini' && (
              <g>
                {/* Classic twisted LOW bun sitting warmly behind the lower nape/ears */}
                <path
                  d="M 578 242 C 562 272, 572 316, 608 326 L 672 326 C 708 316, 718 272, 702 242 Z"
                  fill={p.hairDeep}
                />
                {/* Outer low bun mass peeking gently below the jawline behind ears */}
                <path
                  d="M 594 274 C 570 282, 568 326, 600 340 C 622 348, 658 348, 680 340 C 712 326, 710 282, 686 274 Z"
                  fill={`url(#${idPrefix}-hair-main)`}
                />
                {/* Visible strand twist lines inside low bun */}
                <path d="M 588 308 C 606 330, 640 338, 678 324" fill="none" stroke={p.hairHighlight} strokeWidth="3.2" opacity="0.45" strokeLinecap="round" />
                <path d="M 594 294 C 618 316, 652 320, 688 302" fill="none" stroke={p.hairSilver} strokeWidth="2.0" opacity="0.38" strokeLinecap="round" />
                {/* Detailed jasmine garland (malli poo) curving naturally behind left/right side of bun */}
                <g>
                  {[
                    [574, 320],
                    [581, 329],
                    [590, 336],
                    [690, 336],
                    [699, 329],
                    [706, 320],
                  ].map(([fx, fy], i) => (
                    <g key={i} transform={`translate(${fx}, ${fy})`}>
                      <circle cx="0" cy="-2.6" r="2.8" fill="#F8F5EE" />
                      <circle cx="-2.6" cy="1.2" r="2.7" fill="#EFECE4" />
                      <circle cx="2.6" cy="1.2" r="2.7" fill="#F4F1EA" />
                      <circle cx="0" cy="0.2" r="1.5" fill="#E3CE82" />
                    </g>
                  ))}
                  {/* Tiny leaf & gold hairpin peeking cleanly on right */}
                  <path d="M 704 316 Q 714 310 717 318 Q 709 321 704 316 Z" fill="#4D7A4E" />
                  <line x1="696" y1="308" x2="724" y2="290" stroke={p.accent} strokeWidth="2.2" strokeLinecap="round" />
                  <circle cx="724" cy="290" r="3.4" fill={p.accent} />
                </g>
              </g>
            )}
          </g>

          {/* LAYER 3: TORSO + UPPER ARMS — ONE continuous clothing silhouette (no shoulder pads) */}
          <g>
            <path
              d="M 604 396
                 C 564 402, 526 414, 502 436
                 C 482 456, 476 502, 478 556
                 L 802 556
                 C 804 502, 798 456, 778 436
                 C 754 414, 716 402, 676 396 Z"
              fill={`url(#${idPrefix}-outfit)`}
            />
            {/* Soft underarm / chest shading curves — continuous cloth, zero seams */}
            <path
              d="M 530 456 C 536 486, 536 518, 530 552 M 750 456 C 744 486, 744 518, 750 552"
              fill="none"
              stroke={p.outfitDeep}
              strokeWidth="3.2"
              opacity="0.28"
              strokeLinecap="round"
            />
            <path
              d="M 498 456 C 488 486, 488 518, 492 550 M 782 456 C 792 486, 792 518, 788 550"
              fill="none"
              stroke={p.outfitLight}
              strokeWidth="2.5"
              opacity="0.26"
              strokeLinecap="round"
            />

            {/* Base torso cloth behind neck/collar so shoulders sit smoothly under the overlapping collar */}
          </g>

          {/* LAYER 4, 5, 6 & 7: UNIFIED HEAD + NECK + EARS + FEATURES + FRONT HAIR (rotate together around middle of neck, <= 4°) */}
          <g style={headStyle}>
            {/* Small, well-set ears level with eyes & nose */}
            <g>
              <path d={`M 584 ${SK.earTopY} C 573 ${SK.earTopY + 2}, 572 ${SK.earBotY - 8}, 580 ${SK.earBotY} C 584 ${SK.earBotY + 3}, 589 ${SK.earBotY}, 590 ${SK.earBotY - 6} Z`} fill={p.skinShade} />
              <path d="M 581 273 C 577 279, 578 290, 582 295" fill="none" stroke={p.skinDeep} strokeWidth="1.4" opacity="0.5" strokeLinecap="round" />
              <path d={`M 696 ${SK.earTopY} C 707 ${SK.earTopY + 2}, 708 ${SK.earBotY - 8}, 700 ${SK.earBotY} C 696 ${SK.earBotY + 3}, 691 ${SK.earBotY}, 690 ${SK.earBotY - 6} Z`} fill={p.skinShade} />
              <path d="M 699 273 C 703 279, 702 290, 698 295" fill="none" stroke={p.skinDeep} strokeWidth="1.4" opacity="0.5" strokeLinecap="round" />
            </g>

            {/* Earrings */}
            {slug === 'ananya' && (
              <>
                <circle cx="580" cy="306" r="3.6" fill={p.accent} />
                <circle cx="700" cy="306" r="3.6" fill={p.accent} />
              </>
            )}
            {slug === 'nandhini' && (
              <>
                <circle cx="580" cy="307" r="4.2" fill={p.accent} />
                <circle cx="700" cy="307" r="4.2" fill={p.accent} />
              </>
            )}

            {/* ONE CLOSED SKIN PATH per character: crown -> cheek -> jaw -> short neck -> collar base (extended 0.15*W behind collar). W = 116px */}
            {slug === 'rohan' && (
              <g>
                {/* Straight sturdy neck (width 0.62*W = 72px, 604..676), square jaw, base extended to y=416 (0.15*W behind collar y=388..396) */}
                <path
                  d="M 582 246
                     C 582 188, 698 188, 698 246
                     C 698 290, 695 326, 682 346
                     L 676 354
                     L 676 416
                     C 656 422, 624 422, 604 416
                     L 604 354
                     L 598 346
                     C 585 326, 582 290, 582 246 Z"
                  fill={`url(#${idPrefix}-skin)`}
                />
                {/* Soft shadow ONLY inside jaw/under-chin (no second outline stroke) */}
                <path
                  d="M 604 353 C 620 367, 660 367, 676 353 L 676 376 C 658 386, 622 386, 604 376 Z"
                  fill={p.skinDeep}
                  opacity="0.36"
                />
                {/* Soft blended stubble curving over square jaw */}
                <path
                  d="M 588 302 C 590 340, 612 362, 640 362 C 668 362, 690 340, 692 302 C 682 328, 664 344, 640 344 C 616 344, 598 328, 588 302 Z"
                  fill={`url(#${idPrefix}-stubble)`}
                />
              </g>
            )}

            {slug === 'karthik' && (
              <g>
                {/* Thick sturdy neck (width 0.66*W = 77px, 601.5..678.5), length 0.20*W (~23px below chin to collar y=385), extended to y=416 */}
                <path
                  d="M 582 246
                     C 582 188, 698 188, 698 246
                     C 698 290, 695 326, 683 346
                     L 678.5 355
                     L 678.5 416
                     C 656 422, 624 422, 601.5 416
                     L 601.5 355
                     L 597 346
                     C 585 326, 582 290, 582 246 Z"
                  fill={`url(#${idPrefix}-skin)`}
                />
                {/* Soft shadow ONLY inside jaw/upper neck */}
                <path
                  d="M 601.5 356 C 620 374, 660 374, 678.5 356 L 678.5 382 C 658 392, 622 392, 601.5 382 Z"
                  fill={p.skinDeep}
                  opacity="0.38"
                />
                {/* Neatly trimmed beard overlapping the upper neck */}
                <path
                  d="M 585 286 C 584 338, 602 368, 640 374 C 678 368, 696 338, 695 286 L 689 294 C 684 328, 666 346, 640 346 C 614 346, 596 328, 591 294 Z"
                  fill={`url(#${idPrefix}-beard)`}
                />
                <path
                  d="M 620 321 Q 630 315 640 318 Q 650 315 660 321 Q 650 324 640 321 Q 630 324 620 321 Z"
                  fill={p.hairBase}
                  opacity="0.72"
                />
              </g>
            )}

            {slug === 'ananya' && (
              <g>
                {/* Slim curved neck (width 0.50*W = 58px, 611..669), oval face, length 0.26*W (~30px below chin to collar y=392), extended to y=418 */}
                <path
                  d="M 582 246
                     C 582 188, 698 188, 698 246
                     C 698 292, 686 328, 666 348
                     C 662 356, 665 378, 669 418
                     C 654 424, 626 424, 611 418
                     C 615 378, 618 356, 614 348
                     C 594 328, 582 292, 582 246 Z"
                  fill={`url(#${idPrefix}-skin)`}
                />
                {/* Soft under-chin shadow fill only (no second jaw outline) */}
                <path
                  d="M 614 349 C 626 367, 654 367, 666 349 C 665 366, 656 382, 640 382 C 624 382, 615 366, 614 349 Z"
                  fill={p.skinDeep}
                  opacity="0.32"
                />
              </g>
            )}

            {slug === 'nandhini' && (
              <g>
                {/* Soft rounded jaw, gentle neck (width 0.54*W = 63px, 608.5..671.5), length 0.22*W (~26px below chin to collar y=388), extended to y=418 */}
                <path
                  d="M 582 246
                     C 582 188, 698 188, 698 246
                     C 698 292, 688 330, 669 349
                     C 666 356, 668 380, 671.5 418
                     C 654 424, 626 424, 608.5 418
                     C 612 380, 614 356, 611 349
                     C 592 330, 582 292, 582 246 Z"
                  fill={`url(#${idPrefix}-skin)`}
                />
                {/* Soft under-chin shadow fill only (no second jaw outline) */}
                <path
                  d="M 612 349 C 625 366, 655 366, 668 349 C 667 366, 656 380, 640 380 C 624 380, 613 366, 612 349 Z"
                  fill={p.skinDeep}
                  opacity="0.34"
                />
                {/* Gentle warm age/smile lines */}
                <path
                  d="M 610 314 C 606 324, 608 334, 614 340 M 670 314 C 674 324, 672 334, 666 340"
                  fill="none"
                  stroke={p.skinDeep}
                  strokeWidth="1.25"
                  opacity="0.24"
                  strokeLinecap="round"
                />
                <path
                  d="M 596 276 C 592 278, 591 280, 594 282 M 684 276 C 688 278, 689 280, 686 282"
                  fill="none"
                  stroke={p.skinDeep}
                  strokeWidth="1.1"
                  opacity="0.22"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* Subtle feathered cheekbone warmth (no harsh pink ovals) */}
            <ellipse cx="604" cy="302" rx="18" ry="12" fill={`url(#${idPrefix}-cheek)`} />
            <ellipse cx="676" cy="302" rx="18" ry="12" fill={`url(#${idPrefix}-cheek)`} />
            {/* Gentle eye-socket upper shadow */}
            <path d="M 594 264 Q 612 256 628 265 M 652 265 Q 668 256 686 264" fill="none" stroke={p.skinShade} strokeWidth="3.5" opacity="0.14" strokeLinecap="round" />

            {/* Natural tapered eyebrows (thickest near inner corner, graceful outer tail) */}
            <g transform={`translate(0, ${browLift})`} fill={p.hairDeep} opacity="0.9">
              {slug === 'rohan' || slug === 'karthik' ? (
                <>
                  <path d="M 596 259 Q 612 250 628 256 L 627 261 Q 612 256 597 261 Z" />
                  <path d="M 684 259 Q 668 250 652 256 L 653 261 Q 668 256 683 261 Z" />
                </>
              ) : (
                <>
                  <path d="M 597 259 Q 613 249 628 256 L 627 259.5 Q 613 254 598 260.5 Z" />
                  <path d="M 683 259 Q 667 249 652 256 L 653 259.5 Q 667 254 682 260.5 Z" />
                </>
              )}
            </g>

            {/* Almond eyes with upper lid crease, warm sclera, multi-tone iris, dual highlights & quick blink */}
            {isBlinking ? (
              <g fill="none" strokeLinecap="round">
                {/* Soft upper lid crease */}
                <path d="M 598 271 Q 612 267 625 272" stroke={p.skinShade} strokeWidth="1.2" opacity="0.5" />
                <path d="M 655 272 Q 668 267 682 271" stroke={p.skinShade} strokeWidth="1.2" opacity="0.5" />
                {/* Gently closed lashes */}
                <path d="M 598 276 Q 612 282 625 276.5" stroke="#1E140E" strokeWidth={slug === 'ananya' || slug === 'nandhini' ? 2.8 : 2.3} />
                <path d="M 655 276.5 Q 668 282 682 276" stroke="#1E140E" strokeWidth={slug === 'ananya' || slug === 'nandhini' ? 2.8 : 2.3} />
                {(slug === 'ananya' || slug === 'nandhini') && (
                  <>
                    <path d="M 598 276 L 594 278.5 M 682 276 L 686 278.5" stroke="#1E140E" strokeWidth="1.6" />
                  </>
                )}
              </g>
            ) : (
              <g>
                {[
                  { ex: SK.eyeL, clip: `${idPrefix}-eyeClipL`, idx: 0 },
                  { ex: SK.eyeR, clip: `${idPrefix}-eyeClipR`, idx: 1 },
                ].map(({ ex, clip, idx }) => (
                  <g key={ex}>
                    {/* Soft upper eyelid crease */}
                    <path
                      d={`M ${ex - 13} ${SK.eyeY - 9} Q ${ex} ${SK.eyeY - 14} ${ex + 12} ${SK.eyeY - 8.5}`}
                      fill="none"
                      stroke={p.skinShade}
                      strokeWidth="1.25"
                      opacity="0.52"
                      strokeLinecap="round"
                    />
                    {/* Almond eye opening with warm natural sclera */}
                    <path
                      d={
                        idx === 0
                          ? `M ${ex - 13} ${SK.eyeY} Q ${ex} ${SK.eyeY - 9.5} ${ex + 12.5} ${SK.eyeY + 0.5} Q ${ex} ${SK.eyeY + 8.5} ${ex - 13} ${SK.eyeY} Z`
                          : `M ${ex - 12.5} ${SK.eyeY + 0.5} Q ${ex} ${SK.eyeY - 9.5} ${ex + 13} ${SK.eyeY} Q ${ex} ${SK.eyeY + 8.5} ${ex - 12.5} ${SK.eyeY + 0.5} Z`
                      }
                      fill="#FAF7F2"
                    />
                    {/* Clipped iris, pupil & upper lid shadow */}
                    <g clipPath={`url(#${clip})`}>
                      <circle cx={ex} cy={SK.eyeY + pupilY} r="6.4" fill={`url(#${idPrefix}-iris)`} stroke={p.eyeRim} strokeWidth="0.8" />
                      <circle cx={ex} cy={SK.eyeY + pupilY} r="3.1" fill="#120B07" />
                      {/* Upper sclera cast shadow from eyelid */}
                      <path
                        d={`M ${ex - 14} ${SK.eyeY - 3} Q ${ex} ${SK.eyeY - 8.5} ${ex + 14} ${SK.eyeY - 3} L ${ex + 14} ${SK.eyeY - 12} L ${ex - 14} ${SK.eyeY - 12} Z`}
                        fill="#7B6A60"
                        opacity="0.22"
                      />
                      {/* Dual crisp specular catchlights */}
                      <circle cx={ex + 2.1} cy={SK.eyeY - 2.1 + pupilY} r="1.8" fill="#FFFFFF" />
                      <circle cx={ex - 1.9} cy={SK.eyeY + 1.9 + pupilY} r="0.85" fill="#FFFFFF" opacity="0.72" />
                    </g>
                    {/* Natural upper lashline with gentle wing for women */}
                    <path
                      d={
                        idx === 0
                          ? `M ${ex - 14.2} ${SK.eyeY - 0.5} Q ${ex} ${SK.eyeY - 10.2} ${ex + 12.8} ${SK.eyeY + 0.5}`
                          : `M ${ex - 12.8} ${SK.eyeY + 0.5} Q ${ex} ${SK.eyeY - 10.2} ${ex + 14.2} ${SK.eyeY - 0.5}`
                      }
                      fill="none"
                      stroke="#1B120D"
                      strokeWidth={slug === 'ananya' || slug === 'nandhini' ? 2.9 : 2.3}
                      strokeLinecap="round"
                    />
                    {/* Soft lower lid line */}
                    <path
                      d={`M ${ex - 9.5} ${SK.eyeY + 6.0} Q ${ex} ${SK.eyeY + 8.8} ${ex + 9.5} ${SK.eyeY + 6.0}`}
                      fill="none"
                      stroke={p.skinShade}
                      strokeWidth="1.05"
                      opacity="0.52"
                      strokeLinecap="round"
                    />
                  </g>
                ))}
              </g>
            )}

            {/* Nandhini's refined round tortoiseshell glasses */}
            {slug === 'nandhini' && (
              <g fill="none" stroke="#3B251C" strokeWidth="2.4">
                <circle cx={SK.eyeL} cy={SK.eyeY} r="19" />
                <circle cx={SK.eyeR} cy={SK.eyeY} r="19" />
                <path d="M 631 272 Q 640 267 649 272" />
                <line x1="593" y1="272" x2="581" y2="271" />
                <line x1="687" y1="272" x2="699" y2="271" />
              </g>
            )}

            {/* Natural refined nose */}
            <path d="M 638 278 Q 635 292 635 300" fill="none" stroke="#F8E2D0" strokeWidth="1.8" opacity="0.22" strokeLinecap="round" />
            <path d="M 642 278 Q 645 296 640 303 Q 635 306 631 303" fill="none" stroke={p.skinShade} strokeWidth="1.8" strokeLinecap="round" />
            <ellipse cx="634.5" cy="303.5" rx="2.1" ry="1.15" fill={p.skinDeep} opacity="0.32" />
            <ellipse cx="643.5" cy="303.5" rx="2.0" ry="1.1" fill={p.skinDeep} opacity="0.28" />
            {/* Soft nose tip shadow */}
            <ellipse cx="639.5" cy="305.5" rx="5.5" ry="2.2" fill={p.skinShade} opacity="0.18" />

            {/* Live lip-sync mouth */}
            {renderMouth()}

            {/* Traditional small bindi for Ananya & Nandhini */}
            {slug === 'ananya' && <circle cx="640" cy="244" r="2.4" fill="#B53838" />}
            {slug === 'nandhini' && <circle cx="640" cy="244" r="2.7" fill="#8C1D2C" />}

            {/* FRONT HAIR — smooth layered Bezier crowns, natural hairlines, 3–4 shades & sheen ribbons */}
            {slug === 'ananya' && (
              <g>
                {/* Layered side-part crown hugging skull seamlessly */}
                <path
                  d="M 573 272
                     C 568 206, 596 168, 642 167
                     C 688 166, 715 204, 707 272
                     C 700 234, 688 212, 654 202
                     C 634 196, 616 206, 612 214
                     C 594 224, 582 244, 573 272 Z"
                  fill={`url(#${idPrefix}-hair-main)`}
                />
                {/* Swooping layered bangs along organic parting */}
                <path d="M 614 188 C 598 216, 584 242, 574 278 C 570 246, 582 208, 614 188 Z" fill={p.hairBase} />
                <path d="M 615 188 C 646 182, 678 202, 700 242 C 684 218, 652 202, 617 200 Z" fill={p.hairMid} />
                {/* Face-framing side locks curving cleanly past cheeks */}
                <path d="M 575 248 C 562 288, 562 326, 576 356 C 580 328, 582 296, 588 266 Z" fill={p.hairBase} />
                <path d="M 705 248 C 718 288, 718 326, 704 356 C 700 328, 698 296, 692 266 Z" fill={p.hairBase} />
                {/* Multi-tone curved highlight sheen & wispy strand direction lines */}
                <path d="M 588 212 C 618 186, 662 186, 694 212" fill="none" stroke={`url(#${idPrefix}-hair-sheen)`} strokeWidth="6.5" strokeLinecap="round" />
                <path d="M 617 179 C 615 193, 614 203, 612 214" fill="none" stroke="#F4DAC4" strokeWidth="1.1" opacity="0.42" />
                <path d="M 624 196 C 646 196, 674 210, 690 232" fill="none" stroke={p.hairDeep} strokeWidth="1.6" opacity="0.5" strokeLinecap="round" />
                <path d="M 576 268 C 568 286, 570 308, 581 324" fill="none" stroke={p.hairHighlight} strokeWidth="1.4" opacity="0.55" strokeLinecap="round" />
                <path d="M 704 268 C 712 288, 708 308, 698 324" fill="none" stroke={p.hairHighlight} strokeWidth="1.3" opacity="0.5" strokeLinecap="round" />
              </g>
            )}

            {slug === 'nandhini' && (
              <g>
                {/* Sleek side-parted crown hugging the head */}
                <path
                  d="M 574 268
                     C 570 206, 598 171, 640 171
                     C 682 171, 710 206, 706 268
                     C 700 236, 686 212, 650 202
                     C 628 196, 608 204, 598 216
                     C 584 232, 578 248, 574 268 Z"
                  fill={`url(#${idPrefix}-hair-main)`}
                />
                {/* Graceful sweeping side bangs tucked behind ears */}
                <path d="M 618 184 C 600 206, 586 232, 578 264 C 578 230, 592 200, 618 184 Z" fill={p.hairBase} />
                <path d="M 620 184 C 652 184, 684 204, 702 246 C 688 216, 660 198, 620 196 Z" fill={p.hairMid} />
                {/* Natural silver-grey temple streaks */}
                <path d="M 580 248 C 588 224, 600 210, 614 202" fill="none" stroke={p.hairSilver} strokeWidth="2.9" opacity="0.62" strokeLinecap="round" />
                <path d="M 700 248 C 692 224, 680 210, 664 202" fill="none" stroke={p.hairSilver} strokeWidth="2.5" opacity="0.54" strokeLinecap="round" />
                {/* Soft sheen ribbon & directional lines */}
                <path d="M 594 206 C 622 184, 660 184, 686 206" fill="none" stroke={`url(#${idPrefix}-hair-sheen)`} strokeWidth="5.5" strokeLinecap="round" />
                <path d="M 620 175 L 617 202" fill="none" stroke="#DFC8B6" strokeWidth="1.05" opacity="0.38" />
                {/* Soft face-framing tendrils tapering gently by jaw */}
                <path d="M 578 264 C 570 286, 572 308, 582 328" fill="none" stroke={p.hairBase} strokeWidth="2.4" strokeLinecap="round" />
                <path d="M 702 264 C 710 286, 708 308, 698 326" fill="none" stroke={p.hairBase} strokeWidth="2.2" strokeLinecap="round" />
              </g>
            )}

            {slug === 'rohan' && (
              <g>
                {/* Textured short-medium hair following the skull naturally (NOT a helmet cap) */}
                <path
                  d="M 578 264
                     C 572 226, 582 188, 608 175
                     C 626 167, 650 165, 672 174
                     C 694 182, 708 214, 702 264
                     C 698 242, 692 218, 674 208
                     C 662 201, 648 205, 636 200
                     C 622 195, 606 204, 594 218
                     C 586 228, 582 246, 578 264 Z"
                  fill={`url(#${idPrefix}-hair-main)`}
                />
                {/* Swept textured front layers with irregular organic edge wisps */}
                <path d="M 594 196 C 618 176, 652 175, 678 192 C 656 188, 628 190, 604 206 Z" fill={p.hairMid} />
                <path d="M 622 172 C 638 164, 656 166, 668 175" fill="none" stroke={p.hairBase} strokeWidth="3.5" strokeLinecap="round" />
                <path d="M 604 182 C 614 173, 626 171, 636 175" fill="none" stroke={p.hairMid} strokeWidth="2.6" strokeLinecap="round" />
                <path d="M 616 196 C 634 194, 652 198, 670 208" fill="none" stroke={p.hairHighlight} strokeWidth="3.6" opacity="0.54" strokeLinecap="round" />
                <path d="M 588 214 C 600 202, 614 196, 628 200" fill="none" stroke={p.hairDeep} strokeWidth="2.1" opacity="0.52" strokeLinecap="round" />
                {/* Feathered natural hairline wisps */}
                <path d="M 612 204 Q 608 214 605 218 M 632 199 Q 629 209 627 213 M 652 202 Q 655 210 658 214" fill="none" stroke={p.hairBase} strokeWidth="1.8" opacity="0.65" strokeLinecap="round" />
                {/* Soft tapered sideburns blending cleanly into stubble */}
                <path d="M 579 258 L 584 294 L 589 278 L 588 256 Z" fill={p.hairBase} opacity="0.88" />
                <path d="M 701 258 L 696 294 L 691 278 L 692 256 Z" fill={p.hairBase} opacity="0.88" />
              </g>
            )}

            {slug === 'karthik' && (
              <g>
                {/* Crisp athletic textured crop hugging the skull closely */}
                <path
                  d="M 579 262
                     C 574 226, 586 188, 614 176
                     C 634 169, 654 170, 672 178
                     C 694 188, 706 222, 701 262
                     C 696 238, 688 214, 668 207
                     C 648 200, 620 200, 598 210
                     C 588 216, 583 238, 579 262 Z"
                  fill={`url(#${idPrefix}-hair-main)`}
                />
                {/* Brushed-up subtle textured front tufts (never a flat cap) */}
                <path d="M 604 180 C 620 171, 636 171, 648 176" fill="none" stroke={p.hairMid} strokeWidth="3" strokeLinecap="round" />
                <path d="M 634 174 C 648 168, 664 172, 676 180" fill="none" stroke={p.hairBase} strokeWidth="2.8" strokeLinecap="round" />
                <path d="M 598 192 C 624 181, 656 181, 682 194" fill="none" stroke={p.hairHighlight} strokeWidth="4.0" opacity="0.48" strokeLinecap="round" />
                <path d="M 612 202 Q 610 209 608 213 M 640 198 Q 641 205 642 209 M 666 202 Q 668 209 670 213" fill="none" stroke={p.hairBase} strokeWidth="1.6" opacity="0.65" strokeLinecap="round" />
                {/* Sideburns blending seamlessly into full trimmed beard */}
                <path d="M 580 256 L 585 298 L 591 294 L 589 258 Z" fill={p.hairBase} opacity="0.92" />
                <path d="M 700 256 L 695 298 L 689 294 L 691 258 Z" fill={p.hairBase} opacity="0.92" />
              </g>
            )}
          </g>

          {/* COLLAR & LAPEL FOREGROUND — drawn AFTER head/neck so the collar cleanly overlaps the extended neck base */}
          <g>
            {slug === 'ananya' && (
              <g>
                {/* Cream notched neckline cleanly overlapping slim neck base at y=392 */}
                <path d="M 604 392 L 640 450 L 676 392 L 664 388 Q 640 412 616 388 Z" fill={p.outfitSecondary} />
                <path d="M 604 392 Q 622 434 640 450 Q 658 434 676 392" fill="none" stroke={p.accent} strokeWidth="2.6" />
                <line x1="640" y1="450" x2="640" y2="554" stroke={p.outfitDeep} strokeWidth="2" opacity="0.45" />
                {[468, 490, 512, 534].map((by) => (
                  <circle key={by} cx="640" cy={by} r="2.4" fill={p.accent} />
                ))}
                {/* Flowing cream dupatta across left shoulder */}
                <path d="M 526 420 C 558 416, 602 460, 634 556 L 568 556 C 538 504, 516 462, 526 420 Z" fill={p.outfitSecondary} opacity="0.95" />
                <path d="M 540 426 C 562 446, 586 488, 604 556" fill="none" stroke={p.outfitSecondaryShade} strokeWidth="2.4" opacity="0.8" />
                <path d="M 526 420 C 558 416, 602 460, 634 556" fill="none" stroke={p.accent} strokeWidth="3.8" />
                {/* Delicate gold necklace */}
                <path d="M 612 400 Q 640 432 668 400" fill="none" stroke={p.accent} strokeWidth="2.2" />
                <path d="M 668 468 Q 674 510 666 552 M 704 460 Q 714 504 706 552" fill="none" stroke={p.outfitDeep} strokeWidth="2" opacity="0.24" strokeLinecap="round" />
              </g>
            )}

            {slug === 'rohan' && (
              <g>
                {/* Shirt front & collar cleanly overlapping sturdy neck base at y=388 */}
                <path d="M 596 388 L 640 520 L 684 388 Z" fill={p.outfitSecondary} />
                <path d="M 598 386 L 626 422 L 640 404 L 654 422 L 682 386" fill={p.outfitSecondary} stroke={p.outfitSecondaryShade} strokeWidth="1.6" />
                {[434, 462, 490].map((by) => (
                  <circle key={by} cx="640" cy={by} r="2.1" fill="#9BB3CC" />
                ))}
                {/* Continuous notched blazer lapels */}
                <path d="M 596 388 L 564 424 L 584 440 L 568 450 L 608 522 L 640 522 Z" fill={p.outfitShade} stroke={p.outfitDeep} strokeWidth="1.1" />
                <path d="M 684 388 L 716 424 L 696 440 L 712 450 L 672 522 L 640 522 Z" fill={p.outfitShade} stroke={p.outfitDeep} strokeWidth="1.1" />
                <polygon points="708,482 742,482 732,468 722,476 714,470" fill={p.accent} />
                <line x1="704" y1="483" x2="746" y2="483" stroke={p.outfitDeep} strokeWidth="2.4" />
              </g>
            )}

            {slug === 'nandhini' && (
              <g>
                {/* Scoop neckline blouse edge overlapping soft neck base at y=388 */}
                <path d="M 596 388 Q 640 448 684 388 L 678 404 Q 640 458 602 404 Z" fill={p.outfitPrimary} />
                <path d="M 520 426 L 602 390 L 668 556 L 528 556 Z" fill="#541728" />
                <path d="M 544 424 L 608 556 M 566 414 L 632 556 M 586 404 L 650 556" fill="none" stroke="#3B0E1B" strokeWidth="2.2" opacity="0.55" />
                <path d="M 598 390 L 662 556" fill="none" stroke={p.outfitSecondary} strokeWidth="8" />
                <path d="M 528 426 L 584 556" fill="none" stroke={p.outfitSecondary} strokeWidth="4.4" />
                <path d="M 594 390 L 656 556" fill="none" stroke={p.outfitSecondaryShade} strokeWidth="1.4" />
                {/* Gold necklace & pendant resting over the collar seam */}
                <path d="M 608 396 Q 640 432 672 396" fill="none" stroke={p.accent} strokeWidth="2.8" />
                <circle cx="640" cy="420" r="4.2" fill={p.accent} />
              </g>
            )}

            {slug === 'karthik' && (
              <g>
                {/* Crisp collar overlapping thick neck base at y=385 */}
                <path d="M 594 385 L 640 520 L 686 385 Z" fill={p.outfitSecondary} />
                <path d="M 596 384 L 626 420 L 640 403 L 654 420 L 684 384" fill={p.outfitSecondary} stroke={p.outfitSecondaryShade} strokeWidth="1.5" />
                <path d="M 594 385 L 566 424 L 586 440 L 570 450 L 608 522 L 640 522 Z" fill={p.outfitShade} stroke={p.outfitDeep} strokeWidth="1.1" />
                <path d="M 686 385 L 714 424 L 694 440 L 710 450 L 672 522 L 640 522 Z" fill={p.outfitShade} stroke={p.outfitDeep} strokeWidth="1.1" />
                <circle cx="585" cy="436" r="3.4" fill={p.accent} />
              </g>
            )}
          </g>

          {/* Ananya's real woven three-strand braid draped cleanly over her left shoulder */}
          {slug === 'ananya' && renderAnanyaBraid()}
        </g>

        {/* LAYER 8: DESK (rock-steady outside breathing group; bottom quarter only: y=550..720 = 23.6%) */}
        <g>
            {/* Full-bleed desk surface & front apron (zero side edges/bars) */}
            <rect x="-1600" y={SK.deskTopY} width="4480" height={SK.deskFrontY - SK.deskTopY} fill={`url(#${idPrefix}-deskTop)`} />
            <g stroke="#3F2412" strokeWidth="1.4" opacity="0.16">
              <line x1="-80" y1="568" x2="480" y2="568" />
              <line x1="690" y1="576" x2="1280" y2="576" />
              <line x1="160" y1="598" x2="1040" y2="598" />
            </g>
            <rect x="-1600" y={SK.deskFrontY - 4} width="4480" height="8" fill="#A46E44" opacity="0.45" />
            <rect x="-1600" y={SK.deskFrontY} width="4480" height="600" fill={`url(#${idPrefix}-deskFront)`} />

            {/* Side desk props — hidden on portrait phone so face, shoulders & hands dominate */}
            {!hideSideFurniture && (
              <>
                {/* Brass desk lamp — cleanly positioned between interviewer and bookshelf (zero overlap!) */}
                <circle cx="888" cy="492" r="145" fill={`url(#${idPrefix}-lampGlow)`} pointerEvents="none" />
                <g transform="translate(946, 586)">
                  <ellipse cx="0" cy="6" rx="34" ry="8" fill="#2A170C" opacity="0.32" filter={`url(#${idPrefix}-softShadow)`} />
                  <ellipse cx="0" cy="0" rx="28" ry="7.5" fill="#B58A42" />
                  <path d="M -2 0 L 14 -68" fill="none" stroke="#C99E52" strokeWidth="7.5" strokeLinecap="round" />
                  <circle cx="14" cy="-68" r="6" fill="#9A7132" />
                  <path d="M 14 -68 L -28 -116" fill="none" stroke="#C99E52" strokeWidth="7" strokeLinecap="round" />
                  <path d="M -78 -108 L -18 -126 L -10 -98 L -80 -80 Z" fill="#C99E52" stroke="#8C6526" strokeWidth="1.8" />
                  <ellipse cx="-44" cy="-90" rx="24" ry="6.5" fill="#FFF3B8" />
                </g>

                {/* Steaming coffee cup on left side balancing the desk lamp */}
                <g transform="translate(422, 558)">
                  <ellipse cx="0" cy="36" rx="24" ry="6.5" fill="#2A170C" opacity="0.28" filter={`url(#${idPrefix}-softShadow)`} />
                  <path d="M -18 12 Q -32 14 -30 24 Q -28 31 -16 29" fill="none" stroke="#F7F2E8" strokeWidth="4.8" />
                  <rect x="-18" y="3" width="36" height="33" rx="7" fill="#F7F2E8" />
                  <ellipse cx="0" cy="5" rx="16" ry="4.5" fill="#5A3924" />
                  <path d="M -18 15 Q 0 22 18 15 L 18 22 Q 0 29 -18 22 Z" fill={p.accent} opacity="0.88" />
                  {!reducedMotion && (
                    <g fill="none" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" opacity="0.42">
                      <path d="M -6 -4 Q -11 -14 -4 -23" style={{ animation: 'gentleFloat 3.4s ease-in-out infinite' }} />
                      <path d="M 5 -6 Q 10 -16 3 -25" style={{ animation: 'gentleFloat 3.8s ease-in-out 0.9s infinite' }} />
                    </g>
                  )}
                </g>

                {!hideOuterFurniture && (
                  <>
                    {/* Pen holder */}
                    <g transform="translate(310, 540)">
                      <ellipse cx="0" cy="40" rx="24" ry="6.5" fill="#2A170C" opacity="0.28" filter={`url(#${idPrefix}-softShadow)`} />
                      <line x1="-8" y1="8" x2="-13" y2="-18" stroke="#D9534F" strokeWidth="4.5" strokeLinecap="round" />
                      <line x1="2" y1="8" x2="3" y2="-24" stroke="#2F6B9A" strokeWidth="4.5" strokeLinecap="round" />
                      <line x1="10" y1="8" x2="15" y2="-14" stroke="#E0A83A" strokeWidth="4" strokeLinecap="round" />
                      <rect x="-17" y="0" width="34" height="39" rx="5" fill="#465A69" />
                      <rect x="-17" y="0" width="34" height="9" rx="3.5" fill="#5D7486" />
                    </g>

                    {/* Small desk succulent */}
                    <g transform="translate(232, 548)">
                      <ellipse cx="0" cy="34" rx="22" ry="6" fill="#2A170C" opacity="0.25" filter={`url(#${idPrefix}-softShadow)`} />
                      <path d="M -18 8 L 18 8 L 13 33 L -13 33 Z" fill="#EFEAE2" />
                      <ellipse cx="0" cy="8" rx="18" ry="5" fill="#6D503D" />
                      <path d="M 0 8 C -16 -8, -20 -1, -14 6 Z" fill="#5E9C66" />
                      <path d="M 0 8 C 16 -8, 20 -1, 14 6 Z" fill="#4B8553" />
                      <path d="M 0 6 C -7 -16, 7 -16, 0 6 Z" fill="#72B078" />
                    </g>
                  </>
                )}
              </>
            )}

            {/* LAYER 9: PAPER / INTERVIEW FOLDER resting flat on desk */}
            <g transform="translate(524, 566)">
              <rect x="4" y="10" width="224" height="40" rx="4" fill="#2A170C" opacity="0.24" filter={`url(#${idPrefix}-softShadow)`} />
              <rect x="0" y="6" width="232" height="40" rx="4" fill="#D5B278" />
              <rect x="8" y="0" width="216" height="38" rx="3" fill="#FFFDF8" />
              <line x1="28" y1="13" x2="152" y2="13" stroke="#9C8F82" strokeWidth="2.2" />
              <line x1="28" y1="23" x2="188" y2="23" stroke="#C5BDB4" strokeWidth="1.8" />
            </g>

            {/* LAYER 10: UNBROKEN FOREARMS, ATTACHED SLEEVES/CUFFS & RELAXED CLASPED HANDS */}
            {renderForearmsAndClaspedHands()}
        </g>
      </svg>

      {/* Compact wooden/brass desk name plate pinned cleanly to bottom-left corner */}
      {!hideNameplate && (
        <div
          className="pointer-events-none absolute bottom-2 sm:bottom-3 left-2.5 sm:left-4 z-[4]"
          aria-label={`Interviewer: ${firstName}`}
        >
          <div className="rounded-md bg-gradient-to-b from-[#4A2E1A] to-[#2B190C] p-[2px] shadow-xl border border-[#7A5438]/60">
            <div className="rounded-[3px] bg-gradient-to-b from-[#F5D08A] via-[#DFB05C] to-[#C28D38] px-2.5 py-0.5 text-left shadow-inner">
              <p className="font-display font-extrabold text-[11px] sm:text-xs leading-tight text-[#2B190C] tracking-tight">
                {firstName}
              </p>
              <p className="text-[8px] sm:text-[9px] font-bold leading-tight text-[#4A2E1A]/90">
                {roleLabel}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
