import { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Ear,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import { SpeechService } from '@/src/services/SpeechService';
import { useAppStore } from '@/src/store/useAppStore';

type DrillKind = 'fluency' | 'read-aloud' | 'listen';

const FLUENCY_PROMPTS = [
  'Describe your favourite morning routine in three full sentences.',
  'Explain how to make tea or coffee step by step.',
  'Tell a friend why you enjoy your favourite subject or hobby.',
  'Describe a sunny day at the park or beach.',
];

const READ_ALOUD_LINES = [
  'Good morning! I am happy to share my ideas clearly and calmly.',
  'Could you please repeat that question a little more slowly?',
  'Every small step I practice today helps me speak English with confidence.',
  'Thank you for listening carefully to my answer.',
];

const LISTEN_ITEMS = [
  {
    audio: 'Meena went to the library at nine in the morning to borrow two science books before her bus arrived.',
    question: 'Where did Meena go in the morning?',
    options: ['The market', 'The library', 'The hospital', 'The railway station'],
    correctIndex: 1,
  },
  {
    audio: 'Arun packed an umbrella in his school bag because dark clouds covered the sky after breakfast.',
    question: 'Why did Arun pack an umbrella?',
    options: ['It was very sunny', 'Dark clouds covered the sky', 'His friend asked for it', 'He went swimming'],
    correctIndex: 1,
  },
  {
    audio: 'Priya called the clinic to move her dental check-up from Tuesday afternoon to Thursday morning.',
    question: 'When is Priya’s new check-up?',
    options: ['Monday evening', 'Tuesday afternoon', 'Wednesday night', 'Thursday morning'],
    correctIndex: 3,
  },
];

function computeWordOverlap(target: string, spoken: string): number {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .filter(Boolean);
  const t = clean(target);
  const sp = new Set(clean(spoken));
  if (t.length === 0) return 0;
  let matched = 0;
  for (const w of t) {
    if (sp.has(w)) matched += 1;
  }
  return Math.round((matched / t.length) * 100);
}

export function SpeakingDrillsTab() {
  const { pushToast } = useAppStore();
  const [kind, setKind] = useState<DrillKind>('fluency');
  const [idx, setIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [listening, setListening] = useState(false);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const fluencyPrompt = FLUENCY_PROMPTS[idx % FLUENCY_PROMPTS.length];
  const readLine = READ_ALOUD_LINES[idx % READ_ALOUD_LINES.length];
  const listenItem = LISTEN_ITEMS[idx % LISTEN_ITEMS.length];

  const wordStats = useMemo(() => {
    const words = answer.trim().split(/\s+/).filter(Boolean);
    const fillers = words.filter((w) => /^(um|uh|er|like|actually)$/i.test(w.replace(/[^a-z]/gi, ''))).length;
    return { count: words.length, fillers };
  }, [answer]);

  function toggleMic() {
    if (listening) {
      SpeechService.stopListening();
      setListening(false);
      return;
    }
    const ok = SpeechService.startListening({
      onTranscript: (finalText, interim) => {
        setAnswer((finalText + (interim ? ' ' + interim : '')).trim());
      },
      onError: () => {
        setListening(false);
        pushToast('Microphone unavailable — you can type your answer instead.', 'info');
      },
      onEnd: () => setListening(false),
    });
    if (ok) setListening(true);
    else pushToast('Speech input is not supported in this browser — type below.', 'info');
  }

  function handleNext() {
    SpeechService.stopListening();
    SpeechService.stopSpeaking();
    setListening(false);
    setAnswer('');
    setSelectedOpt(null);
    setFeedback(null);
    setIdx((i) => i + 1);
  }

  function checkFluency() {
    if (wordStats.count < 5) {
      setFeedback('Try speaking or writing at least 5 words so you build a complete sentence.');
      return;
    }
    setFeedback(
      `Nice flow! You used ${wordStats.count} words` +
        (wordStats.fillers > 0 ? ` and ${wordStats.fillers} filler word${wordStats.fillers === 1 ? '' : 's'} — pause quietly instead of saying “um”.` : ' with zero filler words!')
    );
  }

  function checkReadAloud() {
    if (!answer.trim()) {
      setFeedback('Tap Speak (or type what you heard) to check your read-aloud match.');
      return;
    }
    const pct = computeWordOverlap(readLine, answer);
    setFeedback(
      pct >= 85
        ? `Great clarity! ${pct}% word match with the model sentence.`
        : pct >= 55
          ? `Good try (${pct}% match). Play Slow (0.78×) and try the missed words again.`
          : `Keep practicing (${pct}% match). Listen slowly and repeat one phrase at a time.`
    );
  }

  function checkListen(optIdx: number) {
    setSelectedOpt(optIdx);
    if (optIdx === listenItem.correctIndex) {
      setFeedback('Spot on! Your listening comprehension was right on target.');
    } else {
      setFeedback(`Not quite. The correct answer is “${listenItem.options[listenItem.correctIndex]}”. Tap Listen again to hear the clue.`);
    }
  }

  return (
    <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-teal-600 dark:text-teal-400">
            Speaking &amp; Listening Studio
          </p>
          <h2 className="font-display font-bold text-2xl">Daily Drills</h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'fluency', label: 'Fluency', icon: Zap },
              { id: 'read-aloud', label: 'Read Aloud', icon: BookOpen },
              { id: 'listen', label: 'Listen & Answer', icon: Ear },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setKind(item.id);
                  setAnswer('');
                  setSelectedOpt(null);
                  setFeedback(null);
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl text-xs font-extrabold border-2 transition-colors ${
                  kind === item.id
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Icon className="w-4 h-4" /> {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Fluency Drill */}
      {kind === 'fluency' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 p-4 space-y-2">
            <p className="text-xs font-bold uppercase text-indigo-700 dark:text-indigo-300">Speak for 20 seconds</p>
            <p className="font-display font-bold text-lg">{fluencyPrompt}</p>
            <button
              type="button"
              onClick={() => SpeechService.speak(fluencyPrompt, { rate: 0.95 })}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:underline"
            >
              <Volume2 className="w-4 h-4" /> Hear prompt
            </button>
          </div>
          <textarea
            rows={3}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Tap Speak below or type your answer..."
            className="w-full p-3.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMic}
                className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[48px] rounded-xl font-bold text-sm border-2 ${
                  listening
                    ? 'bg-rose-600 text-white border-rose-700 animate-pulse'
                    : 'bg-indigo-600 text-white border-indigo-700'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                {listening ? 'Stop' : 'Speak'}
              </button>
              <button
                type="button"
                onClick={checkFluency}
                className="px-4 py-2.5 min-h-[48px] rounded-xl bg-teal-600 text-white font-bold text-sm"
              >
                Check Flow
              </button>
            </div>
            <span className="text-xs font-mono-num font-bold text-slate-500">
              {wordStats.count} words · {wordStats.fillers} fillers
            </span>
          </div>
        </div>
      )}

      {/* Read-Aloud Practice */}
      {kind === 'read-aloud' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800 p-4 space-y-2.5">
            <p className="text-xs font-bold uppercase text-amber-800 dark:text-amber-300">Read this sentence aloud</p>
            <p className="font-display font-bold text-lg">{readLine}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => SpeechService.speak(readLine, { rate: 1.0 })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-xl bg-white dark:bg-slate-900 border border-amber-300 text-xs font-bold"
              >
                <Volume2 className="w-4 h-4" /> Listen (1.0×)
              </button>
              <button
                type="button"
                onClick={() => SpeechService.speak(readLine, { rate: 0.78 })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-xl bg-white dark:bg-slate-900 border border-amber-300 text-xs font-bold"
              >
                <Volume2 className="w-4 h-4" /> Slow (0.78×)
              </button>
            </div>
          </div>
          <input
            type="text"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Your spoken text will appear here (or type it)..."
            className="w-full min-h-[48px] px-3.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={toggleMic}
              className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[48px] rounded-xl font-bold text-sm border-2 ${
                listening
                  ? 'bg-rose-600 text-white border-rose-700 animate-pulse'
                  : 'bg-indigo-600 text-white border-indigo-700'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {listening ? 'Stop' : 'Speak'}
            </button>
            <button
              type="button"
              onClick={checkReadAloud}
              className="px-4 py-2.5 min-h-[48px] rounded-xl bg-teal-600 text-white font-bold text-sm"
            >
              Check Match
            </button>
          </div>
        </div>
      )}

      {/* Listen, Then Answer Comprehension */}
      {kind === 'listen' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-sky-50 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-800 p-4 space-y-3">
            <p className="text-xs font-bold uppercase text-sky-800 dark:text-sky-300">Listen carefully, then pick the best answer</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => SpeechService.speak(listenItem.audio, { rate: 0.98 })}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[48px] rounded-xl bg-sky-600 text-white font-bold text-sm"
              >
                <Volume2 className="w-4 h-4" /> Play Story
              </button>
              <button
                type="button"
                onClick={() => SpeechService.speak(listenItem.audio, { rate: 0.78 })}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[48px] rounded-xl border-2 border-sky-300 dark:border-sky-700 font-bold text-sm"
              >
                Slow (0.78×)
              </button>
            </div>
            <p className="font-display font-bold text-lg">{listenItem.question}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {listenItem.options.map((opt, optIdx) => {
              const picked = selectedOpt === optIdx;
              const isCorrect = optIdx === listenItem.correctIndex;
              const tone =
                selectedOpt === null
                  ? 'border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                  : isCorrect
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                    : picked
                      ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
                      : 'border-slate-200 dark:border-slate-800 opacity-70';
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => checkListen(optIdx)}
                  className={`min-h-[48px] px-4 py-2.5 rounded-xl border-2 text-left text-sm font-bold transition-colors ${tone}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {feedback && (
        <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-4 flex items-start gap-2.5 text-sm font-semibold text-emerald-900 dark:text-emerald-100">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleNext}
          className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-extrabold"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Next Drill
        </button>
      </div>
    </section>
  );
}

// Keep unused Sparkles icon clean in case imported by consumers later
export const _DRILL_ICON = Sparkles;
