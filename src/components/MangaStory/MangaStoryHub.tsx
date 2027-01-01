import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, FileText } from 'lucide-react';
import { useAppStore } from '@/src/store/useAppStore';
import { isLowEndDevice } from '@/src/utils/deviceCapabilities';
import { GENRE_PALETTES, loadMangaLessonById, MANGA_LESSON_META } from '@/src/data/mangaStoryMeta';
import type { CustomPdfLesson, MangaGenreId, MangaLessonData, MangaLessonMeta } from '@/src/data/mangaStoryTypes';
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

// Lazy load PDF studio ONLY when a teacher opens it
const PdfLessonStudio = lazy(() =>
  import('./PdfLessonStudio').then((m) => ({ default: m.PdfLessonStudio }))
);

type LessonStep = 'story' | 'notice' | 'practise' | 'retell' | 'recall';

const STEP_LABELS: Array<{ id: LessonStep; label: string }> = [
  { id: 'story', label: 'Story' },
  { id: 'notice', label: 'Notice' },
  { id: 'practise', label: 'Practise' },
  { id: 'retell', label: 'Speak or write' },
  { id: 'recall', label: 'Recall' },
];

export default function MangaStoryHub() {
  const reducedMotionStore = useAppStore((s) => s.reducedMotion);
  const role = useAppStore((s) => s.role);
  const reducedMotion = reducedMotionStore || isLowEndDevice();

  const [genreFilter, setGenreFilter] = useState<'all' | MangaGenreId>('all');
  const [pdfStudioOpen, setPdfStudioOpen] = useState(false);
  const [customLessons, setCustomLessons] = useState<CustomPdfLesson[]>([]);
  const [activeLesson, setActiveLesson] = useState<MangaLessonData | null>(null);
  const [loadingLessonId, setLoadingLessonId] = useState<string | null>(null);
  const [step, setStep] = useState<LessonStep>('story');
  const [openNoticeId, setOpenNoticeId] = useState<string | null>(null);
  const [panelImages, setPanelImages] = useState<Record<string, string>>({});
  const [dueCount, setDueCount] = useState(() => getDueRecallCount());
  const [completedIds, setCompletedIds] = useState<string[]>(() => readCompletedLessonIds());

  async function refreshCustom() {
    const rows = await listCustomLessons();
    setCustomLessons(rows);
  }

  useEffect(() => {
    void refreshCustom();
  }, []);

  // Only show approved PDF lessons to students inside the main shelf
  const visibleCustomMeta = useMemo<MangaLessonMeta[]>(() => {
    return customLessons
      .filter((c) => c.approved)
      .map((c) => ({
        id: c.id,
        series: c.series,
        title: c.title,
        scene: c.scene,
        skill: c.skill,
        genre: c.genre,
        genreLabel: c.genreLabel,
        palette: c.palette,
        panelCount: c.panelCount,
        isCustom: true,
        approved: c.approved,
      }));
  }, [customLessons]);

  const allMeta = useMemo(() => [...MANGA_LESSON_META, ...visibleCustomMeta], [visibleCustomMeta]);
  const filteredMeta = useMemo(
    () => (genreFilter === 'all' ? allMeta : allMeta.filter((m) => m.genre === genreFilter)),
    [allMeta, genreFilter]
  );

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

      // Load any user-uploaded WebP images for built-in lessons
      if (meta.isCustom && data.customPanelImages) {
        setPanelImages(data.customPanelImages);
      } else {
        const imgs = await loadLessonPanelImages(
          data.id,
          data.panels.map((p) => p.id)
        );
        setPanelImages(imgs);
      }

      setActiveLesson(data);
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
            color: isOpen ? '#FFFFFF' : accent,
            borderBottom: `3px solid ${accent}`,
          }}
        >
          {match}
        </span>
        {after}
      </span>
    );
  }

  if (pdfStudioOpen) {
    return (
      <Suspense
        fallback={
          <p className="py-12 text-base font-bold text-[var(--nb-ink-soft)]">
            Opening Teacher PDF Lessons...
          </p>
        }
      >
        <PdfLessonStudio
          onBack={() => setPdfStudioOpen(false)}
          onLessonsChanged={() => void refreshCustom()}
        />
      </Suspense>
    );
  }

  // Active single-lesson Manga Story page reader
  if (activeLesson) {
    const pal = activeLesson.palette;
    const pageAnim = reducedMotion ? '' : 'manga-page-turn';

    return (
      <article
        key={`${activeLesson.id}-${step}`}
        className={`w-full px-4 sm:px-8 py-6 sm:py-8 space-y-8 ${pageAnim}`}
        style={{
          backgroundColor: pal.paper,
          color: pal.ink,
          borderTop: `4px solid ${pal.rule}`,
          borderBottom: `4px solid ${pal.rule}`,
        }}
      >
        {/* Top bar */}
        <header className="space-y-3 pb-5" style={{ borderBottom: `3px solid ${pal.rule}` }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setActiveLesson(null);
                setDueCount(getDueRecallCount());
              }}
              className="min-h-[42px] inline-flex items-center gap-1.5 text-sm font-bold cursor-pointer hover:underline underline-offset-4"
              style={{ color: pal.ink }}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Manga Stories</span>
            </button>
            <span className="text-sm" style={{ color: pal.muted }}>
              {activeLesson.series} · {activeLesson.genreLabel} · {activeLesson.skill}
            </span>
          </div>

          <h2 className="font-display font-bold text-2xl sm:text-4xl tracking-tight leading-tight">
            {activeLesson.title}
          </h2>
          <p className="text-base sm:text-lg max-w-[65ch] leading-relaxed" style={{ color: pal.muted }}>
            {activeLesson.intro}
          </p>

          {/* Clean underline step strip (zero pills, zero boxed tabs) */}
          <nav aria-label="Lesson steps" className="flex items-center gap-5 overflow-x-auto pt-2">
            {STEP_LABELS.map((s) => {
              const active = step === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(s.id)}
                  className="min-h-[44px] py-2 text-base font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  style={{
                    color: active ? pal.ink : pal.muted,
                    borderBottom: active ? `4px solid ${pal.accent}` : '4px solid transparent',
                  }}
                >
                  {s.label}
                </button>
              );
            })}
          </nav>
        </header>

        {/* STEP 1: Story (3-4 angled panels with user image upload slots) */}
        {step === 'story' && (
          <div className="space-y-8">
            <MangaStoryPanelGrid
              lessonId={activeLesson.id}
              panels={activeLesson.panels}
              palette={pal}
              images={panelImages}
              onImagesChange={setPanelImages}
              reducedMotion={reducedMotion}
              readOnlyImages={Boolean(activeLesson.isCustom)}
            />

            {activeLesson.vocabulary && activeLesson.vocabulary.length > 0 && (
              <section className="space-y-3 pt-4" style={{ borderTop: `2px solid ${pal.rule}` }}>
                <h3 className="font-display font-bold text-xl">Key words from this chapter</h3>
                <div className="divide-y" style={{ borderColor: pal.rule }}>
                  {activeLesson.vocabulary.map((v, i) => (
                    <div key={i} className="py-3 space-y-1">
                      <p className="text-lg font-bold">{v.word}</p>
                      <p className="text-base" style={{ color: pal.muted }}>{v.meaning}</p>
                      <p className="text-sm italic" style={{ color: pal.ink }}>{v.example}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep('notice')}
                className="min-h-[48px] px-7 py-2.5 font-bold text-base inline-flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
                style={{ backgroundColor: pal.accent, color: pal.accentText }}
              >
                <span>Go to Notice</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Notice (tap highlighted sentence to reveal simple English rule) */}
        {step === 'notice' && (
          <div className="space-y-6">
            <p className="text-base sm:text-lg" style={{ color: pal.muted }}>
              Tap any highlighted phrase below to open the rule in simple English
            </p>
            <div className="space-y-6">
              {activeLesson.notice.map((item) => {
                const isOpen = openNoticeId === item.id;
                return (
                  <div
                    key={item.id}
                    className="pb-6 space-y-3"
                    style={{ borderBottom: `2px solid ${pal.rule}` }}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenNoticeId(isOpen ? null : item.id)}
                      className="text-left w-full text-xl sm:text-2xl font-display leading-snug cursor-pointer"
                      style={{ color: pal.ink }}
                    >
                      {renderHighlightedSentence(item.sentence, item.highlight, pal.accent, isOpen)}
                    </button>

                    {isOpen && (
                      <div className="pt-2 space-y-2 max-w-[65ch]">
                        <p className="text-lg font-bold" style={{ color: pal.ink }}>
                          {item.ruleTitle}
                        </p>
                        <p className="text-base leading-relaxed" style={{ color: pal.muted }}>
                          {item.explanation}
                        </p>
                        <p className="text-base italic" style={{ color: pal.ink }}>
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
                className="min-h-[48px] px-7 py-2.5 font-bold text-base inline-flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
                style={{ backgroundColor: pal.accent, color: pal.accentText }}
              >
                <span>Go to Practise</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Practise */}
        {step === 'practise' && (
          <MangaPractiseView
            lessonId={activeLesson.id}
            lessonTitle={activeLesson.title}
            palette={pal}
            bubbleDrills={activeLesson.bubbleDrills}
            choiceDrills={activeLesson.choiceDrills}
            onDone={() => setStep('retell')}
            onRecallChanged={() => setDueCount(getDueRecallCount())}
          />
        )}

        {/* STEP 4: Speak or write */}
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

        {/* STEP 5: Recall (1, 3, 7 days) */}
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

  // Full-width Manga Story index (zero pills, zero tags, zero boxed cards, zero numbered headings, zero eyebrow labels, zero gradients)
  return (
    <div className="w-full space-y-8">
      <header className="space-y-3 pb-6 border-b-[3px] border-[var(--nb-ink)]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2 max-w-[65ch]">
            <h1 className="font-display font-bold text-3xl sm:text-5xl tracking-tight text-[var(--nb-ink)] leading-tight">
              Manga Story
            </h1>
            <p className="text-base sm:text-lg text-[var(--nb-ink-soft)] leading-relaxed">
              Learn tenses, prepositions and speaking patterns through angled story scenes, speech bubbles and gentle retelling
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm font-bold">
            {dueCount > 0 && (
              <span className="text-[#B83227]">
                {dueCount} ready for recall
              </span>
            )}
            <button
              type="button"
              onClick={() => setPdfStudioOpen(true)}
              className="min-h-[44px] inline-flex items-center gap-1.5 text-[var(--nb-ink)] hover:underline underline-offset-4 cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>{role === 'admin' ? 'Teacher PDF Studio' : 'Upload chapter PDF'}</span>
            </button>
          </div>
        </div>

        {/* Clean typographic genre selector */}
        <div className="flex items-center gap-4 overflow-x-auto pt-2" role="group" aria-label="Filter by genre">
          <button
            type="button"
            onClick={() => setGenreFilter('all')}
            className="min-h-[40px] text-sm sm:text-base font-bold whitespace-nowrap cursor-pointer pb-1"
            style={{
              color: genreFilter === 'all' ? 'var(--nb-ink)' : 'var(--nb-ink-soft)',
              borderBottom: genreFilter === 'all' ? '3px solid #B83227' : '3px solid transparent',
            }}
          >
            All genres
          </button>
          {(Object.keys(GENRE_PALETTES) as MangaGenreId[]).map((gid) => {
            const g = GENRE_PALETTES[gid];
            const active = genreFilter === gid;
            return (
              <button
                key={gid}
                type="button"
                onClick={() => setGenreFilter(gid)}
                className="min-h-[40px] text-sm sm:text-base font-bold whitespace-nowrap cursor-pointer pb-1"
                style={{
                  color: active ? g.palette.ink : 'var(--nb-ink-soft)',
                  borderBottom: active ? `3px solid ${g.palette.accent}` : '3px solid transparent',
                }}
              >
                {g.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Full-width dynamic manga-page strip list (no boxed nested cards) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-8">
        {filteredMeta.map((meta, idx) => {
          const pal = meta.palette;
          const isWide = idx % 3 === 0;
          const done = completedIds.includes(meta.id);
          const loadingThis = loadingLessonId === meta.id;

          return (
            <button
              key={meta.id}
              type="button"
              onClick={() => void openLesson(meta)}
              className={`group text-left w-full flex flex-col justify-between p-5 sm:p-6 cursor-pointer transition-transform active:scale-[0.99] ${
                isWide ? 'md:col-span-2 manga-shape-wide' : idx % 2 === 0 ? 'manga-shape-slant-l' : 'manga-shape-slant-r'
              } ${reducedMotion ? '' : 'manga-panel-reveal'}`}
              style={{
                backgroundColor: pal.paper,
                color: pal.ink,
                borderTop: `3px solid ${pal.rule}`,
                borderBottom: `4px solid ${pal.accent}`,
                borderLeft: `3px solid ${pal.rule}`,
                borderRight: `3px solid ${pal.rule}`,
                animationDelay: reducedMotion ? '0ms' : `${Math.min(idx, 5) * 45}ms`,
              }}
            >
              <div className="space-y-2">
                <p className="text-sm" style={{ color: pal.muted }}>
                  {meta.series} · {meta.genreLabel} · {meta.panelCount} panels{done ? ' · Completed' : ''}
                </p>
                <h2 className="font-display font-bold text-2xl sm:text-3xl leading-tight tracking-tight group-hover:underline underline-offset-4">
                  {meta.title}
                </h2>
                <p className="text-base sm:text-lg leading-snug max-w-[60ch]" style={{ color: pal.ink }}>
                  {meta.scene}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-4 mt-4" style={{ borderTop: `1px solid ${pal.rule}` }}>
                <span className="text-base font-bold" style={{ color: pal.accent }}>
                  {meta.skill}
                </span>
                <span className="text-sm font-bold inline-flex items-center gap-1.5" style={{ color: pal.ink }}>
                  <span>{loadingThis ? 'Opening...' : 'Open story'}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Global Recall summary directly below the shelf */}
      <section className="pt-8 border-t-[3px] border-[var(--nb-ink)]">
        <MangaRecallView
          palette={GENRE_PALETTES.adventure.palette}
          onRecallChanged={() => setDueCount(getDueRecallCount())}
        />
      </section>
    </div>
  );
}
