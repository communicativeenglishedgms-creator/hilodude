import { lazy, Suspense } from 'react';
import { ArrowDown } from 'lucide-react';
import { HeroSculptureFallback } from './LivingEnglishHero3D';
import { useAppStore } from '@/src/store/useAppStore';

const LivingEnglishHero3D = lazy(() => import('./LivingEnglishHero3D'));

export function LivingEnglishHero({
  onStart,
}: {
  currentIndex?: number;
  total?: number;
  onStart: () => void;
}) {
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const liteMode = useAppStore((s) => s.liteMode);
  const theme = useAppStore((s) => s.theme);

  return (
    <section
      aria-label="Living English introduction"
      className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pt-2 pb-10 border-b border-[var(--hd-rule)]"
    >
      <div className="lg:col-span-6 space-y-5 text-left">
        <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.06] text-[var(--nb-ink)] max-w-xl">
          See what happens when words change
        </h1>

        <p className="text-base sm:text-lg text-[var(--nb-ink-soft)] leading-relaxed max-w-lg">
          Move through five interactive experiments and discover how English changes with time, place, people, and meaning.
        </p>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <button
            type="button"
            onClick={onStart}
            className="min-h-[48px] px-6 nb-btn nb-btn-sky font-bold text-sm sm:text-base inline-flex items-center gap-2 whitespace-nowrap"
          >
            <span>Start exploring</span>
            <ArrowDown className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>

      <div className="lg:col-span-6">
        <Suspense fallback={<HeroSculptureFallback />}>
          <LivingEnglishHero3D
            reducedMotion={reducedMotion}
            liteMode={liteMode}
            darkMode={theme === 'dark'}
          />
        </Suspense>
      </div>
    </section>
  );
}
