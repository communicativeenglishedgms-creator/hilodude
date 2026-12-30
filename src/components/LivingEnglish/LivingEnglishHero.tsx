import { lazy, Suspense } from 'react';
import { ArrowDown } from 'lucide-react';
import { HeroSculptureFallback } from './LivingEnglishHero3D';
import { ExperimentProgress } from './LivingEnglishControls';
import { useAppStore } from '@/src/store/useAppStore';

const LivingEnglishHero3D = lazy(() => import('./LivingEnglishHero3D'));

export function LivingEnglishHero({
  currentIndex,
  total,
  onStart,
}: {
  currentIndex: number;
  total: number;
  onStart: () => void;
}) {
  const reducedMotion = useAppStore((s) => s.reducedMotion);

  return (
    <section
      aria-label="Living English introduction"
      className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pt-2 pb-10 border-b border-slate-200 dark:border-slate-800"
    >
      {/* Left asymmetrical editorial copy */}
      <div className="lg:col-span-6 space-y-6 text-left">
        <p className="font-mono-num text-xs font-semibold tracking-wider text-blue-700 dark:text-blue-400">
          Living English
        </p>

        <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-[3.75rem] tracking-tight leading-[1.04] text-slate-900 dark:text-white max-w-xl">
          See what happens when words change.
        </h1>

        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-lg">
          Move through five interactive experiments and discover how English changes with time, place, people, and meaning.
        </p>

        <div className="flex flex-wrap items-center gap-6 pt-1">
          <button
            type="button"
            onClick={onStart}
            className="min-h-[48px] px-6 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-semibold text-sm sm:text-base inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Start exploring</span>
            <ArrowDown className="w-4 h-4 shrink-0" />
          </button>

          <ExperimentProgress currentIndex={currentIndex} total={total} />
        </div>
      </div>

      {/* Right lazy WebGL sculpture with static SVG fallback */}
      <div className="lg:col-span-6">
        <Suspense fallback={<HeroSculptureFallback />}>
          <LivingEnglishHero3D reducedMotion={reducedMotion} />
        </Suspense>
      </div>
    </section>
  );
}
