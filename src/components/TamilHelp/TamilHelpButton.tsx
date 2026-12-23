import { useEffect, useState } from 'react';
import { Languages, Volume2, X } from 'lucide-react';
import { Buddy3DGuide } from '@/src/components/Avatar/Buddy3DGuide';
import { SpeechService } from '@/src/services/SpeechService';

interface TamilHelpButtonProps {
  /** English word, sentence, or grammar rule being explained */
  englishText: string;
  /** Spoken Tamil explanation shown ONLY after tapping the button */
  tamilExplanation: string;
  /** Optional Tamil example sentence */
  tamilExample?: string;
  /** Key English terms to highlight inside the help sheet */
  highlights?: string[];
  compact?: boolean;
}

/**
 * Tap-only Tamil Assistance ("தமிழில் விளக்கம்").
 * Strict rule: ZERO Tamil content renders anywhere until the learner explicitly taps this button.
 */
export function TamilHelpButton({
  englishText,
  tamilExplanation,
  tamilExample,
  highlights = [],
  compact = false,
}: TamilHelpButtonProps) {
  const [open, setOpen] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if (speaking) SpeechService.stopSpeaking();
    };
  }, [speaking]);

  const handleClose = () => {
    SpeechService.stopSpeaking();
    setSpeaking(false);
    setOpen(false);
  };

  const handleSpeakTamil = () => {
    setSpeaking(true);
    SpeechService.speak(tamilExplanation, {
      lang: 'ta-IN',
      rate: 0.92,
      onEnd: () => setSpeaking(false),
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        style={{ fontFamily: "'Noto Sans Tamil', system-ui, sans-serif" }}
        className={`inline-flex items-center gap-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/75 dark:hover:bg-amber-900/75 border border-amber-400/80 dark:border-amber-700 text-amber-950 dark:text-amber-100 font-bold transition-all active:scale-95 shrink-0 ${
          compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3.5 py-2 text-xs sm:text-sm'
        }`}
      >
        <Languages className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300 shrink-0" />
        <span>தமிழில் விளக்கம்</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tamil explanation helper"
          className="fixed inset-0 z-[80] bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={handleClose}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-slate-900 border-2 border-indigo-200 dark:border-indigo-800 shadow-2xl p-5 sm:p-6 space-y-4 safe-pb quiz-pop-yes"
            style={{ fontFamily: "'Noto Sans Tamil', 'Nunito', system-ui, sans-serif" }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <Buddy3DGuide expression={speaking ? 'explaining' : 'happy'} speaking={speaking} size="sm" />
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    Buddy explains in Tamil
                  </p>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white leading-snug">
                    தமிழில் எளிய விளக்கம்
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close Tamil explanation"
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Highlighted English source */}
            <div className="rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 p-3.5 space-y-2">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                English Concept
              </p>
              <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                {englishText}
              </p>
              {highlights.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {highlights.map((h) => (
                    <span
                      key={h}
                      className="px-2.5 py-0.5 rounded-lg bg-amber-200 text-slate-950 text-xs font-extrabold"
                    >
                      {h}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Spoken Tamil explanation */}
            <div className="rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-4 space-y-2">
              <p className="text-sm sm:text-[15px] font-semibold text-slate-900 dark:text-amber-50 leading-relaxed">
                {tamilExplanation}
              </p>
              {tamilExample && (
                <p className="text-xs sm:text-sm font-semibold text-amber-900/90 dark:text-amber-200/90 pt-1 border-t border-amber-200/70 dark:border-amber-800/70">
                  உதாரணம்: {tamilExample}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleSpeakTamil}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-bold"
              >
                <Volume2 className="w-4 h-4" />
                {speaking ? 'Speaking...' : 'Listen'}
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold"
              >
                Back to English
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
