import type {
  BreakAndFixItem,
  PolitenessLevel,
  PrepositionKey,
  TimeTense,
  WhoDidWhatPair,
} from './livingEnglishData';

/**
 * Unified ink-and-paper architectural illustration suite for Living English.
 * Single cobalt accent (#1D4ED8), calm matte paper neutrals, consistent line weight,
 * compositor-only transitions, full dark-mode and reduced-motion support.
 */

const ACCENT = '#1D4ED8';
const INK = '#182230';

/* -------------------- 01. TIME SLIDER — COHERENT PARK / BUS / READING SCENE -------------------- */
export function TimeSliderScene({
  tense,
  scenarioId,
  reducedMotion = false,
}: {
  tense: TimeTense;
  scenarioId: string;
  reducedMotion?: boolean;
}) {
  const isPast = tense === 'past';
  const isNow = tense === 'now';
  const isFuture = tense === 'future';

  // Actor travels along continuous path: Past (left completed) -> Now (center active) -> Future (right upcoming)
  const actorX = isPast ? 132 : isNow ? 268 : 408;
  const sunX = isPast ? 104 : isNow ? 268 : 428;
  const sunY = isPast ? 72 : isNow ? 48 : 74;
  const move = reducedMotion ? '' : 'transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]';
  const fade = reducedMotion ? '' : 'transition-opacity duration-300';

  const skyClass = isPast
    ? 'bg-[#F3EFE6] dark:bg-[#181B22]'
    : isNow
      ? 'bg-[#F1F5FB] dark:bg-[#111927]'
      : 'bg-[#EEF2F7] dark:bg-[#101826]';

  // Consistent character: Asha (park), Karthik (bus), Meena (reading)
  const renderSubject = () => {
    if (scenarioId === 'catch-bus') {
      return (
        <g transform="translate(-44 -52)">
          <ellipse cx="44" cy="52" rx="40" ry="4" fill={ACCENT} opacity={isFuture ? 0.08 : 0.16} />
          <rect
            x="0"
            y="4"
            width="88"
            height="40"
            rx="7"
            fill={isFuture ? 'none' : '#FFFFFF'}
            className="dark:fill-slate-900"
            stroke={isFuture ? ACCENT : INK}
            strokeWidth="2"
            strokeDasharray={isFuture ? '6 4' : 'none'}
          />
          <rect x="0" y="30" width="88" height="14" rx="4" fill={isFuture ? 'none' : ACCENT} opacity={isFuture ? 0 : 0.12} />
          <rect x="10" y="12" width="17" height="13" rx="2" fill={ACCENT} opacity={isFuture ? 0.2 : 0.8} />
          <rect x="33" y="12" width="17" height="13" rx="2" fill={ACCENT} opacity={isFuture ? 0.2 : 0.8} />
          <rect x="56" y="12" width="18" height="13" rx="2" fill={ACCENT} opacity={isFuture ? 0.2 : 0.8} />
          <circle cx="20" cy="44" r="7" fill="#FFFFFF" className="dark:fill-slate-900" stroke={isFuture ? ACCENT : INK} strokeWidth="2" />
          <circle cx="68" cy="44" r="7" fill="#FFFFFF" className="dark:fill-slate-900" stroke={isFuture ? ACCENT : INK} strokeWidth="2" />
          {isNow && (
            <g stroke={ACCENT} strokeWidth="2" strokeLinecap="round" opacity="0.65">
              <line x1="-18" y1="20" x2="-6" y2="20" />
              <line x1="-24" y1="28" x2="-9" y2="28" />
            </g>
          )}
        </g>
      );
    }

    if (scenarioId === 'read-book') {
      return (
        <g transform="translate(0 -66)">
          <ellipse cx="0" cy="66" rx="20" ry="3.5" fill={ACCENT} opacity="0.16" />
          {/* Meena consistent silhouette */}
          <circle cx="0" cy="10" r="10" fill={isFuture ? 'none' : '#EBC9AC'} stroke={isFuture ? ACCENT : INK} strokeWidth="2" strokeDasharray={isFuture ? '4 3' : 'none'} />
          <path d="M-10 8 C-10 -2 10 -2 10 8 C11 16 12 18 10 20" fill={isFuture ? 'none' : '#1E293B'} stroke={isFuture ? ACCENT : INK} strokeWidth="1.5" strokeDasharray={isFuture ? '3 2' : 'none'} />
          <path d="M-12 24 Q0 20 12 24 L14 48 H-14 Z" fill={isFuture ? 'none' : '#334155'} stroke={isFuture ? ACCENT : INK} strokeWidth="1.8" strokeDasharray={isFuture ? '4 3' : 'none'} />
          <line x1="-6" y1="48" x2="-7" y2="65" stroke={isFuture ? ACCENT : INK} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="6" y1="48" x2="7" y2="65" stroke={isFuture ? ACCENT : INK} strokeWidth="2.4" strokeLinecap="round" />
          {/* Open or closed book */}
          {isPast ? (
            <rect x="-12" y="28" width="24" height="16" rx="2" fill={ACCENT} stroke={INK} strokeWidth="1.6" />
          ) : (
            <g transform="translate(0 30)">
              <path d="M-16 0 Q-8 -4 0 2 Q8 -4 16 0 V14 Q8 10 0 15 Q-8 10 -16 14 Z" fill={isFuture ? 'none' : '#FFFFFF'} stroke={isFuture ? ACCENT : INK} strokeWidth="1.7" />
              <line x1="0" y1="2" x2="0" y2="15" stroke={isFuture ? ACCENT : INK} strokeWidth="1.5" />
            </g>
          )}
        </g>
      );
    }

    // Default signature character: Asha walking to the park
    const legPath = isNow
      ? 'M-5 44 L-15 64 M5 44 L15 64'
      : isPast
        ? 'M-5 44 L-5 64 M5 44 L5 64'
        : 'M-5 44 L-10 64 M5 44 L10 64';
    const armPath = isNow
      ? 'M-11 25 L-20 39 M11 25 L20 33'
      : 'M-11 25 L-15 41 M11 25 L15 41';

    return (
      <g transform="translate(0 -66)">
        {/* Contact shadow */}
        <ellipse cx="0" cy="66" rx="18" ry="3.8" fill={ACCENT} opacity={isFuture ? 0.08 : 0.18} />
        {/* Hair ponytail behind head */}
        <path
          d="M-8 10 Q-19 10 -17 24 Q-13 20 -9 16"
          fill={isFuture ? 'none' : '#1E293B'}
          stroke={isFuture ? ACCENT : INK}
          strokeWidth="1.6"
          strokeDasharray={isFuture ? '3 2' : 'none'}
        />
        {/* Head */}
        <circle
          cx="0"
          cy="10"
          r="10"
          fill={isFuture ? 'none' : '#EBC9AC'}
          stroke={isFuture ? ACCENT : INK}
          strokeWidth="2"
          strokeDasharray={isFuture ? '4 3' : 'none'}
        />
        {/* Hair cap */}
        <path
          d="M-10 9 A10 10 0 0 1 10 9 Q2 2 -10 9 Z"
          fill={isFuture ? 'none' : '#1E293B'}
        />
        {/* Arms */}
        <path d={armPath} stroke={isFuture ? ACCENT : INK} strokeWidth="2.2" strokeLinecap="round" />
        {/* Coat / dress */}
        <path
          d="M-10 22 Q0 18 10 22 L14 46 H-14 Z"
          fill={isFuture ? 'none' : ACCENT}
          stroke={isFuture ? ACCENT : INK}
          strokeWidth="1.9"
          strokeDasharray={isFuture ? '4 3' : 'none'}
        />
        {/* Collar detail */}
        {!isFuture && <path d="M-5 21 L0 26 L5 21" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />}
        {/* Legs */}
        <path d={legPath} stroke={isFuture ? ACCENT : INK} strokeWidth="2.6" strokeLinecap="round" />
        {/* Motion lines strictly in NOW */}
        {isNow && (
          <g stroke={ACCENT} strokeWidth="1.8" strokeLinecap="round" opacity="0.65">
            <line x1="-29" y1="30" x2="-19" y2="30" />
            <line x1="-34" y1="38" x2="-22" y2="38" />
          </g>
        )}
      </g>
    );
  };

  return (
    <div className={`relative w-full rounded-[18px] border border-slate-200 dark:border-slate-800 overflow-hidden ${skyClass} transition-colors duration-300`}>
      <svg
        viewBox="0 0 560 250"
        className="w-full h-auto block"
        role="img"
        aria-label={
          isPast
            ? `Past scene: ${scenarioId === 'walk-park' ? 'Asha' : scenarioId === 'catch-bus' ? 'Karthik' : 'Meena'} finished the action earlier.`
            : isNow
              ? `Present scene: ${scenarioId === 'walk-park' ? 'Asha' : scenarioId === 'catch-bus' ? 'Karthik' : 'Meena'} is doing the action right now.`
              : `Future scene: ${scenarioId === 'walk-park' ? 'Asha' : scenarioId === 'catch-bus' ? 'Karthik' : 'Meena'} will do the action ahead.`
        }
      >
        <defs>
          <pattern id="leParkGrid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="currentColor" strokeWidth="0.6" opacity="0.045" />
          </pattern>
        </defs>

        <rect width="560" height="250" fill="url(#leParkGrid)" className="text-slate-900 dark:text-slate-100" />

        {/* Far rolling hills (subtle architectural horizon depth) */}
        <path
          d="M 0 184 Q 140 132 290 166 Q 430 138 560 172 L 560 190 L 0 190 Z"
          fill="#E4E9E3"
          className="dark:fill-[#1A2332]"
          opacity="0.72"
        />

        {/* Subtle sky arc tracing past -> now -> future */}
        <path
          d="M 68 176 Q 280 18 492 176"
          fill="none"
          stroke={ACCENT}
          strokeWidth="1.25"
          strokeDasharray={isFuture ? '5 6' : 'none'}
          opacity={isPast ? 0.2 : 0.35}
        />

        {/* Sun / Time marker gliding cleanly along the sky arc */}
        <g style={{ transform: `translate(${sunX}px, ${sunY}px)` }} className={move}>
          <circle cx="0" cy="0" r="24" fill={isPast ? '#DFD4BF' : isNow ? '#BFDBFE' : '#DBEAFE'} opacity="0.65" />
          <circle cx="0" cy="0" r="12" fill={isPast ? '#A17C4C' : isNow ? ACCENT : '#60A5FA'} />
          {isPast && (
            <g stroke="#FAF8F5" strokeWidth="1.6" strokeLinecap="round">
              <line x1="0" y1="0" x2="0" y2="-6" />
              <line x1="0" y1="0" x2="-4" y2="2" />
            </g>
          )}
        </g>

        {/* Ground plane & stone walking path */}
        <rect x="0" y="186" width="560" height="64" fill="#EAE7DF" className="dark:fill-[#131923]" />
        <line x1="0" y1="186" x2="560" y2="186" stroke="currentColor" strokeWidth="1.5" className="text-slate-300 dark:text-slate-700" />

        {/* Past landmark: Park gate / bench */}
        <g transform="translate(56 130)" opacity={isPast ? 1 : 0.42} className={fade}>
          <rect x="0" y="20" width="50" height="36" fill="none" stroke="currentColor" strokeWidth="1.7" className="text-slate-700 dark:text-slate-300" />
          <path d="M-6 20 L25 0 L56 20" fill="none" stroke="currentColor" strokeWidth="1.7" className="text-slate-700 dark:text-slate-300" />
          <line x1="16" y1="36" x2="34" y2="36" stroke="currentColor" strokeWidth="1.5" className="text-slate-500" />
        </g>

        {/* Park trees (consistent layered paper circles) */}
        <g transform="translate(216 112)" opacity={isNow ? 0.95 : 0.55} className={fade}>
          <line x1="0" y1="28" x2="0" y2="74" stroke="currentColor" strokeWidth="2.8" className="text-slate-700 dark:text-slate-300" />
          <circle cx="0" cy="18" r="22" fill="#D5E0D7" className="dark:fill-[#1E2E2B]" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="-6" cy="12" r="9" fill="#FFFFFF" opacity="0.22" />
        </g>
        <g transform="translate(332 126)" opacity={isNow ? 0.85 : 0.5} className={fade}>
          <line x1="0" y1="22" x2="0" y2="60" stroke="currentColor" strokeWidth="2.4" className="text-slate-700 dark:text-slate-300" />
          <circle cx="0" cy="14" r="17" fill="#DCE5DD" className="dark:fill-[#1C2A28]" stroke="currentColor" strokeWidth="1.5" />
        </g>

        {/* Future landmark: Park entrance signpost / destination flag */}
        <g transform="translate(466 116)" opacity={isFuture ? 1 : 0.48} className={fade}>
          <line x1="0" y1="0" x2="0" y2="70" stroke="currentColor" strokeWidth="2.2" className="text-slate-700 dark:text-slate-300" />
          <path d="M0 6 L34 14 L0 23 Z" fill={isFuture ? ACCENT : '#94A3B8'} />
          <rect x="-12" y="34" width="24" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" className="text-slate-500" />
        </g>

        {/* Completed solid line behind actor vs future dashed path ahead */}
        <line x1="56" y1="186" x2={actorX} y2="186" stroke={ACCENT} strokeWidth="3" strokeLinecap="round" />
        <line
          x1={actorX}
          y1="186"
          x2="496"
          y2="186"
          stroke={ACCENT}
          strokeWidth="2"
          strokeDasharray="6 6"
          opacity="0.45"
        />

        {/* Completed footsteps when Past or Now */}
        {!isFuture && (
          <g fill={ACCENT} opacity="0.28">
            <ellipse cx="96" cy="193" rx="5" ry="2" />
            <ellipse cx="116" cy="196" rx="5" ry="2" />
            {isNow && (
              <>
                <ellipse cx="152" cy="193" rx="5" ry="2" />
                <ellipse cx="182" cy="196" rx="5" ry="2" />
                <ellipse cx="212" cy="193" rx="5" ry="2" />
              </>
            )}
          </g>
        )}

        {/* Active subject moving smoothly */}
        <g style={{ transform: `translate(${actorX}px, 186px)` }} className={move}>
          {renderSubject()}
        </g>

        {/* Timeline axis labels */}
        <g className="text-[11px] font-mono-num font-semibold" fill="currentColor">
          <text x="132" y="226" textAnchor="middle" fill={isPast ? ACCENT : undefined} opacity={isPast ? 1 : 0.48}>
            Past
          </text>
          <text x="268" y="226" textAnchor="middle" fill={isNow ? ACCENT : undefined} opacity={isNow ? 1 : 0.48}>
            Now
          </text>
          <text x="408" y="226" textAnchor="middle" fill={isFuture ? ACCENT : undefined} opacity={isFuture ? 1 : 0.48}>
            Future
          </text>
        </g>
      </svg>
    </div>
  );
}

