import { useMemo, useState } from 'react';
import { RotateCcw, ArrowRight, Check } from 'lucide-react';
import type { MangaBubbleDrill, MangaChoiceDrill, MangaPalette } from '@/src/data/mangaStoryTypes';
import { recordMissedRecallItem } from '@/src/utils/mangaStorage';

interface MangaPractiseViewProps {
  lessonId: string;
  lessonTitle: string;
  palette: MangaPalette;
  bubbleDrills: MangaBubbleDrill[];
  choiceDrills: MangaChoiceDrill[];
  onDone: () => void;
  onRecallChanged: () => void;
}

function deterministicShuffle(words: string[], seedText: string): string[] {
  const arr = [...words];
  let seed = 0;
  for (let i = 0; i < seedText.length; i++) seed = (seed * 31 + seedText.charCodeAt(i)) >>> 0;
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function MangaPractiseView({
  lessonId,
  lessonTitle,
  palette,
  bubbleDrills,
  choiceDrills,
  onDone,
  onRecallChanged,
}: MangaPractiseViewProps) {
  const [bubbleIdx, setBubbleIdx] = useState(0);
  const [placed, setPlaced] = useState<Array<{ id: string; word: string }>>([]);
  const [bubbleStatus, setBubbleStatus] = useState<'idle' | 'right' | 'retry'>('idle');
  const [dragWordId, setDragWordId] = useState<string | null>(null);
  const [choiceAnswers, setChoiceAnswers] = useState<Record<string, number>>({});

  const activeBubble = bubbleDrills[bubbleIdx];
  const wordBank = useMemo(() => {
    if (!activeBubble) return [];
    const combined = [...activeBubble.correctWords, ...(activeBubble.distractors || [])];
    const items = combined.map((word, idx) => ({ id: `${activeBubble.id}-${idx}-${word}`, word }));
    return deterministicShuffle(
      items.map((x) => `${x.id}||${x.word}`),
      activeBubble.id
    ).map((packed) => {
      const [id, word] = packed.split('||');
      return { id, word };
    });
  }, [activeBubble]);

  const placedIds = new Set(placed.map((p) => p.id));
  const available = wordBank.filter((w) => !placedIds.has(w.id));

  function addWord(item: { id: string; word: string }) {
    if (placedIds.has(item.id) || bubbleStatus === 'right') return;
    setPlaced((prev) => [...prev, item]);
    setBubbleStatus('idle');
  }

  function removeWord(id: string) {
    if (bubbleStatus === 'right') return;
    setPlaced((prev) => prev.filter((p) => p.id !== id));
    setBubbleStatus('idle');
  }

  function checkBubble() {
    if (!activeBubble) return;
    const expected = activeBubble.correctWords.join(' ').toLowerCase();
    const actual = placed.map((p) => p.word).join(' ').toLowerCase();
    if (actual === expected) {
      setBubbleStatus('right');
    } else {
      setBubbleStatus('retry');
      recordMissedRecallItem({
        key: `${lessonId}::bubble::${activeBubble.id}`,
        lessonId,
        lessonTitle,
        prompt: activeBubble.prompt,
        answer: activeBubble.correctWords.join(' '),
        explanation: activeBubble.ruleNote,
      });
      onRecallChanged();
    }
  }

  function nextBubble() {
    setPlaced([]);
    setBubbleStatus('idle');
    setBubbleIdx((i) => Math.min(bubbleDrills.length - 1, i + 1));
  }

  function pickChoice(drill: MangaChoiceDrill, idx: number) {
    setChoiceAnswers((prev) => ({ ...prev, [drill.id]: idx }));
    if (idx !== drill.correctIndex) {
      recordMissedRecallItem({
        key: `${lessonId}::choice::${drill.id}`,
        lessonId,
        lessonTitle,
        prompt: `${drill.sentenceBefore} _____ ${drill.sentenceAfter}`.trim(),
        answer: drill.options[drill.correctIndex],
        explanation: drill.explanation,
      });
      onRecallChanged();
    }
  }

  const allChoicesDone = choiceDrills.every((c) => choiceAnswers[c.id] !== undefined);

  return (
    <div className="w-full space-y-10">
      {/* Part A: Drag or tap words into the speech bubble */}
      {activeBubble && (
        <section className="space-y-4 pb-8" style={{ borderBottom: `2px solid ${palette.rule}` }}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display font-bold text-xl sm:text-2xl" style={{ color: palette.ink }}>
              Build the speech bubble
            </h3>
            <span className="text-sm tabular-nums" style={{ color: palette.muted }}>
              {bubbleIdx + 1} of {bubbleDrills.length}
            </span>
          </div>

          <p className="text-base sm:text-lg" style={{ color: palette.ink }}>
            {activeBubble.prompt}
          </p>

          {/* Drop zone shaped like a crisp manga speech bubble (flat, no shadows/glow) */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (!dragWordId) return;
              const match = available.find((w) => w.id === dragWordId);
              if (match) addWord(match);
              setDragWordId(null);
            }}
            className="min-h-[84px] p-4 flex flex-wrap items-center gap-2.5"
            style={{
              backgroundColor: palette.paper,
              border: `3px solid ${bubbleStatus === 'right' ? '#256B45' : bubbleStatus === 'retry' ? palette.accent : palette.rule}`,
            }}
            aria-label="Speech bubble word drop zone"
          >
            {placed.length === 0 ? (
              <span className="text-base" style={{ color: palette.muted }}>
                Drag words here, or tap words below to place them in order
              </span>
            ) : (
              placed.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => removeWord(item.id)}
                  className="min-h-[42px] px-4 py-1.5 font-display font-bold text-base sm:text-lg cursor-pointer transition-transform active:scale-95"
                  style={{ backgroundColor: palette.ink, color: palette.paper }}
                >
                  {item.word}
                </button>
              ))
            )}
          </div>

          {/* Word tray */}
          <div className="flex flex-wrap gap-2.5">
            {available.map((item) => (
              <button
                key={item.id}
                type="button"
                draggable
                onDragStart={() => setDragWordId(item.id)}
                onDragEnd={() => setDragWordId(null)}
                onClick={() => addWord(item)}
                className="min-h-[44px] px-4 py-2 font-display font-bold text-base sm:text-lg cursor-pointer transition-transform active:scale-95"
                style={{
                  backgroundColor: palette.panel,
                  color: palette.ink,
                  borderBottom: `3px solid ${palette.rule}`,
                }}
              >
                {item.word}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {bubbleStatus !== 'right' ? (
              <button
                type="button"
                onClick={checkBubble}
                disabled={placed.length === 0}
                className="min-h-[46px] px-6 py-2 font-bold text-sm sm:text-base cursor-pointer disabled:opacity-40 transition-transform active:scale-95"
                style={{ backgroundColor: palette.accent, color: palette.accentText }}
              >
                Check sentence
              </button>
            ) : bubbleIdx < bubbleDrills.length - 1 ? (
              <button
                type="button"
                onClick={nextBubble}
                className="min-h-[46px] px-6 py-2 font-bold text-sm sm:text-base inline-flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
                style={{ backgroundColor: palette.accent, color: palette.accentText }}
              >
                <span>Next bubble</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => {
                setPlaced([]);
                setBubbleStatus('idle');
              }}
              className="min-h-[46px] px-4 py-2 font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
              style={{ color: palette.ink }}
            >
              <RotateCcw className="w-4 h-4" />
              <span>Clear</span>
            </button>
          </div>

          {bubbleStatus === 'right' && (
            <p className="text-base font-bold flex items-center gap-2" style={{ color: '#256B45' }}>
              <Check className="w-5 h-5 shrink-0" />
              <span>Spot on — {activeBubble.ruleNote}</span>
            </p>
          )}
          {bubbleStatus === 'retry' && (
            <p className="text-base leading-relaxed" style={{ color: palette.accent }}>
              Almost there. Hint: {activeBubble.hint} (Added to your Recall review)
            </p>
          )}
        </section>
      )}

      {/* Part B: Choose the right form */}
      <section className="space-y-6">
        <h3 className="font-display font-bold text-xl sm:text-2xl" style={{ color: palette.ink }}>
          Choose the right form
        </h3>

        <div className="space-y-7">
          {choiceDrills.map((drill) => {
            const chosen = choiceAnswers[drill.id];
            const isCorrect = chosen === drill.correctIndex;

            return (
              <div
                key={drill.id}
                className="pb-6 space-y-3"
                style={{ borderBottom: `1px solid ${palette.rule}` }}
              >
                <p className="text-lg sm:text-xl font-bold leading-snug" style={{ color: palette.ink }}>
                  {drill.sentenceBefore}{' '}
                  <span
                    className="inline-block min-w-[84px] text-center px-2 border-b-[3px]"
                    style={{ borderColor: chosen === undefined ? palette.muted : isCorrect ? '#256B45' : palette.accent }}
                  >
                    {chosen !== undefined ? drill.options[chosen] : '______'}
                  </span>{' '}
                  {drill.sentenceAfter}
                </p>

                <div className="flex flex-wrap gap-2.5">
                  {drill.options.map((opt, idx) => {
                    const selected = chosen === idx;
                    const showRight = chosen !== undefined && idx === drill.correctIndex;
                    const bg = showRight
                      ? '#256B45'
                      : selected && !isCorrect
                        ? palette.accent
                        : palette.panel;
                    const fg = showRight || (selected && !isCorrect) ? '#FFFFFF' : palette.ink;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => pickChoice(drill, idx)}
                        className="min-h-[46px] px-5 py-2 font-bold text-base cursor-pointer transition-transform active:scale-95"
                        style={{ backgroundColor: bg, color: fg }}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {chosen !== undefined && (
                  <p
                    className="text-sm sm:text-base leading-relaxed"
                    style={{ color: isCorrect ? '#256B45' : palette.ink }}
                  >
                    {isCorrect ? 'Right choice — ' : 'Saved for Recall — '}
                    {drill.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={onDone}
            className="min-h-[48px] px-7 py-2.5 font-bold text-base inline-flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
            style={{ backgroundColor: palette.accent, color: palette.accentText }}
          >
            <span>{allChoicesDone ? 'Continue to Speak or write' : 'Skip to Speak or write'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
