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
    <div className="space-y-7 min-w-0 overflow-x-hidden">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 min-w-0">
        <div className="space-y-2 min-w-0">
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[var(--nb-ink)]">
            Rescue Phrases
          </h2>
          <p className="text-sm sm:text-base text-[var(--nb-ink-soft)] max-w-2xl leading-relaxed">
            Practise what to say when someone speaks too fast, uses a hard word, or cuts you off.
          </p>
        </div>
        <p className="text-sm font-bold text-[#0F766E] dark:text-[#2DD4BF] shrink-0 whitespace-nowrap sm:text-right">
          {doneIds.length} of {RESCUE_SITUATIONS.length} handled
        </p>
      </div>

      <div className="nb-surface p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-[var(--nb-ink-soft)]">
              {TRIGGER_LABELS[item.trigger]}
            </p>
            <h3 className="font-display font-extrabold text-2xl text-[var(--nb-ink)]">
              {item.title}
            </h3>
          </div>
          <span className="text-sm font-bold text-[var(--nb-ink-soft)]">
            {idx + 1} of {RESCUE_SITUATIONS.length}
          </span>
        </div>

        {/* Incoming line */}
        <div className="p-5 rounded-[4px] bg-[var(--nb-paper)] space-y-3">
          <p className="text-xs font-bold text-[var(--nb-ink-soft)]">
            {item.speaker} says
          </p>
          <p className="text-lg sm:text-xl font-bold leading-snug text-[var(--nb-ink)] break-words">
            “{item.line}”
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => playLine(false)}
              className="min-h-[42px] px-4 nb-btn nb-btn-paper text-sm font-bold inline-flex items-center gap-1.5"
            >
              <Volume2 className="w-4 h-4" />
              Real speed ({item.ttsRate}x)
            </button>
            <button
              type="button"
              onClick={() => playLine(true)}
              className="min-h-[42px] px-4 nb-btn nb-btn-turmeric text-sm font-bold inline-flex items-center gap-1.5"
            >
              Hear slowly
            </button>
          </div>
        </div>

        {/* Choose a rescue line */}
        <div className="space-y-3">
          <p className="text-sm font-bold text-[var(--nb-ink-soft)]">
            Pick the best rescue phrase
          </p>
          <div className="space-y-2.5">
            {item.choices.map((c, cIdx) => {
              const chosen = pickedChoice === cIdx;
              const isBest = cIdx === item.bestIndex;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => checkChoice(cIdx)}
                  className={`w-full text-left px-4 py-3.5 min-h-[48px] nb-btn font-bold text-sm sm:text-base flex items-center justify-between gap-2 ${
                    chosen
                      ? isBest
                        ? 'nb-btn-leaf'
                        : 'bg-[#E2E8F0] dark:bg-[#334155] text-[#0F172A] dark:text-[#F8FAFC] border border-[#475569]'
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

        {/* Typing fallback always available */}
        <div className="space-y-2.5 pt-2">
          <label htmlFor="rescue-typed" className="block text-sm font-bold text-[var(--nb-ink-soft)]">
            Or type your own rescue phrase
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="rescue-typed"
              type="text"
              value={typedReply}
              onChange={(e) => {
                setTypedReply(e.target.value);
                setTypedFeedback('none');
              }}
              placeholder="For example: Sorry, could you repeat that slowly?"
              className="flex-1 min-h-[46px] px-3.5 rounded-[4px] bg-[var(--nb-paper)] text-[var(--nb-ink)] text-sm font-medium"
            />
            <button
              type="button"
              onClick={checkTyped}
              className="min-h-[46px] px-5 nb-btn nb-btn-red text-sm font-bold"
            >
              Check line
            </button>
          </div>
          {typedFeedback === 'good' && (
            <p className="text-sm font-bold text-[#2F6B4F] dark:text-[#7CD0A4]">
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
          <div className="p-5 rounded-[8px] border border-[#0F766E] bg-[#F0FDFA] dark:bg-[#134E4A]/40 text-[#0F172A] dark:text-[#F8FAFC] space-y-1">
            <p className="font-bold text-sm sm:text-base">{item.whyEn}</p>
            <p className="font-tamil text-sm text-[#334155] dark:text-[#CCFBF1]">{item.whyTa}</p>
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
