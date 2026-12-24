import { useEffect, useId, useState } from 'react';
import type { AvatarActivity, AvatarEmotion, JudgeId, Viseme } from '@/src/types';

export interface InterviewerArtProps {
  judgeId: JudgeId;
  activity: AvatarActivity;
  emotion: AvatarEmotion;
  viseme: Viseme;
  className?: string;
}

interface CharacterStyle {
  firstName: string;
  skinLight: string;
  skinMid: string;
  skinDark: string;
  hairBase: string;
  hairDeep: string;
  hairHighlight: string;
  outfitMain: string;
  outfitFold: string;
  outfitDeep: string;
  borderGold: string;
  blouseColor: string;
  lipColor: string;
  bindiColor?: string;
  glasses?: boolean;
  styleKind: 'teacher' | 'manager' | 'chair';
}

function getStyleForJudge(judgeId: JudgeId): CharacterStyle {
  if (judgeId === 'judge_male' || judgeId === 'judge_imran' || judgeId === 'judge_harpreet') {
    return {
      firstName: 'Rohan',
      skinLight: '#DAA278',
      skinMid: '#C0835A',
      skinDark: '#945B38',
      hairBase: '#1F1B18',
      hairDeep: '#0D0B0A',
      hairHighlight: '#4E4B49',
      outfitMain: '#1E3A5F',
      outfitFold: '#264975',
      outfitDeep: '#12243B',
      borderGold: '#38BDF8',
      blouseColor: '#F8FAFC',
      lipColor: '#8B4A3C',
      styleKind: 'manager',
    };
  }
  if (judgeId === 'judge_prof' || judgeId === 'judge_meera' || judgeId === 'judge_lakshmi') {
    return {
      firstName: 'Nandhini',
      skinLight: '#CFA07E',
      skinMid: '#B57F5C',
      skinDark: '#8A5638',
      hairBase: '#27272A',
      hairDeep: '#111214',
      hairHighlight: '#9CA3AF',
      outfitMain: '#6B214C',
      outfitFold: '#832B5E',
      outfitDeep: '#451230',
      borderGold: '#F5B841',
      blouseColor: '#3B0D28',
      lipColor: '#914141',
      bindiColor: '#991B1B',
      glasses: true,
      styleKind: 'chair',
    };
  }
  return {
    firstName: 'Ananya',
    skinLight: '#E0B28D',
    skinMid: '#C78E67',
    skinDark: '#9C6643',
    hairBase: '#231A16',
    hairDeep: '#0F0B09',
    hairHighlight: '#5A4136',
    outfitMain: '#0F766E',
    outfitFold: '#148F86',
    outfitDeep: '#0A4F4A',
    borderGold: '#F2B84B',
    blouseColor: '#0A4844',
    lipColor: '#A14845',
    bindiColor: '#0F766E',
    styleKind: 'teacher',
  };
}

/**
 * Pure SVG layer group (300×320 coordinate space) so it can sit seamlessly inside
 * the unified IllustratedOffice SVG scene OR standalone inside IllustratedInterviewer.
 */
