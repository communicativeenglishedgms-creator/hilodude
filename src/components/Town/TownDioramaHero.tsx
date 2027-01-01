import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import type { ScenarioId } from '@/src/constants/scenarios';
import { useAppStore } from '@/src/store/useAppStore';
import { isLowEndDevice } from '@/src/utils/deviceCapabilities';
import { TOWN_STOPS, TownDioramaStaticSvg, type WorldMode } from './TownDioramaStaticSvg';

const TownDiorama3D = lazy(() => import('./TownDiorama3D'));

const MODE_OPTIONS: Array<{ id: WorldMode; label: string; timeLabel: string; dot: string }> = [
  { id: 'talk', label: 'Talk', timeLabel: 'Morning', dot: '#D9432F' },
  { id: 'interview', label: 'Interview', timeLabel: 'Cool office', dot: '#3D7EA6' },
  { id: 'vocab', label: 'Vocabulary', timeLabel: 'Evening market', dot: '#2F6B4F' },
  { id: 'tamil', label: 'Tamil', timeLabel: 'Sunset', dot: '#E9A820' },
];

interface TownDioramaHeroProps {
  onOpenScenario: (scenarioId: ScenarioId) => void;
}

function canUseWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export function TownDioramaHero({ onOpenScenario }: TownDioramaHeroProps) {
  const { worldMode, setWorldMode, reducedMotion } = useAppStore();
  const [mount3D, setMount3D] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  const allow3D = !isLowEndDevice() && !reducedMotion && !webglFailed;

  useEffect(() => {
    if (!allow3D || !canUseWebGL()) {
      setMount3D(false);
      return;
    }
    const id = window.setTimeout(() => setMount3D(true), 220);
    return () => window.clearTimeout(id);
  }, [allow3D]);

  const handleFallback = useCallback(() => {
    setWebglFailed(true);
    setMount3D(false);
  }, []);

  return (
    <div className="space-y-4">
      {/* Mode world switcher — flat solid buttons, no eyebrow/uppercase label */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-bold text-[var(--nb-ink-soft)]">
          Switch your mode
        </span>
        <div
          role="group"
          aria-label="Switch colour world"
          className="inline-flex flex-wrap gap-2"
        >
          {MODE_OPTIONS.map((opt) => {
            const active = worldMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setWorldMode(opt.id)}
                className={`px-3 min-h-[38px] text-sm font-bold inline-flex items-center gap-2 nb-btn ${
                  active ? 'nb-btn-ink' : 'nb-btn-paper'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                  style={{ backgroundColor: opt.dot }}
                />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Pure flat diorama frame — zero borders, zero shadows */}
      <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] min-h-[260px] rounded-[4px] overflow-hidden bg-[var(--nb-mode-sky)]">
        {mount3D && allow3D ? (
          <Suspense fallback={<TownDioramaStaticSvg mode={worldMode} onPickStop={onOpenScenario} />}>
            <TownDiorama3D mode={worldMode} onPickStop={onOpenScenario} onFallback={handleFallback} />
          </Suspense>
        ) : (
          <TownDioramaStaticSvg mode={worldMode} onPickStop={onOpenScenario} />
        )}
      </div>

      {/* Plain keyboard-accessible building buttons (no borders, no shadows) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2" role="group" aria-label="Town buildings">
        {TOWN_STOPS.map((stop) => (
          <button
            key={stop.id}
            type="button"
            onClick={() => onOpenScenario(stop.scenarioId)}
            className="text-left px-3 py-3 min-h-[54px] nb-btn nb-btn-paper flex flex-col justify-between"
          >
            <span className="font-display font-bold text-sm leading-tight truncate flex items-center gap-2">
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                style={{ backgroundColor: stop.color }}
              />
              {stop.label}
            </span>
            <span className="text-xs text-[var(--nb-ink-soft)] leading-tight mt-1 truncate">
              {stop.actionLabel}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