/* -------------------- 02. PLACE IT — 2.5D BOX & CONSISTENT CAT -------------------- */
export function PlaceItScene({
  preposition,
  reducedMotion = false,
}: {
  preposition: PrepositionKey;
  reducedMotion?: boolean;
}) {
  const move = reducedMotion ? '' : 'transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]';

  // Exact spatial coordinates and strict occlusion layers so the image teaches before any text is read
  const config: Record<
    PrepositionKey,
    { x: number; y: number; scale: number; layer: 'back' | 'inside' | 'front'; boxLiftY: number }
  > = {
    behind: { x: 374, y: 126, scale: 0.9, layer: 'back', boxLiftY: 0 },
    in: { x: 266, y: 98, scale: 0.88, layer: 'inside', boxLiftY: 0 },
    on: { x: 266, y: 58, scale: 0.96, layer: 'front', boxLiftY: 0 },
    under: { x: 266, y: 170, scale: 0.88, layer: 'front', boxLiftY: -66 },
  };

  const cfg = config[preposition];

  const Cat = (
    <g
      style={{
        transform: `translate(${cfg.x}px, ${cfg.y}px) scale(${cfg.scale})`,
        transformOrigin: '0 0',
      }}
      className={move}
    >
      {/* Tail */}
      <path d="M22 24 Q44 16 41 -2" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M22 24 Q44 16 41 -2" fill="none" stroke="#D97706" strokeWidth="3.5" strokeLinecap="round" />
      {/* Body */}
      <ellipse cx="0" cy="20" rx="23" ry="18" fill="#F59E0B" stroke={INK} strokeWidth="2" />
      {/* Subtle tabby stripes */}
      <path d="M-12 10 L-8 16 M0 8 L0 15 M12 10 L8 16" stroke="#B45309" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      {/* Head */}
      <circle cx="0" cy="-6" r="19" fill="#FBBF24" stroke={INK} strokeWidth="2" />
      {/* Ears */}
      <path d="M-16 -18 L-18 -36 L-4 -23 Z" fill="#F59E0B" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M16 -18 L18 -36 L4 -23 Z" fill="#F59E0B" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M-13 -21 L-14 -30 L-7 -23 Z" fill="#FDE68A" />
      <path d="M13 -21 L14 -30 L7 -23 Z" fill="#FDE68A" />
      {/* Eyes, nose & whiskers */}
      <circle cx="-6.5" cy="-7" r="2.7" fill={INK} />
      <circle cx="6.5" cy="-7" r="2.7" fill={INK} />
      <circle cx="-5.7" cy="-7.9" r="0.9" fill="#FFFFFF" />
      <circle cx="7.3" cy="-7.9" r="0.9" fill="#FFFFFF" />
      <polygon points="-3.2,-1 3.2,-1 0,3" fill="#92400E" />
      <line x1="-24" y1="-2" x2="-11" y2="0" stroke={INK} strokeWidth="1.2" />
      <line x1="-23" y1="3" x2="-11" y2="2" stroke={INK} strokeWidth="1.2" />
      <line x1="24" y1="-2" x2="11" y2="0" stroke={INK} strokeWidth="1.2" />
      <line x1="23" y1="3" x2="11" y2="2" stroke={INK} strokeWidth="1.2" />
      {/* Paws grounded neatly */}
      <ellipse cx="-10" cy="36" rx="6.5" ry="3.8" fill="#FEF3C7" stroke={INK} strokeWidth="1.6" />
      <ellipse cx="10" cy="36" rx="6.5" ry="3.8" fill="#FEF3C7" stroke={INK} strokeWidth="1.6" />
    </g>
  );

  return (
    <div className="w-full rounded-[18px] border border-slate-200 dark:border-slate-800 bg-[#F4F2EC] dark:bg-[#111827] overflow-hidden">
      <svg
        viewBox="0 0 560 258"
        className="w-full h-auto block"
        role="img"
        aria-label={`The cat is ${preposition} the box.`}
      >
        {/* Minimal 2.5D room horizon */}
        <line x1="0" y1="196" x2="560" y2="196" stroke="currentColor" strokeWidth="1.2" className="text-slate-300 dark:text-slate-700" />
        <rect x="0" y="196" width="560" height="62" fill="#ECE9E1" className="dark:fill-[#0E141F]" />

        {/* Ground contact shadow under box */}
        <ellipse cx="278" cy="206" rx="92" ry="10" fill="#0F172A" opacity={preposition === 'under' ? 0.08 : 0.14} className={move} />

        {/* Layer 1: Cat BEHIND box */}
        {cfg.layer === 'back' && Cat}

        {/* Back & interior walls of box */}
        <g style={{ transform: `translate(0px, ${cfg.boxLiftY}px)` }} className={move}>
          {preposition === 'under' && (
            <g stroke={ACCENT} strokeWidth="1.5" strokeDasharray="4 4" opacity="0.58">
              <line x1="202" y1="202" x2="202" y2="268" />
              <line x1="334" y1="202" x2="334" y2="268" />
            </g>
          )}
          {/* Interior depth face */}
          <rect x="202" y="114" width="132" height="88" fill="#B59066" stroke={INK} strokeWidth="2" />
          {/* Top rim / lid */}
          <polygon
            points="202,114 232,90 364,90 334,114"
            fill={preposition === 'in' ? '#8F6C46' : '#E9D2B0'}
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {preposition === 'in' && (
            <polygon
              points="232,90 364,90 378,66 246,66"
              fill="#EFE0C6"
              stroke={INK}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          )}
        </g>

        {/* Layer 2: Cat INSIDE box (half occluded by front wall below) */}
        {cfg.layer === 'inside' && Cat}

        {/* Front face & 2.5D side panel of box */}
        <g style={{ transform: `translate(0px, ${cfg.boxLiftY}px)` }} className={move}>
          <rect x="202" y="114" width="132" height="88" fill="#DFC098" stroke={INK} strokeWidth="2" />
          <polygon points="334,114 364,90 364,178 334,202" fill="#BE986D" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          {/* Packing tape seam */}
          <rect x="260" y="114" width="16" height="88" fill="#F4E7D3" opacity="0.72" />
          {/* Open front flap when cat is inside */}
          {preposition === 'in' && (
            <polygon points="202,114 182,136 314,136 334,114" fill="#EBD5B5" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
          )}
          {/* Subtle label tag on box */}
          <rect x="218" y="132" width="28" height="14" rx="2" fill="#FAF8F5" stroke={INK} strokeWidth="1.1" opacity="0.85" />
        </g>

        {/* Layer 3: Cat ON top or UNDER box */}
        {cfg.layer === 'front' && Cat}

        {/* Active spatial caption inside floor margin */}
        <text
          x="280"
          y="236"
          textAnchor="middle"
          fill={ACCENT}
          className="text-xs font-mono-num font-bold tracking-[0.16em]"
        >
          {preposition.toUpperCase()}
        </text>
      </svg>
    </div>
  );
}

