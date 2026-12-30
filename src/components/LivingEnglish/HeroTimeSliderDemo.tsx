import { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { TIME_SCENARIOS, type TimeTense } from './livingEnglishData';
import { TimeSliderScene } from './LivingEnglishScenes';
import { SpeechService } from '@/src/services/SpeechService';
import { useAppStore } from '@/src/store/useAppStore';

const TENSE_ORDER: TimeTense[] = ['past', 'now', 'future'];

/**
 * Lightweight, immediately draggable Living English preview used in the Home page Hero.
 * Isolated in its own module so LivingEnglishStudio and Three.js stay cleanly code-split.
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
    <div className="rounded-[18px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2 text-xs font-mono-num text-slate-500 dark:text-slate-400">
        <span>Living English · Time Slider</span>
        <span>{active.timeLabel}</span>
      </div>

      <TimeSliderScene tense={tense} scenarioId={scenario.id} reducedMotion={reducedMotion} />

      <p className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white tracking-tight text-left min-h-[2rem]">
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
          aria-valuetext={active.timeLabel}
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

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 flex-1 min-w-[180px]">
          {active.reason}
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => SpeechService.speak(fullSentence, { englishOnly: true, rate: 0.92 })}
            aria-label="Say this sentence aloud"
            className="min-h-[40px] px-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5 shrink-0" />
            Listen
          </button>
          <button
            type="button"
            onClick={() => setShowTamil((v) => !v)}
            aria-expanded={showTamil}
            className="min-h-[40px] px-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer"
          >
            {showTamil ? 'Hide Tamil' : 'Tamil'}
          </button>
        </div>
      </div>

      {showTamil && (
        <p className="font-tamil text-sm text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5">
          {active.tamil}
        </p>
      )}
    </div>
  );
}
