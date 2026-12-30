import { lazy, Suspense, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useAppStore } from '@/src/store/useAppStore';

const LivingEnglishStudio = lazy(() => import('@/src/components/LivingEnglish/LivingEnglishStudio'));
const LessonLibrary = lazy(() =>
  import('@/src/components/Learn/LessonLibraryView').then((mod) => ({ default: mod.LearnHub }))
);

export type LearnTabId = 'living' | 'library';

const TABS: Array<{ id: LearnTabId; label: string }> = [
  { id: 'living', label: 'Living English' },
  { id: 'library', label: 'Lesson Library' },
];

export const LEARN_TAB_HANDOFF_KEY = 'hilodude_learn_tab_v1';

function readInitialTab(): LearnTabId {
  try {
    const raw = window.sessionStorage.getItem(LEARN_TAB_HANDOFF_KEY);
    if (raw) {
      window.sessionStorage.removeItem(LEARN_TAB_HANDOFF_KEY);
      if (raw === 'living' || raw === 'library') return raw;
    }
  } catch {
    // ignore storage failures
  }
  return 'living';
}

export function LearnHub() {
  const [tab, setTab] = useState<LearnTabId>(readInitialTab);
  const reducedMotion = useAppStore((s) => s.reducedMotion);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [tab]);

  return (
    <div className="w-full max-w-[1320px] mx-auto space-y-8 pb-16">
      {/* Minimal underline tab bar — zero icon boxes, zero emojis */}
      <nav
        role="tablist"
        aria-label="Learn sections"
        className="flex items-center gap-6 border-b border-slate-200 dark:border-slate-800"
      >
        {TABS.map(({ id, label }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(id)}
              className={`relative min-h-[44px] py-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                active
                  ? 'text-slate-900 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <span>{label}</span>
              {active && (
                <motion.span
                  layoutId="learn-active-tab-line"
                  transition={reducedMotion ? { duration: 0 } : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-x-0 -bottom-px h-0.5 bg-blue-700 dark:bg-blue-400"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Lazy-loaded Learn panel */}
      <Suspense
        fallback={
          <div className="py-16 flex flex-col items-center justify-center gap-3" role="status" aria-live="polite">
            <div className="w-6 h-6 border-2 border-blue-700 dark:border-blue-400 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Loading {tab === 'living' ? 'Living English' : 'Lesson Library'}...
            </p>
          </div>
        }
      >
        {tab === 'living' ? <LivingEnglishStudio /> : <LessonLibrary />}
      </Suspense>
    </div>
  );
}