/* -------------------- 03. WHO DID WHAT — SUBJECT / VERB / OBJECT -------------------- */
function ActorFigure({ id, fill }: { id: string; fill: string }) {
  if (id === 'dog') {
    return (
      <g>
        <circle cx="0" cy="-10" r="18" fill="#E2E8F0" stroke={INK} strokeWidth="2" />
        <ellipse cx="-16" cy="-5" rx="5.5" ry="11.5" fill="#64748B" stroke={INK} strokeWidth="1.7" />
        <ellipse cx="16" cy="-5" rx="5.5" ry="11.5" fill="#64748B" stroke={INK} strokeWidth="1.7" />
        <circle cx="-6" cy="-12" r="2.5" fill={INK} />
        <circle cx="6" cy="-12" r="2.5" fill={INK} />
        <ellipse cx="0" cy="-4" rx="4.2" ry="3.2" fill={INK} />
        <rect x="-15" y="10" width="30" height="32" rx="10" fill={fill} stroke={INK} strokeWidth="2" />
      </g>
    );
  }
  if (id === 'cat') {
    return (
      <g>
        <path d="M-15 -20 L-16 -36 L-3 -24 Z" fill="#F59E0B" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M15 -20 L16 -36 L3 -24 Z" fill="#F59E0B" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="0" cy="-9" r="17.5" fill="#FBBF24" stroke={INK} strokeWidth="2" />
        <circle cx="-5.5" cy="-11" r="2.4" fill={INK} />
        <circle cx="5.5" cy="-11" r="2.4" fill={INK} />
        <polygon points="-3,-4 3,-4 0,0" fill="#92400E" />
        <rect x="-14" y="10" width="28" height="32" rx="10" fill={fill} stroke={INK} strokeWidth="2" />
      </g>
    );
  }
  return (
    <g>
      {id === 'chef' && (
        <path d="M-14 -25 c-4-12 6-18 14-14 8-4 18 2 14 14 z" fill="#FFFFFF" stroke={INK} strokeWidth="1.8" />
      )}
      <circle cx="0" cy="-11" r="16.5" fill={id === 'ravi' ? '#E4BE99' : '#F2D3B6'} stroke={INK} strokeWidth="2" />
      <circle cx="-5.2" cy="-13" r="2.2" fill={INK} />
      <circle cx="5.2" cy="-13" r="2.2" fill={INK} />
      <path d="M-4.5 -5 Q0 -1 4.5 -5" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
      <rect x="-16" y="8" width="32" height="34" rx="10" fill={fill} stroke={INK} strokeWidth="2" />
    </g>
  );
}

