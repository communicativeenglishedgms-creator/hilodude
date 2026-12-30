import type { ReactNode } from 'react';

/**
 * Chunk B (16 scenes): Actions & Habits
 * Original flat-shaded SVG illustrations for HILO DUDE Word of the Day.
 */
export const WORD_SCENES_B: Record<string, () => ReactNode> = {
  clumsy: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Banana peel on floor */}
      <ellipse cx="118" cy="158" rx="84" ry="12" fill="#FED7AA" opacity="0.7" />
      <g transform="translate(88 148)">
        <path d="M0-10c-8 10-16 14-24 14 10 4 22 2 28-6 6 8 18 10 28 6-8 0-16-4-24-14z" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />
      </g>
      {/* Books flying everywhere */}
      <rect x="148" y="34" width="38" height="12" rx="3" fill="#3B82F6" transform="rotate(22 148 34)" />
      <rect x="168" y="64" width="36" height="11" rx="3" fill="#10B981" transform="rotate(-18 168 64)" />
      <rect x="44" y="42" width="34" height="11" rx="3" fill="#EC4899" transform="rotate(-28 44 42)" />
      {/* Tripping character leaning forward */}
      <g transform="translate(120 96) rotate(24)">
        <path d="M-24 44l6-42h36l6 42z" fill="#F97316" />
        <path d="M-20 12l-30-16" stroke="#F97316" strokeWidth="12" strokeLinecap="round" />
        <path d="M20 12l30-8" stroke="#F97316" strokeWidth="12" strokeLinecap="round" />
        <circle cx="0" cy="-22" r="24" fill="#F4C095" />
        <path d="M-24-28c2-18 46-18 48 0-10-8-38-8-48 0z" fill="#292524" />
        <circle cx="-8" cy="-22" r="4" fill="#1C1917" />
        <circle cx="9" cy="-22" r="4" fill="#1C1917" />
        <ellipse cx="0" cy="-8" rx="6" ry="7" fill="#991B1B" />
      </g>
      <text x="48" y="106" fill="#EA580C" fontSize="18" fontWeight="900">WHOA!</text>
    </svg>
  ),

  generous: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      <circle cx="120" cy="86" r="68" fill="#BBF7D0" opacity="0.55" />
      {/* Giver on left handing warm gift box */}
      <g transform="translate(68 96)">
        <path d="M-28 72c2-32 12-44 28-44s26 12 28 44z" fill="#16A34A" />
        <circle cx="0" cy="-14" r="25" fill="#E8B48A" />
        <path d="M-25-20c2-20 48-20 50 0-10-8-40-8-50 0z" fill="#292524" />
        <circle cx="-7" cy="-14" r="3.5" fill="#1C1917" />
        <circle cx="8" cy="-14" r="3.5" fill="#1C1917" />
        <path d="M-8-2q8 7 16 0" fill="none" stroke="#14532D" strokeWidth="3" strokeLinecap="round" />
      </g>
      {/* Receiver smiling gratefully */}
      <g transform="translate(174 98)">
        <path d="M-26 70c2-30 12-42 26-42s24 12 26 42z" fill="#0EA5E9" />
        <circle cx="0" cy="-14" r="24" fill="#F6C8A0" />
        <path d="M-24-20c2-20 46-20 48 0-10-8-38-8-48 0z" fill="#3F2718" />
        <circle cx="-7" cy="-14" r="3.5" fill="#1C1917" />
        <circle cx="8" cy="-14" r="3.5" fill="#1C1917" />
        <path d="M-7-2q7 6 14 0" fill="none" stroke="#1E3A8A" strokeWidth="3" strokeLinecap="round" />
      </g>
      {/* Shared gift box in center */}
      <path d="M90 128h60" stroke="#E8B48A" strokeWidth="10" strokeLinecap="round" />
      <rect x="98" y="96" width="44" height="36" rx="6" fill="#F43F5E" />
      <rect x="116" y="96" width="8" height="36" fill="#FDE047" />
      <rect x="98" y="110" width="44" height="8" fill="#FDE047" />
      <path d="M120 96c-14-16-24-2 0 0 24-2 14-16 0 0z" fill="#FDE047" />
    </svg>
  ),

  whisper: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Sound ripples getting smaller */}
      <g fill="none" stroke="#7C3AED" strokeWidth="3" strokeLinecap="round" opacity="0.65">
        <path d="M142 78a14 14 0 0 1 0 20" />
        <path d="M154 70a24 24 0 0 1 0 36" />
        <path d="M168 62a34 34 0 0 1 0 52" />
      </g>
      {/* Person whispering with cupped hand */}
      <path d="M54 168c2-36 18-52 46-52s44 16 46 52z" fill="#7C3AED" />
      <circle cx="98" cy="78" r="32" fill="#F5C396" />
      <path d="M66 72c2-26 62-26 64 0-12-12-52-12-64 0z" fill="#292524" />
      <circle cx="92" cy="74" r="4" fill="#1C1917" />
      <circle cx="114" cy="74" r="4" fill="#1C1917" />
      <circle cx="118" cy="90" r="4.5" fill="#991B1B" />
      {/* Cupped hand beside mouth */}
      <path d="M126 112c10-14 12-26 6-38" fill="none" stroke="#F5C396" strokeWidth="14" strokeLinecap="round" />
      <text x="158" y="48" fill="#6D28D9" fontSize="16" fontWeight="800" fontStyle="italic">shh…</text>
      <text x="180" y="132" fill="#7C3AED" fontSize="13" fontWeight="700" fontStyle="italic">psst</text>
    </svg>
  ),

  sprint: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Speed lines */}
      <g stroke="#2563EB" strokeWidth="4" strokeLinecap="round" opacity="0.55">
        <line x1="18" y1="54" x2="72" y2="54" />
        <line x1="28" y1="84" x2="88" y2="84" />
        <line x1="12" y1="114" x2="64" y2="114" />
      </g>
      {/* Track line */}
      <rect x="0" y="146" width="240" height="34" fill="#93C5FD" opacity="0.45" />
      {/* Fast runner leaning hard forward */}
      <g transform="translate(132 86) rotate(18)">
        <path d="M-18 4l-26 24" stroke="#1E3A8A" strokeWidth="13" strokeLinecap="round" />
        <path d="M10 18l30 10-16 26" fill="none" stroke="#1E3A8A" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-16 28l-28 18" stroke="#1E40AF" strokeWidth="13" strokeLinecap="round" />
        <path d="M-20-16h34l-8 46h-26z" fill="#2563EB" />
        <path d="M-12-12l-26-8" stroke="#2563EB" strokeWidth="11" strokeLinecap="round" />
        <path d="M14-12l26-10" stroke="#2563EB" strokeWidth="11" strokeLinecap="round" />
        <circle cx="8" cy="-36" r="21" fill="#F2BE94" />
        <path d="M-13-40c4-16 38-16 42 0-10-6-32-6-42 0z" fill="#292524" />
        <circle cx="15" cy="-37" r="3.5" fill="#1C1917" />
        <path d="M8-26l10 2" stroke="#991B1B" strokeWidth="3" strokeLinecap="round" />
      </g>
      {/* Dust puff */}
      <circle cx="64" cy="140" r="10" fill="#FFFFFF" opacity="0.85" />
      <circle cx="48" cy="144" r="7" fill="#FFFFFF" opacity="0.7" />
    </svg>
  ),

  celebrate: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Balloons */}
      <g>
        <line x1="48" y1="68" x2="54" y2="128" stroke="#94A3B8" strokeWidth="2" />
        <ellipse cx="48" cy="52" rx="18" ry="22" fill="#EC4899" />
        <line x1="192" y1="64" x2="184" y2="128" stroke="#94A3B8" strokeWidth="2" />
        <ellipse cx="192" cy="48" rx="18" ry="22" fill="#3B82F6" />
        <line x1="120" y1="54" x2="120" y2="108" stroke="#94A3B8" strokeWidth="2" />
        <ellipse cx="120" cy="36" rx="16" ry="20" fill="#FACC15" />
      </g>
      {/* Party confetti */}
      <rect x="78" y="34" width="10" height="6" rx="2" fill="#10B981" transform="rotate(30 78 34)" />
      <rect x="152" y="32" width="10" height="6" rx="2" fill="#F97316" transform="rotate(-24 152 32)" />
      <circle cx="88" cy="74" r="5" fill="#8B5CF6" />
      <circle cx="158" cy="72" r="5" fill="#EF4444" />
      {/* Party cake with lit candle */}
      <rect x="74" y="122" width="92" height="44" rx="10" fill="#F472B6" />
      <path d="M74 134q12 10 23 0t23 0t23 0t23 0v-12H74z" fill="#FDF2F8" />
      <rect x="116" y="96" width="8" height="26" rx="2" fill="#38BDF8" />
      <path d="M120 76c7 10 7 20 0 20s-7-10 0-20z" fill="#F59E0B" />
      <ellipse cx="120" cy="89" rx="3" ry="5" fill="#FEF08A" />
    </svg>
  ),

  borrow: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Return arc arrow */}
      <path d="M78 50q42-30 84 0" fill="none" stroke="#0284C7" strokeWidth="4" strokeLinecap="round" strokeDasharray="6 6" />
      <path d="M88 40l-12 11 16 2" fill="none" stroke="#0284C7" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {/* Friend offering a pen */}
      <g transform="translate(64 106)">
        <path d="M-24 64c2-28 10-38 24-38s22 10 24 38z" fill="#0EA5E9" />
        <circle cx="0" cy="-12" r="22" fill="#F5C396" />
        <path d="M-22-18c2-18 42-18 44 0-10-8-34-8-44 0z" fill="#1C1917" />
        <circle cx="-6" cy="-12" r="3" fill="#1C1917" />
        <circle cx="8" cy="-12" r="3" fill="#1C1917" />
        <path d="M-6-1q6 5 12 0" fill="none" stroke="#0369A1" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <g transform="translate(176 106)">
        <path d="M-24 64c2-28 10-38 24-38s22 10 24 38z" fill="#10B981" />
        <circle cx="0" cy="-12" r="22" fill="#E6AD7E" />
        <path d="M-22-18c2-18 42-18 44 0-10-8-34-8-44 0z" fill="#292524" />
        <circle cx="-7" cy="-12" r="3" fill="#1C1917" />
        <circle cx="7" cy="-12" r="3" fill="#1C1917" />
        <path d="M-6-1q6 5 12 0" fill="none" stroke="#065F46" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      {/* Blue pen passed between hands */}
      <g transform="translate(120 118) rotate(-18)">
        <rect x="-32" y="-6" width="54" height="12" rx="4" fill="#2563EB" />
        <polygon points="22,-6 36,0 22,6" fill="#FDE68A" />
        <polygon points="31,-2 36,0 31,2" fill="#1E293B" />
      </g>
      <circle cx="94" cy="128" r="9" fill="#F5C396" />
      <circle cx="146" cy="116" r="9" fill="#E6AD7E" />
    </svg>
  ),

  repair: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Bicycle wheel */}
      <g transform="translate(92 110)">
        <circle cx="0" cy="0" r="46" fill="none" stroke="#334155" strokeWidth="8" />
        <circle cx="0" cy="0" r="8" fill="#64748B" />
        <g stroke="#94A3B8" strokeWidth="2.5">
          <line x1="-42" y1="0" x2="42" y2="0" />
          <line x1="0" y1="-42" x2="0" y2="42" />
          <line x1="-30" y1="-30" x2="30" y2="30" />
          <line x1="-30" y1="30" x2="30" y2="-30" />
        </g>
      </g>
      {/* Big shiny wrench */}
      <g transform="translate(154 88) rotate(-32)">
        <rect x="-10" y="-44" width="20" height="92" rx="8" fill="#64748B" />
        <path d="M-20-44a20 20 0 1 1 40 0c0 10-8 18-10 18h-20c-2 0-10-8-10-18z" fill="#94A3B8" />
        <rect x="-8" y="-66" width="16" height="26" rx="4" fill="#FEF3C7" />
      </g>
      {/* Sparkles showing fixed! */}
      <path d="M180 38l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#F59E0B" />
      <path d="M52 44l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#10B981" />
    </svg>
  ),

  stretch: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Bright morning sun behind */}
      <circle cx="120" cy="72" r="46" fill="#FDE047" opacity="0.65" />
      <g stroke="#F59E0B" strokeWidth="4" strokeLinecap="round">
        <line x1="120" y1="12" x2="120" y2="22" />
        <line x1="64" y1="32" x2="72" y2="40" />
        <line x1="176" y1="32" x2="168" y2="40" />
      </g>
      {/* Person stretching arms straight up high */}
      <path d="M98 112l-24-66" stroke="#F59E0B" strokeWidth="14" strokeLinecap="round" />
      <path d="M142 112l24-66" stroke="#F59E0B" strokeWidth="14" strokeLinecap="round" />
      <circle cx="72" cy="40" r="9" fill="#F5C396" />
      <circle cx="168" cy="40" r="9" fill="#F5C396" />
      <path d="M92 170l6-64h44l6 64z" fill="#F59E0B" />
      <circle cx="120" cy="74" r="26" fill="#F5C396" />
      <path d="M94 68c2-22 50-22 52 0-10-10-42-10-52 0z" fill="#292524" />
      <path d="M106 72q5 5 10 0" fill="none" stroke="#1C1917" strokeWidth="3" strokeLinecap="round" />
      <path d="M124 72q5 5 10 0" fill="none" stroke="#1C1917" strokeWidth="3" strokeLinecap="round" />
      <path d="M109 84q11 8 22 0" fill="none" stroke="#9A3412" strokeWidth="3" strokeLinecap="round" />
    </svg>
  ),

  peek: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Cute orange cat peeking over a brick wall */}
      <g transform="translate(120 88)">
        {/* Pointed cat ears */}
        <polygon points="-36,-10 -26,-42 -6,-20" fill="#F97316" />
        <polygon points="36,-10 26,-42 6,-20" fill="#F97316" />
        <polygon points="-28,-16 -24,-34 -12,-20" fill="#FDBA74" />
        <polygon points="28,-16 24,-34 12,-20" fill="#FDBA74" />
        {/* Cat head */}
        <ellipse cx="0" cy="0" rx="38" ry="28" fill="#FB923C" />
        {/* Huge curious peeking eyes */}
        <circle cx="-15" cy="-4" r="9" fill="#FFFFFF" />
        <circle cx="15" cy="-4" r="9" fill="#FFFFFF" />
        <circle cx="-15" cy="-3" r="5" fill="#1C1917" />
        <circle cx="15" cy="-3" r="5" fill="#1C1917" />
        <circle cx="-13" cy="-5" r="2" fill="#FFFFFF" />
        <circle cx="17" cy="-5" r="2" fill="#FFFFFF" />
        <polygon points="-4,6 4,6 0,11" fill="#F43F5E" />
      </g>
      {/* Wall hiding lower body */}
      <rect x="0" y="96" width="240" height="84" fill="#10B981" />
      <rect x="0" y="96" width="240" height="12" fill="#059669" />
      {/* Cute cat paws resting on wall top */}
      <ellipse cx="86" cy="98" rx="14" ry="9" fill="#FDBA74" />
      <ellipse cx="154" cy="98" rx="14" ry="9" fill="#FDBA74" />
    </svg>
  ),

  tidy: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Neat clean desk */}
      <rect x="26" y="114" width="188" height="16" rx="5" fill="#0E7490" />
      <rect x="38" y="130" width="14" height="36" fill="#155E75" />
      <rect x="188" y="130" width="14" height="36" fill="#155E75" />
      {/* Stacked books aligned cleanly */}
      <rect x="44" y="96" width="52" height="18" rx="3" fill="#3B82F6" />
      <rect x="48" y="80" width="44" height="16" rx="3" fill="#EC4899" />
      <rect x="52" y="66" width="36" height="14" rx="3" fill="#FACC15" />
      {/* Pencil holder cup */}
      <rect x="122" y="82" width="26" height="32" rx="4" fill="#FFFFFF" stroke="#0891B2" strokeWidth="3" />
      <rect x="126" y="56" width="6" height="28" rx="2" fill="#EF4444" transform="rotate(-10 126 56)" />
      <rect x="136" y="54" width="6" height="30" rx="2" fill="#10B981" transform="rotate(8 136 54)" />
      {/* Small happy plant */}
      <path d="M168 114l4-22h22l4 22z" fill="#D97706" />
      <ellipse cx="176" cy="78" rx="10" ry="18" fill="#22C55E" transform="rotate(-24 176 78)" />
      <ellipse cx="192" cy="78" rx="10" ry="18" fill="#16A34A" transform="rotate(24 192 78)" />
      {/* Clean sparkles */}
      <path d="M110 38l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#06B6D4" />
      <path d="M188 40l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="#14B8A6" />
    </svg>
  ),

  spill: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Tipped milk cup */}
      <g transform="translate(86 78) rotate(72)">
        <rect x="-24" y="-32" width="48" height="62" rx="6" fill="#FFFFFF" stroke="#DC2626" strokeWidth="4" />
        <ellipse cx="0" cy="-32" rx="24" ry="8" fill="#E0F2FE" stroke="#DC2626" strokeWidth="3" />
      </g>
      {/* Pouring splash & spreading puddle */}
      <path d="M116 86c16 14 26 28 32 52h-36c4-24-4-34 4-52z" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="2.5" />
      <ellipse cx="148" cy="142" rx="66" ry="18" fill="#BAE6FD" stroke="#0284C7" strokeWidth="3" />
      <circle cx="196" cy="126" r="6" fill="#7DD3FC" />
      <circle cx="110" cy="124" r="5" fill="#7DD3FC" />
      {/* Splash drops */}
      <path d="M168 104c5-8 10-2 8 6-6 2-10 0-8-6z" fill="#38BDF8" />
    </svg>
  ),

  tiptoe: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Floor line */}
      <rect x="0" y="148" width="240" height="32" fill="#C7D2FE" opacity="0.5" />
      {/* Sleeping cat on right */}
      <g transform="translate(184 134)">
        <ellipse cx="0" cy="0" rx="28" ry="15" fill="#94A3B8" />
        <circle cx="-18" cy="-4" r="11" fill="#94A3B8" />
        <polygon points="-26,-10 -22,-22 -16,-12" fill="#94A3B8" />
        <text x="-8" y="-22" fill="#4338CA" fontSize="14" fontWeight="800">z</text>
        <text x="2" y="-34" fill="#6366F1" fontSize="12" fontWeight="800">z</text>
      </g>
      {/* Person tiptoeing quietly with finger to lips */}
      <g transform="translate(90 88)">
        {/* Feet clearly raised onto tip-toes */}
        <path d="M-10 38l-10 26" stroke="#1E3A8A" strokeWidth="10" strokeLinecap="round" />
        <ellipse cx="-16" cy="64" rx="8" ry="4" fill="#334155" transform="rotate(-30 -16 64)" />
        <path d="M10 38l14 26" stroke="#1E3A8A" strokeWidth="10" strokeLinecap="round" />
        <ellipse cx="28" cy="64" rx="8" ry="4" fill="#334155" transform="rotate(30 28 64)" />
        <path d="M-20 40l4-42h32l4 42z" fill="#4F46E5" />
        <circle cx="0" cy="-24" r="22" fill="#F5C396" />
        <path d="M-22-28c2-18 42-18 44 0-10-8-34-8-44 0z" fill="#1C1917" />
        <circle cx="8" cy="-25" r="3" fill="#1C1917" />
        {/* Finger on lips */}
        <line x1="16" y1="-8" x2="16" y2="-20" stroke="#F5C396" strokeWidth="6" strokeLinecap="round" />
      </g>
    </svg>
  ),

  yawn: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Crescent moon & stars */}
      <circle cx="192" cy="40" r="18" fill="#FDE047" />
      <circle cx="200" cy="34" r="16" fill="#F3E8FF" />
      <circle cx="48" cy="44" r="4" fill="#A855F7" />
      <circle cx="68" cy="28" r="3" fill="#C084FC" />
      {/* Pajama torso */}
      <path d="M68 172c2-38 22-56 52-56s50 18 52 56z" fill="#7E22CE" />
      {/* Head with huge sleepy yawn */}
      <circle cx="120" cy="84" r="36" fill="#F5C396" />
      <path d="M84 74c2-26 70-26 72 0-14-12-58-12-72 0z" fill="#292524" />
      {/* Closed squeezed sleepy eyes */}
      <path d="M98 76q8 5 14 0" fill="none" stroke="#1C1917" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M128 76q8 5 14 0" fill="none" stroke="#1C1917" strokeWidth="3.5" strokeLinecap="round" />
      {/* Wide oval yawn mouth */}
      <ellipse cx="120" cy="100" rx="14" ry="18" fill="#7F1D1D" />
      <ellipse cx="120" cy="110" rx="9" ry="5" fill="#FB7185" />
      {/* Hand covering side of mouth */}
      <ellipse cx="144" cy="108" rx="14" ry="12" fill="#F5C396" />
    </svg>
  ),

  cheer: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Three joyful fans waving pom-poms */}
      {[
        { x: 56, y: 112, c: '#F97316', p: '#FACC15' },
        { x: 184, y: 112, c: '#3B82F6', p: '#EC4899' },
        { x: 120, y: 98, c: '#EF4444', p: '#22C55E' },
      ].map((f, i) => (
        <g key={i} transform={`translate(${f.x} ${f.y})`}>
          <path d="M-24 68c2-28 12-40 24-40s22 12 24 40z" fill={f.c} />
          <path d="M-18 36l-18-32" stroke={f.c} strokeWidth="9" strokeLinecap="round" />
          <path d="M18 36l18-32" stroke={f.c} strokeWidth="9" strokeLinecap="round" />
          {/* Pom-poms */}
          <circle cx="-38" cy="-2" r="13" fill={f.p} />
          <circle cx="38" cy="-2" r="13" fill={f.p} />
          <circle cx="0" cy="-2" r="21" fill="#F5C396" />
          <path d="M-21-8c2-16 40-16 42 0-10-8-32-8-42 0z" fill="#292524" />
          <circle cx="-6" cy="-4" r="3" fill="#1C1917" />
          <circle cx="7" cy="-4" r="3" fill="#1C1917" />
          <path d="M-8 5h16c0 8-4 11-8 11s-8-3-8-11z" fill="#991B1B" />
        </g>
      ))}
      <text x="88" y="34" fill="#EA580C" fontSize="18" fontWeight="900">YAY!</text>
    </svg>
  ),

  balance: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Balance beam */}
      <rect x="26" y="142" width="188" height="14" rx="5" fill="#65A30D" />
      <rect x="64" y="156" width="12" height="18" fill="#3F6212" />
      <rect x="164" y="156" width="12" height="18" fill="#3F6212" />
      {/* Character walking carefully on beam with arms out wide & books on head */}
      <g transform="translate(120 92)">
        <path d="M-20 12h-54" stroke="#16A34A" strokeWidth="11" strokeLinecap="round" />
        <path d="M20 12h54" stroke="#16A34A" strokeWidth="11" strokeLinecap="round" />
        <circle cx="-78" cy="12" r="8" fill="#F5C396" />
        <circle cx="78" cy="12" r="8" fill="#F5C396" />
        <path d="M-16 48l4-40h24l4 40z" fill="#16A34A" />
        <circle cx="0" cy="-12" r="22" fill="#F5C396" />
        <path d="M-22-18c2-18 42-18 44 0-10-8-34-8-44 0z" fill="#292524" />
        <circle cx="-7" cy="-12" r="3" fill="#1C1917" />
        <circle cx="7" cy="-12" r="3" fill="#1C1917" />
        <line x1="-6" y1="0" x2="6" y2="0" stroke="#1C1917" strokeWidth="2.5" strokeLinecap="round" />
        {/* Stack of books balanced flat on head */}
        <rect x="-24" y="-44" width="48" height="12" rx="3" fill="#3B82F6" />
        <rect x="-20" y="-56" width="40" height="12" rx="3" fill="#F43F5E" />
      </g>
    </svg>
  ),

  hurry: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Big ringing alarm clock */}
      <g transform="translate(174 52)">
        <circle cx="0" cy="0" r="28" fill="#FFFFFF" stroke="#E11D48" strokeWidth="6" />
        <circle cx="-22" cy="-22" r="9" fill="#E11D48" />
        <circle cx="22" cy="-22" r="9" fill="#E11D48" />
        <line x1="0" y1="0" x2="0" y2="-14" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="0" y1="0" x2="11" y2="4" stroke="#E11D48" strokeWidth="3.5" strokeLinecap="round" />
      </g>
      {/* Person running fast checking wristwatch */}
      <g transform="translate(96 98) rotate(14)">
        <path d="M-12 24l-26 26" stroke="#1E293B" strokeWidth="12" strokeLinecap="round" />
        <path d="M12 24l24 22" stroke="#1E293B" strokeWidth="12" strokeLinecap="round" />
        <path d="M-18-12h36l-6 40h-24z" fill="#E11D48" />
        <circle cx="0" cy="-32" r="22" fill="#F5C396" />
        <path d="M-22-36c2-18 42-18 44 0-10-8-34-8-44 0z" fill="#292524" />
        <circle cx="8" cy="-32" r="3.5" fill="#1C1917" />
        <ellipse cx="4" cy="-20" rx="5" ry="6" fill="#991B1B" />
        <path d="M18-4l24-12" stroke="#E11D48" strokeWidth="10" strokeLinecap="round" />
        <rect x="34" y="-22" width="12" height="10" rx="2" fill="#FACC15" />
      </g>
      {/* Motion lines */}
      <g stroke="#E11D48" strokeWidth="3.5" strokeLinecap="round" opacity="0.6">
        <line x1="16" y1="78" x2="48" y2="78" />
        <line x1="22" y1="104" x2="54" y2="104" />
      </g>
    </svg>
  ),
};
