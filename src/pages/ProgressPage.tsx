import { useState } from 'react';
import {
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, Flame, Mic, Printer, Share2, Sparkles, TrendingUp } from 'lucide-react';
import { useAppStore } from '@/src/store/useAppStore';
import { BADGES } from '@/src/constants/badges';
import { GRAMMAR_TOPICS } from '@/src/constants/config';
import { BadgeArtwork } from '@/src/components/Badges/BadgeArtwork';
import { RankEmblem } from '@/src/components/Progression/RankEmblem';
import { formatInterviewLabel, formatShortDate, todayISO, xpIntoLevel } from '@/src/utils/helpers';
import { GRAMMAR_LESSONS } from '@/src/constants/grammarLessons';
import { PLATFORM_BADGES, getTopWeakTopics, loadLearningStats } from '@/src/utils/learningStats';
import { SkillGarden } from '@/src/components/Progress/SkillGarden';
import { SkillMapSvg, type SkillNode } from '@/src/components/Progress/SkillMapSvg';
import { LearningHubExtras } from '@/src/components/Progress/LearningHubExtras';

export function ProgressPage() {
  const { user, reports, attempts, grammarProgress, setActiveReport, setRoute } = useAppStore();
  if (!user) return null;

  const xpInfo = xpIntoLevel(user.xp);
  const latest = reports[0];
  const previous = reports[1];
  const readiness = latest?.overallScore ?? 0;
  const learnStats = loadLearningStats();
  const learnAccuracy = learnStats.totalAnswers > 0 ? Math.round((learnStats.correctAnswers / learnStats.totalAnswers) * 100) : 0;
  const weakLearnTopics = getTopWeakTopics(learnStats, 3);
  const completedLessons = learnStats.completedLessons.length;
  const totalLessons = GRAMMAR_LESSONS.length;
  const learnPct = Math.round((completedLessons / Math.max(1, totalLessons)) * 100);
  const totalMins = Math.max(0, learnStats.totalMinutes);

  const [goalOverride, setGoalOverride] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem('hilodude_weekly_goal_v1'));
      if (Number.isFinite(saved) && saved >= 1 && saved <= 21) return Math.round(saved);
    } catch {
      // ignore storage errors
    }
    return user.weeklyGoal || 3;
  });
  const weekStart = todayISO(-6);
  const weekSessions = reports.filter((r) => r.createdAt.slice(0, 10) >= weekStart).length;
  const weekPct = Math.min(100, Math.round((weekSessions / Math.max(1, goalOverride)) * 100));

  const trendData = [...reports]
    .reverse()
    .slice(-12)
    .map((r) => ({ date: formatShortDate(r.createdAt), score: r.overallScore }));

  const hasScoredValue = (val: number | null | undefined) =>
    typeof val === 'number' && Number.isFinite(val) && !(val === 0 && (latest?.avgAnswerWords || 0) === 0);

  const radarData = latest
    ? [
        { skill: 'Grammar', score: hasScoredValue(latest.scores.grammar) ? latest.scores.grammar : 0 },
        { skill: 'Vocab', score: hasScoredValue(latest.scores.vocabulary) ? latest.scores.vocabulary : 0 },
        { skill: 'Fluency', score: hasScoredValue(latest.scores.fluency) ? latest.scores.fluency : 0 },
        { skill: 'Clarity', score: hasScoredValue(latest.scores.clarity) ? latest.scores.clarity : 0 },
        { skill: 'Confidence', score: hasScoredValue(latest.scores.confidence) ? latest.scores.confidence : 0 },
        { skill: 'Depth', score: hasScoredValue(latest.scores.depth) ? latest.scores.depth : 0 },
      ]
    : [];

  const quizAvg = attempts.length
    ? Math.round(attempts.reduce((a, b) => a + b.accuracy, 0) / attempts.length)
    : 0;

  // Last 28 days streak heatmap
  const calendarDays = Array.from({ length: 28 }, (_, i) => {
    const key = todayISO(i - 27);
    return { key, active: user.activeDates.includes(key) };
  });

  const ringCirc = 2 * Math.PI * 36;
  const ringOffset = ringCirc - (weekPct / 100) * ringCirc;

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-start justify-between gap-4">
          <div>
            <h1 className="font-display font-bold text-[clamp(1.75rem,4vw,2.5rem)] leading-tight">Progress Dashboard</h1>
            <p className="text-[var(--nb-ink-soft)] mt-1">
              Every interview, quiz, and grammar fix is saved permanently to your account.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full sm:w-auto min-h-[48px] px-4 btn-secondary text-sm font-bold inline-flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>Print teacher report</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const inviteText = `HILO DUDE English practice progress for ${user.displayName}: ${user.streak || 0}-day streak, ${reports.length} interview reports, ${attempts.length} quizzes completed (average ${quizAvg}%). Practice site: https://hilo-dude.vercel.app/`;
                if (navigator.clipboard?.writeText) {
                  void navigator.clipboard.writeText(inviteText);
                }
              }}
              className="w-full sm:w-auto min-h-[48px] px-4 btn-primary text-sm font-bold inline-flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4 shrink-0" />
              <span>Copy teacher summary</span>
            </button>
          </div>
        </div>
      </div>

      {/* Top Progress Bars & Weekly Ring */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-slate-500 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-500" /> Level {user.levelNumber}
            </span>
            <RankEmblem levelNumber={user.levelNumber} size="xs" />
          </div>
          <div className="h-3.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full bg-indigo-600 rounded-full transition-all duration-700" style={{ width: `${xpInfo.pct}%` }} />
          </div>
          <p className="text-xs text-slate-500 font-mono-num">
            {xpInfo.isMax ? 'Max level reached!' : `${xpInfo.toNext.toLocaleString()} XP to next level`}
          </p>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex items-center justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-sm font-bold text-slate-500">Weekly Goal</p>
            <p className="font-display font-bold text-3xl font-mono-num">
              {weekSessions} / {goalOverride}
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Target per week:</span>
              <button
                type="button"
                aria-label="Decrease weekly goal"
                onClick={() => {
                  const next = Math.max(1, goalOverride - 1);
                  setGoalOverride(next);
                  try { window.localStorage.setItem('hilodude_weekly_goal_v1', String(next)); } catch {}
                }}
                className="w-7 h-7 rounded-[4px] border border-[var(--hd-rule)] font-bold text-[var(--nb-ink)] cursor-pointer"
              >
                -
              </button>
              <button
                type="button"
                aria-label="Increase weekly goal"
                onClick={() => {
                  const next = Math.min(21, goalOverride + 1);
                  setGoalOverride(next);
                  try { window.localStorage.setItem('hilodude_weekly_goal_v1', String(next)); } catch {}
                }}
                className="w-7 h-7 rounded-[4px] border border-[var(--hd-rule)] font-bold text-[var(--nb-ink)] cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
          <svg viewBox="0 0 88 88" className="w-20 h-20 shrink-0 -rotate-90">
            <circle cx="44" cy="44" r="36" fill="none" stroke="currentColor" strokeWidth="9" className="text-slate-100 dark:text-slate-800" />
            <circle
              cx="44"
              cy="44"
              r="36"
              fill="none"
              stroke="#D9931E"
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={ringCirc}
              strokeDashoffset={ringOffset}
              className="transition-all duration-700"
            />
          </svg>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-500">Interview Readiness</span>
            <span className="font-mono-num text-sm font-bold text-teal-600 dark:text-teal-400">{readiness}/100</span>
          </div>
          <div className="h-3.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-indigo-500 to-teal-500 rounded-full transition-all duration-700" style={{ width: `${readiness}%` }} />
          </div>
          <p className="text-xs text-slate-500">Quiz average: <strong className="font-mono-num">{quizAvg}%</strong> ({attempts.length} quizzes)</p>
        </div>
      </div>

      {/* Bespoke Skill Map using strictly real saved data */}
      <SkillMapSvg
        nodes={([
          {
            id: 'grammar',
            label: 'Grammar',
            value: latest && hasScoredValue(latest.scores.grammar) ? Number(latest.scores.grammar) * 10 : null,
            detail: latest ? 'From latest interview' : 'No interview yet',
          },
          {
            id: 'vocabulary',
            label: 'Vocabulary',
            value: latest && hasScoredValue(latest.scores.vocabulary) ? Number(latest.scores.vocabulary) * 10 : null,
            detail: latest ? 'From latest interview' : 'No interview yet',
          },
          {
            id: 'fluency',
            label: 'Fluency',
            value: latest && hasScoredValue(latest.scores.fluency) ? Number(latest.scores.fluency) * 10 : null,
            detail: latest ? 'From latest interview' : 'No interview yet',
          },
          {
            id: 'clarity',
            label: 'Clarity',
            value: latest && hasScoredValue(latest.scores.clarity) ? Number(latest.scores.clarity) * 10 : null,
            detail: latest ? 'From latest interview' : 'No interview yet',
          },
          {
            id: 'lessons',
            label: 'Lessons',
            value: totalLessons > 0 && completedLessons > 0 ? learnPct : null,
            detail: `${completedLessons}/${totalLessons} completed`,
          },
          {
            id: 'quizzes',
            label: 'Daily Quizzes',
            value: attempts.length > 0 ? quizAvg : null,
            detail: `${attempts.length} saved quizzes`,
          },
        ] as SkillNode[])}
        nextStep={
          weakLearnTopics.length > 0
            ? `Review ${weakLearnTopics[0].topic} in Learning`
            : reports.length === 0
              ? 'Complete your first mock interview'
              : completedLessons < totalLessons
                ? 'Continue the next lesson on your bookshelf'
                : 'Retry weak interview questions for clarity'
        }
      />

      {/* Growing Skill Garden */}
      <SkillGarden reports={reports} />

      {/* Learn Hub Stats & 6 Platform Badges */}
      <section className="rounded-3xl bg-gradient-to-br from-[#0a1633] via-[#102554] to-[#1e3a8a] text-white p-6 shadow-lg space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-black uppercase tracking-widest text-sky-300">
              Interactive Learning Milestones
            </p>
            <h2 className="font-display font-bold text-2xl">
              {completedLessons} of {totalLessons} Lessons Completed ({learnPct}%)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setRoute('learn')}
            className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs shrink-0"
          >
            Open Learn Hub →
          </button>
        </div>

        <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-sky-400 to-amber-300 rounded-full transition-all duration-700" style={{ width: `${learnPct}%` }} />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            ['Total Points', String(learnStats.totalPoints)],
            ['Quiz Accuracy', `${learnAccuracy}%`],
            ['Time Spent', `${totalMins} min`],
            ['Weak Focus', weakLearnTopics.length > 0 ? weakLearnTopics[0].topic : 'None yet'],
          ].map(([lbl, val]) => (
            <div key={lbl} className="rounded-2xl bg-white/10 border border-white/15 p-3">
              <p className="text-[10px] font-black uppercase tracking-wider text-blue-200">{lbl}</p>
              <p className="font-display font-bold text-lg text-white truncate capitalize">{val}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {PLATFORM_BADGES.map((b) => {
            const unlocked = learnStats.unlockedBadges.includes(b.id);
            return (
              <div
                key={b.id}
                className={`rounded-2xl p-3 border text-center space-y-1.5 transition-all ${
                  unlocked
                    ? 'bg-amber-400/20 border-amber-300/70 text-white'
                    : 'bg-white/5 border-white/10 text-blue-200/70'
                }`}
              >
                <div className="flex justify-center">
                  <span
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: unlocked ? b.accent : 'rgba(255,255,255,0.12)' }}
                  >
                    <Award className="w-4 h-4 text-white" />
                  </span>
                </div>
                <p className="font-bold text-[11px] leading-tight">{b.title}</p>
                <p className="text-[9px] leading-tight opacity-80">{unlocked ? 'Unlocked' : b.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Empty state if brand new student */}
      {reports.length === 0 ? (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-4">
          <Mic className="w-10 h-10 mx-auto text-indigo-500" />
          <h2 className="font-display font-bold text-2xl">Your charts wake up after your first interview</h2>
          <p className="text-slate-500 dark:text-slate-400 max-w-md mx-auto text-sm">
            Zero dummy data here — every score, grammar bar, and trend line comes strictly from your real practice sessions.
          </p>
          <button
            onClick={() => setRoute('interview')}
            className="px-7 py-3.5 rounded-2xl bg-indigo-600 text-white font-bold"
          >
            Start First Interview
          </button>
        </section>
      ) : (
        <>
          {/* Trend + Radar */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
              <h2 className="font-display font-bold text-xl mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-indigo-600" /> Score Trend
              </h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData}>
                    <XAxis dataKey="date" stroke="#64748B" fontSize={12} />
                    <YAxis domain={[0, 100]} stroke="#64748B" fontSize={12} />
                    <Tooltip />
                    <Line type="monotone" dataKey="score" stroke="#4F46E5" strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
              <h2 className="font-display font-bold text-xl mb-4">Skill Profile</h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="skill" fontSize={12} />
                    <Radar name="Score" dataKey="score" stroke="#0D9488" fill="#0D9488" fillOpacity={0.35} />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Per-Skill Bars with Deltas */}
          {latest && (
            <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
              <h2 className="font-display font-bold text-xl mb-4">Latest Skills vs Previous</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(
                  [
                    ['Grammar', 'grammar'],
                    ['Vocabulary', 'vocabulary'],
                    ['Fluency', 'fluency'],
                    ['Clarity', 'clarity'],
                    ['Confidence', 'confidence'],
                    ['Depth', 'depth'],
                  ] as Array<[string, keyof typeof latest.scores]>
                ).map(([label, key]) => {
                  const rawCur = latest.scores[key];
                  const curValid = hasScoredValue(rawCur);
                  const cur = curValid ? Number(rawCur) : 0;
                  const rawPrev = previous ? previous.scores[key] : null;
                  const prevValid =
                    typeof rawPrev === 'number' &&
                    Number.isFinite(rawPrev) &&
                    !(rawPrev === 0 && (previous?.avgAnswerWords || 0) === 0);
                  const delta = curValid && prevValid ? Number((cur - Number(rawPrev)).toFixed(1)) : null;
                  return (
                    <div key={label} className="space-y-1">
                      <div className="flex justify-between text-sm font-semibold">
                        <span>{label}</span>
                        {curValid ? (
                          <span className="font-mono-num">
                            {cur}/10{' '}
                            {delta !== null && delta !== 0 && (
                              <span className={delta > 0 ? 'text-emerald-600 text-xs' : 'text-rose-600 text-xs'}>
                                ({delta > 0 ? `+${delta}` : delta})
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Not scored yet</span>
                        )}
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        {curValid && (
                          <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${Math.min(100, cur * 10)}%` }} />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      {/* Grammar Mastery & 28-day Streak Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-3">
          <h2 className="font-display font-bold text-xl">Grammar Mastery</h2>
          {GRAMMAR_TOPICS.map((t) => {
            const pct = grammarProgress.find((g) => g.topic === t.id)?.masteryPct || 0;
            return (
              <div key={t.id} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span>{t.label}</span>
                  <span className="font-mono-num">{pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-teal-500 rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </section>

        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-500" /> 28-Day Streak
            </h2>
            <span className="text-sm font-bold text-amber-600 dark:text-amber-400 font-mono-num">{user.streak} day{user.streak === 1 ? '' : 's'}</span>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {calendarDays.map((d) => (
              <div
                key={d.key}
                title={d.key}
                className={`aspect-square rounded-lg transition-colors ${
                  d.active ? 'bg-amber-500 shadow-sm' : 'bg-slate-100 dark:bg-slate-800'
                }`}
              />
            ))}
          </div>
        </section>
      </div>

      {/* Badges Shelf */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Award className="w-5 h-5 text-indigo-600" /> Badges Shelf ({user.badges.length}/{BADGES.length})
          </h2>
          <button
            onClick={() => setRoute('profile')}
            className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
          >
            View all on Profile →
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {BADGES.slice(0, 12).map((b) => {
            const earned = user.badges.includes(b.id);
            const hideSecret = Boolean(b.secret && !earned);
            return (
              <div
                key={b.id}
                className={`rounded-2xl p-3 border text-center flex flex-col items-center gap-1 transition-all ${
                  earned
                    ? 'border-amber-300 dark:border-amber-700 bg-amber-50/50 dark:bg-amber-950/25'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/20'
                }`}
              >
                <BadgeArtwork badge={b} earned={earned} size={52} />
                <p className="font-bold text-xs leading-tight">{hideSecret ? 'Secret Badge' : b.name}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Past Interview Reports */}
      {reports.length > 0 && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <h2 className="font-display font-bold text-xl mb-4">Interview History</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {reports.map((r) => (
              <button
                key={r.id}
                onClick={() => {
                  setActiveReport(r);
                  setRoute('report');
                }}
                className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 px-2 rounded-xl transition-colors"
              >
                <div>
                  <p className="font-semibold text-sm">
                    {r.goal} · {formatInterviewLabel(r.topicType, r.subject)}
                  </p>
                  <p className="text-xs text-slate-500">{formatShortDate(r.createdAt)}</p>
                </div>
                <span className="font-mono-num font-bold text-lg text-indigo-600 dark:text-indigo-400">
                  {r.overallScore}/100
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
      {/* Typing personal bests, Team challenge, Friendly word duel, Buddy story, Mistakes, Word notebook, Certificate & Parent View */}
      <LearningHubExtras />
    </div>
  );
}
