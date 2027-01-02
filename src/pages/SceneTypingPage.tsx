import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Lock, Play, Star, Ticket, Trophy, X } from 'lucide-react';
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
  evaluateUnlockFromPrevious,
  findNextUpLevelId,
  formatCinemaLevelNumber,
  getLevelLockInfo,
  markLevelUnlockedLocal,
  readUnlockedLevelsSet,
  sortSceneLevelsChain,
} from '@/src/utils/sceneTypingLogic';
import { DataService, getCachedSceneData } from '@/src/services/DataService';
import { useAppStore } from '@/src/store/useAppStore';
import { SceneTypingStage } from '@/src/components/SceneTyping/SceneTypingStage';
import { SceneErrorBoundary } from '@/src/components/SceneTyping/SceneErrorBoundary';
import { SceneProgressCard } from '@/src/components/SceneTyping/SceneProgressCard';
import { TicketCounterIntro } from '@/src/components/SceneTyping/TicketCounterIntro';
import {
  CINEMA_MODE_OPTIONS,
  CinemaTicketPoster,
  cinemaModeToApiMode,
  normalizeCinemaMode,
  type CinemaMode,
} from '@/src/components/SceneTyping/CinemaTicketPoster';
import { markTypingQuestDone } from '@/src/components/Eagerness/TodaysMissionCard';

const LOAD_TIMEOUT_MS = 8000;

