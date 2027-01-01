import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import type { MangaPalette, MangaPanelSlot } from '@/src/data/mangaStoryTypes';
import { compressToWebpDataUrl, removePanelImage, savePanelImage } from '@/src/utils/mangaStorage';

interface MangaStoryPanelGridProps {
  lessonId: string;
  panels: MangaPanelSlot[];
  palette: MangaPalette;
  images: Record<string, string>;
  onImagesChange: (next: Record<string, string>) => void;
  reducedMotion: boolean;
  readOnlyImages?: boolean;
}

const SHAPE_CLASSES: Record<MangaPanelSlot['shape'], string> = {
  wide: 'md:col-span-2 manga-shape-wide',
  'slant-left': 'md:col-span-1 manga-shape-slant-l',
  'slant-right': 'md:col-span-1 manga-shape-slant-r',
  tall: 'md:col-span-1 manga-shape-tall',
  burst: 'md:col-span-1 manga-shape-burst',
};

export function MangaStoryPanelGrid({
  lessonId,
  panels,
  palette,
  images,
  onImagesChange,
  reducedMotion,
  readOnlyImages = false,
}: MangaStoryPanelGridProps) {
  const [busySlot, setBusySlot] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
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
          const clamped = Math.max(-24, Math.min(24, center * -0.04));
          setScrollOffset(clamped);
        }
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [reducedMotion]);

  async function handleFileSelect(panelId: string, file: File | undefined) {
    if (!file) return;
    setErrorMsg('');
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please choose a valid image file (PNG, JPG, or WebP)');
      return;
    }
    setBusySlot(panelId);
    try {
      const webpDataUrl = await compressToWebpDataUrl(file, 960, 0.78);
      await savePanelImage(lessonId, panelId, webpDataUrl);
      onImagesChange({ ...images, [panelId]: webpDataUrl });
    } catch {
      setErrorMsg('Could not process that image — please try another file');
    } finally {
      setBusySlot(null);
    }
  }

  async function handleRemove(panelId: string) {
    setErrorMsg('');
    try {
      await removePanelImage(lessonId, panelId);
      const next = { ...images };
      delete next[panelId];
      onImagesChange(next);
    } catch {
      setErrorMsg('Could not remove that panel image');
    }
  }

  return (
    <div ref={containerRef} className="w-full space-y-5">
      {errorMsg && (
        <p role="alert" className="text-sm font-bold" style={{ color: palette.accent }}>
          {errorMsg}
        </p>
      )}

      {/* Full-width angled manga page grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
        {panels.map((panel, idx) => {
          const imgSrc = images[panel.id];
          const parallaxShift = reducedMotion ? 0 : (idx % 2 === 0 ? scrollOffset : -scrollOffset * 0.75);
          const revealClass = reducedMotion ? '' : 'manga-panel-reveal';
          const shapeClass = SHAPE_CLASSES[panel.shape] || SHAPE_CLASSES.wide;

          return (
            <figure
              key={panel.id}
              className={`relative flex flex-col ${shapeClass} ${revealClass}`}
              style={{
                backgroundColor: palette.panel,
                borderTop: `3px solid ${palette.rule}`,
                borderBottom: `3px solid ${palette.rule}`,
                borderLeft: `3px solid ${palette.rule}`,
                borderRight: `3px solid ${palette.rule}`,
                animationDelay: reducedMotion ? '0ms' : `${idx * 70}ms`,
                transform: `translate3d(0, ${parallaxShift.toFixed(1)}px, 0)`,
                willChange: reducedMotion ? 'auto' : 'transform',
              }}
            >
              {/* Panel image slot or crisp editorial cue (NO drawn anime characters) */}
              <div
                className={`relative w-full overflow-hidden ${
                  panel.shape === 'wide' ? 'aspect-[16/8]' : 'aspect-[4/3]'
                } ${panel.speedLines ? 'manga-speed-lines' : ''}`}
                style={{ backgroundColor: palette.paper }}
              >
                {imgSrc ? (
                  <img
                    src={imgSrc}
                    alt={panel.caption}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center gap-3 relative z-10">
                    <p
                      className="text-base sm:text-lg font-display font-bold max-w-[30ch] leading-snug"
                      style={{ color: palette.ink }}
                    >
                      {panel.imageCue}
                    </p>
                    {!readOnlyImages && (
                      <label
                        className="min-h-[44px] px-5 py-2.5 inline-flex items-center gap-2 font-bold text-sm cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2"
                        style={{ backgroundColor: palette.accent, color: palette.accentText }}
                      >
                        <ImagePlus className="w-4 h-4 shrink-0" />
                        <span>{busySlot === panel.id ? 'Saving WebP…' : 'Choose image'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            void handleFileSelect(panel.id, f);
                            e.currentTarget.value = '';
                          }}
                        />
                      </label>
                    )}
                  </div>
                )}

                {/* Image replace/remove affordance once filled */}
                {imgSrc && !readOnlyImages && (
                  <div className="absolute bottom-2.5 right-2.5 z-20 flex items-center gap-1.5">
                    <label
                      className="min-h-[38px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                      style={{ backgroundColor: palette.ink, color: palette.paper }}
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>Replace</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          void handleFileSelect(panel.id, f);
                          e.currentTarget.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => void handleRemove(panel.id)}
                      aria-label={`Remove image from panel`}
                      className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center cursor-pointer"
                      style={{ backgroundColor: palette.paper, color: palette.ink, border: `2px solid ${palette.ink}` }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Speech bubble + caption directly integrated inside the panel footer */}
              <figcaption
                className="px-4 sm:px-5 py-3.5 space-y-2 relative z-10"
                style={{ backgroundColor: palette.paper, borderTop: `2px solid ${palette.rule}` }}
              >
                {panel.bubbleText && (
                  <div
                    className="relative pl-3 py-1.5 pr-3 text-base sm:text-lg font-bold leading-snug"
                    style={{
                      color: palette.ink,
                      borderBottom: `2px solid ${palette.accent}`,
                    }}
                  >
                    {panel.speaker && (
                      <span className="font-normal mr-2" style={{ color: palette.muted }}>
                        {panel.speaker}:
                      </span>
                    )}
                    <span>“{panel.bubbleText}”</span>
                  </div>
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
