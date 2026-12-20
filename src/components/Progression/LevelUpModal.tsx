import { Sparkles } from 'lucide-react';
import { BUDDY_ACCESSORIES, PROFILE_BACKGROUNDS, getLevelPerksSummary, getRankForLevel } from '@/src/constants/progression';
import { BuddyAvatar } from '@/src/components/Avatar/BuddyAvatar';
import { RankEmblem } from './RankEmblem';
import { useAppStore } from '@/src/store/useAppStore';

export function LevelUpModal() {
  const { user, settings, prefs, levelUpInfo, dismissLevelUp } = useAppStore();
  if (!levelUpInfo || !user) return null;

  const oldRank = getRankForLevel(levelUpInfo.oldLevel);
  const newRank = getRankForLevel(levelUpInfo.newLevel);
  const rankChanged = newRank.title !== oldRank.title;
  const perks = getLevelPerksSummary(levelUpInfo.newLevel);
  const unlockedAcc = BUDDY_ACCESSORIES.filter(
    (a) => a.minLevel > levelUpInfo.oldLevel && a.minLevel <= levelUpInfo.newLevel
  );
  const unlockedBg = PROFILE_BACKGROUNDS.filter(
    (b) => b.minLevel > levelUpInfo.oldLevel && b.minLevel <= levelUpInfo.newLevel
  );

  return (
    <div className="fixed inset-0 z-[65] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 max-w-md w-full rounded-[32px] p-7 text-center shadow-2xl border border-amber-300/60 dark:border-amber-700/60 level-up-pop space-y-4">
        <div className="flex justify-center">
          <BuddyAvatar
            buddyId={user.buddyId}
            emotion="happy"
            activity="speaking"
            size="lg"
            accessory={String(prefs?.buddyAccessory || 'none')}
            customBuddies={settings.customBuddies}
          />
        </div>

        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">
            <Sparkles className="w-3.5 h-3.5" /> Level Up!
          </p>
          <h2 className="font-display font-bold text-4xl font-mono-num">
            Level {levelUpInfo.newLevel}
          </h2>
          <div className="pt-1 flex justify-center">
            <RankEmblem levelNumber={levelUpInfo.newLevel} size="lg" />
          </div>
          {rankChanged && (
            <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              New rank unlocked!
            </p>
          )}
          <p className="text-sm text-slate-500 dark:text-slate-400 italic pt-1">
            “{newRank.motto}”
          </p>
        </div>

        {(unlockedAcc.length > 0 || unlockedBg.length > 0) && (
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200/80 dark:border-amber-800/60 p-3.5 text-xs text-left space-y-1">
            <p className="font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              Fresh Unlocks
            </p>
            {unlockedAcc.map((a) => (
              <p key={a.id} className="text-slate-700 dark:text-slate-200">
                Buddy outfit: <strong>{a.label}</strong>
              </p>
            ))}
            {unlockedBg.map((b) => (
              <p key={b.id} className="text-slate-700 dark:text-slate-200">
                Profile backdrop: <strong>{b.label}</strong>
              </p>
            ))}
          </div>
        )}

        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3.5 text-left text-xs space-y-1 text-slate-600 dark:text-slate-300">
          <p className="font-bold text-slate-800 dark:text-slate-100 mb-1">Active Perks</p>
          {perks.map((p, i) => (
            <p key={i}>• {p}</p>
          ))}
        </div>

        <button
          onClick={dismissLevelUp}
          className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-lg shadow-indigo-500/25"
        >
          Keep Going!
        </button>
      </div>
    </div>
  );
}
