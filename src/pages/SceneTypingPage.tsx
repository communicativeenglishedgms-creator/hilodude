import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Film,
  Lock,
  Play,
  Star,
  Ticket,
  Trophy,
  X,
} from 'lucide-react';
import type {
  SceneAttemptRecord,
  SceneLevel,
  SceneLine,
  ScenePlayMode,
  SceneProgressCardSummary,
  SceneProgressRecord,
} from '@/src/types/sceneTyping';
import {
  buildRuleBasedProgressCard,
  isLevelUnlocked,
  UNLOCK_ACCURACY_THRESHOLD,
} from '@/src/utils/sceneTypingLogic';
import { DataService } from '@/src/services/DataService';
import { useAppStore } from '@/src/store/useAppStore';
import { SceneTypingStage } from '@/src/components/SceneTyping/SceneTypingStage';
import { SceneProgressCard } from '@/src/components/SceneTyping/SceneProgressCard';
import {
  CINEMA_MODE_OPTIONS,
  cinemaModeToApiMode,
  CinemaTicketPoster,
  type CinemaMode,
} from '@/src/components/SceneTyping/CinemaTicketPoster';
import { markTypingQuestDone } from '@/src/components/Eagerness/TodaysMissionCard';

interface WorldTheme {
  key: string;
  label: string;
  subtitle: string;
  bgClass: string;
  nodeBg: string;
  nodeBorder: string;
  nodeRing: string;
  pathStroke: string;
  chipBg: string;
  accentText: string;
}

const WORLD_THEMES: WorldTheme[] = [
  {
    key: 'animation',
    label: 'Animation',
    subtitle: 'Bright worlds & clear voices',
    bgClass: 'from-sky-100 via-cyan-50 to-amber-50 dark:from-sky-950/60 dark:via-slate-900 dark:to-cyan-950/50',
    nodeBg: 'bg-sky-500 text-white',
    nodeBorder: 'border-sky-300',
    nodeRing: 'ring-sky-400/50',
    pathStroke: '#0ea5e9',
    chipBg: 'bg-sky-600 text-white',
    accentText: 'text-sky-700 dark:text-sky-300',
  },
  {
    key: 'family',
    label: 'Family',
    subtitle: 'Warm stories & everyday humour',
    bgClass: 'from-amber-100 via-orange-50 to-rose-50 dark:from-amber-950/50 dark:via-slate-900 dark:to-orange-950/40',
    nodeBg: 'bg-amber-500 text-slate-950',
    nodeBorder: 'border-amber-300',
    nodeRing: 'ring-amber-400/50',
    pathStroke: '#f59e0b',
    chipBg: 'bg-amber-500 text-slate-950',
    accentText: 'text-amber-700 dark:text-amber-300',
  },
  {
    key: 'students',
    label: 'Students',
    subtitle: 'Schools, grit & big dreams',
    bgClass: 'from-emerald-100 via-teal-50 to-lime-50 dark:from-emerald-950/50 dark:via-slate-900 dark:to-teal-950/40',
    nodeBg: 'bg-emerald-600 text-white',
    nodeBorder: 'border-emerald-300',
    nodeRing: 'ring-emerald-400/50',
    pathStroke: '#10b981',
    chipBg: 'bg-emerald-600 text-white',
    accentText: 'text-emerald-700 dark:text-emerald-300',
  },
  {
    key: 'crime thriller',
    label: 'Crime Thriller',
    subtitle: 'Sharp tension & rapid dialogue',
    bgClass: 'from-indigo-100 via-slate-100 to-violet-100 dark:from-indigo-950/60 dark:via-slate-950 dark:to-violet-950/50',
    nodeBg: 'bg-indigo-600 text-white',
    nodeBorder: 'border-indigo-300',
    nodeRing: 'ring-indigo-400/50',
    pathStroke: '#6366f1',
    chipBg: 'bg-indigo-600 text-white',
    accentText: 'text-indigo-700 dark:text-indigo-300',
  },
  {
    key: 'horror',
    label: 'Horror',
    subtitle: 'Whispered suspense (16+)',
    bgClass: 'from-rose-100 via-slate-200 to-purple-100 dark:from-rose-950/50 dark:via-slate-950 dark:to-purple-950/50',
    nodeBg: 'bg-rose-700 text-white',
    nodeBorder: 'border-rose-400',
    nodeRing: 'ring-rose-500/50',
    pathStroke: '#e11d48',
    chipBg: 'bg-rose-700 text-white',
    accentText: 'text-rose-700 dark:text-rose-300',
  },
];

