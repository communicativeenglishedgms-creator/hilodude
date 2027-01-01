import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Flag,
  Globe,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Turtle,
  X,
} from 'lucide-react';
import type { SceneLevel, SceneLine, ScenePlayMode, SceneProgressRecord } from '@/src/types/sceneTyping';
import {
  computeCharAccuracy,
  computeDeterministicBlanks,
  computeWpm,
  formatClockSec,
  isLetterMatch,
  normalizeWordLetters,
  parseYouTubeVideoId,
  pickPraiseWord,
} from '@/src/utils/sceneTypingLogic';
import {
  loadYouTubeIframeApi,
  mapYouTubeError,
  type YouTubePlayerLike,
} from '@/src/services/VideoPlayerAdapter';
import {
  CINEMA_MODE_OPTIONS,
  cinemaModeToApiMode,
  loadSavedCinemaWords,
  lookupCinemaWord,
  normalizeCinemaMode,
  saveCinemaWord,
  type CinemaMode,
} from './CinemaTicketPoster';
import {
  readVideoQuality,
  saveVideoQuality,
  type VideoQualityPref,
} from '@/src/utils/deviceCapabilities';

interface SceneTypingStageProps {
  level: SceneLevel;
  initialMode?: ScenePlayMode;
  initialCinemaMode?: CinemaMode;
  autoStartIntro?: boolean;
  weakLineIndices?: number[];
  initialResume?: SceneProgressRecord | null;
  previewMode?: boolean;
  onExit: () => void;
  onSaveResume: (lineIndex: number, draftJson: string) => void;
  onFlagLine?: (line: SceneLine, currentVideoSec: number) => Promise<void> | void;
  onComplete: (result: {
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
  }) => void;
}

