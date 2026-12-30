import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { EXPERIMENTS, type ExperimentId } from './livingEnglishData';
import { LivingEnglishHero } from './LivingEnglishHero';
import { ExperimentNavigation } from './ExperimentNavigation';
import { ExperimentFooterNavigation, ExperimentProgress } from './LivingEnglishControls';
import {
  BreakAndFixExperiment,
  PlaceItExperiment,
  PolitenessDialExperiment,
  TimeSliderExperiment,
  WhoDidWhatExperiment,
} from './Experiments';
import { useAppStore } from '@/src/store/useAppStore';

const PROGRESS_STORAGE_KEY = 'hilodude_living_english_progress_v1';

function readExplored(): Set<ExperimentId> {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    const valid = new Set(EXPERIMENTS.map((e) => e.id));
    return new Set(parsed.filter((id): id is ExperimentId => valid.has(id)));
  } catch {
    return new Set();
  }
}

/**
 * Living English — Signature interactive language laboratory.
 * Zero AI calls. Genuine learner-driven progress persisted in localStorage.
 */
export default function LivingEnglishStudio() {
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const [activeId, setActiveId] = useState<ExperimentId>('time');
  const [completedIds, setCompletedIds] = useState<Set<ExperimentId>>(readExplored);
  const workspaceRef = useRef<HTMLElement | null>(null);

  const currentIndex = Math.max(
    0,
    EXPERIMENTS.findIndex((e) => e.id === activeId)
  );
  const meta = EXPERIMENTS[currentIndex];

  useEffect(() => {
    try {
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(Array.from(completedIds)));
    } catch {
      // ignore storage errors
    }
  }, [completedIds]);

  function markExplored(id: ExperimentId) {
    setCompletedIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }

  function selectExperiment(id: ExperimentId, scrollToWorkspace = false) {
    setActiveId(id);
    if (scrollToWorkspace && workspaceRef.current) {
      workspaceRef.current.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  }

  const prevExp = currentIndex > 0 ? EXPERIMENTS[currentIndex - 1] : null;
  const nextExp = currentIndex < EXPERIMENTS.length - 1 ? EXPERIMENTS[currentIndex + 1] : null;

  return (
    <div className="space-y-10">
      <LivingEnglishHero
        currentIndex={currentIndex}
        total={EXPERIMENTS.length}
        onStart={() => selectExperiment('time', true)}
      />

      {/* Shared interactive workspace */}
      <section
        ref={workspaceRef}
        id="living-english-workspace"
        aria-labelledby="active-experiment-heading"
        className="space-y-8 scroll-mt-20"
      >
        <ExperimentNavigation
          experiments={EXPERIMENTS}
          activeId={activeId}
          completedIds={completedIds}
          onSelect={(id) => selectExperiment(id)}
        />

        {/* Active experiment header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">
              Experiment {meta.number}
            </p>
            <h2
              id="active-experiment-heading"
              className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-900 dark:text-white leading-tight"
            >
              {meta.title}
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {meta.objective}
            </p>
          </div>

          <ExperimentProgress currentIndex={currentIndex} total={EXPERIMENTS.length} />
        </div>

        {/* Active interactive panel */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeId}
            initial={reducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeId === 'time' ? (
              <TimeSliderExperiment onInteract={() => markExplored('time')} />
            ) : activeId === 'place' ? (
              <PlaceItExperiment onInteract={() => markExplored('place')} />
            ) : activeId === 'who' ? (
              <WhoDidWhatExperiment onInteract={() => markExplored('who')} />
            ) : activeId === 'politeness' ? (
              <PolitenessDialExperiment onInteract={() => markExplored('politeness')} />
            ) : (
              <BreakAndFixExperiment onInteract={() => markExplored('fix')} />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Shared prev/next footer navigation */}
        <ExperimentFooterNavigation
          onPrev={prevExp ? () => selectExperiment(prevExp.id, true) : null}
          onNext={nextExp ? () => selectExperiment(nextExp.id, true) : null}
          prevLabel={prevExp ? `${prevExp.number} · ${prevExp.label}` : undefined}
          nextLabel={nextExp ? `${nextExp.number} · ${nextExp.label}` : undefined}
        />
      </section>
    </div>
  );
}
