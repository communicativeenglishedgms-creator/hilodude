import type { ReactNode } from 'react';

/**
 * Chunk A (16 scenes): Feelings & Reactions
 * Original flat-shaded SVG illustrations for HILO DUDE Word of the Day.
 */
export const WORD_SCENES_A: Record<string, () => ReactNode> = {
  hilarious: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      <circle cx="120" cy="96" r="76" fill="#FDE68A" opacity="0.55" />
      {/* Burst rays */}
      <g stroke="#F59E0B" strokeWidth="4" strokeLinecap="round">
        <path d="M28 42l12 8" /><path d="M212 42l-12 8" />
        <path d="M120 14v12" /><path d="M40 94l-12 0" /><path d="M200 94l12 0" />
      </g>
      {/* Left laughing friend */}
      <g transform="translate(76 92) rotate(-8)">
        <path d="M-36 74c2-32 14-44 36-44s34 12 36 44z" fill="#3B82F6" />
        <circle cx="0" cy="-14" r="30" fill="#F8C89E" />
        <path d="M-30-18c2-24 58-24 60 0-12-10-48-10-60 0z" fill="#292524" />
        {/* Happy squeezed eyes */}
        <path d="M-17-16c4-7 10-7 13 0" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M4-16c4-7 10-7 13 0" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
        {/* Laughing tears */}
        <path d="M-23-10c-5 5-4 11 0 11s5-6 0-11z" fill="#38BDF8" />
        <path d="M23-10c5 5 4 11 0 11s-5-6 0-11z" fill="#38BDF8" />
        {/* Big open laugh mouth */}
        <path d="M-16-2h32c0 16-8 23-16 23S-16 14-16-2z" fill="#991B1B" />
        <path d="M-14 0h28v6h-28z" fill="#FFFFFF" />
        <ellipse cx="0" cy="14" rx="8" ry="5" fill="#FB7185" />
        {/* Rosy cheeks */}
        <circle cx="-18" cy="2" r="5" fill="#FB7185" opacity="0.45" />
        <circle cx="18" cy="2" r="5" fill="#FB7185" opacity="0.45" />
      </g>
      {/* Right laughing friend */}
      <g transform="translate(164 96) rotate(9)">
        <path d="M-36 74c2-32 14-44 36-44s34 12 36 44z" fill="#EC4899" />
        <circle cx="0" cy="-14" r="30" fill="#E0A370" />
        <path d="M-30-16c-2-28 62-28 60 0-8-14-52-14-60 0z" fill="#1C1917" />
        <circle cx="-26" cy="-30" r="10" fill="#1C1917" />
        <circle cx="26" cy="-30" r="10" fill="#1C1917" />
        <path d="M-17-15c4-7 10-7 13 0" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M4-15c4-7 10-7 13 0" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M22-8c5 5 4 11 0 11s-5-6 0-11z" fill="#38BDF8" />
        <path d="M-15-1h30c0 15-7 22-15 22S-15 14-15-1z" fill="#991B1B" />
        <path d="M-13 1h26v5h-26z" fill="#FFFFFF" />
        <ellipse cx="0" cy="14" rx="7" ry="4.5" fill="#FB7185" />
        <circle cx="-18" cy="3" r="5" fill="#FB7185" opacity="0.45" />
        <circle cx="18" cy="3" r="5" fill="#FB7185" opacity="0.45" />
      </g>
      {/* Floating laugh text */}
      <text x="48" y="34" fill="#D97706" fontSize="16" fontWeight="900" transform="rotate(-14 48 34)">HA!</text>
      <text x="164" y="32" fill="#DB2777" fontSize="18" fontWeight="900" transform="rotate(12 164 32)">HA!</text>
      <text x="108" y="42" fill="#2563EB" fontSize="14" fontWeight="900">HA</text>
    </svg>
  ),

  exhausted: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Ground & floor shadow */}
      <rect x="0" y="138" width="240" height="42" fill="#CBD5E1" opacity="0.55" />
      <ellipse cx="116" cy="144" rx="68" ry="12" fill="#64748B" opacity="0.25" />
      {/* Low battery icon */}
      <g transform="translate(166 26)">
        <rect x="0" y="0" width="46" height="24" rx="5" fill="#FFFFFF" stroke="#475569" strokeWidth="3" />
        <rect x="46" y="7" width="5" height="10" rx="2" fill="#475569" />
        <rect x="4" y="4" width="9" height="16" rx="2" fill="#EF4444" />
      </g>
      {/* Slumped tired character on chair */}
      <rect x="52" y="102" width="128" height="14" rx="6" fill="#78350F" />
      <rect x="64" y="114" width="10" height="34" fill="#451A03" />
      <rect x="158" y="114" width="10" height="34" fill="#451A03" />
      {/* Arms & slumped torso */}
      <path d="M74 104c0-26 22-40 44-40s40 14 44 40z" fill="#64748B" />
      <path d="M68 102c8-10 24-12 36-4l16 8" fill="none" stroke="#64748B" strokeWidth="14" strokeLinecap="round" />
      {/* Tired head resting on desk */}
      <g transform="translate(116 84) rotate(10)">
        <circle cx="0" cy="0" r="28" fill="#F1C29B" />
        <path d="M-28-6c2-24 54-24 56 0-12-8-44-8-56 0z" fill="#334155" />
        {/* Heavy droopy eyelids */}
        <path d="M-16 0h12" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M4 0h12" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M-15 6c3 3 7 3 10 0" fill="none" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
        <path d="M5 6c3 3 7 3 10 0" fill="none" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
        {/* Exhausted mouth */}
        <path d="M-10 15q10-6 20 0" fill="none" stroke="#7F1D1D" strokeWidth="3" strokeLinecap="round" />
        {/* Sweat drop */}
        <path d="M26-10c6 8 5 14 0 14s-6-6 0-14z" fill="#38BDF8" />
      </g>
      {/* Sleepy clouds / puff */}
      <g fill="#94A3B8" opacity="0.7">
        <path d="M42 52h18l-14 14h15" fill="none" stroke="#64748B" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M64 36h13l-10 10h11" fill="none" stroke="#64748B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  ),

  curious: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      <ellipse cx="120" cy="154" rx="88" ry="14" fill="#86EFAC" />
      {/* Leafy stem & tiny glowing ladybug */}
      <path d="M168 152c-2-28 8-48 22-60" fill="none" stroke="#16A34A" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="188" cy="108" rx="18" ry="9" fill="#22C55E" transform="rotate(-24 188 108)" />
      <g transform="translate(178 96)">
        <circle cx="0" cy="0" r="9" fill="#EF4444" />
        <circle cx="-4" cy="-2" r="2" fill="#1C1917" />
        <circle cx="3" cy="2" r="2" fill="#1C1917" />
        <circle cx="0" cy="-9" r="4" fill="#1C1917" />
      </g>
      {/* Curious learner leaning forward with magnifying glass */}
      <path d="M52 156c2-36 18-56 42-56s38 18 42 56z" fill="#0D9488" />
      <g transform="translate(94 74)">
        <circle cx="0" cy="0" r="28" fill="#F6C397" />
        <path d="M-28-8c2-24 54-24 56 0-10-10-46-10-56 0z" fill="#451A03" />
        {/* Raised curious eyebrow */}
        <path d="M-16-14q7-6 13-1" fill="none" stroke="#292524" strokeWidth="3" strokeLinecap="round" />
        <path d="M4-11q7-2 13 0" fill="none" stroke="#292524" strokeWidth="3" strokeLinecap="round" />
        {/* Bright wide eyes looking right */}
        <circle cx="-8" cy="-3" r="4.5" fill="#1E293B" />
        <circle cx="11" cy="-3" r="4.5" fill="#1E293B" />
        <circle cx="-6" cy="-5" r="1.5" fill="#FFFFFF" />
        <circle cx="13" cy="-5" r="1.5" fill="#FFFFFF" />
        <ellipse cx="4" cy="12" rx="5" ry="4" fill="#9A3412" />
      </g>
      {/* Magnifying glass */}
      <g transform="translate(154 102) rotate(12)">
        <line x1="-18" y1="18" x2="-38" y2="38" stroke="#78350F" strokeWidth="8" strokeLinecap="round" />
        <circle cx="0" cy="0" r="22" fill="#BAE6FD" fillOpacity="0.45" stroke="#334155" strokeWidth="5" />
        <path d="M-10-8a12 12 0 0 1 14-2" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
      </g>
      <text x="52" y="42" fill="#0F766E" fontSize="28" fontWeight="900">?</text>
      <text x="128" y="34" fill="#16A34A" fontSize="20" fontWeight="900">?</text>
    </svg>
  ),

  proud: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Golden rays */}
      <circle cx="120" cy="94" r="68" fill="#FDE047" opacity="0.4" />
      <g stroke="#EAB308" strokeWidth="4" strokeLinecap="round">
        <path d="M120 12v14" /><path d="M60 34l9 11" /><path d="M180 34l-9 11" />
        <path d="M36 86h14" /><path d="M190 86h14" />
      </g>
      {/* Character standing tall with hands on hips */}
      <path d="M74 168l10-62h72l10 62z" fill="#4F46E5" />
      <path d="M84 114l-26 16 14 20" fill="none" stroke="#4F46E5" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M156 114l26 16-14 20" fill="none" stroke="#4F46E5" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
      {/* Gold medal */}
      <path d="M108 106l12 22 12-22" fill="none" stroke="#EF4444" strokeWidth="6" />
      <circle cx="120" cy="134" r="14" fill="#FACC15" stroke="#CA8A04" strokeWidth="3" />
      <path d="M120 125l2.8 5.6 6.2.9-4.5 4.3 1.1 6.2L120 139l-5.6 3 1.1-6.2-4.5-4.3 6.2-.9z" fill="#FEF9C3" />
      {/* Confident smiling face */}
      <circle cx="120" cy="70" r="30" fill="#F4C095" />
      <path d="M90 64c2-26 58-26 60 0-14-12-46-12-60 0z" fill="#292524" />
      <path d="M102 68c4-5 10-5 13 0" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M125 68c4-5 10-5 13 0" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M104 82q16 14 32 0" fill="none" stroke="#991B1B" strokeWidth="4" strokeLinecap="round" />
      <circle cx="99" cy="78" r="5" fill="#FB7185" opacity="0.4" />
      <circle cx="141" cy="78" r="5" fill="#FB7185" opacity="0.4" />
      {/* Little sparkles */}
      <path d="M44 58l4 8 8 4-8 4-4 8-4-8-8-4 8-4z" fill="#F59E0B" />
      <path d="M196 52l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="#F59E0B" />
    </svg>
  ),

  nervous: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Jitter lines */}
      <g stroke="#0284C7" strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M56 58c-6 8-6 18 0 26" />
        <path d="M46 64c-4 6-4 12 0 18" />
        <path d="M184 58c6 8 6 18 0 26" />
        <path d="M194 64c4 6 4 12 0 18" />
      </g>
      {/* Shoulders hunched */}
      <path d="M72 168c2-38 20-58 48-58s46 20 48 58z" fill="#0EA5E9" />
      {/* Collar & tie */}
      <polygon points="120,114 114,132 120,152 126,132" fill="#1E3A8A" />
      {/* Hands clasping nervously */}
      <circle cx="108" cy="144" r="12" fill="#F5C396" />
      <circle cx="132" cy="144" r="12" fill="#F5C396" />
      {/* Head */}
      <circle cx="120" cy="78" r="32" fill="#F5C396" />
      <path d="M88 70c4-28 60-28 64 0-12-12-52-12-64 0z" fill="#1E293B" />
      {/* Worried slanted brows */}
      <path d="M100 66l14-5" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
      <path d="M140 66l-14-5" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
      <circle cx="108" cy="76" r="4.5" fill="#1E293B" />
      <circle cx="132" cy="76" r="4.5" fill="#1E293B" />
      {/* Wavy nervous mouth */}
      <path d="M105 94q5-5 10 0t10 0t10 0" fill="none" stroke="#991B1B" strokeWidth="3" strokeLinecap="round" />
      {/* Big sweat drops */}
      <path d="M156 54c8 10 6 18 0 18s-8-8 0-18z" fill="#38BDF8" />
      <path d="M166 72c5 6 4 11 0 11s-5-5 0-11z" fill="#7DD3FC" />
    </svg>
  ),

  grumpy: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Dark storm cloud above head */}
      <g transform="translate(120 34)">
        <path d="M-34 8a14 14 0 0 1 6-26 18 18 0 0 1 32-4 14 14 0 0 1 24 10 12 12 0 0 1-6 20z" fill="#64748B" />
        <path d="M-4 8l-6 12h7l-5 12" fill="none" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* Crossed arms torso */}
      <path d="M70 168c2-36 18-52 50-52s48 16 50 52z" fill="#475569" />
      <rect x="78" y="132" width="84" height="18" rx="9" fill="#334155" />
      {/* Grumpy face */}
      <circle cx="120" cy="90" r="32" fill="#F2B893" />
      <path d="M88 84c2-24 62-24 64 0-14-12-50-12-64 0z" fill="#292524" />
      {/* Angry V brows */}
      <path d="M98 78l17 8" stroke="#1C1917" strokeWidth="4" strokeLinecap="round" />
      <path d="M142 78l-17 8" stroke="#1C1917" strokeWidth="4" strokeLinecap="round" />
      <circle cx="107" cy="90" r="4" fill="#1C1917" />
      <circle cx="133" cy="90" r="4" fill="#1C1917" />
      {/* Deep frown */}
      <path d="M104 109q16-12 32 0" fill="none" stroke="#7F1D1D" strokeWidth="4" strokeLinecap="round" />
      {/* Steam puffs */}
      <circle cx="72" cy="82" r="8" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
      <circle cx="168" cy="82" r="8" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
    </svg>
  ),

  relieved: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      <circle cx="120" cy="92" r="68" fill="#A7F3D0" opacity="0.55" />
      {/* Calm drifting exhale puff */}
      <path d="M150 96q16-10 26 2t22-4" fill="none" stroke="#0D9488" strokeWidth="3.5" strokeLinecap="round" opacity="0.7" />
      <path d="M156 108q12-4 20 4" fill="none" stroke="#14B8A6" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
      {/* Character with hand over heart */}
      <path d="M72 168c2-38 20-56 48-56s46 18 48 56z" fill="#10B981" />
      <path d="M154 128l-28 16" stroke="#10B981" strokeWidth="14" strokeLinecap="round" />
      <circle cx="122" cy="144" r="11" fill="#F5C396" />
      {/* Relaxed smiling head */}
      <circle cx="114" cy="80" r="32" fill="#F5C396" />
      <path d="M82 72c2-26 62-26 64 0-14-12-50-12-64 0z" fill="#3F2718" />
      <path d="M96 76q8 6 15 0" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M119 76q8 6 15 0" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
      {/* Peaceful soft smile */}
      <path d="M100 94q14 9 28 0" fill="none" stroke="#065F46" strokeWidth="3.5" strokeLinecap="round" />
      {/* Floating check sparkle */}
      <circle cx="58" cy="54" r="15" fill="#10B981" />
      <path d="M51 54l5 5 10-10" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),

  shy: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Doorway / wall edge */}
      <rect x="14" y="18" width="84" height="156" rx="8" fill="#F472B6" opacity="0.35" />
      <rect x="92" y="18" width="12" height="156" fill="#DB2777" opacity="0.45" />
      {/* Shy kid peeking around doorway */}
      <g transform="translate(114 96)">
        <path d="M-24 76c4-32 16-44 36-44s30 12 34 44z" fill="#EC4899" />
        <circle cx="14" cy="-14" r="30" fill="#F7C7A0" />
        <path d="M-16-22c4-24 56-24 60 0-14-12-46-12-60 0z" fill="#292524" />
        {/* Looking shyly aside */}
        <circle cx="4" cy="-14" r="4" fill="#1E293B" />
        <circle cx="25" cy="-14" r="4" fill="#1E293B" />
        {/* Big rosy blush cheeks */}
        <ellipse cx="-2" cy="-3" rx="8" ry="5" fill="#F43F5E" opacity="0.55" />
        <ellipse cx="30" cy="-3" rx="8" ry="5" fill="#F43F5E" opacity="0.55" />
        <path d="M9 1q6 5 12 0" fill="none" stroke="#9D174D" strokeWidth="3" strokeLinecap="round" />
      </g>
      {/* Hands gripping doorway edge */}
      <circle cx="98" cy="96" r="9" fill="#F7C7A0" />
      <circle cx="98" cy="126" r="9" fill="#F7C7A0" />
      {/* Little hearts */}
      <path d="M178 48c0-6 9-6 9 0 0 6-9 11-9 11s-9-5-9-11c0-6 9-6 9 0z" fill="#F472B6" />
    </svg>
  ),

  confused: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Question marks orbiting head */}
      <text x="48" y="64" fill="#7C3AED" fontSize="34" fontWeight="900" transform="rotate(-18 48 64)">?</text>
      <text x="164" y="54" fill="#A855F7" fontSize="38" fontWeight="900" transform="rotate(14 164 54)">?</text>
      <text x="114" y="34" fill="#6D28D9" fontSize="26" fontWeight="900">?</text>
      {/* Character scratching head */}
      <path d="M72 168c2-38 20-54 48-54s46 16 48 54z" fill="#7C3AED" />
      <path d="M158 134c18-18 14-48-10-60" fill="none" stroke="#7C3AED" strokeWidth="14" strokeLinecap="round" />
      <circle cx="148" cy="68" r="11" fill="#F5C396" />
      <g transform="translate(116 86) rotate(-6)">
        <circle cx="0" cy="0" r="32" fill="#F5C396" />
        <path d="M-32-6c2-26 62-26 64 0-12-12-52-12-64 0z" fill="#292524" />
        {/* Uneven confused brows */}
        <path d="M-18-12q7-8 14-2" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M4-8l14 2" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="-11" cy="-2" r="5" fill="#1E293B" />
        <circle cx="12" cy="-2" r="3.5" fill="#1E293B" />
        {/* Tilted uncertain mouth */}
        <path d="M-10 14q10-4 20 2" fill="none" stroke="#7F1D1D" strokeWidth="3.5" strokeLinecap="round" />
      </g>
    </svg>
  ),

  excited: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Confetti */}
      <rect x="34" y="34" width="10" height="10" rx="2" fill="#EC4899" transform="rotate(24 34 34)" />
      <circle cx="192" cy="40" r="6" fill="#3B82F6" />
      <rect x="180" y="72" width="12" height="6" rx="2" fill="#10B981" transform="rotate(-28 180 72)" />
      <circle cx="48" cy="86" r="5" fill="#F59E0B" />
      {/* Jumping shadow on ground */}
      <ellipse cx="120" cy="162" rx="44" ry="8" fill="#EA580C" opacity="0.28" />
      {/* Jumping excited figure */}
      <g transform="translate(120 82)">
        {/* Arms thrown high */}
        <path d="M-24 22l-30-32" stroke="#F97316" strokeWidth="14" strokeLinecap="round" />
        <path d="M24 22l30-32" stroke="#F97316" strokeWidth="14" strokeLinecap="round" />
        <circle cx="-58" cy="-14" r="9" fill="#F4C095" />
        <circle cx="58" cy="-14" r="9" fill="#F4C095" />
        {/* Torso & bent jumping legs */}
        <path d="M-26 52l6-42h40l6 42z" fill="#F97316" />
        <path d="M-12 50l-18 18" stroke="#1E3A8A" strokeWidth="13" strokeLinecap="round" />
        <path d="M12 50l18 18" stroke="#1E3A8A" strokeWidth="13" strokeLinecap="round" />
        {/* Huge ecstatic head */}
        <circle cx="0" cy="-14" r="28" fill="#F4C095" />
        <path d="M-28-20c2-22 54-22 56 0-10-10-46-10-56 0z" fill="#292524" />
        <path d="M-14-14l4-6 4 6" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M6-14l4-6 4 6" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-14-2h28c0 14-7 19-14 19S-14 12-14-2z" fill="#991B1B" />
        <path d="M-12 0h24v4h-24z" fill="#FFFFFF" />
      </g>
    </svg>
  ),

  lonely: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Quiet moonlit hill & long bench */}
      <ellipse cx="120" cy="170" rx="130" ry="34" fill="#93C5FD" opacity="0.4" />
      <circle cx="192" cy="36" r="18" fill="#FEF08A" />
      {/* Bench */}
      <rect x="38" y="106" width="164" height="12" rx="4" fill="#92400E" />
      <rect x="38" y="124" width="164" height="10" rx="4" fill="#78350F" />
      <rect x="52" y="132" width="8" height="24" fill="#451A03" />
      <rect x="180" y="132" width="8" height="24" fill="#451A03" />
      {/* One small person sitting at far left end, leaving bench empty */}
      <g transform="translate(76 92)">
        <path d="M-18 46c2-22 10-30 22-30s20 8 22 30z" fill="#6366F1" />
        <circle cx="4" cy="-6" r="20" fill="#F1C29B" />
        <path d="M-16-10c2-18 38-18 40 0-8-8-32-8-40 0z" fill="#1E293B" />
        <circle cx="-2" cy="-5" r="2.8" fill="#1E293B" />
        <circle cx="10" cy="-5" r="2.8" fill="#1E293B" />
        <path d="M-2 7q6-5 12 0" fill="none" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </svg>
  ),

  brave: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Mountain peak */}
      <polygon points="0,180 78,94 162,180" fill="#DC2626" opacity="0.2" />
      <polygon points="102,180 184,108 240,180" fill="#991B1B" opacity="0.16" />
      {/* Flowing hero cape */}
      <path d="M98 92c-34 8-54 32-64 62l78-14z" fill="#EF4444" />
      {/* Superhero kid standing proud */}
      <path d="M94 168l8-64h38l8 64z" fill="#1D4ED8" />
      <circle cx="120" cy="68" r="28" fill="#F4C095" />
      <path d="M92 60c4-24 52-24 56 0-12-10-44-10-56 0z" fill="#292524" />
      {/* Determined smiling face */}
      <path d="M104 60l11 3" stroke="#1C1917" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M136 60l-11 3" stroke="#1C1917" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="110" cy="69" r="3.8" fill="#1C1917" />
      <circle cx="130" cy="69" r="3.8" fill="#1C1917" />
      <path d="M109 82q11 8 22 0" fill="none" stroke="#991B1B" strokeWidth="3.5" strokeLinecap="round" />
      {/* Star shield on chest */}
      <path d="M120 112l4 8 9 1-6.5 6 1.5 9-8-4.5-8 4.5 1.5-9-6.5-6 9-1z" fill="#FACC15" />
    </svg>
  ),

  surprised: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Burst lines */}
      <g stroke="#F59E0B" strokeWidth="4" strokeLinecap="round">
        <path d="M40 36l16 14" /><path d="M200 36l-16 14" />
        <path d="M120 12v14" /><path d="M28 96h16" /><path d="M196 96h16" />
      </g>
      {/* Gift box popping open */}
      <rect x="86" y="132" width="68" height="38" rx="6" fill="#EC4899" />
      <rect x="114" y="132" width="12" height="38" fill="#FACC15" />
      <rect x="78" y="114" width="84" height="16" rx="5" fill="#DB2777" transform="rotate(-14 78 114)" />
      {/* Surprised face popping up behind */}
      <circle cx="120" cy="76" r="32" fill="#F6C397" />
      <path d="M88 70c2-24 62-24 64 0-12-12-52-12-64 0z" fill="#292524" />
      {/* Very high eyebrows */}
      <path d="M98 54q8-9 16 0" fill="none" stroke="#1C1917" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M126 54q8-9 16 0" fill="none" stroke="#1C1917" strokeWidth="3.5" strokeLinecap="round" />
      {/* Wide round eyes */}
      <circle cx="106" cy="71" r="8" fill="#FFFFFF" stroke="#1C1917" strokeWidth="2.5" />
      <circle cx="134" cy="71" r="8" fill="#FFFFFF" stroke="#1C1917" strokeWidth="2.5" />
      <circle cx="106" cy="71" r="4" fill="#1C1917" />
      <circle cx="134" cy="71" r="4" fill="#1C1917" />
      {/* O-shaped mouth */}
      <ellipse cx="120" cy="92" rx="9" ry="12" fill="#991B1B" />
      <text x="166" y="64" fill="#DC2626" fontSize="28" fontWeight="900">!</text>
      <text x="56" y="64" fill="#F59E0B" fontSize="28" fontWeight="900">!</text>
    </svg>
  ),

  calm: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Soft ripples / lotus pad */}
      <ellipse cx="120" cy="148" rx="82" ry="18" fill="#67E8F9" opacity="0.55" />
      <ellipse cx="120" cy="148" rx="56" ry="11" fill="#22D3EE" opacity="0.45" />
      {/* Cross-legged peaceful meditating person */}
      <path d="M68 148c10-20 26-26 52-26s42 6 52 26z" fill="#0891B2" />
      <path d="M90 124c0-24 14-34 30-34s30 10 30 34z" fill="#06B6D4" />
      <path d="M90 112l-26 26" stroke="#06B6D4" strokeWidth="12" strokeLinecap="round" />
      <path d="M150 112l26 26" stroke="#06B6D4" strokeWidth="12" strokeLinecap="round" />
      <circle cx="62" cy="138" r="8" fill="#F5C396" />
      <circle cx="178" cy="138" r="8" fill="#F5C396" />
      {/* Serene face */}
      <circle cx="120" cy="64" r="28" fill="#F5C396" />
      <path d="M92 58c4-24 52-24 56 0-12-10-44-10-56 0z" fill="#3F2718" />
      <path d="M102 64q6 5 12 0" fill="none" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
      <path d="M126 64q6 5 12 0" fill="none" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
      <path d="M109 78q11 6 22 0" fill="none" stroke="#0E7490" strokeWidth="3" strokeLinecap="round" />
      {/* Floating leaves */}
      <ellipse cx="48" cy="54" rx="10" ry="5" fill="#10B981" transform="rotate(-28 48 54)" />
      <ellipse cx="192" cy="48" rx="9" ry="4.5" fill="#10B981" transform="rotate(24 192 48)" />
    </svg>
  ),

  jealous: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Left kid side-eyeing with small scoop */}
      <g transform="translate(74 96)">
        <path d="M-32 76c2-32 14-44 32-44s30 12 32 44z" fill="#65A30D" />
        <circle cx="0" cy="-14" r="28" fill="#F2C096" />
        <path d="M-28-20c2-22 54-22 56 0-12-10-44-10-56 0z" fill="#292524" />
        {/* Side-eye looking right */}
        <path d="M-16-20l12 3" stroke="#1C1917" strokeWidth="3" strokeLinecap="round" />
        <path d="M4-17l12-3" stroke="#1C1917" strokeWidth="3" strokeLinecap="round" />
        <circle cx="-4" cy="-11" r="4" fill="#1C1917" />
        <circle cx="15" cy="-11" r="4" fill="#1C1917" />
        <path d="M-10 2q10-6 20 0" fill="none" stroke="#7F1D1D" strokeWidth="3" strokeLinecap="round" />
        {/* Tiny cone */}
        <polygon points="28,22 36,44 20,44" fill="#D97706" transform="rotate(180 28 33)" />
        <circle cx="28" cy="18" r="8" fill="#FDE68A" />
      </g>
      {/* Right happy kid with huge triple ice cream */}
      <g transform="translate(168 96)">
        <path d="M-30 76c2-32 14-44 30-44s28 12 30 44z" fill="#EC4899" />
        <circle cx="0" cy="-14" r="26" fill="#E6AC7C" />
        <path d="M-26-20c2-22 50-22 52 0-10-10-42-10-52 0z" fill="#1C1917" />
        <circle cx="-8" cy="-14" r="3.5" fill="#1C1917" />
        <circle cx="9" cy="-14" r="3.5" fill="#1C1917" />
        <path d="M-9-2q9 8 18 0" fill="none" stroke="#9D174D" strokeWidth="3" strokeLinecap="round" />
        {/* Giant triple scoop cone */}
        <polygon points="-32,12 -14,12 -23,46" fill="#D97706" />
        <circle cx="-23" cy="6" r="11" fill="#F472B6" />
        <circle cx="-23" cy="-8" r="10" fill="#A3E635" />
        <circle cx="-23" cy="-22" r="9" fill="#38BDF8" />
        <circle cx="-23" cy="-32" r="3.5" fill="#EF4444" />
      </g>
    </svg>
  ),

  grateful: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      <circle cx="120" cy="92" r="70" fill="#FECDD3" opacity="0.55" />
      {/* Floating warm heart */}
      <path d="M174 44c0-10 15-10 15 0 0 9-15 17-15 17s-15-8-15-17c0-10 15-10 15 0z" fill="#E11D48" />
      <path d="M62 56c0-7 10-7 10 0 0 6-10 12-10 12s-10-6-10-12c0-7 10-7 10 0z" fill="#FB7185" />
      {/* Thankful smiling person */}
      <path d="M74 172c2-38 18-56 46-56s44 18 46 56z" fill="#BE123C" />
      <circle cx="120" cy="76" r="30" fill="#F4C095" />
      <path d="M90 70c2-24 58-24 60 0-12-12-48-12-60 0z" fill="#292524" />
      <path d="M103 73q6 5 12 0" fill="none" stroke="#1C1917" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M125 73q6 5 12 0" fill="none" stroke="#1C1917" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="100" cy="83" r="4.5" fill="#FB7185" opacity="0.45" />
      <circle cx="140" cy="83" r="4.5" fill="#FB7185" opacity="0.45" />
      <path d="M107 88q13 10 26 0" fill="none" stroke="#881337" strokeWidth="3.5" strokeLinecap="round" />
      {/* Arms hugging flower bouquet */}
      <path d="M84 134c10 14 22 18 36 16" fill="none" stroke="#F4C095" strokeWidth="13" strokeLinecap="round" />
      <path d="M156 134c-10 14-22 18-36 16" fill="none" stroke="#F4C095" strokeWidth="13" strokeLinecap="round" />
      <g transform="translate(120 132)">
        <polygon points="-24,6 24,6 10,36 -10,36" fill="#FDE047" stroke="#CA8A04" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="-12" cy="0" r="10" fill="#FB7185" />
        <circle cx="12" cy="0" r="10" fill="#F472B6" />
        <circle cx="0" cy="-10" r="11" fill="#F97316" />
        <circle cx="0" cy="-10" r="4" fill="#FEF08A" />
      </g>
    </svg>
  ),
};
