import { lazy, Suspense, useState } from 'react';
import { ArrowLeft, ArrowRight, Volume2 } from 'lucide-react';
import { SpeechService } from '@/src/services/SpeechService';
import { useAppStore } from '@/src/store/useAppStore';
import { isLowEndDevice } from '@/src/utils/deviceCapabilities';
import { TONE_DIAL_ITEMS, type ToneStep } from './toneDialData';

const ToneHead3D = lazy(() =>
  import('./ToneHead3D').then((mod) => ({ default: mod.ToneHead3D }))
);

const STEPS: Array<{ id: ToneStep; label: string; angle: number; color: string; ink: string }> = [
  { id: 'blunt', label: 'Blunt', angle: -52, color: '#D9432F', ink: '#FFFAF0' },
  { id: 'polite', label: 'Polite', angle: 0, color: '#E9A820', ink: '#1C1B19' },
  { id: 'formal', label: 'Formal', angle: 52, color: '#2F6B4F', ink: '#FFFAF0' },
];

function ListenerFaceSvg({ tone }: { tone: ToneStep }) {
  const bg = tone === 'blunt' ? '#F8E5D8' : tone === 'polite' ? '#F6E7C5' : '#DFECE3';
  const mouthPath =
    tone === 'blunt'
      ? 'M34 65 Q50 53 66 65'
      : tone === 'polite'
        ? 'M34 57 Q50 71 66 57'
        : 'M36 60 Q50 66 64 60';
  const browY = tone === 'blunt' ? 35 : 33;

  return (
    <svg
      viewBox="0 0 100 100"
      className="w-28 h-28 sm:w-32 sm:h-32 shrink-0 rounded-[4px]"
      role="img"
      aria-label={`Listener reaction: ${tone}`}
    >
      <rect width="100" height="100" fill={bg} />
      <circle cx="50" cy="50" r="30" fill="#FFFAF0" />
      {tone === 'blunt' ? (
        <>
          <line x1="33" y1="31" x2="44" y2="37" stroke="#1C1B19" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="67" y1="31" x2="56" y2="37" stroke="#1C1B19" strokeWidth="3.2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <line x1="34" y1={browY} x2="43" y2={browY} stroke="#1C1B19" strokeWidth="3" strokeLinecap="round" />
          <line x1="57" y1={browY} x2="66" y2={browY} stroke="#1C1B19" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      <circle cx="39" cy="46" r="3.6" fill="#1C1B19" />
      <circle cx="61" cy="46" r="3.6" fill="#1C1B19" />
      <path d={mouthPath} fill="none" stroke="#1C1B19" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}

export function ToneDial() {
  const [idx, setIdx] = useState(0);
  const [tone, setTone] = useState<ToneStep>('polite');
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const use3D = !isLowEndDevice() && !reducedMotion;

  const item = TONE_DIAL_ITEMS[idx];
  const stepMeta = STEPS.find((s) => s.id === tone) || STEPS[1];
  const variant = item[tone];

  function stepTone(delta: number) {
    const cur = STEPS.findIndex((s) => s.id === tone);
    const next = Math.max(0, Math.min(STEPS.length - 1, cur + delta));
    setTone(STEPS[next].id);
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[var(--nb-ink)]">
            Tone Dial
          </h2>
          <p className="text-sm sm:text-base text-[var(--nb-ink-soft)] max-w-2xl leading-relaxed">
            Turn the dial between Blunt, Polite, and Formal. Watch the sentence rewrite and see how the listener reacts.
          </p>
        </div>
        <span className="text-sm font-bold text-[var(--nb-ink-soft)]">
          Request {idx + 1} of {TONE_DIAL_ITEMS.length}
        </span>
      </div>

      <div className="nb-surface p-6 sm:p-8 space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-[var(--nb-ink)]">
            {item.situation}
          </h3>
          <button
            type="button"
            onClick={() => SpeechService.speak(variant.text, { rate: 0.94 })}
            className="min-h-[42px] px-4 nb-btn nb-btn-paper text-sm font-bold inline-flex items-center gap-1.5"
          >
            <Volume2 className="w-4 h-4" />
            Hear line
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          {/* Flat stepped rotary dial (mouse, touch, and keyboard accessible) */}
          <div className="lg:col-span-5 flex flex-col items-center gap-5 p-6 rounded-[4px] bg-[var(--nb-paper)]">
            <div className="relative w-48 h-40 flex items-center justify-center">
              <div
                aria-hidden="true"
                className="w-28 h-28 rounded-full flex items-center justify-center transition-colors duration-200"
                style={{ backgroundColor: stepMeta.color }}
              >
                <div
                  className="w-20 h-20 rounded-full bg-[#FFFAF0] relative transition-transform duration-200"
                  style={{ transform: `rotate(${stepMeta.angle}deg)` }}
                >
                  <span className="absolute top-2 left-1/2 -translate-x-1/2 w-2.5 h-6 rounded-[2px] bg-[#1C1B19]" />
                </div>
              </div>
              <span className="absolute top-2 left-1 text-xs font-bold text-[var(--nb-ink-soft)]">Blunt</span>
              <span className="absolute top-0 left-1/2 -translate-x-1/2 text-xs font-bold text-[var(--nb-ink-soft)]">Polite</span>
              <span className="absolute top-2 right-1 text-xs font-bold text-[var(--nb-ink-soft)]">Formal</span>
            </div>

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
                    style={active ? { backgroundColor: s.color, color: s.ink } : undefined}
                    className={`min-h-[44px] px-2 text-sm font-bold nb-btn ${active ? '' : 'nb-btn-paper'}`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live sentence rewrite + reactive 3D/SVG face */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-6 rounded-[4px] bg-[var(--nb-paper)] space-y-2.5">
              <p
                className="text-xs font-bold"
                style={{ color: tone === 'polite' ? '#9C6D06' : stepMeta.color }}
              >
                You say ({stepMeta.label})
              </p>
              <p className="font-display font-extrabold text-2xl sm:text-3xl leading-snug text-[var(--nb-ink)]">
                “{variant.text}”
              </p>
              <p className="text-sm text-[var(--nb-ink-soft)]">{variant.context}</p>
            </div>

            <div className="p-5 rounded-[4px] bg-[var(--nb-paper)] flex flex-col sm:flex-row items-start sm:items-center gap-5">
              {use3D ? (
                <Suspense fallback={<ListenerFaceSvg tone={tone} />}>
                  <ToneHead3D tone={tone} />
                </Suspense>
              ) : (
                <ListenerFaceSvg tone={tone} />
              )}
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-[var(--nb-ink-soft)]">
                  How they reply
                </p>
                <p className="font-bold text-base sm:text-lg leading-snug text-[var(--nb-ink)]">
                  “{variant.reply}”
                </p>
              </div>
            </div>

            <p className="font-tamil text-sm font-medium p-4 rounded-[4px] bg-[var(--nb-paper-muted)] text-[var(--nb-ink)]">
              {item.tamilNote}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2">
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
