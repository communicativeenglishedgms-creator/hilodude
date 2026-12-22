import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Languages,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
  Trophy,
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
import { BuddyAvatar } from '@/src/components/Avatar/BuddyAvatar';
import { useAppStore } from '@/src/store/useAppStore';

interface TamilEnglishZoneProps {
  onClose?: () => void;
  embedded?: boolean;
}

export default function TamilEnglishZone({ onClose, embedded = false }: TamilEnglishZoneProps) {
  const { user, settings, prefs, pushToast } = useAppStore();
  const [category, setCategory] = useState<TamilCategoryId | 'all'>('all');
  const [mode, setMode] = useState<'learn' | 'quiz'>('learn');
  const [search, setSearch] = useState('');
  const [practicedIds, setPracticedIds] = useState<Record<string, number>>({});
  const [activeMicId, setActiveMicId] = useState<string | null>(null);
  const [spokenPreview, setSpokenPreview] = useState<Record<string, string>>({});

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
            pushToast(`Super! ${pct}% match — your English sounds awesome!`, 'success');
          } else {
            pushToast(`Good try (${pct}%)! Tap Listen and try once more!`, 'info');
          }
        }
      },
      onError: () => setActiveMicId(null),
      onEnd: () => setActiveMicId(null),
    });
    if (!ok) {
      setActiveMicId(null);
      pushToast('Mic is unavailable in this browser — tap Listen to hear and repeat aloud!', 'info');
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
    <div className="space-y-5">
      {embedded && onClose && (
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl border-2 border-slate-900 dark:border-slate-300 bg-white dark:bg-slate-900 font-bold text-sm hover:bg-amber-50 dark:hover:bg-slate-800 transition-colors shadow-[2px_2px_0_#0f172a]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </button>
      )}
      {/* Header Banner */}
      <div className="rounded-3xl p-5 sm:p-6 bg-gradient-to-r from-amber-300 via-pink-200 to-sky-200 dark:from-indigo-950 dark:via-purple-950 dark:to-teal-950 border-2 border-slate-900 shadow-[4px_4px_0_#0f172a] flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4 text-center sm:text-left">
          <div className="w-16 h-16 rounded-full overflow-hidden border-[3px] border-slate-900 shadow-[3px_3px_0_#0f172a] bg-amber-100 dark:bg-indigo-900 flex items-center justify-center shrink-0 buddy-float">
            <BuddyAvatar
              buddyId={user?.buddyId || 'balu'}
              emotion="happy"
              size="sm"
              interactive={false}
              accessory={String(prefs?.buddyAccessory || 'none')}
              customBuddies={settings.customBuddies}
              className="!w-14 !h-14"
            />
          </div>
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-indigo-900 dark:text-amber-300">
              <Languages className="w-4 h-4" /> Separate Learning Space
            </p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white leading-tight">
              Learn English through Tamil
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200">
              {TAMIL_ENGLISH_ENTRIES.length} everyday phrases with Tanglish, memory tips, audio &amp; mic check.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="px-3 py-1.5 rounded-2xl bg-white/90 dark:bg-slate-900/90 border-2 border-slate-900 text-xs font-black text-emerald-700 dark:text-emerald-300">
            {masteredCount} Practiced
          </span>
          {onClose && !embedded && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Tamil to English zone"
              className="p-2 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-900 hover:bg-rose-50 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Mode Switch + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border-2 border-slate-900 bg-white dark:bg-slate-900 p-1 self-start">
          <button
            type="button"
            onClick={() => setMode('learn')}
            className={`px-4 py-2 rounded-xl text-sm font-extrabold transition-colors ${
              mode === 'learn' ? 'bg-indigo-600 text-white' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Learn Phrases
          </button>
          <button
            type="button"
            onClick={() => startQuiz(category)}
            className={`px-4 py-2 rounded-xl text-sm font-extrabold transition-colors inline-flex items-center gap-1.5 ${
              mode === 'quiz' ? 'bg-amber-400 text-slate-950' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Trophy className="w-4 h-4" /> Quick Quiz
          </button>
        </div>

        {mode === 'learn' && (
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Tamil, Tanglish, or English..."
            className="w-full sm:w-72 px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-600 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        )}
      </div>

      {/* Category Chips */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setCategory('all');
            if (mode === 'quiz') startQuiz('all');
          }}
          className={`px-3.5 py-1.5 rounded-2xl text-xs font-extrabold border-2 transition-all ${
            category === 'all'
              ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-800/30 dark:border-slate-700'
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
            className={`px-3.5 py-1.5 rounded-2xl text-xs font-extrabold border-2 transition-all ${
              category === cat.id
                ? `bg-gradient-to-r ${cat.color} text-white border-slate-900 shadow-[2px_2px_0_#0f172a]`
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-800/30 dark:border-slate-700 hover:border-slate-900'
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
                className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 shadow-[4px_4px_0_#1e293b] p-5 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <p className="text-lg font-bold text-indigo-900 dark:text-indigo-200 leading-snug">
                      {item.tamil}
                    </p>
                    <p className="text-xs font-semibold italic text-slate-500 dark:text-slate-400">
                      {item.tanglish}
                    </p>
                  </div>
                  {best !== undefined && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-black shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {best}%
                    </span>
                  )}
                </div>

                <div className="rounded-2xl bg-gradient-to-r from-sky-50 to-amber-50 dark:from-slate-800 dark:to-indigo-950/50 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5">
                  <p className="text-[11px] font-black uppercase tracking-wider text-teal-700 dark:text-teal-300">
                    Natural English
                  </p>
                  <p className="font-display font-bold text-xl text-slate-900 dark:text-white leading-snug">
                    “{item.english}”
                  </p>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong>Why:</strong> {item.literalNote}
                </p>
                <p className="text-xs font-semibold text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 rounded-xl px-3 py-1.5 border border-amber-200 dark:border-amber-800/60 flex items-start gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                  <span>{item.tip}</span>
                </p>

                {heard && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    You said: <span className="font-semibold text-slate-800 dark:text-slate-200">“{heard}”</span>
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1 mt-auto">
                  <button
                    type="button"
                    onClick={() => handleSpeakSample(item.english)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-2xl bg-amber-400 hover:bg-amber-500 text-slate-950 border-2 border-slate-900 font-extrabold text-xs shadow-[2px_2px_0_#0f172a]"
                  >
                    <Volume2 className="w-4 h-4" /> Hear English
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePracticeMic(item.id, item.english)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-2xl border-2 font-extrabold text-xs shadow-[2px_2px_0_#0f172a] ${
                      isMic
                        ? 'bg-rose-500 text-white border-rose-700 animate-pulse'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white border-slate-900'
                    }`}
                  >
                    {isMic ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    {isMic ? 'Stop Mic' : 'Try with Mic'}
                  </button>
                </div>
              </article>
            );
          })}
          {visibleEntries.length === 0 && (
            <div className="md:col-span-2 text-center py-10 text-slate-500 font-semibold">
              No matching phrases found — try clearing your search!
            </div>
          )}
        </div>
      ) : (
        /* QUIZ MODE */
        <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 shadow-[5px_5px_0_#0f172a] p-6 sm:p-8 max-w-2xl mx-auto space-y-5">
          {quizDone ? (
            <div className="text-center space-y-4">
              <div className="w-20 h-20 rounded-full overflow-hidden border-[3px] border-slate-900 shadow-[3px_3px_0_#0f172a] mx-auto buddy-bounce bg-amber-100 dark:bg-indigo-900 flex items-center justify-center">
                <BuddyAvatar
                  buddyId={user?.buddyId || 'balu'}
                  emotion="happy"
                  size="sm"
                  interactive={false}
                  accessory={String(prefs?.buddyAccessory || 'none')}
                  customBuddies={settings.customBuddies}
                  className="!w-16 !h-16"
                />
              </div>
              <h3 className="font-display font-bold text-3xl">
                {quizScore >= 4
                  ? 'Semma Mass! Superstar! 🎉'
                  : quizScore >= 2
                  ? 'Super Try, Nanba! 😄'
                  : 'Warm-Up Round Complete! 💪'}
              </h3>
              <p className="text-slate-600 dark:text-slate-300 font-semibold">
                You scored <span className="text-indigo-600 dark:text-indigo-400 font-black">{quizScore} / {quiz.length}</span> on Tamil → English!
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => startQuiz(category)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold border-2 border-slate-900 shadow-[3px_3px_0_#0f172a]"
                >
                  <RotateCcw className="w-4 h-4" /> Play Again
                </button>
                <button
                  type="button"
                  onClick={() => setMode('learn')}
                  className="px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold border-2 border-slate-900 shadow-[3px_3px_0_#0f172a]"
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
                  <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-slate-500">
                    <span>Question {quizIdx + 1} / {quiz.length}</span>
                    <span>Score: {quizScore}</span>
                  </div>
                  <div className="rounded-2xl bg-gradient-to-r from-amber-100 to-sky-100 dark:from-indigo-950 dark:to-purple-950 border-2 border-slate-900 p-5 text-center space-y-1">
                    <p className="text-xs font-black uppercase tracking-wider text-indigo-800 dark:text-amber-300">
                      How do you say this in natural English?
                    </p>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">{q.entry.tamil}</p>
                    <p className="text-sm italic text-slate-600 dark:text-slate-300">{q.entry.tanglish}</p>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5">
                    {q.options.map((opt) => {
                      const isCorrect = opt === q.entry.english;
                      const isPicked = quizPicked === opt;
                      let cls = 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 hover:border-slate-900';
                      if (quizPicked) {
                        if (isCorrect) cls = 'bg-emerald-100 dark:bg-emerald-950/60 border-emerald-600 text-emerald-900 dark:text-emerald-200';
                        else if (isPicked) cls = 'bg-rose-100 dark:bg-rose-950/60 border-rose-500 text-rose-900 dark:text-rose-200';
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handlePickAnswer(opt)}
                          className={`text-left px-4 py-3 rounded-2xl border-2 font-bold text-sm transition-all ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizPicked && (
                    <div className="space-y-3">
                      <p className="text-xs font-semibold text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 rounded-xl p-3 border border-amber-200 dark:border-amber-800">
                        {quizPicked === q.entry.english ? 'BOOM! Nailed it! 🎉 ' : 'Almost there! '}
                        {q.entry.tip}
                      </p>
                      <button
                        type="button"
                        onClick={nextQuestion}
                        className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold border-2 border-slate-900 shadow-[3px_3px_0_#0f172a]"
                      >
                        {quizIdx + 1 >= quiz.length ? 'See My Result!' : 'Next Question →'}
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
      className="fixed inset-0 z-[70] bg-slate-950/65 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Learn English from Tamil Zone"
    >
      <div className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-[28px] bg-[#FFF8F0] dark:bg-slate-950 border-[3px] border-slate-900 shadow-[6px_6px_0_#0f172a] p-4 sm:p-6">
        {content}
      </div>
    </div>
  );
}
