import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Crop, FileUp, Plus, Sparkles, Trash2 } from 'lucide-react';
import { GENRE_PALETTES } from '@/src/data/mangaStoryMeta';
import type { CustomPdfLesson, MangaGenreId, MangaPanelSlot } from '@/src/data/mangaStoryTypes';
import {
  compressToWebpDataUrl,
  deleteCustomLesson,
  listCustomLessons,
  saveCustomLesson,
} from '@/src/utils/mangaStorage';

interface PdfLessonStudioProps {
  onBack: () => void;
  onLessonsChanged: () => void;
}

interface RenderedPage {
  pageNum: number;
  thumbUrl: string;
  fullWidth: number;
  fullHeight: number;
  canvas: HTMLCanvasElement;
  text: string;
}

interface EditableVocab {
  word: string;
  meaning: string;
  example: string;
}

interface EditableGrammar {
  sentence: string;
  highlight: string;
  ruleTitle: string;
  explanation: string;
}

interface EditableQuestion {
  sentenceBefore: string;
  sentenceAfter: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanation: string;
}

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function makeLocalSuggestions(rawText: string, title: string, skill: string): {
  vocabulary: EditableVocab[];
  grammar: EditableGrammar[];
  questions: EditableQuestion[];
} {
  const words = Array.from(
    new Set(
      (rawText || '')
        .split(/[^A-Za-z]+/)
        .map((w) => w.trim())
        .filter((w) => w.length >= 6 && w.length <= 16)
    )
  ).slice(0, 4);

  const vocabulary: EditableVocab[] =
    words.length > 0
      ? words.map((w) => ({
          word: w.toLowerCase(),
          meaning: 'Write a simple classroom meaning here',
          example: `We talked about "${w.toLowerCase()}" while reading ${title || 'this chapter'}.`,
        }))
      : [
          {
            word: 'promise',
            meaning: 'To say clearly that you will do something',
            example: 'She made a promise to practise every evening.',
          },
          {
            word: 'quietly',
            meaning: 'In a calm way with very little noise',
            example: 'He stepped quietly across the hallway.',
          },
        ];

  const firstSentence =
    rawText
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .find((s) => s.split(/\s+/).length >= 5 && s.length <= 120) ||
    `We will review ${skill || 'this grammar pattern'} after reading the selected panels.`;

  const highlight = firstSentence.split(/\s+/).slice(1, 3).join(' ') || firstSentence.split(/\s+/)[0] || '';

  const grammar: EditableGrammar[] = [
    {
      sentence: firstSentence,
      highlight,
      ruleTitle: skill || 'Notice the sentence pattern',
      explanation: 'Edit this explanation in plain English so students understand how the pattern works in this panel.',
    },
  ];

  const questions: EditableQuestion[] = [
    {
      sentenceBefore: 'Before leaving the room, he promised he',
      sentenceAfter: 'back before sunset.',
      options: ['will come', 'will came', 'coming'],
      correctIndex: 0,
      explanation: 'Replace this question with a sentence based on your approved chapter panels.',
    },
  ];

  return { vocabulary, grammar, questions };
}

