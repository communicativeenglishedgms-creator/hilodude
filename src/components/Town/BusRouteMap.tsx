import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Lock, Play } from 'lucide-react';
import {
  getOrderedScenarios,
  getScenarioDetails,
  getScenarioUnlockStatus,
  getStoredEntryStars,
  TIER_REQUIREMENTS,
  type ScenarioDef,
  type ScenarioProgressEntry,
} from '@/src/constants/scenarios';
import { useAppStore } from '@/src/store/useAppStore';
import { isLowEndDevice } from '@/src/utils/deviceCapabilities';
import { BusLineIcon, TicketLineIcon } from '@/src/components/Icons/NotebookIcons';

const TOWN_NAMES: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Market Town',
  2: 'Station Quarter',
  3: 'Bazaar Street',
  4: 'Hospital and Airport Road',
  5: 'Civic Square',
};

interface BusRouteMapProps {
  completedMap: Record<string, ScenarioProgressEntry & { bestScore?: number }>;
  userXp: number;
  isAdmin: boolean;
  onStartScenario: (scene: ScenarioDef) => void;
}

/**
 * Winding bus-route map across all 5 towns and 20 stops.
 * Flat colour only — zero borders, zero shadows, zero tags.
 * A bus marker drives down the route track as the learner scrolls the map.
 * Preserves the exact existing unlock logic from scenarios.ts.
 */
