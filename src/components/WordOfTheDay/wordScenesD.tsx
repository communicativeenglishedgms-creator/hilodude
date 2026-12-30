import type { ReactNode } from 'react';

/**
 * Chunk D (16 scenes): Everyday Moments & Life Skills
 * Original flat-shaded SVG illustrations for HILO DUDE Word of the Day.
 */
export const WORD_SCENES_D: Record<string, () => ReactNode> = {
  punctual: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Crisp round clock right at 9:00 */}
      <circle cx="120" cy="90" r="62" fill="#FFFFFF" stroke="#2563EB" strokeWidth="8" />
      <circle cx="120" cy="90" r="50" fill="#EFF6FF" />
      <g stroke="#1E3A8A" strokeWidth="4" strokeLinecap="round">
        <line x1="120" y1="48" x2="120" y2="56" />
        <line x1="120" y1="124" x2="120" y2="132" />
        <line x1="78" y1="90" x2="86" y2="90" />
        <line x1="154" y1="90" x2="162" y2="90" />
      </g>
      {/* Hands crisp at 9:00 */}
      <line x1="120" y1="90" x2="120" y2="58" stroke="#1E293B" strokeWidth="6" strokeLinecap="round" />
      <line x1="120" y1="90" x2="92" y2="90" stroke="#2563EB" strokeWidth="6" strokeLinecap="round" />
      <circle cx="120" cy="90" r="6" fill="#2563EB" />
      {/* Green checkmark badge */}
      <circle cx="170" cy="44" r="18" fill="#10B981" stroke="#FFFFFF" strokeWidth="4" />
      <path d="M161 44l6 6 12-12" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),

  patient: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Calm sprouting seed growing slowly */}
      <ellipse cx="120" cy="148" rx="84" ry="14" fill="#86EFAC" opacity="0.65" />
      {/* Cute wooden hourglass showing calm waiting */}
      <g transform="translate(68 92)">
        <rect x="-24" y="-44" width="48" height="10" rx="4" fill="#78350F" />
        <rect x="-24" y="34" width="48" height="10" rx="4" fill="#78350F" />
        <path d="M-18-34h36l-18 34-18-34z" fill="#FEF3C7" stroke="#D97706" strokeWidth="3" />
        <path d="M-18 34h36L0 0l-18 34z" fill="#FDE68A" stroke="#D97706" strokeWidth="3" />
        <polygon points="-12,32 12,32 0,14" fill="#F59E0B" />
      </g>
      {/* Person smiling peacefully while watering plant */}
      <g transform="translate(164 114)">
        <path d="M-16 32l4-26h24l4 26z" fill="#D97706" />
        <path d="M0 6V-26" stroke="#16A34A" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="-14" cy="-22" rx="14" ry="8" fill="#22C55E" transform="rotate(-30 -14 -22)" />
        <ellipse cx="14" cy="-26" rx="14" ry="8" fill="#16A34A" transform="rotate(28 14 -26)" />
        <circle cx="0" cy="-42" r="10" fill="#F472B6" />
        <circle cx="0" cy="-42" r="4" fill="#FEF08A" />
      </g>
    </svg>
  ),

  polite: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Greeting with hands gently pressed together in warm respect */}
      <circle cx="120" cy="88" r="68" fill="#FBCFE8" opacity="0.55" />
      <path d="M72 172c2-38 20-56 48-56s46 18 48 56z" fill="#DB2777" />
      {/* Head gently smiling */}
      <circle cx="120" cy="76" r="32" fill="#F4C095" />
      <path d="M88 68c2-24 62-24 64 0-12-12-52-12-64 0z" fill="#292524" />
      <path d="M102 72q6 5 12 0" fill="none" stroke="#1C1917" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M126 72q6 5 12 0" fill="none" stroke="#1C1917" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M107 88q13 10 26 0" fill="none" stroke="#9D174D" strokeWidth="3.5" strokeLinecap="round" />
      {/* Pressed respectful palms */}
      <path d="M110 138c0-18 6-26 10-26s10 8 10 26z" fill="#F4C095" stroke="#D97706" strokeWidth="2" />
      <line x1="120" y1="112" x2="120" y2="140" stroke="#D97706" strokeWidth="2" />
      {/* Small speech bubble with "Please" / "Thanks" heart */}
      <rect x="158" y="34" width="54" height="28" rx="12" fill="#FFFFFF" stroke="#EC4899" strokeWidth="3" />
      <path d="M185 45c0-5 7-5 7 0 0 5-7 9-7 9s-7-4-7-9c0-5 7-5 7 0z" fill="#EC4899" />
    </svg>
  ),

  honest: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Golden truth halo */}
      <circle cx="120" cy="86" r="64" fill="#FEF08A" opacity="0.5" />
      {/* Hand returning a found leather wallet */}
      <g transform="translate(88 92)">
        <rect x="-32" y="-22" width="76" height="52" rx="10" fill="#92400E" stroke="#451A03" strokeWidth="4" />
        <rect x="14" y="-6" width="34" height="20" rx="5" fill="#B45309" stroke="#451A03" strokeWidth="3" />
        <circle cx="26" cy="4" r="4" fill="#FACC15" />
        {/* Little banknote peeking */}
        <rect x="-18" y="-34" width="44" height="16" rx="2" fill="#22C55E" />
      </g>
      {/* Shining star / check badge */}
      <circle cx="168" cy="64" r="24" fill="#10B981" stroke="#FFFFFF" strokeWidth="4" />
      <path d="M156 64l8 8 16-16" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M52 46l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#F59E0B" />
    </svg>
  ),

  stubborn: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Cute stubborn goat planting all 4 hooves firmly */}
      <rect x="0" y="142" width="240" height="38" fill="#FED7AA" opacity="0.65" />
      {/* Pulling rope on left */}
      <line x1="16" y1="108" x2="94" y2="108" stroke="#92400E" strokeWidth="5" />
      {/* Goat body firmly angled back */}
      <g transform="translate(140 108)">
        <rect x="-36" y="6" width="12" height="34" rx="4" fill="#475569" transform="rotate(14 -36 6)" />
        <rect x="20" y="6" width="12" height="34" rx="4" fill="#475569" transform="rotate(14 20 6)" />
        <ellipse cx="0" cy="-2" rx="44" ry="26" fill="#FFFFFF" stroke="#475569" strokeWidth="4" />
        {/* Head stubbornly turned away */}
        <circle cx="-38" cy="-24" r="20" fill="#FFFFFF" stroke="#475569" strokeWidth="4" />
        <path d="M-44-42c-6-16 8-22 14-8" fill="none" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
        <path d="M-30-42c-4-16 12-20 16-6" fill="none" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
        <path d="M-48-28l12 4" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="-44" cy="-20" r="3" fill="#1E293B" />
      </g>
      <text x="38" y="64" fill="#C2410C" fontSize="18" fontWeight="900">NO!</text>
    </svg>
  ),

  creative: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Artist palette & brush bursting with glowing lightbulb idea */}
      <g transform="translate(116 106)">
        <ellipse cx="0" cy="12" rx="68" ry="42" fill="#FEF3C7" stroke="#D97706" strokeWidth="4" />
        <circle cx="-32" cy="8" r="10" fill="#EF4444" />
        <circle cx="-12" cy="-12" r="10" fill="#3B82F6" />
        <circle cx="18" cy="-10" r="10" fill="#10B981" />
        <circle cx="38" cy="10" r="10" fill="#A855F7" />
        <circle cx="14" cy="28" r="9" fill="#FFFFFF" stroke="#D97706" strokeWidth="3" />
      </g>
      {/* Glowing rainbow lightbulb */}
      <g transform="translate(120 48)">
        <circle cx="0" cy="0" r="24" fill="#FDE047" />
        <path d="M-8 18h16l-3 14h-10z" fill="#64748B" />
        <g stroke="#F59E0B" strokeWidth="4" strokeLinecap="round">
          <line x1="0" y1="-34" x2="0" y2="-44" />
          <line x1="-28" y1="-22" x2="-36" y2="-28" />
          <line x1="28" y1="-22" x2="36" y2="-28" />
        </g>
      </g>
    </svg>
  ),

  helpful: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Helping hand lifting a friend up / carrying heavy bag together */}
      <circle cx="120" cy="86" r="68" fill="#BBF7D0" opacity="0.55" />
      {/* Big smiling helper holding bag with friend */}
      <g transform="translate(66 98)">
        <path d="M-26 70c2-32 12-44 26-44s24 12 26 44z" fill="#16A34A" />
        <circle cx="0" cy="-12" r="24" fill="#E8B48A" />
        <path d="M-24-18c2-18 46-18 48 0-10-8-38-8-48 0z" fill="#292524" />
        <circle cx="-6" cy="-12" r="3" fill="#1C1917" />
        <circle cx="8" cy="-12" r="3" fill="#1C1917" />
        <path d="M-7 0q7 6 14 0" fill="none" stroke="#14532D" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g transform="translate(174 98)">
        <path d="M-26 70c2-32 12-44 26-44s24 12 26 44z" fill="#0D9488" />
        <circle cx="0" cy="-12" r="24" fill="#F5C396" />
        <path d="M-24-18c2-18 46-18 48 0-10-8-38-8-48 0z" fill="#3F2718" />
        <circle cx="-7" cy="-12" r="3" fill="#1C1917" />
        <circle cx="7" cy="-12" r="3" fill="#1C1917" />
        <path d="M-7 0q7 6 14 0" fill="none" stroke="#115E59" strokeWidth="3" strokeLinecap="round" />
      </g>
      {/* Heavy grocery bag carried together */}
      <path d="M98 106c0-18 44-18 44 0" fill="none" stroke="#78350F" strokeWidth="6" />
      <rect x="92" y="106" width="56" height="52" rx="8" fill="#D97706" />
      <circle cx="110" cy="100" r="10" fill="#22C55E" />
      <circle cx="130" cy="100" r="9" fill="#EF4444" />
    </svg>
  ),

  messy: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Chaotic scattered papers, crooked books, socks, tipped cup */}
      <rect x="26" y="114" width="188" height="16" rx="5" fill="#991B1B" />
      <rect x="42" y="74" width="44" height="50" rx="3" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2.5" transform="rotate(-22 42 74)" />
      <rect x="144" y="64" width="46" height="52" rx="3" fill="#FEF9C3" stroke="#CA8A04" strokeWidth="2.5" transform="rotate(28 144 64)" />
      <rect x="86" y="92" width="54" height="18" rx="3" fill="#3B82F6" transform="rotate(-12 86 92)" />
      <rect x="92" y="72" width="48" height="16" rx="3" fill="#10B981" transform="rotate(18 92 72)" />
      {/* Flying crumpled paper balls */}
      <circle cx="54" cy="48" r="11" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
      <circle cx="188" cy="42" r="10" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
      <rect x="34" y="142" width="38" height="14" rx="7" fill="#EC4899" transform="rotate(12 34 142)" />
      <rect x="164" y="138" width="42" height="14" rx="6" fill="#F97316" transform="rotate(-14 164 138)" />
    </svg>
  ),

  ancient: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Classic ancient stepped stone temple / ruins */}
      <rect x="28" y="142" width="184" height="18" rx="3" fill="#B45309" />
      <rect x="44" y="128" width="152" height="14" rx="2" fill="#D97706" />
      {/* Weathered pillars */}
      <rect x="54" y="72" width="20" height="56" fill="#FDE68A" stroke="#B45309" strokeWidth="3" />
      <rect x="94" y="72" width="20" height="56" fill="#FDE68A" stroke="#B45309" strokeWidth="3" />
      <rect x="134" y="72" width="20" height="56" fill="#FDE68A" stroke="#B45309" strokeWidth="3" />
      <rect x="168" y="88" width="20" height="40" fill="#FDE68A" stroke="#B45309" strokeWidth="3" />
      {/* Triangular roof pediment */}
      <polygon points="36,72 120,26 204,72" fill="#F59E0B" stroke="#B45309" strokeWidth="4" strokeLinejoin="round" />
      {/* Creeping green ivy vine */}
      <path d="M56 76c14 12 8 28 20 40" fill="none" stroke="#16A34A" strokeWidth="5" strokeLinecap="round" />
    </svg>
  ),

  sudden: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Dark storm cloud with bright sudden lightning bolt & rain */}
      <g transform="translate(120 48)">
        <path d="M-56 16a20 20 0 0 1 8-38 26 26 0 0 1 48-8 22 22 0 0 1 38 14 18 18 0 0 1-8 32z" fill="#334155" />
      </g>
      {/* Sudden giant lightning bolt */}
      <polygon points="128,60 96,112 122,112 106,164 156,96 126,96" fill="#FACC15" stroke="#CA8A04" strokeWidth="3" strokeLinejoin="round" />
      {/* Sudden rain drops */}
      <g stroke="#0284C7" strokeWidth="4" strokeLinecap="round">
        <line x1="68" y1="84" x2="60" y2="106" />
        <line x1="56" y1="120" x2="48" y2="142" />
        <line x1="176" y1="84" x2="168" y2="106" />
        <line x1="186" y1="122" x2="178" y2="144" />
      </g>
    </svg>
  ),

  breeze: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Gentle cool swirling wind ribbons + flying kite & leaves */}
      <g fill="none" stroke="#0891B2" strokeWidth="5" strokeLinecap="round">
        <path d="M22 68h98c16 0 16-22 2-22" />
        <path d="M12 102h124c14 0 14 20 0 20" />
        <path d="M36 132h72" opacity="0.7" />
      </g>
      {/* Colorful soaring kite */}
      <g transform="translate(178 62) rotate(22)">
        <polygon points="0,-28 24,0 0,28 -24,0" fill="#EC4899" stroke="#FFFFFF" strokeWidth="3" />
        <polygon points="0,-28 24,0 0,0" fill="#FACC15" />
        <path d="M0 28q-12 22 6 36t-4 28" fill="none" stroke="#0E7490" strokeWidth="3" strokeLinecap="round" />
      </g>
      {/* Drifting leaves */}
      <ellipse cx="78" cy="48" rx="9" ry="5" fill="#22C55E" transform="rotate(-18 78 48)" />
      <ellipse cx="144" cy="144" rx="10" ry="5" fill="#10B981" transform="rotate(14 144 144)" />
    </svg>
  ),

  journey: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Winding scenic road leading toward sunrise hills */}
      <circle cx="176" cy="48" r="24" fill="#FDE047" />
      <path d="M0 116q60-36 124-4t116-14v82H0z" fill="#84CC16" />
      <path d="M0 138q80-22 140 0t100-10v52H0z" fill="#4D7C0F" opacity="0.35" />
      {/* Cute curving road */}
      <path d="M88 180c24-34 62-42 64-72-20 18-74 28-112 72z" fill="#475569" />
      {/* Location pins at start and finish */}
      <circle cx="152" cy="86" r="10" fill="#EF4444" stroke="#FFFFFF" strokeWidth="3" />
      {/* Suitcase in foreground */}
      <rect x="44" y="102" width="46" height="36" rx="8" fill="#D97706" stroke="#78350F" strokeWidth="3" />
      <path d="M58 102v-8h18v8" fill="none" stroke="#78350F" strokeWidth="4" />
    </svg>
  ),

  mistake: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Notebook page with crossed-out error and gentle pink eraser fixing it */}
      <rect x="52" y="28" width="136" height="128" rx="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="4" />
      <line x1="74" y1="64" x2="162" y2="64" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" />
      <line x1="74" y1="92" x2="146" y2="92" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" />
      {/* Red X over wrong line */}
      <path d="M96 76l28 28M124 76l-28 28" stroke="#EF4444" strokeWidth="7" strokeLinecap="round" />
      {/* Big helpful eraser */}
      <g transform="translate(154 118) rotate(-28)">
        <rect x="-26" y="-14" width="52" height="28" rx="6" fill="#F472B6" stroke="#BE185D" strokeWidth="3" />
        <rect x="6" y="-14" width="20" height="28" rx="4" fill="#38BDF8" stroke="#0369A1" strokeWidth="3" />
      </g>
    </svg>
  ),

  solution: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Two puzzle pieces snapping together seamlessly */}
      <circle cx="120" cy="90" r="68" fill="#A7F3D0" opacity="0.55" />
      <g transform="translate(120 94)">
        {/* Left piece */}
        <path d="M-64-32h56v18a12 12 0 1 1 0 28v18h-56z" fill="#10B981" stroke="#047857" strokeWidth="4" strokeLinejoin="round" />
        {/* Right piece */}
        <path d="M-8-32h56v64h-56v-18a12 12 0 1 0 0-28z" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="4" strokeLinejoin="round" />
      </g>
      {/* Bright glowing aha bulb */}
      <path d="M120 20l5 12 12 5-12 5-5 12-5-12-12-5 12-5z" fill="#FACC15" />
    </svg>
  ),

  teamwork: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Four different-colored hands joining into a unity circle */}
      <circle cx="120" cy="90" r="70" fill="#C7D2FE" opacity="0.5" />
      <g transform="translate(120 90)">
        <rect x="-16" y="-76" width="32" height="58" rx="14" fill="#3B82F6" />
        <rect x="-16" y="18" width="32" height="58" rx="14" fill="#10B981" />
        <rect x="-76" y="-16" width="58" height="32" rx="14" fill="#F59E0B" />
        <rect x="18" y="-16" width="58" height="32" rx="14" fill="#EC4899" />
        {/* Joined palms overlapping in center */}
        <circle cx="0" cy="0" r="24" fill="#FFFFFF" stroke="#4F46E5" strokeWidth="4" />
        <path d="M0-11l3.5 7 7.5 1-5.5 5 1.5 7.5L0 6l-7 3.5 1.5-7.5-5.5-5 7.5-1z" fill="#FACC15" />
      </g>
    </svg>
  ),

  habit: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Daily streak calendar with every single day checked */}
      <rect x="48" y="34" width="144" height="122" rx="16" fill="#FFFFFF" stroke="#D97706" strokeWidth="5" />
      <rect x="48" y="34" width="144" height="32" rx="14" fill="#F59E0B" />
      <rect x="78" y="22" width="10" height="22" rx="5" fill="#78350F" />
      <rect x="152" y="22" width="10" height="22" rx="5" fill="#78350F" />
      {/* 2 rows x 4 days all ticked green */}
      {[0, 1].map((row) =>
        [0, 1, 2, 3].map((col) => (
          <g key={`${row}-${col}`} transform={`translate(${76 + col * 29} ${88 + row * 34})`}>
            <rect x="-10" y="-10" width="20" height="20" rx="5" fill="#DCFCE7" stroke="#22C55E" strokeWidth="2.5" />
            <path d="M-5 0l3.5 3.5 6.5-7" fill="none" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ))
      )}
    </svg>
  ),
};
