interface MotionProps {
  reducedMotion?: boolean;
}

/**
 * Refined architectural daylight / twilight gallery backdrop for the Hero stage.
 * Uses subtle radial illumination, soft horizon geometry, and fine hairline framing.
 */
export function HeroBuddyBackdrop({ reducedMotion = false }: MotionProps) {
  return (
    <svg
      viewBox="0 0 960 360"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        <pattern id="hdGalleryGridLight" width="48" height="48" patternUnits="userSpaceOnUse">
          <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#0F172A" strokeWidth="0.6" opacity="0.045" />
        </pattern>
        <pattern id="hdGalleryGridDark" width="48" height="48" patternUnits="userSpaceOnUse">
          <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#E2E8F0" strokeWidth="0.6" opacity="0.05" />
        </pattern>
        <linearGradient id="hdStudioWallLight" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FAF9F6" />
          <stop offset="55%" stopColor="#F4F3EF" />
          <stop offset="100%" stopColor="#ECEAE2" />
        </linearGradient>
        <linearGradient id="hdStudioWallDark" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="55%" stopColor="#111A2E" />
          <stop offset="100%" stopColor="#0B1120" />
        </linearGradient>
        <radialGradient id="hdStudioKeyLight" cx="76%" cy="32%" r="54%">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.42" />
          <stop offset="52%" stopColor="#C7D2FE" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#FAF9F6" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="hdStudioKeyDark" cx="76%" cy="32%" r="54%">
          <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.28" />
          <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hdArchPlinthLight" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#E7E5DF" />
          <stop offset="100%" stopColor="#DCD8CF" />
        </linearGradient>
        <linearGradient id="hdArchPlinthDark" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#151E2E" />
        </linearGradient>
      </defs>

      {/* Light gallery canvas */}
      <g className="dark:hidden">
        <rect width="960" height="360" fill="url(#hdStudioWallLight)" />
        <rect width="960" height="360" fill="url(#hdGalleryGridLight)" />
        <rect width="960" height="360" fill="url(#hdStudioKeyLight)" />

        {/* Architectural gallery arch framing the Buddy side */}
        <path
          d="M645 360 V142 a128 128 0 0 1 256 0 V360 Z"
          fill="#EFECE4"
          stroke="#D6D1C4"
          strokeWidth="1.5"
        />
        <path
          d="M663 360 V146 a110 110 0 0 1 220 0 V360 Z"
          fill="#F8F6F1"
          stroke="#E5E0D5"
          strokeWidth="1"
        />
        {/* Subtle studio pedestal shelf */}
        <path d="M620 296 h306 v64 H620 Z" fill="url(#hdArchPlinthLight)" />
        <line x1="620" y1="296" x2="926" y2="296" stroke="#C8C2B4" strokeWidth="1.2" />
        {/* Soft window light bands */}
        <g className={reducedMotion ? '' : 'window-light'} opacity="0.22">
          <polygon points="710,36 762,36 692,296 640,296" fill="#FFFFFF" />
          <polygon points="782,36 814,36 744,296 712,296" fill="#FFFFFF" />
        </g>
        {/* Minimal horizon trim */}
        <line x1="0" y1="296" x2="620" y2="296" stroke="#DDD8CD" strokeWidth="1" />
        {/* Subtle framed gallery accent line */}
        <circle cx="590" cy="86" r="18" fill="none" stroke="#C7D2FE" strokeWidth="1.5" opacity="0.8" />
        <circle cx="590" cy="86" r="5" fill="#4F46E5" opacity="0.22" />
      </g>

      {/* Dark gallery canvas */}
      <g className="hidden dark:block">
        <rect width="960" height="360" fill="url(#hdStudioWallDark)" />
        <rect width="960" height="360" fill="url(#hdGalleryGridDark)" />
        <rect width="960" height="360" fill="url(#hdStudioKeyDark)" />

        <path
          d="M645 360 V142 a128 128 0 0 1 256 0 V360 Z"
          fill="#162033"
          stroke="#2A364F"
          strokeWidth="1.5"
        />
        <path
          d="M663 360 V146 a110 110 0 0 1 220 0 V360 Z"
          fill="#1A253B"
          stroke="#334155"
          strokeWidth="1"
        />
        <path d="M620 296 h306 v64 H620 Z" fill="url(#hdArchPlinthDark)" />
        <line x1="620" y1="296" x2="926" y2="296" stroke="#334155" strokeWidth="1.2" />
        <line x1="0" y1="296" x2="620" y2="296" stroke="#1E293B" strokeWidth="1" />
        <circle cx="590" cy="86" r="18" fill="none" stroke="#6366F1" strokeWidth="1.5" opacity="0.45" />
        <circle cx="590" cy="86" r="5" fill="#818CF8" opacity="0.4" />
      </g>
    </svg>
  );
}

