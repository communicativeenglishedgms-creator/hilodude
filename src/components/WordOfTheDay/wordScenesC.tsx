import type { ReactNode } from 'react';

/**
 * Chunk C (16 scenes): Qualities & Everyday Objects
 * Original flat-shaded SVG illustrations for HILO DUDE Word of the Day.
 */
export const WORD_SCENES_C: Record<string, () => ReactNode> = {
  fragile: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Delicate glass goblet with crack warning */}
      <g transform="translate(120 90)">
        <path d="M-34-54h68l-6 42c-3 22-18 32-28 32s-25-10-28-32z" fill="#BAE6FD" fillOpacity="0.65" stroke="#0284C7" strokeWidth="4" />
        <rect x="-5" y="20" width="10" height="40" fill="#7DD3FC" stroke="#0284C7" strokeWidth="3" />
        <ellipse cx="0" cy="62" rx="28" ry="8" fill="#BAE6FD" stroke="#0284C7" strokeWidth="3.5" />
        {/* Hairline zig-zag crack */}
        <path d="M-8-52l6 18-10 12 8 18" fill="none" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {/* Glass shine */}
        <path d="M-20-40v24" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
      </g>
      {/* Gentle hands hovering carefully underneath */}
      <path d="M46 138c14 14 34 18 52 10" fill="none" stroke="#F5C396" strokeWidth="14" strokeLinecap="round" />
      <path d="M194 138c-14 14-34 18-52 10" fill="none" stroke="#F5C396" strokeWidth="14" strokeLinecap="round" />
    </svg>
  ),

  crowded: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Many overlapping colorful people packed tightly */}
      {[
        { x: 34, y: 84, s: '#EF4444', h: '#1C1917' },
        { x: 76, y: 78, s: '#3B82F6', h: '#451A03' },
        { x: 120, y: 82, s: '#10B981', h: '#292524' },
        { x: 164, y: 78, s: '#F59E0B', h: '#1E293B' },
        { x: 206, y: 84, s: '#8B5CF6', h: '#3F2718' },
        { x: 54, y: 118, s: '#EC4899', h: '#292524' },
        { x: 98, y: 122, s: '#06B6D4', h: '#1C1917' },
        { x: 142, y: 122, s: '#84CC16', h: '#451A03' },
        { x: 186, y: 118, s: '#F97316', h: '#1E293B' },
      ].map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y})`}>
          <path d="M-24 62c2-26 10-36 24-36s22 10 24 36z" fill={p.s} />
          <circle cx="0" cy="-6" r="19" fill={i % 2 === 0 ? '#F5C396' : '#DDA172'} />
          <path d="M-19-12c2-14 36-14 38 0-8-8-30-8-38 0z" fill={p.h} />
          <circle cx="-6" cy="-5" r="2.2" fill="#1C1917" />
          <circle cx="6" cy="-5" r="2.2" fill="#1C1917" />
        </g>
      ))}
    </svg>
  ),

  cozy: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Warm lamp glow */}
      <circle cx="176" cy="54" r="48" fill="#FDE047" opacity="0.35" />
      <rect x="172" y="64" width="8" height="84" fill="#78350F" />
      <polygon points="154,68 198,68 188,36 164,36" fill="#F59E0B" />
      {/* Soft armchair & blanket */}
      <rect x="38" y="68" width="106" height="80" rx="22" fill="#EA580C" />
      <rect x="28" y="102" width="126" height="52" rx="18" fill="#C2410C" />
      {/* Cozy wrapped pillow & steaming mug */}
      <rect x="58" y="88" width="44" height="36" rx="10" fill="#FDE68A" transform="rotate(-8 58 88)" />
      {/* Warm mug */}
      <rect x="108" y="104" width="26" height="24" rx="5" fill="#FFFFFF" stroke="#9A3412" strokeWidth="3" />
      <path d="M134 110c8 0 8 12 0 12" fill="none" stroke="#9A3412" strokeWidth="3" />
      <path d="M116 96q-4-8 2-14M126 96q-4-8 2-14" fill="none" stroke="#FB923C" strokeWidth="2.5" strokeLinecap="round" />
      {/* Sleeping curled cat on blanket */}
      <ellipse cx="92" cy="134" rx="26" ry="12" fill="#FDBA74" />
    </svg>
  ),

  delicious: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Big warm plate */}
      <ellipse cx="120" cy="128" rx="88" ry="30" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="5" />
      <ellipse cx="120" cy="126" rx="64" ry="20" fill="#FDE68A" opacity="0.4" />
      {/* Yummy fluffy pancakes / food stack with butter & berry */}
      <ellipse cx="120" cy="118" rx="50" ry="16" fill="#D97706" />
      <ellipse cx="120" cy="104" rx="48" ry="15" fill="#F59E0B" />
      <ellipse cx="120" cy="90" rx="46" ry="14" fill="#FBBF24" />
      {/* Melting syrup drips */}
      <path d="M78 88c0 16 14 14 16 26 2-12 18-10 22 4 4-14 20-10 24 6 4-16 18-14 18-32z" fill="#78350F" opacity="0.88" />
      <rect x="108" y="76" width="24" height="12" rx="4" fill="#FEF08A" />
      <circle cx="120" cy="68" r="9" fill="#E11D48" />
      {/* Warm tasty aroma curls */}
      <path d="M74 60q-8-14 4-24M120 48q-8-14 4-24M164 60q-8-14 4-24" fill="none" stroke="#F43F5E" strokeWidth="3.5" strokeLinecap="round" opacity="0.7" />
    </svg>
  ),

  giant: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Ground */}
      <rect x="0" y="152" width="240" height="28" fill="#86EFAC" />
      {/* Huge giant tree filling height */}
      <rect x="78" y="84" width="38" height="72" rx="6" fill="#78350F" />
      <circle cx="96" cy="54" r="56" fill="#16A34A" />
      <circle cx="56" cy="70" r="36" fill="#15803D" />
      <circle cx="136" cy="70" r="38" fill="#22C55E" />
      {/* Tiny person standing right beside it for clear scale */}
      <g transform="translate(182 140)">
        <rect x="-5" y="0" width="10" height="14" rx="2" fill="#2563EB" />
        <circle cx="0" cy="-6" r="6" fill="#F5C396" />
      </g>
    </svg>
  ),

  tiny: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Big magnifying glass magnifying one tiny ant */}
      <ellipse cx="120" cy="148" rx="88" ry="12" fill="#FDE68A" opacity="0.7" />
      <g transform="translate(120 92)">
        <line x1="34" y1="34" x2="72" y2="72" stroke="#78350F" strokeWidth="14" strokeLinecap="round" />
        <circle cx="0" cy="0" r="52" fill="#E0F2FE" fillOpacity="0.6" stroke="#334155" strokeWidth="7" />
        {/* Tiny ant holding sugar crumb */}
        <g transform="translate(0 8)">
          <ellipse cx="-14" cy="0" rx="8" ry="6" fill="#1C1917" />
          <ellipse cx="0" cy="-2" rx="6" ry="5" fill="#1C1917" />
          <circle cx="12" cy="-5" r="6" fill="#1C1917" />
          <line x1="16" y1="-10" x2="22" y2="-16" stroke="#1C1917" strokeWidth="2" />
          <line x1="-12" y1="4" x2="-18" y2="14" stroke="#1C1917" strokeWidth="2.5" />
          <line x1="0" y1="3" x2="-2" y2="14" stroke="#1C1917" strokeWidth="2.5" />
          <line x1="8" y1="2" x2="14" y2="14" stroke="#1C1917" strokeWidth="2.5" />
          {/* Tiny white sugar cube */}
          <rect x="4" y="-22" width="12" height="12" rx="2" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
        </g>
      </g>
    </svg>
  ),

  bright: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Radiant blazing golden sun */}
      <circle cx="120" cy="90" r="76" fill="#FEF08A" opacity="0.55" />
      <g stroke="#F59E0B" strokeWidth="7" strokeLinecap="round">
        <line x1="120" y1="14" x2="120" y2="34" />
        <line x1="120" y1="146" x2="120" y2="166" />
        <line x1="44" y1="90" x2="64" y2="90" />
        <line x1="176" y1="90" x2="196" y2="90" />
        <line x1="66" y1="36" x2="80" y2="50" />
        <line x1="160" y1="130" x2="174" y2="144" />
        <line x1="174" y1="36" x2="160" y2="50" />
        <line x1="80" y1="130" x2="66" y2="144" />
      </g>
      <circle cx="120" cy="90" r="42" fill="#FACC15" stroke="#F59E0B" strokeWidth="4" />
      <circle cx="106" cy="84" r="5" fill="#78350F" />
      <circle cx="134" cy="84" r="5" fill="#78350F" />
      <path d="M106 100q14 12 28 0" fill="none" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
    </svg>
  ),

  foggy: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Distant pine trees faded behind thick fog bands */}
      <polygon points="48,118 70,56 92,118" fill="#64748B" opacity="0.45" />
      <polygon points="108,124 134,42 160,124" fill="#475569" opacity="0.5" />
      <polygon points="168,118 192,62 216,118" fill="#64748B" opacity="0.4" />
      {/* Thick swirling white mist layers */}
      <rect x="0" y="88" width="240" height="18" rx="9" fill="#FFFFFF" opacity="0.72" />
      <rect x="18" y="114" width="222" height="20" rx="10" fill="#F8FAFC" opacity="0.85" />
      <rect x="0" y="140" width="206" height="22" rx="11" fill="#FFFFFF" opacity="0.92" />
      <rect x="28" y="64" width="144" height="14" rx="7" fill="#FFFFFF" opacity="0.65" />
    </svg>
  ),

  slippery: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Glossy wet puddle floor */}
      <ellipse cx="120" cy="144" rx="92" ry="20" fill="#38BDF8" opacity="0.55" />
      <path d="M56 144h36M148 148h28" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
      {/* Yellow caution wet-floor triangle sign */}
      <g transform="translate(120 82)">
        <polygon points="0,-54 54,48 -54,48" fill="#FACC15" stroke="#CA8A04" strokeWidth="5" strokeLinejoin="round" />
        {/* Little slipping figure icon */}
        <circle cx="0" cy="-16" r="7" fill="#1C1917" />
        <path d="M-2-8l8 20-20 12" fill="none" stroke="#1C1917" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M4 12l16 14" stroke="#1C1917" strokeWidth="5" strokeLinecap="round" />
        <path d="M-2-4l-14-10" stroke="#1C1917" strokeWidth="4.5" strokeLinecap="round" />
      </g>
    </svg>
  ),

  heavy: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Heavy barbell / giant steel weight crushing down ground */}
      <ellipse cx="120" cy="154" rx="86" ry="12" fill="#475569" opacity="0.3" />
      <g transform="translate(120 102)">
        <path d="M-40-26a40 40 0 0 1 80 0" fill="none" stroke="#334155" strokeWidth="14" strokeLinecap="round" />
        <path d="M-48-16h96l14 68H-62z" fill="#334155" stroke="#0F172A" strokeWidth="4" strokeLinejoin="round" />
        <text x="0" y="28" textAnchor="middle" fill="#F8FAFC" fontSize="24" fontWeight="900">100 kg</text>
      </g>
      {/* Impact cracks on ground */}
      <path d="M42 152l-18 8M198 152l18 8M62 156l-10 12M178 156l10 12" stroke="#64748B" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  ),

  empty: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Big transparent empty cookie jar */}
      <ellipse cx="120" cy="154" rx="64" ry="12" fill="#C4B5FD" opacity="0.45" />
      <rect x="74" y="56" width="92" height="96" rx="22" fill="#FFFFFF" fillOpacity="0.65" stroke="#6D28D9" strokeWidth="5" />
      <rect x="82" y="34" width="76" height="22" rx="8" fill="#8B5CF6" />
      <rect x="106" y="22" width="28" height="14" rx="6" fill="#6D28D9" />
      {/* Glass shine */}
      <path d="M90 74v60" stroke="#DDD6FE" strokeWidth="7" strokeLinecap="round" />
      {/* Two lonely crumbs */}
      <circle cx="108" cy="140" r="3" fill="#B45309" opacity="0.5" />
      <circle cx="126" cy="142" r="2" fill="#B45309" opacity="0.5" />
      {/* Hollow zero feel */}
      <text x="120" y="112" textAnchor="middle" fill="#8B5CF6" fontSize="18" fontWeight="800" opacity="0.5">0</text>
    </svg>
  ),

  sparkle: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Giant gleaming gem diamond with twinkling stars */}
      <polygon points="120,148 56,82 82,46 158,46 184,82" fill="#38BDF8" stroke="#0284C7" strokeWidth="4" strokeLinejoin="round" />
      <polygon points="120,148 92,82 148,82" fill="#7DD3FC" />
      <polygon points="82,46 92,82 120,46" fill="#BAE6FD" />
      <polygon points="158,46 148,82 120,46" fill="#0EA5E9" />
      {/* Sharp 4-point sparkles */}
      <path d="M50 38l6 14 14 6-14 6-6 14-6-14-14-6 14-6z" fill="#FACC15" />
      <path d="M188 26l5 12 12 5-12 5-5 12-5-12-12-5 12-5z" fill="#FDE047" />
      <path d="M196 120l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#FFFFFF" stroke="#38BDF8" strokeWidth="2" />
    </svg>
  ),

  noisy: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Red megaphone blasting jagged loud waves */}
      <g transform="translate(86 96) rotate(-12)">
        <polygon points="-32,-16 32,-44 32,44 -32,16" fill="#EF4444" stroke="#991B1B" strokeWidth="4" strokeLinejoin="round" />
        <rect x="-48" y="-12" width="18" height="24" rx="5" fill="#334155" />
        <rect x="-24" y="16" width="12" height="32" rx="4" fill="#334155" transform="rotate(14 -24 16)" />
        <ellipse cx="32" cy="0" rx="10" ry="44" fill="#FCA5A5" stroke="#991B1B" strokeWidth="4" />
      </g>
      {/* Loud sound bolts */}
      <g stroke="#DC2626" strokeWidth="5" strokeLinecap="round" fill="none">
        <path d="M142 62l22-18 6 12 18-10" />
        <path d="M150 92l28-4 4 12 20-4" />
        <path d="M142 122l22 16 6-12 18 10" />
      </g>
    </svg>
  ),

  frozen: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Giant frosty blue ice cube with snowflake */}
      <ellipse cx="120" cy="154" rx="70" ry="12" fill="#7DD3FC" opacity="0.55" />
      <rect x="64" y="34" width="112" height="112" rx="18" fill="#BAE6FD" stroke="#0284C7" strokeWidth="5" />
      <rect x="78" y="48" width="84" height="84" rx="10" fill="#E0F2FE" opacity="0.7" />
      {/* Detailed snowflake */}
      <g stroke="#0284C7" strokeWidth="4" strokeLinecap="round" transform="translate(120 90)">
        <line x1="0" y1="-28" x2="0" y2="28" />
        <line x1="-24" y1="-14" x2="24" y2="14" />
        <line x1="24" y1="-14" x2="-24" y2="14" />
        <circle cx="0" cy="0" r="6" fill="#38BDF8" />
      </g>
      {/* Icicles hanging on top rim */}
      <polygon points="82,34 90,54 98,34" fill="#FFFFFF" />
      <polygon points="140,34 148,58 156,34" fill="#FFFFFF" />
    </svg>
  ),

  sharp: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Freshly sharpened bright pencil */}
      <g transform="translate(120 94) rotate(-32)">
        <rect x="-74" y="-18" width="114" height="36" rx="4" fill="#FACC15" stroke="#CA8A04" strokeWidth="3" />
        <line x1="-74" y1="-6" x2="40" y2="-6" stroke="#EAB308" strokeWidth="3" />
        <line x1="-74" y1="6" x2="40" y2="6" stroke="#EAB308" strokeWidth="3" />
        {/* Pink eraser & metal band */}
        <rect x="-92" y="-18" width="18" height="36" rx="6" fill="#F472B6" />
        <rect x="-76" y="-18" width="12" height="36" fill="#94A3B8" />
        {/* Sharp cone tip */}
        <polygon points="40,-18 86,0 40,18" fill="#FDE68A" stroke="#CA8A04" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="68,-7 86,0 68,7" fill="#1E293B" />
      </g>
      {/* Spark glint right at the sharp tip */}
      <path d="M188 46l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#10B981" />
    </svg>
  ),

  smooth: () => (
    <svg viewBox="0 0 240 180" className="w-full h-full" aria-hidden="true">
      {/* Calm flat silky river water & smooth polished pebble */}
      <rect x="0" y="106" width="240" height="74" fill="#6EE7B7" opacity="0.45" />
      <g stroke="#059669" strokeWidth="3" strokeLinecap="round" opacity="0.45">
        <line x1="22" y1="138" x2="94" y2="138" />
        <line x1="142" y1="150" x2="212" y2="150" />
      </g>
      {/* Stacked smooth polished zen river stones */}
      <ellipse cx="120" cy="128" rx="62" ry="20" fill="#334155" />
      <path d="M78 122a42 12 0 0 1 68-4" fill="none" stroke="#94A3B8" strokeWidth="5" strokeLinecap="round" opacity="0.7" />
      <ellipse cx="120" cy="96" rx="44" ry="16" fill="#475569" />
      <path d="M90 91a30 9 0 0 1 48-3" fill="none" stroke="#CBD5E1" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
      <ellipse cx="120" cy="70" rx="28" ry="12" fill="#64748B" />
      <path d="M104 66a16 5 0 0 1 28-2" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.85" />
    </svg>
  ),
};
