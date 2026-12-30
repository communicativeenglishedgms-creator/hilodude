import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  CalendarDays,
  CheckCircle2,
  Mic,
  MicOff,
  Sparkles,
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

  const [tab, setTab] = useState<'today' | 'saved' | 'archive'>('today');
  const [busyLearn, setBusyLearn] = useState(false);
  const [busySave, setBusySave] = useState(false);
  const [listening, setListening] = useState(false);
  const [sayFeedback, setSayFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const mountedRef = useRef(true);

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
          setSayFeedback({ ok: true, text: `Awesome! You said “${entry.word}” clearly.` });
        } else if (finalText.trim().length > 0) {
          setSayFeedback({ ok: false, text: `Heard “${finalText.trim()}”. Try “${entry.word}” again!` });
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
      className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-amber-200 dark:border-amber-900/60 shadow-md overflow-hidden"
    >
      {/* Top strip */}
      <div className="px-5 sm:px-7 pt-4 pb-3 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-amber-50 via-orange-50/60 to-yellow-50 dark:from-amber-950/35 dark:via-slate-900 dark:to-orange-950/25 border-b border-amber-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-500 shrink-0" />
          <h2 className="font-display font-bold text-lg sm:text-xl text-amber-900 dark:text-amber-200">
            Word of the Day
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {!compact && (
            <div className="flex items-center gap-1 bg-white/80 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
              {(
                [
                  ['today', 'Today'],
                  ['saved', `Saved (${savedWords.length})`],
                  ['archive', 'Past Days'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`min-h-[36px] px-3 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    tab === id
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-amber-50 dark:hover:bg-slate-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {!compact && (
            <button
              type="button"
              disabled={busySave}
              onClick={() => void handleToggleSave(entry.word)}
              aria-label={isSaved ? 'Remove from saved words' : 'Save word'}
              className="min-h-[48px] min-w-[48px] rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-300 flex items-center justify-center cursor-pointer"
            >
              {isSaved ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="p-5 sm:p-7">
        {tab === 'today' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-7 items-center">
            {/* Meaningful Checked Picture */}
            <div className="md:col-span-5">
              <WordIllustration
                sceneId={entry.sceneId}
                chunk={entry.chunk}
                label={`${entry.word}: ${entry.meaning}`}
                bgDay={entry.bgDay}
                bgNight={entry.bgNight}
                eager
                className="max-w-[340px] mx-auto"
              />
            </div>

            {/* Big Word + Short Meaning + Tamil + Example + Actions */}
            <div className="md:col-span-7 space-y-3.5 text-center md:text-left">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                <h3 className="font-display font-extrabold text-4xl sm:text-5xl tracking-tight text-slate-900 dark:text-white leading-none capitalize">
                  {entry.word}
                </h3>
                <button
                  type="button"
                  onClick={() => speakWord(entry.word)}
                  aria-label={`Listen to ${entry.word}`}
                  className="min-h-[48px] min-w-[48px] px-3.5 rounded-2xl bg-indigo-100 hover:bg-indigo-200 dark:bg-indigo-900/60 dark:hover:bg-indigo-800/80 text-indigo-800 dark:text-indigo-200 inline-flex items-center justify-center gap-1.5 font-bold text-sm transition-colors cursor-pointer shrink-0"
                >
                  <Volume2 className="w-5 h-5" />
                  <span className="sr-only sm:not-sr-only">Hear</span>
                </button>
              </div>

              <div className="space-y-1">
                <p className="text-lg sm:text-xl font-bold text-slate-800 dark:text-slate-100 leading-snug">
                  {entry.meaning}
                </p>
                <p className="text-base sm:text-lg font-semibold text-teal-700 dark:text-teal-300 font-tamil">
                  {entry.tamil}
                </p>
              </div>

              <p className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 px-4 py-2.5 text-sm sm:text-base text-slate-700 dark:text-slate-200 italic">
                “{entry.example}”
              </p>

              {/* Two clear action buttons >= 48px */}
              <div className="pt-1 flex flex-wrap items-center justify-center md:justify-start gap-3">
                <button
                  type="button"
                  disabled={busyLearn}
                  onClick={() => void handleMarkLearned()}
                  className={`min-h-[48px] px-6 rounded-2xl text-base font-extrabold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap ${
                    isLearnedToday
                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border-2 border-emerald-400 dark:border-emerald-700'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                  }`}
                >
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>{isLearnedToday ? 'Got it ✓' : 'I got it'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSayIt}
                  className={`min-h-[48px] px-6 rounded-2xl text-base font-extrabold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap ${
                    listening
                      ? 'bg-rose-600 text-white shadow-sm'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                  }`}
                >
                  {listening ? <MicOff className="w-5 h-5 shrink-0" /> : <Mic className="w-5 h-5 shrink-0" />}
                  <span>{listening ? 'Stop' : 'Say it'}</span>
                </button>
              </div>

              {sayFeedback && (
                <p
                  role="status"
                  className={`text-sm font-bold ${
                    sayFeedback.ok
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {sayFeedback.text}
                </p>
              )}
            </div>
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
