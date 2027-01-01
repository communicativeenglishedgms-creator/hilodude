interface BranchingRouteIllustrationProps {
  completedCount: number;
  totalCount: number;
  recommendedTitle: string;
}

/**
 * Illustrated branching conversation map showing how each Real-Life Talk
 * progresses from greeting into polite/direct branches and outcome.
 */
export function BranchingRouteIllustration({
  completedCount,
  totalCount,
  recommendedTitle,
}: BranchingRouteIllustrationProps) {
  return (
    <div className="rounded-[6px] border border-[var(--hd-rule)] bg-[#F2DFB6]/50 dark:bg-[#23201B] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <p className="text-xs font-bold font-mono-num text-[var(--nb-ink-soft)]">
          CONVERSATION ROUTE MAP
        </p>
        <p className="text-xs font-bold font-mono-num text-[var(--nb-ink)]">
          {completedCount} / {totalCount} stops completed
        </p>
      </div>

      <svg
        viewBox="0 0 760 156"
        className="w-full h-auto block"
        role="img"
        aria-label="Branching conversation diagram showing Entry, Greeting, two possible reply branches (Polite request or Direct question), Follow-up, and Real-life outcome."
      >
        {/* Connecting paths */}
        <line x1="112" y1="78" x2="188" y2="78" stroke="#16243E" strokeWidth="3" />
        <path d="M294 78 C332 78 332 38 370 38" fill="none" stroke="#1D4ED8" strokeWidth="3" />
        <path d="M294 78 C332 78 332 118 370 118" fill="none" stroke="#C83A28" strokeWidth="3" strokeDasharray="6 4" />
        <path d="M518 38 C556 38 556 78 594 78" fill="none" stroke="#2F6B4F" strokeWidth="3" />
        <path d="M518 118 C556 118 556 78 594 78" fill="none" stroke="#8A7E6B" strokeWidth="3" strokeDasharray="6 4" />

        {/* Node 1: Entry */}
        <rect x="14" y="54" width="98" height="48" rx="4" fill="#FFFBF3" stroke="#16243E" strokeWidth="2.5" />
        <text x="63" y="75" textAnchor="middle" fill="#16243E" fontSize="11" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
          1. Enter
        </text>
        <text x="63" y="90" textAnchor="middle" fill="#5A5346" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
          Place
        </text>

        {/* Node 2: Greeting */}
        <rect x="188" y="54" width="106" height="48" rx="4" fill="#16243E" />
        <text x="241" y="75" textAnchor="middle" fill="#FFFBF3" fontSize="11" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
          2. Listen
        </text>
        <text x="241" y="90" textAnchor="middle" fill="#F2DFB6" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
          Normal / 0.78×
        </text>

        {/* Branch A: Polite path */}
        <rect x="370" y="14" width="148" height="48" rx="4" fill="#1D4ED8" />
        <text x="444" y="35" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
          Branch A: Clear &amp; polite
        </text>
        <text x="444" y="50" textAnchor="middle" fill="#DBEAFE" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
          Moves smoothly
        </text>

        {/* Branch B: Clarify / retry */}
        <rect x="370" y="94" width="148" height="48" rx="4" fill="#FFFBF3" stroke="#C83A28" strokeWidth="2.5" />
        <text x="444" y="115" textAnchor="middle" fill="#16243E" fontSize="11" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
          Branch B: Short / unclear
        </text>
        <text x="444" y="130" textAnchor="middle" fill="#C83A28" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
          Guided follow-up
        </text>

        {/* Outcome */}
        <rect x="594" y="54" width="152" height="48" rx="4" fill="#2F6B4F" />
        <text x="670" y="75" textAnchor="middle" fill="#FFFBF3" fontSize="11" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
          Outcome &amp; review
        </text>
        <text x="670" y="90" textAnchor="middle" fill="#D1FAE5" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
          Next: {recommendedTitle.slice(0, 14)}
        </text>
      </svg>
    </div>
  );
}