/**
 * Clean sculpted waving hand emblem positioned beside the user's Buddy.
 */
export function WavingHandBadge({ reducedMotion = false }: MotionProps) {
  return (
    <svg
      viewBox="0 0 56 56"
      className={`w-10 h-10 drop-shadow-sm ${reducedMotion ? '' : 'home-wave'}`}
      aria-hidden="true"
    >
      <circle cx="28" cy="28" r="24" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
      <g fill="#FBBF24" stroke="#92400E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 36v-15a3 3 0 0 1 6 0v8" />
        <path d="M28 31v-14a3 3 0 0 1 6 0v14" />
        <path d="M34 31v-11a3 3 0 0 1 6 0v15a10 10 0 0 1-10 10h-4a10 10 0 0 1-9-6l-4-9a3 3 0 0 1 5.5-2.5L22 31" />
      </g>
    </svg>
  );
}

/**
 * 1. Speak — Finished studio interview room preview with layered oak desk,
 *    tweed owl interviewer, framed window light, mug, and live voice arcs.
 */
export function SpeakTileArt({ reducedMotion = false }: MotionProps) {
  return (
    <svg viewBox="0 0 420 240" preserveAspectRatio="xMidYMid slice" className="w-full h-full" aria-hidden="true">
      <defs>
        <linearGradient id="spWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E6ECF5" />
          <stop offset="100%" stopColor="#D3DCEF" />
        </linearGradient>
        <linearGradient id="spWallDark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1B253A" />
          <stop offset="100%" stopColor="#111827" />
        </linearGradient>
        <linearGradient id="spDesk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#B07D52" />
          <stop offset="100%" stopColor="#7C5332" />
        </linearGradient>
        <linearGradient id="spDeskTop" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#C89668" />
          <stop offset="50%" stopColor="#BD895C" />
          <stop offset="100%" stopColor="#A97449" />
        </linearGradient>
        <linearGradient id="spWindow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#C7D2FE" />
        </linearGradient>
        <pattern id="spWoodGrain" width="48" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 6 Q12 3 24 6 T48 6" fill="none" stroke="#5C3A21" strokeWidth="0.9" opacity="0.22" />
        </pattern>
      </defs>

      {/* Wall backdrop */}
      <rect width="420" height="240" fill="url(#spWall)" className="dark:hidden" />
      <rect width="420" height="240" fill="url(#spWallDark)" className="hidden dark:block" />

      {/* Tall studio window left */}
      <g transform="translate(26 24)">
        <rect width="92" height="134" rx="4" fill="url(#spWindow)" opacity="0.9" stroke="#94A3B8" strokeWidth="3" />
        <line x1="46" y1="0" x2="46" y2="134" stroke="#94A3B8" strokeWidth="2.5" />
        <line x1="0" y1="68" x2="92" y2="68" stroke="#94A3B8" strokeWidth="2.5" />
        <polygon points="92,10 170,134 92,134" fill="#FFFFFF" opacity="0.24" />
      </g>

      {/* Framed bookshelf / art print right */}
      <g transform="translate(306 32)">
        <rect width="84" height="62" rx="4" fill="#F8FAFC" stroke="#64748B" strokeWidth="3" />
        <path d="M12 46 Q32 22 50 38 T76 28 V54 H12 Z" fill="#A5B4FC" opacity="0.65" />
        <circle cx="62" cy="18" r="7" fill="#FCD34D" opacity="0.85" />
        {/* Bookshelf beneath */}
        <rect x="-8" y="84" width="100" height="7" rx="2" fill="#785233" />
        <rect x="4" y="58" width="11" height="26" rx="1.5" fill="#4338CA" />
        <rect x="17" y="63" width="10" height="21" rx="1.5" fill="#0F766E" />
        <rect x="29" y="56" width="12" height="28" rx="1.5" fill="#B45309" />
        <rect x="43" y="66" width="10" height="18" rx="1.5" fill="#64748B" />
        {/* Small potted plant */}
        <rect x="66" y="70" width="18" height="14" rx="2" fill="#C2410C" />
        <path d="M75 70 C68 58 64 54 70 50 C74 56 75 62 75 70 Z" fill="#15803D" />
        <path d="M75 70 C82 58 88 56 83 50 C79 56 76 62 75 70 Z" fill="#16A34A" />
      </g>

      {/* Studio floor shadow trim */}
      <rect x="0" y="170" width="420" height="70" fill="#BFC9DC" className="dark:hidden" opacity="0.45" />
      <rect x="0" y="170" width="420" height="70" fill="#0B1120" className="hidden dark:block" opacity="0.6" />

      {/* Leather interviewer chair back */}
      <g transform="translate(210 116)">
        <rect x="-56" y="-56" width="112" height="114" rx="26" fill="#334155" stroke="#1E293B" strokeWidth="2.5" />
        <rect x="-46" y="-44" width="92" height="90" rx="20" fill="#475569" opacity="0.55" />
      </g>

      {/* Acoustic live sound waves */}
      <g
        fill="none"
        stroke="#4F46E5"
        strokeWidth="2.8"
        strokeLinecap="round"
        className={reducedMotion ? '' : 'gram-pulse'}
      >
        <path d="M276 88 a24 24 0 0 1 0 34" opacity="0.72" />
        <path d="M290 78 a38 38 0 0 1 0 54" opacity="0.38" />
        <path d="M144 88 a24 24 0 0 0 0 34" opacity="0.72" />
        <path d="M130 78 a38 38 0 0 0 0 54" opacity="0.38" />
      </g>

      {/* Owl interviewer (Hoot) */}
      <g className={reducedMotion ? '' : 'home-bob'} transform="translate(210 122)">
        {/* Torso & waistcoat */}
        <ellipse cx="0" cy="36" rx="44" ry="38" fill="#5B4636" stroke="#3E2F23" strokeWidth="2" />
        <path d="M-28 18 L0 38 L28 18 L34 62 H-34 Z" fill="#312E81" stroke="#1E1B4B" strokeWidth="1.8" />
        <path d="M-11 14 L0 36 L11 14 Z" fill="#F8FAFC" />
        <polygon points="-4,18 4,18 6,34 0,40 -6,34" fill="#D97706" />
        {/* Head */}
        <ellipse cx="0" cy="-16" rx="36" ry="32" fill="#6D533E" stroke="#3E2F23" strokeWidth="2" />
        {/* Ear tufts */}
        <path d="M-26 -38 L-34 -56 L-12 -43 Z" fill="#5B4636" stroke="#3E2F23" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M26 -38 L34 -56 L12 -43 Z" fill="#5B4636" stroke="#3E2F23" strokeWidth="1.8" strokeLinejoin="round" />
        {/* Facial discs */}
        <circle cx="-14" cy="-16" r="16" fill="#E8DCCB" />
        <circle cx="14" cy="-16" r="16" fill="#E8DCCB" />
        {/* Glasses & expressive eyes */}
        <circle cx="-14" cy="-16" r="12" fill="#FFFFFF" stroke="#D97706" strokeWidth="2.8" />
        <circle cx="14" cy="-16" r="12" fill="#FFFFFF" stroke="#D97706" strokeWidth="2.8" />
        <line x1="-2" y1="-16" x2="2" y2="-16" stroke="#D97706" strokeWidth="2.8" />
        <circle cx="-13" cy="-16" r="5" fill="#1E293B" />
        <circle cx="15" cy="-16" r="5" fill="#1E293B" />
        <circle cx="-11" cy="-18" r="1.8" fill="#FFFFFF" />
        <circle cx="17" cy="-18" r="1.8" fill="#FFFFFF" />
        {/* Beak */}
        <polygon points="-6,-6 6,-6 0,6" fill="#D97706" stroke="#92400E" strokeWidth="1.2" />
      </g>

      {/* Solid walnut desk front & top surface */}
      <rect x="0" y="176" width="420" height="14" fill="url(#spDeskTop)" />
      <rect x="0" y="190" width="420" height="50" fill="url(#spDesk)" />
      <rect x="0" y="190" width="420" height="50" fill="url(#spWoodGrain)" />
      <line x1="0" y1="176" x2="420" y2="176" stroke="#E7C6A2" strokeWidth="1.2" opacity="0.65" />

      {/* Grounded resting wing-hands on desk edge */}
      <g fill="#5B4636" stroke="#3E2F23" strokeWidth="1.6">
        <ellipse cx="186" cy="182" rx="18" ry="8" />
        <ellipse cx="234" cy="182" rx="18" ry="8" />
      </g>

      {/* Ceramic coffee mug & open notepad props */}
      <g transform="translate(88 156)">
        <ellipse cx="14" cy="24" rx="18" ry="4" fill="#3E2716" opacity="0.32" />
        <rect x="0" y="2" width="24" height="22" rx="4" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.8" />
        <path d="M24 8 h5 a5 5 0 0 1 0 10 h-5" fill="none" stroke="#94A3B8" strokeWidth="2.4" />
        <ellipse cx="12" cy="4" rx="10" ry="2.2" fill="#78350F" />
      </g>
      <g transform="translate(278 168)">
        <polygon points="0,12 14,0 78,0 68,12" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.4" />
        <line x1="16" y1="4" x2="62" y2="4" stroke="#6366F1" strokeWidth="1.5" opacity="0.6" />
        <line x1="12" y1="8" x2="54" y2="8" stroke="#94A3B8" strokeWidth="1.2" opacity="0.7" />
      </g>
    </svg>
  );
}

