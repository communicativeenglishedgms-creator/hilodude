interface MotionProps {
  reducedMotion?: boolean;
}

/**
 * Lively sunny-day / starry-night illustrated hero backdrop behind the waving Buddy.
 */
export function HeroBuddyBackdrop({ reducedMotion = false }: MotionProps) {
  return (
    <svg
      viewBox="0 0 960 280"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    >
      {/* Day sky & rolling hills */}
      <g className="dark:hidden">
        <defs>
          <linearGradient id="hdHeroDaySky" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7DD3FC" />
            <stop offset="52%" stopColor="#BAE6FD" />
            <stop offset="100%" stopColor="#FEF3C7" />
          </linearGradient>
        </defs>
        <rect width="960" height="280" fill="url(#hdHeroDaySky)" />
        {/* Warm smiling sun */}
        <g className={reducedMotion ? '' : 'home-grow'} transform="translate(840 66)">
          <circle cx="0" cy="0" r="46" fill="#FDE047" opacity="0.45" />
          <circle cx="0" cy="0" r="30" fill="#FACC15" />
        </g>
        {/* Fluffy drifting clouds */}
        <g className={reducedMotion ? '' : 'cloud-drift'} fill="#FFFFFF" opacity="0.88">
          <path d="M120 76a22 22 0 0 1 18-36 28 28 0 0 1 52-6 20 20 0 0 1 16 42z" />
        </g>
        <g className={reducedMotion ? '' : 'cloud-drift-slow'} fill="#FFFFFF" opacity="0.8">
          <path d="M510 56a18 18 0 0 1 14-28 24 24 0 0 1 42-4 18 18 0 0 1 12 32z" />
        </g>
        {/* Green playful hills */}
        <path d="M0 218Q210 156 470 208T960 192V280H0z" fill="#86EFAC" />
        <path d="M0 242Q290 196 580 238T960 220V280H0z" fill="#4ADE80" />
        {/* Little sunny flowers */}
        <circle cx="88" cy="242" r="5" fill="#F472B6" />
        <circle cx="88" cy="242" r="2" fill="#FEF08A" />
        <circle cx="318" cy="236" r="5" fill="#FB923C" />
        <circle cx="318" cy="236" r="2" fill="#FFFFFF" />
        <circle cx="712" cy="238" r="5" fill="#FACC15" />
        <circle cx="712" cy="238" r="2" fill="#FFFFFF" />
      </g>

      {/* Night sky & twinkling stars */}
      <g className="hidden dark:block">
        <defs>
          <linearGradient id="hdHeroNightSky" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1E1B4B" />
            <stop offset="55%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
        </defs>
        <rect width="960" height="280" fill="url(#hdHeroNightSky)" />
        {/* Crescent moon */}
        <g transform="translate(840 68)">
          <circle cx="0" cy="0" r="32" fill="#FEF08A" />
          <circle cx="12" cy="-8" r="28" fill="#182235" />
        </g>
        {/* Stars */}
        <circle cx="120" cy="48" r="3.5" fill="#FEF08A" className={reducedMotion ? '' : 'daynight-star'} />
        <circle cx="290" cy="36" r="2.5" fill="#BAE6FD" className={reducedMotion ? '' : 'daynight-star-delay'} />
        <circle cx="480" cy="54" r="3" fill="#FDE68A" className={reducedMotion ? '' : 'daynight-star'} />
        <circle cx="660" cy="38" r="2.5" fill="#E0E7FF" className={reducedMotion ? '' : 'daynight-star-delay'} />
        <circle cx="745" cy="96" r="2.2" fill="#FDE68A" className={reducedMotion ? '' : 'daynight-star'} />
        {/* Soft twilight hills */}
        <path d="M0 220Q220 162 490 212T960 198V280H0z" fill="#1E293B" />
        <path d="M0 246Q280 202 580 242T960 224V280H0z" fill="#0F172A" opacity="0.85" />
      </g>
    </svg>
  );
}

/**
 * Cheerful animated waving hand badge positioned beside the user's Buddy.
 */
export function WavingHandBadge({ reducedMotion = false }: MotionProps) {
  return (
    <svg
      viewBox="0 0 56 56"
      className={`w-11 h-11 drop-shadow-md ${reducedMotion ? '' : 'home-wave'}`}
      aria-hidden="true"
    >
      <circle cx="28" cy="28" r="25" fill="#FEF08A" stroke="#CA8A04" strokeWidth="3" />
      <g fill="#FBBF24" stroke="#92400E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 36v-15a3 3 0 0 1 6 0v8" />
        <path d="M28 31v-14a3 3 0 0 1 6 0v14" />
        <path d="M34 31v-11a3 3 0 0 1 6 0v15a10 10 0 0 1-10 10h-4a10 10 0 0 1-9-6l-4-9a3 3 0 0 1 5.5-2.5L22 31" />
      </g>
    </svg>
  );
}