function getWorldKey(genre: string): string {
  const g = String(genre || '').trim().toLowerCase();
  if (g.includes('horror')) return 'horror';
  if (g.includes('crime') || g.includes('thriller') || g.includes('mystery')) return 'crime thriller';
  if (g.includes('student') || g.includes('inspir')) return 'students';
  if (g.includes('family')) return 'family';
  return 'animation';
}

/** Original decorative SVG props tailored to each world — completely original artwork. */
function WorldDecor({ worldKey }: { worldKey: string }) {
  if (worldKey === 'animation') {
    return (
      <svg viewBox="0 0 1200 260" className="pointer-events-none absolute inset-0 w-full h-full opacity-45 dark:opacity-25" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g fill="#ffffff">
          <ellipse cx="140" cy="60" rx="58" ry="22" />
          <ellipse cx="178" cy="52" rx="34" ry="24" />
          <ellipse cx="1020" cy="80" rx="68" ry="24" />
          <ellipse cx="1062" cy="70" rx="36" ry="22" />
        </g>
        <polygon points="1090,190 1102,162 1114,190" fill="#38bdf8" opacity="0.7" />
        <polygon points="95,180 125,130 155,180" fill="#0ea5e9" opacity="0.5" />
        <circle cx="230" cy="190" r="18" fill="#fbbf24" opacity="0.55" />
        <circle cx="960" cy="195" r="24" fill="#2dd4bf" opacity="0.45" />
      </svg>
    );
  }
  if (worldKey === 'family') {
    return (
      <svg viewBox="0 0 1200 260" className="pointer-events-none absolute inset-0 w-full h-full opacity-45 dark:opacity-25" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M90 190 L130 148 L170 190 Z" fill="#ea580c" opacity="0.55" />
        <rect x="104" y="188" width="52" height="36" rx="4" fill="#f59e0b" opacity="0.65" />
        <rect x="122" y="200" width="16" height="24" rx="2" fill="#7c2d12" opacity="0.6" />
        <circle cx="1040" cy="110" r="34" fill="#fb923c" opacity="0.55" />
        <rect x="980" y="175" width="16" height="46" rx="5" fill="#92400e" opacity="0.5" />
        <circle cx="988" cy="160" r="28" fill="#65a30d" opacity="0.55" />
        <rect x="1070" y="185" width="12" height="36" rx="4" fill="#92400e" opacity="0.45" />
        <circle cx="1076" cy="172" r="22" fill="#84cc16" opacity="0.5" />
      </svg>
    );
  }
  if (worldKey === 'students') {
    return (
      <svg viewBox="0 0 1200 260" className="pointer-events-none absolute inset-0 w-full h-full opacity-40 dark:opacity-25" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect x="85" y="155" width="76" height="18" rx="4" fill="#0d9488" opacity="0.6" transform="rotate(-8 85 155)" />
        <rect x="95" y="175" width="76" height="18" rx="4" fill="#10b981" opacity="0.6" transform="rotate(4 95 175)" />
        <circle cx="1040" cy="95" r="30" fill="#a3e635" opacity="0.45" />
        <path d="M1010 185 L1055 140 L1085 170 L1040 215 Z" fill="#14b8a6" opacity="0.45" />
        <circle cx="210" cy="90" r="10" fill="#059669" opacity="0.5" />
        <circle cx="970" cy="200" r="14" fill="#65a30d" opacity="0.45" />
      </svg>
    );
  }
  if (worldKey === 'crime thriller') {
    return (
      <svg viewBox="0 0 1200 260" className="pointer-events-none absolute inset-0 w-full h-full opacity-40 dark:opacity-35" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect x="65" y="90" width="38" height="130" rx="3" fill="#4338ca" opacity="0.45" />
        <rect x="112" y="120" width="28" height="100" rx="3" fill="#312e81" opacity="0.45" />
        <rect x="1030" y="70" width="44" height="150" rx="3" fill="#4f46e5" opacity="0.4" />
        <rect x="1084" y="110" width="32" height="110" rx="3" fill="#3730a3" opacity="0.4" />
        <circle cx="1045" cy="95" r="4" fill="#fde047" />
        <circle cx="1060" cy="120" r="4" fill="#fde047" />
        <circle cx="80" cy="125" r="4" fill="#fde047" />
        <circle cx="195" cy="70" r="22" stroke="#6366f1" strokeWidth="3" fill="none" opacity="0.5" />
      </svg>
    );
  }
  // Horror
  return (
    <svg viewBox="0 0 1200 260" className="pointer-events-none absolute inset-0 w-full h-full opacity-45 dark:opacity-35" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <circle cx="1040" cy="75" r="34" fill="#f43f5e" opacity="0.28" />
      <circle cx="1052" cy="68" r="30" fill="#1e1b4b" opacity="0.22" />
      <path d="M85 220 L105 150 L125 220 Z" fill="#881337" opacity="0.45" />
      <path d="M118 220 L144 132 L170 220 Z" fill="#4c0519" opacity="0.45" />
      <ellipse cx="220" cy="195" rx="70" ry="18" fill="#be123c" opacity="0.16" />
      <ellipse cx="970" cy="205" rx="85" ry="20" fill="#881337" opacity="0.16" />
    </svg>
  );
}

