import type { ScenarioId } from '@/src/constants/scenarios';

export type WorldMode = 'talk' | 'interview' | 'vocab' | 'tamil';

export const REAL_LIFE_SCENARIO_HANDOFF_KEY = 'hilodude_open_scenario_v1';

export interface TownStopLink {
  id: 'tea_stall' | 'bus_stop' | 'grocery' | 'college' | 'office';
  label: string;
  scenarioId: ScenarioId;
  actionLabel: string;
  color: string;
}

export const TOWN_STOPS: TownStopLink[] = [
  { id: 'tea_stall', label: 'Tea stall', scenarioId: 'meeting_friends', actionLabel: 'Small talk', color: '#D9432F' },
  { id: 'bus_stop', label: 'Bus stop', scenarioId: 'bus_stand', actionLabel: 'Routes and tickets', color: '#E9A820' },
  { id: 'grocery', label: 'Grocery shop', scenarioId: 'grocery', actionLabel: 'Prices and polite ask', color: '#2F6B4F' },
  { id: 'college', label: 'College gate', scenarioId: 'college_admission', actionLabel: 'Ask and introduce', color: '#3D7EA6' },
  { id: 'office', label: 'Office', scenarioId: 'job_interview', actionLabel: 'Formal interview', color: '#1C1B19' },
];

const SKY_PALETTES: Record<WorldMode, { sky: string; hill: string; road: string; sun: string }> = {
  talk: { sky: '#DBEAF2', hill: '#8FB094', road: '#D4C7AF', sun: '#E9A820' },
  interview: { sky: '#CDE0EA', hill: '#7D9E91', road: '#C6C5BF', sun: '#F2E7CA' },
  vocab: { sky: '#F0DEC1', hill: '#7E9970', road: '#CFBFA2', sun: '#D97B35' },
  tamil: { sky: '#F0CBB8', hill: '#6D856B', road: '#C7B29B', sun: '#D9432F' },
};

interface Props {
  mode: WorldMode;
  onPickStop: (scenarioId: ScenarioId) => void;
}

/**
 * Simple flat-shape South Indian street illustration — zero outlines, zero shadows, zero gradients.
 */
