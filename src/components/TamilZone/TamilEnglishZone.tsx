import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Languages,
  Mic,
  MicOff,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import {
  buildTamilQuiz,
  scoreSpokenMatch,
  TAMIL_CATEGORIES,
  TAMIL_ENGLISH_ENTRIES,
  type TamilCategoryId,
  type TamilQuizQuestion,
} from '@/src/constants/tamilEnglishBank';
import { SpeechService } from '@/src/services/SpeechService';
import { UiSoundService } from '@/src/services/UiSoundService';
import { useAppStore } from '@/src/store/useAppStore';

interface TamilEnglishZoneProps {
  onClose?: () => void;
  embedded?: boolean;
}

interface OrderExample {
  id: string;
  tamilSentence: string;
  englishSentence: string;
  pieces: Array<{
    key: string;
    role: 'Subject' | 'Object' | 'Verb' | 'Time';
    tamil: string;
    english: string;
    taSlot: number;
    enSlot: number;
    color: string;
  }>;
  note: string;
}

const WORD_ORDER_EXAMPLES: OrderExample[] = [
  {
    id: 'water',
    tamilSentence: 'நான் தண்ணீர் குடிக்கிறேன்.',
    englishSentence: 'I drink water.',
    pieces: [
      { key: 's', role: 'Subject', tamil: 'நான்', english: 'I', taSlot: 0, enSlot: 0, color: '#1D4ED8' },
      { key: 'o', role: 'Object', tamil: 'தண்ணீர்', english: 'water', taSlot: 1, enSlot: 2, color: '#B87A19' },
      { key: 'v', role: 'Verb', tamil: 'குடிக்கிறேன்', english: 'drink', taSlot: 2, enSlot: 1, color: '#C83A28' },
    ],
    note: 'Tamil ends with the verb (S-O-V). English moves the verb right after the subject (S-V-O).',
  },
  {
    id: 'office',
    tamilSentence: 'அவள் அலுவலகம் போகிறாள்.',
    englishSentence: 'She goes to the office.',
    pieces: [
      { key: 's', role: 'Subject', tamil: 'அவள்', english: 'She', taSlot: 0, enSlot: 0, color: '#1D4ED8' },
      { key: 'o', role: 'Object', tamil: 'அலுவலகம்', english: 'to the office', taSlot: 1, enSlot: 2, color: '#B87A19' },
      { key: 'v', role: 'Verb', tamil: 'போகிறாள்', english: 'goes', taSlot: 2, enSlot: 1, color: '#C83A28' },
    ],
    note: 'Keep "She" first, pull the action "goes" into slot 2, and finish with the place.',
  },
  {
    id: 'tomorrow',
    tamilSentence: 'நாம் நாளை சந்திப்போம்.',
    englishSentence: 'We will meet tomorrow.',
    pieces: [
      { key: 's', role: 'Subject', tamil: 'நாம்', english: 'We', taSlot: 0, enSlot: 0, color: '#1D4ED8' },
      { key: 't', role: 'Time', tamil: 'நாளை', english: 'tomorrow', taSlot: 1, enSlot: 2, color: '#2F6B4F' },
      { key: 'v', role: 'Verb', tamil: 'சந்திப்போம்', english: 'will meet', taSlot: 2, enSlot: 1, color: '#C83A28' },
    ],
    note: 'Time words often sit before the verb in Tamil, while English normally places them at the end.',
  },
];