export function SceneTypingPage() {
  const { user, role, setUser, pushToast, setScenePlayerOpen } = useAppStore();
  const isAdmin = role === 'admin';

  const [levels, setLevels] = useState<SceneLevel[]>([]);
  const [progressList, setProgressList] = useState<SceneProgressRecord[]>([]);
  const [attempts, setAttempts] = useState<SceneAttemptRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [slowLoad, setSlowLoad] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [dataVersion, setDataVersion] = useState('');

  const [mode, setMode] = useState<'map' | 'play' | 'card'>('map');
  const [playMode, setPlayMode] = useState<ScenePlayMode>('easy');
  const [cinemaMode, setCinemaMode] = useState<CinemaMode>('type_along');
  const [weakLineIndices, setWeakLineIndices] = useState<number[]>([]);
  const [lastWeakLineIndices, setLastWeakLineIndices] = useState<number[]>([]);
  const [activeLevel, setActiveLevel] = useState<SceneLevel | null>(null);
  const [popupLevel, setPopupLevel] = useState<SceneLevel | null>(null);
  const [shakingNodeId, setShakingNodeId] = useState<string | null>(null);

  const [latestAttempt, setLatestAttempt] = useState<SceneAttemptRecord | null>(null);
  const [cardSummary, setCardSummary] = useState<SceneProgressCardSummary | null>(null);
  const [unlockedNextTitle, setUnlockedNextTitle] = useState<string | null>(null);

  const [activeWorldJump, setActiveWorldJump] = useState<string>('animation');

  const resumeTimerRef = useRef<number | null>(null);
  const worldRefs = useRef<Record<string, HTMLElement | null>>({});
  const restoredFromUrlRef = useRef(false);

  // Hide <AppShell> navigation completely while playing a movie clip (without unmounting SceneTypingPage!)
  useEffect(() => {
    setScenePlayerOpen(mode === 'play');
    return () => setScenePlayerOpen(false);
  }, [mode, setScenePlayerOpen]);

  const syncSceneUrl = useCallback((sceneId: string | null, nextPlayMode?: ScenePlayMode) => {
    if (typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      if (sceneId) {
        url.searchParams.set('scene', sceneId);
        if (nextPlayMode) url.searchParams.set('mode', nextPlayMode);
      } else {
        url.searchParams.delete('scene');
        url.searchParams.delete('mode');
      }
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // ignore history errors in restricted frames
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setSlowLoad(false);
    setLoadError('');
    const slowTimer = window.setTimeout(() => setSlowLoad(true), 4500);
    try {
      const [lvlRes, progRes] = await Promise.all([
        DataService.getSceneLevels(),
        DataService.getSceneProgress(),
      ]);
      const loaded = (lvlRes.levels || []).filter((l) => !l.isOriginalPractice);
      setLevels(loaded);
      setDataVersion(String((lvlRes as { version?: string }).version || ''));
      setProgressList(progRes.progress || []);
      setAttempts(progRes.attempts || []);

      // Restore active scene after a page refresh via ?scene=<id>&mode=<easy|expert>
      if (!restoredFromUrlRef.current && typeof window !== 'undefined') {
        restoredFromUrlRef.current = true;
        const params = new URLSearchParams(window.location.search);
        const requestedId = params.get('scene');
        const requestedMode = params.get('mode') === 'expert' ? 'expert' : 'easy';
        if (requestedId) {
          const found = loaded.find((l) => l.id === requestedId);
          if (found && Array.isArray(found.lines) && found.lines.length > 0) {
            setPlayMode(requestedMode);
            setActiveLevel(found);
            setMode('play');
          } else if (requestedId) {
            setLoadError('That scene is no longer published or has no lines yet.');
            syncSceneUrl(null);
          }
        }
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load movie scenes right now.');
    } finally {
      window.clearTimeout(slowTimer);
      setSlowLoad(false);
      setLoading(false);
    }
  }, [syncSceneUrl]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const progressByLevel = useMemo(() => {
    const map: Record<string, SceneProgressRecord | undefined> = {};
    for (const p of progressList) map[p.levelId] = p;
    return map;
  }, [progressList]);

  // Group levels by world while keeping orderIndex sequence
  const worldGroups = useMemo(() => {
    const sorted = [...levels].sort((a, b) => a.orderIndex - b.orderIndex);
    return WORLD_THEMES.map((world) => ({
      world,
      levels: sorted.filter((l) => getWorldKey(l.genre) === world.key),
    })).filter((g) => g.levels.length > 0);
  }, [levels]);

  const totalStars = useMemo(
    () =>
      progressList.reduce(
        (sum, p) => sum + Math.min(3, Math.max(0, p.stars || 0)) + Math.min(3, Math.max(0, p.expertStars || 0)),
        0
      ),
    [progressList]
  );

  // Pick the first playable unlocked uncompleted level as the "current" node with avatar
  const currentLevelId = useMemo(() => {
    for (const group of worldGroups) {
      for (const lvl of group.levels) {
        const hasLines = Array.isArray(lvl.lines) && lvl.lines.length > 0;
        const unlocked = isAdmin || isLevelUnlocked(lvl, levels, progressByLevel);
        const stars = progressByLevel[lvl.id]?.stars || 0;
        if (hasLines && unlocked && stars === 0) return lvl.id;
      }
    }
    return worldGroups[0]?.levels[0]?.id || null;
  }, [isAdmin, levels, progressByLevel, worldGroups]);

  const scrollToWorld = (worldKey: string) => {
    setActiveWorldJump(worldKey);
    const el = worldRefs.current[worldKey];
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSaveResume = useCallback(
    (lineIndex: number, draftJson: string) => {
      if (!activeLevel) return;
      markTypingQuestDone();
      if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = window.setTimeout(() => {
        void DataService.saveSceneResume(activeLevel.id, lineIndex, draftJson).catch(() => {});
      }, 600);
    },
    [activeLevel]
  );

  const handleStageComplete = useCallback(
    async (result: {
      mode: ScenePlayMode;
      accuracy: number;
      wpm: number;
      score: number;
      maxCombo: number;
      hintsUsed: number;
      skippedCount: number;
      totalChars: number;
      wrongChars: number;
      missedWords: string[];
      weakLineIndices?: number[];
      durationSec: number;
    }) => {
      if (!activeLevel) return;
      try {
        const res = await DataService.saveSceneAttempt({
          levelId: activeLevel.id,
          ...result,
        });
        if (res.user) setUser(res.user);
        setLatestAttempt(res.attempt);
        setLastWeakLineIndices(Array.isArray(result.weakLineIndices) ? result.weakLineIndices : []);
        const recent = attempts.slice(0, 5);
        setCardSummary(buildRuleBasedProgressCard(res.attempt, recent));

        const sameWorld = levels
          .filter((l) => getWorldKey(l.genre) === getWorldKey(activeLevel.genre))
          .sort((a, b) => a.orderIndex - b.orderIndex);
        const pos = sameWorld.findIndex((l) => l.id === activeLevel.id);
        const nextLvl = pos >= 0 ? sameWorld[pos + 1] : undefined;
        if (nextLvl && result.accuracy >= (activeLevel.unlockThreshold || UNLOCK_ACCURACY_THRESHOLD)) {
          setUnlockedNextTitle(nextLvl.title);
        } else {
          setUnlockedNextTitle(null);
        }

        setSaveError('');
        setMode('card');
        syncSceneUrl(null);
        void loadAll();
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not save your score right now.';
        setSaveError(msg);
        pushToast(msg, 'error');
      }
    },
    [activeLevel, attempts, levels, loadAll, pushToast, setUser, syncSceneUrl]
  );

  const handleFlagLine = useCallback(
    async (line: SceneLine, currentVideoSec: number) => {
      if (!activeLevel) return;
      try {
        await DataService.flagSceneLine({
          levelId: activeLevel.id,
          lineId: line.id,
          lineIndex: line.lineIndex,
          lineText: line.text,
          flaggedSec: currentVideoSec,
        });
        pushToast('Thanks — flagged this line timing for review.', 'info');
      } catch {
        pushToast('Could not submit flag right now.', 'warning');
      }
    },
    [activeLevel, pushToast]
  );

  const startPlay = (
    lvl: SceneLevel,
    chosenCinemaMode: CinemaMode = cinemaMode,
    onlyWeakIndices: number[] = []
  ) => {
    const hasLines = Array.isArray(lvl.lines) && lvl.lines.length > 0;
    if (!hasLines) {
      setLoadError('This scene has no uploaded lines yet. Please check back soon.');
      pushToast('This scene transcript is coming soon — check back shortly!', 'info');
      return;
    }
    const apiMode = cinemaModeToApiMode(chosenCinemaMode);
    setSaveError('');
    setLoadError('');
    setCinemaMode(chosenCinemaMode);
    setPlayMode(apiMode);
    setWeakLineIndices(onlyWeakIndices);
    setPopupLevel(null);
    setActiveLevel(lvl);
    setMode('play');
    syncSceneUrl(lvl.id, apiMode);
  };

  if (mode === 'play' && activeLevel) {
    return (
      <div className="relative w-full min-h-[100dvh]">
        {saveError && (
          <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[60] max-w-md w-[calc(100%-24px)] rounded-2xl bg-rose-900/95 text-rose-50 border border-rose-400/60 px-4 py-2.5 text-xs flex items-center justify-between gap-3 shadow-2xl">
            <span>{saveError}</span>
            <button
              type="button"
              onClick={() => setSaveError('')}
              className="font-bold underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}
        <SceneTypingStage
          key={`${activeLevel.id}-${dataVersion || activeLevel.updatedAt || 'v1'}-${weakLineIndices.join(',') || 'all'}`}
          level={activeLevel}
          initialMode={playMode}
          initialCinemaMode={cinemaMode}
          weakLineIndices={weakLineIndices}
          initialResume={progressByLevel[activeLevel.id]}
          onExit={() => {
            setMode('map');
            setActiveLevel(null);
            setWeakLineIndices([]);
            setSaveError('');
            syncSceneUrl(null);
          }}
          onSaveResume={handleSaveResume}
          onFlagLine={handleFlagLine}
          onComplete={(r) => void handleStageComplete(r)}
        />
      </div>
    );
  }

  if (mode === 'card' && activeLevel && latestAttempt) {
    const sameWorld = levels
      .filter((l) => getWorldKey(l.genre) === getWorldKey(activeLevel.genre))
      .sort((a, b) => a.orderIndex - b.orderIndex);
    const pos = sameWorld.findIndex((l) => l.id === activeLevel.id);
    const nextLvl =
      pos >= 0 && sameWorld[pos + 1] && sameWorld[pos + 1].lines.length > 0
        ? sameWorld[pos + 1]
        : undefined;

    return (
      <div className="max-w-3xl mx-auto px-3 sm:px-4 py-6">
        <SceneProgressCard
          level={activeLevel}
          attempt={latestAttempt}
          lastFive={attempts.slice(1, 6)}
          weakLineIndices={lastWeakLineIndices}
          unlockedNextTitle={unlockedNextTitle}
          aiSummary={cardSummary}
          onReplay={() => startPlay(activeLevel, cinemaMode, [])}
          onReplayWeakLines={
            lastWeakLineIndices.length > 0
              ? () => startPlay(activeLevel, cinemaMode, lastWeakLineIndices)
              : undefined
          }
          onBackToMap={() => {
            setWeakLineIndices([]);
            setMode('map');
          }}
          onNextLevel={nextLvl ? () => startPlay(nextLvl, cinemaMode, []) : undefined}
        />
      </div>
    );
  }

  const popupProg = popupLevel ? progressByLevel[popupLevel.id] : undefined;
  const popupHasLines = Boolean(popupLevel && popupLevel.lines && popupLevel.lines.length > 0);
  const popupUnlocked = Boolean(
    popupLevel && (isAdmin || isLevelUnlocked(popupLevel, levels, progressByLevel))
  );

  // Horizontal winding offset pattern (percent of container width around center)
  const S_OFFSETS = [-22, 18, -18, 22, 0];

  let runningTicketNum = 0;

  return (
    <div className="w-full min-w-0 max-w-4xl mx-auto px-2 sm:px-4 pb-16 space-y-5 overflow-x-clip">
      {/* Compact Cinema Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 pt-2 min-w-0">
        <div className="min-w-0">
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight flex items-center gap-2">
            <Ticket className="w-7 h-7 text-amber-500 shrink-0" />
            <span className="truncate">Movie Cinema</span>
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Pick a ticket, dim the lights, and learn English line by line.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {isAdmin && (
            <span className="px-2.5 py-1 rounded-full bg-indigo-600 text-white text-[11px] font-bold uppercase tracking-wider">
              Admin · All open
            </span>
          )}
          {!loading && levels.length > 0 && (
            <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 font-mono-num text-sm font-bold text-amber-900 dark:text-amber-200">
              <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
              {totalStars}/{levels.length * 6}
            </div>
          )}
        </div>
      </header>

      {/* Real loading skeleton — never flashes old presets */}
      {loading && levels.length === 0 && (
        <div className="space-y-4 py-6" role="status" aria-label="Loading movie tickets">
          <div className="h-12 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="h-44 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
            <div className="h-44 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
          </div>
          {slowLoad && (
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-4 py-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
              <span>Taking a little longer than usual to load movie tickets…</span>
              <button
                type="button"
                onClick={() => void loadAll()}
                className="px-3.5 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}
        </div>
      )}

      {/* Clear error banner with Retry when loading fails */}
      {loadError && (
        <div
          role="alert"
          className="rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-800 dark:text-rose-200 flex flex-wrap items-center justify-between gap-3"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !loadError && levels.length === 0 && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
          <p className="font-display font-bold text-lg">No movie tickets published yet</p>
          <p className="text-sm text-slate-500">Check back soon or ask your teacher to publish a scene.</p>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="mt-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
          >
            Refresh
          </button>
        </div>
      )}

      {/* Sticky World Filter Bar */}
      {worldGroups.length > 0 && (
        <nav
          aria-label="Jump to movie shelf"
          className="sticky top-2 z-20 flex items-center gap-1.5 overflow-x-auto pb-1.5 pt-1 px-1.5 rounded-2xl bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 shadow-md"
        >
          {worldGroups.map(({ world }) => (
            <button
              key={world.key}
              type="button"
              onClick={() => scrollToWorld(world.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-transform cursor-pointer ${
                activeWorldJump === world.key
                  ? `${world.chipBg} scale-[1.03] shadow-sm`
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {world.label}
            </button>
          ))}
        </nav>
      )}

      {/* Ticket-Style Scene Picker Shelves */}
      {!loading || levels.length > 0 ? (
        <div className="space-y-6">
          {worldGroups.map(({ world, levels: wLevels }) => (
            <section
              key={world.key}
              ref={(el) => {
                worldRefs.current[world.key] = el;
              }}
              className={`relative rounded-[2rem] border border-slate-200/90 dark:border-slate-700/70 bg-gradient-to-b ${world.bgClass} overflow-hidden shadow-lg p-4 sm:p-6 scroll-mt-20`}
            >
              <WorldDecor worldKey={world.key} />

              <div className="relative z-10 flex items-end justify-between gap-3 mb-4">
                <div>
                  <h2 className={`font-display font-extrabold text-xl sm:text-2xl ${world.accentText}`}>
                    {world.label}
                  </h2>
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {world.subtitle}
                  </p>
                </div>
                <span className="text-xs font-bold font-mono-num text-slate-600 dark:text-slate-300">
                  {wLevels.filter((l) => (progressByLevel[l.id]?.stars || 0) > 0).length}/{wLevels.length} watched
                </span>
              </div>

              <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {wLevels.map((lvl) => {
                  runningTicketNum += 1;
                  const ticketNo = String(runningTicketNum).padStart(2, '0');
                  const prog = progressByLevel[lvl.id];
                  const stars = Math.min(3, Math.max(0, prog?.stars || 0));
                  const hasLines = Array.isArray(lvl.lines) && lvl.lines.length > 0;
                  const unlocked = isAdmin || isLevelUnlocked(lvl, levels, progressByLevel);
                  const isCurrent = lvl.id === currentLevelId && !isAdmin;
                  const isShaking = shakingNodeId === lvl.id;

                  const handleTicketTap = () => {
                    if (!unlocked) {
                      setShakingNodeId(lvl.id);
                      window.setTimeout(() => setShakingNodeId(null), 420);
                      pushToast('Watch the previous ticket in this shelf to unlock!', 'info');
                      return;
                    }
                    setPopupLevel(lvl);
                  };

                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={handleTicketTap}
                      aria-label={`Ticket ${ticketNo}: ${lvl.title}`}
                      className={`group relative flex items-stretch w-full min-w-0 max-w-full text-left rounded-2xl bg-white dark:bg-slate-900 border-2 overflow-hidden shadow-md transition-transform hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer ${
                        isShaking ? 'animate-[shake_0.35s_ease-in-out]' : ''
                      } ${
                        !unlocked
                          ? 'border-slate-300 dark:border-slate-700 opacity-75'
                          : isCurrent
                            ? 'border-amber-400 ring-2 ring-amber-400/40'
                            : 'border-slate-200/90 dark:border-slate-700/90 hover:border-amber-400/80'
                      }`}
                    >
                      {/* Left SVG Poster Stub */}
                      <div className="relative w-24 sm:w-36 shrink-0 bg-slate-900 overflow-hidden">
                        <CinemaTicketPoster
                          title={lvl.title}
                          genre={lvl.genre}
                          seed={runningTicketNum}
                          className={`w-full h-full object-cover ${!unlocked ? 'grayscale opacity-70' : ''}`}
                        />
                        <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/75 text-amber-300 font-mono-num text-[10px] font-bold">
                          #{ticketNo}
                        </span>
                        <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-bold">
                          {lvl.ageRating || 'All'}
                        </span>
                      </div>

                      {/* Perforated Ticket Divider */}
                      <div className="relative w-0 border-r-2 border-dashed border-slate-300 dark:border-slate-700 shrink-0" aria-hidden="true">
                        <span className="absolute -top-2 -translate-x-1/2 left-0 w-3.5 h-3.5 rounded-full bg-slate-100 dark:bg-slate-950" />
                        <span className="absolute -bottom-2 -translate-x-1/2 left-0 w-3.5 h-3.5 rounded-full bg-slate-100 dark:bg-slate-950" />
                      </div>

                      {/* Right Ticket Details */}
                      <div className="flex-1 min-w-0 p-3.5 flex flex-col justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-1.5">
                            <h3 className="font-display font-extrabold text-sm sm:text-base leading-snug text-slate-900 dark:text-white line-clamp-2">
                              {lvl.title}
                            </h3>
                            {isAdmin ? (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-600 text-white text-[9px] font-bold uppercase shrink-0">
                                test
                              </span>
                            ) : !unlocked ? (
                              <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                            ) : !hasLines ? (
                              <Clock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                            ) : null}
                          </div>
                          {lvl.sourceFilm && lvl.sourceFilm !== lvl.title && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {lvl.sourceFilm}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <div className="flex items-center gap-0.5" aria-label={`${stars} stars`}>
                            {[1, 2, 3].map((n) => (
                              <Star
                                key={n}
                                className={`w-3.5 h-3.5 ${
                                  n <= stars
                                    ? 'fill-amber-400 text-amber-500'
                                    : 'fill-slate-200 text-slate-300 dark:fill-slate-800 dark:text-slate-700'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-[11px] font-bold text-teal-600 dark:text-teal-400">
                            {!hasLines && !isAdmin
                              ? 'Soon'
                              : !unlocked
                                ? 'Locked'
                                : `${lvl.lines.length} lines →`}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : null}

      {/* Ticket Popup Modal: SVG Poster, Age Label, Best Scores, 5 Cinema Modes, Play */}
      {popupLevel && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={popupLevel.title}
          onClick={() => setPopupLevel(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-amber-400/40 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-40 w-full bg-slate-900 overflow-hidden">
              <CinemaTicketPoster
                title={popupLevel.title}
                genre={popupLevel.genre}
                seed={popupLevel.orderIndex + 1}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setPopupLevel(null)}
                aria-label="Close ticket popup"
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-black/85 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <span className="absolute bottom-2.5 left-3 px-2.5 py-0.5 rounded-lg bg-black/75 text-amber-200 text-[11px] font-bold flex items-center gap-1.5">
                <Film className="w-3 h-3" />
                {popupLevel.genre} · {popupLevel.ageRating}
              </span>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <h3 className="font-display font-extrabold text-xl leading-tight">{popupLevel.title}</h3>
                {popupLevel.sourceFilm && popupLevel.sourceFilm !== popupLevel.title && (
                  <p className="text-xs text-slate-500 mt-0.5">{popupLevel.sourceFilm}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-2.5">
                  <p className="text-[10px] font-bold uppercase text-teal-600 dark:text-teal-400">Cinema Best</p>
                  <p className="text-xs font-extrabold font-mono-num mt-0.5 flex items-center justify-center gap-1">
                    {popupProg?.bestScore ? (
                      <>
                        <Trophy className="w-3 h-3 text-amber-500" />
                        {popupProg.bestAccuracy}% · {'★'.repeat(popupProg.stars || 0)}
                      </>
                    ) : (
                      '—'
                    )}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-2.5">
                  <p className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400">Challenge Best</p>
                  <p className="text-xs font-extrabold font-mono-num mt-0.5 flex items-center justify-center gap-1">
                    {popupProg?.expertBestScore ? (
                      <>
                        <Trophy className="w-3 h-3 text-amber-500" />
                        {popupProg.expertBestAccuracy}% · {'★'.repeat(popupProg.expertStars || 0)}
                      </>
                    ) : (
                      '—'
                    )}
                  </p>
                </div>
              </div>

              {popupLevel.contentNote && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 rounded-xl px-3 py-1.5 border border-amber-200 dark:border-amber-800/60">
                  {popupLevel.contentNote}
                </p>
              )}

              {popupHasLines ? (
                <div className="space-y-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                      Choose how to play
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      {CINEMA_MODE_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setCinemaMode(opt.id)}
                          className={`p-2 rounded-xl text-left border transition-colors cursor-pointer ${
                            cinemaMode === opt.id
                              ? 'bg-teal-600 border-teal-600 text-white shadow-sm'
                              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-400'
                          }`}
                        >
                          <p className="text-xs font-bold leading-tight">{opt.label}</p>
                          <p className={`text-[10px] leading-tight mt-0.5 ${cinemaMode === opt.id ? 'text-teal-100' : 'text-slate-500 dark:text-slate-400'}`}>
                            {opt.shortDesc}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!popupUnlocked}
                    onClick={() => startPlay(popupLevel, cinemaMode, [])}
                    className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-display font-extrabold text-base flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                  >
                    <Play className="w-5 h-5 fill-slate-950" />
                    Start · {CINEMA_MODE_OPTIONS.find((o) => o.id === cinemaMode)?.label}
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 p-3 text-center text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {isAdmin
                    ? 'No transcript attached yet. Open Admin → Scene Editor to paste a transcript and publish.'
                    : 'Coming soon — dialogue timing is being prepared.'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
