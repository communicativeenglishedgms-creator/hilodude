import { lazy, Suspense, useEffect, useState } from 'react';
import { BookOpen, FileText, SlidersHorizontal } from 'lucide-react';

const LivingEnglishStudio = lazy(() => import('@/src/components/LivingEnglish/LivingEnglishStudio'));
const RealLifeMissions = lazy(() => import('@/src/components/Learn/RealLifeMissions'));
const LessonLibrary = lazy(() =>
  import('@/src/components/Learn/LessonLibraryView').then((mod) => ({ default: mod.LearnHub }))
);

export type LearnTabId = 'living' | 'missions' | 'library';

const TABS: Array<{ id: LearnTabId; label: string; icon: typeof SlidersHorizontal }> = [
  { id: 'living', label: 'Living English', icon: SlidersHorizontal },
  { id: 'missions', label: 'Real-Life Missions', icon: FileText },
  { id: 'library', label: 'Lesson Library', icon: BookOpen },
];

export const LEARN_TAB_HANDOFF_KEY = 'hilodude_learn_tab_v1';

function readInitialTab(): LearnTabId {
  try {
    const raw = window.sessionStorage.getItem(LEARN_TAB_HANDOFF_KEY);
    if (raw) {
      window.sessionStorage.removeItem(LEARN_TAB_HANDOFF_KEY);
      if (raw === 'living' || raw === 'missions' || raw === 'library') return raw;
    }
  } catch {
    // ignore storage failures
  }
  return 'living';
}

export function LearnHub() {
  const [tab, setTab] = useState<LearnTabId>(readInitialTab);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [tab]);

  return (
    <div className="w-full max-w-6xl mx-auto space-y-8 pb-10">
      {/* Clean single-accent tab switcher */}
      <nav
        role="tablist"
        aria-label="Learn sections"
        className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3"
      >
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(id)}
              className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-blue-700 text-white dark:bg-blue-600'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Lazy-loaded Learn panel */}
      <Suspense
        fallback={
          <div className="py-16 text-center text-sm font-medium text-slate-500 dark:text-slate-400">
            Loading {tab === 'living' ? 'Living English' : tab === 'missions' ? 'Real-Life Missions' : 'Lesson Library'}...
          </div>
        }
      >
        {tab === 'living' ? (
          <LivingEnglishStudio />
        ) : tab === 'missions' ? (
          <RealLifeMissions />
        ) : (
          <LessonLibrary />
        )}
      </Suspense>
    </div>
  );
}
