import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Volume2 } from 'lucide-react';
import { SpeechService } from '@/src/services/SpeechService';
import { RESCUE_SITUATIONS } from './rescuePhrasesData';

const TRIGGER_LABELS = {
  too_fast: 'Fast speech',
  hard_word: 'Hard word',
  interrupted: 'Interrupted',
};

export function RescuePhrases() {
  const [idx, setIdx] = useState(0);
  const [pickedChoice, setPickedChoice] = useState<number | null>(null);
  const [typedReply, setTypedReply] = useState('');
  const [typedFeedback, setTypedFeedback] = useState<'none' | 'good' | 'hint'>('none');
  const [doneIds, setDoneIds] = useState<string[]>([]);

  const item = RESCUE_SITUATIONS[idx];

  function playLine(slow = false) {
    SpeechService.speak(item.line, { rate: slow ? 0.8 : item.ttsRate });
  }

  function markDone() {
    setDoneIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
  }

  function checkChoice(choiceIdx: number) {
    setPickedChoice(choiceIdx);
    if (choiceIdx === item.bestIndex) {
      markDone();
      SpeechService.speak(item.choices[choiceIdx], { rate: 0.94 });
    }
  }

  function checkTyped() {
    const clean = typedReply.trim().toLowerCase();
    if (!clean) return;
    const hit = item.keywords.some((kw) => clean.includes(kw));
    setTypedFeedback(hit ? 'good' : 'hint');
    if (hit) markDone();
  }

  function go(nextIdx: number) {
    setIdx((nextIdx + RESCUE_SITUATIONS.length) % RESCUE_SITUATIONS.length);
    setPickedChoice(null);
    setTypedReply('');
    setTypedFeedback('none');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="nb-tag bg-[#D9432F] text-[#FFFDF8]">Stay calm in real talk</p>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl">
            Rescue Phrases
          </h2>
          <p className="text-sm sm:text-base text-[var(--nb-ink-soft)] max-w-2xl">
            Practise what to say when someone speaks too fast, uses a hard word, or cuts you off.
          </p>
        </div>
        <div className="nb-card-flat px-4 py-2 font-mono-num text-sm font-bold">
          {doneIds.length} / {RESCUE_SITUATIONS.length} handled
        </div>
      </div>

      <div className="nb-card p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-dashed border-[var(--pop-border)]/40">
          <div className="flex items-center gap-2">
            <span className="nb-tag bg-[#E9A820] text-[#1C1B19]">
              {TRIGGER_LABELS[item.trigger]}
            </span>
            <h3 className="font-display font-bold text-xl">{item.title}</h3>
          </div>
          <span className="font-mono-num text-xs font-bold text-[var(--nb-ink-soft)]">
            {idx + 1} / {RESCUE_SITUATIONS.length}
          </span>
        </div>

        {/* Incoming line */}
        <div className="p-4 border-2 border-[var(--pop-border)] rounded-[5px] bg-[var(--nb-paper)] space-y-3">
          <p className="font-mono-num text-xs font-bold text-[var(--nb-ink-soft)]">
            {item.speaker} says:
          </p>
          <p className="text-lg font-bold leading-snug break-words">
            “{item.line}”
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => playLine(false)}
              className="min-h-[40px] px-3.5 nb-btn nb-btn-paper text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Volume2 className="w-4 h-4" />
              Hear at real speed ({item.ttsRate}x)
            </button>
            <button
              type="button"
              onClick={() => playLine(true)}
              className="min-h-[40px] px-3.5 nb-btn nb-btn-turmeric text-xs font-bold inline-flex items-center gap-1.5"
            >
              Hear slowly
            </button>
          </div>
        </div>

        {/* Choose a rescue line */}
        <div className="space-y-2.5">
          <p className="font-mono-num text-xs font-bold text-[var(--nb-ink-soft)]">
            Pick the best rescue phrase:
          </p>
          <div className="space-y-2">
            {item.choices.map((c, cIdx) => {
              const chosen = pickedChoice === cIdx;
              const isBest = cIdx === item.bestIndex;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => checkChoice(cIdx)}
                  className={`w-full text-left px-4 py-3 min-h-[48px] nb-btn font-bold text-sm flex items-center justify-between gap-2 ${
                    chosen
                      ? isBest
                        ? 'nb-btn-leaf'
                        : 'bg-[#F8E5D8] text-[#1C1B19]'
                      : 'nb-btn-paper'
                  }`}
                >
                  <span>{c}</span>
                  {chosen && isBest && <Check className="w-4 h-4 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Or type your own rescue phrase (text fallback always available) */}
        <div className="pt-3 border-t-2 border-dashed border-[var(--pop-border)]/35 space-y-2">
          <label htmlFor="rescue-typed" className="block font-mono-num text-xs font-bold text-[var(--nb-ink-soft)]">
            Or type your own rescue phrase:
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="rescue-typed"
              type="text"
              value={typedReply}
              onChange={(e) => {
                setTypedReply(e.target.value);
                setTypedFeedback('none');
              }}
              placeholder="e.g. Sorry, could you repeat that slowly?"
              className="flex-1 min-h-[44px] px-3 border-2 border-[var(--pop-border)] rounded-[5px] bg-[var(--nb-paper-card)] text-sm font-medium"
            />
            <button
              type="button"
              onClick={checkTyped}
              className="min-h-[44px] px-5 nb-btn nb-btn-red text-sm font-bold"
            >
              Check line
            </button>
          </div>
          {typedFeedback === 'good' && (
            <p className="text-sm font-bold text-[#2F6B4F] dark:text-[#6CC496]">
              Good rescue line — clear and polite.
            </p>
          )}
          {typedFeedback === 'hint' && (
            <p className="text-sm text-[var(--nb-ink-soft)]">
              Try using a polite anchor like: <strong>“{item.choices[item.bestIndex]}”</strong>
            </p>
          )}
        </div>

        {/* Explanation */}
        {(pickedChoice !== null || typedFeedback !== 'none') && (
          <div className="p-4 border-2 border-[var(--pop-border)] rounded-[5px] bg-[#DFECE3] text-[#1C1B19] space-y-1">
            <p className="font-bold text-sm">{item.whyEn}</p>
            <p className="font-tamil text-sm">{item.whyTa}</p>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={() => go(idx - 1)}
            className="min-h-[44px] px-4 nb-btn nb-btn-paper text-sm font-bold inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous
          </button>
          <button
            type="button"
            onClick={() => go(idx + 1)}
            className="min-h-[44px] px-5 nb-btn nb-btn-leaf text-sm font-bold inline-flex items-center gap-1.5"
          >
            Next situation
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
