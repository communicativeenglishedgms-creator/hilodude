import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useAppStore } from '@/src/store/useAppStore';
import { isLowEndDevice } from '@/src/utils/deviceCapabilities';
import {
  GENRE_PALETTES,
  LESSON_PANEL_IMAGES,
  loadMangaLessonById,
  VISIBLE_MANGA_LESSON_META,
} from '@/src/data/mangaStoryMeta';
import type { CustomPdfLesson, MangaLessonData, MangaLessonMeta } from '@/src/data/mangaStoryTypes';
import {
  getDueRecallCount,
  listCustomLessons,
  loadLessonPanelImages,
  markLessonCompleted,
  readCompletedLessonIds,
} from '@/src/utils/mangaStorage';
import { MangaStoryPanelGrid } from './MangaStoryPanelGrid';
import { MangaPractiseView } from './MangaPractiseView';
import { MangaRetellView } from './MangaRetellView';
import { MangaRecallView } from './MangaRecallView';

type LessonStep = 'story' | 'notice' | 'practise' | 'retell' | 'recall';

const STEP_LABELS: Array<{ id: LessonStep; label: string }> = [
  { id: 'story', label: 'Story' },
  { id: 'notice', label: 'Notice' },
  { id: 'practise', label: 'Practise' },
  { id: 'retell', label: 'Speak or write' },
  { id: 'recall', label: 'Recall' },
];

const NAVY = '#16243E';
const WHITE = '#FFFFFF';
const TEAL = '#0F766E';
const MUTED = '#475569';
const RULE = '#CBD5E1';