const LANG_OPTIONS = [
  { code: 'off', label: 'Off' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
] as const;

interface InlineToken {
  wordIndex: number;
  raw: string;
  clean: string;
  isBlank: boolean;
  prefixPunct: string;
  suffixPunct: string;
}

function buildInlineTokens(
  line: SceneLine,
  _apiMode: ScenePlayMode,
  cinemaMode: CinemaMode
): InlineToken[] {
  const words = String(line.text || '').trim().split(/\s+/).filter(Boolean);

  if (cinemaMode === 'full_hints' || cinemaMode === 'listen_type') {
    // Every word is blanked (full_hints shows first letter & length; listen_type hides all text until answered)
    return words.map((raw, wordIndex) => {
      const prefixMatch = raw.match(/^[^a-zA-Z0-9]+/);
      const suffixMatch = raw.match(/[^a-zA-Z0-9]+$/);
      const prefixPunct = prefixMatch ? prefixMatch[0] : '';
      const suffixPunct = suffixMatch && suffixMatch[0].length < raw.length ? suffixMatch[0] : '';
      const clean = normalizeWordLetters(raw);
      return {
        wordIndex,
        raw,
        clean,
        isBlank: clean.length > 0,
        prefixPunct,
        suffixPunct,
      };
    });
  }

  // fill_blanks: only missing words are typed; surrounding words remain visible
  const precomputed = line.blankWordIndices;
  const blankIndices =
    Array.isArray(precomputed) && precomputed.length > 0
      ? precomputed.filter((i) => i >= 0 && i < words.length)
      : computeDeterministicBlanks(line.text, line.lineIndex, 'easy');
  const blankSet = new Set<number>(blankIndices);

  return words.map((raw, wordIndex) => {
    const prefixMatch = raw.match(/^[^a-zA-Z0-9]+/);
    const suffixMatch = raw.match(/[^a-zA-Z0-9]+$/);
    const prefixPunct = prefixMatch ? prefixMatch[0] : '';
    const suffixPunct = suffixMatch && suffixMatch[0].length < raw.length ? suffixMatch[0] : '';
    const clean = normalizeWordLetters(raw);
    return {
      wordIndex,
      raw,
      clean,
      isBlank: clean.length > 0 && blankSet.has(wordIndex),
      prefixPunct,
      suffixPunct,
    };
  });
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function SceneTypingStage({
  level,
  initialMode = 'easy',
  initialCinemaMode,
  autoStartIntro = false,
  weakLineIndices,
  initialResume,
  previewMode = false,
  onExit,
  onSaveResume,
  onFlagLine,
  onComplete,
}: SceneTypingStageProps) {
  // Active playlist: full level lines, or filtered subset when replaying weak lines
  const activeLines = useMemo(() => {
    if (Array.isArray(weakLineIndices) && weakLineIndices.length > 0) {
      const subset = weakLineIndices
        .map((idx) => level.lines[idx])
        .filter((l): l is SceneLine => Boolean(l));
      if (subset.length > 0) return subset;
    }
    return level.lines;
  }, [level.lines, weakLineIndices]);

  const isWeakReplay = Boolean(Array.isArray(weakLineIndices) && weakLineIndices.length > 0 && activeLines.length < level.lines.length);

  const defaultCinemaMode: CinemaMode = initialCinemaMode
    ? normalizeCinemaMode(initialCinemaMode)
    : initialMode
      ? normalizeCinemaMode(initialMode)
      : 'fill_blanks';

  const startIdx =
    !previewMode &&
    !isWeakReplay &&
    initialResume &&
    initialResume.lastLineIndex > 0 &&
    initialResume.lastLineIndex < activeLines.length
      ? initialResume.lastLineIndex
      : 0;

  const [cinemaMode, setCinemaMode] = useState<CinemaMode>(defaultCinemaMode);
  const mode: ScenePlayMode = cinemaModeToApiMode(cinemaMode);

  const [lineIndex, setLineIndex] = useState(startIdx);
  const [hasStarted, setHasStarted] = useState(false);
  // Opening sequence: 'idle' -> 'tear' -> 'curtain' -> 'countdown' -> 'done' (unmounts permanently so YouTube player/ads are never covered)
  const [curtainPhase, setCurtainPhase] = useState<'idle' | 'tear' | 'curtain' | 'countdown' | 'done'>('idle');
  const [countdownNum, setCountdownNum] = useState(3);
  const [lineTries, setLineTries] = useState(0);
  const [completedLinesSet, setCompletedLinesSet] = useState<number[]>([]);
  const [skippedLinesSet, setSkippedLinesSet] = useState<number[]>([]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [waitingAtEnd, setWaitingAtEnd] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const [slowMode, setSlowMode] = useState(false);
  const [videoQuality, setVideoQuality] = useState<VideoQualityPref>(() => readVideoQuality());
  const [playerError, setPlayerError] = useState('');
  const [playerReady, setPlayerReady] = useState(level.provider === 'html5');
  const [ytRetryCount, setYtRetryCount] = useState(0);
  const [lang, setLang] = useState<string>('ta');
  const [showTranslation, setShowTranslation] = useState(defaultCinemaMode !== 'listen_type');
  const [viewportH, setViewportH] = useState<number | null>(null);
  const [currentSec, setCurrentSec] = useState<number>(() => activeLines[startIdx]?.startSec || level.clipStart || 0);
  const [flaggedLines, setFlaggedLines] = useState<Record<string, boolean>>({});
  const [flagBusy, setFlagBusy] = useState(false);

  // Word meaning + Tamil popover & saved words
  const [selectedWord, setSelectedWord] = useState<{ word: string; meaning: string; tamil: string } | null>(null);
  const [savedWordSet, setSavedWordSet] = useState<Set<string>>(
    () => new Set(loadSavedCinemaWords().map((w) => w.word.toLowerCase()))
  );

  const [typedByWord, setTypedByWord] = useState<Record<number, string>>(() => {
    if (previewMode || isWeakReplay || !initialResume?.resumeDraftJson) return {};
    try {
      const parsed = JSON.parse(initialResume.resumeDraftJson) as {
        lineIndex?: number;
        typed?: Record<number, string>;
        mode?: ScenePlayMode;
      };
      if (parsed.lineIndex === startIdx && (!parsed.mode || parsed.mode === initialMode) && parsed.typed) {
        return parsed.typed;
      }
      return {};
    } catch {
      return {};
    }
  });

  const [wrongFlashKey, setWrongFlashKey] = useState<string | null>(null);
  const [shakeWordIdx, setShakeWordIdx] = useState<number | null>(null);
  const [praiseBurst, setPraiseBurst] = useState<string | null>(null);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [skippedCount, setSkippedCount] = useState(0);
  const [skippedChars, setSkippedChars] = useState(0);
  const [totalChars, setTotalChars] = useState(0);
  const [wrongChars, setWrongChars] = useState(0);
  const [activeTypingMs, setActiveTypingMs] = useState(0);
  const [missedWords, setMissedWords] = useState<string[]>([]);
  const [weakLinesSet, setWeakLinesSet] = useState<number[]>([]);

  const startTimeRef = useRef<number>(Date.now());
  const lastKeyTimeRef = useRef<number | null>(null);
  const activeTypingMsRef = useRef<number>(0);
  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YouTubePlayerLike | null>(null);
  const htmlVideoRef = useRef<HTMLVideoElement | null>(null);
  const hiddenInputRef = useRef<HTMLInputElement | null>(null);

  const isPlayingRef = useRef(false);
  const lineIndexRef = useRef(lineIndex);
  const lineCompletedRef = useRef(false);
  const waitingAtEndRef = useRef(false);
  const manualPausedRef = useRef(false);
  const resumeMountSkippedRef = useRef(false);
  const timingOffsetSec = Math.max(-2, Math.min(2, Number(level.timingOffsetSec || 0)));
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const introTimersRef = useRef<number[]>([]);
  const autoIntroFiredRef = useRef(false);
  const pendingPlayAfterReadyRef = useRef<{ seekSec: number; rate?: number } | null>(null);
  const ignoreEndPauseUntilRef = useRef<number>(0);
  const playerReadyRef = useRef(level.provider === 'html5');
  const finishedRef = useRef(false);
  const lastWrongTryAtRef = useRef<number>(0);
  const wrongFlashTimerRef = useRef<number | null>(null);
  const isComposingRef = useRef(false);

  const statsRef = useRef({
    skippedChars: 0,
    skippedCount: 0,
    wrongChars: 0,
    totalChars: 0,
    hintsUsed: 0,
    score: 0,
    maxCombo: 0,
    missedWords: [] as string[],
    weakLines: [] as number[],
  });

  useEffect(() => {
    statsRef.current = {
      skippedChars,
      skippedCount,
      wrongChars,
      totalChars,
      hintsUsed,
      score,
      maxCombo,
      missedWords,
      weakLines: weakLinesSet,
    };
  }, [hintsUsed, maxCombo, missedWords, score, skippedChars, skippedCount, totalChars, weakLinesSet, wrongChars]);

  const prevLine = lineIndex > 0 ? activeLines[lineIndex - 1] : undefined;
  const currentLine = activeLines[lineIndex];
  const nextLine = activeLines[lineIndex + 1];
  const youtubeId = useMemo(
    () => (level.provider === 'youtube' ? parseYouTubeVideoId(level.youtubeVideoId || level.videoUrl) : ''),
    [level.provider, level.youtubeVideoId, level.videoUrl]
  );

  const totalDurationSec = useMemo(() => {
    if (activeLines.length === 0) return Math.max(0, level.durationSec || 0);
    const firstStart = activeLines[0].startSec || 0;
    const lastEnd = activeLines[activeLines.length - 1].endSec || level.clipEnd || level.durationSec || 0;
    return Math.max(0, lastEnd - firstStart);
  }, [activeLines, level.clipEnd, level.durationSec]);

  const elapsedDisplaySec = useMemo(() => {
    const firstStart = activeLines[0]?.startSec || 0;
    return Math.max(0, Math.min(totalDurationSec, currentSec - firstStart));
  }, [activeLines, currentSec, totalDurationSec]);

  const tokens = useMemo<InlineToken[]>(() => {
    if (!currentLine) return [];
    return buildInlineTokens(currentLine, mode, cinemaMode);
  }, [cinemaMode, currentLine, mode]);

  const blankTokens = useMemo(() => tokens.filter((t) => t.isBlank), [tokens]);

  const cursor = useMemo(() => {
    for (const tok of blankTokens) {
      const typed = typedByWord[tok.wordIndex] || '';
      if (typed.length < tok.clean.length) {
        return { wordIndex: tok.wordIndex, charIndex: typed.length, token: tok };
      }
    }
    return null;
  }, [blankTokens, typedByWord]);

  const lineCompleted = Boolean(currentLine && blankTokens.length > 0 && cursor === null);
  const progressPct =
    activeLines.length > 0
      ? Math.min(100, Math.round(((lineIndex + (lineCompleted ? 1 : 0)) / activeLines.length) * 100))
      : 0;

  const liveWpm = computeWpm(totalChars, activeTypingMs);
  const liveAccuracy =
    totalChars + skippedChars > 0 ? computeCharAccuracy(totalChars, wrongChars, hintsUsed, skippedChars) : 100;

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);
  useEffect(() => {
    lineIndexRef.current = lineIndex;
  }, [lineIndex]);
  useEffect(() => {
    lineCompletedRef.current = lineCompleted;
  }, [lineCompleted]);
  useEffect(() => {
    waitingAtEndRef.current = waitingAtEnd;
  }, [waitingAtEnd]);
  useEffect(() => {
    manualPausedRef.current = manualPaused;
  }, [manualPaused]);
  useEffect(() => {
    playerReadyRef.current = playerReady;
  }, [playerReady]);

  const clearIntroTimers = useCallback(() => {
    introTimersRef.current.forEach((id) => window.clearTimeout(id));
    introTimersRef.current = [];
  }, []);

  // Clear pending timers & mic on unmount
  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
      }
      if (wrongFlashTimerRef.current !== null) {
        window.clearTimeout(wrongFlashTimerRef.current);
      }
      clearIntroTimers();
    };
  }, [clearIntroTimers]);

  // Keep stage visible above mobile virtual keyboard
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const update = () => setViewportH(Math.round(vv.height));
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);

  const focusInput = useCallback(() => {
    window.setTimeout(() => {
      hiddenInputRef.current?.focus({ preventScroll: true });
    }, 20);
  }, []);

  const getPlayerTime = useCallback((): number | null => {
    try {
      if (level.provider === 'youtube' && ytPlayerRef.current && typeof ytPlayerRef.current.getCurrentTime === 'function') {
        const t = ytPlayerRef.current.getCurrentTime();
        return Number.isFinite(t) ? t : null;
      }
      if (level.provider === 'html5' && htmlVideoRef.current) {
        return Number.isFinite(htmlVideoRef.current.currentTime) ? htmlVideoRef.current.currentTime : null;
      }
    } catch {
      return null;
    }
    return null;
  }, [level.provider]);

  const pausePlayback = useCallback(
    (reason: 'manual' | 'end_wait' | 'system' = 'system') => {
      // Bug fix: cancelling auto-advance prevents a paused clip from jumping lines 650ms later
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
      if (reason === 'manual') {
        setManualPaused(true);
        manualPausedRef.current = true;
      } else if (reason === 'end_wait') {
        setWaitingAtEnd(true);
        waitingAtEndRef.current = true;
      }
      setIsPlaying(false);
      isPlayingRef.current = false;
      try {
        if (level.provider === 'youtube' && ytPlayerRef.current) {
          ytPlayerRef.current.pauseVideo();
        } else if (level.provider === 'html5' && htmlVideoRef.current) {
          htmlVideoRef.current.pause();
        }
      } catch {
        // ignore player teardown race
      }
    },
    [level.provider]
  );

  const resumePlayback = useCallback(
    (seekToSec?: number, rate?: number) => {
      const playRate = typeof rate === 'number' ? rate : slowMode ? 0.75 : 1;
      setHasStarted(true);
      setManualPaused(false);
      manualPausedRef.current = false;
      setWaitingAtEnd(false);
      waitingAtEndRef.current = false;
      setPlayerError('');

      // If player is still loading (e.g. during fast auto-start intro), queue playback for onReady/onCanPlay
      const ytMissing = level.provider === 'youtube' && (!ytPlayerRef.current || !playerReadyRef.current);
      const htmlMissing = level.provider === 'html5' && !htmlVideoRef.current;
      if (ytMissing || htmlMissing) {
        pendingPlayAfterReadyRef.current = {
          seekSec: Math.max(0, typeof seekToSec === 'number' ? seekToSec : currentLine?.startSec || 0),
          rate: playRate,
        };
        if (typeof seekToSec === 'number') {
          setCurrentSec(Math.max(0, seekToSec));
        }
        return;
      }

      pendingPlayAfterReadyRef.current = null;
      setIsPlaying(true);
      isPlayingRef.current = true;
      try {
        if (level.provider === 'youtube' && ytPlayerRef.current) {
          ytPlayerRef.current.setPlaybackRate(playRate);
          if (typeof seekToSec === 'number') {
            ignoreEndPauseUntilRef.current = Date.now() + 900;
            ytPlayerRef.current.seekTo(Math.max(0, seekToSec), true);
            setCurrentSec(Math.max(0, seekToSec));
          }
          ytPlayerRef.current.playVideo();
        } else if (level.provider === 'html5' && htmlVideoRef.current) {
          htmlVideoRef.current.playbackRate = playRate;
          if (typeof seekToSec === 'number') {
            ignoreEndPauseUntilRef.current = Date.now() + 900;
            htmlVideoRef.current.currentTime = Math.max(0, seekToSec);
            setCurrentSec(Math.max(0, seekToSec));
          }
          void htmlVideoRef.current.play().catch(() => {
            setIsPlaying(false);
            isPlayingRef.current = false;
          });
        }
      } catch {
        setIsPlaying(false);
        isPlayingRef.current = false;
      }
      focusInput();
    },
    [currentLine?.startSec, focusInput, level.provider, slowMode]
  );

  // Brief cinema intro: ticket tear -> lights dim & velvet curtains open -> 3-2-1 countdown -> unmount overlay permanently (~2s total, skippable)
  const startCinemaShow = useCallback(() => {
    if (!currentLine) return;
    setHasStarted(true);
    if (prefersReducedMotion()) {
      clearIntroTimers();
      setCurtainPhase('done');
      resumePlayback(currentLine.startSec);
      return;
    }
    clearIntroTimers();
    setCurtainPhase('tear');
    setCountdownNum(3);

    const t0 = window.setTimeout(() => {
      setCurtainPhase('curtain');
    }, 480);
    const t1 = window.setTimeout(() => {
      setCurtainPhase('countdown');
      setCountdownNum(3);
    }, 980);
    const t2 = window.setTimeout(() => setCountdownNum(2), 1320);
    const t3 = window.setTimeout(() => setCountdownNum(1), 1650);
    const t4 = window.setTimeout(() => {
      setCurtainPhase('done');
      resumePlayback(currentLine.startSec);
    }, 1980);
    introTimersRef.current = [t0, t1, t2, t3, t4];
  }, [clearIntroTimers, currentLine, resumePlayback]);

  const skipIntro = useCallback(() => {
    if (!currentLine) return;
    clearIntroTimers();
    setHasStarted(true);
    setCurtainPhase('done');
    resumePlayback(currentLine.startSec);
  }, [clearIntroTimers, currentLine, resumePlayback]);

  // Auto-start entering sequence once on mount when launched from lobby / next level / watch again
  useEffect(() => {
    if (!autoStartIntro || autoIntroFiredRef.current || !currentLine) return;
    autoIntroFiredRef.current = true;
    startCinemaShow();
  }, [autoStartIntro, currentLine, startCinemaShow]);

  // Guard against tab switching — pause cleanly while hidden
  useEffect(() => {
    const onVis = () => {
      if (document.hidden && isPlayingRef.current) {
        pausePlayback('manual');
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [pausePlayback]);

  // Mount YouTube IFrame Player API once per video (with safe try/catch + 10s load timeout)
  useEffect(() => {
    if (level.provider !== 'youtube') return;
    if (!youtubeId) {
      setPlayerError('This scene does not have a valid YouTube video ID yet.');
      setPlayerReady(false);
      return;
    }

    let disposed = false;
    let readySeen = false;
    setPlayerError('');
    setPlayerReady(false);

    const readyTimeout = window.setTimeout(() => {
      if (!disposed && !readySeen) {
        setPlayerError('The video player took too long to load. Tap Retry or continue typing the line below.');
      }
    }, 10000);

    void loadYouTubeIframeApi().then((ok) => {
      if (disposed) return;
      if (!ok || !window.YT?.Player || !ytHostRef.current) {
        setPlayerError('Could not load the YouTube player. Check your internet connection and tap Retry.');
        return;
      }
      try {
        ytHostRef.current.innerHTML = '';
        const mount = document.createElement('div');
        ytHostRef.current.appendChild(mount);
        ytPlayerRef.current = new window.YT.Player(mount, {
          videoId: youtubeId,
          playerVars: {
            controls: 1,
            modestbranding: 1,
            rel: 0,
            iv_load_policy: 3,
            disablekb: 1,
            playsinline: 1,
            cc_load_policy: 0,
            fs: 1,
          },
          events: {
            onReady: () => {
              if (disposed) return;
              readySeen = true;
              window.clearTimeout(readyTimeout);
              playerReadyRef.current = true;
              setPlayerReady(true);
              setPlayerError('');
              try {
                const iframe = ytHostRef.current?.querySelector('iframe');
                if (iframe) {
                  iframe.setAttribute('allowfullscreen', 'true');
                  iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
                }
              } catch {
                // ignore attribute assignment error
              }
              try {
                const pending = pendingPlayAfterReadyRef.current;
                const initStart = Math.max(
                  0,
                  pending ? pending.seekSec : activeLines[startIdx]?.startSec || level.clipStart || 0
                );
                if (pending) {
                  pendingPlayAfterReadyRef.current = null;
                  ignoreEndPauseUntilRef.current = Date.now() + 450;
                  if (typeof pending.rate === 'number') {
                    ytPlayerRef.current?.setPlaybackRate(pending.rate);
                  }
                  ytPlayerRef.current?.seekTo(initStart, true);
                  setCurrentSec(initStart);
                  ytPlayerRef.current?.playVideo();
                  setIsPlaying(true);
                  isPlayingRef.current = true;
                  focusInput();
                } else {
                  ytPlayerRef.current?.seekTo(initStart, true);
                  ytPlayerRef.current?.pauseVideo();
                }
              } catch {
                // ignore
              }
            },
            onStateChange: (ev) => {
              if (disposed) return;
              const state = Number(ev.data);
              if (state === 1) {
                setIsBuffering(false);
                setIsPlaying(true);
                isPlayingRef.current = true;
              } else if (state === 3) {
                setIsBuffering(true);
              } else if (state === 2 || state === 0) {
                setIsBuffering(false);
                setIsPlaying(false);
                isPlayingRef.current = false;
              }
            },
            onError: (ev) => {
              if (disposed) return;
              readySeen = true;
              window.clearTimeout(readyTimeout);
              setIsBuffering(false);
              setPlayerError(mapYouTubeError(Number(ev.data)).message);
              setIsPlaying(false);
              isPlayingRef.current = false;
            },
          },
        });
      } catch {
        setPlayerError('Could not initialize the video player. Tap Retry.');
      }
    });

    return () => {
      disposed = true;
      window.clearTimeout(readyTimeout);
      try {
        ytPlayerRef.current?.destroy();
      } catch {
        // ignore
      }
      ytPlayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level.provider, youtubeId, ytRetryCount]);

  const recordWeakLine = useCallback((idxInActive: number) => {
    const lineObj = activeLines[idxInActive];
    const origIdx = lineObj ? level.lines.findIndex((l) => l.id === lineObj.id) : idxInActive;
    const target = origIdx >= 0 ? origIdx : idxInActive;
    setWeakLinesSet((prev) => (prev.includes(target) ? prev : [...prev, target]));
  }, [activeLines, level.lines]);

  const finishLevel = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    pausePlayback('system');
    const s = statsRef.current;
    const durationSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    const accuracy = computeCharAccuracy(s.totalChars, s.wrongChars, s.hintsUsed, s.skippedChars);
    const wpm = computeWpm(s.totalChars, activeTypingMsRef.current);
    onComplete({
      mode,
      accuracy,
      wpm,
      score: s.score,
      maxCombo: s.maxCombo,
      hintsUsed: s.hintsUsed,
      skippedCount: s.skippedCount,
      totalChars: s.totalChars,
      wrongChars: s.wrongChars,
      missedWords: s.missedWords,
      weakLineIndices: s.weakLines,
      durationSec,
    });
  }, [mode, onComplete, pausePlayback]);

  const loadLine = useCallback(
    (nextIdx: number, seekAndPlay: boolean) => {
      if (nextIdx >= activeLines.length) {
        finishLevel();
        return;
      }
      setSelectedWord(null);
      setLineIndex(nextIdx);
      lineIndexRef.current = nextIdx;
      setTypedByWord({});
      setLineTries(0);
      setPraiseBurst(null);
      setWaitingAtEnd(false);
      waitingAtEndRef.current = false;
      lineCompletedRef.current = false;

      if (seekAndPlay) {
        const targetLine = activeLines[nextIdx];
        if (targetLine) {
          resumePlayback(targetLine.startSec);
        }
      }
    },
    [activeLines, finishLevel, resumePlayback]
  );

  // Precision 40ms poll with seek/ad resync & stale-seek guard
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!isPlayingRef.current || finishedRef.current) return;
      const nowSec = getPlayerTime();
      if (nowSec === null || !Number.isFinite(nowSec) || nowSec < -0.5) return;
      const effectiveSec = nowSec + timingOffsetSec;
      setCurrentSec(Math.max(0, nowSec));

      // Guard against stale getCurrentTime() right after seekTo()
      if (Date.now() < ignoreEndPauseUntilRef.current) return;

      const idx = lineIndexRef.current;
      const line = activeLines[idx];
      if (!line) return;
      const upcoming = activeLines[idx + 1];

      // Handle manual scrub ahead OR backward, or post-ad time jump cleanly
      if (effectiveSec > line.endSec + 1.5 || effectiveSec < line.startSec - 1.5) {
        const matchIdx = activeLines.findIndex(
          (l) => effectiveSec >= l.startSec - 0.15 && effectiveSec <= l.endSec + 0.15
        );
        if (matchIdx >= 0 && matchIdx !== idx) {
          loadLine(matchIdx, false);
          return;
        }
      }

      if (lineCompletedRef.current) {
        if (upcoming) {
          if (effectiveSec >= upcoming.startSec - 0.05) {
            loadLine(idx + 1, false);
          }
        } else if (effectiveSec >= line.endSec - 0.05) {
          finishLevel();
        }
        return;
      }

      if (effectiveSec >= line.endSec - 0.04) {
        pausePlayback('end_wait');
        focusInput();
      }
    }, 40);
    return () => window.clearInterval(timer);
  }, [activeLines, finishLevel, focusInput, getPlayerTime, loadLine, pausePlayback, timingOffsetSec]);

  // Persist resume state only after user interaction
  useEffect(() => {
    if (previewMode || isWeakReplay || !currentLine) return;
    if (!resumeMountSkippedRef.current) {
      resumeMountSkippedRef.current = true;
      return;
    }
    const draftJson = JSON.stringify({ lineIndex, mode, typed: typedByWord });
    onSaveResume(lineIndex, draftJson);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineIndex, mode, typedByWord, previewMode, isWeakReplay]);

  const triggerLineCompleted = useCallback(
    (finalCombo: number) => {
      setPraiseBurst(pickPraiseWord(finalCombo, lineIndexRef.current));
      lineCompletedRef.current = true;
      const idx = lineIndexRef.current;
      setCompletedLinesSet((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
      const isLast = idx + 1 >= activeLines.length;

      if (isPlayingRef.current) {
        if (autoAdvanceTimerRef.current !== null) window.clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = window.setTimeout(() => {
          setPraiseBurst(null);
        }, 700);
        if (isLast) {
          const nowSec = getPlayerTime();
          const line = activeLines[idx];
          if (nowSec !== null && line && nowSec >= line.endSec - 0.2) {
            finishLevel();
          }
        }
        return;
      }

      if (autoAdvanceTimerRef.current !== null) window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = window.setTimeout(() => {
        autoAdvanceTimerRef.current = null;
        if (isLast) {
          finishLevel();
        } else {
          loadLine(idx + 1, true);
        }
      }, 650);
    },
    [activeLines, finishLevel, getPlayerTime, loadLine]
  );

  const recordActiveTyping = useCallback(() => {
    const now = Date.now();
    if (lastKeyTimeRef.current !== null) {
      const gap = now - lastKeyTimeRef.current;
      if (gap > 0 && gap <= 4000) {
        activeTypingMsRef.current += gap;
        setActiveTypingMs(activeTypingMsRef.current);
      }
    } else {
      activeTypingMsRef.current += 250;
      setActiveTypingMs(activeTypingMsRef.current);
    }
    lastKeyTimeRef.current = now;
  }, []);

  const handleTypedChar = useCallback(
    (rawChar: string) => {
      if (!currentLine || !cursor || lineCompletedRef.current || finishedRef.current) return;
      if (rawChar.length !== 1 || !/[a-zA-Z0-9]/.test(rawChar)) return;

      const expected = cursor.token.clean[cursor.charIndex];
      if (!expected) return;

      recordActiveTyping();

      if (isLetterMatch(rawChar, expected)) {
        const nextTyped = (typedByWord[cursor.wordIndex] || '') + expected;
        const updatedTyped = { ...typedByWord, [cursor.wordIndex]: nextTyped };
        const nextCombo = combo + 1;
        const nextMaxCombo = Math.max(maxCombo, nextCombo);
        const nextTotal = totalChars + 1;
        const nextScore = score + (cinemaMode === 'listen_type' ? 18 : cinemaMode === 'full_hints' ? 14 : 10) + Math.min(20, nextCombo * 2);

        setTypedByWord(updatedTyped);
        setCombo(nextCombo);
        setMaxCombo(nextMaxCombo);
        setTotalChars(nextTotal);
        setScore(nextScore);

        statsRef.current = {
          ...statsRef.current,
          totalChars: nextTotal,
          score: nextScore,
          maxCombo: nextMaxCombo,
        };

        const allDone = blankTokens.every((tok) => (updatedTyped[tok.wordIndex] || '').length >= tok.clean.length);
        if (allDone) {
          triggerLineCompleted(nextCombo);
        }
      } else {
        setCombo(0);
        setWrongChars((w) => w + 1);
        // Burst guard: don't count rapid double-taps as separate skip-unlock tries
        const now = Date.now();
        if (now - lastWrongTryAtRef.current >= 450) {
          lastWrongTryAtRef.current = now;
          setLineTries((t) => t + 1);
        }
        recordWeakLine(lineIndexRef.current);
        setWrongFlashKey(`${cursor.wordIndex}:${cursor.charIndex}`);
        setShakeWordIdx(cursor.wordIndex);
        setMissedWords((prev) => (prev.includes(cursor.token.clean) ? prev : [...prev, cursor.token.clean]));
        if (wrongFlashTimerRef.current !== null) window.clearTimeout(wrongFlashTimerRef.current);
        wrongFlashTimerRef.current = window.setTimeout(() => {
          wrongFlashTimerRef.current = null;
          setWrongFlashKey(null);
          setShakeWordIdx(null);
        }, 320);
      }
    },
    [
      blankTokens,
      cinemaMode,
      combo,
      currentLine,
      cursor,
      maxCombo,
      recordActiveTyping,
      recordWeakLine,
      score,
      totalChars,
      triggerLineCompleted,
      typedByWord,
    ]
  );

  const handleBackspace = useCallback(() => {
    if (!currentLine || lineCompletedRef.current || finishedRef.current) return;
    // Remove last typed letter in the active (or previous non-empty) blank word
    for (let i = blankTokens.length - 1; i >= 0; i--) {
      const tok = blankTokens[i];
      const val = typedByWord[tok.wordIndex] || '';
      if (val.length > 0) {
        setTypedByWord({ ...typedByWord, [tok.wordIndex]: val.slice(0, -1) });
        return;
      }
    }
  }, [blankTokens, currentLine, typedByWord]);

  const handleReplay = useCallback(() => {
    if (!currentLine) return;
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    setSlowMode(false);
    setCurtainPhase('done');
    resumePlayback(currentLine.startSec, 1);
  }, [currentLine, resumePlayback]);

  const handleSlowReplay = useCallback(() => {
    if (!currentLine) return;
    setSlowMode((prev) => {
      const next = !prev;
      setCurtainPhase('done');
      resumePlayback(currentLine.startSec, next ? 0.75 : 1);
      return next;
    });
  }, [currentLine, resumePlayback]);

  const handleTogglePlayPause = useCallback(() => {
    if (!currentLine) return;
    if (!hasStarted) {
      startCinemaShow();
      return;
    }
    if (isPlayingRef.current) {
      pausePlayback('manual');
    } else {
      const nowSec = getPlayerTime();
      const target =
        waitingAtEndRef.current || nowSec === null || nowSec >= currentLine.endSec - 0.1
          ? currentLine.startSec
          : undefined;
      resumePlayback(target);
    }
  }, [currentLine, getPlayerTime, hasStarted, pausePlayback, resumePlayback, startCinemaShow]);

  const handlePrevLine = useCallback(() => {
    if (lineIndex <= 0) return;
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    loadLine(lineIndex - 1, true);
  }, [lineIndex, loadLine]);

  const handleNextLine = useCallback(() => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    if (lineIndex + 1 >= activeLines.length) {
      finishLevel();
      return;
    }
    loadLine(lineIndex + 1, true);
  }, [activeLines.length, finishLevel, lineIndex, loadLine]);

  const handleSkipLine = useCallback(() => {
    if (!currentLine || finishedRef.current) return;
    if (!lineCompletedRef.current && lineTries < 3) return;
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }

    if (!lineCompletedRef.current) {
      let remainingChars = 0;
      const newMissed: string[] = [];
      for (const tok of blankTokens) {
        const typedLen = (typedByWord[tok.wordIndex] || '').length;
        if (typedLen < tok.clean.length) {
          remainingChars += tok.clean.length - typedLen;
          if (!missedWords.includes(tok.clean)) newMissed.push(tok.clean);
        }
      }
      const nextSkippedCount = skippedCount + 1;
      const nextSkippedChars = skippedChars + remainingChars;
      const mergedMissed = newMissed.length > 0 ? [...missedWords, ...newMissed] : missedWords;
      setSkippedCount(nextSkippedCount);
      setSkippedChars(nextSkippedChars);
      setMissedWords(mergedMissed);
      setCombo(0);
      recordWeakLine(lineIndexRef.current);
      setSkippedLinesSet((prev) =>
        prev.includes(lineIndexRef.current) ? prev : [...prev, lineIndexRef.current]
      );
      statsRef.current = {
        ...statsRef.current,
        skippedCount: nextSkippedCount,
        skippedChars: nextSkippedChars,
        missedWords: mergedMissed,
      };
    }

    if (lineIndex + 1 >= activeLines.length) {
      finishLevel();
      return;
    }
    loadLine(lineIndex + 1, true);
  }, [
    activeLines.length,
    blankTokens,
    currentLine,
    finishLevel,
    lineIndex,
    lineTries,
    loadLine,
    missedWords,
    recordWeakLine,
    skippedChars,
    skippedCount,
    typedByWord,
  ]);

  const handleHint = useCallback(() => {
    // Strictly no hints in Listen and Type mode
    if (cinemaMode === 'listen_type') return;
    if (!currentLine || !cursor || lineCompletedRef.current || finishedRef.current) return;
    const expected = cursor.token.clean[cursor.charIndex];
    if (!expected) return;
    const updatedTyped = {
      ...typedByWord,
      [cursor.wordIndex]: (typedByWord[cursor.wordIndex] || '') + expected,
    };
    const nextHints = hintsUsed + 1;
    setHintsUsed(nextHints);
    setCombo(0);
    recordWeakLine(lineIndexRef.current);
    setMissedWords((prev) => (prev.includes(cursor.token.clean) ? prev : [...prev, cursor.token.clean]));
    setTypedByWord(updatedTyped);

    statsRef.current = {
      ...statsRef.current,
      hintsUsed: nextHints,
    };

    const allDone = blankTokens.every((tok) => (updatedTyped[tok.wordIndex] || '').length >= tok.clean.length);
    if (allDone) {
      triggerLineCompleted(0);
    }
    focusInput();
  }, [
    blankTokens,
    cinemaMode,
    currentLine,
    cursor,
    focusInput,
    hintsUsed,
    recordWeakLine,
    triggerLineCompleted,
    typedByWord,
  ]);

  const handleFlagMistimed = useCallback(async () => {
    if (!currentLine || !onFlagLine || flagBusy || flaggedLines[currentLine.id]) return;
    setFlagBusy(true);
    try {
      const nowSec = getPlayerTime() ?? currentLine.startSec;
      await onFlagLine(currentLine, nowSec);
      setFlaggedLines((prev) => ({ ...prev, [currentLine.id]: true }));
    } finally {
      setFlagBusy(false);
      focusInput();
    }
  }, [currentLine, flagBusy, flaggedLines, focusInput, getPlayerTime, onFlagLine]);

  const handleWordTap = useCallback(
    (rawWord: string) => {
      const info = lookupCinemaWord(rawWord, currentLine?.translations?.ta);
      if (!info.word) return;
      setSelectedWord(info);
    },
    [currentLine?.translations?.ta]
  );

  const handleSaveSelectedWord = useCallback(() => {
    if (!selectedWord) return;
    const next = saveCinemaWord({
      word: selectedWord.word,
      meaning: selectedWord.meaning,
      tamil: selectedWord.tamil,
      sceneTitle: level.title,
      savedAt: new Date().toISOString(),
    });
    setSavedWordSet(new Set(next.map((w) => w.word.toLowerCase())));
  }, [level.title, selectedWord]);

  // Global keyboard shortcuts: Enter next, Ctrl+R replay, Esc exit (plus Tab replay, Shift+Tab 0.75x, Ctrl+H hint)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        pausePlayback('system');
        onExit();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        handleReplay();
        return;
      }
      if (e.key === 'Enter') {
        const introActive =
          curtainPhase === 'tear' || curtainPhase === 'curtain' || curtainPhase === 'countdown';
        if (introActive) {
          e.preventDefault();
          skipIntro();
          return;
        }
        if (!hasStarted) {
          e.preventDefault();
          startCinemaShow();
          return;
        }
        if (lineCompletedRef.current) {
          e.preventDefault();
          handleNextLine();
          return;
        }
        focusInput();
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        if (e.shiftKey) handleSlowReplay();
        else handleReplay();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        if (cinemaMode !== 'listen_type') handleHint();
        return;
      }
      if (e.target === hiddenInputRef.current) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
        return;
      }
      if (e.key === ' ') {
        const introActive =
          curtainPhase === 'tear' || curtainPhase === 'curtain' || curtainPhase === 'countdown';
        if (introActive) {
          e.preventDefault();
          skipIntro();
          return;
        }
        if (!hasStarted || lineCompletedRef.current) {
          e.preventDefault();
          handleTogglePlayPause();
        }
        return;
      }
      if (e.key.length === 1 && /[a-zA-Z0-9]/.test(e.key)) {
        e.preventDefault();
        handleTypedChar(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    cinemaMode,
    curtainPhase,
    focusInput,
    handleBackspace,
    handleHint,
    handleNextLine,
    handleReplay,
    handleSlowReplay,
    handleTogglePlayPause,
    handleTypedChar,
    hasStarted,
    onExit,
    pausePlayback,
    skipIntro,
    startCinemaShow,
  ]);

  const handleCinemaModeSwitch = useCallback(
    (nextMode: CinemaMode) => {
      if (nextMode === cinemaMode) return;
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
      setCinemaMode(nextMode);
      setTypedByWord({});
      setLineTries(0);
      setWaitingAtEnd(false);
      waitingAtEndRef.current = false;
      setShowTranslation(nextMode !== 'listen_type');
      lineCompletedRef.current = false;
      focusInput();
    },
    [cinemaMode, focusInput]
  );

  const canShowTranslation =
    showTranslation &&
    lang !== 'off' &&
    (cinemaMode !== 'listen_type' || lineCompleted) &&
    Boolean(currentLine?.translations?.[lang]);
  const activeTranslation = canShowTranslation ? currentLine?.translations?.[lang] || '' : '';

  if (!currentLine) {
    return (
      <div className="fixed inset-0 z-50 bg-[#070B14] text-slate-100 flex flex-col items-center justify-center p-6 text-center gap-4">
        <AlertTriangle className="w-10 h-10 text-amber-400" />
        <h2 className="font-display font-bold text-xl">{level.title}</h2>
        <p className="text-sm text-slate-300 max-w-md">
          This scene does not have timed dialogue lines yet. Upload a transcript in Admin to play it.
        </p>
        <button
          type="button"
          onClick={onExit}
          className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
        >
          Back to tickets
        </button>
      </div>
    );
  }

  const lightsDimmed =
    curtainPhase === 'tear' || curtainPhase === 'curtain' || curtainPhase === 'countdown';
  const showIntroOverlay =
    curtainPhase === 'tear' || curtainPhase === 'curtain' || curtainPhase === 'countdown';
  const isWordSaved = selectedWord ? savedWordSet.has(selectedWord.word.toLowerCase()) : false;
  const isCompactMobile = Boolean(viewportH && viewportH < 560);
  const canSkipLine = lineCompleted || lineTries >= 3;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col overflow-hidden select-none transition-colors duration-500 ${
        lightsDimmed ? 'bg-[#030509] text-white' : 'bg-[#120709] text-slate-100'
      }`}
      style={viewportH ? { height: `${viewportH}px` } : { height: '100dvh' }}
      onClick={() => focusInput()}
    >
      <style>{`
        @keyframes cinemaTearLeft {
          0% { transform: translateX(0) rotate(0deg); opacity: 1; }
          100% { transform: translateX(-28%) rotate(-9deg); opacity: 0.92; }
        }
        @keyframes cinemaTearRight {
          0% { transform: translateX(0) rotate(0deg); opacity: 1; }
          100% { transform: translateX(28%) rotate(7deg); opacity: 0.92; }
        }
        @keyframes cinemaComboPop {
          0% { transform: scale(0.9); }
          50% { transform: scale(1.08); }
          100% { transform: scale(1); }
        }
        .cinema-tear-left { animation: cinemaTearLeft 0.48s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .cinema-tear-right { animation: cinemaTearRight 0.48s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .cinema-combo-pop { animation: cinemaComboPop 0.25s ease-out; }
        @media (prefers-reduced-motion: reduce) {
          .cinema-tear-left, .cinema-tear-right, .cinema-combo-pop { animation: none !important; }
        }
      `}</style>
      {/* Uncontrolled hidden input keeps mobile virtual keyboard (Gboard/iOS/IME) responsive without swallowing keys */}
      <input
        ref={hiddenInputRef}
        type="text"
        inputMode="text"
        autoCapitalize="none"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        aria-label="Type missing letters"
        defaultValue=""
        onCompositionStart={() => {
          isComposingRef.current = true;
        }}
        onCompositionEnd={(e) => {
          isComposingRef.current = false;
          const val = e.currentTarget.value;
          e.currentTarget.value = '';
          for (const ch of val) {
            if (/[a-zA-Z0-9]/.test(ch)) handleTypedChar(ch);
          }
        }}
        onInput={(e) => {
          if (isComposingRef.current) return;
          const val = e.currentTarget.value;
          e.currentTarget.value = '';
          for (const ch of val) {
            if (/[a-zA-Z0-9]/.test(ch)) handleTypedChar(ch);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Backspace') {
            e.preventDefault();
            handleBackspace();
          }
        }}
        className="fixed top-0 left-0 w-px h-px opacity-0 pointer-events-none"
      />

      {/* Minimal dark cinema header with always-visible Exit */}
      <header className="shrink-0 h-12 px-3 sm:px-5 flex items-center justify-between gap-2 bg-black/50 border-b border-white/10">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              pausePlayback('system');
              onExit();
            }}
            aria-label="Exit cinema player"
            className="h-8 px-2.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-100 text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Exit</span>
          </button>
          <h1 className="font-display font-bold text-sm sm:text-base truncate text-white">
            {level.title}
          </h1>
          {isWeakReplay && (
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30 shrink-0">
              Weak Lines
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onFlagLine && (
            <button
              type="button"
              disabled={flagBusy || Boolean(flaggedLines[currentLine.id])}
              onClick={(e) => {
                e.stopPropagation();
                void handleFlagMistimed();
              }}
              title={flaggedLines[currentLine.id] ? 'Line flagged for review' : 'Flag mistimed line'}
              aria-label="Flag mistimed line"
              className={`h-7 px-2 rounded-full inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer transition-colors ${
                flaggedLines[currentLine.id]
                  ? 'text-teal-300 bg-teal-500/20'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <Flag className="w-3 h-3" />
              <span className="hidden sm:inline">{flaggedLines[currentLine.id] ? 'Flagged' : 'Flag'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Main cinema layout: Video pinned above mobile keyboard -> status/progress dots -> controls -> mode selector -> big subtitles */}
      <main
        className={`flex-1 min-h-0 flex flex-col items-center px-3 sm:px-6 pb-2.5 max-w-5xl w-full mx-auto overflow-hidden ${
          isCompactMobile ? 'pt-1 gap-1' : 'pt-2 gap-2'
        }`}
      >
        {/* 1. Large 16:9 Cinema Screen — YouTube player, controls & ads are NEVER covered once playing */}
        <div
          className="w-full min-w-0 flex items-center justify-center shrink-0"
          style={{ maxHeight: isCompactMobile ? 'min(36vh, 190px)' : 'min(48dvh, 420px)' }}
        >
          <div
            className="relative w-full aspect-video rounded-[6px] overflow-hidden bg-black border-2 border-[#D9931E] mx-auto"
            style={{
              maxWidth: isCompactMobile
                ? 'min(100%, calc(min(36vh, 190px) * 16 / 9))'
                : 'min(100%, calc(min(48dvh, 420px) * 16 / 9))',
            }}
          >
            {level.provider === 'youtube' ? (
              <div ref={ytHostRef} className="w-full h-full [&_iframe]:w-full [&_iframe]:h-full pointer-events-auto" />
            ) : (
              <video
                ref={htmlVideoRef}
                src={level.videoUrl}
                playsInline
                controls
                preload="auto"
                onCanPlay={() => {
                  playerReadyRef.current = true;
                  setPlayerReady(true);
                  const pending = pendingPlayAfterReadyRef.current;
                  if (pending && htmlVideoRef.current) {
                    pendingPlayAfterReadyRef.current = null;
                    ignoreEndPauseUntilRef.current = Date.now() + 450;
                    if (typeof pending.rate === 'number') {
                      htmlVideoRef.current.playbackRate = pending.rate;
                    }
                    htmlVideoRef.current.currentTime = Math.max(0, pending.seekSec);
                    setCurrentSec(Math.max(0, pending.seekSec));
                    void htmlVideoRef.current.play().catch(() => {
                      setIsPlaying(false);
                      isPlayingRef.current = false;
                    });
                  }
                }}
                onPlay={() => {
                  setIsPlaying(true);
                  isPlayingRef.current = true;
                }}
                onPause={() => {
                  setIsPlaying(false);
                  isPlayingRef.current = false;
                }}
                onWaiting={() => setIsBuffering(true)}
                onPlaying={() => setIsBuffering(false)}
                onError={() => setPlayerError('Video file failed to load.')}
                className="w-full h-full object-contain bg-black"
              />
            )}

            {/* Pre-playback Start button (only when opened without auto-intro; disappears permanently when show starts) */}
            {!hasStarted && curtainPhase === 'idle' && !playerError && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  startCinemaShow();
                }}
                className="absolute inset-0 bg-black/55 hover:bg-black/45 flex flex-col items-center justify-center gap-2.5 transition-colors cursor-pointer"
              >
                <span className="w-16 h-16 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shadow-xl transition-transform hover:scale-105">
                  <Play className="w-7 h-7 fill-slate-950 ml-0.5" />
                </span>
                <span className="text-sm font-display font-bold text-white drop-shadow">
                  {playerReady ? 'Start the Movie' : 'Start (loading video…)'}
                </span>
                <span className="text-[11px] text-amber-200/90">
                  {level.ageRating} · {activeLines.length} lines
                </span>
              </button>
            )}

            {/* Temporary Ticket-Tear -> Curtain Open -> 3-2-1 Intro — unmounts permanently after ~2s so YouTube/ads are never covered */}
            {showIntroOverlay && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  skipIntro();
                }}
                className="absolute inset-0 z-20 flex items-center justify-center overflow-hidden cursor-pointer bg-[#090304]/90"
              >
                {curtainPhase === 'tear' ? (
                  <div className="relative flex items-center justify-center px-4">
                    <div className="flex items-stretch drop-shadow-2xl">
                      {/* Left perforated stub */}
                      <div className="cinema-tear-left w-20 sm:w-24 rounded-l-2xl bg-[#F5E4BE] text-stone-900 border-2 border-amber-500 border-r-2 border-r-dashed border-r-amber-800/60 px-2.5 py-4 flex flex-col items-center justify-center">
                        <span className="text-[9px] font-bold uppercase tracking-widest text-amber-900">Admit</span>
                        <span className="font-mono-num font-extrabold text-xl text-[#7C111B]">01</span>
                      </div>
                      {/* Right ticket body */}
                      <div className="cinema-tear-right w-44 sm:w-56 rounded-r-2xl bg-[#FFF6DF] text-stone-900 border-2 border-amber-500 border-l-0 px-4 py-4 flex flex-col justify-center">
                        <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-amber-800">
                          Now Showing
                        </span>
                        <span className="font-display font-extrabold text-sm sm:text-base leading-tight line-clamp-2 mt-0.5">
                          {level.title}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Left velvet curtain panel */}
                    <div
                      className="absolute inset-y-0 left-0 w-1/2 origin-left bg-gradient-to-r from-[#58111A] via-[#7F1D1D] to-[#450A0A] border-r-2 border-amber-400/50 transition-transform duration-700 ease-out"
                      style={{ transform: curtainPhase === 'countdown' ? 'scaleX(0)' : 'scaleX(1)' }}
                    />
                    {/* Right velvet curtain panel */}
                    <div
                      className="absolute inset-y-0 right-0 w-1/2 origin-right bg-gradient-to-l from-[#58111A] via-[#7F1D1D] to-[#450A0A] border-l-2 border-amber-400/50 transition-transform duration-700 ease-out"
                      style={{ transform: curtainPhase === 'countdown' ? 'scaleX(0)' : 'scaleX(1)' }}
                    />
                    {curtainPhase === 'countdown' ? (
                      <div className="relative z-10 w-20 h-20 sm:w-24 sm:h-24 rounded-full border-4 border-amber-400/90 bg-black/80 flex items-center justify-center shadow-2xl">
                        <span className="font-display font-extrabold text-4xl sm:text-5xl text-amber-300">
                          {countdownNum}
                        </span>
                      </div>
                    ) : (
                      <span className="relative z-10 px-4 py-1.5 rounded-full bg-black/65 text-amber-200 text-xs font-bold tracking-widest uppercase">
                        Lights dimming…
                      </span>
                    )}
                  </>
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    skipIntro();
                  }}
                  className="absolute bottom-3 right-3 z-30 px-3 py-1 rounded-full bg-black/75 hover:bg-black/90 text-amber-200 border border-amber-400/40 text-[11px] font-bold cursor-pointer"
                >
                  Skip intro
                </button>
              </div>
            )}

            {/* Embed error with Retry & Back */}
            {playerError && (
              <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-5 text-center gap-3 z-30">
                <AlertTriangle className="w-7 h-7 text-rose-400" />
                <p className="text-sm font-medium text-rose-200 max-w-sm">{playerError}</p>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      pausePlayback('system');
                      onExit();
                    }}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPlayerError('');
                      setIsBuffering(false);
                      setPlayerReady(level.provider === 'html5');
                      playerReadyRef.current = level.provider === 'html5';
                      setYtRetryCount((c) => c + 1);
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 2. Phrase strip + video quality switch right under the screening frame */}
        <div className="w-full max-w-3xl shrink-0 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] bg-[#16243E] border border-[#32466B] px-3 py-2 text-xs text-[#F6F0E4]">
            <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto">
              {[lineIndex - 1, lineIndex, lineIndex + 1]
                .filter((idx) => idx >= 0 && idx < activeLines.length)
                .map((idx) => {
                  const ln = activeLines[idx];
                  const isCurr = idx === lineIndex;
                  const labelText =
                    cinemaMode === 'listen_type' && !completedLinesSet.includes(idx)
                      ? `Line ${idx + 1}`
                      : String(ln.text || '').slice(0, 32) + (String(ln.text || '').length > 32 ? '…' : '');
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setLineIndex(idx);
                        if (level.provider === 'youtube' && ytPlayerRef.current?.seekTo) {
                          ytPlayerRef.current.seekTo(Math.max(0, ln.startSec || 0), true);
                        } else if (htmlVideoRef.current) {
                          htmlVideoRef.current.currentTime = Math.max(0, ln.startSec || 0);
                        }
                      }}
                      className={`px-2.5 py-1.5 rounded-[4px] border text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                        isCurr
                          ? 'bg-[#D9931E] border-[#D9931E] text-[#16243E]'
                          : 'bg-[#223354] border-[#3E5680] text-[#E6DEC8] hover:border-[#F2DFB6]'
                      }`}
                    >
                      {isCurr ? `Now: ${labelText}` : labelText}
                    </button>
                  );
                })}
            </div>

            <div className="flex items-center gap-1 shrink-0" aria-label="Video quality">
              {(['low', 'auto', 'standard'] as const).map((q) => (
                <button
                  key={q}
                  type="button"
                  aria-pressed={videoQuality === q}
                  onClick={() => {
                    setVideoQuality(q);
                    saveVideoQuality(q);
                  }}
                  className={`px-2 py-1 rounded-[4px] text-[10px] font-bold font-mono-num cursor-pointer ${
                    videoQuality === q
                      ? 'bg-[#1D4ED8] text-white'
                      : 'bg-[#223354] text-[#D8D1C0] hover:text-white'
                  }`}
                >
                  {q === 'low' ? 'Low data' : q === 'auto' ? 'Auto' : 'Std'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num text-slate-400 px-0.5 min-h-[18px]">
            <span>
              Line {lineIndex + 1} / {activeLines.length}
            </span>
            <div className="flex items-center gap-2">
              {isBuffering && hasStarted && !playerError && (
                <span className="px-2 py-0.5 rounded-full bg-white/10 text-amber-200 text-[10px] font-sans font-semibold">
                  Buffering…
                </span>
              )}
              {praiseBurst && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/95 text-slate-950 font-display font-extrabold text-[10px] shadow">
                  {praiseBurst}
                </span>
              )}
              {!praiseBurst && !(isBuffering && hasStarted && !playerError) && (
                <span>{liveWpm} WPM · {liveAccuracy}%</span>
              )}
            </div>
            <span>
              {formatClockSec(elapsedDisplaySec)} / {formatClockSec(totalDurationSec)}
            </span>
          </div>

          {/* Progress dots per line */}
          <div
            className="flex items-center justify-center gap-1.5 overflow-x-auto py-0.5 px-1"
            role="list"
            aria-label="Line progress"
          >
            {activeLines.map((ln, idx) => {
              const isCurrent = idx === lineIndex;
              const isSkipped = skippedLinesSet.includes(idx);
              const isDone = completedLinesSet.includes(idx) || idx < lineIndex;
              return (
                <span
                  key={ln.id || idx}
                  role="listitem"
                  aria-label={`Line ${idx + 1}: ${isCurrent ? 'current' : isSkipped ? 'skipped' : isDone ? 'done' : 'upcoming'}`}
                  className={`shrink-0 rounded-full transition-all ${
                    isCurrent
                      ? 'w-5 h-2 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]'
                      : isSkipped
                        ? 'w-2 h-2 bg-rose-400/90'
                        : isDone
                          ? 'w-2 h-2 bg-emerald-400'
                          : 'w-2 h-2 bg-white/20'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* 3. Playback controls */}
        <div
          className="w-full max-w-3xl flex flex-wrap items-center justify-center gap-1.5 shrink-0"
          onClick={(e) => {
            e.stopPropagation();
            focusInput();
          }}
        >
          <button
            type="button"
            disabled={lineIndex <= 0}
            onClick={handlePrevLine}
            aria-label="Previous line"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer disabled:opacity-35"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleTogglePlayPause}
            aria-label={isPlaying ? 'Pause clip' : 'Play clip'}
            className="w-9 h-9 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center cursor-pointer shadow"
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-slate-950" /> : <Play className="w-4 h-4 fill-slate-950 ml-0.5" />}
          </button>

          <button
            type="button"
            disabled={!canSkipLine}
            onClick={lineCompleted ? handleNextLine : handleSkipLine}
            aria-label={lineCompleted ? 'Next line' : canSkipLine ? 'Skip line' : `Skip locked (${lineTries} of 3 tries)`}
            title={
              lineCompleted
                ? 'Next line (Enter)'
                : canSkipLine
                  ? 'Skip this line'
                  : `Skip unlocks after 3 tries (${lineTries}/3)`
            }
            className={`h-8 px-2.5 rounded-full inline-flex items-center gap-1 text-[11px] font-semibold transition-colors ${
              lineCompleted
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                : canSkipLine
                  ? 'bg-rose-500/25 hover:bg-rose-500/35 text-rose-200 cursor-pointer'
                  : 'bg-white/5 text-slate-500 cursor-not-allowed'
            }`}
          >
            {lineCompleted ? <ChevronRight className="w-3.5 h-3.5" /> : <SkipForward className="w-3.5 h-3.5" />}
            <span>
              {lineCompleted ? 'Next' : canSkipLine ? 'Skip' : `Skip (${Math.min(3, lineTries)}/3)`}
            </span>
          </button>

          <button
            type="button"
            onClick={handleReplay}
            aria-label="Replay line"
            title="Replay line (Ctrl+R)"
            className="h-8 px-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Replay</span>
          </button>

          <button
            type="button"
            onClick={handleSlowReplay}
            aria-label="Slow replay 0.75x"
            className={`h-8 px-2.5 rounded-full inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer ${
              slowMode ? 'bg-amber-500/25 text-amber-300' : 'bg-white/10 hover:bg-white/20 text-white'
            }`}
          >
            <Turtle className="w-3.5 h-3.5" />
            <span>0.75×</span>
          </button>

          {/* Hint button hidden completely in Listen and Type mode */}
          {cinemaMode !== 'listen_type' && (
            <button
              type="button"
              onClick={handleHint}
              aria-label="Hint letter"
              title="Hint (Ctrl+H)"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-amber-300 flex items-center justify-center cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5" />
            </button>
          )}

          <span className="h-4 w-px bg-white/15 mx-0.5 hidden sm:inline-block" />

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowTranslation((v) => !v);
            }}
            className="inline-flex items-center gap-1 px-2 h-8 rounded-full bg-white/10 text-[11px] text-slate-200 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            <select
              value={lang}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => {
                setLang(e.target.value);
                if (e.target.value !== 'off') setShowTranslation(true);
              }}
              aria-label="Subtitle language"
              className="bg-transparent text-[11px] outline-none cursor-pointer"
            >
              {LANG_OPTIONS.map((o) => (
                <option key={o.code} value={o.code} className="bg-slate-900 text-white">
                  {o.label}
                </option>
              ))}
            </select>
          </button>
        </div>

        {/* 5 Cinema Mode Switcher */}
        <div
          className="flex items-center gap-1 overflow-x-auto max-w-full px-1 py-0.5 shrink-0"
          role="tablist"
          aria-label="Cinema mode"
          onClick={(e) => e.stopPropagation()}
        >
          {CINEMA_MODE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={cinemaMode === opt.id}
              onClick={() => handleCinemaModeSwitch(opt.id)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                cinemaMode === opt.id
                  ? 'bg-teal-500 text-slate-950'
                  : 'bg-white/8 text-slate-300 hover:bg-white/15'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* 4. Faint Previous Line + Large Current Line + Faint Next Line + Word Tap Help */}
        <div
          className={`flex-1 min-h-0 w-full max-w-4xl flex flex-col items-center justify-center px-1 overflow-y-auto ${
            isCompactMobile ? 'gap-1' : 'gap-2'
          }`}
          onClick={(e) => {
            e.stopPropagation();
            focusInput();
          }}
        >
          {/* Faint previous line (hidden in Listen and Type until answered) */}
          {prevLine && !isCompactMobile && (cinemaMode !== 'listen_type' || lineCompleted) && (
            <p className="text-xs sm:text-sm text-slate-400/35 text-center max-w-3xl truncate px-3">
              {prevLine.text}
            </p>
          )}

          {/* Listen and Type audio-only prompt before line is completed */}
          {cinemaMode === 'listen_type' && !lineCompleted ? (
            <div className="flex flex-col items-center gap-2 py-2 px-4 text-center">
              <p className="font-display font-bold text-base sm:text-lg text-amber-200">
                Listen carefully and type what you hear
              </p>
              <p className="text-xs text-slate-400">
                No text or hints until you finish this line · Capitals &amp; punctuation ignored · Replay allowed
              </p>
              <div className="mt-1 px-4 py-2 rounded-xl bg-white/8 border border-white/15 font-mono text-base sm:text-xl text-emerald-300 min-h-[42px] max-w-2xl break-words">
                {blankTokens.map((t) => typedByWord[t.wordIndex] || '').filter(Boolean).join(' ') || '…'}
              </div>
            </div>
          ) : (
            /* Current line LARGE — Fill the Blanks or Full Line with Hints (first letter + length) */
            <div
              className={`flex flex-wrap items-baseline justify-center gap-x-2.5 gap-y-1.5 text-center font-mono leading-[1.5] ${
                isCompactMobile ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl md:text-[30px]'
              }`}
            >
              {tokens.map((tok) => {
                if (!tok.isBlank) {
                  return (
                    <button
                      key={tok.wordIndex}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleWordTap(tok.raw);
                      }}
                      className="whitespace-nowrap text-white font-semibold underline-offset-4 transition-colors hover:text-amber-300 hover:underline decoration-amber-400/70 cursor-pointer"
                    >
                      {tok.raw}
                    </button>
                  );
                }
                const typed = typedByWord[tok.wordIndex] || '';
                const wordFinished = typed.length >= tok.clean.length;
                const isShaking = shakeWordIdx === tok.wordIndex;
                return (
                  <span
                    key={tok.wordIndex}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (wordFinished || cinemaMode === 'fill_blanks') {
                        handleWordTap(tok.raw);
                      }
                      focusInput();
                    }}
                    className={`inline-flex items-baseline whitespace-nowrap cursor-pointer ${
                      wordFinished ? 'border-b border-emerald-400/70' : ''
                    } ${isShaking ? 'animate-[shake_0.28s_ease-in-out]' : ''}`}
                  >
                    {tok.prefixPunct && <span className="text-slate-400">{tok.prefixPunct}</span>}
                    <span className="inline-flex items-baseline tracking-[0.06em]">
                      {tok.clean.split('').map((ch, cIdx) => {
                        const isFilled = cIdx < typed.length;
                        const isCurrent = cursor?.wordIndex === tok.wordIndex && cursor?.charIndex === cIdx;
                        const isWrong = wrongFlashKey === `${tok.wordIndex}:${cIdx}`;
                        // Full Line with Hints shows the FIRST letter of every word + underscores for remaining length
                        const showFirstLetterHint = cinemaMode === 'full_hints' && cIdx === 0;
                        return (
                          <span
                            key={cIdx}
                            className={`inline-flex items-center justify-center min-w-[0.95ch] rounded-sm transition-colors ${
                              isWrong
                                ? 'bg-rose-500/30 text-rose-400 font-bold'
                                : isFilled
                                  ? 'text-emerald-400 font-bold'
                                  : isCurrent
                                    ? 'bg-amber-400/25 text-white underline decoration-amber-400 decoration-2 underline-offset-4'
                                    : showFirstLetterHint
                                      ? 'text-amber-300/90 font-semibold'
                                      : 'text-slate-500/85'
                            }`}
                          >
                            {isFilled ? typed[cIdx] : showFirstLetterHint ? ch : '_'}
                          </span>
                        );
                      })}
                    </span>
                    {tok.suffixPunct && <span className="text-slate-400">{tok.suffixPunct}</span>}
                  </span>
                );
              })}
            </div>
          )}

          {/* Always-visible typing box + live combo counter badge */}
          <div className="w-full max-w-md flex items-center gap-2 shrink-0">
            <div
              onClick={(e) => {
                e.stopPropagation();
                hiddenInputRef.current?.focus({ preventScroll: true });
              }}
              className="flex-1 min-w-0 rounded-xl bg-white/10 border border-white/20 hover:border-amber-400/70 px-3.5 py-2 flex items-center justify-between gap-2 cursor-text"
              role="button"
              tabIndex={0}
              aria-label="Tap to type letters"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  hiddenInputRef.current?.focus({ preventScroll: true });
                }
              }}
            >
              <span className="font-mono text-xs sm:text-sm text-slate-200 truncate">
                {lineCompleted
                  ? 'Line complete! Press Enter'
                  : cursor
                    ? cinemaMode === 'listen_type'
                      ? 'Audio only — listen & type'
                      : cinemaMode === 'full_hints'
                        ? `Word length: ${cursor.token.clean.length} letters (starts with ${cursor.token.clean[0]?.toUpperCase() || ''})`
                        : `Type missing word (${cursor.token.clean.length} letters)`
                    : 'Tap here to type'}
              </span>
              <span className="text-[11px] font-bold text-amber-300 shrink-0">
                {cursor ? 'Type' : '✓'}
              </span>
            </div>

            {combo >= 2 && (
              <span
                key={combo}
                className="cinema-combo-pop shrink-0 px-2.5 py-1.5 rounded-xl bg-amber-400/20 border border-amber-400/50 text-amber-300 font-mono-num text-xs font-extrabold"
                aria-label={`${combo} combo`}
              >
                {combo}×
              </span>
            )}
          </div>

          {/* Faint next line directly beneath (hidden in Listen and Type until answered) */}
          {nextLine && (cinemaMode !== 'listen_type' || lineCompleted) && (
            <p className="text-xs sm:text-sm text-slate-400/40 text-center max-w-3xl truncate px-3">
              {nextLine.text}
            </p>
          )}

          {/* Optional translation (Challenge keeps it hidden until line completion) */}
          {activeTranslation && (
            <p className="text-xs sm:text-sm text-teal-200/80 text-center max-w-2xl px-2">
              {activeTranslation}
            </p>
          )}
          {!selectedWord && waitingAtEnd && !lineCompleted && (
            <p className="text-xs text-amber-300/90 text-center">
              Paused at line end — type the line to continue.
            </p>
          )}

          {/* Inline Word Meaning + Tamil Help + Save to My Words card (never covers video!) */}
          {selectedWord && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-1 w-full max-w-lg rounded-2xl bg-slate-900/95 border border-amber-400/35 px-4 py-2.5 flex items-center justify-between gap-3 text-left shadow-lg"
            >
              <div className="min-w-0">
                <p className="font-display font-bold text-sm text-amber-300">{selectedWord.word}</p>
                <p className="text-xs text-slate-200">{selectedWord.meaning}</p>
                <p className="text-xs text-teal-300 mt-0.5">{selectedWord.tamil}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleSaveSelectedWord}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    isWordSaved
                      ? 'bg-emerald-500/25 text-emerald-200'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  {isWordSaved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                  <span className="sm:hidden">{isWordSaved ? 'Saved' : 'Save'}</span>
                  <span className="hidden sm:inline">{isWordSaved ? 'Saved to My Words' : 'Save to My Words'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedWord(null)}
                  aria-label="Close word help"
                  className="w-7 h-7 rounded-full hover:bg-white/10 text-slate-400 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {!selectedWord && !isCompactMobile && (
            <p className="hidden md:block text-[10px] text-slate-500 tracking-wide pt-0.5">
              Tap a word for meaning &amp; Tamil · Enter next · Ctrl+R replay · Shift+Tab 0.75× · Esc exit
              {cinemaMode !== 'listen_type' ? ' · Ctrl+H hint' : ''}
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