export function WhoDidWhatScene({
  pair,
  swapped,
  reducedMotion = false,
}: {
  pair: WhoDidWhatPair;
  swapped: boolean;
  reducedMotion?: boolean;
}) {
  const move = reducedMotion ? '' : 'transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]';
  const aX = swapped ? 404 : 156;
  const bX = swapped ? 156 : 404;

  return (
    <div className="w-full rounded-[18px] border border-slate-200 dark:border-slate-800 bg-[#F3F5F9] dark:bg-[#111827] overflow-hidden">
      <svg
        viewBox="0 0 560 228"
        className="w-full h-auto block"
        role="img"
        aria-label={swapped ? pair.flippedSentence : pair.normalSentence}
      >
        <line x1="40" y1="180" x2="520" y2="180" stroke="currentColor" strokeWidth="1.4" className="text-slate-300 dark:text-slate-700" />

        {/* Role headers above fixed slots */}
        <text x="156" y="34" textAnchor="middle" fill={ACCENT} className="text-[11px] font-mono-num font-bold tracking-wider">
          SUBJECT
        </text>
        <text x="280" y="34" textAnchor="middle" fill="currentColor" opacity="0.62" className="text-[11px] font-mono-num font-semibold tracking-wider text-slate-700 dark:text-slate-300">
          VERB
        </text>
        <text x="404" y="34" textAnchor="middle" fill="currentColor" opacity="0.62" className="text-[11px] font-mono-num font-semibold tracking-wider text-slate-700 dark:text-slate-300">
          {pair.objectNoun ? 'RECIPIENT' : 'OBJECT'}
        </text>

        {/* Action connector arrow */}
        <line x1="210" y1="112" x2="342" y2="112" stroke={ACCENT} strokeWidth="2.5" strokeLinecap="round" />
        <polygon points="354,112 338,104 338,120" fill={ACCENT} />

        {/* Action prop pill-free architectural tag */}
        <g transform="translate(280 76)">
          <rect x="-46" y="-15" width="92" height="28" rx="6" fill="#FFFFFF" className="dark:fill-slate-800" stroke={ACCENT} strokeWidth="1.5" />
          <text x="0" y="4" textAnchor="middle" fill={ACCENT} className="text-[11px] font-mono-num font-semibold">
            {pair.actionProp === 'letter' ? 'note' : pair.actionProp === 'plate' ? 'lunch' : 'chases'}
          </text>
        </g>

        {/* Actor A */}
        <g style={{ transform: `translate(${aX}px, 134px)` }} className={move}>
          <ActorFigure id={pair.actorA.id} fill={swapped ? '#64748B' : ACCENT} />
          <text y="68" textAnchor="middle" fill="currentColor" className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            {pair.actorA.name}
          </text>
        </g>

        {/* Actor B */}
        <g style={{ transform: `translate(${bX}px, 134px)` }} className={move}>
          <ActorFigure id={pair.actorB.id} fill={swapped ? ACCENT : '#64748B'} />
          <text y="68" textAnchor="middle" fill="currentColor" className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            {pair.actorB.name}
          </text>
        </g>
      </svg>
    </div>
  );
}

