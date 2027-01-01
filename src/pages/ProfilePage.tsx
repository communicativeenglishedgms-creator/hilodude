import { useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Compass,
  Download,
  Flame,
  Lock,
  LogOut,
  Mic,
  Palette,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { BadgeCategory, BuddyId, InstituteGoal, StudentLevel } from '@/src/types';
import { useAppStore } from '@/src/store/useAppStore';
import { BADGES } from '@/src/constants/badges';
import {
  BUDDY_ACCESSORIES,
  PROFILE_BACKGROUNDS,
  getLevelPerksSummary,
  getNextRank,
  getRankForLevel,
  xpIntoLevel,
} from '@/src/constants/progression';
import { INSTITUTE_GOALS, LEVEL_META } from '@/src/constants/config';
import { BuddyAvatar } from '@/src/components/Avatar/BuddyAvatar';
import { OfflinePacksPanel } from '@/src/components/Common/OfflinePacksPanel';
import { BuddyCarousel } from '@/src/components/Avatar/BuddyCarousel';
import { BadgeArtwork } from '@/src/components/Badges/BadgeArtwork';
import { RankEmblem } from '@/src/components/Progression/RankEmblem';
import { DataService } from '@/src/services/DataService';
import { formatInterviewLabel, formatShortDate } from '@/src/utils/helpers';
import { getBuddyLine } from '@/src/constants/buddyLines';

const CATEGORY_TABS: Array<{ id: 'all' | BadgeCategory; label: string }> = [
  { id: 'all', label: 'All (44)' },
  { id: 'interview', label: 'Interview' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'words', label: 'Words' },
  { id: 'streak', label: 'Streak' },
  { id: 'grammar', label: 'Grammar' },
  { id: 'level', label: 'Level' },
  { id: 'secret', label: 'Secret' },
];

export function ProfilePage() {
  const {
    user,
    reports,
    attempts,
    learnedWords,
    savedWords,
    wordStreak,
    medals,
    prefs,
    settings,
    liteMode,
    toggleLiteMode,
    setUser,
    setPrefs,
    setActiveReport,
    setRoute,
    startTour,
    applyXpResult,
    pushToast,
    logout,
  } = useAppStore();

  const [category, setCategory] = useState<'all' | BadgeCategory>('all');
  const [showBuddyPicker, setShowBuddyPicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [buddyBubble, setBuddyBubble] = useState('');
  const tapCountRef = useRef(0);

  if (!user) return null;

  const isKids = user.level === 'junior';
  const xpInfo = xpIntoLevel(user.xp);
  const rank = getRankForLevel(user.levelNumber);
  const nextRank = getNextRank(user.levelNumber);
  const perks = getLevelPerksSummary(user.levelNumber);

  const selectedAccessory = String(prefs?.buddyAccessory || 'none');
  const selectedBgId = String(prefs?.profileBg || 'indigo_desk');
  const activeBg =
    PROFILE_BACKGROUNDS.find((b) => b.id === selectedBgId) || PROFILE_BACKGROUNDS[0];

  const earnedSet = useMemo(() => new Set(user.badges || []), [user.badges]);
  const visibleBadges = useMemo(
    () => (category === 'all' ? BADGES : BADGES.filter((b) => b.category === category)),
    [category]
  );

  const recentActivity = useMemo(() => {
    const items: Array<{ id: string; title: string; meta: string; date: string; score?: string; report?: (typeof reports)[number] }> = [];
    for (const r of reports.slice(0, 6)) {
      items.push({
        id: r.id,
        title: formatInterviewLabel(r.topicType, r.subject),
        meta: formatShortDate(r.createdAt),
        date: r.createdAt,
        score: `${r.overallScore}/100`,
        report: r,
      });
    }
    for (const a of attempts.slice(0, 6)) {
      items.push({
        id: a.id,
        title: a.quizTitle,
        meta: formatShortDate(a.completedAt),
        date: a.completedAt,
        score: `${a.score}/${a.total}`,
      });
    }
    return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  }, [reports, attempts]);

  async function saveProfile(patch: Partial<{ buddyId: BuddyId; level: StudentLevel; goal: InstituteGoal }>) {
    setSaving(true);
    try {
      const res = await DataService.updateProfile(patch);
      setUser(res.user);
      pushToast('Profile updated!', 'success');
    } catch {
      pushToast('Could not update profile right now.', 'warning');
    } finally {
      setSaving(false);
    }
  }

  async function savePref(patch: { buddyAccessory?: string; profileBg?: string }) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    try {
      await DataService.updatePrefs(next);
      pushToast('Style saved!', 'success');
    } catch {
      pushToast('Saved locally — will sync when online.', 'warning');
    }
  }

  function handleBuddyTap() {
    tapCountRef.current += 1;
    setBuddyBubble(getBuddyLine(user!.buddyId, 'tap', user!.displayName));
    // Playful secret badge easter egg for tapping your buddy 5 times on Profile!
    if (tapCountRef.current === 5 && !earnedSet.has('secret_buddy_fan')) {
      void DataService.unlockSecretBadge('secret_buddy_fan')
        .then((res) => {
          if (res.unlocked && res.user) {
            applyXpResult({ user: res.user, newBadges: res.newBadges });
          }
        })
        .catch(() => {});
    }
  }

  function handleDownloadShareCard() {
    if (!user) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Rich gradient background matching user's chosen backdrop
    const grad = ctx.createLinearGradient(0, 0, 1080, 600);
    grad.addColorStop(0, activeBg.accentHex);
    grad.addColorStop(0.55, '#1E293B');
    grad.addColorStop(1, '#0F172A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 600);

    // Subtle framed border
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 32, 1016, 536);

    // Brand mark
    ctx.fillStyle = '#FCD34D';
    ctx.font = 'bold 26px "Bricolage Grotesque", sans-serif';
    ctx.fillText('HILODUDE', 68, 92);
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('English Interview Practice Card', 218, 92);

    // Name & Rank
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 58px "Bricolage Grotesque", sans-serif';
    ctx.fillText(user.displayName, 68, 195);

    ctx.fillStyle = rank.accent;
    ctx.font = 'bold 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Level ${user.levelNumber} · ${rank.title}`, 68, 248);

    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'italic 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`"${rank.motto}"`, 68, 294);

    // XP Bar
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(68, 338, 600, 20);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(68, 338, Math.max(16, (600 * xpInfo.pct) / 100), 20);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '600 19px monospace';
    ctx.fillText(`${user.xp.toLocaleString()} XP  •  ${xpInfo.pct}% to Lv ${Math.min(60, user.levelNumber + 1)}`, 68, 388);

    // Stats strip
    const stats = [
      ['INTERVIEWS', String(reports.length)],
      ['BADGES', `${user.badges.length}/${BADGES.length}`],
      ['STREAK', `${user.streak}d`],
      ['WORDS', String(learnedWords.length)],
    ];
    stats.forEach(([label, val], idx) => {
      const sx = 68 + idx * 238;
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.fillRect(sx, 430, 214, 96);
      ctx.fillStyle = 'rgba(255,255,255,0.62)';
      ctx.font = 'bold 15px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(label, sx + 22, 464);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px "Bricolage Grotesque", sans-serif';
      ctx.fillText(val, sx + 22, 506);
    });

    const link = document.createElement('a');
    link.download = `hilodude-${user.displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-card.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    pushToast('Progress card downloaded!', 'success');
  }

  return (
    <div className="space-y-6">
      {/* Hero Banner with chosen unlockable backdrop */}
      <section className={`rounded-[32px] bg-gradient-to-br ${activeBg.className} text-white p-6 sm:p-9 shadow-xl`}>
        <div className="flex flex-col md:flex-row items-center gap-6 justify-between">
          <div className="flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left">
            <div className="relative flex flex-col items-center">
              <div className="rounded-full p-2 bg-white/15 backdrop-blur-sm border border-white/25">
                <BuddyAvatar
                  buddyId={user.buddyId}
                  emotion="happy"
                  size="xl"
                  accessory={selectedAccessory}
                  customBuddies={settings.customBuddies}
                  onTap={handleBuddyTap}
                />
              </div>
              {buddyBubble && (
                <div className="mt-2 max-w-[210px] text-xs font-medium bg-black/55 backdrop-blur-sm border border-white/15 px-3 py-1.5 rounded-xl">
                  {buddyBubble}
                </div>
              )}
            </div>

            <div className="space-y-2 max-w-lg">
              <h1 className="font-display font-bold text-3xl sm:text-4xl leading-tight">
                {user.displayName}
              </h1>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/18 text-white text-xs sm:text-sm font-bold">
                  <RankEmblem levelNumber={user.levelNumber} size="sm" showTitle={false} />
                  Lv {user.levelNumber} · {rank.title}
                </span>
                <span className="text-xs font-semibold text-white/80">
                  {LEVEL_META[user.level].label} · {user.goal}
                </span>
              </div>
              <p className="text-sm text-white/80 italic">“{rank.motto}”</p>

              {/* Level XP bar */}
              <div className="pt-2 space-y-1.5">
                <div className="flex justify-between text-xs font-semibold text-white/90">
                  <span className="font-mono-num">{user.xp.toLocaleString()} XP total</span>
                  <span className="font-mono-num">
                    {xpInfo.isMax
                      ? 'Max Level Reached!'
                      : `${xpInfo.toNext.toLocaleString()} XP to Level ${user.levelNumber + 1}`}
                  </span>
                </div>
                <div className="h-3 rounded-full bg-white/20 overflow-hidden">
                  <div
                    className="h-full bg-amber-300 rounded-full transition-all duration-700"
                    style={{ width: `${xpInfo.pct}%` }}
                  />
                </div>
                {nextRank && (
                  <p className="text-[11px] text-white/70">
                    Next rank title: <strong>{nextRank.title}</strong> at Level {nextRank.minLevel}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap justify-center md:flex-col gap-2.5 shrink-0">
            <button
              onClick={handleDownloadShareCard}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-white text-slate-900 hover:bg-slate-100 text-sm font-bold shadow-lg whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Share my progress card
            </button>
            <button
              onClick={() => setShowBuddyPicker((v) => !v)}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-sm font-bold whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              {showBuddyPicker ? 'Close Buddy Picker' : 'Switch Buddy'}
            </button>
            <button
              type="button"
              onClick={() => {
                setRoute('home');
                window.setTimeout(() => startTour(), 120);
              }}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-amber-300 hover:bg-amber-200 text-slate-950 text-sm font-extrabold whitespace-nowrap shadow-md"
            >
              <Compass className="w-4 h-4" />
              Show tour again
            </button>
            <button
              type="button"
              onClick={toggleLiteMode}
              aria-pressed={liteMode}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-sm font-bold whitespace-nowrap"
            >
              Lite Mode: {liteMode ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => void logout()}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-2xl text-rose-100 hover:bg-rose-500/30 text-xs font-semibold whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </section>

      {/* Expandable Swipeable Buddy Picker */}
      {showBuddyPicker && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <BuddyCarousel
            selectedId={user.buddyId}
            accessory={selectedAccessory}
            customBuddies={settings.customBuddies}
            onSelect={(id) => void saveProfile({ buddyId: id })}
          />
        </section>
      )}

      {/* Key Stats Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Interviews', value: reports.length, icon: Mic, color: 'text-indigo-600 dark:text-indigo-400' },
          { label: 'Badges Earned', value: `${user.badges.length}/${BADGES.length}`, icon: Award, color: 'text-amber-600 dark:text-amber-400' },
          { label: 'Day Streak', value: user.streak, icon: Flame, color: 'text-orange-600 dark:text-orange-400' },
          { label: 'Words Learned', value: `${learnedWords.length} (${savedWords.length} saved)`, icon: BookOpen, color: 'text-teal-600 dark:text-teal-400' },
        ].map((st) => {
          const Icon = st.icon;
          return (
            <div key={st.label} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                <span>{st.label}</span>
                <Icon className={`w-4 h-4 ${st.color}`} />
              </div>
              <p className="font-display font-bold text-2xl font-mono-num mt-1">{st.value}</p>
            </div>
          );
        })}
      </section>

      {/* Customization & Perks Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Outfits & Profile Backdrops */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Palette className="w-5 h-5 text-indigo-600" /> Buddy Outfit & Backdrop
          </h2>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Buddy Accessories</p>
            <div className="flex flex-wrap gap-2">
              {BUDDY_ACCESSORIES.map((acc) => {
                const unlocked = user.levelNumber >= acc.minLevel;
                const active = selectedAccessory === acc.id;
                return (
                  <button
                    key={acc.id}
                    disabled={!unlocked}
                    onClick={() => void savePref({ buddyAccessory: acc.id })}
                    title={acc.hint}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : unlocked
                          ? 'border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                          : 'border-slate-200 dark:border-slate-800 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    {!unlocked && <Lock className="w-3 h-3" />}
                    {acc.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Profile Backdrops</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PROFILE_BACKGROUNDS.map((bg) => {
                const unlocked = user.levelNumber >= bg.minLevel;
                const active = selectedBgId === bg.id;
                return (
                  <button
                    key={bg.id}
                    disabled={!unlocked}
                    onClick={() => void savePref({ profileBg: bg.id })}
                    className={`relative h-14 rounded-xl bg-gradient-to-br ${bg.className} p-2 text-left text-white text-[11px] font-bold flex items-end border-2 transition-all ${
                      active ? 'border-amber-300 scale-[1.02]' : 'border-transparent'
                    } ${!unlocked ? 'opacity-45 cursor-not-allowed' : ''}`}
                  >
                    <span className="flex items-center gap-1 drop-shadow">
                      {!unlocked && <Lock className="w-3 h-3" />}
                      {bg.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Active Perks + Level/Goal Quick Switch */}
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
          <div>
            <h2 className="font-display font-bold text-xl mb-3">Your Rank Perks</h2>
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              {perks.map((p, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>{p}</span>
                </li>
              ))}
              <li className="flex items-start gap-2">
                <Flame className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                <span>Word of the Day streak: <strong className="font-mono-num">{wordStreak}</strong> days</span>
              </li>
            </ul>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Learning Level</p>
              <div className="grid grid-cols-3 gap-2">
                {(['junior', 'school', 'college'] as StudentLevel[]).map((lv) => (
                  <button
                    key={lv}
                    disabled={saving}
                    onClick={() => void saveProfile({ level: lv })}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors ${
                      user.level === lv
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {LEVEL_META[lv].shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Target Goal</p>
              <div className="flex flex-wrap gap-1.5">
                {INSTITUTE_GOALS.map((g) => (
                  <button
                    key={g.id}
                    disabled={saving}
                    onClick={() => void saveProfile({ goal: g.id })}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                      user.goal === g.id
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Trophy Shelf — Weekly / Monthly Medals */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
        <h2 className="font-display font-bold text-xl flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-500" /> Trophy Shelf
        </h2>
        {medals.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Finish interviews and quizzes each week to earn Top 3 & Most Improved medals here!
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {medals.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-amber-200/80 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/25 p-4 flex items-center gap-3"
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold text-sm ${
                    m.kind === 'most_improved'
                      ? 'bg-emerald-500 text-white'
                      : m.rank === 1
                        ? 'bg-amber-400 text-amber-950'
                        : m.rank === 2
                          ? 'bg-slate-300 text-slate-900'
                          : 'bg-orange-400 text-orange-950'
                  }`}
                >
                  <Trophy className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm truncate">{m.title}</p>
                  <p className="text-xs text-slate-500 font-mono-num">{m.period}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Full 44-Badge Collection with Category Filters */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Award className="w-5 h-5 text-indigo-600" />
            Badge Collection
            <span className="text-sm font-mono-num font-semibold text-slate-400">
              ({user.badges.length}/{BADGES.length})
            </span>
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setCategory(t.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  category === t.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {visibleBadges.map((b) => {
            const earned = earnedSet.has(b.id);
            const hideSecret = Boolean(b.secret && !earned);
            return (
              <div
                key={b.id}
                className={`rounded-2xl p-3.5 border text-center flex flex-col items-center gap-1.5 transition-all ${
                  earned
                    ? 'border-amber-300/90 dark:border-amber-700/80 bg-amber-50/40 dark:bg-amber-950/20 shadow-sm'
                    : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20'
                }`}
              >
                <BadgeArtwork badge={b} earned={earned} size={60} />
                <p className="font-bold text-xs leading-tight mt-0.5">
                  {hideSecret ? 'Secret Badge' : b.name}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug line-clamp-2">
                  {earned
                    ? isKids
                      ? b.kidsDescription
                      : b.description
                    : hideSecret
                      ? 'Keep practicing to discover!'
                      : b.hint}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Offline packs, video quality & install app */}
      <OfflinePacksPanel />

      {/* Recent Activity Feed */}
      {recentActivity.length > 0 && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6">
          <h2 className="font-display font-bold text-xl mb-3">Recent Activity</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentActivity.map((item) => (
              <button
                key={item.id}
                disabled={!item.report}
                onClick={() => {
                  if (item.report) {
                    setActiveReport(item.report);
                    setRoute('report');
                  }
                }}
                className={`w-full py-3 flex items-center justify-between gap-4 text-left px-2 rounded-xl transition-colors ${
                  item.report ? 'hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer' : 'cursor-default'
                }`}
              >
                <div>
                  <p className="font-semibold text-sm">{item.title}</p>
                  <p className="text-xs text-slate-500">{item.meta}</p>
                </div>
                {item.score && (
                  <span className="font-mono-num font-bold text-sm text-indigo-600 dark:text-indigo-400">
                    {item.score}
                  </span>
                )}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
