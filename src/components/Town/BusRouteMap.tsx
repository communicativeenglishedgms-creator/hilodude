import { useMemo, useState } from 'react';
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
import { BusLineIcon, TicketLineIcon } from '@/src/components/Icons/NotebookIcons';

const TOWN_NAMES: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Market Town',
  2: 'Station Quarter',
  3: 'Bazaar Street',
  4: 'Hospital & Airport Road',
  5: 'Civic Square',
};

interface BusRouteMapProps {
  completedMap: Record<string, ScenarioProgressEntry & { bestScore?: number }>;
  userXp: number;
  isAdmin: boolean;
  onStartScenario: (scene: ScenarioDef) => void;
}

/**
 * Winding bus-route map across all 5 levels (towns) and 20 scenarios (stops).
 * Preserves the exact existing unlock logic from scenarios.ts.
 * Horizontal serpentine on desktop, clean vertical route line on mobile.
 */
export function BusRouteMap({
  completedMap,
  userXp,
  isAdmin,
  onStartScenario,
}: BusRouteMapProps) {
  const ordered = useMemo(() => getOrderedScenarios(), []);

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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Winding bus route */}
      <div className="lg:col-span-8 space-y-6">
        {tiers.map((tier, tierIdx) => {
          const req = TIER_REQUIREMENTS[tier];
          const stops = ordered.filter((s) => getScenarioDetails(s).tier === tier);
          const reverseDesktopRow = tierIdx % 2 === 1;
          return (
            <section key={tier} className="nb-card-flat p-4 sm:p-5 bg-[var(--nb-paper-card)] relative">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 mb-4 border-b-2 border-dashed border-[var(--pop-border)]/40">
                <div className="flex items-center gap-2.5">
                  <span className="nb-tag bg-[#E9A820] text-[#1C1B19]">
                    Town {tier}
                  </span>
                  <h3 className="font-display font-extrabold text-xl">
                    {TOWN_NAMES[tier]}
                  </h3>
                </div>
                <span className="font-mono-num text-xs font-bold text-[var(--nb-ink-soft)]">
                  {req.title}
                </span>
              </div>

              {/* Winding stops: vertical list on mobile, serpentine 4-stop row on desktop */}
              <div className="relative">
                {/* Connecting dashed route line */}
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute left-8 right-8 top-6 border-t-[3px] border-dashed border-[#D9432F]"
                />
                <div
                  aria-hidden="true"
                  className="sm:hidden absolute left-[22px] top-6 bottom-6 border-l-[3px] border-dashed border-[#D9432F]"
                />

                <div
                  className={`flex flex-col sm:grid sm:grid-cols-4 gap-3 sm:gap-3 relative z-10 ${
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
                        className={`text-left flex sm:flex-col items-center sm:items-center gap-3 sm:gap-2 p-2.5 rounded-[6px] border-2 cursor-pointer transition-all ${
                          isSelected
                            ? 'border-[var(--pop-border)] bg-[var(--nb-mode-tint)] shadow-[3px_3px_0_var(--pop-border)]'
                            : 'border-transparent hover:border-[var(--pop-border)]/40 hover:bg-[var(--nb-paper-muted)]/60'
                        }`}
                      >
                        {/* Stop node: punched ticket / bus marker / lock */}
                        <span
                          className={`w-11 h-11 rounded-[5px] border-2 border-[var(--pop-border)] flex items-center justify-center shrink-0 font-mono-num text-xs font-extrabold relative ${
                            isPassed
                              ? 'bg-[#2F6B4F] text-[#FFFDF8]'
                              : isCurrent
                                ? 'bg-[#D9432F] text-[#FFFDF8]'
                                : unlock.unlocked
                                  ? 'bg-[#FFFDF8] text-[#1C1B19]'
                                  : 'bg-[#EBE3D2] text-[#4E4A42]'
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
                              className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#E9A820] border border-[#1C1B19] flex items-center justify-center text-[#1C1B19]"
                            >
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          )}
                        </span>

                        <div className="min-w-0 sm:text-center flex-1 sm:flex-none">
                          <p className="font-display font-bold text-sm leading-tight truncate sm:line-clamp-2">
                            {unlock.orderIndex}. {scene.title}
                          </p>
                          <p className="font-mono-num text-[11px] font-bold text-[var(--nb-ink-soft)] mt-0.5">
                            {isPassed
                              ? `${stars}/3 · Punched`
                              : isCurrent
                                ? 'Bus here now'
                                : unlock.unlocked
                                  ? 'Open stop'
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

      {/* Selected stop ticket preview panel (sticky on desktop) */}
      <aside className="lg:col-span-4 lg:sticky lg:top-20">
        <div className="nb-card p-5 space-y-4">
          <div className="flex items-start justify-between gap-2 pb-3 border-b-2 border-dashed border-[var(--pop-border)]/45">
            <div>
              <p className="font-mono-num text-[11px] font-bold uppercase text-[var(--nb-ink-soft)]">
                Stop #{selectedUnlock.orderIndex} · Town {selectedUnlock.tier}
              </p>
              <h3 className="font-display font-extrabold text-2xl leading-tight mt-0.5">
                {selected.title}
              </h3>
            </div>
            <span
              className={`nb-tag ${
                selectedStars >= 2
                  ? 'bg-[#2F6B4F] text-[#FFFDF8]'
                  : selectedUnlock.unlocked
                    ? 'bg-[#E9A820] text-[#1C1B19]'
                    : 'bg-[#EBE3D2] text-[#1C1B19]'
              }`}
            >
              {selectedStars >= 2 ? 'Punched' : selectedUnlock.unlocked ? 'Open' : 'Locked'}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-[var(--nb-ink-soft)]">
            {selected.subtitle}
          </p>

          <dl className="grid grid-cols-2 gap-2.5 text-xs font-mono-num">
            <div className="p-2.5 border-2 border-[var(--pop-border)] rounded-[4px] bg-[var(--nb-paper)]">
              <dt className="text-[var(--nb-ink-soft)] font-medium">Meet</dt>
              <dd className="font-bold mt-0.5">{selected.npcName}</dd>
            </div>
            <div className="p-2.5 border-2 border-[var(--pop-border)] rounded-[4px] bg-[var(--nb-paper)]">
              <dt className="text-[var(--nb-ink-soft)] font-medium">Length</dt>
              <dd className="font-bold mt-0.5">~{selectedDetails.estimatedMinutes} min</dd>
            </div>
            <div className="p-2.5 border-2 border-[var(--pop-border)] rounded-[4px] bg-[var(--nb-paper)]">
              <dt className="text-[var(--nb-ink-soft)] font-medium">Stars</dt>
              <dd className="font-bold mt-0.5">{selectedStars} / 3</dd>
            </div>
            <div className="p-2.5 border-2 border-[var(--pop-border)] rounded-[4px] bg-[var(--nb-paper)]">
              <dt className="text-[var(--nb-ink-soft)] font-medium">Best score</dt>
              <dd className="font-bold mt-0.5">
                {selectedEntry?.bestScore ? `${selectedEntry.bestScore}%` : '—'}
              </dd>
            </div>
          </dl>

          {!selectedUnlock.unlocked ? (
            <div className="p-3.5 border-2 border-[var(--pop-border)] rounded-[5px] bg-[#F6E7C5] text-[#1C1B19] text-sm space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <Lock className="w-4 h-4 shrink-0" />
                How to unlock this stop
              </p>
              <p className="text-xs leading-snug">{selectedUnlock.reason}</p>
            </div>
          ) : (
            <p className="text-xs font-mono-num text-[var(--nb-ink-soft)]">
              Goals: {selected.tasks.length} real-life tasks · Badge: {selected.badgeName}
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
