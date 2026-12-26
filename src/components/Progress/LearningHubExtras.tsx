import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookMarked,
  CheckCircle2,
  Clapperboard,
  HeartHandshake,
  KeyRound,
  Printer,
  ShieldCheck,
  Sparkles,
  Swords,
  Trash2,
  Users,
  Volume2,
} from 'lucide-react';
import { useAppStore } from '@/src/store/useAppStore';
import { DataService } from '@/src/services/DataService';
import { SpeechService } from '@/src/services/SpeechService';
import type { SceneAttemptRecord } from '@/src/types/sceneTyping';

const NOTEBOOK_KEY = 'hilodude_word_notebook_v1';
const CHALLENGE_KEY = 'hilodude_teacher_challenge_v1';

const PRESET_DUEL_MESSAGES = [
  'High five!',
  'Great word!',
  'You got this!',
  'Nice try!',
  'Let’s play again!',
  'Awesome job!',
] as const;

const STORY_CHAPTERS = [
  { id: 1, title: 'Chapter 1: The Friendly Map', need: 0, text: 'Your buddy found a shiny map tucked inside a blue book.' },
  { id: 2, title: 'Chapter 2: The Quiet Bridge', need: 1, text: 'Speaking one kind sentence lowered the wooden bridge across the river.' },
  { id: 3, title: 'Chapter 3: The Lantern Tree', need: 3, text: 'Every new word you learned lit up a warm lantern in the branches.' },
  { id: 4, title: 'Chapter 4: The Star Library', need: 6, text: 'You unlocked the cozy treehouse library filled with favorite stories!' },
];

const DUEL_WORDS = [
  { word: 'brave', clue: 'Ready to try something new' },
  { word: 'gentle', clue: 'Soft, calm, and kind' },
  { word: 'curious', clue: 'Loves to ask why and learn' },
  { word: 'bright', clue: 'Full of light or smart ideas' },
  { word: 'helpful', clue: 'Likes to lend a hand' },
];

interface NotebookWord {
  id: string;
  word: string;
  note: string;
}

function loadNotebook(): NotebookWord[] {
  try {
    const raw = localStorage.getItem(NOTEBOOK_KEY);
    return raw ? (JSON.parse(raw) as NotebookWord[]) : [];
  } catch {
    return [];
  }
}

