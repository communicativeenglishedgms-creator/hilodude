export interface SkillNode {
  id: string;
  label: string;
  /** Real saved score 0–100, or null when not yet practised (NEVER invented). */
  value: number | null;
  detail: string;
}

interface SkillMapSvgProps {
  nodes: SkillNode[];
  nextStep: string;
}

/**
 * Original SVG Skill Map plotting only real saved student data.
 * Shows honest empty bars when a skill has not been practised yet.
 */
export function SkillMapSvg({ nodes, nextStep }: SkillMapSvgProps) {
  const anyRealData = nodes.some((n) => typeof n.value === 'number' && n.value > 0);
  const strongest = nodes
    .filter((n): n is SkillNode & { value: number } => typeof n.value === 'number' && n.value > 0)
    .sort((a, b) => b.value - a.value)[0];
  const weakest = nodes
    .filter((n): n is SkillNode & { value: number } => typeof n.value === 'number' && n.value > 0)
    .sort((a, b) => a.value - b.value)[0];

  return (
    <section
      aria-labelledby="skill-map-title"
      className="nb-surface border border-[var(--hd-rule)] p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold font-mono-num text-[var(--nb-ink-soft)]">
            SKILL MAP (SAVED DATA ONLY)
          </p>
          <h2 id="skill-map-title" className="font-display font-bold text-2xl text-[var(--nb-ink)]">
            Your speaking and study profile
          </h2>
        </div>
        <span className="text-xs font-bold px-2.5 py-1 rounded-[4px] bg-[var(--nb-paper-muted)] border border-[var(--hd-rule)] text-[var(--nb-ink)]">
          {anyRealData ? 'Live from saved work' : 'No saved scores yet'}
        </span>
      </div>

      {/* Horizontal editorial SVG bar map */}
      <div className="rounded-[6px] border border-[var(--hd-rule)] bg-[#F6F0E4] dark:bg-[#1E222A] p-3 sm:p-4 overflow-x-auto">
        <svg
          viewBox={`0 0 720 ${Math.max(120, nodes.length * 46 + 24)}`}
          className="w-full min-w-[320px] h-auto block"
          role="img"
          aria-label="Horizontal skill map showing saved performance across core English skills."
        >
          {nodes.map((node, i) => {
            const y = 18 + i * 46;
            const hasVal = typeof node.value === 'number' && node.value > 0;
            const clamped = hasVal ? Math.max(0, Math.min(100, node.value!)) : 0;
            const barW = Math.round((clamped / 100) * 380);
            const barColor = clamped >= 75 ? '#2F6B4F' : clamped >= 50 ? '#1D4ED8' : '#C83A28';

            return (
              <g key={node.id}>
                <text
                  x="12"
                  y={y + 18}
                  fill="#16243E"
                  fontSize="13"
                  fontWeight="700"
                  fontFamily="Bricolage Grotesque, sans-serif"
                >
                  {node.label}
                </text>
                <text
                  x="12"
                  y={y + 33}
                  fill="#5E5649"
                  fontSize="10"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {node.detail}
                </text>

                {/* Track */}
                <rect x="210" y={y + 7} width="380" height="20" rx="3" fill="#E6DAC2" stroke="#16243E" strokeWidth="1.5" />
                {hasVal ? (
                  <rect x="210" y={y + 7} width={barW} height="20" rx="2" fill={barColor} />
                ) : (
                  <line x1="218" y1={y + 17} x2="290" y2={y + 17} stroke="#8A7E6B" strokeWidth="2" strokeDasharray="5 5" />
                )}

                <text
                  x="604"
                  y={y + 22}
                  fill="#16243E"
                  fontSize="12"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {hasVal ? `${Math.round(clamped)}%` : 'Not practised'}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
        <div className="rounded-[6px] bg-[var(--nb-paper)] border border-[var(--hd-rule)] p-3.5">
          <p className="text-xs font-bold text-[#2F6B4F] dark:text-[#79C7A1]">Strongest area</p>
          <p className="font-display font-bold text-base text-[var(--nb-ink)] mt-0.5">
            {strongest ? `${strongest.label} (${Math.round(strongest.value)}%)` : 'Not enough data yet'}
          </p>
        </div>
        <div className="rounded-[6px] bg-[var(--nb-paper)] border border-[var(--hd-rule)] p-3.5">
          <p className="text-xs font-bold text-[#C83A28] dark:text-[#EC6956]">Needs focus</p>
          <p className="font-display font-bold text-base text-[var(--nb-ink)] mt-0.5">
            {weakest && weakest.id !== strongest?.id
              ? `${weakest.label} (${Math.round(weakest.value)}%)`
              : 'Complete more sessions to compare'}
          </p>
        </div>
        <div className="rounded-[6px] bg-[var(--nb-paper)] border border-[var(--hd-rule)] p-3.5">
          <p className="text-xs font-bold text-[#1D4ED8] dark:text-[#7FB6D9]">Recommended next step</p>
          <p className="font-bold text-sm text-[var(--nb-ink)] mt-0.5">{nextStep}</p>
        </div>
      </div>
    </section>
  );
}
