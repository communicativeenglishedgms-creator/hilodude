import type {
  BreakAndFixItem,
  PolitenessLevel,
  PrepositionKey,
  TimeTense,
  WhoDidWhatPair,
} from './livingEnglishData';

/**
 * Shared ink-and-paper architectural illustration style for Living English.
 * Single consistent line weight, matte paper fills, cobalt accent (#1D4ED8),
 * smooth compositor-only transforms, full dark-mode & reduced-motion support.
 */

const INK_LIGHT = '#182230';
const ACCENT = '#1D4ED8';

/* -------------------- 1. TIME SLIDER SCENE -------------------- */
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

  // Position along the timeline path (left = past, center = now, right = future)
  const actorX = isPast ? 116 : isNow ? 260 : 404;
  const sunX = isPast ? 96 : isNow ? 260 : 424;
  const sunY = isPast ? 78 : isNow ? 52 : 76;
  const transition = reducedMotion ? '' : 'transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]';
  const opacityTransition = reducedMotion ? '' : 'transition-opacity duration-300';

  const skyFill = isPast
    ? 'bg-[#F5F2EB] dark:bg-[#171A21]'
    : isNow
      ? 'bg-[#F0F5FC] dark:bg-[#111927]'
      : 'bg-[#EEF2F9] dark:bg-[#101829]';

  return (
    <div className={`relative w-full rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden ${skyFill} transition-colors duration-300`}>
      <svg
        viewBox="0 0 520 220"
        className="w-full h-auto block"
        role="img"
        aria-label={
          isPast
            ? 'Past scene: the action is already finished on the left side of the path.'
            : isNow
              ? 'Present scene: the action is happening now in the center.'
              : 'Future scene: the action is planned ahead on the right side of the path.'
        }
      >
        <defs>
          <pattern id="leGrid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="currentColor" strokeWidth="0.6" opacity="0.06" />
          </pattern>
        </defs>

        <rect width="520" height="220" fill="url(#leGrid)" className="text-slate-900 dark:text-slate-100" />

        {/* Soft sky arc tracing past -> now -> future */}
        <path
          d="M 60 148 Q 260 18 460 148"
          fill="none"
          stroke={ACCENT}
          strokeWidth="1.5"
          strokeDasharray={isFuture ? '5 6' : 'none'}
          opacity={isPast ? 0.25 : 0.45}
        />

        {/* Sun / Horizon marker moving cleanly along arc */}
        <g style={{ transform: `translate(${sunX}px, ${sunY}px)` }} className={transition}>
          <circle
            cx="0"
            cy="0"
            r="22"
            fill={isPast ? '#E2D9C8' : isNow ? '#BFDBFE' : '#DBEAFE'}
            opacity="0.7"
          />
          <circle
            cx="0"
            cy="0"
            r="12"
            fill={isPast ? '#B48A5A' : isNow ? ACCENT : '#60A5FA'}
          />
          {/* Subtle clock hands in past mode */}
          {isPast && (
            <g stroke="#FAF8F5" strokeWidth="1.8" strokeLinecap="round">
              <line x1="0" y1="0" x2="0" y2="-6" />
              <line x1="0" y1="0" x2="-4" y2="2" />
            </g>
          )}
        </g>

        {/* Ground plane */}
        <line x1="36" y1="168" x2="484" y2="168" stroke="currentColor" strokeWidth="1.5" className="text-slate-300 dark:text-slate-700" />

        {/* Completed solid track vs future dashed track */}
        <line
          x1="60"
          y1="168"
          x2={actorX}
          y2="168"
          stroke={ACCENT}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <line
          x1={actorX}
          y1="168"
          x2="460"
          y2="168"
          stroke={ACCENT}
          strokeWidth="2"
          strokeDasharray="6 6"
          opacity="0.45"
        />

        {/* Architectural landmark markers */}
        {/* Past marker: Park gate / bench */}
        <g transform="translate(88 122)" opacity={isPast ? 1 : 0.4} className={opacityTransition}>
          <rect x="0" y="18" width="44" height="28" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-slate-700 dark:text-slate-300" />
          <path d="M-4 18 L22 2 L48 18" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-slate-700 dark:text-slate-300" />
        </g>

        {/* Center marker: Tree */}
        <g transform="translate(260 112)" opacity={isNow ? 1 : 0.4} className={opacityTransition}>
          <line x1="0" y1="22" x2="0" y2="56" stroke="currentColor" strokeWidth="2.5" className="text-slate-700 dark:text-slate-300" />
          <circle cx="0" cy="14" r="18" fill="#DDE6E1" className="dark:fill-slate-800" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="0" cy="14" r="10" fill={isNow ? ACCENT : '#94A3B8'} opacity="0.18" />
        </g>

        {/* Future marker: Flag / Bus stop */}
        <g transform="translate(420 112)" opacity={isFuture ? 1 : 0.4} className={opacityTransition}>
          <line x1="0" y1="0" x2="0" y2="56" stroke="currentColor" strokeWidth="2" className="text-slate-700 dark:text-slate-300" />
          <path d="M0 4 L28 11 L0 20 Z" fill={isFuture ? ACCENT : '#94A3B8'} />
        </g>

        {/* Main moving subject: Person walking OR Bus */}
        <g style={{ transform: `translate(${actorX}px, 168px)` }} className={transition}>
          {scenarioId === 'catch-bus' ? (
            <g transform="translate(-32 -44)">
              <rect
                x="0"
                y="0"
                width="64"
                height="36"
                rx="6"
                fill={isFuture ? 'none' : '#FFFFFF'}
                className="dark:fill-slate-900"
                stroke={isFuture ? ACCENT : INK_LIGHT}
                strokeWidth="2"
                strokeDasharray={isFuture ? '5 4' : 'none'}
              />
              <rect x="8" y="8" width="14" height="12" rx="2" fill={ACCENT} opacity={isFuture ? 0.25 : 0.78} />
              <rect x="26" y="8" width="14" height="12" rx="2" fill={ACCENT} opacity={isFuture ? 0.25 : 0.78} />
              <rect x="44" y="8" width="12" height="12" rx="2" fill={ACCENT} opacity={isFuture ? 0.25 : 0.78} />
              <circle cx="15" cy="36" r="6" fill="#FFFFFF" stroke={INK_LIGHT} strokeWidth="2" />
              <circle cx="49" cy="36" r="6" fill="#FFFFFF" stroke={INK_LIGHT} strokeWidth="2" />
            </g>
          ) : (
            <g transform="translate(0 -52)">
              {/* Ground contact shadow */}
              <ellipse cx="0" cy="52" rx="16" ry="3.5" fill={ACCENT} opacity="0.18" />
              {/* Head */}
              <circle
                cx="0"
                cy="6"
                r="9"
                fill={isFuture ? 'none' : '#FFFFFF'}
                className="dark:fill-slate-900"
                stroke={isFuture ? ACCENT : INK_LIGHT}
                strokeWidth="2"
                strokeDasharray={isFuture ? '3 2' : 'none'}
              />
              {/* Torso */}
              <path
                d="M-9 20 Q0 16 9 20 L11 36 H-11 Z"
                fill={isFuture ? 'none' : ACCENT}
                stroke={isFuture ? ACCENT : INK_LIGHT}
                strokeWidth="1.8"
                strokeDasharray={isFuture ? '4 3' : 'none'}
              />
              {/* Stride legs */}
              <path
                d={isNow ? 'M-5 36 L-12 50 M5 36 L12 50' : isPast ? 'M-4 36 L-4 50 M4 36 L6 50' : 'M-4 36 L-9 50 M4 36 L10 50'}
                stroke={isFuture ? ACCENT : INK_LIGHT}
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              {/* Active motion arc when happening NOW */}
              {isNow && (
                <path
                  d="M-24 22 a26 26 0 0 1 0 14 M24 22 a26 26 0 0 0 0 14"
                  fill="none"
                  stroke={ACCENT}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  opacity="0.7"
                />
              )}
            </g>
          )}
        </g>

        {/* Bottom baseline labels */}
        <g className="text-[11px] font-mono-num font-semibold uppercase tracking-wider" fill="currentColor">
          <text x="116" y="196" textAnchor="middle" opacity={isPast ? 1 : 0.42} fill={isPast ? ACCENT : undefined}>
            PAST
          </text>
          <text x="260" y="196" textAnchor="middle" opacity={isNow ? 1 : 0.42} fill={isNow ? ACCENT : undefined}>
            NOW
          </text>
          <text x="404" y="196" textAnchor="middle" opacity={isFuture ? 1 : 0.42} fill={isFuture ? ACCENT : undefined}>
            FUTURE
          </text>
        </g>
      </svg>
    </div>
  );
}

