import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Languages, Volume2 } from 'lucide-react';
import { SpeechService } from '@/src/services/SpeechService';
import { useAppStore } from '@/src/store/useAppStore';

const SPEECH_AVAILABLE =
  typeof window !== 'undefined' &&
  ('speechSynthesis' in window || typeof fetch === 'function');

export function SpeakingControls({
  sentence,
  label = 'Say it aloud',
}: {
  sentence: string;
  label?: string;
}) {
  if (!SPEECH_AVAILABLE) return null;

  return (
    <button
      type="button"
      onClick={() => SpeechService.speak(sentence, { englishOnly: true, rate: 0.92 })}
      className="min-h-[40px] px-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
    >
      <Volume2 className="w-4 h-4 shrink-0" />
      <span>{label}</span>
    </button>
  );
}

export function TamilHelp({
  text,
  defaultOpen = false,
}: {
  text: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const reducedMotion = useAppStore((s) => s.reducedMotion);

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="min-h-[40px] px-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
      >
        <Languages className="w-4 h-4 shrink-0" />
        <span>{open ? 'Hide Tamil help' : 'Tamil help'}</span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <p className="font-tamil text-sm sm:text-base leading-relaxed text-slate-800 dark:text-slate-100 bg-slate-100/90 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3">
              {text}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function LearningExplanation({
  summary,
  detail,
  sentence,
  tamilText,
  primaryActionLabel,
  onPrimaryAction,
}: {
  summary: string;
  detail?: string;
  sentence: string;
  tamilText: string;
  primaryActionLabel: string;
  onPrimaryAction: () => void;
}) {
  return (
    <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
      <div className="space-y-1.5">
        <p className="text-sm sm:text-[15px] leading-relaxed text-slate-900 dark:text-slate-100 font-medium">
          {summary}
        </p>
        {detail && (
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {detail}
          </p>
        )}
      </div>

      {/* Clear hierarchy: 1 primary action + understated text secondary actions */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          onClick={onPrimaryAction}
          className="min-h-[44px] px-5 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          {primaryActionLabel}
        </button>

        <SpeakingControls sentence={sentence} />
      </div>

      <TamilHelp text={tamilText} />
    </div>
  );
}

export function ExperimentProgress({
  currentIndex,
  total,
}: {
  currentIndex: number;
  total: number;
}) {
  const num = String(currentIndex + 1).padStart(2, '0');
  const tot = String(total).padStart(2, '0');
  const pct = ((currentIndex + 1) / total) * 100;

  return (
    <div className="flex items-center gap-3" aria-label={`Experiment ${currentIndex + 1} of ${total}`}>
      <span className="font-mono-num text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
        {num} / {tot}
      </span>
      <div className="h-1 flex-1 max-w-[140px] bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-blue-700 dark:bg-blue-400 transition-transform duration-300 origin-left"
          style={{ transform: `scaleX(${pct / 100})` }}
        />
      </div>
    </div>
  );
}

export function ExperimentFooterNavigation({
  onPrev,
  onNext,
  prevLabel,
  nextLabel,
}: {
  onPrev: (() => void) | null;
  onNext: (() => void) | null;
  prevLabel?: string;
  nextLabel?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 pt-8 border-t border-slate-200 dark:border-slate-800">
      <div>
        {onPrev && (
          <button
            type="button"
            onClick={onPrev}
            className="min-h-[44px] inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>{prevLabel || 'Previous'}</span>
          </button>
        )}
      </div>
      <div>
        {onNext && (
          <button
            type="button"
            onClick={onNext}
            className="min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white hover:text-blue-700 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            <span>{nextLabel || 'Next'}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        )}
      </div>
    </div>
  );
}