export function IllustratedInterviewerLayer({
  judgeId,
  activity,
  emotion,
  viseme,
}: Omit<InterviewerArtProps, 'className'>) {
  const uid = useId().replace(/:/g, '');
  const style = getStyleForJudge(judgeId);
  const [blinking, setBlinking] = useState(false);
  const [gestureBeat, setGestureBeat] = useState(0);
  const [nodding, setNodding] = useState(false);

  // Smooth natural blinking loop
  useEffect(() => {
    let alive = true;
    let openTimer: number | undefined;
    let closeTimer: number | undefined;
    const schedule = () => {
      const wait = 2600 + Math.random() * 2900;
      openTimer = window.setTimeout(() => {
        if (!alive) return;
        setBlinking(true);
        closeTimer = window.setTimeout(() => {
          if (alive) setBlinking(false);
          schedule();
        }, 135);
      }, wait);
    };
    schedule();
    return () => {
      alive = false;
      if (openTimer) window.clearTimeout(openTimer);
      if (closeTimer) window.clearTimeout(closeTimer);
    };
  }, []);

  // Gentle speaking hand gesture beat (never erratic, calm teacher cadence)
  useEffect(() => {
    if (activity !== 'speaking') {
      setGestureBeat(0);
      return;
    }
    const id = window.setInterval(() => {
      setGestureBeat((b) => (b + 1) % 3);
    }, 1150);
    return () => window.clearInterval(id);
  }, [activity]);

  // Occasional warm listening nod
  useEffect(() => {
    if (activity !== 'listening') {
      setNodding(false);
      return;
    }
    let offTimer: number | undefined;
    const id = window.setInterval(() => {
      setNodding(true);
      offTimer = window.setTimeout(() => setNodding(false), 540);
    }, 3600);
    return () => {
      window.clearInterval(id);
      if (offTimer) window.clearTimeout(offTimer);
    };
  }, [activity]);

  const isSpeaking = activity === 'speaking';
  const isThinking = activity === 'thinking' || emotion === 'thoughtful';
  const isSmiling =
    emotion === 'pleased' ||
    emotion === 'happy' ||
    emotion === 'encouraging' ||
    emotion === 'interested';

  const browLift = emotion === 'surprised' ? -5 : isSmiling ? -2 : isThinking ? 1.5 : 0;
  const headTransform = nodding
    ? 'translate(0 3.5) rotate(0.8 150 155)'
    : isThinking
      ? 'rotate(-3.5 150 155)'
      : activity === 'listening'
        ? 'rotate(1.6 150 155)'
        : isSpeaking
          ? gestureBeat === 1
            ? 'rotate(1.1 150 155)'
            : gestureBeat === 2
              ? 'rotate(-1.0 150 155)'
              : 'rotate(0 150 155)'
          : 'rotate(0 150 155)';

  // Hand gesture transforms (hands join desk surface smoothly)
  const rightHandShift = isSpeaking
    ? gestureBeat === 1
      ? 'translate(-4 -14) rotate(-6 206 292)'
      : gestureBeat === 2
        ? 'translate(2 -8) rotate(3 206 292)'
        : 'translate(0 -4)'
    : isThinking
      ? 'translate(-6 -10) rotate(-4 206 292)'
      : 'translate(0 0)';
  const leftHandShift = isSpeaking
    ? gestureBeat === 2
      ? 'translate(4 -11) rotate(5 94 292)'
      : 'translate(0 -2)'
    : 'translate(0 0)';

  const renderMouth = () => {
    if (isSpeaking && (viseme === 'aa' || viseme === 'oo')) {
      const rx = viseme === 'oo' ? 7 : 12;
      const ry = viseme === 'oo' ? 7.8 : 6.8;
      return (
        <g>
          <ellipse cx="150" cy="180" rx={rx + 1.2} ry={ry + 1.2} fill={style.lipColor} opacity="0.88" />
          <ellipse cx="150" cy="180" rx={rx} ry={ry} fill="#4D1917" />
          <path d={`M ${150 - rx + 2.5} 175.8 Q 150 179.2 ${150 + rx - 2.5} 175.8`} stroke="#FFF8F0" strokeWidth="2.1" fill="none" strokeLinecap="round" />
        </g>
      );
    }
    if (isSpeaking && (viseme === 'ee' || viseme === 'fv' || viseme === 'th')) {
      return (
        <g>
          <path d="M 135 178 Q 150 190 165 178 Q 150 183 135 178 Z" fill="#521C1A" stroke={style.lipColor} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M 138.5 179.5 Q 150 182.8 161.5 179.5" stroke="#FFFDF8" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </g>
      );
    }
    if (isSpeaking) {
      return (
        <g>
          <path d="M 137 179 Q 150 186 163 179 Q 150 181.5 137 179 Z" fill="#5E2320" stroke={style.lipColor} strokeWidth="1.6" />
        </g>
      );
    }
    if (isSmiling) {
      return (
        <g>
          <path d="M 135 176 Q 150 191 165 176" fill="none" stroke={style.lipColor} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M 140 178.5 Q 150 185 160 178.5" fill="none" stroke="#FFFDF8" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
          <path d="M 134 175 Q 137 177.5 139 178" fill="none" stroke={style.skinDark} strokeWidth="1.1" opacity="0.45" />
          <path d="M 166 175 Q 163 177.5 161 178" fill="none" stroke={style.skinDark} strokeWidth="1.1" opacity="0.45" />
        </g>
      );
    }
    if (isThinking) {
      return <path d="M 140 180 Q 150 177.5 160 181" fill="none" stroke={style.lipColor} strokeWidth="2.9" strokeLinecap="round" />;
    }
    return (
      <g>
        <path d="M 137 178 Q 150 186.5 163 178" fill="none" stroke={style.lipColor} strokeWidth="3" strokeLinecap="round" />
        <path d="M 143 184.5 Q 150 186.5 157 184.5" fill="none" stroke={style.skinDark} strokeWidth="1" opacity="0.3" />
      </g>
    );
  };

  return (
    <g className="hd-breathe-group">
      <defs>
        <radialGradient id={`skin-${uid}`} cx="44%" cy="32%" r="66%">
          <stop offset="0%" stopColor={style.skinLight} />
          <stop offset="60%" stopColor={style.skinMid} />
          <stop offset="100%" stopColor={style.skinDark} />
        </radialGradient>
        <linearGradient id={`neck-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={style.skinDark} />
          <stop offset="55%" stopColor={style.skinMid} />
          <stop offset="100%" stopColor={style.skinDark} />
        </linearGradient>
        <linearGradient id={`hair-${uid}`} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor={style.hairHighlight} stopOpacity="0.92" />
          <stop offset="32%" stopColor={style.hairBase} />
          <stop offset="100%" stopColor={style.hairDeep} />
        </linearGradient>
        <linearGradient id={`outfit-${uid}`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={style.outfitFold} />
          <stop offset="55%" stopColor={style.outfitMain} />
          <stop offset="100%" stopColor={style.outfitDeep} />
        </linearGradient>
        <linearGradient id={`zari-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor={style.borderGold} />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>

      {/* Back Hair Volume */}
      {style.styleKind === 'teacher' && (
        <g>
          <path
            d="M 88 128 C 82 192 92 246 106 270 L 194 270 C 208 246 218 192 212 128 Z"
            fill={`url(#hair-${uid})`}
          />
          {/* Subtle flowing side strands */}
          <path d="M 96 150 C 90 194 98 228 110 250" stroke={style.hairHighlight} strokeWidth="2.4" fill="none" opacity="0.32" strokeLinecap="round" />
          <path d="M 204 150 C 210 194 202 228 190 250" stroke={style.hairHighlight} strokeWidth="2.4" fill="none" opacity="0.32" strokeLinecap="round" />
        </g>
      )}
      {style.styleKind === 'chair' && (
        <g>
          {/* Low classical bun peeking behind nape + soft jasmine accent dot band */}
          <ellipse cx="150" cy="146" rx="44" ry="38" fill={`url(#hair-${uid})`} />
          <ellipse cx="192" cy="176" rx="18" ry="16" fill={style.hairDeep} />
          <path d="M 180 166 Q 190 162 201 169" stroke="#FFFBEB" strokeWidth="4.2" fill="none" strokeLinecap="round" strokeDasharray="3 5" opacity="0.92" />
        </g>
      )}

      {/* Torso / Shoulders */}
      <g>
        {/* Main shoulder & torso silhouette */}
        <path
          d="M 46 312 C 48 250 76 226 118 214 L 182 214 C 224 226 252 250 254 312 Z"
          fill={style.styleKind === 'manager' ? `url(#outfit-${uid})` : style.blouseColor}
        />

        {/* Sleeve highlights for natural 3D contour */}
        <path d="M 52 310 C 56 262 76 238 104 224" stroke="#FFFFFF" strokeWidth="2" opacity="0.1" fill="none" />
        <path d="M 248 310 C 244 262 224 238 196 224" stroke="#000000" strokeWidth="3" opacity="0.16" fill="none" />

        {/* === ROHAN: Crisp Navy Blazer, White Shirt & Tie === */}
        {style.styleKind === 'manager' && (
          <g>
            {/* Shirt V opening */}
            <polygon points="122,213 150,296 178,213" fill="#F8FAFC" />
            <polygon points="122,213 142,240 130,248 118,224" fill="#E2E8F0" />
            <polygon points="178,213 158,240 170,248 182,224" fill="#E2E8F0" />
            {/* Collar & knot */}
            <polygon points="142,218 158,218 155,232 145,232" fill="#0284C7" />
            <polygon points="145,232 155,232 162,286 150,302 138,286" fill="#0EA5E9" />
            <line x1="146" y1="242" x2="154" y2="250" stroke="#7DD3FC" strokeWidth="1.5" opacity="0.55" />
            <line x1="144" y1="260" x2="157" y2="273" stroke="#7DD3FC" strokeWidth="1.5" opacity="0.55" />
            {/* Blazer lapels */}
            <path d="M 118 214 L 146 296 L 106 270 L 94 232 Z" fill="#172C49" />
            <path d="M 182 214 L 154 296 L 194 270 L 206 232 Z" fill="#172C49" />
            {/* Subtle pocket square */}
            <polygon points="196,262 214,258 212,268 198,269" fill="#E0F2FE" />
            {/* Lapel stitching highlight */}
            <path d="M 118 216 L 145 292" stroke="#60A5FA" strokeWidth="1" opacity="0.25" fill="none" />
            <path d="M 182 216 L 155 292" stroke="#60A5FA" strokeWidth="1" opacity="0.25" fill="none" />
          </g>
        )}

        {/* === ANANYA: Warm Teal Silk Saree with Crisp Pleated Pallu & Gold Zari Border === */}
        {style.styleKind === 'teacher' && (
          <g>
            {/* Blouse neckline */}
            <path d="M 118 214 Q 150 246 182 214 L 192 228 Q 150 264 108 228 Z" fill={style.blouseColor} />
            {/* Right saree sleeve border */}
            <path d="M 224 234 Q 242 262 248 312 L 222 312 Q 214 274 202 246 Z" fill={style.blouseColor} />
            <path d="M 222 258 L 245 268" stroke={`url(#zari-${uid})`} strokeWidth="4.5" opacity="0.92" />

            {/* Lower draped chest folds */}
            <path d="M 96 312 L 106 236 Q 150 264 206 244 L 220 312 Z" fill={`url(#outfit-${uid})`} />

            {/* Diagonal pleated pallu over left shoulder */}
            <path
              d="M 78 226 C 98 214 118 214 134 222 L 196 312 L 72 312 Z"
              fill={`url(#outfit-${uid})`}
            />
            {/* Deep saree pleat shadows + soft silk highlights */}
            <path d="M 96 218 L 122 312" stroke="#063936" strokeWidth="3.2" opacity="0.45" fill="none" />
            <path d="M 108 218 L 146 312" stroke="#5EEAD4" strokeWidth="2.2" opacity="0.28" fill="none" />
            <path d="M 118 220 L 166 312" stroke="#063936" strokeWidth="3.4" opacity="0.45" fill="none" />
            <path d="M 127 222 L 182 312" stroke="#5EEAD4" strokeWidth="2" opacity="0.24" fill="none" />

            {/* Gold zari woven border along both edges of the pallu */}
            <path d="M 78 228 C 92 222 104 220 116 220 L 184 312" stroke={`url(#zari-${uid})`} strokeWidth="5.5" fill="none" />
            <path d="M 74 233 C 88 227 100 225 112 225 L 176 312" stroke="#92400E" strokeWidth="1.2" fill="none" opacity="0.55" />
            <path d="M 134 222 L 197 312" stroke={`url(#zari-${uid})`} strokeWidth="4" fill="none" />
            {/* Tiny brooch pinning the pallu neatly */}
            <circle cx="110" cy="234" r="4.8" fill={`url(#zari-${uid})`} stroke="#78350F" strokeWidth="1" />
            <circle cx="110" cy="234" r="1.8" fill="#FEF3C7" />
            {/* Delicate gold chain */}
            <path d="M 130 218 Q 150 242 170 218" fill="none" stroke="#FDE68A" strokeWidth="1.6" opacity="0.85" />
            <circle cx="150" cy="231" r="2.8" fill="#FDE68A" />
          </g>
        )}

        {/* === NANDHINI: Royal Plum Kanjeevaram Saree with Rich Zari Pleats & Pearls === */}
        {style.styleKind === 'chair' && (
          <g>
            {/* Blouse neckline */}
            <path d="M 118 214 Q 150 246 182 214 L 192 228 Q 150 264 108 228 Z" fill={style.blouseColor} />
            {/* Right saree sleeve border */}
            <path d="M 224 234 Q 242 262 248 312 L 222 312 Q 214 274 202 246 Z" fill={style.blouseColor} />
            <path d="M 222 258 L 245 268" stroke={`url(#zari-${uid})`} strokeWidth="5.5" />

            {/* Lower silk base */}
            <path d="M 96 312 L 106 236 Q 150 264 206 244 L 220 312 Z" fill={`url(#outfit-${uid})`} />

            {/* Wide pleated silk pallu across shoulder */}
            <path
              d="M 74 228 C 94 214 118 214 136 222 L 200 312 L 66 312 Z"
              fill={`url(#outfit-${uid})`}
            />
            {/* Multi-fold silk pleat texture */}
            <path d="M 92 218 L 116 312" stroke="#310A22" strokeWidth="3.5" opacity="0.5" fill="none" />
            <path d="M 102 218 L 138 312" stroke="#F472B6" strokeWidth="2.1" opacity="0.22" fill="none" />
            <path d="M 113 219 L 158 312" stroke="#310A22" strokeWidth="3.5" opacity="0.5" fill="none" />
            <path d="M 124 220 L 178 312" stroke="#F472B6" strokeWidth="2.1" opacity="0.2" fill="none" />
            <path d="M 86 244 L 94 312" stroke="#310A22" strokeWidth="2.5" opacity="0.35" fill="none" />

            {/* Double gold zari temple border */}
            <path d="M 76 229 C 94 221 108 219 118 219 L 188 312" stroke={`url(#zari-${uid})`} strokeWidth="7" fill="none" />
            <path d="M 72 234 C 90 227 104 224 114 224 L 180 312" stroke="#78350F" strokeWidth="1.4" fill="none" opacity="0.6" />
            <path d="M 134 222 L 201 312" stroke={`url(#zari-${uid})`} strokeWidth="4.2" fill="none" />

            {/* Subtle gold motif dots on silk */}
            <circle cx="104" cy="264" r="2.1" fill="#FDE68A" opacity="0.65" />
            <circle cx="122" cy="278" r="2.1" fill="#FDE68A" opacity="0.65" />
            <circle cx="96" cy="292" r="2.1" fill="#FDE68A" opacity="0.65" />
            <circle cx="144" cy="294" r="2.1" fill="#FDE68A" opacity="0.65" />

            {/* Pearl necklace */}
            <path d="M 126 218 Q 150 246 174 218" fill="none" stroke="#FFFBEB" strokeWidth="3.2" strokeLinecap="round" strokeDasharray="1 5.2" />
            <circle cx="150" cy="233" r="4" fill="#FFFBEB" stroke="#D6D3D1" strokeWidth="0.8" />
          </g>
        )}

        {/* Neck with soft jaw shadow */}
        <path d="M 130 186 L 130 222 Q 150 236 170 222 L 170 186 Z" fill={`url(#neck-${uid})`} />
        <ellipse cx="150" cy="197" rx="20" ry="7.5" fill="#5D331E" opacity="0.28" />
      </g>

      {/* Head assembly */}
      <g transform={headTransform} style={{ transition: 'transform 420ms cubic-bezier(0.22,1,0.36,1)' }}>
        {/* Ears */}
        <ellipse cx="96" cy="144" rx="8.5" ry="13.5" fill={style.skinMid} />
        <ellipse cx="96" cy="144" rx="4.2" ry="7.5" fill={style.skinDark} opacity="0.35" />
        <ellipse cx="204" cy="144" rx="8.5" ry="13.5" fill={style.skinMid} />
        <ellipse cx="204" cy="144" rx="4.2" ry="7.5" fill={style.skinDark} opacity="0.35" />

        {/* Earrings */}
        {style.styleKind === 'teacher' && (
          <>
            <circle cx="95" cy="154" r="3.4" fill="#F5B841" stroke="#92400E" strokeWidth="0.8" />
            <circle cx="205" cy="154" r="3.4" fill="#F5B841" stroke="#92400E" strokeWidth="0.8" />
          </>
        )}
        {style.styleKind === 'chair' && (
          <>
            <circle cx="95" cy="154" r="3.8" fill="#FFFBEB" stroke="#F5B841" strokeWidth="1.5" />
            <circle cx="205" cy="154" r="3.8" fill="#FFFBEB" stroke="#F5B841" strokeWidth="1.5" />
          </>
        )}

        {/* Face shape (balanced warm proportions) */}
        <path
          d="M 100 124 C 100 84 122 66 150 66 C 178 66 200 84 200 124 C 200 166 181 200 150 203 C 119 200 100 166 100 124 Z"
          fill={`url(#skin-${uid})`}
        />

        {/* Soft face contour & blush */}
        <ellipse cx="118" cy="159" rx="12" ry="6.2" fill="#E06D6D" opacity={isSmiling ? 0.27 : 0.14} />
        <ellipse cx="182" cy="159" rx="12" ry="6.2" fill="#E06D6D" opacity={isSmiling ? 0.27 : 0.14} />
        {/* Gentle chin highlight */}
        <ellipse cx="150" cy="193" rx="9" ry="3.2" fill="#FFFFFF" opacity="0.12" />

        {/* Subtle bindi */}
        {style.bindiColor && <circle cx="150" cy="112" r={style.styleKind === 'chair' ? 3.2 : 2.3} fill={style.bindiColor} />}

        {/* Nose with gentle shading */}
        <path d="M 150 132 L 146.5 155 Q 150 160 155 155" fill="none" stroke={style.skinDark} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx="149" cy="153" rx="2" ry="3.4" fill="#FFFFFF" opacity="0.16" />

        {/* Eyebrows */}
        <path
          d={`M 114 ${124 + browLift} Q 127 ${117 + browLift} 140 ${122 + browLift}`}
          fill="none"
          stroke={style.hairBase}
          strokeWidth={style.styleKind === 'manager' ? '4.8' : '3.6'}
          strokeLinecap="round"
        />
        <path
          d={`M 160 ${122 + browLift} Q 173 ${117 + browLift} 186 ${124 + browLift}`}
          fill="none"
          stroke={style.hairBase}
          strokeWidth={style.styleKind === 'manager' ? '4.8' : '3.6'}
          strokeLinecap="round"
        />

        {/* Eyes with iris depth, catchlights & smooth blinking */}
        {blinking ? (
          <g stroke="#1F1815" strokeWidth="2.8" fill="none" strokeLinecap="round">
            <path d="M 116 138 Q 128 144 140 138" />
            <path d="M 160 138 Q 172 144 184 138" />
          </g>
        ) : (
          <g>
            {/* Left eye */}
            <ellipse cx="128" cy="138" rx="11.2" ry="7.8" fill="#FFFFFF" />
            <circle cx={isThinking ? 130.5 : 128} cy={isThinking ? 136 : 138} r="5.6" fill="#3B2418" />
            <circle cx={isThinking ? 130.5 : 128} cy={isThinking ? 136 : 138} r="3.1" fill="#170E0A" />
            <circle cx={isThinking ? 132.5 : 130} cy={isThinking ? 134 : 136} r="1.9" fill="#FFFFFF" />
            <circle cx={isThinking ? 128.5 : 126} cy={isThinking ? 138 : 140} r="0.85" fill="#FFFFFF" opacity="0.7" />
            <path d="M 115 135.5 Q 128 127 140.5 135" stroke="#1A1310" strokeWidth="2.7" fill="none" strokeLinecap="round" />

            {/* Right eye */}
            <ellipse cx="172" cy="138" rx="11.2" ry="7.8" fill="#FFFFFF" />
            <circle cx={isThinking ? 174.5 : 172} cy={isThinking ? 136 : 138} r="5.6" fill="#3B2418" />
            <circle cx={isThinking ? 174.5 : 172} cy={isThinking ? 136 : 138} r="3.1" fill="#170E0A" />
            <circle cx={isThinking ? 176.5 : 174} cy={isThinking ? 134 : 136} r="1.9" fill="#FFFFFF" />
            <circle cx={isThinking ? 172.5 : 170} cy={isThinking ? 138 : 140} r="0.85" fill="#FFFFFF" opacity="0.7" />
            <path d="M 159.5 135 Q 172 127 185 135.5" stroke="#1A1310" strokeWidth="2.7" fill="none" strokeLinecap="round" />
          </g>
        )}

        {/* Glasses for Nandhini */}
        {style.glasses && (
          <g stroke="#3F2D3A" strokeWidth="2.7" fill="none">
            <rect x="111" y="126.5" width="33" height="23" rx="7.5" fill="#E0F2FE" fillOpacity="0.16" />
            <rect x="156" y="126.5" width="33" height="23" rx="7.5" fill="#E0F2FE" fillOpacity="0.16" />
            <line x1="144" y1="137.5" x2="156" y2="137.5" />
            <line x1="99" y1="136" x2="111" y2="136" />
            <line x1="189" y1="136" x2="201" y2="136" />
            {/* Soft lens sheen */}
            <line x1="117" y1="131" x2="124" y2="137" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.35" strokeLinecap="round" />
            <line x1="162" y1="131" x2="169" y2="137" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.35" strokeLinecap="round" />
          </g>
        )}

        {/* Light neat stubble for Rohan */}
        {style.styleKind === 'manager' && (
          <path
            d="M 109 164 C 114 186 130 198 150 202 C 170 198 186 186 191 164 C 181 182 167 192 150 193 C 133 192 119 182 109 164 Z"
            fill="#1E293B"
            opacity="0.13"
          />
        )}

        {/* Lip-synced Mouth */}
        {renderMouth()}

        {/* Front Hair Layer */}
        {style.styleKind === 'manager' && (
          <g>
            <path
              d="M 95 129 C 90 82 113 50 150 48 C 186 50 209 80 205 128 C 200 100 186 88 164 84 C 141 80 116 88 100 112 Z"
              fill={`url(#hair-${uid})`}
            />
            <path d="M 114 75 Q 148 56 186 73" stroke="#64748B" strokeWidth="3.2" fill="none" strokeLinecap="round" opacity="0.45" />
            <path d="M 122 86 Q 152 72 178 82" stroke="#475569" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.35" />
          </g>
        )}
        {style.styleKind === 'teacher' && (
          <g>
            <path
              d="M 92 136 C 89 76 116 50 150 50 C 184 50 211 76 208 136 C 200 102 180 86 154 88 C 130 82 106 96 92 136 Z"
              fill={`url(#hair-${uid})`}
            />
            <path d="M 112 76 Q 146 60 184 74" stroke="#7A5B4E" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.45" />
            <line x1="149" y1="54" x2="147" y2="85" stroke="#1F1815" strokeWidth="2" opacity="0.45" />
          </g>
        )}
        {style.styleKind === 'chair' && (
          <g>
            <path
              d="M 93 132 C 91 78 117 51 150 51 C 183 51 209 78 207 132 C 199 103 177 88 150 91 C 123 88 101 103 93 132 Z"
              fill={`url(#hair-${uid})`}
            />
            {/* Graceful silver waves */}
            <path d="M 110 95 Q 130 72 152 78" stroke="#CBD5E1" strokeWidth="3.6" fill="none" strokeLinecap="round" opacity="0.65" />
            <path d="M 164 78 Q 182 82 195 102" stroke="#CBD5E1" strokeWidth="2.8" fill="none" strokeLinecap="round" opacity="0.52" />
          </g>
        )}
      </g>

      {/* Expressive grounded hands resting on the desk edge (gesturing softly when speaking) */}
      <g>
        {/* Left sleeve/hand */}
        <g transform={leftHandShift} style={{ transition: 'transform 420ms ease-out' }}>
          <path d="M 76 284 C 82 276 96 276 108 286 C 113 291 114 298 108 302 L 82 302 C 74 300 72 292 76 284 Z" fill={style.skinMid} />
          <path d="M 88 282 L 104 287" stroke={style.skinDark} strokeWidth="1.2" opacity="0.38" strokeLinecap="round" />
          <path d="M 85 289 L 103 293" stroke={style.skinDark} strokeWidth="1.2" opacity="0.32" strokeLinecap="round" />
          {/* Subtle gold bangle for Ananya / Nandhini */}
          {style.styleKind !== 'manager' && (
            <path d="M 72 294 Q 77 288 83 296" stroke="#F5B841" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          )}
        </g>

        {/* Right sleeve/hand */}
        <g transform={rightHandShift} style={{ transition: 'transform 420ms ease-out' }}>
          <path d="M 224 284 C 218 276 204 276 192 286 C 187 291 186 298 192 302 L 218 302 C 226 300 228 292 224 284 Z" fill={style.skinMid} />
          <path d="M 212 282 L 196 287" stroke={style.skinDark} strokeWidth="1.2" opacity="0.38" strokeLinecap="round" />
          <path d="M 215 289 L 197 293" stroke={style.skinDark} strokeWidth="1.2" opacity="0.32" strokeLinecap="round" />
          {style.styleKind !== 'manager' && (
            <path d="M 228 294 Q 223 288 217 296" stroke="#F5B841" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          )}
        </g>
      </g>
    </g>
  );
}

/**
 * Standalone wrapper for showing an interviewer portrait anywhere outside the office scene.
 */
export function IllustratedInterviewer({
  judgeId,
  activity,
  emotion,
  viseme,
  className = '',
}: InterviewerArtProps) {
  const style = getStyleForJudge(judgeId);
  return (
    <svg
      viewBox="0 0 300 320"
      className={`w-full h-full select-none ${className}`}
      role="img"
      aria-label={`${style.firstName}, ${activity}`}
    >
      <IllustratedInterviewerLayer
        judgeId={judgeId}
        activity={activity}
        emotion={emotion}
        viseme={viseme}
      />
    </svg>
  );
}
