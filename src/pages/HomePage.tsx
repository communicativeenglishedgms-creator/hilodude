import { lazy, Suspense, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Clapperboard, Flame, Gift, Languages, MessageSquareHeart, Mic, Play, Sparkles, Store, TrendingUp, Wrench } from 'lucide-react';
import { useAppStore } from '@/src/store/useAppStore';
import { BUDDIES } from '@/src/constants/config';
import { getBuddyLine } from '@/src/constants/buddyLines';
import { BuddyAvatar } from '@/src/components/Avatar/BuddyAvatar';
import { RankEmblem } from '@/src/components/Progression/RankEmblem';
import { WordOfTheDayCard } from '@/src/components/WordOfTheDay/WordOfTheDayCard';
import { TodaysMissionCard } from '@/src/components/Eagerness/TodaysMissionCard';
import { ReadAloudButton } from '@/src/components/Common/ReadAloudButton';
import type { ArcadeTab } from '@/src/components/Surprise/SurpriseArcadeModal';
import { getRankForLevel } from '@/src/constants/progression';
import { formatInterviewLabel, formatRelativeDate, todayISO, xpIntoLevel } from '@/src/utils/helpers';
import { DataService } from '@/src/services/DataService';

const SurpriseArcadeModal = lazy(() => import('@/src/components/Surprise/SurpriseArcadeModal'));

