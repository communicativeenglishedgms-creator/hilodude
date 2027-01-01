import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  CalendarDays,
  CheckCircle2,
  Mic,
  MicOff,
  Volume2,
  X,
} from 'lucide-react';
import {
  findIllustratedWord,
  getIllustratedWordForDate,
  ILLUSTRATED_WORDS,
  type IllustratedWordEntry,
} from '@/src/constants/illustratedWordBank';
import { WordIllustration } from '@/src/components/WordOfTheDay/WordIllustration';
import { useAppStore } from '@/src/store/useAppStore';
import { DataService } from '@/src/services/DataService';
import { isSpeechRecognitionSupported, SpeechService } from '@/src/services/SpeechService';
import { UiSoundService } from '@/src/services/UiSoundService';
import { todayISO } from '@/src/utils/helpers';

interface WordOfTheDayCardProps {
  compact?: boolean;
}

/**
 * Illustrated Word of the Day:
 * - Shows the word very large beside its own checked SVG scene
 * - Speaker button, meaning under 8 words, Tamil meaning, one short example
 * - "I got it" and "Say it" buttons (all >= 48px)
 * - In full mode (Practice page), also shows Saved & Past Days tabs.
 */
export function WordOfTheDayCard({ compact = false }: WordOfTheDayCardProps) {
  const {
    user,
    settings,
    learnedWords,
    savedWords,
    setLearnedWords,
    setSavedWords,
    setWordStreak,
    applyXpResult,
    pushToast,
  } = useAppStore();

  const level = user?.level || 'college';
  const today = todayISO();
  const hiddenWordIds = settings.hiddenWordIds || [];
  const entry = useMemo(() => getIllustratedWordForDate(today, hiddenWordIds), [today, hiddenWordIds]);

  const [tab, setTab] = useState<'today' | 'quiz' | 'saved' | 'archive'>('today');
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [busyLearn, setBusyLearn] = useState(false);
  const [busySave, setBusySave] = useState(false);
  const [listening, setListening] = useState(false);
  const [sayFeedback, setSayFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [revealed, setRevealed] = useState(true);
  const [turning, setTurning] = useState(false);
  const mountedRef = useRef(true);

  function handleTurnPage() {
    setTurning(true);
    window.setTimeout(() => {
      setRevealed((r) => !r);
      setTurning(false);
    }, 170);
  }

  const quizOptions = useMemo(() => {
    const distractors = ILLUSTRATED_WORDS.filter((w) => w.id !== entry.id)
      .slice(0, 12)
      .filter((_, idx) => idx % 4 === 0)
      .slice(0, 3);
    const items = [entry, ...distractors].sort((a, b) => a.word.localeCompare(b.word));
    return {
      items,
      correctIdx: items.findIndex((i) => i.id === entry.id),
    };
  }, [entry]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      SpeechService.stopListening();
    };
  }, []);

  const isLearnedToday = learnedWords.some(
    (w) => w.dateKey === today || w.word.toLowerCase() === entry.word.toLowerCase()
  );
  const isSaved = savedWords.some((s) => s.word.toLowerCase() === entry.word.toLowerCase());

  const pastDays = useMemo(() => {
    const out: Array<{ dateKey: string; entry: IllustratedWordEntry }> = [];
    const base = new Date(`${today}T00:00:00`);
    for (let i = 1; i <= 14; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      out.push({ dateKey: key, entry: getIllustratedWordForDate(key, hiddenWordIds) });
    }
    return out;
  }, [today, hiddenWordIds]);

  function speakWord(text: string) {
    try {
      SpeechService.speak(text, { lang: 'en-IN', rate: 0.88 });
    } catch {
      // Graceful silence if speech synthesis unavailable
    }
  }

  async function handleMarkLearned() {
    if (!user || busyLearn) return;
    setBusyLearn(true);
    UiSoundService.play('pop');
    try {
      const res = await DataService.learnWord({
        word: entry.word,
        dateKey: today,
        level,
        miniQuizDone: false,
      });
      if (res.learnedWords) setLearnedWords(res.learnedWords);
      else if (!isLearnedToday) {
        setLearnedWords([
          {
            word: entry.word,
            dateKey: today,
            level,
            miniQuizDone: false,
            learnedAt: new Date().toISOString(),
          },
          ...learnedWords,
        ]);
      }
      setWordStreak(res.wordStreak);
      if (res.xpGain > 0 || res.user) {
        applyXpResult({
          xpGain: res.xpGain,
          oldLevel: res.oldLevel,
          newLevel: res.newLevel,
          newBadges: res.newBadges,
          breakdown: res.breakdown,
          user: res.user,
        });
      }
      if (!res.alreadyLearned) {
        pushToast(`Great! Learned "${entry.word}" (+${res.xpGain || 10} XP)`, 'success');
      } else {
        pushToast(`You already got "${entry.word}" today!`, 'info');
      }
    } catch {
      if (!isLearnedToday) {
        setLearnedWords([
          {
            word: entry.word,
            dateKey: today,
            level,
            miniQuizDone: false,
            learnedAt: new Date().toISOString(),
          },
          ...learnedWords,
        ]);
        pushToast(`Saved "${entry.word}" locally!`, 'success');
      } else {
        pushToast(`"${entry.word}" is already learned today!`, 'info');
      }
    } finally {
      setBusyLearn(false);
    }
  }

  async function handleToggleSave(targetWord: string) {
    if (!user || busySave) return;
    const saved = savedWords.some((s) => s.word.toLowerCase() === targetWord.toLowerCase());
    setBusySave(true);
    try {
      const res = saved
        ? await DataService.unsaveWord(targetWord)
        : await DataService.saveWord(targetWord, level);
      setSavedWords(res.savedWords || []);
      pushToast(saved ? `Removed "${targetWord}".` : `Saved "${targetWord}"!`, 'info');
    } catch {
      const next = saved
        ? savedWords.filter((s) => s.word.toLowerCase() !== targetWord.toLowerCase())
        : [{ word: targetWord, level, savedAt: new Date().toISOString() }, ...savedWords];
      setSavedWords(next);
      pushToast(saved ? `Removed "${targetWord}" locally.` : `Saved "${targetWord}"!`, 'info');
    } finally {
      setBusySave(false);
    }
  }

  function handleSayIt() {
    if (listening) {
      SpeechService.stopListening();
      setListening(false);
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      setSayFeedback({ ok: false, text: `Mic not available here. Tap the speaker and say “${entry.word}” out loud!` });
      speakWord(entry.word);
      return;
    }
    setSayFeedback(null);
    const target = entry.word.toLowerCase();
    const ok = SpeechService.startListening({
      lang: 'en-IN',
      onTranscript: (finalText, interim) => {
        if (!mountedRef.current) return;
        const heard = `${finalText} ${interim}`.trim().toLowerCase();
        if (!heard) return;
        if (heard.includes(target)) {
          SpeechService.stopListening();
          setListening(false);
          UiSoundService.play('chime');
          setSayFeedback({ ok: true, text: `Clear pronunciation of “${entry.word}”.` });
        } else if (finalText.trim().length > 0) {
          setSayFeedback({ ok: false, text: `Heard “${finalText.trim()}”. Try “${entry.word}” again.` });
        }
      },
      onError: () => {
        if (!mountedRef.current) return;
        setListening(false);
        setSayFeedback({ ok: false, text: `Allow microphone to check, or say “${entry.word}” aloud.` });
      },
      onEnd: () => {
        if (!mountedRef.current) return;
        setListening(false);
      },
    });
    if (ok) {
      setListening(true);
    } else {
      setSayFeedback({ ok: false, text: `Mic unavailable. Tap speaker to listen to “${entry.word}”.` });
    }
  }

  return (
    <section
      aria-label="Word of the Day"
      className="nb-surface border border-[var(--hd-rule)] overflow-hidden"
    >
      {/* Top bar matching Learn page palette */}
      <div className="px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 bg-[var(--nb-paper-muted)] border-b border-[var(--hd-rule)]">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display font-bold text-xl text-[var(--nb-ink)]">
            Word of the Day
          </h2>
          <span className="text-xs font-mono-num text-[var(--nb-ink-soft)]">{today}</span>
        </div>

        <div className="flex items-center gap-2 max-w-full min-w-0">
          {!compact && (
            <div className="flex items-center gap-1.5 text-xs font-bold overflow-x-auto max-w-full pb-0.5">
              {(
                [
                  ['today', 'Today'],
                  ['quiz', 'Quick check'],
                  ['saved', `Saved (${savedWords.length})`],
                  ['archive', 'Past days'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setTab(id);
                    if (id === 'quiz') setQuizChoice(null);
                  }}
                  className={`min-h-[44px] px-3.5 rounded-[8px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    tab === id
                      ? 'bg-[#1D4ED8] text-white'
                      : 'bg-[var(--nb-paper-card)] text-[var(--nb-ink-soft)] hover:text-[var(--nb-ink)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            disabled={busySave}
            onClick={() => void handleToggleSave(entry.word)}
            aria-label={isSaved ? 'Remove from saved words' : 'Save word'}
            className={`min-h-[48px] min-w-[48px] px-3 rounded-[8px] border border-[var(--hd-rule)] inline-flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer shrink-0 ${
              isSaved
                ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                : 'btn-secondary'
            }`}
          >
            {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-5 sm:p-6">
        {tab === 'today' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-7 items-center">
            <div className="md:col-span-5">
              <WordIllustration
                sceneId={entry.sceneId}
                chunk={entry.chunk}
                label={`${entry.word}: ${entry.meaning}`}
                bgDay={entry.bgDay}
                bgNight={entry.bgNight}
                eager
                className="max-w-[320px] mx-auto"
              />
            </div>

            <div className="md:col-span-7 space-y-3.5 text-left">
              <div className={`calendar-leaf ${turning ? 'calendar-leaf-turning' : ''} rounded-[6px] border border-[var(--hd-rule)] bg-[var(--nb-paper)] p-4 space-y-3`}>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--hd-rule)]">
                  <span className="text-xs font-bold font-mono-num text-[#C83A28] dark:text-[#EC6956]">
                    CALENDAR LEAF · {revealed ? 'MEANING SIDE' : 'WORD SIDE'}
                  </span>
                  <button
                    type="button"
                    onClick={handleTurnPage}
                    className="min-h-[38px] px-3 rounded-[6px] border border-[var(--hd-rule)] bg-[var(--nb-paper-card)] text-xs font-bold text-[var(--nb-ink)] hover:border-[#1D4ED8] cursor-pointer"
                  >
                    {revealed ? 'Show word only' : 'Turn page'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="font-display font-bold text-3xl sm:text-4xl text-[var(--nb-ink)] leading-none capitalize">
                    {entry.word}
                  </h3>
                  <span className="text-sm font-mono-num text-[var(--nb-ink-soft)]">
                    /{entry.pronunciation}/ · {entry.partOfSpeech}
                  </span>
                  <button
                    type="button"
                    onClick={() => speakWord(entry.word)}
                    aria-label={`Listen to ${entry.word}`}
                    className="min-h-[42px] px-3.5 nb-btn nb-btn-sky inline-flex items-center justify-center gap-1.5 font-bold text-sm shrink-0"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>Hear</span>
                  </button>
                </div>

                {revealed ? (
                  <>
                    <div className="space-y-1">
                      <p className="text-base sm:text-lg font-bold text-[var(--nb-ink)] leading-snug">
                        {entry.meaning}
                      </p>
                      <p className="text-base font-semibold text-[#1D4ED8] dark:text-[#7FB6D9] font-tamil">
                        {entry.tamil}
                      </p>
                    </div>

                    <p className="rounded-[4px] bg-[var(--nb-paper-card)] border border-[var(--hd-rule)] px-4 py-2.5 text-sm sm:text-base text-[var(--nb-ink)]">
                      “{entry.example}”
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-[var(--nb-ink-soft)] py-2">
                    Say this word aloud and guess its meaning, then select “Turn page” to reveal the English and Tamil explanation.
                  </p>
                )}
              </div>

              <div className="pt-1 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
                <button
                  type="button"
                  disabled={busyLearn}
                  onClick={() => void handleMarkLearned()}
                  className={`w-full sm:w-auto min-h-[48px] px-5 text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap ${
                    isLearnedToday
                      ? 'nb-btn bg-[#2F6B4F]/15 text-[#2F6B4F] dark:text-[#79C7A1] border border-[#2F6B4F]'
                      : 'nb-btn nb-btn-leaf'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{isLearnedToday ? 'Marked learned' : 'Mark learned'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSayIt}
                  className={`w-full sm:w-auto min-h-[48px] px-5 text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap ${
                    listening ? 'nb-btn nb-btn-red' : 'btn-secondary'
                  }`}
                >
                  {listening ? <MicOff className="w-4 h-4 shrink-0" /> : <Mic className="w-4 h-4 shrink-0" />}
                  <span>{listening ? 'Stop listening' : 'Say it aloud'}</span>
                </button>
              </div>

              {sayFeedback && (
                <p
                  role="status"
                  className={`text-sm font-semibold ${
                    sayFeedback.ok
                      ? 'text-[#2F6B4F] dark:text-[#79C7A1]'
                      : 'text-[#B43220] dark:text-[#EC6956]'
                  }`}
                >
                  {sayFeedback.text}
                </p>
              )}
            </div>
          </div>
        )}

        {tab === 'quiz' && (
          <div className="space-y-4 max-w-xl">
            <p className="text-base font-bold text-[var(--nb-ink)]">
              Which word means: “{entry.meaning}”?
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {quizOptions.items.map((opt, idx) => {
                const picked = quizChoice === idx;
                const isCorrect = idx === quizOptions.correctIdx;
                const showResult = quizChoice !== null;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={showResult}
                    onClick={() => setQuizChoice(idx)}
                    className={`min-h-[46px] px-4 text-left rounded-[4px] border text-sm font-bold capitalize cursor-pointer transition-colors ${
                      showResult
                        ? isCorrect
                          ? 'bg-[#2F6B4F] text-[#F6F0E4] border-[#2F6B4F]'
                          : picked
                            ? 'bg-[#D9432F] text-[#F6F0E4] border-[#D9432F]'
                            : 'bg-[var(--nb-paper)] text-[var(--nb-ink-soft)] border-[var(--hd-rule)]'
                        : 'bg-[var(--nb-paper)] text-[var(--nb-ink)] border-[var(--hd-rule)] hover:border-[#3D7EA6]'
                    }`}
                  >
                    {opt.word}
                  </button>
                );
              })}
            </div>
            {quizChoice !== null && (
              <p className="text-sm font-semibold text-[var(--nb-ink-soft)]">
                {quizChoice === quizOptions.correctIdx
                  ? `Correct — "${entry.word}" means ${entry.meaning.toLowerCase()}.`
                  : `The word is "${entry.word}" (${entry.tamil}).`}
              </p>
            )}
          </div>
        )}

        {tab === 'saved' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
            {savedWords.length === 0 ? (
              <p className="col-span-full text-center text-sm text-slate-500 dark:text-slate-400 py-8">
                No saved words yet. Tap the bookmark on any word to save it here.
              </p>
            ) : (
              savedWords.map((sw) => {
                const detail = findIllustratedWord(sw.word);
                return (
                  <div
                    key={sw.word}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3 flex items-center gap-3"
                  >
                    {detail && (
                      <div className="w-20 shrink-0">
                        <WordIllustration
                          sceneId={detail.sceneId}
                          chunk={detail.chunk}
                          label={detail.word}
                          bgDay={detail.bgDay}
                          bgNight={detail.bgNight}
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-display font-bold text-lg text-slate-900 dark:text-white capitalize truncate">
                        {sw.word}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                        {detail?.meaning || 'Saved word'}
                      </p>
                      {detail && (
                        <p className="text-xs text-teal-700 dark:text-teal-300 font-tamil truncate">
                          {detail.tamil}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => speakWord(sw.word)}
                      aria-label={`Hear ${sw.word}`}
                      className="min-w-[44px] min-h-[44px] rounded-xl text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 flex items-center justify-center cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleToggleSave(sw.word)}
                      aria-label={`Remove ${sw.word}`}
                      className="min-w-[44px] min-h-[44px] rounded-xl text-slate-500 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'archive' && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {ILLUSTRATED_WORDS.length} everyday words with pictures · Recent 14 days
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-80 overflow-y-auto pr-1">
              {pastDays.map(({ dateKey, entry: item }) => {
                const learned = learnedWords.some((w) => w.word.toLowerCase() === item.word.toLowerCase());
                return (
                  <div
                    key={dateKey}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 p-2.5 flex items-center gap-3"
                  >
                    <div className="w-16 shrink-0">
                      <WordIllustration
                        sceneId={item.sceneId}
                        chunk={item.chunk}
                        label={item.word}
                        bgDay={item.bgDay}
                        bgNight={item.bgNight}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-mono-num text-slate-500 flex items-center gap-1">
                        <CalendarDays className="w-3 h-3" /> {dateKey}
                      </p>
                      <p className="font-display font-bold text-base capitalize truncate text-slate-900 dark:text-white">
                        {item.word}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 truncate">{item.meaning}</p>
                    </div>
                    {learned && <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
