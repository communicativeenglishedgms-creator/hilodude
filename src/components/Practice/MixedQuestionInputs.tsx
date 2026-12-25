import { useEffect, useState } from 'react';
import { CheckCircle2, Mic, MicOff, RotateCcw, Turtle, Volume2, XCircle } from 'lucide-react';
import { isSpeechRecognitionSupported, SpeechService } from '@/src/services/SpeechService';
import type { QuizQuestion } from '@/src/types';

export function shuffleWordTiles(words: string[]): string[] {
  const arr = [...words];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.join(' ') === words.join(' ') && arr.length > 1) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

interface ListenPromptBarProps {
  text: string;
}

export function ListenPromptBar({ text }: ListenPromptBarProps) {
  const [playing, setPlaying] = useState<'normal' | 'slow' | null>(null);

  useEffect(() => {
    return () => {
      SpeechService.stopSpeaking();
    };
  }, [text]);

  function play(mode: 'normal' | 'slow') {
    setPlaying(mode);
    SpeechService.speak(text, {
      englishOnly: true,
      rate: mode === 'slow' ? 0.78 : 1.0,
      onEnd: () => setPlaying(null),
    });
  }

  return (
    <div className="rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 p-4 flex flex-wrap items-center justify-between gap-3">
      <div className="space-y-0.5">
        <p className="text-xs font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
          Listen carefully
        </p>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          Tap Play to hear the sentence, then pick the best answer.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => play('normal')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-sm transition-colors ${
            playing === 'normal'
              ? 'bg-indigo-700 text-white'
              : 'bg-indigo-600 hover:bg-indigo-700 text-white'
          }`}
        >
          <Volume2 className="w-4 h-4" /> Play
        </button>
        <button
          type="button"
          onClick={() => play('slow')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold text-sm border transition-colors ${
            playing === 'slow'
              ? 'bg-amber-200 border-amber-400 text-slate-900'
              : 'bg-white dark:bg-slate-900 border-indigo-200 dark:border-indigo-700 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100'
          }`}
        >
          <Turtle className="w-4 h-4" /> Slow
        </button>
      </div>
    </div>
  );
}

interface ReorderWordsInputProps {
  pool: string[];
  picked: string[];
  disabled: boolean;
  onMove: (word: string, from: 'pool' | 'picked', idx: number) => void;
  onReset: () => void;
}

export function ReorderWordsInput({ pool, picked, disabled, onMove, onReset }: ReorderWordsInputProps) {
  return (
    <div className="space-y-3">
      <div className="min-h-[64px] rounded-2xl border-2 border-dashed border-blue-300 dark:border-blue-700 p-3 flex flex-wrap gap-2 items-center bg-slate-50 dark:bg-slate-800/50">
        {picked.length === 0 ? (
          <span className="text-xs font-semibold text-slate-400">
            Tap words below in the right order…
          </span>
        ) : (
          picked.map((w, i) => (
            <button
              key={`${w}-picked-${i}`}
              type="button"
              disabled={disabled}
              onClick={() => onMove(w, 'picked', i)}
              className="px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-80 text-white font-bold text-sm shadow-sm"
            >
              {w}
            </button>
          ))
        )}
      </div>
      <div className="flex flex-wrap gap-2 justify-center">
        {pool.map((w, i) => (
          <button
            key={`${w}-pool-${i}`}
            type="button"
            disabled={disabled}
            onClick={() => onMove(w, 'pool', i)}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-blue-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 font-bold text-sm disabled:opacity-60"
          >
            {w}
          </button>
        ))}
      </div>
      {!disabled && picked.length > 0 && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset words
          </button>
        </div>
      )}
    </div>
  );
}

interface SpeakAnswerInputProps {
  value: string;
  onChange: (text: string) => void;
  disabled: boolean;
  keywords?: string[];
  sampleAnswer?: string;
}