export function HomePage() {
  const {
    user,
    reports,
    attempts,
    resumableInterview,
    notes,
    settings,
    prefs,
    setRoute,
    setActiveSetup,
    markNoteReadLocal,
  } = useAppStore();

  const [tapLine, setTapLine] = useState<string>('');
  const [arcadeTab, setArcadeTab] = useState<ArcadeTab | null>(null);
  const defaultGreeting = useMemo(() => {
    if (!user) return '';
    const hour = new Date().getHours();
    const sit = hour >= 21 || hour < 5 ? 'night' : user.streak >= 3 ? 'streak' : 'greeting';
    return getBuddyLine(user.buddyId, sit, user.displayName);
  }, [user?.buddyId, user?.displayName, user?.streak]);

  if (!user) return null;

  const isKids = user.level === 'junior';
  const buddy = BUDDIES[user.buddyId] || BUDDIES.balu;
  const xpInfo = xpIntoLevel(user.xp);
  const latestScore = reports[0]?.overallScore ?? null;
  const today = todayISO();
  const dailyDone = attempts.some((a) => a.isDaily && a.completedAt.startsWith(today));
  const weekStart = todayISO(-6);
  const weeklySessions = reports.filter((r) => r.createdAt.slice(0, 10) >= weekStart).length;
  const weeklyPct = Math.min(100, Math.round((weeklySessions / Math.max(1, user.weeklyGoal)) * 100));

  function resumeNow() {
    if (!resumableInterview) return;
    setActiveSetup({
      topicType: resumableInterview.topicType,
      subject: (resumableInterview.subject || undefined) as never,
      questionLimit: resumableInterview.questionLimit,
      cameraEnabled: false,
      audioOnly: true,
      typedMode: false,
      judgeId: resumableInterview.judgeId,
      resumeInterview: resumableInterview,
    });
    setRoute('interview-live');
  }

  async function dismissNote(id: string) {
    markNoteReadLocal(id);
    try {
      await DataService.markNoteRead(id);
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-6">
      {/* 1. HUGE "Start Interview" + Child-Friendly Comic Buddy Hero */}
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-amber-300 via-pink-200 to-sky-300 dark:from-indigo-900 dark:via-purple-900 dark:to-slate-900 text-slate-900 dark:text-white p-7 sm:p-10 border-[3px] border-slate-900 shadow-[6px_6px_0_#0f172a]">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-4 text-center sm:text-left max-w-xl">
            <div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
                <p className="text-indigo-950 dark:text-indigo-200 text-sm font-extrabold">
                  {user.lastPracticeAt
                    ? `Welcome back, ${user.displayName}! Last practised ${formatRelativeDate(user.lastPracticeAt)}.`
                    : `Welcome to HILODUDE, ${user.displayName}!`}
                </p>
                <button
                  type="button"
                  onClick={() => setRoute('profile')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-white/75 dark:bg-white/15 border border-slate-900/20 hover:bg-white transition-colors"
                >
                  <RankEmblem levelNumber={user.levelNumber} size="xs" showTitle={false} />
                  <span className="text-xs font-bold text-slate-900 dark:text-white">Lv {user.levelNumber} · {getRankForLevel(user.levelNumber).title}</span>
                </button>
              </div>
              <h1 className="font-display font-bold text-3xl sm:text-4xl tracking-tight leading-tight text-slate-950 dark:text-white">
                {isKids ? 'Let’s practise talking today!' : 'Say hi to your next interview.'}
              </h1>
            </div>
            <p className="text-slate-800 dark:text-indigo-100/90 text-base sm:text-lg font-semibold">
              {buddy.name}: “{tapLine || defaultGreeting}”
            </p>
            <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-3">
              <button
                onClick={() => setRoute('interview')}
                className={`min-h-[52px] inline-flex items-center gap-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold border-2 border-slate-900 shadow-[4px_4px_0_#0f172a] transition-all active:translate-y-[2px] ${
                  isKids ? 'px-8 py-5 text-xl' : 'px-7 py-4 text-lg'
                }`}
              >
                <Mic className="w-6 h-6" />
                Start Interview
                <ArrowRight className="w-5 h-5" />
              </button>
              <ReadAloudButton
                text={`${isKids ? "Let's practise talking today!" : 'Say hi to your next interview.'} ${tapLine || defaultGreeting}`}
                label="Listen"
              />
            </div>
          </div>

          <div className="shrink-0">
            <BuddyAvatar
              buddyId={user.buddyId}
              emotion="happy"
              activity="idle"
              size="xl"
              accessory={String(prefs?.buddyAccessory || 'none')}
              customBuddies={settings.customBuddies}
              onTap={() => setTapLine(getBuddyLine(user.buddyId, 'tap', user.displayName))}
            />
          </div>
        </div>
      </section>

      {/* Today's Mission (Eagerness Layer) */}
      <TodaysMissionCard onOpenSurprise={(tab) => setArcadeTab(tab || 'box')} />

      {/* Word of the Day Compact Card */}
      <WordOfTheDayCard compact />

      {/* Scene Typing + Real-Life Talk + Tamil->English + Surprise Arcade Shortcuts */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setRoute('scene-typing')}
          className="pop-card text-left p-5 bg-gradient-to-br from-slate-900 to-indigo-950 text-white border-2 border-slate-900 flex items-center gap-4 cursor-pointer"
        >
          <span className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 border-2 border-slate-900 flex items-center justify-center shrink-0">
            <Clapperboard className="w-6 h-6" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">New Game</p>
            <h3 className="font-display font-bold text-xl leading-tight">Scene Typing</h3>
            <p className="text-xs text-slate-300 truncate">Listen, auto-pause &amp; type every line</p>
          </div>
          <ArrowRight className="w-5 h-5 text-amber-300 shrink-0" />
        </button>
        <button
          type="button"
          data-tour="real-life-talk"
          onClick={() => setRoute('interview')}
          className="pop-card text-left p-5 bg-gradient-to-br from-orange-50 to-teal-50 dark:from-orange-950/35 dark:to-teal-950/35 flex items-center gap-4"
        >
          <span className="w-12 h-12 rounded-2xl bg-orange-500 text-white border-2 border-slate-900 flex items-center justify-center shrink-0">
            <Store className="w-6 h-6" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-orange-700 dark:text-orange-300">Real-Life Talk</p>
            <h3 className="font-display font-bold text-xl leading-tight">20 Everyday Places</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 truncate">Mall, Railway, Classroom, Job Interview &amp; more</p>
          </div>
          <ArrowRight className="w-5 h-5 text-orange-600 shrink-0" />
        </button>

        <button
          type="button"
          data-tour="tamil-zone"
          onClick={() => setRoute('tamil-zone')}
          className="pop-card text-left p-5 bg-gradient-to-br from-amber-50 via-pink-50 to-sky-50 dark:from-amber-950/35 dark:via-pink-950/30 dark:to-sky-950/35 flex items-center gap-4"
        >
          <span className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 border-2 border-slate-900 flex items-center justify-center shrink-0">
            <Languages className="w-6 h-6" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-pink-700 dark:text-pink-300">Separate Space</p>
            <h3 className="font-display font-bold text-xl leading-tight">Learn English via Tamil</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 truncate">Optional Tamil-to-English phrases, audio &amp; quiz</p>
          </div>
          <ArrowRight className="w-5 h-5 text-pink-600 shrink-0" />
        </button>

        <button
          type="button"
          data-tour="games"
          onClick={() => setArcadeTab('box')}
          className="pop-card text-left p-5 bg-gradient-to-br from-violet-50 to-amber-50 dark:from-violet-950/35 dark:to-amber-950/35 flex items-center gap-4"
        >
          <span className="w-12 h-12 rounded-2xl bg-violet-600 text-amber-200 border-2 border-slate-900 flex items-center justify-center shrink-0">
            <Gift className="w-6 h-6" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">Surprise Arcade</p>
            <h3 className="font-display font-bold text-xl leading-tight">Box, Twisters &amp; Duels</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 truncate">5 fun games · 100% free rewards</p>
          </div>
          <ArrowRight className="w-5 h-5 text-violet-600 shrink-0" />
        </button>
      </section>

      {/* Teacher Encouragement Notes (if any) */}
      {notes.map((n) => (
        <div
          key={n.id}
          className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 p-4 flex items-start justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <MessageSquareHeart className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">{n.fromName}</p>
              <p className="text-sm sm:text-base text-slate-800 dark:text-slate-100 mt-0.5">{n.message}</p>
            </div>
          </div>
          <button
            onClick={() => void dismissNote(n.id)}
            className="text-xs font-bold text-amber-700 dark:text-amber-300 hover:underline shrink-0"
          >
            Got it
          </button>
        </div>
      ))}

      {/* 2. "Continue where you left off" */}
      {resumableInterview && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-indigo-200 dark:border-indigo-800 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Play className="w-6 h-6 fill-current" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Continue where you left off
              </p>
              <h2 className="font-display font-bold text-xl">
                {formatInterviewLabel(resumableInterview.topicType, resumableInterview.subject)}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {resumableInterview.turns.length} answer{resumableInterview.turns.length === 1 ? '' : 's'} saved ·{' '}
                {resumableInterview.questionLimit ? `Limit: ${resumableInterview.questionLimit} questions` : 'Unlimited mode'}
              </p>
            </div>
          </div>
          <button
            onClick={resumeNow}
            className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition-colors"
          >
            Resume Interview
          </button>
        </section>
      )}

      {/* 3. Daily Quiz Card */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          onClick={() => setRoute('practice')}
          className="text-left rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm hover:border-teal-400 dark:hover:border-teal-500 transition-all group"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <BookOpen className="w-6 h-6" />
            </div>
            <span className={`text-xs font-bold px-2.5 py-1 rounded-xl ${dailyDone ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'}`}>
              {dailyDone ? 'Completed today' : '10 questions · +40 XP'}
            </span>
          </div>
          <h2 className="font-display font-bold text-2xl mt-4 mb-1 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
            Daily Quiz
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Hand-written exam questions tuned to sharpen your weak spots.
          </p>
        </button>

        <button
          onClick={() => setRoute('grammar-fix')}
          className="text-left rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm hover:border-amber-400 dark:hover:border-amber-500 transition-all group"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Wrench className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              Guided drill
            </span>
          </div>
          <h2 className="font-display font-bold text-2xl mt-4 mb-1 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
            Fix My Mistakes
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Interactive grammar repair built directly from your own past answers.
          </p>
        </button>
      </section>

      {/* 4. Progress Strip */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            Your Progress
          </h2>
          <button
            onClick={() => setRoute('progress')}
            className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            View full dashboard
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="space-y-1.5">
            <div className="flex justify-between text-sm font-semibold">
              <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-500" /> Level {user.levelNumber} XP
              </span>
              <span className="font-mono-num">{xpInfo.current}/{xpInfo.needed}</span>
            </div>
            <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-indigo-600 rounded-full transition-all duration-500" style={{ width: `${xpInfo.pct}%` }} />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-sm font-semibold">
              <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-500" /> Weekly Goal
              </span>
              <span className="font-mono-num">{weeklySessions}/{user.weeklyGoal}</span>
            </div>
            <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-amber-500 rounded-full transition-all duration-500" style={{ width: `${weeklyPct}%` }} />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-sm font-semibold">
              <span className="text-slate-600 dark:text-slate-400">Readiness Score</span>
              <span className="font-mono-num">{latestScore !== null ? `${latestScore}/100` : 'No report yet'}</span>
            </div>
            <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-teal-600 rounded-full transition-all duration-500" style={{ width: `${latestScore ?? 0}%` }} />
            </div>
          </div>
        </div>
      </section>

      {arcadeTab && (
        <Suspense fallback={null}>
          <SurpriseArcadeModal initialTab={arcadeTab} onClose={() => setArcadeTab(null)} />
        </Suspense>
      )}
    </div>
  );
}