export function TownDioramaStaticSvg({ mode, onPickStop }: Props) {
  const pal = SKY_PALETTES[mode];
  return (
    <div className="relative w-full h-full overflow-hidden" style={{ backgroundColor: pal.sky }}>
      <svg
        viewBox="0 0 900 420"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
        role="img"
        aria-label="Simple flat illustration of a South Indian town street with a tea stall, bus stop, grocery shop, college gate, office, and bear mascot"
      >
        <rect width="900" height="420" fill={pal.sky} />
        <circle cx="772" cy="82" r="36" fill={pal.sun} />

        {/* Distant flat hills */}
        <path d="M0 248 Q190 190 380 232 T760 206 L900 226 L900 420 L0 420 Z" fill={pal.hill} />

        {/* Flat road */}
        <rect x="0" y="294" width="900" height="126" fill={pal.road} />
        <rect x="42" y="346" width="68" height="6" fill="#F6F0E4" />
        <rect x="172" y="346" width="68" height="6" fill="#F6F0E4" />
        <rect x="302" y="346" width="68" height="6" fill="#F6F0E4" />
        <rect x="432" y="346" width="68" height="6" fill="#F6F0E4" />
        <rect x="562" y="346" width="68" height="6" fill="#F6F0E4" />
        <rect x="692" y="346" width="68" height="6" fill="#F6F0E4" />
        <rect x="822" y="346" width="68" height="6" fill="#F6F0E4" />

        {/* Tea stall */}
        <g transform="translate(58, 178)" className="cursor-pointer" onClick={() => onPickStop('meeting_friends')}>
          <rect x="0" y="34" width="128" height="86" fill="#FFFAF0" />
          <polygon points="-8,34 136,34 126,6 2,6" fill="#D9432F" />
          <rect x="14" y="62" width="100" height="14" fill="#E9A820" />
          <rect x="22" y="76" width="84" height="44" fill="#9E6A40" />
          <rect x="52" y="48" width="22" height="14" rx="2" fill="#3D7EA6" />
        </g>

        {/* Bus stop */}
        <g transform="translate(228, 188)" className="cursor-pointer" onClick={() => onPickStop('bus_stand')}>
          <rect x="6" y="18" width="124" height="14" fill="#E9A820" />
          <rect x="16" y="32" width="8" height="78" fill="#1C1B19" />
          <rect x="112" y="32" width="8" height="78" fill="#1C1B19" />
          <rect x="24" y="80" width="88" height="12" fill="#D9432F" />
          <rect x="138" y="30" width="5" height="80" fill="#1C1B19" />
          <circle cx="140.5" cy="24" r="13" fill="#D9432F" />
        </g>

        {/* Grocery shop */}
        <g transform="translate(396, 168)" className="cursor-pointer" onClick={() => onPickStop('grocery')}>
          <rect x="0" y="38" width="134" height="92" fill="#F2E2BF" />
          <rect x="-6" y="20" width="146" height="20" fill="#2F6B4F" />
          <rect x="16" y="58" width="102" height="28" fill="#FFFAF0" />
          <circle cx="34" cy="108" r="11" fill="#D9432F" />
          <circle cx="62" cy="108" r="11" fill="#E9A820" />
          <circle cx="90" cy="108" r="11" fill="#2F6B4F" />
        </g>

        {/* College gate */}
        <g transform="translate(566, 152)" className="cursor-pointer" onClick={() => onPickStop('college_admission')}>
          <rect x="0" y="38" width="24" height="108" fill="#FFFAF0" />
          <rect x="108" y="38" width="24" height="108" fill="#FFFAF0" />
          <polygon points="-4,38 136,38 122,10 10,10" fill="#3D7EA6" />
          <rect x="30" y="64" width="72" height="82" fill="#C9C0AD" />
        </g>

        {/* Office */}
        <g transform="translate(728, 128)" className="cursor-pointer" onClick={() => onPickStop('job_interview')}>
          <rect x="0" y="22" width="128" height="148" fill="#E8DFCE" />
          <rect x="-4" y="10" width="136" height="16" fill="#1C1B19" />
          {[0, 1, 2].map((row) =>
            [0, 1, 2].map((col) => (
              <rect
                key={`${row}-${col}`}
                x={18 + col * 34}
                y={40 + row * 32}
                width="20"
                height="20"
                fill="#3D7EA6"
              />
            ))
          )}
          <rect x="48" y="132" width="32" height="38" fill="#D9432F" />
        </g>

        {/* Bear mascot */}
        <g transform="translate(462, 266)">
          <circle cx="9" cy="10" r="8" fill="#7D4E2B" />
          <circle cx="35" cy="10" r="8" fill="#7D4E2B" />
          <rect x="8" y="34" width="28" height="34" rx="4" fill="#D9432F" />
          <circle cx="22" cy="22" r="16" fill="#9E6A40" />
          <ellipse cx="22" cy="27" rx="8" ry="6" fill="#F2E2C9" />
          <circle cx="16" cy="20" r="2.2" fill="#1C1B19" />
          <circle cx="28" cy="20" r="2.2" fill="#1C1B19" />
          <circle cx="22" cy="25" r="2.4" fill="#1C1B19" />
          <path d="M36 42 L49 25" stroke="#9E6A40" strokeWidth="8" strokeLinecap="round" />
        </g>

        {/* Town bus */}
        <g transform="translate(155, 316)">
          <rect x="0" y="0" width="96" height="42" rx="4" fill="#D9432F" />
          <rect x="6" y="7" width="22" height="14" fill="#DBEAF2" />
          <rect x="34" y="7" width="22" height="14" fill="#DBEAF2" />
          <rect x="62" y="7" width="26" height="14" fill="#DBEAF2" />
          <circle cx="22" cy="42" r="9" fill="#1C1B19" />
          <circle cx="72" cy="42" r="9" fill="#1C1B19" />
        </g>
      </svg>
    </div>
  );
}
