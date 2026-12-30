import type { ScenarioId } from '@/src/constants/scenarios';

export type WorldMode = 'talk' | 'interview' | 'vocab' | 'tamil';

export interface TownStopLink {
  id: 'tea_stall' | 'bus_stop' | 'grocery' | 'college' | 'office';
  label: string;
  tamilLabel: string;
  scenarioId: ScenarioId;
  actionLabel: string;
  leftPct: number;
  topPct: number;
  color: string;
}

export const TOWN_STOPS: TownStopLink[] = [
  {
    id: 'tea_stall',
    label: 'Tea Stall',
    tamilLabel: 'டீ கடை',
    scenarioId: 'meeting_friends',
    actionLabel: 'Small talk',
    leftPct: 14,
    topPct: 62,
    color: '#D9432F',
  },
  {
    id: 'bus_stop',
    label: 'Bus Stop',
    tamilLabel: 'பேருந்து நிறுத்தம்',
    scenarioId: 'bus_stand',
    actionLabel: 'Routes & tickets',
    leftPct: 33,
    topPct: 50,
    color: '#E9A820',
  },
  {
    id: 'grocery',
    label: 'Grocery Shop',
    tamilLabel: 'மளிகை கடை',
    scenarioId: 'grocery',
    actionLabel: 'Prices & polite ask',
    leftPct: 51,
    topPct: 62,
    color: '#2F6B4F',
  },
  {
    id: 'college',
    label: 'College Gate',
    tamilLabel: 'கல்லூரி வாசல்',
    scenarioId: 'college_admission',
    actionLabel: 'Ask & introduce',
    leftPct: 69,
    topPct: 48,
    color: '#3D7EA6',
  },
  {
    id: 'office',
    label: 'Town Office',
    tamilLabel: 'அலுவலகம்',
    scenarioId: 'job_interview',
    actionLabel: 'Formal interview',
    leftPct: 86,
    topPct: 58,
    color: '#1C1B19',
  },
];

const SKY_PALETTES: Record<WorldMode, { sky: string; hill: string; road: string; sun: string }> = {
  talk: { sky: '#DDEBF1', hill: '#8FB094', road: '#D4C7AF', sun: '#E9A820' },
  interview: { sky: '#D2E0EA', hill: '#7D9E91', road: '#C6C5BF', sun: '#F2E7CA' },
  vocab: { sky: '#F1DEC0', hill: '#7E9970', road: '#CFBFA2', sun: '#D97B35' },
  tamil: { sky: '#F0CAB8', hill: '#6D856B', road: '#C7B29B', sun: '#D9432F' },
};

interface Props {
  mode: WorldMode;
  onPickStop: (scenarioId: ScenarioId) => void;
}

