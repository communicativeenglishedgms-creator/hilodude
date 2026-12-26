import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  Coffee,
  Flame,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { useAppStore } from '@/src/store/useAppStore';
import { getRankForLevel } from '@/src/constants/progression';
import { getWordForDate } from '@/src/constants/wordBank';
import { todayISO, xpIntoLevel } from '@/src/utils/helpers';

export const DAILY_QUEST_KEY = 'hilodude_daily_quests_v3';
export const STREAK_FREEZE_KEY = 'hilodude_streak_freezes_v3';
export const WEEKLY_FREEZE_KEY = 'hilodude_weekly_freeze_week_v1';
export const REMINDER_PREF_KEY = 'hilodude_friendly_reminder_v1';
const SESSION_START_TS = Date.now();

const SURPRISE_TOPICS = [
  'Describe your favorite breakfast in 2 sentences!',
  'If your buddy could fly, where would you visit?',
  'Tell me one kind thing you saw this week.',
  'What is the funniest sound an animal makes?',
  'If you invented a toy, what would it do?',
  'Name 3 things that are bright blue near you!',
  'What makes a rainy day cozy and fun?',
  'Teach me one cool word from your favorite story.',
  'Describe your dream treehouse or study desk.',
  'What game do you love playing with friends?',
  'If you were a chef for a day, what would you cook?',
  'Tell a 2-sentence adventure about a friendly robot.',
];

interface QuestState {
  date: string;
  claimedSticker: boolean;
  surpriseDone: boolean;
  typingDone: boolean;
}