/**
 * 2. Cinema — Finished widescreen velvet theatre frame with curtain folds,
 *    marquee lights, glowing projection beam, and dictation subtitle bars.
 */
export function CinemaTileArt({ reducedMotion = false }: MotionProps) {
  return (
    <svg viewBox="0 0 360 240" preserveAspectRatio="xMidYMid slice" className="w-full h-full" aria-hidden="true">
      <defs>
        <linearGradient id="cnWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1A0F14" />
          <stop offset="100%" stopColor="#0E090C" />
        </linearGradient>
        <linearGradient id="cnCurtain" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#7F1D1D" />
          <stop offset="45%" stopColor="#B91C1C" />
          <stop offset="75%" stopColor="#7F1D1D" />
          <stop offset="100%" stopColor="#450A0A" />
        </linearGradient>
        <linearGradient id="cnScreen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="55%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </linearGradient>
        <radialGradient id="cnGlow" cx="50%" cy="46%" r="52%">
          <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="360" height="240" fill="url(#cnWall)" />

      {/* Top brass marquee strip */}
      <rect x="0" y="0" width="360" height="26" fill="#2A1215" />
      <line x1="0" y1="26" x2="360" y2="26" stroke="#B45309" strokeWidth="2" />
      {[32, 76, 120, 164, 208, 252, 296, 340].map((cx, i) => (
        <circle
          key={cx}
          cx={cx}
          cy="13"
          r="4.2"
          fill="#FDE68A"
          className={reducedMotion ? '' : i % 2 === 0 ? 'daynight-star' : 'daynight-star-delay'}
        />
      ))}

      {/* Framed projection screen */}
      <g transform="translate(52 44)">
        <rect width="256" height="142" rx="8" fill="url(#cnScreen)" stroke="#D97706" strokeWidth="2.5" />
        <rect width="256" height="142" rx="8" fill="url(#cnGlow)" />
        {/* Cinematic silhouette scene inside screen */}
        <path d="M0 108 Q64 88 128 102 T256 92 V142 H0 Z" fill="#0B1120" opacity="0.72" />
        <circle cx="196" cy="48" r="18" fill="#FEF3C7" opacity="0.2" />
        <circle cx="196" cy="48" r="10" fill="#FDE68A" opacity="0.72" />
        {/* Crisp centered play control */}
        <circle cx="128" cy="64" r="22" fill="#0F172A" opacity="0.72" stroke="#FBBF24" strokeWidth="2" />
        <polygon points="122,53 122,75 140,64" fill="#FDE68A" />
        {/* Subtitle dictation bars inside screen */}
        <g transform="translate(36 108)">
          <rect x="0" y="0" width="54" height="8" rx="4" fill="#34D399" />
          <rect x="62" y="0" width="44" height="8" rx="4" fill="#FBBF24" />
          <rect x="114" y="0" width="70" height="8" rx="4" fill="#475569" />
          <rect x="28" y="14" width="128" height="6" rx="3" fill="#334155" />
        </g>
      </g>

      {/* Velvet side curtains */}
      <path d="M0 26 H64 C56 92 48 156 62 240 H0 Z" fill="url(#cnCurtain)" />
      <path d="M296 26 H360 V240 H298 C312 156 304 92 296 26 Z" fill="url(#cnCurtain)" />
      {/* Gold tie-back sheen */}
      <line x1="20" y1="26" x2="18" y2="240" stroke="#EF4444" strokeWidth="1.2" opacity="0.28" />
      <line x1="340" y1="26" x2="342" y2="240" stroke="#EF4444" strokeWidth="1.2" opacity="0.28" />

      {/* Cinema seat silhouettes along bottom */}
      <g fill="#261016">
        <path d="M40 240 v-22 a14 14 0 0 1 28 0 v22 z" />
        <path d="M84 240 v-24 a14 14 0 0 1 28 0 v24 z" />
        <path d="M128 240 v-26 a14 14 0 0 1 28 0 v26 z" />
        <path d="M172 240 v-26 a14 14 0 0 1 28 0 v26 z" />
        <path d="M216 240 v-24 a14 14 0 0 1 28 0 v24 z" />
        <path d="M260 240 v-22 a14 14 0 0 1 28 0 v22 z" />
        <path d="M304 240 v-20 a14 14 0 0 1 28 0 v20 z" />
      </g>
    </svg>
  );
}

