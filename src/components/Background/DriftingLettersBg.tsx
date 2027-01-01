import { useEffect, useRef } from 'react';
import { useAppStore } from '@/src/store/useAppStore';
import { isLowEndDevice } from '@/src/utils/deviceCapabilities';

const GLYPHS: Array<{ ch: string; x: number; y: number; size: string; rot: number; dx: number; dy: number; dur: number; tamil?: boolean }> = [
  { ch: 'அ', x: 5, y: 12, size: '4.5rem', rot: -10, dx: 14, dy: -16, dur: 26, tamil: true },
  { ch: 'H', x: 89, y: 15, size: '5rem', rot: 9, dx: -12, dy: 14, dur: 30 },
  { ch: 'க', x: 14, y: 46, size: '3.6rem', rot: 14, dx: 10, dy: 18, dur: 28, tamil: true },
  { ch: 's', x: 82, y: 42, size: '4rem', rot: -12, dx: -15, dy: -12, dur: 25 },
  { ch: 'த', x: 6, y: 78, size: '4.2rem', rot: -6, dx: 12, dy: -20, dur: 32, tamil: true },
  { ch: 'e', x: 92, y: 74, size: '4.6rem', rot: 11, dx: -10, dy: -14, dur: 27 },
  { ch: 'ம', x: 46, y: 8, size: '3.4rem', rot: 6, dx: 8, dy: 12, dur: 29, tamil: true },
  { ch: 'a', x: 54, y: 88, size: '3.8rem', rot: -8, dx: -12, dy: -10, dur: 31 },
  { ch: 'ழ', x: 28, y: 26, size: '2.8rem', rot: -14, dx: 11, dy: 13, dur: 34, tamil: true },
  { ch: 't', x: 70, y: 24, size: '3.1rem', rot: 8, dx: -10, dy: 15, dur: 24 },
];

/**
 * Quiet background of slow drifting English & Tamil paper letters.
 * Reacts subtly to pointer movement without lowering text contrast.
 * Disabled automatically on low-power devices / reduced motion / hidden tab.
 */
export function DriftingLettersBg() {
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const lowPower = isLowEndDevice();
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (reducedMotion || lowPower) return;
    const node = layerRef.current;
    if (!node) return;

    let raf = 0;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;

    const onMove = (e: PointerEvent) => {
      tx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 18;
      ty = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 14;
      if (!raf) raf = window.requestAnimationFrame(step);
    };

    const step = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      node.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;
      if (Math.abs(tx - cx) > 0.1 || Math.abs(ty - cy) > 0.1) {
        raf = window.requestAnimationFrame(step);
      } else {
        raf = 0;
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [reducedMotion, lowPower]);

  if (lowPower) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
    >
      <div ref={layerRef} className="w-full h-full relative">
        {GLYPHS.map((g, idx) => (
          <span
            key={idx}
            className={`absolute font-bold leading-none text-[#1C1B19]/[0.045] dark:text-[#F2EBDC]/[0.045] ${
              g.tamil ? 'font-tamil' : 'font-display'
            } ${reducedMotion ? '' : 'nb-drift-glyph'}`}
            style={
              {
                left: `${g.x}%`,
                top: `${g.y}%`,
                fontSize: g.size,
                '--lr': `${g.rot}deg`,
                '--lx': `${g.dx}px`,
                '--ly': `${g.dy}px`,
                '--ld': `${g.dur}s`,
              } as React.CSSProperties
            }
          >
            {g.ch}
          </span>
        ))}
      </div>
    </div>
  );
}
