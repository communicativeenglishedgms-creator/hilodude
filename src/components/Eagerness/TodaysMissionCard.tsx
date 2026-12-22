import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Flame, Gift, ShieldCheck, Sparkles, Coffee } from 'lucide-react';
import { useAppStore } from '@/src/store/useAppStore';
import { getRankForLevel } from '@/src/constants/progression';
import { getWordForDate } from '@/src/constants/wordBank';
import { todayISO, xpIntoLevel } from '@/src/utils/helpers';

export const DAILY_QUEST_KEY = 'hilodude_daily_quests_v3';
export const STREAK_FREEZE_KEY = 'hilodude_streak_freezes_v3';
const SESSION_START_TS = Date.now();

interface QuestState {
  date: string;
  claimedChest: boolean;
  surpriseDone: boolean;
  welcomeFreezeGivenDate?: string;
}

function loadQuestState(today: string): QuestState {
  try {
    const raw = localStorage.getItem(DAILY_QUEST_KEY);
    if (raw) {
      const p = JSON.parse(raw) as QuestState;
      if (p.date === today) return p;
    }
  } catch {
    // ignore storage errors
  }
  return { date: today, claimedChest: false, surpriseDone: false };
}

function saveQuestState(s: QuestState): void {
  try {
    localStorage.setItem(DAILY_QUEST_KEY, JSON.stringify(s));
  } catch {
    // ignore storage errors
  }
}

export function markSurpriseQuestDone(): void {
  const today = todayISO();
  const s = loadQuestState(today);
  if (!s.surpriseDone) {
    s.surpriseDone = true;
    saveQuestState(s);
  }
}

export function getStreakFreezes(): number {
  try {
    return Math.max(0, Number(localStorage.getItem(STREAK_FREEZE_KEY) || '0'));
  } catch {
    return 0;
  }
}

