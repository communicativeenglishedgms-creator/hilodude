import { useEffect, useId, useState } from 'react';
import type { AvatarActivity, AvatarEmotion, JudgeId, Viseme } from '@/src/types';

export interface InterviewerArtProps {
  judgeId: JudgeId;
  activity: AvatarActivity;
  emotion: AvatarEmotion;
  viseme: Viseme;
  reducedMotion?: boolean;
  lookingAtFile?: boolean;
  noddingPulse?: boolean;
  className?: string;
}

type StyleKind = 'ananya' | 'rohan' | 'nandhini' | 'karthik';

interface CharacterStyle {
  firstName: string;
  skinLight: string;
  skinMid: string;
  skinDark: string;
  skinShadowDeep: string;
  hairBase: string;
  hairDeep: string;
  hairHighlight: string;
  outfitMain: string;
  outfitFold: string;
  outfitDeep: string;
  borderGold: string;
  blouseColor: string;
  accentColor: string;
  lipColor: string;
  lipDark: string;
  irisColor: string;
  bindiColor?: string;
  glasses?: boolean;
  glassesColor?: string;
  stubble?: boolean;
  beard?: boolean;
  jawWidth: number;
  browThick: number;
  shoulderScale: number;
  postureY: number;
  styleKind: StyleKind;
}

function getStyleForJudge(judgeId: JudgeId): CharacterStyle {
  if (judgeId === 'judge_karthik') {
    return {
      firstName: 'Karthik',
      skinLight: '#D8A27A',
      skinMid: '#BD845C',
      skinDark: '#8F5938',
      skinShadowDeep: '#683D24',
      hairBase: '#1C1917',
      hairDeep: '#0C0A09',
      hairHighlight: '#44403C',
      outfitMain: '#1E293B',
      outfitFold: '#334155',
      outfitDeep: '#0F172A',
      borderGold: '#10B981',
      blouseColor: '#F8FAFC',
      accentColor: '#047857',
      lipColor: '#8B4D42',
      lipDark: '#592B24',
      irisColor: '#2A1D15',
      glasses: true,
      glassesColor: '#1E293B',
      beard: true,
      jawWidth: 1.03,
      browThick: 4.5,
      shoulderScale: 1.06,
      postureY: 0,
      styleKind: 'karthik',
    };
  }
  if (judgeId === 'judge_male' || judgeId === 'judge_imran' || judgeId === 'judge_harpreet') {
    return {
      firstName: 'Rohan',
      skinLight: '#DFAA81',
      skinMid: '#C3875F',
      skinDark: '#965E3B',
      skinShadowDeep: '#6F4228',
      hairBase: '#1F1B18',
      hairDeep: '#0E0B0A',
      hairHighlight: '#544E4B',
      outfitMain: '#1E3A5F',
      outfitFold: '#294E7D',
      outfitDeep: '#102136',
      borderGold: '#38BDF8',
      blouseColor: '#F8FAFC',
      accentColor: '#0284C7',
      lipColor: '#915043',
      lipDark: '#5E2F26',
      irisColor: '#2E1F15',
      stubble: true,
      jawWidth: 1.01,
      browThick: 4.3,
      shoulderScale: 1.04,
      postureY: 2,
      styleKind: 'rohan',
    };
  }
  if (judgeId === 'judge_prof' || judgeId === 'judge_meera' || judgeId === 'judge_lakshmi') {
    return {
      firstName: 'Nandhini',
      skinLight: '#D3A381',
      skinMid: '#B7815D',
      skinDark: '#8A5639',
      skinShadowDeep: '#643C25',
      hairBase: '#27272A',
      hairDeep: '#111214',
      hairHighlight: '#A1A1AA',
      outfitMain: '#6B214C',
      outfitFold: '#872C61',
      outfitDeep: '#42122E',
      borderGold: '#EAB308',
      blouseColor: '#3B0D28',
      accentColor: '#FDE68A',
      lipColor: '#944343',
      lipDark: '#5E2626',
      irisColor: '#2C1C13',
      bindiColor: '#991B1B',
      glasses: true,
      glassesColor: '#523244',
      jawWidth: 0.96,
      browThick: 3.4,
      shoulderScale: 0.95,
      postureY: 3,
      styleKind: 'nandhini',
    };
  }
  return {
    firstName: 'Ananya',
    skinLight: '#E5B893',
    skinMid: '#CA916A',
    skinDark: '#9D6744',
    skinShadowDeep: '#72462B',
    hairBase: '#221814',
    hairDeep: '#0E0A08',
    hairHighlight: '#63473A',
    outfitMain: '#0F766E',
    outfitFold: '#159187',
    outfitDeep: '#094B46',
    borderGold: '#EAB308',
    blouseColor: '#0A4642',
    accentColor: '#FDE68A',
    lipColor: '#A64D4A',
    lipDark: '#6B2B29',
    irisColor: '#352218',
    bindiColor: '#0F766E',
    jawWidth: 0.94,
    browThick: 3.2,
    shoulderScale: 0.94,
    postureY: 1,
    styleKind: 'ananya',
  };
}

