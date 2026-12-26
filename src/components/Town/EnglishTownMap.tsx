import { lazy, Suspense, useCallback, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Clapperboard,
  Coffee,
  Compass,
  Home,
  Mic,
  Store,
} from 'lucide-react';
import type { BuddyId } from '@/src/types';
import { useAppStore } from '@/src/store/useAppStore';
import { BuddyAvatar } from '@/src/components/Avatar/BuddyAvatar';
import { SpeechService } from '@/src/services/SpeechService';
import { UiSoundService } from '@/src/services/UiSoundService';

const EnglishTownMap3D = lazy(() =>
  import('./EnglishTownMap3D').then((m) => ({ default: m.EnglishTownMap3D }))
);

export type TownBuildingId =
  | 'interview'
  | 'school'
  | 'practice'
  | 'scenarios'
  | 'cinema'
  | 'cafe'
  | 'house';

interface TownBuildingDef {
  id: TownBuildingId;
  label: string;
  shortDesc: string;
  ctaLabel: string;
  icon: typeof Mic;
  xPct: number;
  yPct: number;
  color: string;
  roof: string;
}

const TOWN_BUILDINGS: TownBuildingDef[] = [
  {
    id: 'house',
    label: 'My House',
    shortDesc: 'Decorate your room and see your stickers.',
    ctaLabel: 'Open My House',
    icon: Home,
    xPct: 12,
    yPct: 58,
    color: '#D9648F',
    roof: '#A33E65',
  },
  {
    id: 'school',
    label: 'School',
    shortDesc: 'Learn simple words and daily grammar.',
    ctaLabel: 'Go to School',
    icon: BookOpen,
    xPct: 26,
    yPct: 33,
    color: '#E09A34',
    roof: '#A86E1A',
  },
  {
    id: 'interview',
    label: 'Interview Hall',
    shortDesc: 'Talk with Ananya, Rohan, Nandhini or Karthik.',
    ctaLabel: 'Start Interview',
    icon: Mic,
    xPct: 49,
    yPct: 25,
    color: '#4F60D1',
    roof: '#344199',
  },
  {
    id: 'practice',
    label: 'Practice Park',
    shortDesc: 'Quizzes, speaking studio and mistake fixes.',
    ctaLabel: 'Open Practice',
    icon: Compass,
    xPct: 72,
    yPct: 35,
    color: '#3D9C76',
    roof: '#256E52',
  },
  {
    id: 'scenarios',
    label: 'Real-Life Plaza',
    shortDesc: 'Everyday talks like Mall, School and Train.',
    ctaLabel: 'Visit Plaza',
    icon: Store,
    xPct: 36,
    yPct: 71,
    color: '#D67042',
    roof: '#9C4822',
  },
  {
    id: 'cinema',
    label: 'Cinema',
    shortDesc: 'Watch real clips and type line by line.',
    ctaLabel: 'Enter Cinema',
    icon: Clapperboard,
    xPct: 62,
    yPct: 71,
    color: '#475569',
    roof: '#1E293B',
  },
  {
    id: 'cafe',
    label: 'Buddy Café',
    shortDesc: 'Order politely, solve mysteries, tell stories and echo!',
    ctaLabel: 'Visit Buddy Café',
    icon: Coffee,
    xPct: 86,
    yPct: 58,
    color: '#2F8F9D',
    roof: '#1F636E',
  },
];

interface EnglishTownMapProps {
  buddyId: BuddyId;
  accessory?: string;
  onEnterBuilding: (id: TownBuildingId) => void;
}

const TOWN_VIEW_KEY = 'hilodude_town_view_mode';

function initialUse3D(): boolean {
  try {
    const saved = localStorage.getItem(TOWN_VIEW_KEY);
    if (saved === '2d') return false;
    if (saved === '3d') return true;
  } catch {
    // ignore storage errors
  }
  return true;
}