function getIsoWeekKey(): string {
  const d = new Date();
  const oneJan = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - oneJan.getTime()) / 86400000 + oneJan.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${week}`;
}

function loadQuestState(today: string): QuestState {
  try {
    const raw = localStorage.getItem(DAILY_QUEST_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<QuestState & { claimedChest?: boolean }>;
      if (p.date === today) {
        return {
          date: today,
          claimedSticker: Boolean(p.claimedSticker ?? p.claimedChest),
          surpriseDone: Boolean(p.surpriseDone),
          typingDone: Boolean(p.typingDone),
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { date: today, claimedSticker: false, surpriseDone: false, typingDone: false };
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

export function markTypingQuestDone(): void {
  const today = todayISO();
  const s = loadQuestState(today);
  if (!s.typingDone) {
    s.typingDone = true;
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

function ensureWeeklyFreezeShield(): void {
  try {
    const wk = getIsoWeekKey();
    if (localStorage.getItem(WEEKLY_FREEZE_KEY) !== wk) {
      if (getStreakFreezes() < 1) addStreakFreeze(1);
      localStorage.setItem(WEEKLY_FREEZE_KEY, wk);
    }
  } catch {
    // ignore storage errors
  }
}

interface TodaysMissionCardProps {
  onOpenSurprise: (tab?: 'box' | 'twister' | 'story' | 'boss' | 'duel') => void;
}

export function TodaysMissionCard({ onOpenSurprise }: TodaysMissionCardProps) {
  const { user, learnedWords, reports, attempts, pushToast, setRoute } = useAppStore();
  const today = todayISO();
  const tomorrowKey = todayISO(1);
  const [questState, setQuestState] = useState<QuestState>(() => {
    ensureWeeklyFreezeShield();
    return loadQuestState(today);
  });
  const [showBreak, setShowBreak] = useState(false);
  const [welcomeDismissed, setWelcomeDismissed] = useState(false);
  const [reminderOn, setReminderOn] = useState<boolean>(() => {
    try {
      return localStorage.getItem(REMINDER_PREF_KEY) !== 'off';
    } catch {
      return true;
    }
  });

  // Gentle 30-minute wellbeing break reminder (no guilt, switchable)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (Date.now() - SESSION_START_TS >= 30 * 60 * 1000) {
        setShowBreak(true);
      }
    }, 60 * 1000);
    return () => window.clearInterval(id);
  }, []);

  const wordLearned = learnedWords.some((w) => w.dateKey === today);
  const speakingDone = reports.some((r) => r.createdAt.startsWith(today));
  const typingDone = questState.typingDone;
  const quizDone = attempts.some((a) => a.completedAt.startsWith(today));

  const quests = [
    { id: 'word', label: '1 Word', sub: 'Word of the Day', done: wordLearned, action: () => setRoute('learn') },
    { id: 'speak', label: '1 Speaking Task', sub: 'Short talk', done: speakingDone, action: () => setRoute('interview') },
    { id: 'type', label: '1 Typing Line', sub: 'Movie clip line', done: typingDone, action: () => setRoute('scene-typing') },
    { id: 'quiz', label: '1 Quick Quiz', sub: 'Fast practice', done: quizDone, action: () => setRoute('practice') },
  ];
  const doneCount = quests.filter((q) => q.done).length;
  const pct = Math.round((doneCount / quests.length) * 100);

  // Surprise topic of the day (deterministic, zero AI)
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
  const surpriseTopic = SURPRISE_TOPICS[dayOfYear % SURPRISE_TOPICS.length];

  // Calm level progress info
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

  // Weekly goal count (friendly, non-shaming)
  const weekStart = todayISO(-6);
  const weekDaysActive = new Set(
    [
      ...reports.map((r) => r.createdAt.slice(0, 10)),
      ...attempts.map((a) => a.completedAt.slice(0, 10)),
      ...learnedWords.map((w) => w.dateKey),
    ].filter((d) => d >= weekStart)
  ).size;
  const weeklyTarget = Math.max(1, user?.weeklyGoal || 3);

  function claimWelcomeFreeze() {
    addStreakFreeze(1);
    setWelcomeDismissed(true);
    pushToast('Welcome back! You got 1 free Streak Freeze shield.', 'success');
  }

  function claimDailySticker() {
    if (doneCount < 4 || questState.claimedSticker) return;
    const next = { ...questState, claimedSticker: true };
    setQuestState(next);
    saveQuestState(next);
    pushToast('Awesome 5-minute mission! You unlocked today’s Buddy Star sticker.', 'success');
    onOpenSurprise('story');
  }

  function toggleReminder() {
    const next = !reminderOn;
    setReminderOn(next);
    try {
      localStorage.setItem(REMINDER_PREF_KEY, next ? 'on' : 'off');
    } catch {
      // ignore
    }
    pushToast(
      next ? 'Friendly daily reminder turned ON.' : 'Friendly daily reminder turned OFF. Learn anytime!',
      'info'
    );
  }

  const dayIdx = new Date().getDay();
  const calendarDays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const shields = getStreakFreezes();

  return (
    <div className="space-y-4">
      {showBreak && (
        <div className="rounded-2xl bg-sky-50 dark:bg-sky-950/50 border-2 border-sky-400 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Coffee className="w-5 h-5 text-sky-600 shrink-0" />
            <p className="text-sm font-semibold text-sky-950 dark:text-sky-100">
              Time for a little stretch! Rest your eyes and drink some water.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowBreak(false)}
            className="text-xs font-bold text-sky-700 dark:text-sky-300 underline shrink-0 cursor-pointer"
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
                No rush at all. Every fresh start counts — grab a free Streak Freeze shield!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={claimWelcomeFreeze}
            className="pop-btn px-4 py-2 rounded-xl bg-emerald-600 text-white font-extrabold text-xs shrink-0 cursor-pointer"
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
                {doneCount}/4
              </span>
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                5-Minute Daily Mission
              </p>
              <h2 className="font-display font-bold text-xl leading-tight">
                {doneCount === 4 ? 'Daily mission complete!' : `${4 - doneCount} tiny step${4 - doneCount === 1 ? '' : 's'} left`}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2 mt-0.5">
                <span className="inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  Weekly goal: {Math.min(weekDaysActive, weeklyTarget)}/{weeklyTarget} days
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  {shields} weekly freeze{shields === 1 ? '' : 's'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleReminder}
              aria-pressed={reminderOn}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              title="Toggle friendly daily reminder"
            >
              {reminderOn ? <Bell className="w-3.5 h-3.5 text-emerald-600" /> : <BellOff className="w-3.5 h-3.5 text-slate-400" />}
              {reminderOn ? 'Reminder on' : 'Reminder off'}
            </button>

            <button
              type="button"
              onClick={doneCount === 4 && !questState.claimedSticker ? claimDailySticker : () => onOpenSurprise('story')}
              className={`pop-btn inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold shrink-0 cursor-pointer ${
                doneCount === 4 && !questState.claimedSticker
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-indigo-600 text-white'
              }`}
            >
              <Star className="w-4 h-4" />
              {doneCount === 4 && !questState.claimedSticker ? 'Collect Star Sticker' : 'Buddy Story & Outfits'}
            </button>
          </div>
        </div>

        {/* 4 Bite-Sized Daily Steps (tap any step to jump straight there) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {quests.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={q.action}
              className={`text-left px-3.5 py-3 rounded-2xl border text-xs font-bold flex items-center gap-2.5 transition-colors cursor-pointer ${
                q.done
                  ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                  : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
              }`}
            >
              <CheckCircle2 className={`w-4 h-4 shrink-0 ${q.done ? 'text-emerald-600' : 'text-slate-300 dark:text-slate-600'}`} />
              <div className="min-w-0">
                <p className="font-extrabold leading-tight truncate">{q.label}</p>
                <p className="text-[11px] font-medium opacity-75 truncate">{q.sub}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Surprise Topic of the Day (friendly, zero pressure) */}
        <div className="rounded-2xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/60 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs sm:text-sm">
            <span className="font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300 mr-2 text-[11px]">
              Topic of the day
            </span>
            <span className="font-semibold text-slate-800 dark:text-slate-100">{surpriseTopic}</span>
          </div>
          <button
            type="button"
            onClick={() => setRoute('interview')}
            className="text-xs font-extrabold text-indigo-700 dark:text-indigo-300 hover:underline shrink-0 cursor-pointer"
          >
            Say it out loud →
          </button>
        </div>

        {/* Calm Progress Chips + 7-Day Strip */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
              <Sparkles className="w-3 h-3" /> {xpRemaining} XP to {nextRank.title}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
              Next word starts with {tomorrowWord.word[0].toUpperCase()}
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