/**
 * Semi-realistic 2D illustrated interviewer (320×330 coordinate space).
 * Consistent upper-left window lighting, layered hair, shaded cheekbones/jawline,
 * articulated shoulders/arms/hands resting naturally on the desk, and smooth states:
 * idle | speaking | listening | thinking | nodding | writing (plus opening look-at-file).
 */
export function IllustratedInterviewerLayer({
  judgeId,
  activity,
  emotion,
  viseme,
  reducedMotion = false,
  lookingAtFile = false,
  noddingPulse = false,
}: Omit<InterviewerArtProps, 'className'>) {
  const uid = useId().replace(/:/g, '');
  const style = getStyleForJudge(judgeId);

  const [blinking, setBlinking] = useState(false);
  const [gazeOffset, setGazeOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [gestureBeat, setGestureBeat] = useState(0);
  const [autoNod, setAutoNod] = useState(false);
  const [breathPhase, setBreathPhase] = useState(0);
  const [writeTick, setWriteTick] = useState(0);

  const isWriting = activity === 'writing';
  const isSpeaking = activity === 'speaking';
  const isListening = activity === 'listening';
  const isThinking = activity === 'thinking' || emotion === 'thoughtful';
  const isNodding = noddingPulse || autoNod;
  const isSmiling =
    emotion === 'pleased' ||
    emotion === 'happy' ||
    emotion === 'encouraging' ||
    emotion === 'interested';

  // Natural random blinking (respects reducedMotion)
  useEffect(() => {
    if (reducedMotion) {
      setBlinking(false);
      return;
    }
    let alive = true;
    let openTimer: number | undefined;
    let closeTimer: number | undefined;
    const schedule = () => {
      const wait = 2600 + Math.random() * 3400;
      openTimer = window.setTimeout(() => {
        if (!alive) return;
        setBlinking(true);
        closeTimer = window.setTimeout(() => {
          if (alive) setBlinking(false);
          schedule();
        }, 125);
      }, wait);
    };
    schedule();
    return () => {
      alive = false;
      if (openTimer) window.clearTimeout(openTimer);
      if (closeTimer) window.clearTimeout(closeTimer);
    };
  }, [reducedMotion]);

  // Subtle natural eye gaze micro-movements
  useEffect(() => {
    if (reducedMotion) {
      setGazeOffset({ x: 0, y: 0 });
      return;
    }
    const id = window.setInterval(() => {
      if (lookingAtFile || isWriting) {
        setGazeOffset({ x: 1.5, y: 3.4 });
      } else if (isThinking) {
        setGazeOffset({ x: 2.2, y: -1.8 });
      } else if (isListening) {
        setGazeOffset({ x: (Math.random() - 0.5) * 1.1, y: (Math.random() - 0.5) * 0.6 });
      } else {
        setGazeOffset({ x: (Math.random() - 0.5) * 2.2, y: (Math.random() - 0.5) * 1.0 });
      }
    }, 2400);
    return () => window.clearInterval(id);
  }, [reducedMotion, lookingAtFile, isWriting, isThinking, isListening]);

  // Calm breathing oscillation
  useEffect(() => {
    if (reducedMotion) {
      setBreathPhase(0);
      return;
    }
    const start = Date.now();
    const id = window.setInterval(() => {
      setBreathPhase(Math.sin(((Date.now() - start) / 4200) * Math.PI * 2));
    }, 90);
    return () => window.clearInterval(id);
  }, [reducedMotion]);

  // Speaking hand/head cadence
  useEffect(() => {
    if (!isSpeaking || reducedMotion) {
      setGestureBeat(0);
      return;
    }
    const id = window.setInterval(() => {
      setGestureBeat((b) => (b + 1) % 4);
    }, 1050);
    return () => window.clearInterval(id);
  }, [isSpeaking, reducedMotion]);

  // Occasional warm listening nod
  useEffect(() => {
    if (!isListening || reducedMotion) {
      setAutoNod(false);
      return;
    }
    let offTimer: number | undefined;
    const id = window.setInterval(() => {
      setAutoNod(true);
      offTimer = window.setTimeout(() => setAutoNod(false), 560);
    }, 3400);
    return () => {
      window.clearInterval(id);
      if (offTimer) window.clearTimeout(offTimer);
    };
  }, [isListening, reducedMotion]);

  // Writing pen motion tick
  useEffect(() => {
    if (!isWriting || reducedMotion) {
      setWriteTick(0);
      return;
    }
    const id = window.setInterval(() => setWriteTick((t) => (t + 1) % 4), 260);
    return () => window.clearInterval(id);
  }, [isWriting, reducedMotion]);

  const browLift = emotion === 'surprised' ? -4.2 : isSmiling ? -1.8 : isThinking ? 1.4 : lookingAtFile ? 1.2 : 0;
  const breathY = reducedMotion ? 0 : breathPhase * -1.4;

  const headTiltDeg = reducedMotion
    ? 0
    : lookingAtFile || isWriting
      ? 2.2
      : isNodding
        ? 0.9
        : isThinking
          ? -3.4
          : isListening
            ? 1.5
            : isSpeaking
              ? gestureBeat === 1
                ? 1.2
                : gestureBeat === 3
                  ? -1.1
                  : 0.2
              : 0;
  const headShiftY = reducedMotion
    ? 0
    : lookingAtFile || isWriting
      ? 6.5
      : isNodding
        ? 4.2
        : 0;

  const rightHandTransform = reducedMotion
    ? ''
    : isWriting
      ? `translate(${-8 + (writeTick % 2) * 3.5} ${-4 + (writeTick > 1 ? 1.5 : -1)}) rotate(${-10 + (writeTick % 2) * 4} 214 300)`
      : isSpeaking
        ? gestureBeat === 1
          ? 'translate(-4 -11) rotate(-5 214 300)'
          : gestureBeat === 2
            ? 'translate(1 -5) rotate(2 214 300)'
            : 'translate(0 -1)'
        : isThinking
          ? 'translate(-6 -8) rotate(-4 214 300)'
          : '';

  const leftHandTransform = reducedMotion
    ? ''
    : isSpeaking
      ? gestureBeat === 2
        ? 'translate(3 -9) rotate(4 106 300)'
        : 'translate(0 -1)'
      : '';

  const gx = reducedMotion ? 0 : gazeOffset.x;
  const gy = reducedMotion ? 0 : lookingAtFile || isWriting ? 3.2 : gazeOffset.y;

  const jawHalf = 47 * style.jawWidth;
  const shoulderHalf = 104 * style.shoulderScale;

  const renderMouth = () => {
    if (isSpeaking && (viseme === 'aa' || viseme === 'oo')) {
      const rx = viseme === 'oo' ? 6.5 : 11;
      const ry = viseme === 'oo' ? 6.8 : 6;
      return (
        <g>
          <ellipse cx="160" cy="182" rx={rx + 1.5} ry={ry + 1.4} fill={style.lipColor} opacity="0.88" />
          <ellipse cx="160" cy="182" rx={rx} ry={ry} fill="#441614" />
          <path d={`M ${160 - rx + 2} 178.4 Q 160 181 ${160 + rx - 2} 178.4`} stroke="#FFF8F0" strokeWidth="1.9" fill="none" strokeLinecap="round" />
        </g>
      );
    }
    if (isSpeaking && (viseme === 'ee' || viseme === 'fv' || viseme === 'th')) {
      return (
        <g>
          <path d="M 146 180 Q 160 190 174 180 Q 160 183.5 146 180 Z" fill="#4A1A18" stroke={style.lipColor} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M 149.5 181.2 Q 160 184 170.5 181.2" stroke="#FFFDF8" strokeWidth="1.9" fill="none" strokeLinecap="round" />
        </g>
      );
    }
    if (isSpeaking) {
      return (
        <g>
          <path d="M 147 180.5 Q 160 186.5 173 180.5 Q 160 182.5 147 180.5 Z" fill="#521F1D" stroke={style.lipColor} strokeWidth="1.5" />
        </g>
      );
    }
    if (isSmiling) {
      return (
        <g>
          {/* Upper & lower lip contour */}
          <path d="M 145.5 178.5 Q 153 175.8 160 177.2 Q 167 175.8 174.5 178.5 Q 160 183 145.5 178.5 Z" fill={style.lipColor} opacity="0.6" />
          <path d="M 145.5 178.5 Q 160 191 174.5 178.5" fill="none" stroke={style.lipDark} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M 150.5 180 Q 160 185.5 169.5 180" fill="none" stroke="#FFFDF8" strokeWidth="1.8" strokeLinecap="round" opacity="0.88" />
          <path d="M 152 187.5 Q 160 190 168 187.5" fill="none" stroke={style.skinShadowDeep} strokeWidth="0.9" opacity="0.32" />
        </g>
      );
    }
    if (isThinking) {
      return <path d="M 150 182 Q 160 179.5 170 182.5" fill="none" stroke={style.lipDark} strokeWidth="2.3" strokeLinecap="round" />;
    }
    return (
      <g>
        <path d="M 148 180 Q 154 177.8 160 179 Q 166 177.8 172 180" fill="none" stroke={style.lipColor} strokeWidth="1.7" opacity="0.68" strokeLinecap="round" />
        <path d="M 147.5 180 Q 160 186.5 172.5 180" fill="none" stroke={style.lipDark} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M 153 186.5 Q 160 188.5 167 186.5" fill="none" stroke={style.skinShadowDeep} strokeWidth="0.9" opacity="0.28" />
      </g>
    );
  };

  return (
    <g transform={`translate(0 ${style.postureY + breathY})`}>
      <defs>
        {/* Warm key light from upper-left window */}
        <radialGradient id={`skin-${uid}`} cx="34%" cy="28%" r="72%">
          <stop offset="0%" stopColor={style.skinLight} />
          <stop offset="58%" stopColor={style.skinMid} />
          <stop offset="88%" stopColor={style.skinDark} />
          <stop offset="100%" stopColor={style.skinShadowDeep} />
        </radialGradient>
        <linearGradient id={`neck-${uid}`} x1="12%" y1="0%" x2="88%" y2="0%">
          <stop offset="0%" stopColor={style.skinLight} />
          <stop offset="45%" stopColor={style.skinMid} />
          <stop offset="100%" stopColor={style.skinShadowDeep} />
        </linearGradient>
        <linearGradient id={`hair-${uid}`} x1="18%" y1="0%" x2="82%" y2="100%">
          <stop offset="0%" stopColor={style.hairHighlight} />
          <stop offset="28%" stopColor={style.hairBase} />
          <stop offset="100%" stopColor={style.hairDeep} />
        </linearGradient>
        <linearGradient id={`outfit-${uid}`} x1="12%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor={style.outfitFold} />
          <stop offset="52%" stopColor={style.outfitMain} />
          <stop offset="100%" stopColor={style.outfitDeep} />
        </linearGradient>
        <linearGradient id={`zari-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="48%" stopColor={style.borderGold} />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient id={`jawShadow-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={style.skinShadowDeep} stopOpacity="0.46" />
          <stop offset="100%" stopColor={style.skinShadowDeep} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Back Hair Volume */}
      {style.styleKind === 'ananya' && (
        <g>
          <path d="M 98 130 C 90 198 100 250 118 278 L 202 278 C 220 250 230 198 222 130 Z" fill={`url(#hair-${uid})`} />
          <path d="M 106 146 C 98 194 106 232 120 260" stroke={style.hairHighlight} strokeWidth="2.4" fill="none" opacity="0.34" strokeLinecap="round" />
          <path d="M 214 146 C 220 192 212 228 200 256" stroke={style.hairHighlight} strokeWidth="2" fill="none" opacity="0.22" strokeLinecap="round" />
        </g>
      )}
      {style.styleKind === 'nandhini' && (
        <g>
          <ellipse cx="160" cy="148" rx="46" ry="39" fill={`url(#hair-${uid})`} />
          <ellipse cx="204" cy="176" rx="19" ry="17" fill={style.hairDeep} />
          <path d="M 191 165 Q 202 160 214 169" stroke="#FFFBEB" strokeWidth="4" fill="none" strokeLinecap="round" strokeDasharray="3 5" opacity="0.9" />
        </g>
      )}

      {/* Shoulders, Arms & Torso */}
      <g>
        <path
          d={`M ${160 - shoulderHalf} 320 C ${160 - shoulderHalf + 2} 254 ${160 - shoulderHalf * 0.72} 228 128 216 L 192 216 C ${160 + shoulderHalf * 0.72} 228 ${160 + shoulderHalf - 2} 254 ${160 + shoulderHalf} 320 Z`}
          fill={style.styleKind === 'rohan' || style.styleKind === 'karthik' ? `url(#outfit-${uid})` : style.blouseColor}
        />

        {/* Upper-left rim highlight & right-side ambient shadow */}
        <path d={`M ${160 - shoulderHalf + 8} 312 C ${160 - shoulderHalf + 12} 262 ${160 - shoulderHalf * 0.68} 238 120 222`} stroke="#FFFBEB" strokeWidth="2.4" opacity="0.16" fill="none" strokeLinecap="round" />
        <path d={`M ${160 + shoulderHalf - 8} 312 C ${160 + shoulderHalf - 12} 262 ${160 + shoulderHalf * 0.68} 238 200 222`} stroke="#000000" strokeWidth="4" opacity="0.22" fill="none" strokeLinecap="round" />

        {/* === ROHAN: Navy Blazer, Crisp White Shirt & Sky Tie === */}
        {style.styleKind === 'rohan' && (
          <g>
            <polygon points="131,215 160,304 189,215" fill="#F8FAFC" />
            <polygon points="131,215 151,244 139,252 127,226" fill="#E2E8F0" />
            <polygon points="189,215 169,244 181,252 193,226" fill="#CBD5E1" />
            <polygon points="152,220 168,220 165,235 155,235" fill="#0369A1" />
            <polygon points="155,235 165,235 172,292 160,308 148,292" fill="#0284C7" />
            <line x1="156" y1="246" x2="164" y2="255" stroke="#BAE6FD" strokeWidth="1.4" opacity="0.55" />
            <line x1="154" y1="266" x2="167" y2="278" stroke="#BAE6FD" strokeWidth="1.4" opacity="0.5" />
            <path d="M 127 215 L 156 304 L 112 276 L 100 236 Z" fill="#172D4B" />
            <path d="M 193 215 L 164 304 L 208 276 L 220 236 Z" fill="#12233B" />
            <polygon points="208,268 228,263 226,274 210,275" fill="#E0F2FE" />
            {/* Collar shading fold */}
            <path d="M 127 217 L 156 302" stroke="#60A5FA" strokeWidth="1" opacity="0.24" fill="none" />
          </g>
        )}

        {/* === KARTHIK: Charcoal Tailored Suit, Emerald Silk Tie & Crisp Collar === */}
        {style.styleKind === 'karthik' && (
          <g>
            <polygon points="130,214 160,306 190,214" fill="#F8FAFC" />
            <polygon points="130,214 150,243 138,252 126,225" fill="#E2E8F0" />
            <polygon points="190,214 170,243 182,252 194,225" fill="#CBD5E1" />
            <polygon points="152,219 168,219 165,234 155,234" fill="#065F46" />
            <polygon points="155,234 165,234 173,294 160,310 147,294" fill="#047857" />
            <line x1="156" y1="250" x2="165" y2="259" stroke="#6EE7B7" strokeWidth="1.2" opacity="0.45" />
            {/* Structured charcoal jacket lapels */}
            <path d="M 126 214 L 156 306 L 108 274 L 94 234 Z" fill="#1E293B" />
            <path d="M 194 214 L 164 306 L 212 274 L 226 234 Z" fill="#111827" />
            <polygon points="210,268 231,264 228,274 212,275" fill="#D1FAE5" />
            {/* Button peek */}
            <circle cx="152" cy="306" r="3" fill="#0F172A" stroke="#475569" strokeWidth="0.8" />
            <path d="M 125 216 L 155 304" stroke="#94A3B8" strokeWidth="0.9" opacity="0.22" fill="none" />
          </g>
        )}

        {/* === ANANYA: Teal Silk Saree with Crisp Pleated Pallu & Gold Zari Border === */}
        {style.styleKind === 'ananya' && (
          <g>
            <path d="M 128 216 Q 160 248 192 216 L 204 232 Q 160 268 116 232 Z" fill={style.blouseColor} />
            <path d="M 232 238 Q 250 266 258 320 L 230 320 Q 222 278 210 248 Z" fill={style.blouseColor} />
            <path d="M 229 262 L 254 273" stroke={`url(#zari-${uid})`} strokeWidth="4.6" opacity="0.92" />
            <path d="M 104 320 L 116 240 Q 160 268 214 246 L 228 320 Z" fill={`url(#outfit-${uid})`} />
            <path d="M 86 230 C 106 216 128 216 144 224 L 206 320 L 78 320 Z" fill={`url(#outfit-${uid})`} />
            <path d="M 104 220 L 130 320" stroke="#05302D" strokeWidth="3.2" opacity="0.48" fill="none" />
            <path d="M 116 220 L 154 320" stroke="#5EEAD4" strokeWidth="2.1" opacity="0.3" fill="none" />
            <path d="M 127 222 L 176 320" stroke="#05302D" strokeWidth="3.4" opacity="0.44" fill="none" />
            <path d="M 136 224 L 191 320" stroke="#5EEAD4" strokeWidth="1.9" opacity="0.24" fill="none" />
            <path d="M 86 232 C 100 225 112 222 125 222 L 194 320" stroke={`url(#zari-${uid})`} strokeWidth="5.4" fill="none" />
            <path d="M 82 237 C 96 230 108 227 121 227 L 186 320" stroke="#92400E" strokeWidth="1.2" fill="none" opacity="0.52" />
            <path d="M 144 224 L 207 320" stroke={`url(#zari-${uid})`} strokeWidth="3.8" fill="none" />
            <circle cx="118" cy="236" r="4.8" fill={`url(#zari-${uid})`} stroke="#78350F" strokeWidth="1" />
            <circle cx="118" cy="236" r="1.7" fill="#FEF3C7" />
            <path d="M 140 220 Q 160 245 180 220" fill="none" stroke="#FDE68A" strokeWidth="1.5" opacity="0.86" />
            <circle cx="160" cy="233" r="2.8" fill="#FDE68A" />
          </g>
        )}

        {/* === NANDHINI: Royal Plum Kanjeevaram Saree with Rich Zari & Pearls === */}
        {style.styleKind === 'nandhini' && (
          <g>
            <path d="M 128 216 Q 160 248 192 216 L 204 232 Q 160 268 116 232 Z" fill={style.blouseColor} />
            <path d="M 232 238 Q 250 266 258 320 L 230 320 Q 222 278 210 248 Z" fill={style.blouseColor} />
            <path d="M 229 262 L 254 273" stroke={`url(#zari-${uid})`} strokeWidth="5.4" />
            <path d="M 104 320 L 116 240 Q 160 268 214 246 L 228 320 Z" fill={`url(#outfit-${uid})`} />
            <path d="M 82 232 C 102 216 128 216 146 224 L 210 320 L 72 320 Z" fill={`url(#outfit-${uid})`} />
            <path d="M 100 220 L 125 320" stroke="#2B091E" strokeWidth="3.5" opacity="0.52" fill="none" />
            <path d="M 111 220 L 148 320" stroke="#F472B6" strokeWidth="2" opacity="0.22" fill="none" />
            <path d="M 122 221 L 168 320" stroke="#2B091E" strokeWidth="3.4" opacity="0.48" fill="none" />
            <path d="M 134 222 L 188 320" stroke="#F472B6" strokeWidth="1.9" opacity="0.18" fill="none" />
            <path d="M 84 233 C 102 224 116 221 128 221 L 198 320" stroke={`url(#zari-${uid})`} strokeWidth="6.8" fill="none" />
            <path d="M 80 238 C 98 230 112 227 124 227 L 190 320" stroke="#78350F" strokeWidth="1.3" fill="none" opacity="0.58" />
            <path d="M 144 224 L 211 320" stroke={`url(#zari-${uid})`} strokeWidth="4" fill="none" />
            <circle cx="112" cy="268" r="2.1" fill="#FDE68A" opacity="0.65" />
            <circle cx="132" cy="284" r="2.1" fill="#FDE68A" opacity="0.65" />
            <circle cx="152" cy="300" r="2.1" fill="#FDE68A" opacity="0.65" />
            <path d="M 136 220 Q 160 248 184 220" fill="none" stroke="#FFFBEB" strokeWidth="3.1" strokeLinecap="round" strokeDasharray="1 5.2" />
            <circle cx="160" cy="235" r="3.9" fill="#FFFBEB" stroke="#D6D3D1" strokeWidth="0.8" />
          </g>
        )}

        {/* Neck with cast jaw shadow */}
        <path d="M 139 186 L 139 224 Q 160 240 181 224 L 181 186 Z" fill={`url(#neck-${uid})`} />
        <ellipse cx="160" cy="199" rx="22" ry="9" fill={`url(#jawShadow-${uid})`} />
      </g>

      {/* Head Assembly */}
      <g
        transform={`translate(0 ${headShiftY}) rotate(${headTiltDeg} 160 156)`}
        style={{ transition: reducedMotion ? 'none' : 'transform 460ms cubic-bezier(0.22,1,0.36,1)' }}
      >
        {/* Ears */}
        <ellipse cx={160 - jawHalf - 5} cy="144" rx="8.5" ry="14" fill={style.skinMid} />
        <ellipse cx={160 - jawHalf - 5} cy="144" rx="4" ry="7.8" fill={style.skinDark} opacity="0.38" />
        <ellipse cx={160 + jawHalf + 5} cy="144" rx="8.5" ry="14" fill={style.skinDark} />
        <ellipse cx={160 + jawHalf + 5} cy="144" rx="4" ry="7.8" fill={style.skinShadowDeep} opacity="0.36" />

        {/* Earrings */}
        {style.styleKind === 'ananya' && (
          <>
            <circle cx={160 - jawHalf - 6} cy="155" r="3.4" fill="#F5B841" stroke="#92400E" strokeWidth="0.8" />
            <circle cx={160 + jawHalf + 6} cy="155" r="3.4" fill="#F5B841" stroke="#92400E" strokeWidth="0.8" />
          </>
        )}
        {style.styleKind === 'nandhini' && (
          <>
            <circle cx={160 - jawHalf - 6} cy="155" r="3.9" fill="#FFFBEB" stroke="#EAB308" strokeWidth="1.4" />
            <circle cx={160 + jawHalf + 6} cy="155" r="3.9" fill="#FFFBEB" stroke="#EAB308" strokeWidth="1.4" />
          </>
        )}

        {/* Balanced Semi-Realistic Face Silhouette */}
        <path
          d={`M ${160 - jawHalf - 3} 124 C ${160 - jawHalf - 3} 82 ${160 - 28} 64 160 64 C ${160 + 28} 64 ${160 + jawHalf + 3} 82 ${160 + jawHalf + 3} 124 C ${160 + jawHalf + 2} 166 ${160 + 30} 201 160 205 C ${160 - 30} 201 ${160 - jawHalf - 2} 166 ${160 - jawHalf - 3} 124 Z`}
          fill={`url(#skin-${uid})`}
        />

        {/* Soft directional cheekbone / temple shading */}
        <ellipse cx="129" cy="154" rx="14" ry="8" fill={style.skinLight} opacity="0.22" />
        <ellipse cx="128" cy="160" rx="11" ry="5.6" fill="#E06D6D" opacity={isSmiling ? 0.24 : 0.12} />
        <ellipse cx="192" cy="160" rx="11" ry="5.6" fill="#E06D6D" opacity={isSmiling ? 0.24 : 0.12} />
        <path d={`M ${160 + jawHalf - 4} 118 C ${160 + jawHalf + 2} 152 ${160 + 36} 184 160 203`} fill="none" stroke={style.skinShadowDeep} strokeWidth="6" opacity="0.1" strokeLinecap="round" />
        <ellipse cx="160" cy="194" rx="9" ry="3.2" fill="#FFFBEB" opacity="0.13" />

        {/* Subtle Bindi */}
        {style.bindiColor && (
          <circle cx="160" cy="112" r={style.styleKind === 'nandhini' ? 3.1 : 2.3} fill={style.bindiColor} />
        )}

        {/* Shaded Nose Bridge & Tip */}
        <path d="M 161 128 L 157.5 154 Q 160 159.5 166 155" fill="none" stroke={style.skinDark} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 157 128 L 155 151" fill="none" stroke={style.skinLight} strokeWidth="2" opacity="0.34" strokeLinecap="round" />
        <ellipse cx="154.5" cy="156.5" rx="1.7" ry="1.1" fill={style.skinShadowDeep} opacity="0.38" />
        <ellipse cx="164.5" cy="156.5" rx="1.7" ry="1.1" fill={style.skinShadowDeep} opacity="0.38" />

        {/* Eyebrows */}
        <path
          d={`M 124 ${124 + browLift} Q 137 ${117 + browLift} 150 ${122 + browLift}`}
          fill="none"
          stroke={style.hairBase}
          strokeWidth={style.browThick}
          strokeLinecap="round"
        />
        <path
          d={`M 170 ${122 + browLift} Q 183 ${117 + browLift} 196 ${124 + browLift}`}
          fill="none"
          stroke={style.hairBase}
          strokeWidth={style.browThick}
          strokeLinecap="round"
        />

        {/* Eyes with sclera shading, iris rings, specular catchlights, gaze & blinking */}
        {blinking ? (
          <g stroke="#1C1512" strokeWidth="2.6" fill="none" strokeLinecap="round">
            <path d="M 126 139 Q 138 145 150 139" />
            <path d="M 170 139 Q 182 145 194 139" />
          </g>
        ) : (
          <g>
            {/* Left Eye */}
            <ellipse cx="138" cy="138.5" rx="11" ry="7.4" fill="#FDFCFB" />
            <ellipse cx="138" cy="134.5" rx="10.5" ry="2.2" fill="#94A3B8" opacity="0.18" />
            <circle cx={138 + gx} cy={138.5 + gy} r="5.5" fill={style.irisColor} />
            <circle cx={138 + gx} cy={138.5 + gy} r="2.9" fill="#120B08" />
            <circle cx={140 + gx} cy={136.4 + gy} r="1.8" fill="#FFFFFF" />
            <circle cx={136.2 + gx} cy={140.2 + gy} r="0.8" fill="#FFFFFF" opacity="0.65" />
            <path d="M 125 136.2 Q 138 127.5 150.5 135.8" stroke="#18120E" strokeWidth="2.6" fill="none" strokeLinecap="round" />

            {/* Right Eye */}
            <ellipse cx="182" cy="138.5" rx="11" ry="7.4" fill="#FDFCFB" />
            <ellipse cx="182" cy="134.5" rx="10.5" ry="2.2" fill="#94A3B8" opacity="0.18" />
            <circle cx={182 + gx} cy={138.5 + gy} r="5.5" fill={style.irisColor} />
            <circle cx={182 + gx} cy={138.5 + gy} r="2.9" fill="#120B08" />
            <circle cx={184 + gx} cy={136.4 + gy} r="1.8" fill="#FFFFFF" />
            <circle cx={180.2 + gx} cy={140.2 + gy} r="0.8" fill="#FFFFFF" opacity="0.65" />
            <path d="M 169.5 135.8 Q 182 127.5 195 136.2" stroke="#18120E" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          </g>
        )}

        {/* Glasses for Nandhini & Karthik */}
        {style.glasses && (
          <g stroke={style.glassesColor || '#334155'} strokeWidth="2.6" fill="none">
            <rect x="120.5" y="127" width="34" height="22.5" rx="7" fill="#E0F2FE" fillOpacity="0.14" />
            <rect x="165.5" y="127" width="34" height="22.5" rx="7" fill="#E0F2FE" fillOpacity="0.14" />
            <line x1="154.5" y1="138" x2="165.5" y2="138" />
            <line x1={160 - jawHalf - 3} y1="136.5" x2="120.5" y2="136.5" />
            <line x1="199.5" y1="136.5" x2={160 + jawHalf + 3} y2="136.5" />
            <line x1="127" y1="131.5" x2="134" y2="137.5" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.32" strokeLinecap="round" />
            <line x1="172" y1="131.5" x2="179" y2="137.5" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.32" strokeLinecap="round" />
          </g>
        )}

        {/* Stubble for Rohan / Trim Beard for Karthik */}
        {style.stubble && (
          <path
            d="M 118 164 C 124 186 140 200 160 204 C 180 200 196 186 202 164 C 192 182 177 193 160 194 C 143 193 128 182 118 164 Z"
            fill="#1E293B"
            opacity="0.14"
          />
        )}
        {style.beard && (
          <g>
            <path
              d="M 114 156 C 118 186 136 203 160 206 C 184 203 202 186 206 156 C 196 177 180 189 160 190 C 140 189 124 177 114 156 Z"
              fill={style.hairDeep}
              opacity="0.72"
            />
            {/* Neat trimmed moustache */}
            <path d="M 145 173.5 Q 153 168.5 160 172 Q 167 168.5 175 173.5 Q 167 175.5 160 173.8 Q 153 175.5 145 173.5 Z" fill={style.hairDeep} opacity="0.82" />
          </g>
        )}

        {/* Lip-Synced Mouth */}
        {renderMouth()}

        {/* Layered Front Hair */}
        {style.styleKind === 'rohan' && (
          <g>
            <path d="M 106 128 C 101 82 124 49 160 47 C 196 49 219 80 214 127 C 209 99 195 86 172 82 C 148 78 124 88 106 128 Z" fill={`url(#hair-${uid})`} />
            <path d="M 122 74 Q 156 54 196 71" stroke="#64748B" strokeWidth="3.2" fill="none" strokeLinecap="round" opacity="0.44" />
            <path d="M 132 85 Q 160 72 188 80" stroke="#475569" strokeWidth="2.1" fill="none" strokeLinecap="round" opacity="0.32" />
          </g>
        )}
        {style.styleKind === 'karthik' && (
          <g>
            <path d="M 105 126 C 100 84 120 49 160 46 C 198 49 218 82 215 126 C 207 95 190 82 162 84 C 138 78 118 90 105 126 Z" fill={`url(#hair-${uid})`} />
            <path d="M 120 71 Q 155 52 192 67" stroke="#57534E" strokeWidth="3.2" fill="none" strokeLinecap="round" opacity="0.45" />
            <path d="M 134 83 Q 164 69 196 79" stroke="#78716C" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.26" />
          </g>
        )}
        {style.styleKind === 'ananya' && (
          <g>
            <path d="M 102 136 C 98 76 126 48 160 48 C 194 48 222 76 218 136 C 209 101 189 86 164 88 C 139 81 115 96 102 136 Z" fill={`url(#hair-${uid})`} />
            <path d="M 120 75 Q 155 58 193 73" stroke="#8A695A" strokeWidth="2.9" fill="none" strokeLinecap="round" opacity="0.48" />
            <line x1="158" y1="53" x2="157" y2="85" stroke="#18120F" strokeWidth="1.9" opacity="0.44" />
          </g>
        )}
        {style.styleKind === 'nandhini' && (
          <g>
            <path d="M 103 132 C 100 78 126 50 160 50 C 194 50 220 78 217 132 C 208 102 186 88 160 91 C 134 88 112 102 103 132 Z" fill={`url(#hair-${uid})`} />
            <path d="M 118 94 Q 140 72 162 78" stroke="#D4D4D8" strokeWidth="3.4" fill="none" strokeLinecap="round" opacity="0.65" />
            <path d="M 174 78 Q 192 82 204 102" stroke="#D4D4D8" strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.52" />
          </g>
        )}
      </g>

      {/* Resting / Gesturing / Writing Hands grounded naturally on the desk */}
      <g>
        {/* Left Hand */}
        <g transform={leftHandTransform} style={{ transition: reducedMotion ? 'none' : 'transform 420ms ease-out' }}>
          <path d="M 88 292 C 94 282 110 282 121 293 C 127 299 127 307 120 311 L 94 311 C 85 308 83 300 88 292 Z" fill={style.skinMid} />
          <path d="M 99 291 L 116 296" stroke={style.skinDark} strokeWidth="1.2" opacity="0.36" strokeLinecap="round" />
          <path d="M 96 298 L 114 303" stroke={style.skinDark} strokeWidth="1.2" opacity="0.3" strokeLinecap="round" />
          {(style.styleKind === 'ananya' || style.styleKind === 'nandhini') && (
            <path d="M 84 302 Q 89 295 95 304" stroke="#EAB308" strokeWidth="3" fill="none" strokeLinecap="round" />
          )}
        </g>

        {/* Right Hand (holds pen when writing notes!) */}
        <g transform={rightHandTransform} style={{ transition: reducedMotion ? 'none' : 'transform 340ms ease-out' }}>
          <path d="M 232 292 C 226 282 210 282 199 293 C 193 299 193 307 200 311 L 226 311 C 235 308 237 300 232 292 Z" fill={style.skinDark} />
          <path d="M 221 291 L 204 296" stroke={style.skinShadowDeep} strokeWidth="1.2" opacity="0.36" strokeLinecap="round" />
          <path d="M 224 298 L 206 303" stroke={style.skinShadowDeep} strokeWidth="1.2" opacity="0.3" strokeLinecap="round" />
          {(style.styleKind === 'ananya' || style.styleKind === 'nandhini') && (
            <path d="M 236 302 Q 231 295 225 304" stroke="#EAB308" strokeWidth="3" fill="none" strokeLinecap="round" />
          )}
          {isWriting && (
            <g transform="translate(184, 294) rotate(-32)">
              <rect x="0" y="-2.5" width="42" height="5" rx="2" fill="#0F172A" />
              <polygon points="0,-2.5 -8,0 0,2.5" fill="#FDE68A" />
            </g>
          )}
        </g>
      </g>
    </g>
  );
}

/** Standalone wrapper for showing an interviewer portrait anywhere outside the office scene. */
export function IllustratedInterviewer({
  judgeId,
  activity,
  emotion,
  viseme,
  reducedMotion = false,
  className = '',
}: InterviewerArtProps) {
  const style = getStyleForJudge(judgeId);
  return (
    <svg
      viewBox="0 0 320 330"
      className={`w-full h-full select-none ${className}`}
      role="img"
      aria-label={`${style.firstName}, ${activity}`}
    >
      <IllustratedInterviewerLayer
        judgeId={judgeId}
        activity={activity}
        emotion={emotion}
        viseme={viseme}
        reducedMotion={reducedMotion}
      />
    </svg>
  );
}