export function EnglishTownMap({
  buddyId,
  accessory,
  onEnterBuilding,
}: EnglishTownMapProps) {
  const { theme } = useAppStore();
  const isNight = theme === 'dark';

  const [selectedId, setSelectedId] = useState<TownBuildingId>('interview');
  const [bouncedId, setBouncedId] = useState<TownBuildingId | null>(null);
  const [use3D, setUse3D] = useState<boolean>(initialUse3D);
  const [webglUnavailable, setWebglUnavailable] = useState<boolean>(false);

  const selected = TOWN_BUILDINGS.find((b) => b.id === selectedId) || TOWN_BUILDINGS[2];

  const handleFallbackTo2D = useCallback(() => {
    setWebglUnavailable(true);
    setUse3D(false);
  }, []);

  function toggleViewMode() {
    const next = !use3D;
    setUse3D(next);
    try {
      localStorage.setItem(TOWN_VIEW_KEY, next ? '3d' : '2d');
    } catch {
      // ignore storage errors
    }
  }

  const handleSelectById = useCallback((id: TownBuildingId) => {
    const b = TOWN_BUILDINGS.find((item) => item.id === id);
    if (!b) return;
    setSelectedId(b.id);
    setBouncedId(b.id);
    window.setTimeout(() => setBouncedId((prev) => (prev === b.id ? null : prev)), 460);
    UiSoundService.play('pop');
    SpeechService.speak(b.label, { rate: 0.96 });
  }, []);

  return (
    <section aria-label="English Town map" className="space-y-4">
      {/* Interactive 3D Three.js Town Map with automatic / toggleable 2D SVG fallback */}
      <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] min-h-[300px] max-h-[480px] rounded-[28px] overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm bg-sky-200 dark:bg-[#0B1433] transition-colors duration-[1500ms] ease-in-out">
        {!webglUnavailable && (
          <button
            type="button"
            onClick={toggleViewMode}
            className="absolute top-3 right-3 z-40 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-xs font-bold text-slate-800 dark:text-slate-100 shadow cursor-pointer"
          >
            {use3D ? '2D Map' : '3D Town'}
          </button>
        )}

        {use3D && !webglUnavailable ? (
          <Suspense
            fallback={
              <div className="w-full h-full flex items-center justify-center text-sm font-semibold text-slate-700 dark:text-slate-200">
                Loading 3D Town…
              </div>
            }
          >
            <EnglishTownMap3D
              buddyId={buddyId}
              selectedId={selectedId}
              isNight={isNight}
              onSelectBuilding={handleSelectById}
              onEnterBuilding={onEnterBuilding}
              onFallbackTo2D={handleFallbackTo2D}
            />
          </Suspense>
        ) : (
          <>
            <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
              <defs>
                <linearGradient id="townSkyLight" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#93C5FD" />
                  <stop offset="100%" stopColor="#E0F2FE" />
                </linearGradient>
                <linearGradient id="townSkyDark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#090F26" />
                  <stop offset="100%" stopColor="#1B2852" />
                </linearGradient>
              </defs>

              <rect x="0" y="0" width="1000" height="560" className="fill-[url(#townSkyLight)] dark:fill-[url(#townSkyDark)] transition-all duration-[1500ms]" />
              {isNight && (
                <g fill="#FEF9C3" opacity="0.85">
                  <circle cx="110" cy="60" r="2.2" />
                  <circle cx="240" cy="95" r="1.6" />
                  <circle cx="420" cy="48" r="2.0" />
                  <circle cx="620" cy="82" r="1.8" />
                  <circle cx="760" cy="44" r="2.2" />
                </g>
              )}
              <circle
                cx="885"
                cy="78"
                r="38"
                className="fill-amber-200 dark:fill-amber-50 transition-all duration-[1500ms]"
              />

              {/* Soft hills */}
              <path d="M 0 210 Q 250 130 520 195 T 1000 175 L 1000 560 L 0 560 Z" className="fill-emerald-200 dark:fill-slate-800 transition-colors duration-[1500ms]" />
              <path d="M 0 275 Q 300 205 640 260 T 1000 230 L 1000 560 L 0 560 Z" className="fill-emerald-300/85 dark:fill-emerald-950/75 transition-colors duration-[1500ms]" />

              {/* Winding stone paths */}
              <path
                d="M 110 340 C 175 240, 225 215, 290 200 C 370 185, 415 162, 495 162 C 580 162, 635 202, 715 225 C 790 248, 820 315, 870 340"
                fill="none"
                className="stroke-amber-100 dark:stroke-slate-700"
                strokeWidth="38"
                strokeLinecap="round"
              />
              <path
                d="M 120 345 C 215 390, 295 405, 385 405 C 485 405, 545 410, 640 405 C 735 400, 800 375, 865 345"
                fill="none"
                className="stroke-amber-100 dark:stroke-slate-700"
                strokeWidth="34"
                strokeLinecap="round"
              />

              {[
                [62, 235],
                [185, 470],
                [505, 485],
                [805, 215],
                [935, 455],
                [390, 148],
              ].map(([tx, ty]) => (
                <g key={`${tx}-${ty}`} transform={`translate(${tx}, ${ty})`}>
                  <rect x="-4" y="6" width="8" height="20" rx="3" fill="#7C5338" />
                  <circle cx="0" cy="-6" r="20" className="fill-emerald-600/90 dark:fill-emerald-800" />
                  <circle cx="-10" cy="2" r="12" className="fill-emerald-500/90 dark:fill-emerald-700" />
                  <circle cx="10" cy="3" r="12" className="fill-emerald-500/90 dark:fill-emerald-700" />
                </g>
              ))}
            </svg>

            {TOWN_BUILDINGS.map((b) => {
              const Icon = b.icon;
              const active = selectedId === b.id;
              const bouncing = bouncedId === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleSelectById(b.id)}
                  onDoubleClick={() => onEnterBuilding(b.id)}
                  aria-pressed={active}
                  style={{ left: `${b.xPct}%`, top: `${b.yPct}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-400 rounded-2xl transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                    bouncing ? 'scale-125 -translate-y-[62%] z-30' : active ? 'scale-110 z-20' : 'hover:scale-105 z-10'
                  }`}
                >
                  <span
                    className={`relative w-12 h-11 sm:w-16 sm:h-14 rounded-xl flex items-center justify-center text-white shadow-md ${
                      isNight ? 'ring-2 ring-amber-300/60' : ''
                    }`}
                    style={{ backgroundColor: b.color }}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -top-2.5 inset-x-1 h-3 rounded-t-lg"
                      style={{ backgroundColor: b.roof }}
                    />
                    <Icon className="w-6 h-6 sm:w-7 sm:h-7 relative z-10" />
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white text-[11px] sm:text-xs font-bold shadow whitespace-nowrap">
                    {b.label}
                  </span>
                </button>
              );
            })}

            {/* Buddy stands cleanly ABOVE the selected building in 2D too, never covering its label */}
            <div
              aria-hidden="true"
              style={{
                left: `${selected.xPct}%`,
                top: `${Math.max(11, selected.yPct - 15)}%`,
                transition: 'left 560ms cubic-bezier(0.34, 1.25, 0.64, 1), top 560ms cubic-bezier(0.34, 1.25, 0.64, 1)',
              }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30"
            >
              <BuddyAvatar buddyId={buddyId} accessory={accessory} size="xs" interactive={false} />
            </div>
          </>
        )}
      </div>

      {/* Selected Building Entry Action */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
        <div className="min-w-0">
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            {selected.label}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
            {selected.shortDesc}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onEnterBuilding(selected.id)}
          className="w-full sm:w-auto min-h-[52px] px-7 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition-all shrink-0 whitespace-nowrap"
        >
          <span>{selected.ctaLabel}</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </section>
  );
}
