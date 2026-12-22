import { useMemo, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Flame,
  Sparkles,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import type { QuizQuestion, WordEntry } from '@/src/types';
import { buildWordMiniQuiz, findWordEntry, getPast30DaysWords, getWordForDate } from '@/src/constants/wordBank';
import { useAppStore } from '@/src/store/useAppStore';
import { DataService } from '@/src/services/DataService';
import { todayISO } from '@/src/utils/helpers';

import { UiSoundService } from '@/src/services/UiSoundService';

const WOTD_REVEAL_KEY = 'hilodude_wotd_revealed_v3';

function isRevealedToday(today: string): boolean {
  try {
    return localStorage.getItem(WOTD_REVEAL_KEY) === today;
  } catch {
    return true;
  }
}

interface WordOfTheDayCardProps {
  compact?: boolean;
}

export function WordOfTheDayCard({ compact = false }: WordOfTheDayCardProps) {
  const {
    user,
    learnedWords,
    savedWords,
    wordStreak,
    setLearnedWords,
    setSavedWords,
    setWordStreak,
    applyXpResult,
    pushToast,
  } = useAppStore();

  const level = user?.level || 'college';
  const today = todayISO();
  const entry = useMemo(() => getWordForDate(level, today), [level, today]);
  const past30 = useMemo(() => getPast30DaysWords(level), [level]);

  const [tab, setTab] = useState<'today' | 'saved' | 'archive'>('today');
  const [sealed, setSealed] = useState(() => compact && !isRevealedToday(today));
  const [busyLearn, setBusyLearn] = useState(false);
  const [busySave, setBusySave] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizQs, setQuizQs] = useState<QuizQuestion[]>([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizPick, setQuizPick] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  function revealWord() {
    UiSoundService.play('flip');
    setSealed(false);
    try {
      localStorage.setItem(WOTD_REVEAL_KEY, today);
    } catch {
      // ignore storage errors
    }
  }

  const isLearnedToday = learnedWords.some(
    (w) => w.dateKey === today || w.word.toLowerCase() === entry.word.toLowerCase()
  );
  const isSaved = savedWords.some((s) => s.word.toLowerCase() === entry.word.toLowerCase());

  function speakWord(text: string) {
    try {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-IN';
      u.rate = 0.88;
      window.speechSynthesis.speak(u);
    } catch {
      // ignore speech errors
    }
  }

  async function handleMarkLearned(miniQuizScore?: number) {
    if (!user || busyLearn) return;
    setBusyLearn(true);
    try {
      const res = await DataService.learnWord({
        word: entry.word,
        dateKey: today,
        level,
        miniQuizDone: miniQuizScore !== undefined,
        miniQuizScore,
      });
      if (res.learnedWords) setLearnedWords(res.learnedWords);
      else if (!isLearnedToday) {
        setLearnedWords([
          {
            word: entry.word,
            dateKey: today,
            level,
            miniQuizDone: miniQuizScore !== undefined,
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
        pushToast(`Learned "${entry.word}"! +${res.xpGain || 10} XP`, 'success');
      } else if (miniQuizScore !== undefined) {
        pushToast(`Mini quiz finished (${miniQuizScore}/3)!`, 'success');
      }
    } catch {
      // Resilient offline fallback so learners can still mark words learned without network
      if (!isLearnedToday) {
        setLearnedWords([
          {
            word: entry.word,
            dateKey: today,
            level,
            miniQuizDone: miniQuizScore !== undefined,
            learnedAt: new Date().toISOString(),
          },
          ...learnedWords,
        ]);
        pushToast(`Learned "${entry.word}" offline! +10 XP will sync soon.`, 'success');
      } else {
        pushToast(`Saved "${entry.word}" practice locally.`, 'info');
      }
    } finally {
      setBusyLearn(false);
    }
  }

  async function handleToggleSave(target: WordEntry = entry) {
    if (!user || busySave) return;
    const saved = savedWords.some((s) => s.word.toLowerCase() === target.word.toLowerCase());
    setBusySave(true);
    try {
      const res = saved
        ? await DataService.unsaveWord(target.word)
        : await DataService.saveWord(target.word, target.level);
      setSavedWords(res.savedWords || []);
      pushToast(saved ? `Removed "${target.word}" from My Words.` : `Saved "${target.word}" to My Words!`, 'info');
    } catch {
      const next = saved
        ? savedWords.filter((s) => s.word.toLowerCase() !== target.word.toLowerCase())
        : [{ word: target.word, level: target.level, savedAt: new Date().toISOString() }, ...savedWords];
      setSavedWords(next);
      pushToast(saved ? `Removed "${target.word}" locally.` : `Saved "${target.word}" to My Words!`, 'info');
    } finally {
      setBusySave(false);
    }
  }

  function startMiniQuiz() {
    setQuizQs(buildWordMiniQuiz(entry));
    setQuizIdx(0);
    setQuizPick(null);
    setQuizScore(0);
    setQuizDone(false);
    setQuizOpen(true);
  }

  function answerMiniQuiz(idx: number) {
    if (quizPick !== null) return;
    const right = idx === quizQs[quizIdx].correctIndex;
    setQuizPick(idx);
    if (right) setQuizScore((s) => s + 1);
  }

  function nextMiniQuiz() {
    if (quizIdx + 1 < quizQs.length) {
      setQuizIdx((i) => i + 1);
      setQuizPick(null);
    } else {
      setQuizDone(true);
      void handleMarkLearned(quizScore);
    }
  }

  if (sealed) {
    return (
      <section className="pop-card bg-gradient-to-r from-lime-100 via-amber-100 to-teal-100 dark:from-teal-950/70 dark:via-slate-900 dark:to-indigo-950/70 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-center sm:text-left space-y-1">
          <p className="text-xs font-extrabold uppercase tracking-widest text-teal-800 dark:text-teal-300">
            Word of the Day · Sealed
          </p>
          <h3 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Today&apos;s word is sealed — tap to reveal!
          </h3>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            Starts with <strong className="font-mono-num">{entry.word[0].toUpperCase()}</strong> · Worth +10 XP
          </p>
        </div>
        <button
          type="button"
          onClick={revealWord}
          className="pop-btn px-6 py-3 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-sm shrink-0"
        >
          Reveal Word
        </button>
      </section>
    );
  }

  return (
    <section className="pop-card bg-white dark:bg-slate-900 overflow-hidden">
      {/* Header strip */}
      <div className="px-5 sm:px-7 pt-5 pb-3 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 leading-none">
              Word of the Day
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span className="font-mono-num font-semibold">{wordStreak}</span> day word streak
            </p>
          </div>
        </div>

        {!compact && (
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-semibold">
            {(
              [
                ['today', 'Today'],
                ['saved', `My Words (${savedWords.length})`],
                ['archive', 'Past 30 Days'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  tab === id
                    ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-5 sm:p-7">
        {tab === 'today' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-900 dark:text-white">
                    {entry.word}
                  </h3>
                  <button
                    type="button"
                    onClick={() => speakWord(entry.word)}
                    aria-label={`Hear pronunciation of ${entry.word}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/70 text-indigo-700 dark:text-indigo-300 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Hear it
                  </button>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                  <span className="italic font-medium text-teal-700 dark:text-teal-400">{entry.partOfSpeech}</span>
                  {entry.pronunciation && <span className="mx-2 opacity-50">·</span>}
                  {entry.pronunciation && <span className="font-mono-num">{entry.pronunciation}</span>}
                </p>
              </div>

              <button
                type="button"
                disabled={busySave}
                onClick={() => void handleToggleSave(entry)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  isSaved
                    ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-400'
                }`}
              >
                {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                {isSaved ? 'Saved' : 'Save'}
              </button>
            </div>

            <p className="text-base sm:text-lg text-slate-800 dark:text-slate-100 leading-relaxed">
              {entry.meaning}
            </p>

            {/* Synonyms & Antonyms */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-1">
                  Synonyms
                </p>
                <p className="font-medium text-emerald-950 dark:text-emerald-100">
                  {entry.synonyms.slice(0, 3).join(' · ')}
                </p>
              </div>
              <div className="rounded-2xl bg-rose-50/60 dark:bg-rose-950/25 border border-rose-200/70 dark:border-rose-900/50 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400 mb-1">
                  Antonyms
                </p>
                <p className="font-medium text-rose-950 dark:text-rose-100">
                  {entry.antonyms.slice(0, 3).join(' · ')}
                </p>
              </div>
            </div>

            {/* Exactly 2 everyday examples */}
            <div className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Everyday Examples</p>
              {entry.examples.slice(0, 2).map((ex, i) => (
                <p key={i} className="leading-relaxed">
                  {i + 1}. “{ex}”
                </p>
              ))}
            </div>

            {entry.interviewTip && !compact && (
              <div className="rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50 px-4 py-3 text-xs sm:text-sm text-indigo-950 dark:text-indigo-100">
                <strong className="text-indigo-700 dark:text-indigo-300">Interview Tip:</strong> {entry.interviewTip}
              </div>
            )}

            {/* Action buttons */}
            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={busyLearn}
                onClick={() => void handleMarkLearned()}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                  isLearnedToday
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {isLearnedToday ? 'Learned Today' : 'Got it (+10 XP)'}
              </button>

              <button
                type="button"
                onClick={startMiniQuiz}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-teal-500 text-sm font-bold text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                Practice it (3 Qs)
              </button>
            </div>
          </div>
        )}

        {tab === 'saved' && (
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {savedWords.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                No saved words yet. Tap <strong>Save</strong> on any Word of the Day to keep it here!
              </p>
            ) : (
              savedWords.map((sw) => {
                const detail = findWordEntry(level, sw.word);
                return (
                  <div
                    key={sw.word}
                    className="rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-lg">{sw.word}</span>
                        {detail && <span className="text-xs italic text-teal-600 dark:text-teal-400">{detail.partOfSpeech}</span>}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                        {detail?.meaning || 'Saved vocabulary word'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => speakWord(sw.word)}
                        className="p-2 rounded-lg text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/60"
                        aria-label={`Hear ${sw.word}`}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (detail) void handleToggleSave(detail);
                          else void DataService.unsaveWord(sw.word).then((r) => setSavedWords(r.savedWords || []));
                        }}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-500"
                        aria-label={`Remove ${sw.word}`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'archive' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
            {past30.map(({ dateKey, entry: item }) => {
              const learned = learnedWords.some((w) => w.word.toLowerCase() === item.word.toLowerCase());
              return (
                <div
                  key={dateKey}
                  className="rounded-xl border border-slate-200/70 dark:border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono-num text-slate-400 flex items-center gap-1">
                      <CalendarDays className="w-3 h-3" /> {dateKey}
                    </p>
                    <p className="font-display font-bold text-sm truncate">{item.word}</p>
                    <p className="text-[11px] text-slate-500 truncate">{item.meaning}</p>
                  </div>
                  {learned && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3-Question Word Mini-Quiz Modal */}
      {quizOpen && quizQs.length > 0 && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Word Practice · {entry.word}
              </span>
              <button onClick={() => setQuizOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>

            {quizDone ? (
              <div className="text-center space-y-4 py-3">
                <h4 className="font-display font-bold text-3xl font-mono-num">{quizScore} / 3</h4>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {quizScore === 3
                    ? `Perfect! "${entry.word}" is officially locked into your memory.`
                    : `Nice job practicing "${entry.word}"! Try using it in your next interview.`}
                </p>
                <button
                  onClick={() => setQuizOpen(false)}
                  className="w-full py-3 rounded-2xl bg-indigo-600 text-white font-bold"
                >
                  Done
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs font-mono-num text-slate-400">
                  Question {quizIdx + 1} of {quizQs.length}
                </p>
                <h4 className="font-display font-bold text-lg leading-snug">{quizQs[quizIdx].prompt}</h4>
                <div className="grid gap-2.5">
                  {quizQs[quizIdx].options.map((opt, i) => {
                    const isPicked = quizPick === i;
                    const isRight = i === quizQs[quizIdx].correctIndex;
                    let cls = 'border-slate-200 dark:border-slate-700 hover:border-indigo-400';
                    if (quizPick !== null) {
                      if (isRight) cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200';
                      else if (isPicked) cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200';
                      else cls = 'border-slate-200 dark:border-slate-800 opacity-55';
                    }
                    return (
                      <button
                        key={i}
                        disabled={quizPick !== null}
                        onClick={() => answerMiniQuiz(i)}
                        className={`p-3 rounded-xl border-2 text-left text-sm font-medium flex items-center justify-between gap-2 transition-colors ${cls}`}
                      >
                        <span>{opt}</span>
                        {quizPick !== null && isRight && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                        {quizPick !== null && isPicked && !isRight && <XCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
                {quizPick !== null && (
                  <button
                    onClick={nextMiniQuiz}
                    className="w-full py-3 rounded-2xl bg-indigo-600 text-white font-bold text-sm"
                  >
                    {quizIdx + 1 >= quizQs.length ? 'Finish Practice' : 'Next Question'}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