export function BusRouteMap({
  completedMap,
  userXp,
  isAdmin,
  onStartScenario,
}: BusRouteMapProps) {
  const ordered = useMemo(() => getOrderedScenarios(), []);
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const still = reducedMotion || isLowEndDevice();

  const routeRef = useRef<HTMLDivElement | null>(null);
  const busRef = useRef<HTMLDivElement | null>(null);

  const currentStop = useMemo(() => {
    return (
      ordered.find((s) => {
        const u = getScenarioUnlockStatus(s, completedMap, userXp, isAdmin);
        return u.unlocked && getStoredEntryStars(completedMap[s.id]) < 2;
      }) || ordered[0]
    );
  }, [ordered, completedMap, userXp, isAdmin]);

  const [selectedId, setSelectedId] = useState<string>(currentStop.id);
  const selected = ordered.find((s) => s.id === selectedId) || currentStop;
  const selectedUnlock = getScenarioUnlockStatus(selected, completedMap, userXp, isAdmin);
  const selectedEntry = completedMap[selected.id];
  const selectedStars = getStoredEntryStars(selectedEntry);
  const selectedDetails = getScenarioDetails(selected);

  const tiers: Array<1 | 2 | 3 | 4 | 5> = [1, 2, 3, 4, 5];

  useEffect(() => {
    const routeEl = routeRef.current;
    const busEl = busRef.current;
    if (!routeEl || !busEl) return;

    if (still) {
      busEl.style.transform = 'translate3d(0, 0, 0)';
      return;
    }

    let rafId = 0;
    const updateBus = () => {
      rafId = 0;
      const rect = routeEl.getBoundingClientRect();
      const viewH = window.innerHeight || 800;
      const travel = Math.max(1, rect.height - 44);
      const passed = viewH * 0.45 - rect.top;
      const progress = Math.max(0, Math.min(1, passed / Math.max(1, rect.height)));
      busEl.style.transform = `translate3d(0, ${(progress * travel).toFixed(1)}px, 0)`;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateBus);
    };

    updateBus();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [still]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Winding bus route with scroll-driven bus marker */}
      <div ref={routeRef} className="lg:col-span-8 relative pl-10 sm:pl-12 space-y-6">
        {/* Vertical route spine + moving flat bus */}
        <div
          aria-hidden="true"
          className="absolute left-[14px] sm:left-[18px] top-3 bottom-3 w-[4px] bg-[#D9432F] rounded-[2px]"
        />
        <div
          ref={busRef}
          aria-hidden="true"
          className="absolute left-[2px] sm:left-[6px] top-0 w-7 h-7 rounded-[4px] bg-[#E9A820] text-[#1C1B19] flex items-center justify-center z-20 will-change-transform"
        >
          <BusLineIcon size={18} />
        </div>

        {tiers.map((tier, tierIdx) => {
          const req = TIER_REQUIREMENTS[tier];
          const stops = ordered.filter((s) => getScenarioDetails(s).tier === tier);
          const reverseDesktopRow = tierIdx % 2 === 1;
          return (
            <section key={tier} className="nb-surface p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display font-extrabold text-xl sm:text-2xl text-[var(--nb-ink)]">
                  {TOWN_NAMES[tier]}
                </h3>
                <span className="text-xs font-bold text-[var(--nb-ink-soft)]">
                  {req.title}
                </span>
              </div>

              <div className="relative">
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute left-8 right-8 top-6 h-[3px] bg-[var(--nb-paper-muted)]"
                />
                <div
                  aria-hidden="true"
                  className="sm:hidden absolute left-[22px] top-6 bottom-6 w-[3px] bg-[var(--nb-paper-muted)]"
                />

                <div
                  className={`flex flex-col sm:grid sm:grid-cols-4 gap-3 relative z-10 ${
                    reverseDesktopRow ? 'sm:[direction:rtl]' : ''
                  }`}
                >
                  {stops.map((scene) => {
                    const entry = completedMap[scene.id];
                    const stars = getStoredEntryStars(entry);
                    const unlock = getScenarioUnlockStatus(scene, completedMap, userXp, isAdmin);
                    const isPassed = stars >= 2;
                    const isCurrent = scene.id === currentStop.id;
                    const isSelected = scene.id === selected.id;

                    return (
                      <button
                        key={scene.id}
                        type="button"
                        onClick={() => setSelectedId(scene.id)}
                        style={{ direction: 'ltr' }}
                        className={`text-left flex sm:flex-col items-center gap-3 sm:gap-2 p-2.5 rounded-[4px] cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[var(--nb-mode-tint)]'
                            : 'hover:bg-[var(--nb-paper)]'
                        }`}
                      >
                        <span
                          className={`w-11 h-11 rounded-[4px] flex items-center justify-center shrink-0 text-sm font-extrabold relative ${
                            isPassed
                              ? 'bg-[#2F6B4F] text-[#FFFAF0]'
                              : isCurrent
                                ? 'bg-[#D9432F] text-[#FFFAF0]'
                                : unlock.unlocked
                                  ? 'bg-[var(--nb-paper-muted)] text-[var(--nb-ink)]'
                                  : 'bg-[#DFD6C5] text-[#575248]'
                          }`}
                        >
                          {isPassed ? (
                            <TicketLineIcon size={20} />
                          ) : isCurrent ? (
                            <BusLineIcon size={20} />
                          ) : !unlock.unlocked ? (
                            <Lock className="w-4 h-4" />
                          ) : (
                            <span>{unlock.orderIndex}</span>
                          )}
                          {isPassed && (
                            <span
                              aria-label="Ticket punched"
                              className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#E9A820] flex items-center justify-center text-[#1C1B19]"
                            >
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          )}
                        </span>

                        <div className="min-w-0 sm:text-center flex-1 sm:flex-none">
                          <p className="font-display font-bold text-sm leading-tight text-[var(--nb-ink)] truncate sm:line-clamp-2">
                            {scene.title}
                          </p>
                          <p className="text-xs font-bold text-[var(--nb-ink-soft)] mt-0.5">
                            {isPassed
                              ? `${stars} of 3 punched`
                              : isCurrent
                                ? 'Next stop'
                                : unlock.unlocked
                                  ? 'Open'
                                  : 'Locked'}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Selected stop ticket preview panel */}
      <aside className="lg:col-span-4 lg:sticky lg:top-24">
        <div className="nb-surface p-6 space-y-5">
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-[var(--nb-ink-soft)]">
              {TOWN_NAMES[selectedUnlock.tier as 1 | 2 | 3 | 4 | 5]}
            </p>
            <h3 className="font-display font-extrabold text-2xl leading-tight text-[var(--nb-ink)]">
              {selected.title}
            </h3>
            <p className="text-sm leading-relaxed text-[var(--nb-ink-soft)]">
              {selected.subtitle}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-2.5 text-sm">
            <div className="p-3 rounded-[4px] bg-[var(--nb-paper)]">
              <dt className="text-xs text-[var(--nb-ink-soft)] font-bold">Meet</dt>
              <dd className="font-bold text-[var(--nb-ink)] mt-0.5">{selected.npcName}</dd>
            </div>
            <div className="p-3 rounded-[4px] bg-[var(--nb-paper)]">
              <dt className="text-xs text-[var(--nb-ink-soft)] font-bold">Length</dt>
              <dd className="font-bold text-[var(--nb-ink)] mt-0.5">~{selectedDetails.estimatedMinutes} min</dd>
            </div>
            <div className="p-3 rounded-[4px] bg-[var(--nb-paper)]">
              <dt className="text-xs text-[var(--nb-ink-soft)] font-bold">Stars</dt>
              <dd className="font-bold text-[var(--nb-ink)] mt-0.5">{selectedStars} of 3</dd>
            </div>
            <div className="p-3 rounded-[4px] bg-[var(--nb-paper)]">
              <dt className="text-xs text-[var(--nb-ink-soft)] font-bold">Best score</dt>
              <dd className="font-bold text-[var(--nb-ink)] mt-0.5">
                {selectedEntry?.bestScore ? `${selectedEntry.bestScore}%` : 'Not played'}
              </dd>
            </div>
          </dl>

          {!selectedUnlock.unlocked ? (
            <div className="p-4 rounded-[4px] bg-[#F6E7C5] text-[#1C1B19] text-sm space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <Lock className="w-4 h-4 shrink-0" />
                How to unlock this stop
              </p>
              <p className="text-xs leading-relaxed">{selectedUnlock.reason}</p>
            </div>
          ) : (
            <p className="text-xs font-bold text-[var(--nb-ink-soft)]">
              {selected.tasks.length} speaking goals · Badge: {selected.badgeName}
            </p>
          )}

          <button
            type="button"
            onClick={() => onStartScenario(selected)}
            className={`w-full min-h-[48px] nb-btn font-bold text-base inline-flex items-center justify-center gap-2 ${
              selectedUnlock.unlocked ? 'nb-btn-red' : 'nb-btn-paper'
            }`}
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{selectedUnlock.unlocked ? 'Start stop' : 'Preview stop'}</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
