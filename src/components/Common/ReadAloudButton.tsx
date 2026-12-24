import { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { SpeechService } from '@/src/services/SpeechService';

interface ReadAloudButtonProps {
  text: string;
  label?: string;
  className?: string;
  size?: 'sm' | 'md';
  rate?: number;
}

/**
 * Provider-neutral read-aloud button using the app's voice adapter (SpeechService).
 * Gives young readers and early learners a large, friendly Listen button on instructions.
 */
export function ReadAloudButton({
  text,
  label = 'Listen',
  className = '',
  size = 'md',
  rate = 0.92,
}: ReadAloudButtonProps) {
  const [speaking, setSpeaking] = useState(false);

  function handleClick() {
    if (!text.trim()) return;
    if (speaking) {
      SpeechService.stopSpeaking?.();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    try {
      const maybePromise = SpeechService.speak(text, {
        rate,
        onEnd: () => setSpeaking(false),
      }) as unknown;
      if (maybePromise && typeof (maybePromise as Promise<unknown>).finally === 'function') {
        void (maybePromise as Promise<unknown>).finally(() => setSpeaking(false));
      }
    } catch {
      setSpeaking(false);
    }
  }

  const sizeClass =
    size === 'sm'
      ? 'min-h-[40px] px-3 py-1.5 text-xs gap-1.5'
      : 'min-h-[48px] px-4 py-2.5 text-sm gap-2';

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={speaking ? 'Stop reading aloud' : `${label}: read instructions aloud`}
      className={`inline-flex items-center justify-center rounded-2xl font-bold border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-sky-50 dark:hover:bg-slate-700 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0 ${sizeClass} ${className}`}
    >
      {speaking ? (
        <VolumeX className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
      ) : (
        <Volume2 className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
      )}
      <span>{speaking ? 'Stop' : label}</span>
    </button>
  );
}