export function SpeakAnswerInput({
  value,
  onChange,
  disabled,
  keywords,
  sampleAnswer,
}: SpeakAnswerInputProps) {
  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState('');
  const supported = isSpeechRecognitionSupported();

  useEffect(() => {
    return () => {
      SpeechService.stopListening();
    };
  }, []);

  function toggleMic() {
    if (disabled) return;
    if (listening) {
      SpeechService.stopListening();
      setListening(false);
      return;
    }
    setMicNote('');
    const ok = SpeechService.startListening({
      lang: 'en-IN',
      onTranscript: (finalText, interimText) => {
        const merged = [finalText, interimText].filter(Boolean).join(' ').trim();
        onChange(merged);
      },
      onError: (err) => {
        setListening(false);
        setMicNote(
          err === 'not-allowed'
            ? 'Mic permission blocked — you can type your answer below.'
            : 'Mic paused — you can try again or type your answer below.'
        );
      },
      onEnd: () => setListening(false),
    });
    if (ok) {
      setListening(true);
    } else {
      setMicNote('Voice typing is unavailable on this browser — type your answer below.');
    }
  }

  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
            Speak a full sentence clearly (or type it below).
          </p>
          {supported && (
            <button
              type="button"
              disabled={disabled}
              onClick={toggleMic}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-extrabold transition-colors ${
                listening
                  ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white disabled:bg-slate-300'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {listening ? 'Stop Mic' : 'Speak Answer'}
            </button>
          )}
        </div>

        <textarea
          rows={2}
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Say or type your answer here…"
          className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 px-3.5 py-2.5 text-sm font-medium focus:border-blue-600"
        />

        {micNote && <p className="text-xs text-amber-700 dark:text-amber-300 font-semibold">{micNote}</p>}

        {keywords && keywords.length > 0 && !disabled && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Hint words to try: <span className="font-bold text-slate-700 dark:text-slate-200">{keywords.slice(0, 4).join(', ')}</span>
          </p>
        )}

        {disabled && sampleAnswer && (
          <p className="text-xs text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl px-3 py-2">
            <strong>Model line:</strong> {sampleAnswer}
          </p>
        )}
      </div>
    </div>
  );
}

interface FourChoiceGridProps {
  options: string[];
  correctIndex: number;
  selectedIndex: number | null;
  locked: boolean;
  onSelect: (idx: number) => void;
}

export function FourChoiceGrid({
  options,
  correctIndex,
  selectedIndex,
  locked,
  onSelect,
}: FourChoiceGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {options.map((opt, i) => {
        const isPicked = selectedIndex === i;
        const isRight = i === correctIndex;
        let cls =
          'border-slate-200 dark:border-slate-700 hover:border-blue-400 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100';
        if (locked) {
          if (isRight) {
            cls =
              'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 quiz-pop-yes';
          } else if (isPicked) {
            cls =
              'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 quiz-wiggle-no';
          } else {
            cls = 'border-slate-200 dark:border-slate-800 opacity-60';
          }
        } else if (isPicked) {
          cls =
            'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-white ring-2 ring-blue-300';
        }
        return (
          <button
            key={`${i}-${opt.slice(0, 16)}`}
            type="button"
            disabled={locked}
            onClick={() => onSelect(i)}
            className={`p-3.5 sm:p-4 rounded-2xl border-2 text-left font-bold text-sm flex items-center justify-between gap-2.5 transition-all ${cls}`}
          >
            <span className="leading-snug">
              <strong className="mr-1.5 text-slate-400">{String.fromCharCode(65 + i)}.</strong>
              {opt}
            </span>
            {locked && isRight && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
            {locked && isPicked && !isRight && <XCircle className="w-5 h-5 text-rose-600 shrink-0" />}
          </button>
        );
      })}
    </div>
  );
}

export function getQuestionFormatLabel(q: QuizQuestion): string {
  switch (q.format) {
    case 'reorder_words':
      return 'Reorder Words';
    case 'listen_choose':
      return 'Listen & Choose';
    case 'speak_answer':
      return 'Speak the Answer';
    case 'fill_blank':
      return 'Fill in the Blank';
    case 'mcq':
      return 'Multiple Choice';
    default:
      return q.format ? q.format.replace(/_/g, ' ') : 'Question';
  }
}