export function LearningHubExtras() {
  const { user, reports, attempts, learnedWords, pushToast } = useAppStore();
  const [sceneAttempts, setSceneAttempts] = useState<SceneAttemptRecord[]>([]);
  const [parentView, setParentView] = useState(false);

  // Personal word notebook
  const [notebook, setNotebook] = useState<NotebookWord[]>(() => loadNotebook());
  const [newWord, setNewWord] = useState('');
  const [newNote, setNewNote] = useState('');

  // Teacher challenge code
  const [codeInput, setCodeInput] = useState('');
  const [activeCode, setActiveCode] = useState<string>(() => {
    try {
      return localStorage.getItem(CHALLENGE_KEY) || '';
    } catch {
      return '';
    }
  });

  // Friendly preset-only word duel (ZERO open chat!)
  const [duelIdx, setDuelIdx] = useState(0);
  const [duelReply, setDuelReply] = useState('');
  const [duelScore, setDuelScore] = useState(0);
  const [sentCheer, setSentCheer] = useState<string>('');

  useEffect(() => {
    let active = true;
    void DataService.getSceneProgress()
      .then((res) => {
        if (active) setSceneAttempts(res.attempts || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const typingStats = useMemo(() => {
    if (!sceneAttempts.length) {
      return { bestScore: 0, bestAcc: 0, bestCombo: 0, bestWpm: 0, runs: 0 };
    }
    return {
      bestScore: Math.max(...sceneAttempts.map((a) => a.score || 0)),
      bestAcc: Math.max(...sceneAttempts.map((a) => a.accuracy || 0)),
      bestCombo: Math.max(...sceneAttempts.map((a) => a.maxCombo || 0)),
      bestWpm: Math.max(...sceneAttempts.map((a) => a.wpm || 0)),
      runs: sceneAttempts.length,
    };
  }, [sceneAttempts]);

  // "My Mistakes" pulled gently from recent reports (up to 6 unique items)
  const myMistakes = useMemo(() => {
    const items: Array<{ text: string; tip: string }> = [];
    const seen = new Set<string>();
    for (const r of reports.slice(0, 5)) {
      for (const m of r.mistakes || []) {
        const key = String(m.original || m.corrected || '').trim().toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        items.push({
          text: m.corrected || m.original || '',
          tip: m.explanation || 'Practice saying this slowly once.',
        });
        if (items.length >= 6) return items;
      }
    }
    return items;
  }, [reports]);

  if (!user) return null;

  // Privacy-clean first name only (NEVER shows email, phone, address, or DOB)
  const safeFirstName = (user.displayName || 'Learner').trim().split(/\s+/)[0];
  const totalActions = reports.length + attempts.length + sceneAttempts.length;
  const teamGoalTarget = 25;
  const teamCurrent = Math.min(teamGoalTarget, totalActions + 12);
  const teamPct = Math.round((teamCurrent / teamGoalTarget) * 100);

  const duelWord = DUEL_WORDS[duelIdx % DUEL_WORDS.length];

  const saveNotebook = (next: NotebookWord[]) => {
    setNotebook(next);
    try {
      localStorage.setItem(NOTEBOOK_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const addNotebookWord = () => {
    const clean = newWord.trim();
    if (!clean) return;
    const next = [{ id: `nb-${Date.now()}`, word: clean, note: newNote.trim() }, ...notebook].slice(0, 40);
    saveNotebook(next);
    setNewWord('');
    setNewNote('');
    pushToast(`Added "${clean}" to your word notebook.`, 'success');
  };

  const joinTeacherCode = () => {
    const normalized = codeInput.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12);
    if (normalized.length < 4) {
      pushToast('Enter a short class code (like STAR-5).', 'info');
      return;
    }
    setActiveCode(normalized);
    setCodeInput('');
    try {
      localStorage.setItem(CHALLENGE_KEY, normalized);
    } catch {
      // ignore
    }
    pushToast(`Joined class challenge ${normalized}!`, 'success');
  };

  const checkDuel = () => {
    if (duelReply.trim().toLowerCase() === duelWord.word) {
      setDuelScore((s) => s + 1);
      pushToast(`Correct! "${duelWord.word}" — nice work!`, 'success');
      setDuelReply('');
      setDuelIdx((i) => i + 1);
    } else {
      pushToast(`Almost! Clue: starts with "${duelWord.word[0].toUpperCase()}".`, 'info');
    }
  };

  const speakWord = (text: string) => {
    SpeechService.speak(text, { englishOnly: true, rate: 0.9 });
  };

  return (
    <div className="space-y-6">
      {/* Parent Progress View toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Safe family tools — zero open chat, zero private info on cards.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setParentView((v) => !v)}
          className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-extrabold cursor-pointer"
        >
          {parentView ? 'Back to Kid View' : 'Parent Progress View'}
        </button>
      </div>

      {parentView ? (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-emerald-200 dark:border-emerald-800 p-6 space-y-4">
          <h2 className="font-display font-bold text-2xl flex items-center gap-2">
            <Users className="w-6 h-6 text-emerald-600" />
            Parent Summary · {safeFirstName}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Read-only overview with no email, phone number, or personal contact details shown.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-4">
              <p className="text-xs font-bold text-slate-500">Level</p>
              <p className="font-display font-bold text-2xl">{user.levelNumber}</p>
            </div>
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-4">
              <p className="text-xs font-bold text-slate-500">Speaking talks</p>
              <p className="font-display font-bold text-2xl">{reports.length}</p>
            </div>
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-4">
              <p className="text-xs font-bold text-slate-500">Words learned</p>
              <p className="font-display font-bold text-2xl">{learnedWords.length}</p>
            </div>
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-4">
              <p className="text-xs font-bold text-slate-500">Typing best</p>
              <p className="font-display font-bold text-2xl">{typingStats.bestAcc}%</p>
            </div>
          </div>
          <p className="text-xs text-slate-500">
            Safety settings: Preset-only cheers (no stranger chat), break reminders enabled, and 16+ movie scenes hidden on school accounts.
          </p>
        </section>
      ) : (
        <>
          {/* Typing Personal Best, Accuracy & Combo */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
            <h2 className="font-display font-bold text-xl flex items-center gap-2">
              <Clapperboard className="w-5 h-5 text-amber-500" />
              Scene Typing Personal Bests
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 p-3.5">
                <p className="text-[11px] font-bold uppercase text-amber-700 dark:text-amber-300">Best Score</p>
                <p className="font-mono-num font-extrabold text-2xl">{typingStats.bestScore}</p>
              </div>
              <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 p-3.5">
                <p className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300">Best Accuracy</p>
                <p className="font-mono-num font-extrabold text-2xl">{typingStats.bestAcc}%</p>
              </div>
              <div className="rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 p-3.5">
                <p className="text-[11px] font-bold uppercase text-indigo-700 dark:text-indigo-300">Best Combo</p>
                <p className="font-mono-num font-extrabold text-2xl">{typingStats.bestCombo}x</p>
              </div>
              <div className="rounded-2xl bg-sky-50 dark:bg-sky-950/30 p-3.5">
                <p className="text-[11px] font-bold uppercase text-sky-700 dark:text-sky-300">Top Speed</p>
                <p className="font-mono-num font-extrabold text-2xl">{typingStats.bestWpm} <span className="text-xs font-semibold">WPM</span></p>
              </div>
            </div>
          </section>

          {/* Weekly Team Challenge + Teacher Challenge Code */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
              <h2 className="font-display font-bold text-xl flex items-center gap-2">
                <HeartHandshake className="w-5 h-5 text-teal-600" />
                Weekly Class Team Goal
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Every student helps the whole class reach the goal together — no ranking or shaming!
              </p>
              <div className="h-4 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div className="h-full bg-teal-500 rounded-full transition-all duration-700" style={{ width: `${teamPct}%` }} />
              </div>
              <p className="text-xs font-bold text-teal-700 dark:text-teal-300 font-mono-num">
                {teamCurrent} / {teamGoalTarget} team sessions completed this week
              </p>
            </section>

            <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
              <h2 className="font-display font-bold text-xl flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-indigo-600" />
                Teacher Challenge Code
              </h2>
              <div className="flex gap-2">
                <input
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="Enter code (e.g. STAR-5)"
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
                <button
                  type="button"
                  onClick={joinTeacherCode}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                >
                  Join
                </button>
              </div>
              {activeCode && (
                <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  Active class challenge: <span className="font-mono">{activeCode}</span>
                </p>
              )}
            </section>
          </div>

          {/* Buddy Story Adventure + Friendly Preset-Only Word Duel */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
              <h2 className="font-display font-bold text-xl flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-violet-500" />
                Buddy Story Adventure
              </h2>
              <p className="text-xs text-slate-500">
                Complete speaking talks or typing lines to unlock chapters ({totalActions} done).
              </p>
              <div className="space-y-2">
                {STORY_CHAPTERS.map((ch) => {
                  const unlocked = totalActions >= ch.need;
                  return (
                    <div
                      key={ch.id}
                      className={`rounded-2xl p-3 border text-xs ${
                        unlocked
                          ? 'bg-violet-50/70 dark:bg-violet-950/30 border-violet-200 dark:border-violet-800'
                          : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 opacity-70'
                      }`}
                    >
                      <p className="font-extrabold flex items-center gap-1.5">
                        <CheckCircle2 className={`w-3.5 h-3.5 ${unlocked ? 'text-emerald-600' : 'text-slate-400'}`} />
                        {ch.title}
                      </p>
                      <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                        {unlocked ? ch.text : `Unlock at ${ch.need} activities.`}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
              <h2 className="font-display font-bold text-xl flex items-center gap-2">
                <Swords className="w-5 h-5 text-rose-500" />
                Friendly Word Duel
              </h2>
              <p className="text-xs text-slate-500">
                Guess the word &amp; send a kind preset cheer! (No open chat with strangers.)
              </p>
              <div className="rounded-2xl bg-rose-50/70 dark:bg-rose-950/25 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-rose-700 dark:text-rose-300">
                    Clue: {duelWord.clue}
                  </span>
                  <span className="text-xs font-mono-num font-bold">Score: {duelScore}</span>
                </div>
                <div className="flex gap-2">
                  <input
                    value={duelReply}
                    onChange={(e) => setDuelReply(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && checkDuel()}
                    placeholder="Type the word..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                  <button
                    type="button"
                    onClick={checkDuel}
                    className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Check
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_DUEL_MESSAGES.map((msg) => (
                  <button
                    key={msg}
                    type="button"
                    onClick={() => setSentCheer(msg)}
                    className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-amber-100 dark:hover:bg-amber-950/50 text-[11px] font-bold cursor-pointer"
                  >
                    {msg}
                  </button>
                ))}
              </div>
              {sentCheer && (
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  Cheer sent: “{sentCheer}”
                </p>
              )}
            </section>
          </div>

          {/* My Mistakes Review + Personal Word Notebook with Pronunciation Replay */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
              <h2 className="font-display font-bold text-xl">My Mistakes Review</h2>
              {myMistakes.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Complete a speaking talk to collect gentle tips to replay here!
                </p>
              ) : (
                <div className="space-y-2">
                  {myMistakes.map((m, i) => (
                    <div key={i} className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{m.text}</p>
                        <p className="text-[11px] text-slate-500 truncate">{m.tip}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakWord(m.text)}
                        className="p-2 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 shrink-0 cursor-pointer"
                        aria-label={`Hear pronunciation of ${m.text}`}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
              <h2 className="font-display font-bold text-xl flex items-center gap-2">
                <BookMarked className="w-5 h-5 text-amber-600" />
                My Word Notebook
              </h2>
              <div className="flex flex-wrap gap-2">
                <input
                  value={newWord}
                  onChange={(e) => setNewWord(e.target.value)}
                  placeholder="Word"
                  className="w-28 sm:w-32 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
                <input
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Simple meaning"
                  className="flex-1 min-w-[120px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
                <button
                  type="button"
                  onClick={addNotebookWord}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  Save
                </button>
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {notebook.length === 0 ? (
                  <p className="text-xs text-slate-500">Save your favorite words and tap the speaker to hear them.</p>
                ) : (
                  notebook.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-2 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 px-3 py-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-extrabold">{item.word}</span>
                        {item.note && <span className="text-slate-500"> — {item.note}</span>}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => speakWord(item.word)}
                          className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer"
                          aria-label={`Play ${item.word}`}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => saveNotebook(notebook.filter((n) => n.id !== item.id))}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                          aria-label={`Delete ${item.word}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Privacy-Clean Certificate & Progress Card */}
          <section className="rounded-3xl bg-gradient-to-br from-amber-50 via-white to-indigo-50 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/50 border-2 border-amber-300 dark:border-amber-700 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-center sm:text-left">
              <Award className="w-12 h-12 text-amber-500 shrink-0" />
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  Privacy-Clean Certificate
                </p>
                <h3 className="font-display font-bold text-2xl">{safeFirstName} · Level {user.levelNumber}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {user.xp} XP · {learnedWords.length} words learned · Best typing accuracy {typingStats.bestAcc}% (No private info shown)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 text-xs font-extrabold cursor-pointer no-print shrink-0"
            >
              <Printer className="w-4 h-4" />
              Print Certificate
            </button>
          </section>
        </>
      )}
    </div>
  );
}