/**
 * 3. Learn — Finished open editorial notebook on soft linen with grammar arcs,
 *    highlighted sentence line, bookmark ribbon, and brass pen.
 */
export function LearnTileArt({ reducedMotion = false }: MotionProps) {
  return (
    <svg viewBox="0 0 280 180" preserveAspectRatio="xMidYMid slice" className="w-full h-full" aria-hidden="true">
      <defs>
        <linearGradient id="lnDesk" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EBF2F7" />
          <stop offset="100%" stopColor="#DCE7F1" />
        </linearGradient>
        <linearGradient id="lnDeskDark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#162235" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
      </defs>
      <rect width="280" height="180" fill="url(#lnDesk)" className="dark:hidden" />
      <rect width="280" height="180" fill="url(#lnDeskDark)" className="hidden dark:block" />

      {/* Ground shadow under open notebook */}
      <rect x="34" y="34" width="212" height="122" rx="10" fill="#0F172A" opacity="0.14" />

      {/* Book cover edge */}
      <rect x="30" y="26" width="220" height="126" rx="8" fill="#1E3A8A" />
      {/* Left cream page */}
      <path d="M36 32 H140 V146 H36 Z" fill="#FDFCF8" stroke="#E2E8F0" strokeWidth="1" />
      {/* Right cream page */}
      <path d="M140 32 H244 V146 H140 Z" fill="#F8F6F0" stroke="#E2E8F0" strokeWidth="1" />
      {/* Spine fold shadow */}
      <line x1="140" y1="32" x2="140" y2="146" stroke="#CBD5E1" strokeWidth="2.5" />

      {/* Left page ruled lines & grammar arc */}
      <g>
        <rect x="50" y="48" width="44" height="6" rx="3" fill="#0284C7" opacity="0.85" />
        <line x1="50" y1="68" x2="124" y2="68" stroke="#CBD5E1" strokeWidth="2" />
        <line x1="50" y1="84" x2="116" y2="84" stroke="#CBD5E1" strokeWidth="2" />
        {/* Highlighted phrase */}
        <rect x="48" y="96" width="76" height="11" rx="3" fill="#BAE6FD" />
        <line x1="50" y1="101.5" x2="120" y2="101.5" stroke="#0369A1" strokeWidth="2" />
        <path
          d="M54 96 Q84 82 114 96"
          fill="none"
          stroke="#4F46E5"
          strokeWidth="1.8"
          className={reducedMotion ? '' : 'gram-pulse'}
        />
        <line x1="50" y1="124" x2="102" y2="124" stroke="#CBD5E1" strokeWidth="2" />
      </g>

      {/* Right page diagram & checklist */}
      <g>
        <rect x="156" y="48" width="54" height="6" rx="3" fill="#334155" opacity="0.8" />
        <circle cx="162" cy="70" r="4.5" fill="#10B981" />
        <line x1="173" y1="70" x2="228" y2="70" stroke="#94A3B8" strokeWidth="2.2" />
        <circle cx="162" cy="88" r="4.5" fill="#10B981" />
        <line x1="173" y1="88" x2="220" y2="88" stroke="#94A3B8" strokeWidth="2.2" />
        <circle cx="162" cy="106" r="4.5" fill="#F59E0B" />
        <line x1="173" y1="106" x2="214" y2="106" stroke="#94A3B8" strokeWidth="2.2" />
        <rect x="156" y="122" width="72" height="14" rx="4" fill="#E0F2FE" />
        <line x1="164" y1="129" x2="216" y2="129" stroke="#0284C7" strokeWidth="1.8" />
      </g>

      {/* Bookmark ribbon */}
      <path d="M196 26 h12 v36 l-6-6 -6 6 z" fill="#DC2626" />

      {/* Minimal angled brass pen */}
      <g transform="translate(230 42) rotate(18)">
        <rect x="0" y="0" width="9" height="92" rx="4.5" fill="#1E293B" />
        <rect x="0" y="64" width="9" height="10" fill="#D97706" />
        <polygon points="0,92 9,92 4.5,104" fill="#FDE68A" />
      </g>
    </svg>
  );
}

