/** Pure SVG timeline visual for Living English — loads zero Three.js bytes. */
export function HeroSculptureSvg() {
  return (
    <div className="w-full aspect-[4/3] rounded-[6px] border border-[var(--hd-rule)] bg-[var(--nb-paper-muted)] flex items-center justify-center p-4 sm:p-6">
      <svg
        viewBox="0 0 460 280"
        className="w-full h-auto max-w-[440px]"
        role="img"
        aria-label="Timeline blocks showing walked (past), is walking (now), and will walk (future)"
      >
        {/* Clean straight timeline rail positioned BELOW all signs */}
        <line x1="48" y1="214" x2="412" y2="214" stroke="#16243E" strokeWidth="4" strokeLinecap="round" />
        <line x1="94" y1="168" x2="94" y2="214" stroke="#4A463F" strokeWidth="2.5" />
        <line x1="230" y1="138" x2="230" y2="214" stroke="#1D4ED8" strokeWidth="3" />
        <line x1="366" y1="168" x2="366" y2="214" stroke="#4A463F" strokeWidth="2.5" />
        <circle cx="94" cy="214" r="6" fill="#4A463F" />
        <circle cx="230" cy="214" r="8" fill="#1D4ED8" />
        <circle cx="366" cy="214" r="6" fill="#4A463F" />

        {/* PAST */}
        <g transform="translate(26 106)">
          <rect width="136" height="66" rx="4" fill="#FFFBF3" stroke="#16243E" strokeWidth="2" />
          <text x="68" y="25" textAnchor="middle" fill="#4A463F" fontSize="12" fontWeight="700">PAST</text>
          <text x="68" y="49" textAnchor="middle" fill="#16243E" fontSize="19" fontWeight="800">walked</text>
        </g>

        {/* NOW */}
        <g transform="translate(154 68)">
          <rect width="152" height="72" rx="4" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="2" />
          <text x="76" y="27" textAnchor="middle" fill="#E0E7FF" fontSize="12" fontWeight="700">NOW</text>
          <text x="76" y="53" textAnchor="middle" fill="#FFFFFF" fontSize="20" fontWeight="800">is walking</text>
        </g>

        {/* FUTURE */}
        <g transform="translate(298 106)">
          <rect width="136" height="66" rx="4" fill="#FFFBF3" stroke="#16243E" strokeWidth="2" />
          <text x="68" y="25" textAnchor="middle" fill="#4A463F" fontSize="12" fontWeight="700">FUTURE</text>
          <text x="68" y="49" textAnchor="middle" fill="#16243E" fontSize="19" fontWeight="800">will walk</text>
        </g>
      </svg>
    </div>
  );
}