/* -------------------- 04. POLITENESS DIAL — CALM LISTENER RESPONSE -------------------- */
export function PolitenessScene({
  level,
  reducedMotion = false,
}: {
  level: PolitenessLevel;
  reducedMotion?: boolean;
}) {
  const move = reducedMotion ? '' : 'transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]';
  const glassX = 324 - level * 26;
  // Dignified, subtle facial shifts (never cartoonishly angry)
  const mouthPath =
    level === 0
      ? 'M-7 0 L7 0'
      : level === 1
        ? 'M-7 -1 Q0 2 7 -1'
        : level === 2
          ? 'M-8 -1 Q0 5 8 -1'
          : 'M-10 -2 Q0 7 10 -2';

  return (
    <div className="w-full rounded-[18px] border border-slate-200 dark:border-slate-800 bg-[#F6F5F1] dark:bg-[#111827] overflow-hidden">
      <svg
        viewBox="0 0 560 228"
        className="w-full h-auto block"
        role="img"
        aria-label={`Listener at politeness level ${level + 1} of 4.`}
      >
        {/* Minimal table / counter */}
        <rect x="44" y="168" width="472" height="12" rx="2" fill="#E3DFD6" className="dark:fill-slate-800" stroke={INK} strokeWidth="1.5" />

        {/* Speaker silhouette (left) */}
        <g transform="translate(126 122)">
          <circle cx="0" cy="-18" r="18" fill="#E2E8F0" stroke={INK} strokeWidth="2" />
          <path d="M-21 46 L-17 10 Q0 2 17 10 L21 46 Z" fill={ACCENT} stroke={INK} strokeWidth="2" />
          <circle cx="6.5" cy="-20" r="2.4" fill={INK} />
        </g>

        {/* Subtle 4-bar tone dial indicator */}
        <g transform="translate(216 34)">
          {[0, 1, 2, 3].map((idx) => (
            <rect
              key={idx}
              x={idx * 24}
              y={18 - idx * 4}
              width="14"
              height={10 + idx * 4}
              rx="2"
              fill={idx <= level ? ACCENT : '#CBD5E1'}
              opacity={idx <= level ? 1 : 0.42}
              className={move}
            />
          ))}
        </g>

        {/* Glass of water gliding calmly across the table */}
        <g style={{ transform: `translate(${glassX}px, 134px)` }} className={move}>
          <path d="M-12 0 L-9 34 H9 L12 0 Z" fill="#EFF6FF" stroke={INK} strokeWidth="2" />
          <path d="M-10 13 L-8.5 33 H8.5 L10 13 Z" fill="#3B82F6" opacity="0.58" />
          <line x1="-10.5" y1="13" x2="10.5" y2="13" stroke={ACCENT} strokeWidth="1.4" />
        </g>

        {/* Consistent listener with subtle warmth progression */}
        <g
          style={{
            transform: `translate(${424 - level * 4}px, 118px)`,
          }}
          className={move}
        >
          <circle cx="0" cy="-16" r="22" fill="#F0CEB0" stroke={INK} strokeWidth="2" />
          {/* Hair */}
          <path d="M-22 -18 A22 22 0 0 1 22 -18 Q0 -26 -22 -18 Z" fill="#1E293B" />
          {/* Eyes */}
          <circle cx="-7" cy="-18" r="2.4" fill={INK} />
          <circle cx="7" cy="-18" r="2.4" fill={INK} />
          {/* Subtle mouth */}
          <path d={mouthPath} fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" transform="translate(0 -7)" />
          {/* Shoulders */}
          <path
            d="M-24 50 L-20 14 Q0 6 20 14 L24 50 Z"
            fill={level >= 2 ? '#1E3A8A' : '#475569'}
            stroke={INK}
            strokeWidth="2"
            className={move}
          />
        </g>
      </svg>
    </div>
  );
}

