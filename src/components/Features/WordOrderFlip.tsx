import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, RotateCcw, Volume2 } from 'lucide-react';
import { SpeechService } from '@/src/services/SpeechService';
import { useAppStore } from '@/src/store/useAppStore';
import { WORD_ORDER_ITEMS, type FlipDifficulty } from './wordOrderFlipData';

const DONE_KEY = 'hilodude_word_order_done_v1';

function loadDoneIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DONE_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return new Set(arr.map(String));
    }
  } catch {
    // ignore storage errors
  }
  return new Set();
}

function saveDoneIds(ids: Set<string>) {
  try {
    localStorage.setItem(DONE_KEY, JSON.stringify([...ids]));
  } catch {
    // ignore storage errors
  }
}

export function WordOrderFlip() {
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const liteMode = useAppStore((s) => s.liteMode);
  const [level, setLevel] = useState<FlipDifficulty>(1);
  const [index, setIndex] = useState(0);
  const [doneIds, setDoneIds] = useState<Set<string>>(loadDoneIds);

  const levelItems = useMemo(
    () => WORD_ORDER_ITEMS.filter((it) => it.level === level),
    [level]
  );
  const item = levelItems[index] || levelItems[0];

  const [blocks, setBlocks] = useState<string[]>(() => [...item.sovWords]);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [checked, setChecked] = useState<'idle' | 'right' | 'try'>('idle');
  const [showTamilNote, setShowTamilNote] = useState(true);

  function loadItem(nextLevel: FlipDifficulty, nextIdx: number) {
    const list = WORD_ORDER_ITEMS.filter((it) => it.level === nextLevel);
    const target = list[nextIdx] || list[0];
    setLevel(nextLevel);
    setIndex(nextIdx);
    setBlocks([...target.sovWords]);
    setChecked('idle');
    setDragIdx(null);
  }

  function swap(a: number, b: number) {
    if (a === b || a < 0 || b < 0 || a >= blocks.length || b >= blocks.length) return;
    setBlocks((prev) => {
      const next = [...prev];
      const tmp = next[a];
      next[a] = next[b];
      next[b] = tmp;
      return next;
    });
    setChecked('idle');
  }

  function checkAnswer() {
    const matches = blocks.every((w, i) => w === item.svoWords[i]);
    if (matches) {
      setChecked('right');
      const nextDone = new Set(doneIds);
      nextDone.add(item.id);
      setDoneIds(nextDone);
      saveDoneIds(nextDone);
      SpeechService.speak(item.svoWords.join(' '), { rate: 0.94 });
    } else {
      setChecked('try');
    }
  }

  function showFlipAnswer() {
    setBlocks([...item.svoWords]);
    setChecked('right');
    SpeechService.speak(item.svoWords.join(' '), { rate: 0.92 });
  }

  const completedInLevel = levelItems.filter((it) => doneIds.has(it.id)).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="nb-tag bg-[#E9A820] text-[#1C1B19]">Tamil → English order</p>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl">
            Word-Order Flip
          </h2>
          <p className="text-sm sm:text-base text-[var(--nb-ink-soft)] max-w-2xl">
            Tamil puts the verb at the end (S-O-V). English puts it right after the person (S-V-O). Drag blocks or use the arrow buttons to flip each sentence.
          </p>
        </div>

        <div className="nb-card-flat px-4 py-2 font-mono-num text-sm font-bold">
          {doneIds.size} / {WORD_ORDER_ITEMS.length} flipped
        </div>
      </div>

      {/* 3 Difficulty levels */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Difficulty level">
        {([1, 2, 3] as FlipDifficulty[]).map((lv) => {
          const active = level === lv;
          const label = lv === 1 ? 'Level 1 · Everyday' : lv === 2 ? 'Level 2 · Place & Time' : 'Level 3 · Work & Reasons';
          return (
            <button
              key={lv}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => loadItem(lv, 0)}
              className={`px-4 min-h-[42px] text-sm font-bold nb-btn ${
                active ? 'nb-btn-red' : 'nb-btn-paper'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Active card */}
      <div className="nb-card nb-ruled p-5 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono-num text-xs font-bold text-[var(--nb-ink-soft)]">
            Sentence {index + 1} of {levelItems.length} · Level done: {completedInLevel}/{levelItems.length}
          </span>
          <button
            type="button"
            onClick={() => setShowTamilNote((v) => !v)}
            className="text-xs font-bold underline underline-offset-4 cursor-pointer"
          >
            {showTamilNote ? 'Hide Tamil note' : 'Show Tamil note'}
          </button>
        </div>

        {/* Tamil source sentence */}
        <div className="p-4 border-2 border-[var(--pop-border)] rounded-[5px] bg-[var(--nb-paper)]">
          <p className="font-mono-num text-[11px] font-bold uppercase text-[var(--nb-ink-soft)] mb-1">
            Tamil sentence (S-O-V)
          </p>
          <p className="font-tamil text-xl sm:text-2xl font-bold leading-snug">
            {item.tamil}
          </p>
        </div>

        {/* Draggable + keyboard-arrow word blocks */}
        <div className="space-y-2">
          <p className="font-mono-num text-xs font-bold text-[var(--nb-ink-soft)]">
            Drag blocks or press ‹ / › to arrange in English order (S-V-O):
          </p>
          <div className="flex flex-wrap gap-3">
            {blocks.map((word, idx) => {
              const correctSlot = checked !== 'idle' && word === item.svoWords[idx];
              const movedFromStart = word !== item.sovWords[idx];
              return (
                <motion.div
                  key={word}
                  layout={!reducedMotion && !liteMode}
                  transition={{ duration: 0.2 }}
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIdx !== null) swap(dragIdx, idx);
                    setDragIdx(null);
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-2 border-2 border-[var(--pop-border)] rounded-[6px] shadow-[3px_3px_0_var(--pop-border)] select-none cursor-grab active:cursor-grabbing ${
                    correctSlot
                      ? 'bg-[#2F6B4F] text-[#FFFDF8]'
                      : movedFromStart
                        ? 'bg-[#E9A820] text-[#1C1B19]'
                        : 'bg-[var(--nb-paper-card)] text-[var(--nb-ink)]'
                  }`}
                >
                  <button
                    type="button"
                    aria-label={`Move "${word}" left`}
                    disabled={idx === 0}
                    onClick={() => swap(idx, idx - 1)}
                    className="min-w-[28px] min-h-[28px] flex items-center justify-center rounded-[3px] border border-current/40 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-display font-bold text-lg px-2">{word}</span>
                  <button
                    type="button"
                    aria-label={`Move "${word}" right`}
                    disabled={idx === blocks.length - 1}
                    onClick={() => swap(idx, idx + 1)}
                    className="min-w-[28px] min-h-[28px] flex items-center justify-center rounded-[3px] border border-current/40 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={checkAnswer}
            className="min-h-[46px] px-5 nb-btn nb-btn-red font-bold inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            Check order
          </button>
          <button
            type="button"
            onClick={showFlipAnswer}
            className="min-h-[46px] px-4 nb-btn nb-btn-turmeric font-bold text-sm"
          >
            Flip it for me
          </button>
          <button
            type="button"
            onClick={() => loadItem(level, index)}
            className="min-h-[46px] px-4 nb-btn nb-btn-paper font-bold text-sm inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => SpeechService.speak(item.svoWords.join(' '), { rate: 0.9 })}
            className="min-h-[46px] px-4 nb-btn nb-btn-paper font-bold text-sm inline-flex items-center gap-1.5"
          >
            <Volume2 className="w-4 h-4" />
            Hear English
          </button>
        </div>

        {/* Feedback */}
        {checked !== 'idle' && (
          <div
            role="status"
            className={`p-4 border-2 border-[var(--pop-border)] rounded-[5px] space-y-1.5 ${
              checked === 'right'
                ? 'bg-[#DFECE3] text-[#1C1B19]'
                : 'bg-[#F8E5D8] text-[#1C1B19]'
            }`}
          >
            <p className="font-display font-bold text-lg">
              {checked === 'right'
                ? `Correct order: ${item.svoWords.join(' ')}`
                : 'Almost there — green blocks are in the right spot.'}
            </p>
            <p className="text-sm">{item.noteEn}</p>
            {showTamilNote && (
              <p className="font-tamil text-sm font-medium pt-0.5">{item.noteTa}</p>
            )}
          </div>
        )}

        {/* Prev / Next */}
        <div className="pt-3 border-t-2 border-dashed border-[var(--pop-border)]/35 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => loadItem(level, Math.max(0, index - 1))}
            className="min-h-[44px] px-4 nb-btn nb-btn-paper text-sm font-bold inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous
          </button>
          <button
            type="button"
            onClick={() => loadItem(level, (index + 1) % levelItems.length)}
            className="min-h-[44px] px-5 nb-btn nb-btn-leaf text-sm font-bold inline-flex items-center gap-1.5"
          >
            Next sentence
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