/**
 * Instant flat notebook SVG street diorama.
 * Rendered before Three.js loads AND permanently in Lite Mode / reduced motion / no WebGL.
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
        aria-label="Illustration of a small South Indian town street with a tea stall, bus stop, grocery shop, college gate, office, and bear mascot."
      >
        {/* Sky & flat sun */}
        <rect width="900" height="420" fill={pal.sky} />
        <circle cx="770" cy="84" r="36" fill={pal.sun} stroke="#1C1B19" strokeWidth="2.5" />

        {/* Distant flat hills & coconut palms */}
        <path
          d="M0 245 Q180 185 370 230 T740 205 L900 225 L900 420 L0 420 Z"
          fill={pal.hill}
          stroke="#1C1B19"
          strokeWidth="2.5"
        />

        {/* Road & footpath */}
        <rect x="0" y="292" width="900" height="128" fill={pal.road} stroke="#1C1B19" strokeWidth="2.5" />
        <line x1="0" y1="348" x2="900" y2="348" stroke="#1C1B19" strokeWidth="2" strokeDasharray="18 14" opacity="0.55" />

        {/* 1. Tea Stall (left) */}
        <g transform="translate(58, 178)" className="cursor-pointer" onClick={() => onPickStop('meeting_friends')}>
          <rect x="0" y="34" width="128" height="86" fill="#FFFDF8" stroke="#1C1B19" strokeWidth="3" />
          <polygon points="-10,34 138,34 126,6 2,6" fill="#D9432F" stroke="#1C1B19" strokeWidth="3" />
          <rect x="14" y="62" width="100" height="14" fill="#E9A820" stroke="#1C1B19" strokeWidth="2.5" />
          <rect x="22" y="76" width="84" height="44" fill="#B8804C" stroke="#1C1B19" strokeWidth="2.5" />
          {/* Steam kettle */}
          <rect x="52" y="48" width="22" height="14" rx="2" fill="#3D7EA6" stroke="#1C1B19" strokeWidth="2" />
          <text x="64" y="26" textAnchor="middle" fill="#FFFDF8" fontSize="12" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">TEA STALL</text>
        </g>

        {/* 2. Bus Stop shelter */}
        <g transform="translate(228, 188)" className="cursor-pointer" onClick={() => onPickStop('bus_stand')}>
          <rect x="6" y="18" width="124" height="14" fill="#E9A820" stroke="#1C1B19" strokeWidth="3" />
          <rect x="16" y="32" width="8" height="78" fill="#1C1B19" />
          <rect x="112" y="32" width="8" height="78" fill="#1C1B19" />
          <rect x="24" y="80" width="88" height="12" fill="#D9432F" stroke="#1C1B19" strokeWidth="2.5" />
          {/* Bus stop post */}
          <rect x="138" y="30" width="5" height="82" fill="#1C1B19" />
          <circle cx="140.5" cy="24" r="13" fill="#D9432F" stroke="#1C1B19" strokeWidth="2.5" />
          <text x="140.5" y="28" textAnchor="middle" fill="#FFFDF8" fontSize="9" fontWeight="700" fontFamily="IBM Plex Mono, monospace">BUS</text>
        </g>

        {/* 3. Grocery Shop */}
        <g transform="translate(396, 168)" className="cursor-pointer" onClick={() => onPickStop('grocery')}>
          <rect x="0" y="38" width="134" height="92" fill="#F6E7C5" stroke="#1C1B19" strokeWidth="3" />
          <rect x="-6" y="22" width="146" height="20" fill="#2F6B4F" stroke="#1C1B19" strokeWidth="3" />
          <rect x="16" y="58" width="102" height="28" fill="#FFFDF8" stroke="#1C1B19" strokeWidth="2.5" />
          <circle cx="34" cy="108" r="10" fill="#D9432F" stroke="#1C1B19" strokeWidth="2" />
          <circle cx="58" cy="108" r="10" fill="#E9A820" stroke="#1C1B19" strokeWidth="2" />
          <circle cx="82" cy="108" r="10" fill="#2F6B4F" stroke="#1C1B19" strokeWidth="2" />
          <text x="67" y="36" textAnchor="middle" fill="#FFFDF8" fontSize="11" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">PROVISION</text>
        </g>

        {/* 4. College Gate */}
        <g transform="translate(566, 152)" className="cursor-pointer" onClick={() => onPickStop('college_admission')}>
          <rect x="0" y="38" width="24" height="108" fill="#FFFDF8" stroke="#1C1B19" strokeWidth="3" />
          <rect x="108" y="38" width="24" height="108" fill="#FFFDF8" stroke="#1C1B19" strokeWidth="3" />
          <path d="M-4 38 L136 38 L122 10 L10 10 Z" fill="#3D7EA6" stroke="#1C1B19" strokeWidth="3" />
          <rect x="28" y="64" width="76" height="82" fill="none" stroke="#1C1B19" strokeWidth="3" />
          <line x1="66" y1="64" x2="66" y2="146" stroke="#1C1B19" strokeWidth="2.5" />
          <text x="66" y="29" textAnchor="middle" fill="#FFFDF8" fontSize="11" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">COLLEGE</text>
        </g>

        {/* 5. Town Office */}
        <g transform="translate(728, 128)" className="cursor-pointer" onClick={() => onPickStop('job_interview')}>
          <rect x="0" y="22" width="128" height="148" fill="#E8DFCE" stroke="#1C1B19" strokeWidth="3" />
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
                stroke="#1C1B19"
                strokeWidth="2"
              />
            ))
          )}
          <rect x="48" y="132" width="32" height="38" fill="#D9432F" stroke="#1C1B19" strokeWidth="2.5" />
        </g>

        {/* Bear Mascot waving on sidewalk */}
        <g transform="translate(462, 266)">
          <ellipse cx="22" cy="70" rx="22" ry="6" fill="#1C1B19" opacity="0.22" />
          {/* Ears */}
          <circle cx="9" cy="10" r="8" fill="#8C5A34" stroke="#1C1B19" strokeWidth="2.5" />
          <circle cx="35" cy="10" r="8" fill="#8C5A34" stroke="#1C1B19" strokeWidth="2.5" />
          {/* Body */}
          <rect x="8" y="34" width="28" height="32" rx="8" fill="#D9432F" stroke="#1C1B19" strokeWidth="2.5" />
          {/* Head */}
          <circle cx="22" cy="22" r="16" fill="#9E6A40" stroke="#1C1B19" strokeWidth="2.5" />
          <ellipse cx="22" cy="27" rx="8" ry="6" fill="#F2E2C9" />
          <circle cx="16" cy="20" r="2.2" fill="#1C1B19" />
          <circle cx="28" cy="20" r="2.2" fill="#1C1B19" />
          <circle cx="22" cy="25" r="2.4" fill="#1C1B19" />
          {/* Waving arm */}
          <path d="M36 42 L48 26" stroke="#9E6A40" strokeWidth="8" strokeLinecap="round" />
          <path d="M36 42 L48 26" stroke="#1C1B19" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </g>

        {/* Small town bus driving on the road */}
        <g transform="translate(155, 316)">
          <rect x="0" y="0" width="94" height="42" rx="5" fill="#D9432F" stroke="#1C1B19" strokeWidth="3" />
          <rect x="6" y="7" width="20" height="14" fill="#E7F0F4" stroke="#1C1B19" strokeWidth="2" />
          <rect x="32" y="7" width="20" height="14" fill="#E7F0F4" stroke="#1C1B19" strokeWidth="2" />
          <rect x="58" y="7" width="28" height="14" fill="#E7F0F4" stroke="#1C1B19" strokeWidth="2" />
          <circle cx="22" cy="42" r="9" fill="#1C1B19" />
          <circle cx="72" cy="42" r="9" fill="#1C1B19" />
          <circle cx="22" cy="42" r="3.5" fill="#F6F0E4" />
          <circle cx="72" cy="42" r="3.5" fill="#F6F0E4" />
        </g>
      </svg>
    </div>
  );
}
