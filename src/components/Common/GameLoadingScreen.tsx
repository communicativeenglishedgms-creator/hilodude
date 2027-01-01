import { useEffect, useState } from 'react';
import { isLowEndDevice, prefersReducedMotion } from '@/src/utils/deviceCapabilities';

const LORE_LINES = [
  'Long ago, every word in the world lived in one great library',
  'A silent storm scattered them across a thousand stories',
  'Zara carries the last reel that remembers the way back',
  'Each lesson you finish brings one word home',
] as const;

const DUST_PARTICLES = [
  { left: '8%', top: '76%', size: 2.5, delay: '0s', dur: '11s' },
  { left: '16%', top: '58%', size: 2, delay: '1.8s', dur: '14s' },
  { left: '24%', top: '82%', size: 3, delay: '0.6s', dur: '12s' },
  { left: '33%', top: '44%', size: 2, delay: '3.1s', dur: '15s' },
  { left: '42%', top: '72%', size: 2.5, delay: '2.2s', dur: '13s' },
  { left: '53%', top: '86%', size: 2, delay: '0.9s', dur: '11.5s' },
  { left: '61%', top: '52%', size: 3, delay: '2.7s', dur: '14.5s' },
  { left: '70%', top: '78%', size: 2, delay: '1.3s', dur: '12.5s' },
  { left: '79%', top: '62%', size: 2.5, delay: '3.6s', dur: '13.5s' },
  { left: '88%', top: '84%', size: 2, delay: '0.4s', dur: '10.8s' },
  { left: '92%', top: '48%', size: 2.5, delay: '2.9s', dur: '15.2s' },
  { left: '48%', top: '34%', size: 2, delay: '4.1s', dur: '16s' },
] as const;

interface GameLoadingScreenProps {
  /** Real loading progress percentage (0–100) */
  progress: number;
}

/**
 * Full-screen login-to-home loading screen powered by image assets in public/loading/
 * (bg.webp, zara.webp, ring.webp + *-mobile.webp variants).
 * Zero CSS/SVG buildings or characters are drawn.
 */
export function GameLoadingScreen({ progress }: GameLoadingScreenProps) {
  const [loreIdx, setLoreIdx] = useState(0);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [bgMissing, setBgMissing] = useState(false);
  const [ringMissing, setRingMissing] = useState(false);
  const [zaraMissing, setZaraMissing] = useState(false);

  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  const reduced = prefersReducedMotion();
  const disableParallax = reduced || isLowEndDevice();

  useEffect(() => {
    const id = window.setInterval(() => {
      setLoreIdx((prev) => (prev + 1) % LORE_LINES.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disableParallax) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 16;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 10;
    setParallax({ x: nx, y: ny });
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[120] min-h-[100dvh] overflow-hidden bg-[#121620] text-[#F6F0E4] select-none"
    >
      {/* Full-screen background image with slow zoom and light parallax */}
      {!bgMissing && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-4 will-change-transform"
          style={
            disableParallax
              ? undefined
              : { transform: `translate3d(${(-parallax.x * 0.6).toFixed(1)}px, ${(-parallax.y * 0.6).toFixed(1)}px, 0)` }
          }
        >
          <picture>
            <source media="(max-width: 768px)" srcSet="/loading/bg-mobile.webp" type="image/webp" />
            <img
              src="/loading/bg.webp"
              alt=""
              decoding="async"
              fetchPriority="high"
              onError={() => setBgMissing(true)}
              className="w-full h-full object-cover lore-bg-zoom"
            />
          </picture>
        </div>
      )}

      {/* Quiet readability scrim (flat translucent layer) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#0D111A]/45" />

      {/* Drifting dust particles */}
      {!reduced && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {DUST_PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="lore-dust-speck absolute rounded-full bg-[#F6E3B4]/55"
              style={{
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animationDelay: p.delay,
                animationDuration: p.dur,
              }}
            />
          ))}
        </div>
      )}

      {/* Spinning ring image: one full turn every 20 seconds */}
      {!ringMissing && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 flex items-center justify-center"
          style={
            disableParallax
              ? undefined
              : { transform: `translate3d(${(-parallax.x * 0.25).toFixed(1)}px, ${(-parallax.y * 0.25).toFixed(1)}px, 0)` }
          }
        >
          <picture className="w-[min(78vw,460px)] h-[min(78vw,460px)] max-w-[460px] max-h-[460px] -translate-y-6 opacity-90">
            <source media="(max-width: 768px)" srcSet="/loading/ring-mobile.webp" type="image/webp" />
            <img
              src="/loading/ring.webp"
              alt=""
              decoding="async"
              onError={() => setRingMissing(true)}
              className="w-full h-full object-contain lore-ring-spin"
            />
          </picture>
        </div>
      )}

      {/* Zara foreground image with gentle breathing motion */}
      {!zaraMissing && (
        <div
          className="pointer-events-none fixed inset-x-0 bottom-[13vh] sm:bottom-[14vh] flex items-end justify-center px-4"
          style={
            disableParallax
              ? undefined
              : { transform: `translate3d(${(parallax.x * 0.35).toFixed(1)}px, ${(parallax.y * 0.2).toFixed(1)}px, 0)` }
          }
        >
          <picture className="block max-w-[min(74vw,340px)] max-h-[52vh]">
            <source media="(max-width: 768px)" srcSet="/loading/zara-mobile.webp" type="image/webp" />
            <img
              src="/loading/zara.webp"
              alt="Zara carrying the last reel"
              decoding="async"
              fetchPriority="high"
              onError={() => setZaraMissing(true)}
              className="w-auto h-auto max-w-full max-h-[52vh] object-contain lore-zara-breathe"
            />
          </picture>
        </div>
      )}

      {/* Bottom lore line + thin real-progress rail */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-3 px-6 pb-8 sm:pb-10">
        <div className="min-h-[3.2rem] max-w-xl flex items-center justify-center text-center">
          <p
            key={loreIdx}
            className="lore-line-fade font-display text-sm sm:text-base font-medium tracking-wide text-[#F6F0E4]"
          >
            {LORE_LINES[loreIdx]}
          </p>
        </div>

        <div
          className="w-full max-w-md h-[2px] bg-[#F6F0E4]/20 overflow-hidden"
          role="progressbar"
          aria-valuenow={clamped}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Loading home page"
        >
          <div
            className="h-full bg-[#E8C87A] transition-[width] duration-200 ease-out"
            style={{ width: `${clamped}%` }}
          />
        </div>
      </div>
    </div>
  );
}
