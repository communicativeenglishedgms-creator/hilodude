import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import type { ExperimentId, ExperimentMeta } from './livingEnglishData';
import { useAppStore } from '@/src/store/useAppStore';

export function ExperimentNavigation({
  experiments,
  activeId,
  completedIds,
  onSelect,
}: {
  experiments: ExperimentMeta[];
  activeId: ExperimentId;
  completedIds: Set<ExperimentId>;
  onSelect: (id: ExperimentId) => void;
}) {
  const reducedMotion = useAppStore((s) => s.reducedMotion);

  return (
    <nav
      aria-label="Grammar experiments"
      className="border-b border-slate-200 dark:border-slate-800 overflow-x-auto"
    >
      <div className="flex items-center gap-2 sm:gap-6 min-w-max">
        {experiments.map((exp) => {
          const active = exp.id === activeId;
          const completed = completedIds.has(exp.id);
          return (
            <button
              key={exp.id}
              type="button"
              onClick={() => onSelect(exp.id)}
              aria-current={active ? 'step' : undefined}
              className={`relative min-h-[48px] px-2 sm:px-1 py-3 flex items-center gap-2 text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                active
                  ? 'text-slate-900 dark:text-white font-semibold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-medium'
              }`}
            >
              <span className={`font-mono-num text-xs ${active ? 'text-blue-700 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}`}>
                {exp.number}
              </span>
              <span>{exp.label}</span>
              {completed && (
                <Check
                  className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0"
                  aria-label="Explored"
                />
              )}
              {active && (
                <motion.span
                  layoutId="living-exp-active-underline"
                  transition={reducedMotion ? { duration: 0 } : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700 dark:bg-blue-400"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
