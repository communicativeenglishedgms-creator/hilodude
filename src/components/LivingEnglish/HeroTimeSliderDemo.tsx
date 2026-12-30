import { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { TIME_SCENARIOS, type TimeTense } from './livingEnglishData';
import { TimeSliderScene } from './LivingEnglishScenes';
import { SpeechService } from '@/src/services/SpeechService';
import { useAppStore } from '@/src/store/useAppStore';

const TENSE_ORDER: TimeTense[] = ['past', 'now', 'future'];

/**
 * Lightweight, immediately draggable Living English demo used in the Home page Hero.
 * Kept in its own module so the full LivingEnglishStudio stays cleanly code-split via React.lazy.
 */
export function HeroTimeSliderDemo() {
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const [step, setStep] = useState<number>(1);
  const [showTamil, setShowTamil] = useState(false);

  const scenario = TIME_SCENARIOS[0];
  const tense = TENSE_ORDER[step] || 'now';
  const active = scenario.states[tense];
  const fullSentence = `${active.sentenceBefore}${active.verb}${active.sentenceAfter}`;

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 p-4 sm:p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between gap-2 text-xs font-mono-num text-slate-500 dark:text-slate-400">
        <span>Living English · Time Slider</span>
        <span>Drag to change time</span>
      </div>

      <TimeSliderScene tense={tense} scenarioId={scenario.id} reducedMotion={reducedMotion} />

      <p className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white tracking-tight text-center min-h-[2rem]">
        {active.sentenceBefore}
        <span className="text-blue-700 dark:text-blue-400 underline decoration-2 underline-offset-4">
          {active.verb}
        </span>
        {active.sentenceAfter}
      </p>

      <div className="space-y-2">
        <input
          type="range"
          min={0}
          max={2}
          step={1}
          value={step}
          onChange={(e) => setStep(Number(e.target.value))}
          aria-label="Drag between past, now, and future"
          className="w-full h-2 accent-blue-700 dark:accent-blue-400 cursor-pointer"
        />
        <div className="grid grid-cols-3 text-xs font-semibold">
          {TENSE_ORDER.map((key, idx) => (
            <button
              key={key}
              type="button"
              onClick={() => setStep(idx)}
              className={`min-h-[36px] cursor-pointer transition-colors ${
                idx === 0 ? 'text-left' : idx === 2 ? 'text-right' : 'text-center'
              } ${
                step === idx
                  ? 'text-blue-700 dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {scenario.states[key].timeLabel}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 flex-1 min-w-[180px]">
          {active.reason}
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => SpeechService.speak(fullSentence, { englishOnly: true, rate: 0.92 })}
            aria-label="Say this sentence aloud"
            className="min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:border-blue-600 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
            Listen
          </button>
          <button
            type="button"
            onClick={() => setShowTamil((v) => !v)}
            aria-expanded={showTamil}
            className="min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:border-blue-600 cursor-pointer"
          >
            Tamil
          </button>
        </div>
      </div>

      {showTamil && (
        <p className="font-tamil text-sm text-slate-800 dark:text-slate-100 bg-blue-50/70 dark:bg-blue-950/35 border border-blue-200 dark:border-blue-900 rounded-xl px-3.5 py-2.5">
          {active.tamil}
        </p>
      )}
    </div>
  );
}