/* -------------------- 05. BREAK AND FIX — 6 VISUAL GRAMMAR DIAGRAMS -------------------- */
export function BreakAndFixScene({
  item,
  fixed,
  reducedMotion = false,
}: {
  item: BreakAndFixItem;
  fixed: boolean;
  reducedMotion?: boolean;
}) {
  const move = reducedMotion ? '' : 'transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]';
  const stroke = fixed ? '#047857' : '#B91C1C';
  const frameTone = fixed
    ? 'bg-[#F0F8F4] dark:bg-[#0D1E18] border-emerald-200 dark:border-emerald-900'
    : 'bg-[#FBF3F2] dark:bg-[#211315] border-rose-200 dark:border-rose-900';

  return (
    <div className={`w-full rounded-[18px] border overflow-hidden transition-colors duration-300 ${frameTone}`}>
      <svg
        viewBox="0 0 560 206"
        className="w-full h-auto block"
        role="img"
        aria-label={fixed ? item.fixedLabel : item.brokenLabel}
      >
        <text
          x="280"
          y="28"
          textAnchor="middle"
          fill={stroke}
          className="text-[11px] font-mono-num font-bold tracking-[0.14em]"
        >
          {fixed ? 'CORRECTED' : 'NEEDS REPAIR'}
        </text>

        {item.sceneKind === 'chairs' && (
          <g transform="translate(280 124)">
            <g style={{ transform: fixed ? 'rotate(0deg)' : 'rotate(-10deg)' }} className={move}>
              <rect x="-136" y="-6" width="272" height="12" rx="4" fill="#FFFFFF" className="dark:fill-slate-900" stroke={stroke} strokeWidth="2" />
              <circle cx="-90" cy="-28" r="18" fill={stroke} opacity="0.16" stroke={stroke} strokeWidth="2" />
              <text x="-90" y="-23" textAnchor="middle" fill={stroke} className="text-xs font-bold">She</text>
              <rect x="52" y="-44" width="76" height="34" rx="6" fill={stroke} opacity="0.16" stroke={stroke} strokeWidth="2" />
              <text x="90" y="-23" textAnchor="middle" fill={stroke} className="text-xs font-bold">
                {fixed ? 'goes' : 'go'}
              </text>
            </g>
            <polygon points="0,6 -16,36 16,36" fill={stroke} opacity="0.65" />
          </g>
        )}

        {item.sceneKind === 'clock' && (
          <g transform="translate(280 108)">
            <g style={{ transform: fixed ? 'translate(0px, 0px) rotate(0deg)' : 'translate(-18px, 6px) rotate(-14deg)' }} className={move}>
              <path d="M0 -42 A42 42 0 0 0 0 42 Z" fill="#FFFFFF" className="dark:fill-slate-900" stroke={stroke} strokeWidth="2.4" />
              <line x1="0" y1="0" x2="-18" y2="-16" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
            </g>
            <g style={{ transform: fixed ? 'translate(0px, 0px) rotate(0deg)' : 'translate(18px, -4px) rotate(14deg)' }} className={move}>
              <path d="M0 -42 A42 42 0 0 1 0 42 Z" fill="#FFFFFF" className="dark:fill-slate-900" stroke={stroke} strokeWidth="2.4" />
              <line x1="0" y1="0" x2="0" y2="-24" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
            </g>
            {!fixed && (
              <path d="M-2 -34 L4 -12 L-5 10 L3 30" fill="none" stroke={stroke} strokeWidth="2" strokeDasharray="3 3" />
            )}
          </g>
        )}

        {item.sceneKind === 'article' && (
          <g transform="translate(280 108)">
            <rect x="-112" y="-32" width="76" height="64" rx="10" fill="#FFFFFF" className="dark:fill-slate-900" stroke={stroke} strokeWidth="2" />
            <text x="-74" y="6" textAnchor="middle" fill={stroke} className="text-2xl font-display font-bold">
              {fixed ? 'an' : 'a'}
            </text>
            <rect x="-8" y="-32" width="128" height="64" rx="10" fill="#FFFFFF" className="dark:fill-slate-900" stroke={stroke} strokeWidth="2" />
            <text x="56" y="6" textAnchor="middle" fill="currentColor" className="text-lg font-display font-semibold text-slate-900 dark:text-slate-100">
              elephant
            </text>
            <line
              x1="-34"
              y1="0"
              x2="-10"
              y2="0"
              stroke={stroke}
              strokeWidth="2.5"
              strokeDasharray={fixed ? 'none' : '4 4'}
            />
          </g>
        )}

        {item.sceneKind === 'catbox' && (
          <g transform="translate(280 124)">
            {/* Flat table */}
            <rect x="-94" y="4" width="188" height="12" rx="3" fill="#DFC098" stroke={INK} strokeWidth="2" />
            <line x1="-72" y1="16" x2="-72" y2="44" stroke={INK} strokeWidth="3" />
            <line x1="72" y1="16" x2="72" y2="44" stroke={INK} strokeWidth="3" />
            {/* Book position: sunk inside when wrong, resting cleanly on top when fixed */}
            <g style={{ transform: fixed ? 'translate(0px, -22px)' : 'translate(0px, 4px)' }} className={move}>
              <rect x="-34" y="0" width="68" height="24" rx="3" fill={fixed ? '#1D4ED8' : '#DC2626'} opacity="0.88" stroke={INK} strokeWidth="1.8" />
              <line x1="-26" y1="12" x2="26" y2="12" stroke="#FFFFFF" strokeWidth="1.6" opacity="0.7" />
            </g>
          </g>
        )}

        {item.sceneKind === 'calendar' && (
          <g transform="translate(280 108)">
            <rect x="-140" y="-26" width="280" height="52" rx="8" fill="#FFFFFF" className="dark:fill-slate-900" stroke={stroke} strokeWidth="2" />
            {[-96, -48, 0, 48, 96].map((x, i) => (
              <rect
                key={x}
                x={x - 17}
                y={fixed ? -12 : i === 2 ? -22 : -8}
                width="34"
                height="24"
                rx="4"
                fill={stroke}
                opacity={fixed ? 0.24 : i === 2 ? 0.56 : 0.14}
                className={move}
              />
            ))}
            <text x="0" y="46" textAnchor="middle" fill={stroke} className="text-xs font-semibold">
              {fixed ? 'for five years (duration)' : 'since five years (mismatch)'}
            </text>
          </g>
        )}

        {item.sceneKind === 'arrow' && (
          <g transform="translate(280 104)">
            <circle cx="-122" cy="0" r="24" fill="#FFFFFF" className="dark:fill-slate-900 stroke-slate-800 dark:stroke-slate-300" strokeWidth="2" />
            <text x="-122" y="4" textAnchor="middle" fill="currentColor" className="text-xs font-bold text-slate-900 dark:text-slate-100">He</text>
            <circle cx="122" cy="0" r="24" fill="#FFFFFF" className="dark:fill-slate-900" stroke={stroke} strokeWidth="2" />
            <text x="122" y="4" textAnchor="middle" fill={stroke} className="text-xs font-bold">{fixed ? 'me' : 'I'}</text>
            <path
              d={fixed ? 'M -90 0 L 88 0' : 'M -90 0 Q 0 -46 -40 20 Q -60 40 24 12'}
              fill="none"
              stroke={stroke}
              strokeWidth="2.8"
              strokeLinecap="round"
              className={move}
            />
            {fixed && <polygon points="94,0 78,-8 78,8" fill={stroke} />}
          </g>
        )}

        <text x="280" y="186" textAnchor="middle" fill="currentColor" opacity="0.76" className="text-xs text-slate-700 dark:text-slate-300">
          {fixed ? item.fixedLabel : item.brokenLabel}
        </text>
      </svg>
    </div>
  );
}