export function SceneTypingPage() {
  const { role, setUser, pushToast, setScenePlayerOpen } = useAppStore();
  const isAdmin = role === 'admin';

  // Initialize synchronously from module cache so Back/Close/remount NEVER flashes grey loading boxes
  const initialCache = useMemo(() => getCachedSceneData(), []);
  const [levels, setLevels] = useState<SceneLevel[]>(() =>
    sortSceneLevelsChain((initialCache.levels?.levels || []).filter((l) => !l.isOriginalPractice))
  );
  const [progressList, setProgressList] = useState<SceneProgressRecord[]>(
    () => initialCache.progress?.progress || []
  );
  const [attempts, setAttempts] = useState<SceneAttemptRecord[]>(
    () => initialCache.progress?.attempts || []
  );
  const [loading, setLoading] = useState(() => !initialCache.levels);
  const [progressLoaded, setProgressLoaded] = useState(() => Boolean(initialCache.progress));
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [dataVersion, setDataVersion] = useState(() => String(initialCache.levels?.version || ''));

  const [mode, setMode] = useState<'map' | 'ticket' | 'play' | 'card'>('map');
  const [playMode, setPlayMode] = useState<ScenePlayMode>('easy');
  const [cinemaMode, setCinemaMode] = useState<CinemaMode>('fill_blanks');
  const [weakLineIndices, setWeakLineIndices] = useState<number[]>([]);
  const [lastWeakLineIndices, setLastWeakLineIndices] = useState<number[]>([]);
  const [activeLevel, setActiveLevel] = useState<SceneLevel | null>(null);
  const [autoStartIntro, setAutoStartIntro] = useState(false);
  const [popupLevel, setPopupLevel] = useState<SceneLevel | null>(null);
  const [shakingId, setShakingId] = useState<string | null>(null);

  const [latestAttempt, setLatestAttempt] = useState<SceneAttemptRecord | null>(null);
  const [cardSummary, setCardSummary] = useState<SceneProgressCardSummary | null>(null);
  const [unlockedNextTitle, setUnlockedNextTitle] = useState<string | null>(null);

  const resumeTimerRef = useRef<number | null>(null);
  const restoredFromUrlRef = useRef(false);
  const fetchedThisVisitRef = useRef(false);
  const inFlightRef = useRef(false);
  const submittingAttemptRef = useRef(false);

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

  const progressByLevel = useMemo(() => {
    const map: Record<string, SceneProgressRecord | undefined> = {};
    for (const p of progressList) map[p.levelId] = p;
    return map;
  }, [progressList]);

  const orderedLevels = useMemo(() => {
    const filtered = isAdmin
      ? levels.filter((l) => !l.isOriginalPractice)
      : levels.filter((l) => !l.isOriginalPractice && l.published && l.status === 'ready' && l.lines.length > 0);
    return sortSceneLevelsChain(filtered);
  }, [isAdmin, levels]);

  // Identify the single "UP NEXT" unlocked level that hasn't earned 2+ stars yet (null when all mastered)
  const nextLevelId = useMemo(() => {
    const localUnlocked = readUnlockedLevelsSet();
    return findNextUpLevelId({
      orderedLevels,
      getProgress: (id) => progressByLevel[id],
      persistedUnlockedIds: localUnlocked,
      isAdmin,
    });
  }, [isAdmin, orderedLevels, progressByLevel]);

  const restoreUrlScene = useCallback(
    (loadedLevels: SceneLevel[], loadedProgress: SceneProgressRecord[]) => {
      if (restoredFromUrlRef.current || typeof window === 'undefined') return;
      restoredFromUrlRef.current = true;
      const params = new URLSearchParams(window.location.search);
      const requestedId = params.get('scene');
      const requestedMode = normalizeCinemaMode(params.get('mode'));
      if (!requestedId) return;

      const progMap: Record<string, SceneProgressRecord | undefined> = {};
      for (const p of loadedProgress) progMap[p.levelId] = p;

      const normalizedReq = requestedId.trim().toLowerCase();
      const found = loadedLevels.find((l) => String(l.id || '').trim().toLowerCase() === normalizedReq);
      if (!found) {
        setLoadError('Could not find that movie scene. Please tap Retry or pick another scene.');
        syncSceneUrl(null);
        return;
      }
      if (!Array.isArray(found.lines) || found.lines.length === 0) {
        setLoadError(`"${found.title}" does not have timed lines yet.`);
        syncSceneUrl(null);
        return;
      }
      if (!isAdmin) {
        const lock = getLevelLockInfo(found, loadedLevels, progMap);
        if (!lock.unlocked) {
          setLoadError(lock.message || 'Finish the previous level first.');
          syncSceneUrl(null);
          return;
        }
      }
      setCinemaMode(requestedMode);
      setPlayMode(cinemaModeToApiMode(requestedMode));
      setAutoStartIntro(false);
      setActiveLevel(found);
      setMode('play');
    },
    [isAdmin, syncSceneUrl]
  );

  const loadAll = useCallback(
    async (opts?: { force?: boolean; silent?: boolean }) => {
      if (inFlightRef.current && !opts?.force) return;
      inFlightRef.current = true;
      if (!opts?.silent && levels.length === 0) {
        setLoading(true);
      }
      setLoadError('');

      let timeoutHandle: number | null = null;
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutHandle = window.setTimeout(() => {
          reject(new Error('Could not load movies in time. Please tap Retry.'));
        }, LOAD_TIMEOUT_MS);
      });

      try {
        const [lvlRes, progRes] = await Promise.race([
          Promise.all([
            DataService.getSceneLevels({ force: opts?.force }),
            DataService.getSceneProgress({ force: opts?.force }),
          ]),
          timeoutPromise,
        ]);
        const loaded = sortSceneLevelsChain(
          (lvlRes.levels || []).filter((l) => !l.isOriginalPractice)
        );
        const loadedProgress = progRes.progress || [];
        setLevels(loaded);
        setDataVersion(String(lvlRes.version || ''));
        setProgressList(loadedProgress);
        setProgressLoaded(true);
        setAttempts(progRes.attempts || []);
        restoreUrlScene(loaded, loadedProgress);
      } catch (err) {
        setLoadError(
          err instanceof Error ? err.message : 'Could not load movie levels right now.'
        );
      } finally {
        if (timeoutHandle !== null) window.clearTimeout(timeoutHandle);
        inFlightRef.current = false;
        setLoading(false);
      }
    },
    [levels.length, restoreUrlScene]
  );

  // Fetch levels + progress ONCE per visit (even under React StrictMode)
  useEffect(() => {
    if (fetchedThisVisitRef.current) return;
    fetchedThisVisitRef.current = true;
    const cached = getCachedSceneData();
    const cachedLevels = sortSceneLevelsChain(
      (cached.levels?.levels || []).filter((l) => !l.isOriginalPractice)
    );
    if (cachedLevels.length > 0 && cached.progress) {
      restoreUrlScene(cachedLevels, cached.progress.progress || []);
      return;
    }
    void loadAll({ force: false, silent: cachedLevels.length > 0 });
  }, [loadAll, restoreUrlScene]);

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
      if (!activeLevel || submittingAttemptRef.current) return;
      submittingAttemptRef.current = true;
      const clientAttemptId = `sca_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      try {
        const res = await DataService.saveSceneAttempt({
          clientAttemptId,
          levelId: activeLevel.id,
          ...result,
        });
        if (res.user) setUser(res.user);
        if (res.xpNote) {
          pushToast(res.xpNote, res.xpAlreadyClaimed ? 'info' : 'success');
        }
        setLatestAttempt(res.attempt);
        setLastWeakLineIndices(Array.isArray(result.weakLineIndices) ? result.weakLineIndices : []);
        setCardSummary(buildRuleBasedProgressCard(res.attempt, attempts.slice(0, 5)));

        const pos = orderedLevels.findIndex((l) => l.id === activeLevel.id);
        const nextLvl = pos >= 0 ? orderedLevels[pos + 1] : undefined;
        const prevProg = progressByLevel[activeLevel.id];
        const combinedStars = Math.max(
          Number(prevProg?.stars || 0),
          Number(prevProg?.expertStars || 0),
          Number(res.attempt.stars || 0)
        );
        const nextAttempts = Number(prevProg?.attemptsCount || 0) + 1;
        const unlockEval = evaluateUnlockFromPrevious({
          prevTitle: activeLevel.title,
          prevStars: combinedStars,
          prevAttemptsCount: nextAttempts,
        });
        if (nextLvl && unlockEval.unlocked) {
          markLevelUnlockedLocal(nextLvl.id);
          setUnlockedNextTitle(nextLvl.title);
        } else {
          setUnlockedNextTitle(null);
        }

        // Refresh progress silently in background without showing grey boxes
        void DataService.getSceneProgress({ force: true })
          .then((fresh) => {
            setProgressList(fresh.progress || []);
            setAttempts(fresh.attempts || []);
          })
          .catch(() => {});

        setSaveError('');
        setAutoStartIntro(false);
        setMode('card');
        syncSceneUrl(null);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not save your score right now.';
        setSaveError(msg);
        pushToast(msg, 'error');
      } finally {
        submittingAttemptRef.current = false;
      }
    },
    [activeLevel, attempts, orderedLevels, progressByLevel, pushToast, setUser, syncSceneUrl]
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
    chosenMode: CinemaMode = cinemaMode,
    onlyWeakIndices: number[] = [],
    withIntro = true
  ) => {
    const safeMode = normalizeCinemaMode(chosenMode);
    if (!Array.isArray(lvl.lines) || lvl.lines.length === 0) {
      setLoadError('This scene has no lines yet.');
      return;
    }
    if (!isAdmin) {
      const lock = getLevelLockInfo(lvl, orderedLevels, progressByLevel);
      if (!lock.unlocked) {
        pushToast(lock.message, 'info');
        return;
      }
    }
    const apiMode = cinemaModeToApiMode(safeMode);
    setSaveError('');
    setLoadError('');
    setCinemaMode(safeMode);
    setPlayMode(apiMode);
    setWeakLineIndices(onlyWeakIndices);
    setPopupLevel(null);
    setAutoStartIntro(withIntro);
    setActiveLevel(lvl);
    setMode(withIntro ? 'ticket' : 'play');
    syncSceneUrl(lvl.id, apiMode);
  };

  if (mode === 'ticket' && activeLevel) {
    const idx = orderedLevels.findIndex((l) => l.id === activeLevel.id);
    return (
      <TicketCounterIntro
        levelTitle={activeLevel.title}
        ticketNumber={formatCinemaLevelNumber(idx >= 0 ? idx : 0)}
        genre={activeLevel.genre || 'Cinema'}
        lineCount={activeLevel.lines.length}
        onTearDone={() => setMode('play')}
      />
    );
  }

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
        <SceneErrorBoundary
          label={activeLevel.title}
          onRetry={() => {
            restoredFromUrlRef.current = false;
            void loadAll({ force: true });
          }}
          onBack={() => {
            setMode('map');
            setActiveLevel(null);
            setWeakLineIndices([]);
            setAutoStartIntro(false);
            setSaveError('');
            syncSceneUrl(null);
          }}
        >
          <SceneTypingStage
            key={`${activeLevel.id}-${dataVersion || activeLevel.updatedAt || 'v1'}-${weakLineIndices.join(',') || 'all'}`}
            level={activeLevel}
            initialMode={playMode}
            initialCinemaMode={cinemaMode}
            autoStartIntro={autoStartIntro}
            weakLineIndices={weakLineIndices}
            initialResume={progressByLevel[activeLevel.id]}
            isAdmin={isAdmin}
            onExit={() => {
              setMode('map');
              setActiveLevel(null);
              setWeakLineIndices([]);
              setAutoStartIntro(false);
              setSaveError('');
              syncSceneUrl(null);
            }}
            onSaveResume={handleSaveResume}
            onFlagLine={handleFlagLine}
            onSavePeakTime={async (levelId, peakTimeSec) => {
              const res = await DataService.saveScenePeakTime(levelId, peakTimeSec);
              if (res?.level) {
                setLevels((prev) => prev.map((l) => (l.id === levelId ? { ...l, peakTimeSec: res.peakTimeSec } : l)));
                setActiveLevel((prev) => (prev && prev.id === levelId ? { ...prev, peakTimeSec: res.peakTimeSec } : prev));
              }
            }}
            onComplete={(r) => void handleStageComplete(r)}
          />
        </SceneErrorBoundary>
      </div>
    );
  }

  if (mode === 'card' && activeLevel && latestAttempt) {
    const pos = orderedLevels.findIndex((l) => l.id === activeLevel.id);
    const candidateNext =
      pos >= 0 && orderedLevels[pos + 1] && orderedLevels[pos + 1].lines.length > 0
        ? orderedLevels[pos + 1]
        : undefined;
    const prevProg = progressByLevel[activeLevel.id];
    const combinedStars = Math.max(
      Number(prevProg?.stars || 0),
      Number(prevProg?.expertStars || 0),
      Number(latestAttempt.stars || 0)
    );
    const totalAttempts = Math.max(Number(prevProg?.attemptsCount || 0), 1);
    const nextAlreadyOpen = candidateNext
      ? Boolean(progressByLevel[candidateNext.id]?.unlocked) || readUnlockedLevelsSet().has(candidateNext.id)
      : false;
    const nextEval = evaluateUnlockFromPrevious({
      prevTitle: activeLevel.title,
      prevStars: combinedStars,
      prevAttemptsCount: totalAttempts,
      alreadyUnlocked: nextAlreadyOpen,
    });
    const canGoNext = Boolean(candidateNext && (isAdmin || nextEval.unlocked));

    return (
      <div className="max-w-3xl mx-auto px-3 sm:px-4 py-6">
        <SceneProgressCard
          level={activeLevel}
          attempt={latestAttempt}
          lastFive={attempts.slice(1, 6)}
          weakLineIndices={lastWeakLineIndices}
          unlockedNextTitle={unlockedNextTitle}
          aiSummary={cardSummary}
          onReplay={() => startPlay(activeLevel, cinemaMode, [], true)}
          onReplayWeakLines={
            lastWeakLineIndices.length > 0
              ? () => startPlay(activeLevel, cinemaMode, lastWeakLineIndices, false)
              : undefined
          }
          onBackToMap={() => {
            setWeakLineIndices([]);
            setMode('map');
          }}
          onNextLevel={canGoNext && candidateNext ? () => startPlay(candidateNext, cinemaMode, [], true) : undefined}
        />
      </div>
    );
  }

  const popupProg = popupLevel ? progressByLevel[popupLevel.id] : undefined;
  const popupBestAccuracy = Math.max(
    Number(popupProg?.bestAccuracy || 0),
    Number(popupProg?.expertBestAccuracy || 0)
  );
  const popupBestStars = Math.max(
    Number(popupProg?.stars || 0),
    Number(popupProg?.expertStars || 0)
  );
  const popupLock = popupLevel
    ? isAdmin
      ? { unlocked: true, requiredTitle: '', message: '' }
      : getLevelLockInfo(popupLevel, orderedLevels, progressByLevel)
    : { unlocked: false, requiredTitle: '', message: '' };

  return (
    <div className="cinema-theme w-full min-w-0 max-w-[1320px] mx-auto px-2 sm:px-4 pb-16">

      {/* Flat Classic Cinema Hall Shell — maroon, dark brown, soft gold */}
      <section
        aria-label="Movie Cinema lobby"
        className="relative rounded-[12px] overflow-hidden border border-[#6E4736] bg-[#1C0A0D] text-[#F5E6C8]"
      >
        {/* Flat red velvet curtains (left & right theater framing) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 160 520"
          preserveAspectRatio="none"
          className="pointer-events-none hidden sm:block absolute left-0 top-0 h-full w-14 md:w-20"
        >
          <path d="M0,0 L145,0 Q118,175 78,295 Q106,405 112,520 L0,520 Z" fill="#57131D" />
          <path d="M0,0 L145,0 Q118,175 78,295" fill="none" stroke="#B67812" strokeWidth="2.5" />
          <path d="M0,286 Q56,296 86,295" fill="none" stroke="#D9931E" strokeWidth="6" strokeLinecap="round" />
          <circle cx="84" cy="296" r="5" fill="#F2DFB6" />
        </svg>

        <svg
          aria-hidden="true"
          viewBox="0 0 160 520"
          preserveAspectRatio="none"
          className="pointer-events-none hidden sm:block absolute right-0 top-0 h-full w-14 md:w-20"
        >
          <path d="M160,0 L15,0 Q42,175 82,295 Q54,405 48,520 L160,520 Z" fill="#57131D" />
          <path d="M160,0 L15,0 Q42,175 82,295" fill="none" stroke="#B67812" strokeWidth="2.5" />
          <path d="M160,286 Q104,296 74,295" fill="none" stroke="#D9931E" strokeWidth="6" strokeLinecap="round" />
          <circle cx="76" cy="296" r="5" fill="#F2DFB6" />
        </svg>

        {/* Top scalloped red valance with solid gold trim */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 44"
          preserveAspectRatio="none"
          className="w-full h-7 sm:h-9 block relative z-10"
        >
          <path
            d="M0,0 L1200,0 L1200,24 Q1125,44 1050,24 Q975,44 900,24 Q825,44 750,24 Q675,44 600,24 Q525,44 450,24 Q375,44 300,24 Q225,44 150,24 Q75,44 0,24 Z"
            fill="#4A0E17"
          />
          <path
            d="M0,24 Q75,44 150,24 Q225,44 300,24 Q375,44 450,24 Q525,44 600,24 Q675,44 750,24 Q825,44 900,24 Q975,44 1050,24 Q1125,44 1200,24"
            fill="none"
            stroke="#D9931E"
            strokeWidth="3"
          />
        </svg>

        {/* Main inner lobby space */}
        <div className="relative z-10 px-4 sm:px-16 md:px-24 pt-2 pb-8 space-y-6">
          {/* Flat Classic Marquee Header */}
          <header className="relative mx-auto max-w-xl rounded-[8px] border border-[#B67812] bg-[#261114] px-5 py-4 text-center">
            <div className="flex items-center justify-center gap-2.5">
              <Ticket className="w-6 h-6 text-[#F2DFB6] shrink-0" />
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#F6F0E4]">
                Movie Cinema
              </h1>
              {isAdmin && (
                <span className="text-xs font-bold text-[#93C5FD] shrink-0">
                  Admin
                </span>
              )}
            </div>
            <p className="text-sm text-[#E6DEC8] mt-1">
              Subtitles, slow 0.75× replay, Tamil support and saved phrases
            </p>
          </header>

          {/* Loading shimmer */}
          {loading && orderedLevels.length === 0 && !loadError && (
            <div className="flex gap-4 overflow-x-auto pb-2" role="status" aria-label="Loading movies">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="shrink-0 w-60 h-56 rounded-2xl bg-amber-950/50 border border-amber-500/20 animate-pulse"
                />
              ))}
            </div>
          )}

          {/* Load Error with Retry */}
          {loadError && (
            <div
              role="alert"
              className="max-w-lg mx-auto rounded-2xl bg-rose-950/85 border border-rose-400/50 px-4 py-3 text-sm text-rose-100 flex items-center justify-between gap-3"
            >
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => void loadAll({ force: true })}
                className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {/* Empty state */}
          {!loading && !loadError && orderedLevels.length === 0 && (
            <div className="max-w-md mx-auto rounded-2xl bg-[#220A0E] border border-amber-400/30 p-6 text-center space-y-2">
              <p className="font-display font-bold text-base text-amber-100">
                No movie tickets published yet
              </p>
              <button
                type="button"
                onClick={() => void loadAll({ force: true })}
                className="mt-1 px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {/* Responsive full-width grid of vintage perforated cinema ticket cards (eliminates empty right side) */}
          {orderedLevels.length > 0 && progressLoaded && (
            <div className="relative">
              <ol
                aria-label="Movie levels"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 py-3"
              >
                {orderedLevels.map((lvl, idx) => {
                  const prog = progressByLevel[lvl.id];
                  const stars = Math.min(3, Math.max(Number(prog?.stars || 0), Number(prog?.expertStars || 0)));
                  const lock = isAdmin
                    ? { unlocked: true, requiredTitle: '', message: '' }
                    : getLevelLockInfo(lvl, orderedLevels, progressByLevel);
                  const isNextUp = Boolean(nextLevelId) && lock.unlocked && lvl.id === nextLevelId;
                  const isShaking = shakingId === lvl.id;
                  const ticketNum = formatCinemaLevelNumber(idx);

                  const handleTap = () => {
                    if (!lock.unlocked) {
                      setShakingId(lvl.id);
                      window.setTimeout(() => setShakingId(null), 400);
                      pushToast(lock.message, 'info');
                      return;
                    }
                    setCinemaMode('fill_blanks');
                    setPopupLevel(lvl);
                  };

                  return (
                    <li key={lvl.id} className="w-full min-w-0">
                      <button
                        type="button"
                        onClick={handleTap}
                        className={`group relative w-full h-full rounded-[10px] text-left overflow-hidden flex flex-col transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A] ${
                          isShaking ? 'animate-[shake_0.35s_ease-in-out]' : 'hover:-translate-y-0.5'
                        } ${
                          isNextUp
                            ? 'bg-[#36161B] text-[#F5E6C8] border-2 border-[#D4AF6A]'
                            : lock.unlocked
                              ? 'bg-[#2C1317] text-[#F5E6C8] border border-[#8A6743]'
                              : 'bg-[#1F0D10] text-[#B89F82] border border-[#4D2E25]'
                        }`}
                      >
                        {/* Ticket top poster band */}
                        <div className="relative h-32 w-full overflow-hidden border-b-2 border-dashed border-[#6E4736]">
                          <CinemaTicketPoster
                            title={lvl.title}
                            genre={lvl.genre || ''}
                            seed={idx + 1}
                            className={`w-full h-full object-cover ${!lock.unlocked ? 'grayscale opacity-45' : ''}`}
                          />
                          {/* Ticket number stamp */}
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/75 text-amber-300 font-mono-num text-xs font-extrabold tracking-wider border border-amber-400/40">
                            #{ticketNum}
                          </span>
                          {isNextUp && (
                            <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-amber-400 text-stone-950 text-[10px] font-extrabold uppercase tracking-wider shadow">
                              Up next
                            </span>
                          )}
                          {!lock.unlocked && (
                            <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                              <span className="w-10 h-10 rounded-full bg-black/75 border border-amber-300/30 flex items-center justify-center">
                                <Lock className="w-5 h-5 text-amber-200/85" aria-label="Locked" />
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Ticket stub body: Title, Stars, Lock message */}
                        <div className="flex-1 p-3.5 flex flex-col justify-between gap-2.5">
                          <div>
                            <p className="font-display font-bold text-base leading-snug line-clamp-2 text-[#F5E6C8]">
                              {lvl.title}
                            </p>
                            {!lock.unlocked && (
                              <p className="text-xs text-[#CBB593] mt-1 flex items-start gap-1 leading-snug">
                                <Lock className="w-3 h-3 shrink-0 mt-0.5" />
                                <span>{lock.message}</span>
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-between pt-1.5 border-t border-[#5C3A2C]">
                            {lock.unlocked ? (
                              <div className="flex items-center gap-0.5" aria-label={`${stars} out of 3 stars`}>
                                {[1, 2, 3].map((n) => (
                                  <Star
                                    key={n}
                                    className={`w-4 h-4 ${
                                      n <= stars
                                        ? 'fill-[#D4AF6A] text-[#D4AF6A]'
                                        : 'fill-transparent text-[#6E4736]'
                                    }`}
                                  />
                                ))}
                              </div>
                            ) : (
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9A7D60]">
                                Locked
                              </span>
                            )}
                            <span className="text-[10px] font-mono-num font-bold uppercase tracking-wider text-[#CBB593]">
                              {lvl.lines.length} lines
                            </span>
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {/* Solid brass floor rail */}
          <div aria-hidden="true" className="h-1.5 rounded-[4px] bg-[#6E4718]" />
        </div>
      </section>

      {/* Simple phone-friendly ticket modal: Title, Best score, 2 modes, Start, Close */}
      {popupLevel && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={popupLevel.title}
          onClick={() => setPopupLevel(null)}
        >
          <div
            className="w-full max-w-sm rounded-[12px] bg-[#261114] text-[#F5E6C8] border-2 border-[#D4AF6A] p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#D4AF6A]">
                  Admit One
                </p>
                <h2 className="font-display font-bold text-xl leading-tight text-[#F5E6C8] mt-0.5">
                  {popupLevel.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPopupLevel(null)}
                aria-label="Close"
                className="w-8 h-8 rounded-[6px] hover:bg-[#3A191E] text-[#E4CFA8] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-[8px] bg-[#1A0B0D] border border-[#6E4736] px-3.5 py-2.5 flex items-center justify-between text-sm">
              <span className="text-[#CBB593] font-medium">Best score</span>
              <span className="font-mono-num font-bold flex items-center gap-1.5 text-[#F5E6C8]">
                {popupBestAccuracy > 0 ? (
                  <>
                    <Trophy className="w-3.5 h-3.5 text-[#D4AF6A]" />
                    {popupBestAccuracy}% · {'★'.repeat(popupBestStars)}
                  </>
                ) : (
                  '—'
                )}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {CINEMA_MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCinemaMode(opt.id)}
                  className={`py-2.5 px-3 rounded-[8px] text-left border transition-colors cursor-pointer ${
                    cinemaMode === opt.id
                      ? 'bg-[#5A1822] border-[#D4AF6A] text-[#F5E6C8]'
                      : 'bg-[#1A0B0D] border-[#5C3A2C] text-[#E4CFA8] hover:border-[#D4AF6A]'
                  }`}
                >
                  <span className="block text-sm font-bold">{opt.label}</span>
                  <span className="block text-[10px] mt-0.5 text-[#CBB593]">
                    {opt.shortDesc}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPopupLevel(null)}
                className="px-4 py-3 rounded-[8px] bg-[#3A191E] hover:bg-[#4A2127] text-[#F5E6C8] font-bold text-sm cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                disabled={!popupLock.unlocked || !popupLevel.lines?.length}
                onClick={() => startPlay(popupLevel, cinemaMode, [], true)}
                className="flex-1 py-3 rounded-[8px] bg-[#D4AF6A] hover:bg-[#E2C282] disabled:opacity-50 text-[#1A090C] font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-[#1A090C]" />
                Start
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
