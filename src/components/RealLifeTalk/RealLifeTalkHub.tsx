import { ArrowLeft, Award, CheckCircle2, Sparkles, MessageSquareText } from 'lucide-react';
import { REAL_LIFE_SCENARIOS, type ScenarioDef, type ScenarioId } from '@/src/constants/scenarios';
import { SideCharacterAvatar } from '@/src/components/Avatar/SideCharacters';
import { useAppStore } from '@/src/store/useAppStore';

export const SCENARIO_PROGRESS_KEY = 'hilodude_scenario_progress_v3';

export interface SavedScenarioProgress {
  completed: Record<
    string,
    {
      bestScore: number;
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
  result: { bestScore: number; status: string; tasksDone: number; tasksTotal: number; badgeName: string }
): void {
  const curr = loadScenarioProgress();
  const prev = curr.completed[id];
  curr.completed[id] = {
    bestScore: Math.max(prev?.bestScore ?? 0, result.bestScore),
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

export function SceneBadgeSvg({ scene, size = 64 }: { scene: ScenarioDef; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" role="img" aria-label={scene.badgeName}>
      <defs>
        <linearGradient id={`bg_${scene.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={scene.badgeColor} />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
      </defs>
      <circle cx="40" cy="40" r="36" fill={`url(#bg_${scene.id})`} stroke="#1E293B" strokeWidth="3.5" />
      <circle cx="40" cy="40" r="29" fill="none" stroke={scene.badgeAccent} strokeWidth="2.5" strokeDasharray="5 3" />
      {scene.id === 'grocery' && (
        <g fill={scene.badgeAccent}>
          <path d="M24 38 L56 38 L52 58 L28 58 Z" />
          <path d="M31 38 C31 24 49 24 49 38" fill="none" stroke={scene.badgeAccent} strokeWidth="4" />
          <circle cx="35" cy="47" r="4" fill="#EF4444" />
          <circle cx="45" cy="47" r="4" fill="#22C55E" />
        </g>
      )}
      {scene.id === 'railway' && (
        <g fill={scene.badgeAccent}>
          <rect x="24" y="24" width="32" height="28" rx="6" />
          <rect x="29" y="29" width="22" height="11" rx="2" fill="#0F172A" />
          <circle cx="32" cy="46" r="2.5" fill="#0F172A" />
          <circle cx="48" cy="46" r="2.5" fill="#0F172A" />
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
          <rect x="35" y="23" width="10" height="34" rx="3" />
          <rect x="23" y="35" width="34" height="10" rx="3" />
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
          <rect x="26" y="36" width="5" height="18" rx="1.5" />
          <rect x="37.5" y="36" width="5" height="18" rx="1.5" />
          <rect x="49" y="36" width="5" height="18" rx="1.5" />
          <rect x="22" y="56" width="36" height="4" rx="1.5" />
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
          <rect x="22" y="26" width="36" height="24" rx="6" />
          <rect x="27" y="31" width="11" height="9" rx="2" fill="#0F172A" />
          <rect x="42" y="31" width="11" height="9" rx="2" fill="#0F172A" />
          <circle cx="30" cy="53" r="4" fill="#0F172A" />
          <circle cx="50" cy="53" r="4" fill="#0F172A" />
        </g>
      )}
      {scene.id === 'bookshop' && (
        <g fill={scene.badgeAccent}>
          <rect x="24" y="24" width="15" height="32" rx="2" />
          <rect x="41" y="24" width="15" height="32" rx="2" />
          <line x1="27" y1="32" x2="36" y2="32" stroke="#0F172A" strokeWidth="2" />
          <line x1="44" y1="32" x2="53" y2="32" stroke="#0F172A" strokeWidth="2" />
          <line x1="44" y1="38" x2="53" y2="38" stroke="#0F172A" strokeWidth="2" />
        </g>
      )}
      {scene.id === 'post_office' && (
        <g fill={scene.badgeAccent}>
          <rect x="22" y="28" width="36" height="24" rx="3" />
          <path d="M22 30 L40 43 L58 30" fill="none" stroke="#0F172A" strokeWidth="3" strokeLinejoin="round" />
        </g>
      )}
      {scene.id === 'library' && (
        <g fill={scene.badgeAccent}>
          <rect x="22" y="52" width="36" height="5" rx="2" />
          <rect x="26" y="26" width="8" height="25" rx="1.5" />
          <rect x="36" y="22" width="8" height="29" rx="1.5" />
          <rect x="46" y="28" width="8" height="23" rx="1.5" transform="rotate(-10 50 40)" />
        </g>
      )}
      {scene.id === 'birthday_party' && (
        <g fill={scene.badgeAccent}>
          <rect x="24" y="40" width="32" height="16" rx="4" />
          <rect x="32" y="31" width="4" height="9" rx="1" fill="#FDE047" />
          <rect x="44" y="31" width="4" height="9" rx="1" fill="#FDE047" />
          <circle cx="34" cy="27" r="3" fill="#FB923C" />
          <circle cx="46" cy="27" r="3" fill="#FB923C" />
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

  const recommended =
    REAL_LIFE_SCENARIOS.find((s) => s.recommendedFor?.includes(level)) ?? REAL_LIFE_SCENARIOS[0];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 self-start px-4 py-2 rounded-2xl border-2 border-slate-800 dark:border-slate-300 bg-white dark:bg-slate-900 font-bold text-sm hover:bg-amber-50 dark:hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Interview
        </button>
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-100 dark:bg-orange-950/60 border border-orange-300 dark:border-orange-700 text-xs font-bold text-orange-800 dark:text-orange-200 self-start sm:self-auto">
          <MessageSquareText className="w-3.5 h-3.5" />
          {Object.keys(progress.completed).length} / {REAL_LIFE_SCENARIOS.length} Missions Completed
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-bold uppercase tracking-widest text-orange-600 dark:text-orange-400">
          Real-Life Talk
        </p>
        <h1 className="font-display font-bold text-3xl sm:text-4xl tracking-tight">
          Practice English in 12 Everyday Places
        </h1>
        <p className="text-slate-600 dark:text-slate-400 max-w-2xl">
          Step into a lively shop, bus stand, bookshop, library, birthday party, or airport. Use the mic to complete speaking tasks, enjoy funny friendly reactions, and unlock every badge!
        </p>
      </div>

      {/* Highlighted Recommended Scene */}
      <button
        type="button"
        onClick={() => onSelectScenario(recommended)}
        className="w-full text-left rounded-3xl p-5 sm:p-6 bg-gradient-to-r from-orange-500 via-amber-500 to-teal-600 text-white border-2 border-slate-900 shadow-[4px_4px_0_#0f172a] hover:translate-y-[-2px] transition-transform flex flex-col sm:flex-row items-center gap-5"
      >
        <div className="shrink-0 bg-white/15 rounded-2xl p-2 backdrop-blur-xs">
          <SideCharacterAvatar id={recommended.npcId} className="w-24 h-28" />
        </div>
        <div className="flex-1 text-center sm:text-left space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-extrabold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> Recommended for {level}
          </span>
          <h2 className="font-display font-bold text-2xl sm:text-3xl">{recommended.title}</h2>
          <p className="text-sm text-white/90">{recommended.subtitle}</p>
          <p className="text-xs font-semibold text-amber-100">
            Meet {recommended.npcName} · {recommended.tasks.length} mission tasks · Earn “{recommended.badgeName}”
          </p>
        </div>
        <div className="shrink-0 px-5 py-3 rounded-2xl bg-white text-slate-900 font-extrabold text-sm shadow-[3px_3px_0_#0f172a]">
          Start Mission →
        </div>
      </button>

      {/* Scrollable grid of all 7 scenes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {REAL_LIFE_SCENARIOS.map((scene) => {
          const done = progress.completed[scene.id];
          const isRec = scene.id === recommended.id;
          return (
            <button
              key={scene.id}
              type="button"
              onClick={() => onSelectScenario(scene)}
              className={`group rounded-3xl p-5 text-left bg-white dark:bg-slate-900 border-2 transition-all hover:translate-y-[-2px] flex flex-col gap-3 ${
                isRec
                  ? 'border-orange-500 shadow-[4px_4px_0_#ea580c]'
                  : 'border-slate-800 dark:border-slate-700 shadow-[4px_4px_0_#1e293b]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className="rounded-2xl p-1.5 border border-slate-200 dark:border-slate-700"
                  style={{ background: `linear-gradient(180deg, ${scene.skyTop}, ${scene.skyBottom})` }}
                >
                  <SideCharacterAvatar id={scene.npcId} className="w-20 h-24" />
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <SceneBadgeSvg scene={scene} size={46} />
                  {done && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3" /> {done.bestScore}%
                    </span>
                  )}
                </div>
              </div>

              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-display font-bold text-xl leading-tight">{scene.title}</h3>
                </div>
                <p className="text-xs font-semibold text-orange-600 dark:text-orange-400">
                  with {scene.npcName}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-snug">
                  {scene.subtitle}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                <span>{scene.tasks.length} tasks · 8–10 turns</span>
                <span className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-300 group-hover:underline">
                  <Award className="w-3.5 h-3.5" /> {scene.badgeName}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