/**
 * 1. Speak — Friendly animated animal interviewer owl with sound waves
 */
export function SpeakTileArt({ reducedMotion = false }: MotionProps) {
  return (
    <svg viewBox="0 0 140 104" className="w-full h-full" aria-hidden="true">
      <rect width="140" height="104" rx="18" fill="#E0E7FF" className="dark:fill-indigo-950/70" />
      <circle cx="70" cy="56" r="38" fill="#C7D2FE" className="dark:fill-indigo-900/60" />
      {/* Sound waves */}
      <g
        fill="none"
        stroke="#4F46E5"
        strokeWidth="3.5"
        strokeLinecap="round"
        className={reducedMotion ? '' : 'gram-pulse'}
      >
        <path d="M106 42a16 16 0 0 1 0 22" />
        <path d="M34 42a16 16 0 0 0 0 22" />
      </g>
      {/* Cute owl interviewer */}
      <g className={reducedMotion ? '' : 'home-bob'} transform="translate(70 58)">
        <ellipse cx="0" cy="14" rx="22" ry="20" fill="#7C3AED" />
        <ellipse cx="0" cy="18" rx="13" ry="12" fill="#EDE9FE" />
        <circle cx="0" cy="-8" r="20" fill="#6D28D9" />
        <polygon points="-16,-20 -12,-34 -3,-24" fill="#5B21B6" />
        <polygon points="16,-20 12,-34 3,-24" fill="#5B21B6" />
        {/* Glasses & expressive eyes */}
        <circle cx="-8" cy="-8" r="8" fill="#FFFFFF" stroke="#FACC15" strokeWidth="2.5" />
        <circle cx="8" cy="-8" r="8" fill="#FFFFFF" stroke="#FACC15" strokeWidth="2.5" />
        <circle cx="-7" cy="-8" r="3.5" fill="#1E293B" />
        <circle cx="9" cy="-8" r="3.5" fill="#1E293B" />
        <polygon points="-4,0 4,0 0,8" fill="#F59E0B" />
      </g>
    </svg>
  );
}

/**
 * 2. Cinema — Animated clapperboard & shining film screen
 */
export function CinemaTileArt({ reducedMotion = false }: MotionProps) {
  return (
    <svg viewBox="0 0 140 104" className="w-full h-full" aria-hidden="true">
      <rect width="140" height="104" rx="18" fill="#FEF3C7" className="dark:fill-amber-950/60" />
      {/* Starburst */}
      <circle cx="108" cy="24" r="6" fill="#F59E0B" className={reducedMotion ? '' : 'home-grow'} />
      <circle cx="28" cy="30" r="4" fill="#EF4444" />
      {/* Clapperboard body */}
      <g transform="translate(70 60)">
        <rect x="-34" y="-12" width="68" height="40" rx="7" fill="#1E293B" />
        {/* Play button inside screen */}
        <polygon points="-7,-2 -7,18 12,8" fill="#FACC15" />
        {/* Animated hinged clapper top */}
        <g className={reducedMotion ? '' : 'home-tilt'} transform="translate(-34 -12)">
          <rect x="0" y="-16" width="68" height="14" rx="4" fill="#DC2626" />
          <polygon points="10,-16 20,-16 12,-2 2,-2" fill="#FFFFFF" />
          <polygon points="30,-16 40,-16 32,-2 22,-2" fill="#FFFFFF" />
          <polygon points="50,-16 60,-16 52,-2 42,-2" fill="#FFFFFF" />
        </g>
      </g>
    </svg>
  );
}

/**
 * 3. Learn — Open sparkling storybook with floating idea bulb
 */
