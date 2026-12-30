import { useState } from 'react';
import { ArrowLeft, ArrowRight, Volume2 } from 'lucide-react';
import { SpeechService } from '@/src/services/SpeechService';
import { TONE_DIAL_ITEMS, type ToneStep } from './toneDialData';

const STEPS: Array<{ id: ToneStep; label: string; angle: number; color: string }> = [
  { id: 'blunt', label: 'Blunt', angle: -52, color: '#D9432F' },
  { id: 'polite', label: 'Polite', angle: 0, color: '#E9A820' },
  { id: 'formal', label: 'Formal', angle: 52, color: '#2F6B4F' },
];

function ListenerFace({ tone }: { tone: ToneStep }) {
  const bg = tone === 'blunt' ? '#F8E5D8' : tone === 'polite' ? '#F6E7C5' : '#DFECE3';
  const mouthPath =
    tone === 'blunt'
      ? 'M34 64 Q50 54 66 64'
      : tone === 'polite'
        ? 'M34 58 Q50 70 66 58'
        : 'M36 60 Q50 66 64 60';
  const browY = tone === 'blunt' ? 35 : 33;

  return (
    <svg viewBox="0 0 100 96" className="w-24 h-24 shrink-0" role="img" aria-label={`Listener reaction: ${tone}`}>
      <rect x="4" y="4" width="92" height="88" rx="10" fill={bg} stroke="#1C1B19" strokeWidth="3" />
      <circle cx="50" cy="48" r="28" fill="#FFFDF8" stroke="#1C1B19" strokeWidth="3" />
      {/* Brows */}
      {tone === 'blunt' ? (
        <>
          <line x1="34" y1="32" x2="44" y2="37" stroke="#1C1B19" strokeWidth="3" strokeLinecap="round" />
          <line x1="66" y1="32" x2="56" y2="37" stroke="#1C1B19" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : (
        <>
          <line x1="35" y1={browY} x2="43" y2={browY} stroke="#1C1B19" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="57" y1={browY} x2="65" y2={browY} stroke="#1C1B19" strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}
      {/* Eyes */}
      <circle cx="40" cy="45" r="3.4" fill="#1C1B19" />
      <circle cx="60" cy="45" r="3.4" fill="#1C1B19" />
      {/* Mouth */}
      <path d={mouthPath} fill="none" stroke="#1C1B19" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

export function ToneDial() {
  const [idx, setIdx] = useState(0);
  const [tone, setTone] = useState<ToneStep>('polite');

  const item = TONE_DIAL_ITEMS[idx];
  const stepMeta = STEPS.find((s) => s.id === tone) || STEPS[1];
  const variant = item[tone];

  function stepTone(delta: number) {
    const cur = STEPS.findIndex((s) => s.id === tone);
    const next = Math.max(0, Math.min(STEPS.length - 1, cur + delta));
    setTone(STEPS[next].id);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="nb-tag bg-[#3D7EA6] text-[#FFFDF8]">Same request, three tones</p>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl">
            Tone Dial
          </h2>
          <p className="text-sm sm:text-base text-[var(--nb-ink-soft)] max-w-2xl">
            Turn the dial between Blunt, Polite, and Formal. Watch the sentence rewrite and see how the listener reacts.
          </p>
        </div>
        <span className="nb-card-flat px-4 py-2 font-mono-num text-sm font-bold">
          Request {idx + 1} / {TONE_DIAL_ITEMS.length}
        </span>
      </div>

      <div className="nb-card p-5 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-dashed border-[var(--pop-border)]/40">
          <h3 className="font-display font-extrabold text-2xl">{item.situation}</h3>
          <button
            type="button"
            onClick={() => SpeechService.speak(variant.text, { rate: 0.94 })}
            className="min-h-[40px] px-3.5 nb-btn nb-btn-paper text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Volume2 className="w-4 h-4" />
            Hear line
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Physical-looking stepped rotary dial (mouse/touch/keyboard accessible) */}
          <div className="lg:col-span-5 flex flex-col items-center gap-4 p-4 border-2 border-[var(--pop-border)] rounded-[6px] bg-[var(--nb-paper)]">
            <div className="relative w-44 h-36 flex items-center justify-center">
              <div
                aria-hidden="true"
                className="w-28 h-28 rounded-full border-[3px] border-[#1C1B19] shadow-[3px_3px_0_#1C1B19] flex items-center justify-center transition-colors duration-200"
                style={{ backgroundColor: stepMeta.color }}
              >
                <div
                  className="w-24 h-24 rounded-full border-2 border-[#1C1B19] bg-[#FFFDF8] relative transition-transform duration-200"
                  style={{ transform: `rotate(${stepMeta.angle}deg)` }}
                >
                  <span className="absolute top-2 left-1/2 -translate-x-1/2 w-2.5 h-7 rounded-[2px] bg-[#1C1B19]" />
                </div>
              </div>
              <span className="absolute top-1 left-2 font-mono-num text-[11px] font-bold">Blunt</span>
              <span className="absolute -top-0.5 left-1/2 -translate-x-1/2 font-mono-num text-[11px] font-bold">Polite</span>
              <span className="absolute top-1 right-2 font-mono-num text-[11px] font-bold">Formal</span>
            </div>

            {/* Accessible keyboard & touch step buttons */}
            <div
              role="radiogroup"
              aria-label="Choose tone level"
              className="grid grid-cols-3 gap-2 w-full"
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') stepTone(-1);
                if (e.key === 'ArrowRight') stepTone(1);
              }}
            >
              {STEPS.map((s) => {
                const active = tone === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setTone(s.id)}
                    style={active ? { backgroundColor: s.color, color: s.id === 'polite' ? '#1C1B19' : '#FFFDF8' } : undefined}
                    className={`min-h-[42px] px-2 text-xs font-bold nb-btn ${active ? '' : 'nb-btn-paper'}`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live sentence rewrite + reactive face */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-5 border-2 border-[var(--pop-border)] rounded-[6px] bg-[var(--nb-paper-card)] space-y-2">
              <span
                className="nb-tag"
                style={{ backgroundColor: stepMeta.color, color: tone === 'polite' ? '#1C1B19' : '#FFFDF8' }}
              >
                You say ({stepMeta.label})
              </span>
              <p className="font-display font-extrabold text-2xl sm:text-3xl leading-snug">
                “{variant.text}”
              </p>
              <p className="text-sm text-[var(--nb-ink-soft)]">{variant.context}</p>
            </div>

            <div className="p-4 border-2 border-[var(--pop-border)] rounded-[6px] bg-[var(--nb-paper)] flex items-center gap-4">
              <ListenerFace tone={tone} />
              <div className="space-y-1">
                <p className="font-mono-num text-[11px] font-bold uppercase text-[var(--nb-ink-soft)]">
                  How they reply
                </p>
                <p className="font-bold text-base sm:text-lg leading-snug">
                  “{variant.reply}”
                </p>
              </div>
            </div>

            <p className="font-tamil text-sm font-medium p-3 border-2 border-dashed border-[var(--pop-border)]/45 rounded-[5px]">
              {item.tamilNote}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t-2 border-dashed border-[var(--pop-border)]/35">
          <button
            type="button"
            onClick={() => {
              setIdx((prev) => (prev - 1 + TONE_DIAL_ITEMS.length) % TONE_DIAL_ITEMS.length);
            }}
            className="min-h-[44px] px-4 nb-btn nb-btn-paper text-sm font-bold inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous
          </button>
          <button
            type="button"
            onClick={() => {
              setIdx((prev) => (prev + 1) % TONE_DIAL_ITEMS.length);
            }}
            className="min-h-[44px] px-5 nb-btn nb-btn-leaf text-sm font-bold inline-flex items-center gap-1.5"
          >
            Next request
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
