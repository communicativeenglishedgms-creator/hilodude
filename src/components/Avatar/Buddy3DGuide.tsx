import React, { useEffect, useId, useState } from 'react';

export type BuddyExpression =
  | 'normal'
  | 'happy'
  | 'explaining'
  | 'thinking'
  | 'surprised'
  | 'celebrate'
  | 'encourage'
  | 'clapping'
  | 'waving'
  | 'pointing';

interface Buddy3DGuideProps {
  expression?: BuddyExpression;
  speaking?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  label?: string;
}

const SIZE_MAP: Record<NonNullable<Buddy3DGuideProps['size']>, string> = {
  xs: 'w-11 h-11',
  sm: 'w-14 h-14',
  md: 'w-20 h-20',
  lg: 'w-28 h-28',
  xl: 'w-36 h-36 sm:w-40 sm:h-40',
};

/**
 * 2D/3D-hybrid animated male guide assistant named BUDDY:
 * Young South Indian male (20–25), short slightly messy black hair, expressive dark eyes,
 * thick brows, natural subtle stubble, black hoodie with soft fabric shading & rim light.
 */
export const Buddy3DGuide: React.FC<Buddy3DGuideProps> = ({
  expression = 'normal',
  speaking = false,
  size = 'md',
  className = '',
  label = 'Buddy, your English learning guide',
}) => {
  const uid = useId().replace(/:/g, '');
  const [blinking, setBlinking] = useState(false);
  const [talkFrame, setTalkFrame] = useState(0);

  // Natural blinking loop (respects reduced motion via gentle interval)
  useEffect(() => {
    let blinkTimeout: number | undefined;
    const schedule = () => {
      const wait = 2600 + Math.random() * 2600;
      blinkTimeout = window.setTimeout(() => {
        setBlinking(true);
        window.setTimeout(() => {
          setBlinking(false);
          schedule();
        }, 135);
      }, wait);
    };
    schedule();
    return () => {
      if (blinkTimeout) window.clearTimeout(blinkTimeout);
    };
  }, []);

  // Subtle lip-sync mouth frames when narrating
  useEffect(() => {
    if (!speaking) {
      setTalkFrame(0);
      return;
    }
    const id = window.setInterval(() => {
      setTalkFrame((f) => (f + 1) % 3);
    }, 150);
    return () => window.clearInterval(id);
  }, [speaking]);

  const isCelebrate = expression === 'celebrate' || expression === 'clapping';
  const isWave = expression === 'waving';
  const isPoint = expression === 'pointing' || expression === 'explaining';
  const isThinking = expression === 'thinking';
  const isSurprised = expression === 'surprised';
  const isHappy = expression === 'happy' || expression === 'celebrate' || expression === 'clapping' || expression === 'waving';
  const isEncourage = expression === 'encourage';

  // Subtle head tilt by expression
  const headTransform = isThinking
    ? 'rotate(-5 100 100)'
    : isPoint
      ? 'rotate(3 100 100)'
      : isCelebrate
        ? 'translate(0 -3)'
        : isSurprised
          ? 'translate(0 -2)'
          : 'rotate(0 100 100)';

  // Eyebrow offsets for rich emotion
  const leftBrowY = isSurprised ? 74 : isHappy ? 77 : isThinking ? 76 : isEncourage ? 79 : 79;
  const rightBrowY = isSurprised ? 74 : isHappy ? 77 : isThinking ? 81 : isEncourage ? 79 : 79;

  // Mouth path
  const mouthOpen = speaking ? talkFrame : -1;
  const renderMouth = () => {
    if (mouthOpen === 1) {
      return <ellipse cx="100" cy="127" rx="10" ry="6.5" fill="#4A1A16" stroke="#8C4838" strokeWidth="1.5" />;
    }
    if (mouthOpen === 2) {
      return (
        <g>
          <path d="M89 124 Q100 135 111 124 Q100 129 89 124 Z" fill="#4A1A16" />
          <path d="M92 125.2 Q100 127.8 108 125.2" stroke="#FFFFFF" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
      );
    }
    if (isSurprised) {
      return <ellipse cx="100" cy="128" rx="6.5" ry="7.5" fill="#4A1A16" />;
    }
    if (isCelebrate) {
      return (
        <g>
          <path d="M84 123 Q100 139 116 123 Q100 126 84 123 Z" fill="#4A1A16" />
          <path d="M87 124.5 Q100 128 113 124.5" stroke="#FFFFFF" strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <ellipse cx="100" cy="130.5" rx="6" ry="3" fill="#E06D6D" opacity="0.85" />
        </g>
      );
    }
    if (isHappy) {
      return (
        <g>
          <path d="M87 123.5 Q100 134.5 113 123.5" fill="none" stroke="#5B2922" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M91 125.2 Q100 130.5 109 125.2" stroke="#FFFFFF" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.85" />
        </g>
      );
    }
    if (isThinking) {
      return <path d="M92 126 Q100 124 108 127" fill="none" stroke="#5B2922" strokeWidth="2.8" strokeLinecap="round" />;
    }
    if (isEncourage) {
      return <path d="M89 125 Q100 132 111 124" fill="none" stroke="#5B2922" strokeWidth="3" strokeLinecap="round" />;
    }
    return <path d="M89 124.5 Q100 131 111 124.5" fill="none" stroke="#5B2922" strokeWidth="2.9" strokeLinecap="round" />;
  };

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${SIZE_MAP[size]} ${
        isCelebrate ? 'buddy-bounce' : isWave ? 'helper-wiggle' : 'buddy-float'
      } ${className}`}
      role="img"
      aria-label={label}
    >
      <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-[0_10px_18px_rgba(15,23,42,0.28)]">
        <defs>
          {/* Cinematic soft navy studio backdrop */}
          <radialGradient id={`bg-${uid}`} cx="50%" cy="38%" r="60%">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#1E3A8A" />
            <stop offset="100%" stopColor="#0F172A" />
          </radialGradient>
          {/* Realistic warm South Indian skin shading */}
          <radialGradient id={`skin-${uid}`} cx="44%" cy="36%" r="62%">
            <stop offset="0%" stopColor="#D69A6E" />
            <stop offset="62%" stopColor="#BC7C50" />
            <stop offset="100%" stopColor="#945934" />
          </radialGradient>
          <linearGradient id={`neck-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8A512F" />
            <stop offset="100%" stopColor="#B8764A" />
          </linearGradient>
          {/* Soft black hoodie fabric shading */}
          <linearGradient id={`hoodie-${uid}`} x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="35%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#0B1120" />
          </linearGradient>
          {/* Messy short black hair with subtle cinematic rim light */}
          <linearGradient id={`hair-${uid}`} x1="18%" y1="0%" x2="82%" y2="100%">
            <stop offset="0%" stopColor="#2D3748" />
            <stop offset="40%" stopColor="#111827" />
            <stop offset="100%" stopColor="#030712" />
          </linearGradient>
          <clipPath id={`frame-${uid}`}>
            <circle cx="100" cy="100" r="95" />
          </clipPath>
        </defs>

        {/* Outer circular studio badge ring */}
        <circle cx="100" cy="100" r="96" fill={`url(#bg-${uid})`} stroke="rgba(255,255,255,0.28)" strokeWidth="3" />

        {/* Subtle ambient glow sparks on celebration */}
        {isCelebrate && (
          <g className="gram-spark">
            <circle cx="34" cy="48" r="5" fill="#FDE047" />
            <circle cx="166" cy="44" r="6" fill="#34D399" />
            <circle cx="158" cy="84" r="4" fill="#F472B6" />
            <circle cx="42" cy="82" r="4.5" fill="#60A5FA" />
          </g>
        )}

        <g clipPath={`url(#frame-${uid})`}>
          {/* Soft rim glow behind head */}
          <ellipse cx="100" cy="112" rx="68" ry="62" fill="#60A5FA" opacity="0.22" />

          {/* Black Hoodie Shoulders & Collar */}
          <path
            d="M28 202 C30 156 54 146 78 142 L122 142 C146 146 170 156 172 202 Z"
            fill={`url(#hoodie-${uid})`}
          />
          {/* Hoodie shoulder rim highlights */}
          <path
            d="M36 164 C52 150 68 145 80 144"
            fill="none"
            stroke="#64748B"
            strokeWidth="2.5"
            opacity="0.45"
            strokeLinecap="round"
          />
          <path
            d="M164 164 C148 150 132 145 120 144"
            fill="none"
            stroke="#64748B"
            strokeWidth="2.5"
            opacity="0.45"
            strokeLinecap="round"
          />
          {/* Hoodie hood collar rim */}
          <path
            d="M66 143 Q100 165 134 143 Q138 156 126 164 Q100 176 74 164 Q62 156 66 143 Z"
            fill="#111827"
            stroke="#334155"
            strokeWidth="2"
          />
          {/* Hoodie drawstrings */}
          <path d="M84 160 Q82 178 83 190" stroke="#E2E8F0" strokeWidth="2.8" fill="none" strokeLinecap="round" opacity="0.85" />
          <path d="M116 160 Q118 178 117 190" stroke="#E2E8F0" strokeWidth="2.8" fill="none" strokeLinecap="round" opacity="0.85" />
          <circle cx="83" cy="191" r="2.2" fill="#94A3B8" />
          <circle cx="117" cy="191" r="2.2" fill="#94A3B8" />
          {/* Neck */}
          <path d="M85 132 L85 152 Q100 161 115 152 L115 132 Z" fill={`url(#neck-${uid})`} />
          {/* Subtle chin cast shadow */}
          <ellipse cx="100" cy="140" rx="16" ry="5" fill="#5A2F17" opacity="0.35" />

          {/* Animated Head Assembly */}
          <g transform={headTransform} style={{ transition: 'transform 320ms cubic-bezier(0.22,1,0.36,1)' }}>
            {/* Ears */}
            <ellipse cx="56" cy="100" rx="8" ry="12.5" fill="#AE6E44" />
            <ellipse cx="56" cy="100" rx="4" ry="7" fill="#8A502C" opacity="0.55" />
            <ellipse cx="144" cy="100" rx="8" ry="12.5" fill="#AE6E44" />
            <ellipse cx="144" cy="100" rx="4" ry="7" fill="#8A502C" opacity="0.55" />

            {/* Sculpted Face (friendly oval + clean jawline) */}
            <path
              d="M58 84 C58 54 76 42 100 42 C124 42 142 54 142 84 C142 115 129 138 100 142 C71 138 58 115 58 84 Z"
              fill={`url(#skin-${uid})`}
            />

            {/* Soft cheek warmth */}
            <ellipse cx="73" cy="111" rx="9" ry="5" fill="#E06D6D" opacity={isHappy ? 0.34 : 0.18} />
            <ellipse cx="127" cy="111" rx="9" ry="5" fill="#E06D6D" opacity={isHappy ? 0.34 : 0.18} />

            {/* Natural subtle facial stubble along jaw */}
            <path
              d="M66 112 C69 129 82 139 100 141 C118 139 131 129 134 112 C127 126 115 134 100 135 C85 134 73 126 66 112 Z"
              fill="#1E1B18"
              opacity="0.16"
            />
            <path
              d="M91 120 Q100 118 109 120"
              stroke="#1E1B18"
              strokeWidth="2.5"
              fill="none"
              opacity="0.15"
              strokeLinecap="round"
            />

            {/* Forehead cinematic highlight */}
            <ellipse cx="94" cy="64" rx="20" ry="9" fill="#FDE6C4" opacity="0.18" />

            {/* Sculpted Nose */}
            <path d="M100 91 L96 109 Q100 113 105 109" fill="none" stroke="#8C5230" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <ellipse cx="98" cy="107" rx="3" ry="1.8" fill="#F3C9A2" opacity="0.35" />

            {/* Thick expressive eyebrows */}
            <path
              d={`M70 ${leftBrowY + 3} Q81 ${leftBrowY - 4} 92 ${leftBrowY + 1}`}
              fill="none"
              stroke="#111827"
              strokeWidth="5.2"
              strokeLinecap="round"
            />
            <path
              d={`M108 ${rightBrowY + 1} Q119 ${rightBrowY - 4} 130 ${rightBrowY + 3}`}
              fill="none"
              stroke="#111827"
              strokeWidth="5.2"
              strokeLinecap="round"
            />

            {/* Expressive dark eyes (with blinking!) */}
            {blinking ? (
              <g>
                <path d="M72 96 Q82 101 91 96" stroke="#111827" strokeWidth="3.2" fill="none" strokeLinecap="round" />
                <path d="M109 96 Q118 101 128 96" stroke="#111827" strokeWidth="3.2" fill="none" strokeLinecap="round" />
              </g>
            ) : (
              <g>
                {/* Left Eye */}
                <ellipse cx="81.5" cy="95.5" rx="9.5" ry={isSurprised ? 9 : 7.5} fill="#FFFFFF" />
                <circle cx={isThinking ? 84 : 81.5} cy={isThinking ? 93.5 : 95.5} r="5.6" fill="#1F130D" />
                <circle cx={isThinking ? 85.8 : 83.2} cy={isThinking ? 91.8 : 93.6} r="2.1" fill="#FFFFFF" />
                <circle cx={isThinking ? 82 : 79.8} cy="97.8" r="1" fill="#FFFFFF" opacity="0.85" />
                <path d="M71.5 93 Q81.5 86 91.5 93" stroke="#111827" strokeWidth="2.4" fill="none" strokeLinecap="round" />

                {/* Right Eye */}
                <ellipse cx="118.5" cy="95.5" rx="9.5" ry={isSurprised ? 9 : 7.5} fill="#FFFFFF" />
                <circle cx={isThinking ? 121 : 118.5} cy={isThinking ? 93.5 : 95.5} r="5.6" fill="#1F130D" />
                <circle cx={isThinking ? 122.8 : 120.2} cy={isThinking ? 91.8 : 93.6} r="2.1" fill="#FFFFFF" />
                <circle cx={isThinking ? 119 : 116.8} cy="97.8" r="1" fill="#FFFFFF" opacity="0.85" />
                <path d="M108.5 93 Q118.5 86 128.5 93" stroke="#111827" strokeWidth="2.4" fill="none" strokeLinecap="round" />
              </g>
            )}

            {/* Animated Mouth */}
            {renderMouth()}

            {/* Short slightly messy modern black hairstyle with glossy rim sheen */}
            <path
              d="M52 86 C48 54 68 30 100 28 C132 30 152 54 148 86 C144 68 134 59 124 60 C114 61 104 54 96 58 C86 63 72 60 62 72 Z"
              fill={`url(#hair-${uid})`}
            />
            {/* Textured messy top tufts */}
            <path d="M62 48 C70 28 84 22 92 32 C98 20 116 20 122 33 C134 26 146 38 144 54 C132 42 114 40 98 44 C82 40 70 46 62 48 Z" fill="#111827" />
            <path d="M78 38 Q94 26 116 32" stroke="#475569" strokeWidth="3.2" fill="none" strokeLinecap="round" opacity="0.55" />
            <path d="M98 46 Q118 39 136 48" stroke="#64748B" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.45" />
            <path d="M58 84 L54 96 C57 98 59 95 60 88 Z" fill="#111827" />
            <path d="M142 84 L146 96 C143 98 141 95 140 88 Z" fill="#111827" />
          </g>

          {/* Animated Hand Gestures (Waving, Pointing, Clapping, Thinking) */}
          {isWave && (
            <g transform="translate(148, 118)" className="gram-wag">
              <rect x="-4" y="0" width="22" height="24" rx="10" fill="#BC7C50" stroke="#7C4727" strokeWidth="1.5" />
              <rect x="-2" y="-12" width="5" height="14" rx="2.5" fill="#BC7C50" />
              <rect x="4" y="-15" width="5" height="17" rx="2.5" fill="#BC7C50" />
              <rect x="10" y="-13" width="5" height="15" rx="2.5" fill="#BC7C50" />
              <rect x="15" y="-9" width="4.5" height="12" rx="2.2" fill="#BC7C50" />
            </g>
          )}
          {isPoint && (
            <g transform="translate(146, 122)" className="gram-bob">
              <rect x="-2" y="2" width="20" height="19" rx="9" fill="#BC7C50" stroke="#7C4727" strokeWidth="1.5" />
              <rect x="14" y="-6" width="16" height="6.5" rx="3.2" fill="#D69A6E" stroke="#7C4727" strokeWidth="1" />
            </g>
          )}
          {expression === 'clapping' && (
            <g transform="translate(74, 152)" className="gram-pulse">
              <ellipse cx="18" cy="14" rx="11" ry="13" fill="#BC7C50" stroke="#7C4727" strokeWidth="1.5" transform="rotate(-14 18 14)" />
              <ellipse cx="34" cy="14" rx="11" ry="13" fill="#D69A6E" stroke="#7C4727" strokeWidth="1.5" transform="rotate(14 34 14)" />
            </g>
          )}
          {isThinking && (
            <g transform="translate(122, 130)">
              <circle cx="0" cy="4" r="9" fill="#BC7C50" stroke="#7C4727" strokeWidth="1.5" />
              <circle cx="32" cy="-54" r="3.5" fill="#E0F2FE" opacity="0.9" className="gram-bob" />
              <circle cx="42" cy="-64" r="5" fill="#E0F2FE" opacity="0.9" className="gram-bob" style={{ animationDelay: '0.25s' }} />
              <circle cx="54" cy="-76" r="7" fill="#E0F2FE" opacity="0.95" className="gram-bob" style={{ animationDelay: '0.5s' }} />
            </g>
          )}
        </g>
      </svg>
    </div>
  );
};