export default function TamilEnglishZone({ onClose, embedded = false }: TamilEnglishZoneProps) {
  const { pushToast } = useAppStore();
  const [category, setCategory] = useState<TamilCategoryId | 'all'>('all');
  const [mode, setMode] = useState<'learn' | 'quiz'>('learn');
  const [search, setSearch] = useState('');
  const [practicedIds, setPracticedIds] = useState<Record<string, number>>({});
  const [activeMicId, setActiveMicId] = useState<string | null>(null);
  const [spokenPreview, setSpokenPreview] = useState<Record<string, string>>({});

  // Interactive SOV -> SVO sentence piece rearranger
  const [orderIdx, setOrderIdx] = useState(0);
  const [englishOrder, setEnglishOrder] = useState(false);
  const activeOrder = WORD_ORDER_EXAMPLES[orderIdx];

  // Quiz state
  const [quiz, setQuiz] = useState<TamilQuizQuestion[]>(() => buildTamilQuiz('all', 5));
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizPicked, setQuizPicked] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const visibleEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return TAMIL_ENGLISH_ENTRIES.filter((entry) => {
      if (category !== 'all' && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.tamil.includes(q) ||
        entry.tanglish.toLowerCase().includes(q) ||
        entry.english.toLowerCase().includes(q)
      );
    });
  }, [category, search]);

  function handleSpeakSample(text: string) {
    UiSoundService.play('pop');
    SpeechService.stopSpeaking();
    SpeechService.speak(text, { rate: 0.9, pitch: 1.02 });
  }

  function handlePracticeMic(entryId: string, targetEnglish: string) {
    if (activeMicId === entryId) {
      SpeechService.stopListening();
      setActiveMicId(null);
      return;
    }
    SpeechService.stopSpeaking();
    SpeechService.stopListening();
    setActiveMicId(entryId);
    const ok = SpeechService.startListening({
      onTranscript: (finalText, interim) => {
        const text = (finalText + (interim ? ' ' + interim : '')).trim();
        if (!text) return;
        setSpokenPreview((prev) => ({ ...prev, [entryId]: text }));
        if (finalText.trim()) {
          const pct = scoreSpokenMatch(targetEnglish, finalText);
          setPracticedIds((prev) => ({ ...prev, [entryId]: Math.max(prev[entryId] || 0, pct) }));
          if (pct >= 75) {
            UiSoundService.play('chime');
            pushToast(`${pct}% match — clear pronunciation.`, 'success');
          } else {
            pushToast(`${pct}% match. Listen again and repeat once more.`, 'info');
          }
        }
      },
      onError: () => setActiveMicId(null),
      onEnd: () => setActiveMicId(null),
    });
    if (!ok) {
      setActiveMicId(null);
      pushToast('Mic is unavailable in this browser. Tap Listen to hear and repeat aloud.', 'info');
    }
  }

  function startQuiz(cat: TamilCategoryId | 'all' = category) {
    setQuiz(buildTamilQuiz(cat, 5));
    setQuizIdx(0);
    setQuizPicked(null);
    setQuizScore(0);
    setQuizDone(false);
    setMode('quiz');
  }

  function handlePickAnswer(option: string) {
    if (quizPicked) return;
    setQuizPicked(option);
    const correct = option === quiz[quizIdx].entry.english;
    if (correct) {
      setQuizScore((s) => s + 1);
      UiSoundService.play('chime');
    } else {
      UiSoundService.play('pop');
    }
    SpeechService.speak(quiz[quizIdx].entry.english, { rate: 0.92 });
  }

  function nextQuestion() {
    if (quizIdx + 1 >= quiz.length) {
      setQuizDone(true);
    } else {
      setQuizIdx((i) => i + 1);
      setQuizPicked(null);
    }
  }

  const masteredCount = Object.values(practicedIds).filter((v) => v >= 70).length;

  const content = (
    <div className="space-y-6">
      {embedded && onClose && (
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 btn-secondary text-sm font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </button>
      )}

      {/* Calm Golden-Hour Editorial Header (mascot-free) */}
      <div className="rounded-[6px] p-5 sm:p-6 bg-[#16243E] text-[#F6F0E4] border border-[var(--hd-rule)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold font-mono-num text-[#F2DFB6]">
            <Languages className="w-4 h-4" /> TAMIL STUDY ROOM
          </p>
          <h2 className="font-display font-bold text-2xl sm:text-3xl leading-tight">
            Learn English through Tamil
          </h2>
          <p className="text-sm text-[#E5DEC9]">
            {TAMIL_ENGLISH_ENTRIES.length} everyday phrases with Tanglish, word order comparisons, audio, and microphone checks.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="px-3 py-1.5 rounded-[4px] bg-[#24375A] border border-[#3E5885] text-xs font-bold font-mono-num text-[#F2DFB6]">
            {masteredCount} practised
          </span>
          {onClose && !embedded && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Tamil to English zone"
              className="min-w-[44px] min-h-[44px] rounded-[6px] bg-[#24375A] hover:bg-[#314A75] text-[#F6F0E4] flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Bespoke Interactive SOV -> SVO Sentence Piece Rearranger */}
      <section
        aria-labelledby="word-order-title"
        className="nb-surface border border-[var(--hd-rule)] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold font-mono-num text-[#C83A28] dark:text-[#EC6956]">
              WORD ORDER BUILDER · {englishOrder ? 'ENGLISH (S - V - O)' : 'TAMIL (S - O - V)'}
            </p>
            <h3 id="word-order-title" className="font-display font-bold text-xl text-[var(--nb-ink)]">
              Watch how Tamil pieces rearrange into English
            </h3>
          </div>

          <div className="flex flex-wrap gap-2">
            {WORD_ORDER_EXAMPLES.map((ex, i) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => {
                  setOrderIdx(i);
                  setEnglishOrder(false);
                }}
                className={`min-h-[40px] px-3 rounded-[6px] text-xs font-bold border cursor-pointer ${
                  orderIdx === i
                    ? 'bg-[#16243E] text-[#F6F0E4] border-[#16243E]'
                    : 'bg-[var(--nb-paper)] text-[var(--nb-ink)] border-[var(--hd-rule)]'
                }`}
              >
                Example {i + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Moving sentence piece track (pure CSS transform transition) */}
        <div className="rounded-[6px] border border-[var(--hd-rule)] bg-[#F2DFB6]/50 dark:bg-[#221F1A] p-4 space-y-3 overflow-x-auto">
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 min-w-[280px] relative">
            {activeOrder.pieces.map((piece) => {
              const slot = englishOrder ? piece.enSlot : piece.taSlot;
              const diff = slot - piece.taSlot;
              return (
                <div
                  key={piece.key}
                  style={{
                    transform: `translateX(${diff * 100}%)`,
                    transition: 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
                    borderColor: piece.color,
                  }}
                  className="rounded-[6px] bg-[var(--nb-paper-card)] border-2 p-3 text-center space-y-1"
                >
                  <p
                    className="text-[11px] font-bold font-mono-num"
                    style={{ color: piece.color }}
                  >
                    {piece.role}
                  </p>
                  <p className="font-display font-bold text-base sm:text-lg text-[var(--nb-ink)] font-tamil">
                    {englishOrder ? piece.english : piece.tamil}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--hd-rule)] text-xs sm:text-sm">
            <span className="font-bold text-[var(--nb-ink)]">
              {englishOrder ? activeOrder.englishSentence : activeOrder.tamilSentence}
            </span>
            <span className="text-[var(--nb-ink-soft)]">{activeOrder.note}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setEnglishOrder((v) => !v)}
            className="min-h-[48px] px-5 btn-primary text-sm font-bold inline-flex items-center gap-2"
          >
            <span>{englishOrder ? 'Show Tamil order (S-O-V)' : 'Rearrange to English (S-V-O)'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleSpeakSample(activeOrder.englishSentence)}
            className="min-h-[48px] px-4 btn-secondary text-sm font-bold inline-flex items-center gap-1.5"
          >
            <Volume2 className="w-4 h-4" />
            <span>Hear English sentence</span>
          </button>
        </div>
      </section>

      {/* Mode Switch + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex rounded-[6px] border border-[var(--hd-rule)] bg-[var(--nb-paper-card)] p-1 self-start">
          <button
            type="button"
            onClick={() => setMode('learn')}
            className={`min-h-[44px] px-4 rounded-[4px] text-sm font-bold transition-colors cursor-pointer ${
              mode === 'learn' ? 'bg-[#1D4ED8] text-white' : 'text-[var(--nb-ink-soft)] hover:text-[var(--nb-ink)]'
            }`}
          >
            Learn Phrases
          </button>
          <button
            type="button"
            onClick={() => startQuiz(category)}
            className={`min-h-[44px] px-4 rounded-[4px] text-sm font-bold transition-colors cursor-pointer ${
              mode === 'quiz' ? 'bg-[#16243E] text-[#F6F0E4]' : 'text-[var(--nb-ink-soft)] hover:text-[var(--nb-ink)]'
            }`}
          >
            Quick Check
          </button>
        </div>

        {mode === 'learn' && (
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Tamil, Tanglish, or English..."
            className="w-full sm:w-72 min-h-[44px] px-4 py-2 rounded-[6px] bg-[var(--nb-paper-card)] border border-[var(--hd-rule)] text-base text-[var(--nb-ink)] focus:outline-none focus:border-[#1D4ED8]"
          />
        )}
      </div>

      {/* Category Filter Row */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setCategory('all');
            if (mode === 'quiz') startQuiz('all');
          }}
          className={`min-h-[40px] px-3.5 rounded-[6px] text-xs font-bold border transition-colors cursor-pointer ${
            category === 'all'
              ? 'bg-[#16243E] text-[#F6F0E4] border-[#16243E]'
              : 'bg-[var(--nb-paper-card)] text-[var(--nb-ink)] border-[var(--hd-rule)]'
          }`}
        >
          All ({TAMIL_ENGLISH_ENTRIES.length})
        </button>
        {TAMIL_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              setCategory(cat.id);
              if (mode === 'quiz') startQuiz(cat.id);
            }}
            className={`min-h-[40px] px-3.5 rounded-[6px] text-xs font-bold border transition-colors cursor-pointer ${
              category === cat.id
                ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                : 'bg-[var(--nb-paper-card)] text-[var(--nb-ink)] border-[var(--hd-rule)] hover:border-[#1D4ED8]'
            }`}
          >
            {cat.labelTa} · {cat.labelEn}
          </button>
        ))}
      </div>

      {/* LEARN MODE */}
      {mode === 'learn' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleEntries.map((item) => {
            const isMic = activeMicId === item.id;
            const best = practicedIds[item.id];
            const heard = spokenPreview[item.id];
            return (
              <article
                key={item.id}
                className="nb-surface border border-[var(--hd-rule)] p-5 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <p className="text-lg font-bold text-[var(--nb-ink)] leading-snug font-tamil">
                      {item.tamil}
                    </p>
                    <p className="text-xs font-semibold font-mono-num text-[var(--nb-ink-soft)]">
                      {item.tanglish}
                    </p>
                  </div>
                  {best !== undefined && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-[4px] bg-[#2F6B4F]/15 text-[#2F6B4F] dark:text-[#79C7A1] text-xs font-bold font-mono-num shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {best}%
                    </span>
                  )}
                </div>

                <div className="rounded-[6px] bg-[var(--nb-paper)] border border-[var(--hd-rule)] px-3.5 py-2.5">
                  <p className="text-[11px] font-bold font-mono-num text-[#1D4ED8] dark:text-[#7FB6D9]">
                    NATURAL ENGLISH
                  </p>
                  <p className="font-display font-bold text-xl text-[var(--nb-ink)] leading-snug">
                    “{item.english}”
                  </p>
                </div>

                <p className="text-xs sm:text-sm text-[var(--nb-ink-soft)] leading-relaxed">
                  <strong>Why:</strong> {item.literalNote}
                </p>
                <p className="text-xs font-semibold text-[var(--nb-ink)] bg-[var(--nb-paper-muted)] rounded-[4px] px-3 py-2 border border-[var(--hd-rule)]">
                  {item.tip}
                </p>

                {heard && (
                  <p className="text-xs text-[var(--nb-ink-soft)]">
                    You said: <span className="font-semibold text-[var(--nb-ink)]">“{heard}”</span>
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1 mt-auto">
                  <button
                    type="button"
                    onClick={() => handleSpeakSample(item.english)}
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 btn-secondary text-xs font-bold"
                  >
                    <Volume2 className="w-4 h-4" /> Hear English
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePracticeMic(item.id, item.english)}
                    className={`flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-[6px] text-xs font-bold cursor-pointer ${
                      isMic
                        ? 'bg-[#C83A28] text-white'
                        : 'btn-primary'
                    }`}
                  >
                    {isMic ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    {isMic ? 'Stop Mic' : 'Check with Mic'}
                  </button>
                </div>
              </article>
            );
          })}
          {visibleEntries.length === 0 && (
            <div className="md:col-span-2 text-center py-10 text-[var(--nb-ink-soft)] font-semibold">
              No matching phrases found. Try clearing your search.
            </div>
          )}
        </div>
      ) : (
        /* QUIZ MODE */
        <div className="nb-surface border border-[var(--hd-rule)] p-6 sm:p-8 max-w-2xl mx-auto space-y-5">
          {quizDone ? (
            <div className="text-center space-y-4">
              <p className="text-xs font-bold font-mono-num text-[#1D4ED8] dark:text-[#7FB6D9]">
                CHECK COMPLETE
              </p>
              <h3 className="font-display font-bold text-3xl text-[var(--nb-ink)]">
                Score: {quizScore} / {quiz.length}
              </h3>
              <p className="text-[var(--nb-ink-soft)] font-semibold">
                {quizScore >= 4
                  ? 'Strong match across natural English expressions.'
                  : 'Listen to the phrases you missed and try another round.'}
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => startQuiz(category)}
                  className="min-h-[48px] px-5 btn-primary text-sm font-bold inline-flex items-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" /> Try Again
                </button>
                <button
                  type="button"
                  onClick={() => setMode('learn')}
                  className="min-h-[48px] px-5 btn-secondary text-sm font-bold"
                >
                  Back to Phrases
                </button>
              </div>
            </div>
          ) : (
            (() => {
              const q = quiz[quizIdx];
              return (
                <div className="space-y-5">
                  <div className="flex items-center justify-between text-xs font-bold font-mono-num text-[var(--nb-ink-soft)]">
                    <span>Question {quizIdx + 1} / {quiz.length}</span>
                    <span>Score: {quizScore}</span>
                  </div>
                  <div className="rounded-[6px] bg-[var(--nb-paper-muted)] border border-[var(--hd-rule)] p-5 text-center space-y-1">
                    <p className="text-xs font-bold font-mono-num text-[#1D4ED8] dark:text-[#7FB6D9]">
                      CHOOSE THE NATURAL ENGLISH PHRASE
                    </p>
                    <p className="text-2xl font-bold text-[var(--nb-ink)] font-tamil">{q.entry.tamil}</p>
                    <p className="text-sm text-[var(--nb-ink-soft)]">{q.entry.tanglish}</p>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5">
                    {q.options.map((opt) => {
                      const isCorrect = opt === q.entry.english;
                      const isPicked = quizPicked === opt;
                      let cls = 'bg-[var(--nb-paper)] border-[var(--hd-rule)] text-[var(--nb-ink)] hover:border-[#1D4ED8]';
                      if (quizPicked) {
                        if (isCorrect) cls = 'bg-[#2F6B4F] border-[#2F6B4F] text-[#F6F0E4]';
                        else if (isPicked) cls = 'bg-[#C83A28] border-[#C83A28] text-[#F6F0E4]';
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handlePickAnswer(opt)}
                          className={`min-h-[48px] text-left px-4 py-3 rounded-[6px] border font-bold text-sm transition-colors cursor-pointer ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizPicked && (
                    <div className="space-y-3">
                      <p className="text-sm text-[var(--nb-ink)] bg-[var(--nb-paper-muted)] rounded-[6px] p-3 border border-[var(--hd-rule)]">
                        {quizPicked === q.entry.english ? 'Correct. ' : 'Not quite. '}
                        {q.entry.tip}
                      </p>
                      <button
                        type="button"
                        onClick={nextQuestion}
                        className="w-full min-h-[48px] btn-primary text-sm font-bold"
                      >
                        {quizIdx + 1 >= quiz.length ? 'See Result' : 'Next Question'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })()
          )}
        </div>
      )}
    </div>
  );

  if (embedded) return content;

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#16243E]/75 flex items-start sm:items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Learn English from Tamil Zone"
    >
      <div className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-[6px] bg-[#F6F0E4] dark:bg-[#181B22] border border-[var(--hd-rule)] p-4 sm:p-6">
        {content}
      </div>
    </div>
  );
}