/* -------------------- 2. PLACE IT (CAT & BOX) -------------------- */
export function PlaceItScene({
  preposition,
  reducedMotion = false,
}: {
  preposition: PrepositionKey;
  reducedMotion?: boolean;
}) {
  const transition = reducedMotion ? '' : 'transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]';

  // Cat position & layer ordering ensure realistic occlusion and grounded contact
  const catConfig: Record<PrepositionKey, { x: number; y: number; scale: number; layer: 'back' | 'inside' | 'front' }> = {
    behind: { x: 356, y: 112, scale: 0.9, layer: 'back' },
    in: { x: 260, y: 84, scale: 0.88, layer: 'inside' },
    on: { x: 260, y: 51, scale: 0.95, layer: 'front' },
    under: { x: 260, y: 152, scale: 0.86, layer: 'front' },
  };
  const cfg = catConfig[preposition];
  const boxLiftY = preposition === 'under' ? -58 : 0;

  const CatGlyph = (
    <g
      style={{
        transform: `translate(${cfg.x}px, ${cfg.y}px) scale(${cfg.scale})`,
        transformOrigin: '0 0',
      }}
      className={transition}
    >
      {/* Tail */}
      <path d="M22 24 Q42 18 40 2" fill="none" stroke="#182230" strokeWidth="5" strokeLinecap="round" />
      <path d="M22 24 Q42 18 40 2" fill="none" stroke="#D97706" strokeWidth="3" strokeLinecap="round" />
      {/* Body */}
      <ellipse cx="0" cy="18" rx="22" ry="18" fill="#F59E0B" stroke="#182230" strokeWidth="2" />
      {/* Head */}
      <circle cx="0" cy="-6" r="18" fill="#FBBF24" stroke="#182230" strokeWidth="2" />
      {/* Ears */}
      <path d="M-15 -18 L-17 -34 L-4 -22 Z" fill="#F59E0B" stroke="#182230" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M15 -18 L17 -34 L4 -22 Z" fill="#F59E0B" stroke="#182230" strokeWidth="1.8" strokeLinejoin="round" />
      {/* Eyes & whiskers */}
      <circle cx="-6" cy="-8" r="2.6" fill="#182230" />
      <circle cx="6" cy="-8" r="2.6" fill="#182230" />
      <polygon points="-3,-2 3,-2 0,2" fill="#92400E" />
      <line x1="-22" y1="-3" x2="-10" y2="-1" stroke="#182230" strokeWidth="1.3" />
      <line x1="22" y1="-3" x2="10" y2="-1" stroke="#182230" strokeWidth="1.3" />
      {/* Paws */}
      <ellipse cx="-9" cy="34" rx="6" ry="3.5" fill="#FEF3C7" stroke="#182230" strokeWidth="1.6" />
      <ellipse cx="9" cy="34" rx="6" ry="3.5" fill="#FEF3C7" stroke="#182230" strokeWidth="1.6" />
    </g>
  );

  return (
    <div className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F6F2] dark:bg-[#111827] overflow-hidden">
      <svg
        viewBox="0 0 520 220"
        className="w-full h-auto block"
        role="img"
        aria-label={`A cat positioned ${preposition} a box.`}
      >
        {/* Floor plane */}
        <line x1="40" y1="184" x2="480" y2="184" stroke="currentColor" strokeWidth="1.5" className="text-slate-300 dark:text-slate-700" />
        <ellipse cx="260" cy="186" rx="84" ry="8" fill="#0F172A" opacity="0.1" />

        {/* Layer 1: Cat when BEHIND the box */}
        {cfg.layer === 'back' && CatGlyph}

        {/* Back wall of box */}
        <g style={{ transform: `translate(0px, ${boxLiftY}px)` }} className={transition}>
          {/* If under, draw subtle stand lines connecting raised box bottom flush to floor */}
          {preposition === 'under' && (
            <g stroke={ACCENT} strokeWidth="1.5" strokeDasharray="3 4" opacity="0.55">
              <line x1="196" y1="180" x2="196" y2="242" />
              <line x1="324" y1="180" x2="324" y2="242" />
            </g>
          )}
          <rect x="196" y="96" width="128" height="84" fill="#D6B995" stroke="#182230" strokeWidth="2" />
          {/* Top rim / lid */}
          <polygon points="196,96 220,76 348,76 324,96" fill={preposition === 'in' ? '#A68259' : '#E7CEA9'} stroke="#182230" strokeWidth="2" />
        </g>

        {/* Layer 2: Cat peeking INSIDE box */}
        {cfg.layer === 'inside' && CatGlyph}

        {/* Front face & side of box (occludes bottom half of cat when IN) */}
        <g style={{ transform: `translate(0px, ${boxLiftY}px)` }} className={transition}>
          <rect x="196" y="96" width="128" height="84" fill="#E3C59F" stroke="#182230" strokeWidth="2" />
          <polygon points="324,96 348,76 348,160 324,180" fill="#C49F74" stroke="#182230" strokeWidth="2" />
          {/* Subtle shipping tape seam */}
          <rect x="252" y="96" width="16" height="84" fill="#F3E6D3" opacity="0.72" />
          {/* Open flap hint when cat is IN */}
          {preposition === 'in' && (
            <polygon points="196,96 178,116 306,116 324,96" fill="#ECD4B3" stroke="#182230" strokeWidth="2" />
          )}
        </g>

        {/* Layer 3: Cat when ON or UNDER */}
        {cfg.layer === 'front' && CatGlyph}

        {/* Highlighted preposition indicator */}
        <text
          x="260"
          y="208"
          textAnchor="middle"
          fill={ACCENT}
          className="text-xs font-mono-num font-bold uppercase tracking-widest"
        >
          {preposition.toUpperCase()}
        </text>
      </svg>
    </div>
  );
}

