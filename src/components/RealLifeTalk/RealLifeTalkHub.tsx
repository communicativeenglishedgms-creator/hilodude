import { ArrowLeft, ArrowRight, Flame, Star } from 'lucide-react';
import {
  getOrderedScenarios,
  getScenarioStars,
  getScenarioUnlockStatus,
  getStoredEntryStars,
  REAL_LIFE_SCENARIOS,
  type ScenarioDef,
  type ScenarioId,
} from '@/src/constants/scenarios';
import { SideCharacterAvatar } from '@/src/components/Avatar/SideCharacters';
import { useAppStore } from '@/src/store/useAppStore';
import { getWinStreak } from '@/src/services/HatTrickService';
import { BusRouteMap } from '@/src/components/Town/BusRouteMap';
import { BranchingRouteIllustration } from '@/src/components/RealLifeTalk/BranchingRouteIllustration';

export const SCENARIO_PROGRESS_KEY = 'hilodude_scenario_progress_v3';

export interface SavedScenarioProgress {
  completed: Record<
    string,
    {
      bestScore: number;
      stars?: number;
      status: string;
      tasksDone: number;
      tasksTotal: number;
      badgeName: string;
      completedAt: string;
    }
  >;
}

export function loadScenarioProgress(): SavedScenarioProgress {
  try {
    const raw = localStorage.getItem(SCENARIO_PROGRESS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedScenarioProgress;
      if (parsed && typeof parsed === 'object' && parsed.completed) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return { completed: {} };
}

export function saveScenarioResult(
  id: ScenarioId,
  result: { bestScore: number; stars?: number; status: string; tasksDone: number; tasksTotal: number; badgeName: string }
): void {
  const curr = loadScenarioProgress();
  const prev = curr.completed[id];
  const computedStars = result.stars ?? getScenarioStars(result.bestScore, result.tasksDone, result.tasksTotal);
  const prevStars = prev ? getStoredEntryStars(prev) : 0;
  curr.completed[id] = {
    bestScore: Math.max(prev?.bestScore ?? 0, result.bestScore),
    stars: Math.max(prevStars, computedStars),
    status: result.status,
    tasksDone: Math.max(prev?.tasksDone ?? 0, result.tasksDone),
    tasksTotal: result.tasksTotal,
    badgeName: result.badgeName,
    completedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(SCENARIO_PROGRESS_KEY, JSON.stringify(curr));
  } catch {
    // ignore storage errors
  }
}

export function StarRow({ count, size = 14 }: { count: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${count} of 3 stars`}>
      {[1, 2, 3].map((n) => (
        <Star
          key={n}
          width={size}
          height={size}
          className={
            n <= count
              ? 'fill-[#E9A820] text-[#E9A820]'
              : 'fill-[#DFD6C5] text-[#DFD6C5]'
          }
        />
      ))}
    </span>
  );
}

export function SceneBadgeSvg({ scene, size = 64 }: { scene: ScenarioDef; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" role="img" aria-label={scene.badgeName}>
      <circle cx="40" cy="40" r="36" fill={scene.badgeColor} />
      <circle cx="40" cy="40" r="29" fill="none" stroke={scene.badgeAccent} strokeWidth="2.5" strokeDasharray="5 3" />
      {scene.id === 'grocery' && (
        <g fill={scene.badgeAccent}>
          <path d="M24 38 L56 38 L52 58 L28 58 Z" />
          <path d="M31 38 C31 24 49 24 49 38" fill="none" stroke={scene.badgeAccent} strokeWidth="4" />
          <circle cx="35" cy="47" r="4" fill="#D9432F" />
          <circle cx="45" cy="47" r="4" fill="#2F6B4F" />
        </g>
      )}
      {scene.id === 'railway' && (
        <g fill={scene.badgeAccent}>
          <rect x="24" y="24" width="32" height="28" rx="4" />
          <rect x="29" y="29" width="22" height="11" rx="2" fill="#1C1B19" />
          <circle cx="32" cy="46" r="2.5" fill="#1C1B19" />
          <circle cx="48" cy="46" r="2.5" fill="#1C1B19" />
          <path d="M28 57 L34 52 M52 57 L46 52" stroke={scene.badgeAccent} strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}
      {scene.id === 'restaurant' && (
        <g stroke={scene.badgeAccent} strokeWidth="3.5" fill="none" strokeLinecap="round">
          <path d="M25 50 C25 32 55 32 55 50 Z" fill={scene.badgeAccent} />
          <line x1="20" y1="53" x2="60" y2="53" />
          <circle cx="40" cy="31" r="3" fill={scene.badgeAccent} />
        </g>
      )}
      {scene.id === 'clinic' && (
        <g fill={scene.badgeAccent}>
          <rect x="35" y="23" width="10" height="34" rx="2" />
          <rect x="23" y="35" width="34" height="10" rx="2" />
        </g>
      )}
      {scene.id === 'airport' && (
        <g fill={scene.badgeAccent}>
          <path d="M40 20 L45 36 L60 44 L60 49 L45 45 L45 55 L51 59 L51 62 L40 59 L29 62 L29 59 L35 55 L35 45 L20 49 L20 44 L35 36 Z" />
        </g>
      )}
      {scene.id === 'bank' && (
        <g fill={scene.badgeAccent}>
          <path d="M22 33 L40 22 L58 33 Z" />
          <rect x="26" y="36" width="5" height="18" rx="1" />
          <rect x="37.5" y="36" width="5" height="18" rx="1" />
          <rect x="49" y="36" width="5" height="18" rx="1" />
          <rect x="22" y="56" width="36" height="4" rx="1" />
        </g>
      )}
      {scene.id === 'hotel' && (
        <g fill={scene.badgeAccent}>
          <path d="M40 22 L44 33 L56 33 L46 40 L50 52 L40 44 L30 52 L34 40 L24 33 L36 33 Z" />
          <rect x="26" y="55" width="28" height="4" rx="2" />
        </g>
      )}
      {scene.id === 'bus_stand' && (
        <g fill={scene.badgeAccent}>
          <rect x="22" y="26" width="36" height="24" rx="4" />
          <rect x="27" y="31" width="11" height="9" rx="2" fill="#1C1B19" />
          <rect x="42" y="31" width="11" height="9" rx="2" fill="#1C1B19" />
          <circle cx="30" cy="53" r="4" fill="#1C1B19" />
          <circle cx="50" cy="53" r="4" fill="#1C1B19" />
        </g>
      )}
      {scene.id === 'bookshop' && (
        <g fill={scene.badgeAccent}>
          <rect x="24" y="24" width="15" height="32" rx="2" />
          <rect x="41" y="24" width="15" height="32" rx="2" />
          <line x1="27" y1="32" x2="36" y2="32" stroke="#1C1B19" strokeWidth="2" />
          <line x1="44" y1="32" x2="53" y2="32" stroke="#1C1B19" strokeWidth="2" />
          <line x1="44" y1="38" x2="53" y2="38" stroke="#1C1B19" strokeWidth="2" />
        </g>
      )}
      {scene.id === 'post_office' && (
        <g fill={scene.badgeAccent}>
          <rect x="22" y="28" width="36" height="24" rx="3" />
          <path d="M22 30 L40 43 L58 30" fill="none" stroke="#1C1B19" strokeWidth="3" strokeLinejoin="round" />
        </g>
      )}
      {scene.id === 'library' && (
        <g fill={scene.badgeAccent}>
          <rect x="22" y="52" width="36" height="5" rx="2" />
          <rect x="26" y="26" width="8" height="25" rx="1" />
          <rect x="36" y="22" width="8" height="29" rx="1" />
          <rect x="46" y="28" width="8" height="23" rx="1" transform="rotate(-10 50 40)" />
        </g>
      )}
      {scene.id === 'birthday_party' && (
        <g fill={scene.badgeAccent}>
          <rect x="24" y="40" width="32" height="16" rx="3" />
          <rect x="32" y="31" width="4" height="9" rx="1" fill="#E9A820" />
          <rect x="44" y="31" width="4" height="9" rx="1" fill="#E9A820" />
          <circle cx="34" cy="27" r="3" fill="#D9432F" />
          <circle cx="46" cy="27" r="3" fill="#D9432F" />
        </g>
      )}
      {scene.id === 'shopping_mall' && (
        <g fill={scene.badgeAccent}>
          <path d="M26 32 L54 32 L57 58 L23 58 Z" />
          <path d="M32 32 C32 22 48 22 48 32" fill="none" stroke={scene.badgeAccent} strokeWidth="3.5" />
          <circle cx="40" cy="45" r="5" fill="#1C1B19" />
        </g>
      )}
      {scene.id === 'classroom' && (
        <g fill={scene.badgeAccent}>
          <rect x="22" y="25" width="36" height="24" rx="2" />
          <line x1="28" y1="33" x2="52" y2="33" stroke="#1C1B19" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="28" y1="40" x2="46" y2="40" stroke="#1C1B19" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="26" y="51" width="28" height="4" rx="2" />
        </g>
      )}
      {scene.id === 'police_help' && (
        <g fill={scene.badgeAccent}>
          <path d="M40 20 L55 27 L52 46 Q40 58 40 58 Q40 58 28 46 L25 27 Z" />
          <circle cx="40" cy="37" r="5.5" fill="#1C1B19" />
        </g>
      )}
      {scene.id === 'college_admission' && (
        <g fill={scene.badgeAccent}>
          <path d="M18 35 L40 24 L62 35 L40 46 Z" />
          <path d="M27 40 L27 51 Q40 58 53 51 L53 40 L40 47 Z" />
          <line x1="59" y1="37" x2="59" y2="52" stroke={scene.badgeAccent} strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {scene.id === 'job_interview' && (
        <g fill={scene.badgeAccent}>
          <rect x="22" y="31" width="36" height="25" rx="3" />
          <path d="M33 31 L33 26 Q40 23 47 26 L47 31" fill="none" stroke={scene.badgeAccent} strokeWidth="3.5" />
          <rect x="36" y="40" width="8" height="5" rx="1" fill="#1C1B19" />
        </g>
      )}
      {scene.id === 'tourist_info' && (
        <g fill={scene.badgeAccent}>
          <circle cx="40" cy="36" r="14" />
          <circle cx="40" cy="36" r="6" fill="#1C1B19" />
          <path d="M32 48 L40 60 L48 48 Z" />
        </g>
      )}
      {scene.id === 'asking_directions' && (
        <g fill={scene.badgeAccent}>
          <rect x="38" y="23" width="4" height="35" rx="1" />
          <path d="M24 27 L52 27 L58 32 L52 37 L24 37 Z" />
          <path d="M56 41 L28 41 L22 46 L28 51 L56 51 Z" opacity="0.85" />
        </g>
      )}
      {scene.id === 'meeting_friends' && (
        <g fill={scene.badgeAccent}>
          <circle cx="32" cy="34" r="7" />
          <circle cx="48" cy="34" r="7" />
          <path d="M22 54 Q32 42 40 50 Q48 42 58 54" fill="none" stroke={scene.badgeAccent} strokeWidth="5" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

interface RealLifeTalkHubProps {
  onBack: () => void;
  onSelectScenario: (scene: ScenarioDef) => void;
}

export function RealLifeTalkHub({ onBack, onSelectScenario }: RealLifeTalkHubProps) {
  const { user } = useAppStore();
  const level = user?.level || 'school';
  const progress = loadScenarioProgress();
  const completedCount = Object.keys(progress.completed).length;
  const userXp = user?.xp ?? 0;
  const isAdmin = user?.role === 'admin';
  const winStreak = getWinStreak();
  const ordered = getOrderedScenarios();
  const threeStarCount = ordered.filter((s) => getStoredEntryStars(progress.completed[s.id]) >= 3).length;
  const unlockedCount = ordered.filter((s) => getStoredEntryStars(progress.completed[s.id]) >= 2).length;

  const recommended =
    ordered.find((s) => {
      const u = getScenarioUnlockStatus(s, progress.completed, userXp, isAdmin);
      return u.unlocked && getStoredEntryStars(progress.completed[s.id]) < 2;
    }) ?? ordered[0];

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 self-start px-4 py-2.5 min-h-[46px] nb-btn nb-btn-paper font-bold text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Interview
        </button>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-bold text-[var(--nb-ink-soft)]">
          <span>
            {unlockedCount} of {REAL_LIFE_SCENARIOS.length} passed
          </span>
          <span>{threeStarCount} mastered</span>
          <span>{completedCount} played</span>
          {winStreak > 0 && (
            <span className="inline-flex items-center gap-1 text-[#D9432F]">
              <Flame className="w-4 h-4 fill-current" />
              Streak {winStreak}
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <h1 className="font-display font-extrabold text-3xl sm:text-5xl leading-tight text-[var(--nb-ink)]">
          20 everyday town stops
        </h1>
        <p className="text-base text-[var(--nb-ink-soft)] max-w-2xl leading-relaxed">
          Every stop runs in Challenge Mode with natural replies and feedback at the end. Earn two stars (65% or higher) to punch your ticket and unlock the next stop.
          {isAdmin ? ' Admin override is active.' : ''}
        </p>
      </div>

      {/* Highlighted recommended stop — flat bus-red surface */}
      <button
        type="button"
        onClick={() => onSelectScenario(recommended)}
        className="w-full text-left p-6 sm:p-7 bg-[#D9432F] text-[#FFFAF0] rounded-[4px] flex flex-col sm:flex-row items-center gap-6 cursor-pointer hover:bg-[#C13624] transition-colors"
      >
        <div className="shrink-0 bg-[#FFFAF0] rounded-[4px] p-2">
          <SideCharacterAvatar id={recommended.npcId} className="w-24 h-28" />
        </div>
        <div className="flex-1 text-center sm:text-left space-y-1.5">
          <p className="text-xs font-bold text-[#F6E7C5]">
            Recommended for {level}
          </p>
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl leading-tight">
            {recommended.title}
          </h2>
          <p className="text-sm sm:text-base text-[#FFFAF0]/92">{recommended.subtitle}</p>
          <p className="text-xs font-bold text-[#F6E7C5] pt-1">
            Meet {recommended.npcName} · {recommended.tasks.length} goals · Badge: {recommended.badgeName}
          </p>
        </div>
        <div className="shrink-0 px-5 py-3 bg-[#FFFAF0] text-[#1C1B19] rounded-[4px] font-bold text-sm inline-flex items-center gap-2">
          Enter stop
          <ArrowRight className="w-4 h-4" />
        </div>
      </button>

      {/* Branching conversation route overview */}
      <BranchingRouteIllustration
        completedCount={completedCount}
        totalCount={REAL_LIFE_SCENARIOS.length}
        recommendedTitle={recommended.title}
      />

      {/* Winding Bus-Route Journey Map across 5 towns & 20 stops */}
      <BusRouteMap
        completedMap={progress.completed}
        userXp={userXp}
        isAdmin={isAdmin}
        onStartScenario={onSelectScenario}
      />
    </div>
  );
}
