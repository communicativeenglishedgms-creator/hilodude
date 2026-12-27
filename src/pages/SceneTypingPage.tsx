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
  getLevelLockInfo,
  sortSceneLevelsChain,
  UNLOCK_ACCURACY_THRESHOLD,
} from '@/src/utils/sceneTypingLogic';
import { DataService, getCachedSceneData } from '@/src/services/DataService';
import { useAppStore } from '@/src/store/useAppStore';
import { SceneTypingStage } from '@/src/components/SceneTyping/SceneTypingStage';
import { SceneErrorBoundary } from '@/src/components/SceneTyping/SceneErrorBoundary';
import { SceneProgressCard } from '@/src/components/SceneTyping/SceneProgressCard';
import {
  CINEMA_MODE_OPTIONS,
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
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [dataVersion, setDataVersion] = useState(() => String(initialCache.levels?.version || ''));

  const [mode, setMode] = useState<'map' | 'play' | 'card'>('map');
  const [playMode, setPlayMode] = useState<ScenePlayMode>('easy');
  const [cinemaMode, setCinemaMode] = useState<CinemaMode>('type_along');
  const [weakLineIndices, setWeakLineIndices] = useState<number[]>([]);
  const [lastWeakLineIndices, setLastWeakLineIndices] = useState<number[]>([]);
  const [activeLevel, setActiveLevel] = useState<SceneLevel | null>(null);
  const [popupLevel, setPopupLevel] = useState<SceneLevel | null>(null);
  const [shakingId, setShakingId] = useState<string | null>(null);

  const [latestAttempt, setLatestAttempt] = useState<SceneAttemptRecord | null>(null);
  const [cardSummary, setCardSummary] = useState<SceneProgressCardSummary | null>(null);
  const [unlockedNextTitle, setUnlockedNextTitle] = useState<string | null>(null);

  const resumeTimerRef = useRef<number | null>(null);
  const restoredFromUrlRef = useRef(false);
  const fetchedThisVisitRef = useRef(false);
  const inFlightRef = useRef(false);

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
      if (!activeLevel) return;
      try {
        const res = await DataService.saveSceneAttempt({
          levelId: activeLevel.id,
          ...result,
        });
        if (res.user) setUser(res.user);
        setLatestAttempt(res.attempt);
        setLastWeakLineIndices(Array.isArray(result.weakLineIndices) ? result.weakLineIndices : []);
        setCardSummary(buildRuleBasedProgressCard(res.attempt, attempts.slice(0, 5)));

        const pos = orderedLevels.findIndex((l) => l.id === activeLevel.id);
        const nextLvl = pos >= 0 ? orderedLevels[pos + 1] : undefined;
        if (nextLvl && result.accuracy >= (activeLevel.unlockThreshold || UNLOCK_ACCURACY_THRESHOLD)) {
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
        setMode('card');
        syncSceneUrl(null);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not save your score right now.';
        setSaveError(msg);
        pushToast(msg, 'error');
      }
    },
    [activeLevel, attempts, orderedLevels, pushToast, setUser, syncSceneUrl]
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
    onlyWeakIndices: number[] = []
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
            setSaveError('');
            syncSceneUrl(null);
          }}
        >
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
        </SceneErrorBoundary>
      </div>
    );
  }

  if (mode === 'card' && activeLevel && latestAttempt) {
    const pos = orderedLevels.findIndex((l) => l.id === activeLevel.id);
    const nextLvl =
      pos >= 0 && orderedLevels[pos + 1] && orderedLevels[pos + 1].lines.length > 0
        ? orderedLevels[pos + 1]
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
    <div className="w-full min-w-0 max-w-2xl mx-auto px-3 sm:px-4 pb-16 space-y-4">
      <header className="flex items-center justify-between gap-3 pt-2">
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight flex items-center gap-2 min-w-0">
          <Ticket className="w-6 h-6 text-amber-500 shrink-0" />
          <span className="truncate">Movie Cinema</span>
        </h1>
        {isAdmin && (
          <span className="px-2.5 py-1 rounded-full bg-indigo-600 text-white text-[11px] font-bold uppercase shrink-0">
            Admin
          </span>
        )}
      </header>

      {loading && orderedLevels.length === 0 && !loadError && (
        <div className="space-y-2.5 py-2" role="status" aria-label="Loading movies">
          <div className="h-16 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
          <div className="h-16 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
          <div className="h-16 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-800 dark:text-rose-200 flex items-center justify-between gap-3"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void loadAll({ force: true })}
            className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !loadError && orderedLevels.length === 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-2">
          <p className="font-display font-bold text-base">No movie levels published yet</p>
          <button
            type="button"
            onClick={() => void loadAll({ force: true })}
            className="mt-1 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Single simple ordered list of levels */}
      {orderedLevels.length > 0 && (
        <ol className="space-y-2.5" aria-label="Movie levels">
          {orderedLevels.map((lvl, idx) => {
            const prog = progressByLevel[lvl.id];
            const stars = Math.min(3, Math.max(Number(prog?.stars || 0), Number(prog?.expertStars || 0)));
            const lock = isAdmin
              ? { unlocked: true, requiredTitle: '', message: '' }
              : getLevelLockInfo(lvl, orderedLevels, progressByLevel);
            const isShaking = shakingId === lvl.id;

            const handleTap = () => {
              if (!lock.unlocked) {
                setShakingId(lvl.id);
                window.setTimeout(() => setShakingId(null), 400);
                pushToast(lock.message, 'info');
                return;
              }
              setCinemaMode('type_along');
              setPopupLevel(lvl);
            };

            return (
              <li key={lvl.id}>
                <button
                  type="button"
                  onClick={handleTap}
                  className={`w-full min-h-[64px] px-4 py-3 rounded-2xl border-2 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isShaking ? 'animate-[shake_0.35s_ease-in-out]' : ''
                  } ${
                    !lock.unlocked
                      ? 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-amber-400 text-slate-900 dark:text-white'
                  }`}
                >
                  <div className="min-w-0 flex items-center gap-3">
                    <span className="font-mono-num text-xs font-bold text-slate-400 w-5 shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-display font-bold text-base leading-snug truncate">
                        {lvl.title}
                      </p>
                      {!lock.unlocked && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                          <Lock className="w-3 h-3 shrink-0" />
                          <span>{lock.message}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {lock.unlocked ? (
                    <div className="flex items-center gap-0.5 shrink-0" aria-label={`${stars} stars`}>
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`w-4 h-4 ${
                            n <= stars
                              ? 'fill-amber-400 text-amber-500'
                              : 'fill-slate-200 text-slate-300 dark:fill-slate-800 dark:text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  ) : (
                    <Lock className="w-4 h-4 text-slate-400 shrink-0" aria-label="Locked" />
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      )}

      {/* Simple phone-friendly popup: Title, Best score, 2 modes, Start, Close */}
      {popupLevel && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={popupLevel.title}
          onClick={() => setPopupLevel(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display font-extrabold text-xl leading-tight text-slate-900 dark:text-white">
                {popupLevel.title}
              </h2>
              <button
                type="button"
                onClick={() => setPopupLevel(null)}
                aria-label="Close"
                className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 flex items-center justify-between text-sm">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Best score</span>
              <span className="font-mono-num font-bold flex items-center gap-1.5 text-slate-900 dark:text-white">
                {popupBestAccuracy > 0 ? (
                  <>
                    <Trophy className="w-3.5 h-3.5 text-amber-500" />
                    {popupBestAccuracy}% · {'★'.repeat(popupBestStars)}
                  </>
                ) : (
                  '—'
                )}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {CINEMA_MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCinemaMode(opt.id)}
                  className={`py-2.5 px-3 rounded-xl text-sm font-bold border transition-colors cursor-pointer ${
                    cinemaMode === opt.id
                      ? 'bg-teal-600 border-teal-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPopupLevel(null)}
                className="px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-sm cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                disabled={!popupLock.unlocked || !popupLevel.lines?.length}
                onClick={() => startPlay(popupLevel, cinemaMode, [])}
                className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-display font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                Start
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