/* -------------------- 3. WHO DID WHAT (SWAP ROLES) -------------------- */
function ActorAvatar({ id, color }: { id: string; color: string }) {
  if (id === 'dog') {
    return (
      <g>
        <circle cx="0" cy="-8" r="18" fill="#E2E8F0" stroke="#182230" strokeWidth="2" />
        <ellipse cx="-16" cy="-4" rx="5" ry="11" fill="#64748B" stroke="#182230" strokeWidth="1.6" />
        <ellipse cx="16" cy="-4" rx="5" ry="11" fill="#64748B" stroke="#182230" strokeWidth="1.6" />
        <circle cx="-6" cy="-10" r="2.5" fill="#182230" />
        <circle cx="6" cy="-10" r="2.5" fill="#182230" />
        <ellipse cx="0" cy="-2" rx="4" ry="3" fill="#182230" />
        <rect x="-14" y="10" width="28" height="28" rx="10" fill={color} stroke="#182230" strokeWidth="2" />
      </g>
    );
  }
  if (id === 'cat') {
    return (
      <g>
        <path d="M-14 -18 L-15 -34 L-3 -22 Z" fill="#F59E0B" stroke="#182230" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M14 -18 L15 -34 L3 -22 Z" fill="#F59E0B" stroke="#182230" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="0" cy="-8" r="17" fill="#FBBF24" stroke="#182230" strokeWidth="2" />
        <circle cx="-5" cy="-10" r="2.4" fill="#182230" />
        <circle cx="5" cy="-10" r="2.4" fill="#182230" />
        <polygon points="-3,-4 3,-4 0,0" fill="#92400E" />
        <rect x="-13" y="9" width="26" height="29" rx="10" fill={color} stroke="#182230" strokeWidth="2" />
      </g>
    );
  }
  // Clean human bust (Maya / Ravi / Chef / Guest)
  return (
    <g>
      {id === 'chef' && (
        <path d="M-14 -24 c-4-12 6-18 14-14 8-4 18 2 14 14 z" fill="#FFFFFF" stroke="#182230" strokeWidth="1.8" />
      )}
      <circle cx="0" cy="-10" r="16" fill={id === 'ravi' ? '#E6C29F' : '#F3D4B8'} stroke="#182230" strokeWidth="2" />
      <circle cx="-5" cy="-12" r="2.2" fill="#182230" />
      <circle cx="5" cy="-12" r="2.2" fill="#182230" />
      <path d="M-4 -4 Q0 0 4 -4" fill="none" stroke="#182230" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="-15" y="8" width="30" height="30" rx="10" fill={color} stroke="#182230" strokeWidth="2" />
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
  const transition = reducedMotion ? '' : 'transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]';
  const aX = swapped ? 378 : 142;
  const bX = swapped ? 142 : 378;
  const subjectName = swapped ? pair.actorB.name : pair.actorA.name;
  const objectName = swapped ? pair.actorA.name : pair.actorB.name;

  return (
    <div className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F4F6FA] dark:bg-[#111827] overflow-hidden">
      <svg
        viewBox="0 0 520 200"
        className="w-full h-auto block"
        role="img"
        aria-label={`${subjectName} acts on ${objectName}.`}
      >
        {/* Floor */}
        <line x1="40" y1="158" x2="480" y2="158" stroke="currentColor" strokeWidth="1.5" className="text-slate-300 dark:text-slate-700" />

        {/* Fixed directional action arrow from Subject (left) to Object (right) */}
        <g>
          <line x1="196" y1="98" x2="314" y2="98" stroke={ACCENT} strokeWidth="2.5" strokeLinecap="round" />
          <polygon points="326,98 310,90 310,106" fill={ACCENT} />
          {/* Action prop in center */}
          <g transform="translate(260 66)">
            <rect x="-44" y="-14" width="88" height="26" rx="13" fill="#FFFFFF" className="dark:fill-slate-800" stroke={ACCENT} strokeWidth="1.6" />
            <text x="0" y="3" textAnchor="middle" fill={ACCENT} className="text-[11px] font-bold">
              {pair.actionProp === 'letter' ? 'NOTE' : pair.actionProp === 'plate' ? 'LUNCH' : 'CHASES'}
            </text>
          </g>
        </g>

        {/* Actor A moves smoothly */}
        <g style={{ transform: `translate(${aX}px, 118px)` }} className={transition}>
          <ActorAvatar id={pair.actorA.id} color={swapped ? '#64748B' : ACCENT} />
          <text y="60" textAnchor="middle" fill="currentColor" className="text-xs font-bold text-slate-800 dark:text-slate-100">
            {pair.actorA.name}
          </text>
        </g>

        {/* Actor B moves smoothly */}
        <g style={{ transform: `translate(${bX}px, 118px)` }} className={transition}>
          <ActorAvatar id={pair.actorB.id} color={swapped ? ACCENT : '#64748B'} />
          <text y="60" textAnchor="middle" fill="currentColor" className="text-xs font-bold text-slate-800 dark:text-slate-100">
            {pair.actorB.name}
          </text>
        </g>

        {/* Role tags under slots */}
        <text x="142" y="32" textAnchor="middle" fill={ACCENT} className="text-[11px] font-mono-num font-bold uppercase tracking-wider">
          SUBJECT (DOER)
        </text>
        <text x="378" y="32" textAnchor="middle" fill="currentColor" opacity="0.6" className="text-[11px] font-mono-num font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
          OBJECT (RECEIVER)
        </text>
      </svg>
    </div>
  );
}

/* -------------------- 4. POLITENESS DIAL -------------------- */
export function PolitenessScene({
  level,
  reducedMotion = false,
}: {
  level: PolitenessLevel;
  reducedMotion?: boolean;
}) {
  const transition = reducedMotion ? '' : 'transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]';
  // Glass slides closer to the speaker as politeness rises
  const glassX = 304 - level * 22;
  const mouthPath =
    level === 0
      ? 'M-9 2 Q0 -4 9 2'
      : level === 1
        ? 'M-8 0 L8 0'
        : level === 2
          ? 'M-9 -1 Q0 6 9 -1'
          : 'M-11 -2 Q0 9 11 -2';
  const browTilt = level === 0 ? 4 : level === 1 ? 0 : -1.5;

  return (
    <div className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F8F7F4] dark:bg-[#111827] overflow-hidden">
      <svg
        viewBox="0 0 520 210"
        className="w-full h-auto block"
        role="img"
        aria-label={`Listener reaction at politeness level ${level + 1} of 4.`}
      >
        {/* Counter surface */}
        <rect x="44" y="150" width="432" height="14" rx="2" fill="#E5E0D5" className="dark:fill-slate-800" stroke="#182230" strokeWidth="1.6" />

        {/* Speaker silhouette on left */}
        <g transform="translate(116 106)">
          <circle cx="0" cy="-16" r="18" fill="#E2E8F0" stroke="#182230" strokeWidth="2" />
          <path d="M-20 44 L-16 10 Q0 2 16 10 L20 44 Z" fill={ACCENT} stroke="#182230" strokeWidth="2" />
          <circle cx="6" cy="-18" r="2.5" fill="#182230" />
        </g>

        {/* Speech tone meter bar floating above counter */}
        <g transform="translate(174 36)">
          {[0, 1, 2, 3].map((idx) => (
            <rect
              key={idx}
              x={idx * 24}
              y={16 - idx * 3}
              width="16"
              height={12 + idx * 3}
              rx="3"
              fill={idx <= level ? ACCENT : '#CBD5E1'}
              className={transition}
              opacity={idx <= level ? 1 : 0.4}
            />
          ))}
        </g>

        {/* Glass of water sliding closer as politeness rises */}
        <g style={{ transform: `translate(${glassX}px, 118px)` }} className={transition}>
          <path d="M-11 0 L-8 32 H8 L11 0 Z" fill="#DBEAFE" stroke="#182230" strokeWidth="2" />
          <path d="M-9 12 L-8 31 H8 L9 12 Z" fill="#3B82F6" opacity="0.6" />
          <line x1="-10" y1="12" x2="10" y2="12" stroke="#1D4ED8" strokeWidth="1.5" />
        </g>

        {/* Listener reacting on right */}
        <g
          style={{
            transform: `translate(${390 - (level >= 2 ? 10 : 0)}px, 102px) rotate(${level === 0 ? 4 : level === 3 ? -3 : 0}deg)`,
          }}
          className={transition}
        >
          <circle cx="0" cy="-14" r="22" fill="#F3D4B8" stroke="#182230" strokeWidth="2" />
          {/* Expressive brows */}
          <line x1="-12" y1={-25 + browTilt} x2="-3" y2={-25 - browTilt * 0.6} stroke="#182230" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="3" y1={-25 - browTilt * 0.6} x2="12" y2={-25 + browTilt} stroke="#182230" strokeWidth="2.2" strokeLinecap="round" />
          {/* Eyes */}
          <circle cx="-7" cy="-18" r="2.5" fill="#182230" />
          <circle cx="7" cy="-18" r="2.5" fill="#182230" />
          {/* Mouth */}
          <path d={mouthPath} fill="none" stroke="#182230" strokeWidth="2.2" strokeLinecap="round" transform="translate(0 -6)" />
          {/* Shoulders */}
          <path d="M-24 48 L-20 14 Q0 6 20 14 L24 48 Z" fill={level >= 2 ? '#1E3A8A' : '#475569'} stroke="#182230" strokeWidth="2" />
        </g>
      </svg>
    </div>
  );
}

/* -------------------- 5. BREAK AND FIX SCENE -------------------- */
export function BreakAndFixScene({
  item,
  fixed,
  reducedMotion = false,
}: {
  item: BreakAndFixItem;
  fixed: boolean;
  reducedMotion?: boolean;
}) {
  const transition = reducedMotion ? '' : 'transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]';
  const accentStroke = fixed ? '#059669' : '#B91C1C';
  const bgTone = fixed
    ? 'bg-[#F0F9F4] dark:bg-[#0D1E19] border-emerald-200 dark:border-emerald-900'
    : 'bg-[#FDF4F3] dark:bg-[#231416] border-rose-200 dark:border-rose-900';

  return (
    <div className={`w-full rounded-2xl border overflow-hidden transition-colors duration-300 ${bgTone}`}>
      <svg
        viewBox="0 0 520 185"
        className="w-full h-auto block"
        role="img"
        aria-label={fixed ? item.fixedLabel : item.brokenLabel}
      >
        {/* Status text inside drawing */}
        <text
          x="260"
          y="26"
          textAnchor="middle"
          fill={accentStroke}
          className="text-[11px] font-mono-num font-bold uppercase tracking-wider"
        >
          {fixed ? 'REPAIRED' : 'BROKEN'}
        </text>

        {item.sceneKind === 'clock' && (
          <g transform="translate(260 102)">
            {/* Left half */}
            <g style={{ transform: fixed ? 'translate(0px, 0px) rotate(0deg)' : 'translate(-18px, 6px) rotate(-14deg)' }} className={transition}>
              <path d="M0 -42 A42 42 0 0 0 0 42 Z" fill="#FFFFFF" className="dark:fill-slate-900" stroke={accentStroke} strokeWidth="2.5" />
              <line x1="0" y1="0" x2="-18" y2="-16" stroke={accentStroke} strokeWidth="2.5" strokeLinecap="round" />
            </g>
            {/* Right half */}
            <g style={{ transform: fixed ? 'translate(0px, 0px) rotate(0deg)' : 'translate(18px, -4px) rotate(14deg)' }} className={transition}>
              <path d="M0 -42 A42 42 0 0 1 0 42 Z" fill="#FFFFFF" className="dark:fill-slate-900" stroke={accentStroke} strokeWidth="2.5" />
              <line x1="0" y1="0" x2="0" y2="-24" stroke={accentStroke} strokeWidth="2.5" strokeLinecap="round" />
            </g>
            {!fixed && (
              <path d="M-2 -34 L4 -12 L-5 10 L3 30" fill="none" stroke={accentStroke} strokeWidth="2" strokeDasharray="3 3" />
            )}
          </g>
        )}

        {item.sceneKind === 'chairs' && (
          <g transform="translate(260 120)">
            {/* Seesaw plank */}
            <g style={{ transform: fixed ? 'rotate(0deg)' : 'rotate(-11deg)' }} className={transition}>
              <rect x="-130" y="-6" width="260" height="12" rx="4" fill="#FFFFFF" className="dark:fill-slate-900" stroke={accentStroke} strokeWidth="2" />
              <circle cx="-86" cy="-26" r="16" fill={accentStroke} opacity="0.2" stroke={accentStroke} strokeWidth="2" />
              <text x="-86" y="-22" textAnchor="middle" fill={accentStroke} className="text-[11px] font-bold">She</text>
              <rect x="52" y="-42" width="68" height="32" rx="6" fill={accentStroke} opacity="0.2" stroke={accentStroke} strokeWidth="2" />
              <text x="86" y="-22" textAnchor="middle" fill={accentStroke} className="text-[11px] font-bold">
                {fixed ? 'is' : 'are'}
              </text>
            </g>
            <polygon points="0,6 -16,34 16,34" fill={accentStroke} opacity="0.7" />
          </g>
        )}

        {item.sceneKind === 'arrow' && (
          <g transform="translate(260 98)">
            <circle cx="-118" cy="0" r="24" fill="#FFFFFF" className="dark:fill-slate-900 stroke-slate-800 dark:stroke-slate-300" strokeWidth="2" />
            <text x="-118" y="4" textAnchor="middle" fill="currentColor" className="text-xs font-bold text-slate-900 dark:text-slate-100">He</text>
            <circle cx="118" cy="0" r="24" fill="#FFFFFF" className="dark:fill-slate-900" stroke={accentStroke} strokeWidth="2" />
            <text x="118" y="4" textAnchor="middle" className="text-xs font-bold" fill={accentStroke}>{fixed ? 'me' : 'I'}</text>
            <path
              d={fixed ? 'M -86 0 L 84 0' : 'M -86 0 Q 0 -46 -40 20 Q -60 40 24 12'}
              fill="none"
              stroke={accentStroke}
              strokeWidth="3"
              strokeLinecap="round"
              className={transition}
            />
            {fixed && <polygon points="90,0 74,-8 74,8" fill={accentStroke} />}
          </g>
        )}

        {item.sceneKind === 'calendar' && (
          <g transform="translate(260 100)">
            <rect x="-136" y="-24" width="272" height="48" rx="8" fill="#FFFFFF" className="dark:fill-slate-900" stroke={accentStroke} strokeWidth="2" />
            {[-90, -45, 0, 45, 90].map((x, i) => (
              <rect
                key={x}
                x={x - 16}
                y={fixed ? -12 : i === 2 ? -22 : -8}
                width="32"
                height="24"
                rx="4"
                fill={accentStroke}
                opacity={fixed ? 0.22 : i === 2 ? 0.55 : 0.14}
                className={transition}
              />
            ))}
            <text x="0" y="46" textAnchor="middle" fill={accentStroke} className="text-xs font-bold">
              {fixed ? 'for five years (duration)' : 'since five years (mismatch)'}
            </text>
          </g>
        )}

        {item.sceneKind === 'catbox' && (
          <g transform="translate(260 116)">
            <g style={{ transform: fixed ? 'rotate(0deg)' : 'rotate(10deg)' }} className={transition}>
              <rect x="-56" y="-12" width="112" height="46" rx="4" fill="#E3C59F" stroke="#182230" strokeWidth="2" />
              <circle cx="0" cy="-30" r="16" fill="#FBBF24" stroke="#182230" strokeWidth="2" />
              <path d="M-12 -40 L-13 -54 L-2 -44 Z M12 -40 L13 -54 L2 -44 Z" fill="#F59E0B" stroke="#182230" strokeWidth="1.6" />
              <text x="0" y="16" textAnchor="middle" fill="#182230" className="text-[11px] font-bold">
                {fixed ? 'sits' : 'sit'}
              </text>
            </g>
          </g>
        )}

        <text x="260" y="170" textAnchor="middle" fill="currentColor" opacity="0.72" className="text-xs text-slate-700 dark:text-slate-300">
          {fixed ? item.fixedLabel : item.brokenLabel}
        </text>
      </svg>
    </div>
  );
}