export function PdfLessonStudio({ onBack, onLessonsChanged }: PdfLessonStudioProps) {
  const [savedLessons, setSavedLessons] = useState<CustomPdfLesson[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [permissionOk, setPermissionOk] = useState(false);
  const [sourceFileName, setSourceFileName] = useState('');
  const [title, setTitle] = useState('');
  const [series, setSeries] = useState('');
  const [skill, setSkill] = useState('');
  const [genre, setGenre] = useState<MangaGenreId>('slice-of-life');
  const [intro, setIntro] = useState('');

  const [pages, setPages] = useState<RenderedPage[]>([]);
  const [activePageIdx, setActivePageIdx] = useState(0);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Picked cropped WebP panels
  const [pickedPanels, setPickedPanels] = useState<Array<{ id: string; caption: string; bubbleText: string; dataUrl: string }>>([]);

  // Drag-crop rectangle in normalized 0..1 coordinates
  const previewWrapRef = useRef<HTMLDivElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const [cropRect, setCropRect] = useState<CropRect | null>(null);

  // Editable AI/local suggestions
  const [vocabulary, setVocabulary] = useState<EditableVocab[]>([]);
  const [grammar, setGrammar] = useState<EditableGrammar[]>([]);
  const [questions, setQuestions] = useState<EditableQuestion[]>([]);

  const palette = GENRE_PALETTES[genre].palette;
  const activePage = pages[activePageIdx];

  useEffect(() => {
    void listCustomLessons().then(setSavedLessons);
  }, []);

  // Draw active page onto interactive preview canvas
  useEffect(() => {
    if (!activePage || !previewCanvasRef.current) return;
    const dst = previewCanvasRef.current;
    dst.width = activePage.canvas.width;
    dst.height = activePage.canvas.height;
    const ctx = dst.getContext('2d');
    if (ctx) {
      ctx.drawImage(activePage.canvas, 0, 0);
    }
    setCropRect(null);
  }, [activePage]);

  async function handlePdfUpload(file: File | undefined) {
    if (!file) return;
    if (!permissionOk) {
      setStatusMsg('Please confirm you have permission to use this PDF first');
      return;
    }
    setLoadingPdf(true);
    setStatusMsg('Loading PDF reader...');
    try {
      // Dynamically import pdfjs-dist and its Vite worker ONLY when a teacher opens a PDF
      const [pdfjsLib, workerMod] = await Promise.all([
        import('pdfjs-dist'),
        import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
      ]);
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;

      const bytes = new Uint8Array(await file.arrayBuffer());
      const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
      const limit = Math.min(doc.numPages, 12);
      const rendered: RenderedPage[] = [];

      for (let p = 1; p <= limit; p++) {
        setStatusMsg(`Rendering page ${p} of ${limit}...`);
        const page = await doc.getPage(p);
        const vp = page.getViewport({ scale: 1.25 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;
        }
        let text = '';
        try {
          const tc = await page.getTextContent();
          text = tc.items
            .map((item) => ('str' in item ? String(item.str || '') : ''))
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim();
        } catch {
          text = '';
        }
        const thumbUrl = await compressToWebpDataUrl(canvas, 220, 0.72);
        rendered.push({
          pageNum: p,
          thumbUrl,
          fullWidth: canvas.width,
          fullHeight: canvas.height,
          canvas,
          text,
        });
      }

      setPages(rendered);
      setActivePageIdx(0);
      setSourceFileName(file.name);
      if (!title) {
        setTitle(file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').replace(/\.$/, '').trim());
      }
      setStatusMsg(`Ready — ${rendered.length} page${rendered.length === 1 ? '' : 's'} rendered. Select panels below.`);
    } catch {
      setStatusMsg('Could not open that PDF file. Please try a standard unprotected PDF.');
    } finally {
      setLoadingPdf(false);
    }
  }

  function pointerToNorm(e: React.PointerEvent<HTMLDivElement>): { x: number; y: number } | null {
    const el = previewWrapRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  }

  async function addCroppedPanel(rect: CropRect, label?: string) {
    if (!activePage) return;
    if (rect.w < 0.05 || rect.h < 0.05) return;
    const sx = Math.round(rect.x * activePage.canvas.width);
    const sy = Math.round(rect.y * activePage.canvas.height);
    const sw = Math.max(10, Math.round(rect.w * activePage.canvas.width));
    const sh = Math.max(10, Math.round(rect.h * activePage.canvas.height));

    const cropCanvas = document.createElement('canvas');
    cropCanvas.width = sw;
    cropCanvas.height = sh;
    const ctx = cropCanvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(activePage.canvas, sx, sy, sw, sh, 0, 0, sw, sh);
    const dataUrl = await compressToWebpDataUrl(cropCanvas, 840, 0.76);

    setPickedPanels((prev) => [
      ...prev,
      {
        id: `pdf-p-${Date.now()}-${prev.length}`,
        caption: label || `Panel from page ${activePage.pageNum}`,
        bubbleText: '',
        dataUrl,
      },
    ]);
    setCropRect(null);
    setStatusMsg(`Added panel from page ${activePage.pageNum} as WebP`);
  }

  async function handleSuggest() {
    setSuggesting(true);
    setStatusMsg('Preparing suggestions...');
    const combinedText = pages.map((p) => p.text).filter(Boolean).join('\n').slice(0, 5000);
    try {
      const resp = await fetch('/api/manga/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim() || 'Classroom Chapter',
          skill: skill.trim() || 'Grammar in context',
          chapterText: combinedText,
          panelCaptions: pickedPanels.map((p) => p.caption),
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          ok?: boolean;
          source?: string;
          vocabulary?: EditableVocab[];
          grammar?: EditableGrammar[];
          questions?: EditableQuestion[];
        };
        if (data.ok && Array.isArray(data.vocabulary) && data.vocabulary.length > 0) {
          setVocabulary(data.vocabulary);
          setGrammar(Array.isArray(data.grammar) && data.grammar.length > 0 ? data.grammar : []);
          setQuestions(Array.isArray(data.questions) && data.questions.length > 0 ? data.questions : []);
          setStatusMsg(
            data.source === 'provider'
              ? 'Suggestions ready — please review, edit and approve before students see them'
              : 'Draft suggestions created locally — edit every field before approving'
          );
          setSuggesting(false);
          return;
        }
      }
    } catch {
      // fall through cleanly to local extraction
    }

    const fallback = makeLocalSuggestions(combinedText, title, skill);
    setVocabulary(fallback.vocabulary);
    setGrammar(fallback.grammar);
    setQuestions(fallback.questions);
    setStatusMsg('Draft suggestions created on your device — review and edit before approving');
    setSuggesting(false);
  }

  async function handleSave(approve: boolean) {
    const cleanTitle = title.trim().replace(/\.$/, '');
    if (!cleanTitle) {
      setStatusMsg('Please enter a lesson title first');
      return;
    }
    if (!permissionOk) {
      setStatusMsg('Please confirm permission to use this chapter PDF');
      return;
    }
    if (pickedPanels.length === 0) {
      setStatusMsg('Please pick at least one panel from the PDF');
      return;
    }

    const shapes: Array<MangaPanelSlot['shape']> = ['wide', 'slant-right', 'slant-left', 'tall'];
    const panels: MangaPanelSlot[] = pickedPanels.map((p, idx) => ({
      id: p.id,
      caption: p.caption.trim() || `Panel ${idx + 1}`,
      imageCue: 'Uploaded chapter panel',
      shape: shapes[idx % shapes.length],
      bubbleText: p.bubbleText.trim() || undefined,
    }));
    const customPanelImages: Record<string, string> = {};
    for (const p of pickedPanels) customPanelImages[p.id] = p.dataUrl;

    const lessonId = editingId || `pdf-${Date.now()}`;
    const now = Date.now();
    const record: CustomPdfLesson = {
      id: lessonId,
      isCustom: true,
      approved: approve,
      createdAt: now,
      updatedAt: now,
      sourceFileName: sourceFileName || 'chapter.pdf',
      permissionConfirmed: permissionOk,
      series: series.trim() || 'Classroom PDF',
      title: cleanTitle,
      scene: `${pickedPanels.length} teacher-selected panels`,
      skill: skill.trim() || 'Reading and grammar',
      genre,
      genreLabel: GENRE_PALETTES[genre].label,
      palette,
      panelCount: panels.length,
      intro: intro.trim() || 'Read the selected panels carefully, notice the language pattern, and retell the scene in your own words.',
      panels,
      customPanelImages,
      vocabulary: vocabulary.filter((v) => v.word.trim()),
      notice: grammar
        .filter((g) => g.sentence.trim())
        .map((g, i) => ({
          id: `gn-${i}`,
          sentence: g.sentence.trim(),
          highlight: g.highlight.trim() || g.sentence.trim().split(/\s+/)[0] || '',
          ruleTitle: g.ruleTitle.trim() || 'Language note',
          explanation: g.explanation.trim() || 'Look closely at how this sentence works in context.',
          example: g.sentence.trim(),
        })),
      bubbleDrills: grammar
        .filter((g) => g.sentence.trim())
        .slice(0, 2)
        .map((g, i) => {
          const tokens = g.sentence.replace(/[.!?]+$/g, '').split(/\s+/).filter(Boolean).slice(0, 7);
          return {
            id: `gb-${i}`,
            prompt: 'Arrange the words in natural order',
            correctWords: tokens,
            hint: 'Start with the subject and watch the verb placement.',
            ruleNote: g.ruleTitle || 'Check word order carefully.',
          };
        }),
      choiceDrills: questions
        .filter((q) => q.sentenceBefore.trim() || q.sentenceAfter.trim())
        .map((q, i) => ({
          id: `gc-${i}`,
          sentenceBefore: q.sentenceBefore,
          sentenceAfter: q.sentenceAfter,
          options: q.options,
          correctIndex: q.correctIndex,
          explanation: q.explanation,
        })),
      retell: {
        prompt: 'Retell what happens in these panels in 2 to 4 clear sentences using one new word from the lesson.',
        targetWords: vocabulary.slice(0, 3).map((v) => v.word).filter(Boolean),
        grammarCheck: grammar[0]?.highlight || 'the',
        modelAnswer: grammar[0]?.sentence || 'Read the panels again and describe who is speaking, what happened, and why it matters.',
      },
    };

    await saveCustomLesson(record);
    const updated = await listCustomLessons();
    setSavedLessons(updated);
    onLessonsChanged();
    setStatusMsg(
      approve
        ? `"${cleanTitle}" approved and published inside Manga Story`
        : `"${cleanTitle}" saved as a teacher draft (hidden from students)`
    );
  }

  function loadForEdit(lesson: CustomPdfLesson) {
    setEditingId(lesson.id);
    setPermissionOk(lesson.permissionConfirmed);
    setSourceFileName(lesson.sourceFileName);
    setTitle(lesson.title);
    setSeries(lesson.series);
    setSkill(lesson.skill);
    setGenre(lesson.genre);
    setIntro(lesson.intro);
    setPickedPanels(
      lesson.panels.map((p) => ({
        id: p.id,
        caption: p.caption,
        bubbleText: p.bubbleText || '',
        dataUrl: lesson.customPanelImages?.[p.id] || '',
      }))
    );
    setVocabulary(lesson.vocabulary || []);
    setGrammar(
      lesson.notice.map((n) => ({
        sentence: n.sentence,
        highlight: n.highlight,
        ruleTitle: n.ruleTitle,
        explanation: n.explanation,
      }))
    );
    setQuestions(
      lesson.choiceDrills.map((c) => ({
        sentenceBefore: c.sentenceBefore,
        sentenceAfter: c.sentenceAfter,
        options: c.options,
        correctIndex: c.correctIndex,
        explanation: c.explanation,
      }))
    );
    setStatusMsg(`Editing "${lesson.title}"`);
  }

  async function handleToggleApprove(lesson: CustomPdfLesson) {
    await saveCustomLesson({ ...lesson, approved: !lesson.approved, updatedAt: Date.now() });
    setSavedLessons(await listCustomLessons());
    onLessonsChanged();
  }

  async function handleDelete(lessonId: string) {
    await deleteCustomLesson(lessonId);
    setSavedLessons(await listCustomLessons());
    onLessonsChanged();
    if (editingId === lessonId) setEditingId(null);
  }

  return (
    <div className="w-full space-y-8 pb-10" style={{ color: palette.ink }}>
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4" style={{ borderBottom: `3px solid ${palette.rule}` }}>
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-bold cursor-pointer mb-1 hover:underline underline-offset-4"
            style={{ color: palette.muted }}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Manga Story</span>
          </button>
          <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight">
            Teacher PDF Lessons
          </h2>
          <p className="text-base" style={{ color: palette.muted }}>
            Upload a chapter PDF you have permission to use, pick panels, edit suggestions, and approve before students see them
          </p>
        </div>
      </div>

      {statusMsg && (
        <p
          role="status"
          aria-live="polite"
          className="text-base font-bold py-2"
          style={{ color: palette.accent, borderBottom: `2px solid ${palette.rule}` }}
        >
          {statusMsg}
        </p>
      )}

      {/* Upload & permission */}
      <section className="space-y-4">
        <label className="flex items-start gap-3 text-base cursor-pointer max-w-[65ch]">
          <input
            type="checkbox"
            checked={permissionOk}
            onChange={(e) => setPermissionOk(e.target.checked)}
            className="mt-1 w-5 h-5 shrink-0 accent-[#1D4ED8]"
          />
          <span>
            I confirm that I own or have permission to use this chapter PDF for classroom teaching
          </span>
        </label>

        <div className="flex flex-wrap items-center gap-4">
          <label
            className={`min-h-[48px] px-6 py-2.5 font-bold text-base inline-flex items-center gap-2 cursor-pointer ${
              permissionOk ? '' : 'opacity-50'
            }`}
            style={{ backgroundColor: palette.accent, color: palette.accentText }}
          >
            <FileUp className="w-4 h-4" />
            <span>{loadingPdf ? 'Rendering PDF...' : 'Upload chapter PDF'}</span>
            <input
              type="file"
              accept="application/pdf"
              disabled={!permissionOk || loadingPdf}
              className="sr-only"
              onChange={(e) => {
                void handlePdfUpload(e.target.files?.[0]);
                e.currentTarget.value = '';
              }}
            />
          </label>
          {sourceFileName && (
            <span className="text-sm" style={{ color: palette.muted }}>
              Loaded: {sourceFileName}
            </span>
          )}
        </div>
      </section>

      {/* Rendered pages & panel picker */}
      {pages.length > 0 && activePage && (
        <section className="space-y-4 pt-4" style={{ borderTop: `2px solid ${palette.rule}` }}>
          <h3 className="font-display font-bold text-xl">Pick panels from rendered pages</h3>

          <div className="flex gap-3 overflow-x-auto pb-2">
            {pages.map((pg, idx) => (
              <button
                key={pg.pageNum}
                type="button"
                onClick={() => setActivePageIdx(idx)}
                className="shrink-0 flex flex-col items-center gap-1 cursor-pointer p-1"
                style={{
                  border: `3px solid ${idx === activePageIdx ? palette.accent : palette.rule}`,
                  backgroundColor: palette.panel,
                }}
              >
                <img
                  src={pg.thumbUrl}
                  alt={`Page ${pg.pageNum}`}
                  loading="lazy"
                  className="w-20 h-28 object-cover"
                />
                <span className="text-xs font-bold tabular-nums">Page {pg.pageNum}</span>
              </button>
            ))}
          </div>

          <p className="text-sm" style={{ color: palette.muted }}>
            Drag across the page to crop a custom panel, or tap a quick slice below for easy phone use
          </p>

          <div className="flex flex-wrap gap-2">
            {[
              { label: 'Full page', rect: { x: 0, y: 0, w: 1, h: 1 } },
              { label: 'Top half', rect: { x: 0, y: 0, w: 1, h: 0.5 } },
              { label: 'Bottom half', rect: { x: 0, y: 0.5, w: 1, h: 0.5 } },
              { label: 'Left half', rect: { x: 0, y: 0, w: 0.5, h: 1 } },
              { label: 'Right half', rect: { x: 0.5, y: 0, w: 0.5, h: 1 } },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => void addCroppedPanel(preset.rect, `${preset.label} of page ${activePage.pageNum}`)}
                className="min-h-[42px] px-4 py-1.5 text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                style={{ backgroundColor: palette.panel, color: palette.ink, borderBottom: `2px solid ${palette.rule}` }}
              >
                <Crop className="w-3.5 h-3.5" />
                <span>{preset.label}</span>
              </button>
            ))}
          </div>

          <div
            ref={previewWrapRef}
            onPointerDown={(e) => {
              const pt = pointerToNorm(e);
              if (!pt) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              dragStartRef.current = pt;
              setCropRect({ x: pt.x, y: pt.y, w: 0, h: 0 });
            }}
            onPointerMove={(e) => {
              if (!dragStartRef.current) return;
              const pt = pointerToNorm(e);
              if (!pt) return;
              const sx = dragStartRef.current.x;
              const sy = dragStartRef.current.y;
              setCropRect({
                x: Math.min(sx, pt.x),
                y: Math.min(sy, pt.y),
                w: Math.abs(pt.x - sx),
                h: Math.abs(pt.y - sy),
              });
            }}
            onPointerUp={() => {
              dragStartRef.current = null;
            }}
            className="relative max-w-2xl touch-none select-none cursor-crosshair"
            style={{ border: `3px solid ${palette.rule}` }}
          >
            <canvas ref={previewCanvasRef} className="block w-full h-auto" />
            {cropRect && cropRect.w > 0.02 && cropRect.h > 0.02 && (
              <div
                className="absolute pointer-events-none"
                style={{
                  left: `${cropRect.x * 100}%`,
                  top: `${cropRect.y * 100}%`,
                  width: `${cropRect.w * 100}%`,
                  height: `${cropRect.h * 100}%`,
                  border: `3px solid ${palette.accent}`,
                  backgroundColor: 'rgba(184, 50, 39, 0.14)',
                }}
              />
            )}
          </div>

          {cropRect && cropRect.w >= 0.05 && cropRect.h >= 0.05 && (
            <button
              type="button"
              onClick={() => void addCroppedPanel(cropRect)}
              className="min-h-[46px] px-6 py-2 font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
              style={{ backgroundColor: palette.accent, color: palette.accentText }}
            >
              <Plus className="w-4 h-4" />
              <span>Save selected area as panel</span>
            </button>
          )}
        </section>
      )}

      {/* Selected panels list */}
      {pickedPanels.length > 0 && (
        <section className="space-y-4 pt-4" style={{ borderTop: `2px solid ${palette.rule}` }}>
          <h3 className="font-display font-bold text-xl">Selected panels ({pickedPanels.length})</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {pickedPanels.map((p, idx) => (
              <div key={p.id} className="space-y-2 pb-4" style={{ borderBottom: `2px solid ${palette.rule}` }}>
                {p.dataUrl && (
                  <img
                    src={p.dataUrl}
                    alt={p.caption}
                    loading="lazy"
                    className="w-full aspect-[4/3] object-cover"
                    style={{ border: `2px solid ${palette.rule}` }}
                  />
                )}
                <input
                  type="text"
                  value={p.caption}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPickedPanels((prev) => prev.map((x, i) => (i === idx ? { ...x, caption: val } : x)));
                  }}
                  placeholder="Panel caption"
                  className="w-full px-3 py-2 text-sm bg-transparent"
                  style={{ borderBottom: `2px solid ${palette.rule}` }}
                />
                <input
                  type="text"
                  value={p.bubbleText}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPickedPanels((prev) => prev.map((x, i) => (i === idx ? { ...x, bubbleText: val } : x)));
                  }}
                  placeholder="Optional original speech bubble sentence"
                  className="w-full px-3 py-2 text-sm bg-transparent"
                  style={{ borderBottom: `1px solid ${palette.muted}` }}
                />
                <button
                  type="button"
                  onClick={() => setPickedPanels((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-sm font-bold inline-flex items-center gap-1 cursor-pointer"
                  style={{ color: palette.accent }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Lesson metadata & suggest button */}
      <section className="space-y-4 pt-4" style={{ borderTop: `2px solid ${palette.rule}` }}>
        <h3 className="font-display font-bold text-xl">Lesson details and suggestions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Lesson title (no full stop)"
            className="w-full px-3 py-2.5 text-base bg-transparent"
            style={{ borderBottom: `2px solid ${palette.rule}` }}
          />
          <input
            type="text"
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
            placeholder="English skill (e.g. Past continuous)"
            className="w-full px-3 py-2.5 text-base bg-transparent"
            style={{ borderBottom: `2px solid ${palette.rule}` }}
          />
          <input
            type="text"
            value={series}
            onChange={(e) => setSeries(e.target.value)}
            placeholder="Series or book name"
            className="w-full px-3 py-2.5 text-base bg-transparent"
            style={{ borderBottom: `2px solid ${palette.rule}` }}
          />
          <select
            value={genre}
            onChange={(e) => setGenre(e.target.value as MangaGenreId)}
            aria-label="Lesson genre palette"
            className="w-full px-3 py-2.5 text-base bg-transparent"
            style={{ borderBottom: `2px solid ${palette.rule}` }}
          >
            {(Object.keys(GENRE_PALETTES) as MangaGenreId[]).map((g) => (
              <option key={g} value={g}>
                {GENRE_PALETTES[g].label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => void handleSuggest()}
          disabled={suggesting}
          className="min-h-[46px] px-6 py-2 font-bold text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          style={{ backgroundColor: palette.panel, color: palette.ink, borderBottom: `3px solid ${palette.rule}` }}
        >
          <Sparkles className="w-4 h-4" />
          <span>{suggesting ? 'Generating suggestions...' : 'Suggest vocabulary, grammar and questions'}</span>
        </button>

        {/* Editable Vocabulary */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-base">Vocabulary</h4>
            <button
              type="button"
              onClick={() => setVocabulary((p) => [...p, { word: '', meaning: '', example: '' }])}
              className="text-sm font-bold cursor-pointer underline underline-offset-4"
            >
              Add word
            </button>
          </div>
          {vocabulary.map((v, i) => (
            <div key={i} className="grid grid-cols-1 sm:grid-cols-3 gap-2 pb-2" style={{ borderBottom: `1px solid ${palette.rule}` }}>
              <input
                value={v.word}
                onChange={(e) => setVocabulary((p) => p.map((x, idx) => (idx === i ? { ...x, word: e.target.value } : x)))}
                placeholder="Word"
                className="px-2 py-1.5 text-sm bg-transparent"
              />
              <input
                value={v.meaning}
                onChange={(e) => setVocabulary((p) => p.map((x, idx) => (idx === i ? { ...x, meaning: e.target.value } : x)))}
                placeholder="Simple meaning"
                className="px-2 py-1.5 text-sm bg-transparent"
              />
              <input
                value={v.example}
                onChange={(e) => setVocabulary((p) => p.map((x, idx) => (idx === i ? { ...x, example: e.target.value } : x)))}
                placeholder="Example sentence"
                className="px-2 py-1.5 text-sm bg-transparent"
              />
            </div>
          ))}
        </div>

        {/* Editable Grammar Examples */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-base">Grammar examples</h4>
            <button
              type="button"
              onClick={() =>
                setGrammar((p) => [...p, { sentence: '', highlight: '', ruleTitle: '', explanation: '' }])
              }
              className="text-sm font-bold cursor-pointer underline underline-offset-4"
            >
              Add grammar note
            </button>
          </div>
          {grammar.map((g, i) => (
            <div key={i} className="grid grid-cols-1 sm:grid-cols-2 gap-2 pb-3" style={{ borderBottom: `1px solid ${palette.rule}` }}>
              <input
                value={g.sentence}
                onChange={(e) => setGrammar((p) => p.map((x, idx) => (idx === i ? { ...x, sentence: e.target.value } : x)))}
                placeholder="Sentence"
                className="px-2 py-1.5 text-sm bg-transparent"
              />
              <input
                value={g.highlight}
                onChange={(e) => setGrammar((p) => p.map((x, idx) => (idx === i ? { ...x, highlight: e.target.value } : x)))}
                placeholder="Highlighted phrase"
                className="px-2 py-1.5 text-sm bg-transparent"
              />
              <input
                value={g.ruleTitle}
                onChange={(e) => setGrammar((p) => p.map((x, idx) => (idx === i ? { ...x, ruleTitle: e.target.value } : x)))}
                placeholder="Rule title"
                className="px-2 py-1.5 text-sm bg-transparent"
              />
              <input
                value={g.explanation}
                onChange={(e) => setGrammar((p) => p.map((x, idx) => (idx === i ? { ...x, explanation: e.target.value } : x)))}
                placeholder="Simple English explanation"
                className="px-2 py-1.5 text-sm bg-transparent"
              />
            </div>
          ))}
        </div>

        {/* Editable Questions */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-base">Practice questions</h4>
            <button
              type="button"
              onClick={() =>
                setQuestions((p) => [
                  ...p,
                  { sentenceBefore: '', sentenceAfter: '', options: ['', '', ''], correctIndex: 0, explanation: '' },
                ])
              }
              className="text-sm font-bold cursor-pointer underline underline-offset-4"
            >
              Add question
            </button>
          </div>
          {questions.map((q, i) => (
            <div key={i} className="space-y-2 pb-3" style={{ borderBottom: `1px solid ${palette.rule}` }}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  value={q.sentenceBefore}
                  onChange={(e) =>
                    setQuestions((p) => p.map((x, idx) => (idx === i ? { ...x, sentenceBefore: e.target.value } : x)))
                  }
                  placeholder="Text before blank"
                  className="px-2 py-1.5 text-sm bg-transparent"
                />
                <input
                  value={q.sentenceAfter}
                  onChange={(e) =>
                    setQuestions((p) => p.map((x, idx) => (idx === i ? { ...x, sentenceAfter: e.target.value } : x)))
                  }
                  placeholder="Text after blank"
                  className="px-2 py-1.5 text-sm bg-transparent"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {q.options.map((opt, oi) => (
                  <input
                    key={oi}
                    value={opt}
                    onChange={(e) => {
                      const opts: [string, string, string] = [...q.options] as [string, string, string];
                      opts[oi] = e.target.value;
                      setQuestions((p) => p.map((x, idx) => (idx === i ? { ...x, options: opts } : x)));
                    }}
                    placeholder={`Option ${oi + 1}${q.correctIndex === oi ? ' (correct)' : ''}`}
                    className="px-2 py-1.5 text-sm bg-transparent"
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Save Draft vs Approve & Publish */}
        <div className="flex flex-wrap gap-3 pt-4">
          <button
            type="button"
            onClick={() => void handleSave(true)}
            className="min-h-[48px] px-7 py-2.5 font-bold text-base inline-flex items-center gap-2 cursor-pointer"
            style={{ backgroundColor: palette.accent, color: palette.accentText }}
          >
            <Check className="w-4 h-4" />
            <span>Approve and publish to students</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSave(false)}
            className="min-h-[48px] px-6 py-2.5 font-bold text-base cursor-pointer"
            style={{ backgroundColor: palette.panel, color: palette.ink, borderBottom: `3px solid ${palette.rule}` }}
          >
            Save as draft
          </button>
        </div>
      </section>

      {/* Existing saved PDF lessons */}
      {savedLessons.length > 0 && (
        <section className="space-y-4 pt-6" style={{ borderTop: `3px solid ${palette.rule}` }}>
          <h3 className="font-display font-bold text-xl">Saved PDF lessons</h3>
          <div className="space-y-3">
            {savedLessons.map((lesson) => (
              <div
                key={lesson.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
                style={{ borderBottom: `1px solid ${palette.rule}` }}
              >
                <div>
                  <p className="font-bold text-base">{lesson.title}</p>
                  <p className="text-sm" style={{ color: palette.muted }}>
                    {lesson.skill} · {lesson.approved ? 'Approved for students' : 'Draft only'} · {lesson.panels.length} panels
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 text-sm font-bold">
                  <button type="button" onClick={() => loadForEdit(lesson)} className="cursor-pointer underline underline-offset-4">
                    Edit
                  </button>
                  <button type="button" onClick={() => void handleToggleApprove(lesson)} className="cursor-pointer underline underline-offset-4">
                    {lesson.approved ? 'Move to draft' : 'Approve'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(lesson.id)}
                    className="cursor-pointer"
                    style={{ color: palette.accent }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