/**
 * 4. Practice — Finished minimal laurel & brass trophy preview on quiet sage canvas.
 */
export function PracticeTileArt({ reducedMotion = false }: MotionProps) {
  return (
    <svg viewBox="0 0 280 180" preserveAspectRatio="xMidYMid slice" className="w-full h-full" aria-hidden="true">
      <defs>
        <linearGradient id="prBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ECF5EF" />
          <stop offset="100%" stopColor="#D6EADF" />
        </linearGradient>
        <linearGradient id="prBgDark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#122620" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient id="prGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <rect width="280" height="180" fill="url(#prBg)" className="dark:hidden" />
      <rect width="280" height="180" fill="url(#prBgDark)" className="hidden dark:block" />

      {/* Subtle architectural concentric target rings */}
      <circle cx="140" cy="88" r="64" fill="none" stroke="#059669" strokeWidth="1" opacity="0.22" />
      <circle cx="140" cy="88" r="48" fill="none" stroke="#059669" strokeWidth="1" opacity="0.3" />

      {/* Left & right laurel sprigs */}
      <g fill="#059669" opacity="0.72">
        <ellipse cx="90" cy="108" rx="9" ry="4" transform="rotate(-35 90 108)" />
        <ellipse cx="82" cy="92" rx="9" ry="4" transform="rotate(-55 82 92)" />
        <ellipse cx="86" cy="74" rx="9" ry="4" transform="rotate(-70 86 74)" />
        <ellipse cx="190" cy="108" rx="9" ry="4" transform="rotate(35 190 108)" />
        <ellipse cx="198" cy="92" rx="9" ry="4" transform="rotate(55 198 92)" />
        <ellipse cx="194" cy="74" rx="9" ry="4" transform="rotate(70 194 74)" />
      </g>

      {/* Pedestal base shadow */}
      <ellipse cx="140" cy="146" rx="44" ry="7" fill="#0F172A" opacity="0.16" />

      {/* Trophy */}
      <g className={reducedMotion ? '' : 'home-bob'} transform="translate(140 84)">
        <path d="M-28-24 h-11 c0 18 8 28 16 28" fill="none" stroke="#B45309" strokeWidth="5" strokeLinecap="round" />
        <path d="M28-24 h11 c0 18 -8 28 -16 28" fill="none" stroke="#B45309" strokeWidth="5" strokeLinecap="round" />
        <path d="M-30-32 h60 v24 c0 18 -13 30 -30 30 s-30-12 -30-30 z" fill="url(#prGold)" stroke="#92400E" strokeWidth="2" />
        {/* Engraved vertical highlight */}
        <path d="M-16-24 h8 v16 c0 10 3 16 6 20" fill="none" stroke="#FFFFFF" strokeWidth="3" opacity="0.38" strokeLinecap="round" />
        <rect x="-7" y="22" width="14" height="18" fill="#B45309" />
        <rect x="-26" y="40" width="52" height="12" rx="3" fill="#78350F" />
        <rect x="-20" y="44" width="40" height="4" rx="1.5" fill="#FDE68A" opacity="0.85" />
        {/* Center star */}
        <path d="M0-18 l3.5 7 7.6 1.1 -5.5 5.3 1.3 7.6 L0-0.6 -6.9 3 -5.6-4.6 -11.1-9.9 -3.5-11 z" fill="#FFFBEB" />
      </g>
    </svg>
  );
}

/**
 * 5. Progress — Finished rising trend chart studio preview with grid axes,
 *    graduated bars, smooth amber trend line, and milestone dots.
 */
export function ProgressTileArt({ reducedMotion = false }: MotionProps) {
  return (
    <svg viewBox="0 0 280 180" preserveAspectRatio="xMidYMid slice" className="w-full h-full" aria-hidden="true">
      <defs>
        <linearGradient id="pgBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F2F1FB" />
          <stop offset="100%" stopColor="#E4E1F7" />
        </linearGradient>
        <linearGradient id="pgBgDark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1D1A35" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient id="pgArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <rect width="280" height="180" fill="url(#pgBg)" className="dark:hidden" />
      <rect width="280" height="180" fill="url(#pgBgDark)" className="hidden dark:block" />

      {/* Chart grid lines */}
      <g stroke="#64748B" strokeWidth="1" opacity="0.2">
        <line x1="36" y1="42" x2="244" y2="42" />
        <line x1="36" y1="74" x2="244" y2="74" />
        <line x1="36" y1="106" x2="244" y2="106" />
        <line x1="36" y1="138" x2="244" y2="138" />
      </g>

      {/* Graduated bars */}
      <rect x="48" y="112" width="24" height="26" rx="4" fill="#A5B4FC" />
      <rect x="88" y="96" width="24" height="42" rx="4" fill="#818CF8" />
      <rect x="128" y="78" width="24" height="60" rx="4" fill="#6366F1" />
      <rect x="168" y="60" width="24" height="78" rx="4" fill="#4F46E5" />
      <rect x="208" y="42" width="24" height="96" rx="4" fill="#3730A3" />

      {/* Soft area & trend curve */}
      <path d="M60 100 L100 84 L140 68 L180 48 L220 30 V138 H60 Z" fill="url(#pgArea)" />
      <path d="M60 100 L100 84 L140 68 L180 48 L220 30" fill="none" stroke="#F59E0B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />

      {/* Milestone points */}
      <g className={reducedMotion ? '' : 'gram-pulse'}>
        <circle cx="60" cy="100" r="4" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="2.2" />
        <circle cx="100" cy="84" r="4" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="2.2" />
        <circle cx="140" cy="68" r="4" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="2.2" />
        <circle cx="180" cy="48" r="4" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="2.2" />
        <circle cx="220" cy="30" r="5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2" />
      </g>

      {/* Baseline ticks */}
      <line x1="36" y1="138" x2="244" y2="138" stroke="#64748B" strokeWidth="1.5" opacity="0.45" />
    </svg>
  );
}

/** Mini picture icons for Today's Plan steps */
export function MissionWordIcon() {
  return (
    <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
      <rect x="4" y="6" width="32" height="28" rx="8" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.8" />
      <circle cx="20" cy="18" r="5.5" fill="#F59E0B" />
      <rect x="10" y="27" width="20" height="3" rx="1.5" fill="#B45309" />
    </svg>
  );
}

export function MissionPracticeIcon() {
  return (
    <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
      <rect x="4" y="6" width="32" height="28" rx="8" fill="#DCFCE7" stroke="#059669" strokeWidth="1.8" />
      <path d="M20 11l3 6 6.5.9-4.7 4.5 1.1 6.5-5.9-3.1-5.9 3.1 1.1-6.5-4.7-4.5 6.5-.9z" fill="#059669" />
    </svg>
  );
}

export function MissionSpeakIcon() {
  return (
    <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
      <rect x="4" y="6" width="32" height="28" rx="8" fill="#E0E7FF" stroke="#4F46E5" strokeWidth="1.8" />
      <rect x="16" y="11" width="8" height="12" rx="4" fill="#4F46E5" />
      <path d="M12 20a8 8 0 0 0 16 0M20 28v3" fill="none" stroke="#4F46E5" strokeWidth="2.2" strokeLinecap="round" />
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
        fill={active ? '#EA580C' : '#94A3B8'}
        stroke={active ? '#9A3412' : '#64748B'}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M28 24c4 6 8 9 8 15a8 8 0 1 1-16 0c0-6 4-10 8-15z"
        fill={active ? '#FDE047' : '#CBD5E1'}
      />
    </svg>
  );
}
