import { lazy, Suspense, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useAppStore } from '@/src/store/useAppStore';

const LivingEnglishStudio = lazy(() => import('@/src/components/LivingEnglish/LivingEnglishStudio'));
const LessonLibrary = lazy(() =>
  import('@/src/components/Learn/LessonLibraryView').then((mod) => ({ default: mod.LearnHub }))
);
const WordOrderFlip = lazy(() =>
  import('@/src/components/Features/WordOrderFlip').then((mod) => ({ default: mod.WordOrderFlip }))
);
const RescuePhrases = lazy(() =>
  import('@/src/components/Features/RescuePhrases').then((mod) => ({ default: mod.RescuePhrases }))
);
const ToneDial = lazy(() =>
  import('@/src/components/Features/ToneDial').then((mod) => ({ default: mod.ToneDial }))
);
const PauseMap = lazy(() =>
  import('@/src/components/Features/PauseMap').then((mod) => ({ default: mod.PauseMap }))
);

export type LearnTabId = 'living' | 'flip' | 'rescue' | 'tone' | 'pause' | 'library';

const TABS: Array<{ id: LearnTabId; label: string }> = [
  { id: 'living', label: 'Living English' },
  { id: 'flip', label: 'Word-Order Flip' },
  { id: 'rescue', label: 'Rescue Phrases' },
  { id: 'tone', label: 'Tone Dial' },
  { id: 'pause', label: 'Pause Map' },
  { id: 'library', label: 'Lesson Library' },
];

export const LEARN_TAB_HANDOFF_KEY = 'hilodude_learn_tab_v1';

function readInitialTab(): LearnTabId {
  try {
    const raw = window.sessionStorage.getItem(LEARN_TAB_HANDOFF_KEY);
    if (raw) {
      window.sessionStorage.removeItem(LEARN_TAB_HANDOFF_KEY);
      if (
        raw === 'living' ||
        raw === 'flip' ||
        raw === 'rescue' ||
        raw === 'tone' ||
        raw === 'pause' ||
        raw === 'library'
      ) {
        return raw;
      }
    }
  } catch {
    // ignore storage failures
  }
  return 'living';
}

export function LearnHub() {
  const [tab, setTab] = useState<LearnTabId>(readInitialTab);
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const liteMode = useAppStore((s) => s.liteMode);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [tab]);

  const activeLabel = TABS.find((t) => t.id === tab)?.label || 'Living English';

  return (
    <div className="w-full max-w-[1320px] mx-auto space-y-8 pb-16">
      {/* Notebook tab strip — horizontally scrollable on narrow phones, flat 2px ink rule */}
      <nav
        role="tablist"
        aria-label="Learn sections"
        className="flex items-center gap-5 overflow-x-auto border-b-2 border-[var(--pop-border)] pb-px"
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
              className={`relative min-h-[46px] py-3 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'text-[var(--nb-ink)]'
                  : 'text-[var(--nb-ink-soft)] hover:text-[var(--nb-ink)]'
              }`}
            >
              <span>{label}</span>
              {active && (
                <motion.span
                  layoutId="learn-active-tab-line"
                  transition={reducedMotion || liteMode ? { duration: 0 } : { duration: 0.2 }}
                  className="absolute inset-x-0 -bottom-[2px] h-[4px] bg-[#D9432F] dark:bg-[#EC6956]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Lazy-loaded code-split activity */}
      <Suspense
        fallback={
          <div className="py-16 flex flex-col items-center justify-center gap-3" role="status" aria-live="polite">
            <div className="w-6 h-6 border-2 border-[#D9432F] border-t-transparent rounded-full animate-spin" />
            <p className="font-mono-num text-sm text-[var(--nb-ink-soft)]">
              Opening {activeLabel}...
            </p>
          </div>
        }
      >
        {tab === 'living' && <LivingEnglishStudio />}
        {tab === 'flip' && <WordOrderFlip />}
        {tab === 'rescue' && <RescuePhrases />}
        {tab === 'tone' && <ToneDial />}
        {tab === 'pause' && <PauseMap />}
        {tab === 'library' && <LessonLibrary />}
      </Suspense>
    </div>
  );
}