export default function MangaStoryHub() {
  const reducedMotionStore = useAppStore((s) => s.reducedMotion);
  const reducedMotion = reducedMotionStore || isLowEndDevice();

  const [customLessons, setCustomLessons] = useState<CustomPdfLesson[]>([]);
  const [activeLesson, setActiveLesson] = useState<MangaLessonData | null>(null);
  const [loadingLessonId, setLoadingLessonId] = useState<string | null>(null);
  const [step, setStep] = useState<LessonStep>('story');
  const [openNoticeId, setOpenNoticeId] = useState<string | null>(null);
  const [panelImages, setPanelImages] = useState<Record<string, string>>({});
  const [dueCount, setDueCount] = useState(() => getDueRecallCount());
  const [completedIds, setCompletedIds] = useState<string[]>(() => readCompletedLessonIds());

  useEffect(() => {
    void listCustomLessons().then(setCustomLessons);
  }, []);

  // Preserve any previously approved custom lessons that already have panel images
  const visibleCustomMeta = useMemo<MangaLessonMeta[]>(() => {
    return customLessons
      .filter((c) => c.approved && c.customPanelImages && Object.keys(c.customPanelImages).length > 0)
      .map((c) => ({
        id: c.id,
        series: 'Grammar Story',
        title: c.skill || c.title,
        scene: c.scene,
        skill: c.skill,
        genre: c.genre,
        genreLabel: c.genreLabel,
        palette: GENRE_PALETTES.adventure.palette,
        panelCount: Object.keys(c.customPanelImages || {}).length,
        isCustom: true,
        approved: c.approved,
      }));
  }, [customLessons]);

  const allMeta = useMemo(() => [...VISIBLE_MANGA_LESSON_META, ...visibleCustomMeta], [visibleCustomMeta]);

  async function openLesson(meta: MangaLessonMeta) {
    setLoadingLessonId(meta.id);
    try {
      let data: MangaLessonData | null = null;
      if (meta.isCustom) {
        data = customLessons.find((c) => c.id === meta.id) || null;
      } else {
        data = await loadMangaLessonById(meta.id);
      }
      if (!data) return;

      // Auto-load generated panels from public/manga/<id>/ and keep any existing saved images
      const autoPanels = LESSON_PANEL_IMAGES[data.id] || {};
      if (meta.isCustom && data.customPanelImages) {
        setPanelImages(data.customPanelImages);
      } else {
        const storedImgs = await loadLessonPanelImages(
          data.id,
          data.panels.map((p) => p.id)
        );
        setPanelImages({ ...autoPanels, ...storedImgs });
      }

      setActiveLesson({
        ...data,
        title: meta.skill || data.skill,
        palette: GENRE_PALETTES.adventure.palette,
      });
      setStep('story');
      setOpenNoticeId(data.notice[0]?.id || null);
      window.scrollTo({ top: 0, behavior: 'auto' });
    } finally {
      setLoadingLessonId(null);
    }
  }

  function renderHighlightedSentence(sentence: string, highlight: string, accent: string, isOpen: boolean) {
    if (!highlight) return <span>{sentence}</span>;
    const idx = sentence.toLowerCase().indexOf(highlight.toLowerCase());
    if (idx === -1) return <span>{sentence}</span>;
    const before = sentence.slice(0, idx);
    const match = sentence.slice(idx, idx + highlight.length);
    const after = sentence.slice(idx + highlight.length);
    return (
      <span>
        {before}
        <span
          className="font-bold px-1"
          style={{
            backgroundColor: isOpen ? accent : 'transparent',
            color: isOpen ? WHITE : accent,
            borderBottom: `2px solid ${accent}`,
          }}
        >
          {match}
        </span>
        {after}
      </span>
    );
  }

  // Active single-lesson reader (white surface, navy text, teal accent)
  if (activeLesson) {
    const pal = GENRE_PALETTES.adventure.palette;
    const pageAnim = reducedMotion ? '' : 'manga-page-turn';

    return (
      <article
        key={`${activeLesson.id}-${step}`}
        className={`w-full px-4 sm:px-8 py-6 sm:py-8 space-y-8 rounded-[8px] ${pageAnim}`}
        style={{
          backgroundColor: WHITE,
          color: NAVY,
          border: `1px solid ${RULE}`,
        }}
      >
        <header className="space-y-3 pb-5" style={{ borderBottom: `1px solid ${RULE}` }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setActiveLesson(null);
                setDueCount(getDueRecallCount());
              }}
              className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer hover:underline underline-offset-4"
              style={{ color: NAVY }}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Grammar Stories</span>
            </button>
          </div>

          <h2 className="font-display font-bold text-2xl sm:text-4xl tracking-tight leading-tight">
            {activeLesson.skill}
          </h2>
          <p className="text-base sm:text-lg max-w-[65ch] leading-relaxed" style={{ color: MUTED }}>
            {activeLesson.intro}
          </p>

          <nav aria-label="Lesson steps" className="flex items-center gap-5 overflow-x-auto pt-2">
            {STEP_LABELS.map((s) => {
              const active = step === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(s.id)}
                  className="min-h-[44px] py-2 text-base font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  style={{
                    color: active ? TEAL : MUTED,
                    borderBottom: active ? `3px solid ${TEAL}` : '3px solid transparent',
                  }}
                >
                  {s.label}
                </button>
              );
            })}
          </nav>
        </header>

        {step === 'story' && (
          <div className="space-y-8">
            <MangaStoryPanelGrid
              panels={activeLesson.panels}
              palette={pal}
              images={panelImages}
              reducedMotion={reducedMotion}
            />

            {activeLesson.vocabulary && activeLesson.vocabulary.length > 0 && (
              <section className="space-y-3 pt-4" style={{ borderTop: `1px solid ${RULE}` }}>
                <h3 className="font-display font-bold text-xl">Key words from this lesson</h3>
                <div className="divide-y" style={{ borderColor: RULE }}>
                  {activeLesson.vocabulary.map((v, i) => (
                    <div key={i} className="py-3 space-y-1">
                      <p className="text-lg font-bold">{v.word}</p>
                      <p className="text-base" style={{ color: MUTED }}>{v.meaning}</p>
                      <p className="text-sm italic" style={{ color: NAVY }}>{v.example}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep('notice')}
                className="min-h-[48px] px-7 py-2.5 rounded-[8px] font-bold text-base inline-flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
                style={{ backgroundColor: TEAL, color: WHITE }}
              >
                <span>Go to Notice</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {step === 'notice' && (
          <div className="space-y-6">
            <p className="text-base sm:text-lg" style={{ color: MUTED }}>
              Tap any highlighted phrase below to open the rule in simple English
            </p>
            <div className="space-y-6">
              {activeLesson.notice.map((item) => {
                const isOpen = openNoticeId === item.id;
                return (
                  <div
                    key={item.id}
                    className="pb-6 space-y-3"
                    style={{ borderBottom: `1px solid ${RULE}` }}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenNoticeId(isOpen ? null : item.id)}
                      className="text-left w-full text-xl sm:text-2xl font-display leading-snug cursor-pointer"
                      style={{ color: NAVY }}
                    >
                      {renderHighlightedSentence(item.sentence, item.highlight, TEAL, isOpen)}
                    </button>

                    {isOpen && (
                      <div className="pt-2 space-y-2 max-w-[65ch]">
                        <p className="text-lg font-bold" style={{ color: NAVY }}>
                          {item.ruleTitle}
                        </p>
                        <p className="text-base leading-relaxed" style={{ color: MUTED }}>
                          {item.explanation}
                        </p>
                        <p className="text-base italic" style={{ color: NAVY }}>
                          Example: {item.example}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep('practise')}
                className="min-h-[48px] px-7 py-2.5 rounded-[8px] font-bold text-base inline-flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
                style={{ backgroundColor: TEAL, color: WHITE }}
              >
                <span>Go to Practise</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {step === 'practise' && (
          <MangaPractiseView
            lessonId={activeLesson.id}
            lessonTitle={activeLesson.skill}
            palette={pal}
            bubbleDrills={activeLesson.bubbleDrills}
            choiceDrills={activeLesson.choiceDrills}
            onDone={() => setStep('retell')}
            onRecallChanged={() => setDueCount(getDueRecallCount())}
          />
        )}

        {step === 'retell' && (
          <MangaRetellView
            palette={pal}
            retell={activeLesson.retell}
            onComplete={() => {
              const next = markLessonCompleted(activeLesson.id);
              setCompletedIds(next);
              setStep('recall');
            }}
          />
        )}

        {step === 'recall' && (
          <MangaRecallView
            lessonId={activeLesson.id}
            palette={pal}
            onRecallChanged={() => setDueCount(getDueRecallCount())}
          />
        )}
      </article>
    );
  }

  return (
    <div className="w-full space-y-8 rounded-[8px] p-5 sm:p-8" style={{ backgroundColor: WHITE, color: NAVY }}>
      <header className="space-y-2 pb-6" style={{ borderBottom: `1px solid ${RULE}` }}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2 max-w-[65ch]">
            <h1 className="font-display font-bold text-3xl sm:text-5xl tracking-tight leading-tight" style={{ color: NAVY }}>
              Manga Story
            </h1>
            <p className="text-base sm:text-lg leading-relaxed" style={{ color: MUTED }}>
              Learn grammar topics through original animal story panels, dialogue practice and retelling
            </p>
          </div>

          {dueCount > 0 && (
            <span className="text-sm font-bold" style={{ color: TEAL }}>
              {dueCount} ready for recall
            </span>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {allMeta.map((meta, idx) => {
          const done = completedIds.includes(meta.id);
          const loadingThis = loadingLessonId === meta.id;
          const coverImg = LESSON_PANEL_IMAGES[meta.id]?.p1;

          return (
            <button
              key={meta.id}
              type="button"
              onClick={() => void openLesson(meta)}
              className={`group text-left w-full flex flex-col overflow-hidden rounded-[8px] cursor-pointer transition-transform active:scale-[0.99] ${
                allMeta.length === 1 ? 'md:col-span-2' : ''
              } ${reducedMotion ? '' : 'manga-panel-reveal'}`}
              style={{
                backgroundColor: WHITE,
                color: NAVY,
                border: `1px solid ${RULE}`,
                animationDelay: reducedMotion ? '0ms' : `${Math.min(idx, 5) * 45}ms`,
              }}
            >
              {coverImg && (
                <div className="w-full aspect-[16/7] overflow-hidden" style={{ backgroundColor: '#F4F7F9' }}>
                  <img
                    src={coverImg}
                    alt={meta.skill}
                    loading="eager"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>
              )}

              <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="text-sm" style={{ color: MUTED }}>
                    {meta.panelCount} panels{done ? ' · Completed' : ''}
                  </p>
                  <h2 className="font-display font-bold text-2xl sm:text-3xl leading-tight tracking-tight group-hover:underline underline-offset-4">
                    {meta.skill}
                  </h2>
                </div>

                <div className="flex items-center justify-end pt-3" style={{ borderTop: `1px solid ${RULE}` }}>
                  <span className="text-sm font-bold inline-flex items-center gap-1.5" style={{ color: TEAL }}>
                    <span>{loadingThis ? 'Opening' : 'Open lesson'}</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <section className="pt-8" style={{ borderTop: `1px solid ${RULE}` }}>
        <MangaRecallView
          palette={GENRE_PALETTES.adventure.palette}
          onRecallChanged={() => setDueCount(getDueRecallCount())}
        />
      </section>
    </div>
  );
}
