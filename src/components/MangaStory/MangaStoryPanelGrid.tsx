import { useEffect, useRef, useState } from 'react';
import type { MangaPalette, MangaPanelSlot } from '@/src/data/mangaStoryTypes';

interface MangaStoryPanelGridProps {
  panels: MangaPanelSlot[];
  palette: MangaPalette;
  images: Record<string, string>;
  reducedMotion: boolean;
}

const SHAPE_CLASSES: Record<MangaPanelSlot['shape'], string> = {
  wide: 'md:col-span-2 manga-shape-wide',
  'slant-left': 'md:col-span-1 manga-shape-slant-l',
  'slant-right': 'md:col-span-1 manga-shape-slant-r',
  tall: 'md:col-span-1 manga-shape-tall',
  burst: 'md:col-span-1 manga-shape-burst',
};

export function MangaStoryPanelGrid({
  panels,
  palette,
  images,
  reducedMotion,
}: MangaStoryPanelGridProps) {
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});
  const [scrollOffset, setScrollOffset] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Smooth scroll parallax using transform only (disabled on reduced motion / low-end phones)
  useEffect(() => {
    if (reducedMotion) {
      setScrollOffset(0);
      return;
    }
    let ticking = false;
    const onScroll = () => {
      if (ticking || document.hidden) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const el = containerRef.current;
        if (el) {
          const rect = el.getBoundingClientRect();
          const center = rect.top + rect.height / 2 - window.innerHeight / 2;
          const clamped = Math.max(-20, Math.min(20, center * -0.03));
          setScrollOffset(clamped);
        }
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [reducedMotion]);

  // Hide empty panel slots and any panel whose image fails to load
  const visiblePanels = panels.filter((p) => Boolean(images[p.id]) && !failedIds[p.id]);

  if (visiblePanels.length === 0) {
    return null;
  }

  return (
    <div ref={containerRef} className="w-full">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
        {visiblePanels.map((panel, idx) => {
          const imgSrc = images[panel.id];
          const parallaxShift = reducedMotion ? 0 : idx % 2 === 0 ? scrollOffset : -scrollOffset * 0.75;
          const revealClass = reducedMotion ? '' : 'manga-panel-reveal';
          const shapeClass = SHAPE_CLASSES[panel.shape] || SHAPE_CLASSES.wide;

          return (
            <figure
              key={panel.id}
              className={`relative flex flex-col overflow-hidden ${shapeClass} ${revealClass}`}
              style={{
                backgroundColor: palette.paper,
                border: `1.5px solid ${palette.rule}`,
                animationDelay: reducedMotion ? '0ms' : `${idx * 60}ms`,
                transform: `translate3d(0, ${parallaxShift.toFixed(1)}px, 0)`,
                willChange: reducedMotion ? 'auto' : 'transform',
              }}
            >
              <div
                className={`relative w-full overflow-hidden ${
                  panel.shape === 'wide' ? 'aspect-[16/9]' : 'aspect-[4/3]'
                }`}
                style={{ backgroundColor: palette.panel }}
              >
                <img
                  src={imgSrc}
                  alt={panel.caption}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  onError={() => setFailedIds((prev) => ({ ...prev, [panel.id]: true }))}
                  className="w-full h-full object-cover"
                />
              </div>

              <figcaption
                className="px-4 sm:px-5 py-3.5 space-y-1.5 relative z-10"
                style={{ backgroundColor: palette.paper, borderTop: `1px solid ${palette.rule}` }}
              >
                {panel.bubbleText && (
                  <p
                    className="text-base sm:text-lg font-semibold leading-snug pb-1.5"
                    style={{
                      color: palette.ink,
                      borderBottom: `2px solid ${palette.accent}`,
                    }}
                  >
                    {panel.speaker && (
                      <span className="font-normal mr-1.5" style={{ color: palette.muted }}>
                        {panel.speaker}:
                      </span>
                    )}
                    <span>“{panel.bubbleText}”</span>
                  </p>
                )}
                <p className="text-sm leading-snug" style={{ color: palette.muted }}>
                  {panel.caption}
                </p>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
}
