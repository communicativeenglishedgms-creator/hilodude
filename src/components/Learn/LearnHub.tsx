import { lazy, Suspense, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useAppStore } from '@/src/store/useAppStore';
import { isLowEndDevice } from '@/src/utils/deviceCapabilities';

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
  const still = reducedMotion || isLowEndDevice();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [tab]);

  const activeLabel = TABS.find((t) => t.id === tab)?.label || 'Living English';

  return (
    <div className="w-full max-w-[1320px] mx-auto space-y-8 pb-16">
      {/* Flat tab strip separated by background colour instead of borders */}
      <nav
        role="tablist"
        aria-label="Learn sections"
        className="flex items-center gap-2 overflow-x-auto p-1.5 rounded-[4px] bg-[var(--nb-paper-muted)]"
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
              className={`relative min-h-[44px] px-4 py-2 text-sm font-bold rounded-[4px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'text-[var(--nb-ink)]'
                  : 'text-[var(--nb-ink-soft)] hover:text-[var(--nb-ink)]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="learn-active-tab-bg"
                  transition={still ? { duration: 0 } : { duration: 0.2 }}
                  className="absolute inset-0 rounded-[4px] bg-[var(--nb-paper-card)]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Lazy-loaded code-split activity */}
      <Suspense
        fallback={
          <div className="py-16 flex flex-col items-center justify-center gap-3" role="status" aria-live="polite">
            <div className="w-6 h-6 border-2 border-[#D9432F] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm font-bold text-[var(--nb-ink-soft)]">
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