export function addStreakFreeze(n = 1): number {
  const next = getStreakFreezes() + n;
  try {
    localStorage.setItem(STREAK_FREEZE_KEY, String(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

interface TodaysMissionCardProps {
  onOpenSurprise: (tab?: 'box' | 'twister' | 'story' | 'boss' | 'duel') => void;
}

export function TodaysMissionCard({ onOpenSurprise }: TodaysMissionCardProps) {
  const { user, learnedWords, reports, attempts, pushToast } = useAppStore();
  const today = todayISO();
  const tomorrowKey = todayISO(1);
  const [questState, setQuestState] = useState<QuestState>(() => loadQuestState(today));
  const [showBreak, setShowBreak] = useState(false);
  const [welcomeDismissed, setWelcomeDismissed] = useState(false);

  // Gentle 45-minute wellbeing break reminder
  useEffect(() => {
    const id = window.setInterval(() => {
      if (Date.now() - SESSION_START_TS >= 45 * 60 * 1000) {
        setShowBreak(true);
      }
    }, 60 * 1000);
    return () => window.clearInterval(id);
  }, []);

  const wordLearned = learnedWords.some((w) => w.dateKey === today);
  const didPractice =
    reports.some((r) => r.createdAt.startsWith(today)) ||
    attempts.some((a) => a.completedAt.startsWith(today));
  const surpriseDone = questState.surpriseDone;

  const quests = [
    { id: 'word', label: 'Reveal & learn Word of the Day', done: wordLearned },
    { id: 'practice', label: 'Finish 1 interview or daily quiz', done: didPractice },
    { id: 'surprise', label: 'Try a Surprise Arcade game', done: surpriseDone },
  ];
  const doneCount = quests.filter((q) => q.done).length;
  const pct = Math.round((doneCount / quests.length) * 100);

  // Friendly hours left today (no harsh countdowns)
  const hoursLeft = Math.max(1, 23 - new Date().getHours());

  // Teasers
  const xpInfo = xpIntoLevel(user?.xp || 0);
  const nextRank = getRankForLevel((user?.levelNumber || 1) + 1);
  const xpRemaining = Math.max(1, xpInfo.needed - xpInfo.current);
  const tomorrowWord = useMemo(
    () => getWordForDate(user?.level || 'school', tomorrowKey),
    [user?.level, tomorrowKey]
  );

  // Welcome-back kindness (2+ days since last practice, zero guilt!)
  const daysAway = useMemo(() => {
    if (!user?.lastPracticeAt) return 0;
    const diff = Date.now() - new Date(user.lastPracticeAt).getTime();
    return Math.floor(diff / 86400000);
  }, [user?.lastPracticeAt]);
  const showWelcomeBack = !welcomeDismissed && daysAway >= 2;

  function claimWelcomeFreeze() {
    addStreakFreeze(1);
    setWelcomeDismissed(true);
    pushToast('Good to see you! You received 1 free Streak Freeze shield.', 'success');
  }

  function claimChest() {
    if (doneCount < 3 || questState.claimedChest) return;
    const next = { ...questState, claimedChest: true };
    setQuestState(next);
    saveQuestState(next);
    pushToast('Daily Mission Chest opened! +1 Mystery Box Key earned.', 'success');
    onOpenSurprise('box');
  }

  // 7-day login calendar
  const dayIdx = new Date().getDay();
  const calendarDays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  return (
    <div className="space-y-4">
      {showBreak && (
        <div className="rounded-2xl bg-sky-50 dark:bg-sky-950/50 border-2 border-sky-400 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Coffee className="w-5 h-5 text-sky-600 shrink-0" />
            <p className="text-sm font-semibold text-sky-950 dark:text-sky-100">
              Time for a quick break? You have been practising for 45 minutes — stretch and sip some water!
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowBreak(false)}
            className="text-xs font-bold text-sky-700 dark:text-sky-300 underline shrink-0"
          >
            Got it
          </button>
        </div>
      )}

      {showWelcomeBack && (
        <div className="pop-card bg-gradient-to-r from-emerald-50 to-amber-50 dark:from-emerald-950/45 dark:to-amber-950/45 p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-center sm:text-left">
            <ShieldCheck className="w-7 h-7 text-emerald-600 shrink-0" />
            <div>
              <p className="font-display font-bold text-lg text-slate-900 dark:text-white">
                Good to see you back, {user?.displayName}!
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Every fresh start counts. Take a complimentary Streak Freeze on us — zero pressure!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={claimWelcomeFreeze}
            className="pop-btn px-4 py-2 rounded-xl bg-emerald-600 text-white font-extrabold text-xs shrink-0"
          >
            Claim Free Shield
          </button>
        </div>
      )}

      <section className="pop-card bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Progress Ring */}
            <div className="relative w-14 h-14 shrink-0">
              <svg viewBox="0 0 60 60" className="w-14 h-14 -rotate-90">
                <circle cx="30" cy="30" r="24" fill="none" stroke="currentColor" strokeWidth="6" className="text-slate-200 dark:text-slate-800" />
                <circle
                  cx="30"
                  cy="30"
                  r="24"
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={`${(pct / 100) * 150.8} 150.8`}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center font-mono-num font-extrabold text-xs">
                {doneCount}/3
              </span>
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                Today&apos;s Mission
              </p>
              <h2 className="font-display font-bold text-xl leading-tight">
                {doneCount === 3 ? 'All quests complete!' : `${3 - doneCount} quick goal${3 - doneCount === 1 ? '' : 's'} left today`}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                Friendly pace · ~{hoursLeft}h left today · {getStreakFreezes()} shield{getStreakFreezes() === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={doneCount === 3 && !questState.claimedChest ? claimChest : () => onOpenSurprise('box')}
            className={`pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-extrabold shrink-0 ${
              doneCount === 3 && !questState.claimedChest
                ? 'bg-amber-400 text-slate-950 animate-pulse'
                : 'bg-violet-600 text-white'
            }`}
          >
            <Gift className="w-4 h-4" />
            {doneCount === 3 && !questState.claimedChest ? 'Open Reward Chest!' : 'Mystery Box'}
          </button>
        </div>

        {/* 3 Daily Quests */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {quests.map((q) => (
            <div
              key={q.id}
              className={`px-3.5 py-2.5 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
                q.done
                  ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                  : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              <CheckCircle2 className={`w-4 h-4 shrink-0 ${q.done ? 'text-emerald-600' : 'text-slate-300 dark:text-slate-600'}`} />
              <span>{q.label}</span>
            </div>
          ))}
        </div>

        {/* Calm Teasers + 7-Day Login Strip */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
              <Sparkles className="w-3 h-3" /> {xpRemaining} XP to {nextRank.title}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
              Tomorrow&apos;s word starts with {tomorrowWord.word[0].toUpperCase()}...
            </span>
          </div>

          <div className="flex items-center gap-1.5" aria-label="Weekly check-in calendar">
            {calendarDays.map((d, i) => {
              const active = i === dayIdx;
              const past = i < dayIdx;
              return (
                <span
                  key={i}
                  className={`w-6 h-6 rounded-lg text-[10px] font-extrabold flex items-center justify-center border ${
                    active
                      ? 'bg-amber-400 border-slate-900 text-slate-950'
                      : past
                      ? 'bg-emerald-100 dark:bg-emerald-950/60 border-emerald-300 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400'
                  }`}
                >
                  {d}
                </span>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
