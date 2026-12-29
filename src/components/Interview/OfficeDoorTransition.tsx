import { useEffect, useState } from 'react';
import { getAnimalById, type AnimalId } from '@/src/constants/animalCast';

interface OfficeDoorTransitionProps {
  animalId: AnimalId;
  reducedMotion?: boolean;
  onDone: () => void;
}

/**
 * Brief wooden study-door opening transition (<1s) with brass nameplate.
 * Click or press any key to skip immediately. Falls back to a crisp fade
 * when reduced motion is enabled.
 */
export function OfficeDoorTransition({
  animalId,
  reducedMotion = false,
  onDone,
}: OfficeDoorTransitionProps) {
  const animal = getAnimalById(animalId);
  const [phase, setPhase] = useState<'closed' | 'opening' | 'done'>('closed');

  useEffect(() => {
    const mql =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const isReduced = reducedMotion || Boolean(mql?.matches);

    if (isReduced) {
      const t1 = window.setTimeout(() => setPhase('opening'), 20);
      const t2 = window.setTimeout(() => {
        setPhase('done');
        onDone();
      }, 220);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }

    const t1 = window.setTimeout(() => setPhase('opening'), 45);
    const t2 = window.setTimeout(() => {
      setPhase('done');
      onDone();
    }, 780);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [onDone, reducedMotion]);

  if (phase === 'done') return null;

  const isOpening = phase === 'opening';

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Entering ${animal.officeName}. Tap to skip`}
      onClick={() => {
        setPhase('done');
        onDone();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
          setPhase('done');
          onDone();
        }
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden cursor-pointer transition-opacity duration-500 ${
        isOpening ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        backgroundColor: '#140E0A',
        perspective: '1200px',
        transitionDelay: reducedMotion ? '0ms' : '240ms',
      }}
    >
      {/* Left & Right wooden study double doors */}
      <div className="relative w-full h-full flex">
        <div
          className="w-1/2 h-full border-r-2 border-black/40 shadow-2xl flex items-center justify-end pr-4 sm:pr-8 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            backgroundColor: animal.doorHex,
            backgroundImage: 'linear-gradient(90deg, rgba(0,0,0,0.28) 0%, rgba(255,255,255,0.06) 80%, rgba(0,0,0,0.22) 100%)',
            transformOrigin: 'left center',
            transform: !reducedMotion && isOpening ? 'rotateY(-76deg)' : 'rotateY(0deg)',
          }}
        >
          <div className="w-3.5 h-16 sm:w-4 sm:h-20 rounded-full bg-gradient-to-b from-amber-200 via-amber-500 to-amber-800 shadow-lg border border-amber-950/50" />
        </div>
        <div
          className="w-1/2 h-full border-l-2 border-black/40 shadow-2xl flex items-center justify-start pl-4 sm:pl-8 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            backgroundColor: animal.doorHex,
            backgroundImage: 'linear-gradient(270deg, rgba(0,0,0,0.28) 0%, rgba(255,255,255,0.06) 80%, rgba(0,0,0,0.22) 100%)',
            transformOrigin: 'right center',
            transform: !reducedMotion && isOpening ? 'rotateY(76deg)' : 'rotateY(0deg)',
          }}
        >
          <div className="w-3.5 h-16 sm:w-4 sm:h-20 rounded-full bg-gradient-to-b from-amber-200 via-amber-500 to-amber-800 shadow-lg border border-amber-950/50" />
        </div>
      </div>

      {/* Brass Door Nameplate */}
      <div
        className={`absolute inset-x-0 top-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none px-4 transition-all duration-300 ${
          isOpening ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
        }`}
      >
        <div className="px-6 py-3.5 rounded-lg border-2 border-amber-400/80 bg-[#23150D]/95 shadow-2xl text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-300/90">
            {animal.officeName}
          </p>
          <p className="font-display font-bold text-xl sm:text-2xl text-amber-100 tracking-wide mt-0.5">
            {animal.name}
          </p>
        </div>
        <p className="mt-3 text-[11px] font-medium text-amber-100/60">
          Tap anywhere to skip
        </p>
      </div>
    </div>
  );
}
