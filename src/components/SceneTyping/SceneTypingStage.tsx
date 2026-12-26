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
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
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
import { isSpeechRecognitionSupported, SpeechService } from '@/src/services/SpeechService';
import {
  CINEMA_MODE_OPTIONS,
  cinemaModeToApiMode,
  loadSavedCinemaWords,
  lookupCinemaWord,
  saveCinemaWord,
  type CinemaMode,
} from './CinemaTicketPoster';

interface SceneTypingStageProps {
  level: SceneLevel;
  initialMode?: ScenePlayMode;
  initialCinemaMode?: CinemaMode;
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
  apiMode: ScenePlayMode,
  cinemaMode: CinemaMode
): InlineToken[] {
  const words = String(line.text || '').trim().split(/\s+/).filter(Boolean);

  if (cinemaMode === 'watch') {
    return words.map((raw, wordIndex) => {
      const prefixMatch = raw.match(/^[^a-zA-Z0-9]+/);
      const suffixMatch = raw.match(/[^a-zA-Z0-9]+$/);
      const prefixPunct = prefixMatch ? prefixMatch[0] : '';
      const suffixPunct = suffixMatch && suffixMatch[0].length < raw.length ? suffixMatch[0] : '';
      return {
        wordIndex,
        raw,
        clean: normalizeWordLetters(raw),
        isBlank: false,
        prefixPunct,
        suffixPunct,
      };
    });
  }

  if (cinemaMode === 'type_along') {
    // Every word is visible as full subtitles and lights up letter by letter as typed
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

  const precomputed = apiMode === 'expert' ? line.expertBlankWordIndices : line.blankWordIndices;
  const blankIndices =
    Array.isArray(precomputed) && precomputed.length > 0
      ? precomputed.filter((i) => i >= 0 && i < words.length)
      : computeDeterministicBlanks(line.text, line.lineIndex, apiMode);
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

  const defaultCinemaMode: CinemaMode =
    initialCinemaMode || (initialMode === 'expert' ? 'challenge' : 'fill_gap');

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
  // Opening sequence: 'idle' -> 'curtain' -> 'countdown' -> 'done' (removed completely so YouTube player/ads are never covered)
  const [curtainPhase, setCurtainPhase] = useState<'idle' | 'curtain' | 'countdown' | 'done'>('idle');
  const [countdownNum, setCountdownNum] = useState(3);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [waitingAtEnd, setWaitingAtEnd] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const [slowMode, setSlowMode] = useState(false);
  const [playerError, setPlayerError] = useState('');
  const [playerReady, setPlayerReady] = useState(level.provider === 'html5');
  const [lang, setLang] = useState<string>('ta');
  const [showTranslation, setShowTranslation] = useState(mode === 'easy');
  const [viewportH, setViewportH] = useState<number | null>(null);
  const [currentSec, setCurrentSec] = useState<number>(() => activeLines[startIdx]?.startSec || level.clipStart || 0);
  const [flaggedLines, setFlaggedLines] = useState<Record<string, boolean>>({});
  const [flagBusy, setFlagBusy] = useState(false);

  // Word meaning + Tamil popover & saved words
  const [selectedWord, setSelectedWord] = useState<{ word: string; meaning: string; tamil: string } | null>(null);
  const [savedWordSet, setSavedWordSet] = useState<Set<string>>(
    () => new Set(loadSavedCinemaWords().map((w) => w.word.toLowerCase()))
  );

  // Speak mode state
  const [micListening, setMicListening] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  const [micNotice, setMicNotice] = useState('');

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
  const finishedRef = useRef(false);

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

  const lineCompleted = Boolean(
    currentLine && (cinemaMode === 'watch' || (blankTokens.length > 0 && cursor === null))
  );
  const progressPct =
    activeLines.length > 0
      ? Math.min(100, Math.round(((lineIndex + (lineCompleted && cinemaMode !== 'watch' ? 1 : 0)) / activeLines.length) * 100))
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
      clearIntroTimers();
      SpeechService.stopListening();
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
    if (cinemaMode === 'watch') return;
    window.setTimeout(() => {
      hiddenInputRef.current?.focus({ preventScroll: true });
    }, 20);
  }, [cinemaMode]);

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
      setIsPlaying(true);
      isPlayingRef.current = true;
      setPlayerError('');
      try {
        if (level.provider === 'youtube' && ytPlayerRef.current) {
          ytPlayerRef.current.setPlaybackRate(playRate);
          if (typeof seekToSec === 'number') {
            ytPlayerRef.current.seekTo(Math.max(0, seekToSec), true);
            setCurrentSec(Math.max(0, seekToSec));
          }
          ytPlayerRef.current.playVideo();
        } else if (level.provider === 'html5' && htmlVideoRef.current) {
          htmlVideoRef.current.playbackRate = playRate;
          if (typeof seekToSec === 'number') {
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
    [focusInput, level.provider, slowMode]
  );

  // Brief cinema intro: lights dim -> velvet curtains open -> 3-2-1 countdown -> unmount overlay permanently
  const startCinemaShow = useCallback(() => {
    if (!currentLine) return;
    if (prefersReducedMotion()) {
      setCurtainPhase('done');
      resumePlayback(currentLine.startSec);
      return;
    }
    clearIntroTimers();
    setCurtainPhase('curtain');
    setCountdownNum(3);

    const t1 = window.setTimeout(() => {
      setCurtainPhase('countdown');
      setCountdownNum(3);
    }, 520);
    const t2 = window.setTimeout(() => setCountdownNum(2), 1020);
    const t3 = window.setTimeout(() => setCountdownNum(1), 1520);
    const t4 = window.setTimeout(() => {
      setCurtainPhase('done');
      resumePlayback(currentLine.startSec);
    }, 1980);
    introTimersRef.current = [t1, t2, t3, t4];
  }, [clearIntroTimers, currentLine, resumePlayback]);

  const skipIntro = useCallback(() => {
    if (!currentLine) return;
    clearIntroTimers();
    setCurtainPhase('done');
    resumePlayback(currentLine.startSec);
  }, [clearIntroTimers, currentLine, resumePlayback]);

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

  // Mount YouTube IFrame Player API once per video
  useEffect(() => {
    if (level.provider !== 'youtube') return;
    if (!youtubeId) {
      setPlayerError('This scene does not have a valid YouTube video ID yet.');
      setPlayerReady(false);
      return;
    }

    let disposed = false;
    setPlayerError('');
    setPlayerReady(false);

    void loadYouTubeIframeApi().then((ok) => {
      if (disposed) return;
      if (!ok || !window.YT?.Player || !ytHostRef.current) {
        setPlayerError('Could not load the YouTube player. Check your internet connection.');
        return;
      }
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
        },
        events: {
          onReady: () => {
            if (disposed) return;
            setPlayerReady(true);
            try {
              const initStart = Math.max(0, activeLines[startIdx]?.startSec || level.clipStart || 0);
              ytPlayerRef.current?.seekTo(initStart, true);
              ytPlayerRef.current?.pauseVideo();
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
            setIsBuffering(false);
            setPlayerError(mapYouTubeError(Number(ev.data)).message);
            setIsPlaying(false);
            isPlayingRef.current = false;
          },
        },
      });
    });

    return () => {
      disposed = true;
      try {
        ytPlayerRef.current?.destroy();
      } catch {
        // ignore
      }
      ytPlayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level.provider, youtubeId]);

  const recordWeakLine = useCallback((idxInActive: number) => {
    const lineObj = activeLines[idxInActive];
    const origIdx = lineObj ? level.lines.findIndex((l) => l.id === lineObj.id) : idxInActive;
    const target = origIdx >= 0 ? origIdx : idxInActive;
    setWeakLinesSet((prev) => (prev.includes(target) ? prev : [...prev, target]));
  }, [activeLines, level.lines]);

  const finishLevel = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    SpeechService.stopListening();
    setMicListening(false);
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    pausePlayback('system');
    const s = statsRef.current;
    const durationSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    const accuracy =
      cinemaMode === 'watch'
        ? 100
        : computeCharAccuracy(s.totalChars, s.wrongChars, s.hintsUsed, s.skippedChars);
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
  }, [cinemaMode, mode, onComplete, pausePlayback]);

  const loadLine = useCallback(
    (nextIdx: number, seekAndPlay: boolean) => {
      if (nextIdx >= activeLines.length) {
        finishLevel();
        return;
      }
      SpeechService.stopListening();
      setMicListening(false);
      setSpokenText('');
      setMicNotice('');
      setSelectedWord(null);
      setLineIndex(nextIdx);
      lineIndexRef.current = nextIdx;
      setTypedByWord({});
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

  // Precision 40ms poll
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!isPlayingRef.current || finishedRef.current) return;
      const nowSec = getPlayerTime();
      if (nowSec === null) return;
      const effectiveSec = nowSec + timingOffsetSec;
      setCurrentSec(nowSec);

      const idx = lineIndexRef.current;
      const line = activeLines[idx];
      if (!line) return;
      const upcoming = activeLines[idx + 1];

      if (cinemaMode === 'watch' || lineCompletedRef.current) {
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
  }, [activeLines, cinemaMode, finishLevel, focusInput, getPlayerTime, loadLine, pausePlayback, timingOffsetSec]);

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
      const isLast = idx + 1 >= activeLines.length;

      if (isPlayingRef.current) {
        if (autoAdvanceTimerRef.current !== null) window.clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = window.setTimeout(() => {
          setPraiseBurst(null);
        }, 650);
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
      if (cinemaMode === 'watch') return;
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
        const nextScore = score + (mode === 'expert' ? 14 : 10) + Math.min(20, nextCombo * 2);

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
        recordWeakLine(lineIndexRef.current);
        setWrongFlashKey(`${cursor.wordIndex}:${cursor.charIndex}`);
        setShakeWordIdx(cursor.wordIndex);
        setMissedWords((prev) => (prev.includes(cursor.token.clean) ? prev : [...prev, cursor.token.clean]));
        window.setTimeout(() => {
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
      mode,
      recordActiveTyping,
      recordWeakLine,
      score,
      totalChars,
      triggerLineCompleted,
      typedByWord,
    ]
  );

  // Speak mode: listen and check spoken words against target blank words
  const toggleMicSpeak = useCallback(() => {
    if (!currentLine) return;
    if (micListening) {
      SpeechService.stopListening();
      setMicListening(false);
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      setMicNotice('Mic speech check is not supported on this browser — you can type the letters instead.');
      focusInput();
      return;
    }
    pausePlayback('manual');
    setMicNotice('');
    setSpokenText('');
    const started = SpeechService.startListening({
      lang: 'en-IN',
      onTranscript: (finalText, interim) => {
        const combined = `${finalText} ${interim}`.trim();
        setSpokenText(combined);
        const spokenWords = combined
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, ' ')
          .split(/\s+/)
          .filter(Boolean);
        const spokenSet = new Set(spokenWords);
        setTypedByWord((prev) => {
          const next = { ...prev };
          let newlyFilled = 0;
          for (const tok of blankTokens) {
            if (spokenSet.has(tok.clean.toLowerCase())) {
              if ((next[tok.wordIndex] || '').length < tok.clean.length) {
                newlyFilled += tok.clean.length - (next[tok.wordIndex] || '').length;
                next[tok.wordIndex] = tok.clean;
              }
            }
          }
          if (newlyFilled > 0) {
            setTotalChars((c) => c + newlyFilled);
            setScore((s) => s + newlyFilled * 8);
            const allDone = blankTokens.every((t) => (next[t.wordIndex] || '').length >= t.clean.length);
            if (allDone) {
              SpeechService.stopListening();
              setMicListening(false);
              triggerLineCompleted(combo + 1);
            }
          }
          return next;
        });
      },
      onError: (err) => {
        setMicNotice(`Mic issue (${err}). You can type the letters below anytime.`);
        setMicListening(false);
      },
      onEnd: () => setMicListening(false),
    });
    setMicListening(started);
    if (!started) {
      setMicNotice('Could not open the microphone. Please type the letters instead.');
    }
  }, [blankTokens, combo, currentLine, focusInput, micListening, pausePlayback, triggerLineCompleted]);

  const handleReplay = useCallback(() => {
    if (!currentLine) return;
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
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

  const handleHint = useCallback(() => {
    if (cinemaMode === 'watch') return;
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
  }, [blankTokens, cinemaMode, currentLine, cursor, focusInput, hintsUsed, recordWeakLine, triggerLineCompleted, typedByWord]);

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

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleTogglePlayPause();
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
        handleHint();
        return;
      }
      if (e.target === hiddenInputRef.current) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ') {
        if (!hasStarted || lineCompletedRef.current || cinemaMode === 'watch') {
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
  }, [cinemaMode, handleHint, handleReplay, handleSlowReplay, handleTogglePlayPause, handleTypedChar, hasStarted]);

  const handleCinemaModeSwitch = useCallback(
    (nextMode: CinemaMode) => {
      if (nextMode === cinemaMode) return;
      SpeechService.stopListening();
      setMicListening(false);
      setCinemaMode(nextMode);
      setTypedByWord({});
      setShowTranslation(cinemaModeToApiMode(nextMode) === 'easy');
      lineCompletedRef.current = false;
      focusInput();
    },
    [cinemaMode, focusInput]
  );

  const canShowTranslation =
    showTranslation &&
    lang !== 'off' &&
    (mode === 'easy' || lineCompleted || cinemaMode === 'watch') &&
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

  const lightsDimmed = curtainPhase === 'curtain' || curtainPhase === 'countdown';
  const showCurtainOverlay = curtainPhase === 'curtain' || curtainPhase === 'countdown';
  const isWordSaved = selectedWord ? savedWordSet.has(selectedWord.word.toLowerCase()) : false;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col overflow-hidden select-none transition-colors duration-500 ${
        lightsDimmed ? 'bg-[#030509] text-white' : 'bg-[#0A0F1A] text-slate-100'
      }`}
      style={viewportH ? { height: `${viewportH}px` } : { height: '100dvh' }}
      onClick={() => focusInput()}
    >
      {/* Hidden input keeps mobile virtual keyboard responsive */}
      <input
        ref={hiddenInputRef}
        type="text"
        inputMode="text"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        aria-label="Type missing letters"
        value=""
        onChange={(e) => {
          const val = e.target.value;
          for (const ch of val) handleTypedChar(ch);
        }}
        className="fixed top-0 left-0 w-px h-px opacity-0 pointer-events-none"
      />

      {/* Minimal dark cinema header */}
      <header className="shrink-0 h-12 px-3 sm:px-5 flex items-center justify-between gap-2 bg-black/40 border-b border-white/10">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              pausePlayback('system');
              SpeechService.stopListening();
              onExit();
            }}
            aria-label="Close cinema player"
            className="w-8 h-8 rounded-full hover:bg-white/15 text-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <h1 className="font-display font-bold text-sm sm:text-base truncate text-white">
            {level.title}
          </h1>
          {isWeakReplay && (
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30 shrink-0">
              Weak Lines
            </span>
          )}
          {previewMode && (
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sky-500/20 text-sky-200 shrink-0">
              Preview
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

      {/* Main cinema layout: Video pinned above mobile keyboard -> controls -> mode selector -> big subtitles */}
      <main className="flex-1 min-h-0 flex flex-col items-center px-3 sm:px-6 pb-3 pt-2 gap-2 max-w-5xl w-full mx-auto overflow-hidden">
        {/* 1. Large 16:9 Cinema Screen — YouTube player & ads are NEVER permanently covered */}
        <div
          className="w-full min-w-0 flex items-center justify-center shrink-0"
          style={{ maxHeight: viewportH && viewportH < 560 ? 'min(42vh, 220px)' : 'min(52dvh, 450px)' }}
        >
          <div
            className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black shadow-[0_18px_50px_rgba(0,0,0,0.65)] ring-1 ring-white/15 mx-auto"
            style={{
              maxWidth: viewportH && viewportH < 560
                ? 'min(100%, calc(min(42vh, 220px) * 16 / 9))'
                : 'min(100%, calc(min(52dvh, 450px) * 16 / 9))',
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
                preload="metadata"
                onCanPlay={() => setPlayerReady(true)}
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

            {/* Pre-playback Start button (disappears permanently when show starts) */}
            {!hasStarted && curtainPhase === 'idle' && !playerError && (
              <button
                type="button"
                disabled={!playerReady}
                onClick={(e) => {
                  e.stopPropagation();
                  startCinemaShow();
                }}
                className="absolute inset-0 bg-black/55 hover:bg-black/45 flex flex-col items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:cursor-wait"
              >
                <span className="w-16 h-16 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shadow-xl transition-transform hover:scale-105">
                  <Play className="w-7 h-7 fill-slate-950 ml-0.5" />
                </span>
                <span className="text-sm font-display font-bold text-white drop-shadow">
                  {playerReady ? 'Start the Movie' : 'Preparing screen…'}
                </span>
                <span className="text-[11px] text-amber-200/90">
                  {level.ageRating} · {activeLines.length} lines
                </span>
              </button>
            )}

            {/* Temporary Velvet Curtain & 3-2-1 Countdown — unmounts after opening so YouTube/ads are never blocked */}
            {showCurtainOverlay && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  skipIntro();
                }}
                className="absolute inset-0 z-20 flex items-center justify-center overflow-hidden cursor-pointer"
              >
                {/* Left curtain panel */}
                <div
                  className="absolute inset-y-0 left-0 w-1/2 origin-left bg-gradient-to-r from-[#58111A] via-[#7F1D1D] to-[#450A0A] border-r-2 border-amber-400/40 transition-transform duration-700 ease-out"
                  style={{ transform: curtainPhase === 'countdown' ? 'scaleX(0)' : 'scaleX(1)' }}
                />
                {/* Right curtain panel */}
                <div
                  className="absolute inset-y-0 right-0 w-1/2 origin-right bg-gradient-to-l from-[#58111A] via-[#7F1D1D] to-[#450A0A] border-l-2 border-amber-400/40 transition-transform duration-700 ease-out"
                  style={{ transform: curtainPhase === 'countdown' ? 'scaleX(0)' : 'scaleX(1)' }}
                />
                {curtainPhase === 'countdown' ? (
                  <div className="relative z-10 w-24 h-24 rounded-full border-4 border-amber-400/90 bg-black/75 flex items-center justify-center shadow-2xl">
                    <span className="font-display font-extrabold text-5xl text-amber-300">{countdownNum}</span>
                  </div>
                ) : (
                  <span className="relative z-10 px-4 py-1.5 rounded-full bg-black/60 text-amber-200 text-xs font-bold tracking-widest uppercase">
                    Lights dimming…
                  </span>
                )}
              </div>
            )}

            {/* Subtle buffering pill */}
            {isBuffering && hasStarted && !playerError && (
              <div className="pointer-events-none absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/70 text-white/90 text-[10px] font-medium">
                Buffering…
              </div>
            )}

            {/* Non-blocking praise word */}
            {praiseBurst && (
              <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
                <span className="px-4 py-1 rounded-full bg-teal-500/95 text-slate-950 font-display font-extrabold text-sm shadow-lg">
                  {praiseBurst}
                </span>
              </div>
            )}

            {/* Embed error */}
            {playerError && (
              <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-5 text-center gap-2">
                <AlertTriangle className="w-7 h-7 text-rose-400" />
                <p className="text-sm font-medium text-rose-200 max-w-sm">{playerError}</p>
              </div>
            )}
          </div>
        </div>

        {/* 2. Slim progress bar + quiet stats */}
        <div className="w-full max-w-3xl shrink-0 space-y-1">
          <div className="h-1 w-full rounded-full bg-white/15 overflow-hidden">
            <div className="h-full bg-amber-400 transition-all duration-300" style={{ width: `${progressPct}%` }} />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-400 px-0.5">
            <span>
              Line {lineIndex + 1} / {activeLines.length}
            </span>
            <span>{cinemaMode === 'watch' ? 'Watching' : `${liveWpm} WPM · ${liveAccuracy}%`}</span>
            <span>
              {formatClockSec(elapsedDisplaySec)} / {formatClockSec(totalDurationSec)}
            </span>
          </div>
        </div>

        {/* 3. Playback controls + 5 Cinema mode selector strip */}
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
            onClick={handleNextLine}
            aria-label="Next line"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleReplay}
            aria-label="Replay line"
            title="Replay line (Tab)"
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

          {cinemaMode !== 'watch' && (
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

          {cinemaMode === 'speak' && (
            <button
              type="button"
              onClick={toggleMicSpeak}
              className={`h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
                micListening
                  ? 'bg-rose-500 text-white animate-pulse'
                  : 'bg-teal-500 hover:bg-teal-400 text-slate-950'
              }`}
            >
              {micListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              {micListening ? 'Listening…' : 'Speak line'}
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

        {/* 4. Big Current-Line Subtitles + Faint Next Line + Word Tap Help */}
        <div
          className="flex-1 min-h-0 w-full max-w-4xl flex flex-col items-center justify-center gap-2 px-1 overflow-y-auto"
          onClick={(e) => {
            e.stopPropagation();
            focusInput();
          }}
        >
          <div className="flex flex-wrap items-baseline justify-center gap-x-2.5 gap-y-2 text-center font-mono text-xl sm:text-2xl md:text-[28px] leading-[1.55]">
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
                    className="whitespace-nowrap text-white font-semibold hover:text-amber-300 hover:underline decoration-amber-400/70 underline-offset-4 cursor-pointer transition-colors"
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
                    if (cinemaMode !== 'challenge' || wordFinished) {
                      handleWordTap(tok.raw);
                    }
                    focusInput();
                  }}
                  className={`inline-flex items-baseline whitespace-nowrap cursor-pointer ${
                    wordFinished ? 'border-b border-teal-400/80' : ''
                  } ${isShaking ? 'animate-[shake_0.28s_ease-in-out]' : ''}`}
                >
                  {tok.prefixPunct && <span className="text-slate-400">{tok.prefixPunct}</span>}
                  <span className="inline-flex items-baseline tracking-[0.05em]">
                    {tok.clean.split('').map((ch, cIdx) => {
                      const isFilled = cIdx < typed.length;
                      const isCurrent = cursor?.wordIndex === tok.wordIndex && cursor?.charIndex === cIdx;
                      const isWrong = wrongFlashKey === `${tok.wordIndex}:${cIdx}`;
                      const showGhost = cinemaMode === 'type_along' || (cinemaMode !== 'challenge' && !isFilled);
                      return (
                        <span
                          key={cIdx}
                          className={`inline-flex items-center justify-center min-w-[0.9ch] rounded-sm transition-colors ${
                            isWrong
                              ? 'bg-rose-500/25 text-rose-300'
                              : isFilled
                                ? 'text-amber-300 font-bold'
                                : isCurrent
                                  ? 'bg-teal-400/25 text-white underline decoration-teal-400 decoration-2 underline-offset-4'
                                  : cinemaMode === 'type_along'
                                    ? 'text-slate-300/85'
                                    : 'text-slate-500/80'
                          }`}
                        >
                          {isFilled ? typed[cIdx] : showGhost ? ch : '·'}
                        </span>
                      );
                    })}
                  </span>
                  {tok.suffixPunct && <span className="text-slate-400">{tok.suffixPunct}</span>}
                </span>
              );
            })}
          </div>

          {/* Faint next line directly beneath */}
          {nextLine && (
            <p className="text-sm sm:text-base text-slate-400/45 text-center max-w-3xl truncate px-3">
              Next: {nextLine.text}
            </p>
          )}

          {/* Optional translation / speak feedback / tap hint */}
          {activeTranslation && (
            <p className="text-xs sm:text-sm text-teal-200/80 text-center max-w-2xl px-2">
              {activeTranslation}
            </p>
          )}
          {cinemaMode === 'speak' && (spokenText || micNotice) && (
            <p className="text-xs text-center max-w-md px-3 text-amber-200">
              {micNotice || `Heard: "${spokenText}"`}
            </p>
          )}
          {!selectedWord && waitingAtEnd && !lineCompleted && (
            <p className="text-xs text-amber-300/90 text-center">
              Paused at line end — {cinemaMode === 'speak' ? 'speak or type to continue.' : 'type the glowing letters to continue.'}
            </p>
          )}

          {/* Inline Word Meaning + Tamil Help + Save Word card (never covers video!) */}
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
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer ${
                    isWordSaved
                      ? 'bg-teal-500/25 text-teal-200'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  {isWordSaved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                  {isWordSaved ? 'Saved' : 'Save'}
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

          {!selectedWord && (
            <p className="hidden md:block text-[10px] text-slate-500 tracking-wide pt-0.5">
              Tap any word for meaning &amp; Tamil · Tab replay · Shift+Tab 0.75× · Esc pause · Ctrl+H hint
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