export function LearnTileArt({ reducedMotion = false }: MotionProps) {
  return (
    <svg viewBox="0 0 140 104" className="w-full h-full" aria-hidden="true">
      <rect width="140" height="104" rx="18" fill="#E0F2FE" className="dark:fill-sky-950/65" />
      {/* Glowing floating bulb */}
      <g className={reducedMotion ? '' : 'home-bob'} transform="translate(70 28)">
        <circle cx="0" cy="0" r="14" fill="#FDE047" opacity="0.5" />
        <circle cx="0" cy="0" r="9" fill="#FACC15" />
        <rect x="-3.5" y="8" width="7" height="5" rx="2" fill="#475569" />
      </g>
      {/* Bright open book */}
      <g transform="translate(70 68)">
        <path d="M-40-16q20-8 40 2v32q-20-8-40 0z" fill="#FFFFFF" stroke="#0284C7" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M40-16q-20-8-40 2v32q20-8 40 0z" fill="#F0F9FF" stroke="#0284C7" strokeWidth="3.5" strokeLinejoin="round" />
        <line x1="-29" y1="-4" x2="-10" y2="-2" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
        <line x1="-29" y1="6" x2="-12" y2="8" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
        <line x1="10" y1="-2" x2="29" y2="-4" stroke="#0EA5E9" strokeWidth="3" strokeLinecap="round" />
        <line x1="10" y1="8" x2="27" y2="6" stroke="#0EA5E9" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/**
 * 4. Practice — Gleaming trophy & joyful stars
 */
export function PracticeTileArt({ reducedMotion = false }: MotionProps) {
  return (
    <svg viewBox="0 0 140 104" className="w-full h-full" aria-hidden="true">
      <rect width="140" height="104" rx="18" fill="#DCFCE7" className="dark:fill-emerald-950/65" />
      {/* Twinkling stars */}
      <path d="M32 24l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#F59E0B" className={reducedMotion ? '' : 'home-grow'} />
      <path d="M110 28l2.5 5.5 5.5 2.5-5.5 2.5-2.5 5.5-2.5-5.5-5.5-2.5 5.5-2.5z" fill="#10B981" className={reducedMotion ? '' : 'home-grow'} />
      {/* Animated golden game trophy */}
      <g className={reducedMotion ? '' : 'home-bob'} transform="translate(70 54)">
        <path d="M-22-18h-8c0 14 6 20 12 20" fill="none" stroke="#D97706" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M22-18h8c0 14-6 20-12 20" fill="none" stroke="#D97706" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M-22-24h44v18c0 14-10 24-22 24s-22-10-22-24z" fill="#FACC15" stroke="#B45309" strokeWidth="3" strokeLinejoin="round" />
        <rect x="-5" y="18" width="10" height="12" fill="#D97706" />
        <rect x="-18" y="28" width="36" height="9" rx="4" fill="#B45309" />
        <path d="M0-14l2.8 5.5 6 .9-4.3 4.2 1 6L0-1.3-5.5 1.6l1-6L-8.8-8.6l6-.9z" fill="#FEF9C3" />
      </g>
    </svg>
  );
}

/**
 * 5. Progress — Rising bars & joyful sprouting arrow
 */
export function ProgressTileArt({ reducedMotion = false }: MotionProps) {
  return (
    <svg viewBox="0 0 140 104" className="w-full h-full" aria-hidden="true">
      <rect width="140" height="104" rx="18" fill="#F3E8FF" className="dark:fill-violet-950/65" />
      {/* Rising chart bars */}
      <rect x="28" y="64" width="18" height="24" rx="5" fill="#A78BFA" />
      <rect x="58" y="48" width="18" height="40" rx="5" fill="#8B5CF6" />
      <rect x="88" y="30" width="18" height="58" rx="5" fill="#6D28D9" />
      {/* Climbing spark arrow */}
      <g className={reducedMotion ? '' : 'home-bob'}>
        <path d="M26 52l34-18 32-16" fill="none" stroke="#F59E0B" strokeWidth="4.5" strokeLinecap="round" />
        <polygon points="94,10 108,14 98,26" fill="#F59E0B" />
      </g>
    </svg>
  );
}

/** Mini picture icons for Today's Mission steps */
export function MissionWordIcon() {
  return (
    <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
      <rect x="4" y="6" width="32" height="28" rx="8" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2.5" />
      <circle cx="20" cy="18" r="6" fill="#FACC15" />
      <rect x="10" y="27" width="20" height="3.5" rx="2" fill="#D97706" />
    </svg>
  );
}

export function MissionPracticeIcon() {
  return (
    <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
      <rect x="4" y="6" width="32" height="28" rx="8" fill="#DCFCE7" stroke="#10B981" strokeWidth="2.5" />
      <path d="M20 11l3 6 6.5.9-4.7 4.5 1.1 6.5-5.9-3.1-5.9 3.1 1.1-6.5-4.7-4.5 6.5-.9z" fill="#10B981" />
    </svg>
  );
}

export function MissionSpeakIcon() {
  return (
    <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
      <rect x="4" y="6" width="32" height="28" rx="8" fill="#E0E7FF" stroke="#4F46E5" strokeWidth="2.5" />
      <rect x="16" y="11" width="8" height="12" rx="4" fill="#4F46E5" />
      <path d="M12 20a8 8 0 0 0 16 0M20 28v3" fill="none" stroke="#4F46E5" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function StreakFlameArt({ reducedMotion = false, active = true }: MotionProps & { active?: boolean }) {
  return (
    <svg
      viewBox="0 0 56 56"
      className={`w-12 h-12 shrink-0 ${active && !reducedMotion ? 'home-flame' : ''}`}
      aria-hidden="true"
    >
      <path
        d="M28 6c8 11 18 16 18 29a18 18 0 1 1-36 0c0-10 7-17 11-22 1 5 4 7 4 7 1-5 3-10 3-14z"
        fill={active ? '#F97316' : '#94A3B8'}
        stroke={active ? '#C2410C' : '#64748B'}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M28 24c4 6 8 9 8 15a8 8 0 1 1-16 0c0-6 4-10 8-15z"
        fill={active ? '#FDE047' : '#CBD5E1'}
      />
    </svg>
  );
}
