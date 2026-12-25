import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  Flag,
  Globe,
  Lightbulb,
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

interface SceneTypingStageProps {
  level: SceneLevel;
  initialMode?: ScenePlayMode;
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

function buildInlineTokens(line: SceneLine, mode: ScenePlayMode): InlineToken[] {
  const words = String(line.text || '').trim().split(/\s+/).filter(Boolean);
  const precomputed = mode === 'expert' ? line.expertBlankWordIndices : line.blankWordIndices;
  const blankIndices =
    Array.isArray(precomputed) && precomputed.length > 0
      ? precomputed.filter((i) => i >= 0 && i < words.length)
      : computeDeterministicBlanks(line.text, line.lineIndex, mode);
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

export function SceneTypingStage({
  level,
  initialMode = 'easy',
  initialResume,
  previewMode = false,
  onExit,
  onSaveResume,
  onFlagLine,
  onComplete,
}: SceneTypingStageProps) {
  const startIdx =
    !previewMode &&
    initialResume &&
    initialResume.lastLineIndex > 0 &&
    initialResume.lastLineIndex < level.lines.length
      ? initialResume.lastLineIndex
      : 0;

  const [mode, setMode] = useState<ScenePlayMode>(initialMode);
  const [lineIndex, setLineIndex] = useState(startIdx);
  const [hasStarted, setHasStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [waitingAtEnd, setWaitingAtEnd] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const [slowMode, setSlowMode] = useState(false);
  const [playerError, setPlayerError] = useState('');
  const [playerReady, setPlayerReady] = useState(level.provider === 'html5');
  const [lang, setLang] = useState<string>('ta');
  const [showTranslation, setShowTranslation] = useState(initialMode === 'easy');
  const [viewportH, setViewportH] = useState<number | null>(null);
  const [currentSec, setCurrentSec] = useState<number>(() => level.lines[startIdx]?.startSec || level.clipStart || 0);
  const [flaggedLines, setFlaggedLines] = useState<Record<string, boolean>>({});
  const [flagBusy, setFlagBusy] = useState(false);

  const [typedByWord, setTypedByWord] = useState<Record<number, string>>(() => {
    if (previewMode || !initialResume?.resumeDraftJson) return {};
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
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  // Latest stats refs for timer/callbacks
  const statsRef = useRef({
    skippedChars: 0,
    skippedCount: 0,
    wrongChars: 0,
    totalChars: 0,
    hintsUsed: 0,
    score: 0,
    maxCombo: 0,
    missedWords: [] as string[],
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
    };
  }, [hintsUsed, maxCombo, missedWords, score, skippedChars, skippedCount, totalChars, wrongChars]);

  const currentLine = level.lines[lineIndex];
  const youtubeId = useMemo(
    () => (level.provider === 'youtube' ? parseYouTubeVideoId(level.youtubeVideoId || level.videoUrl) : ''),
    [level.provider, level.youtubeVideoId, level.videoUrl]
  );

  const totalDurationSec = useMemo(() => {
    if (level.lines.length === 0) return Math.max(0, level.durationSec || 0);
    const firstStart = level.lines[0].startSec || 0;
    const lastEnd = level.lines[level.lines.length - 1].endSec || level.clipEnd || level.durationSec || 0;
    return Math.max(0, lastEnd - firstStart);
  }, [level.clipEnd, level.durationSec, level.lines]);

  const elapsedDisplaySec = useMemo(() => {
    const firstStart = level.lines[0]?.startSec || 0;
    return Math.max(0, Math.min(totalDurationSec, currentSec - firstStart));
  }, [currentSec, level.lines, totalDurationSec]);

  const tokens = useMemo<InlineToken[]>(() => {
    if (!currentLine) return [];
    return buildInlineTokens(currentLine, mode);
  }, [currentLine, mode]);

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
    level.lines.length > 0
      ? Math.min(100, Math.round(((lineIndex + (lineCompleted ? 1 : 0)) / level.lines.length) * 100))
      : 0;

  const liveWpm = computeWpm(totalChars, activeTypingMs);
  const liveAccuracy = totalChars + skippedChars > 0 ? computeCharAccuracy(totalChars, wrongChars, hintsUsed, skippedChars) : 100;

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

  // Clear pending timers on unmount
  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
      }
    };
  }, []);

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
          controls: 0,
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
              const initStart = Math.max(0, level.lines[startIdx]?.startSec || level.clipStart || 0);
              ytPlayerRef.current?.seekTo(initStart, true);
              ytPlayerRef.current?.pauseVideo();
            } catch {
              // ignore
            }
          },
          onStateChange: (ev) => {
            if (disposed) return;
            const state = Number(ev.data);
            // 1 = playing, 2 = paused, 3 = buffering, 0 = ended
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
      durationSec,
    });
  }, [mode, onComplete, pausePlayback]);

  // Move to a line index (used both seamlessly while playing and after paused completion)
  const loadLine = useCallback(
    (nextIdx: number, seekAndPlay: boolean) => {
      if (nextIdx >= level.lines.length) {
        finishLevel();
        return;
      }
      setLineIndex(nextIdx);
      lineIndexRef.current = nextIdx;
      setTypedByWord({});
      setPraiseBurst(null);
      setWaitingAtEnd(false);
      waitingAtEndRef.current = false;
      lineCompletedRef.current = false;

      if (seekAndPlay) {
        const nextLine = level.lines[nextIdx];
        if (nextLine) {
          resumePlayback(nextLine.startSec);
        }
      }
    },
    [finishLevel, level.lines, resumePlayback]
  );

  // Precision 40ms type-along poll:
  // - If line is finished before endSec -> keep playing seamlessly with NO stop; load next line right at next.startSec
  // - If endSec is reached with blanks left -> pause immediately (<=0.2s) & wait
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!isPlayingRef.current || finishedRef.current) return;
      const nowSec = getPlayerTime();
      if (nowSec === null) return;
      setCurrentSec(nowSec);

      const idx = lineIndexRef.current;
      const line = level.lines[idx];
      if (!line) return;
      const nextLine = level.lines[idx + 1];

      if (lineCompletedRef.current) {
        // Finished early while playing — NEVER pause! Advance blanks seamlessly at next.startSec.
        if (nextLine) {
          if (nowSec >= nextLine.startSec - 0.05) {
            loadLine(idx + 1, false);
          }
        } else if (nowSec >= line.endSec - 0.05) {
          finishLevel();
        }
        return;
      }

      // Blanks remain — pause right at line.endSec and wait for player
      if (nowSec >= line.endSec - 0.04) {
        pausePlayback('end_wait');
        focusInput();
      }
    }, 40);
    return () => window.clearInterval(timer);
  }, [finishLevel, focusInput, getPlayerTime, level.lines, loadLine, pausePlayback]);

  // Persist resume state gently
  useEffect(() => {
    if (previewMode || !currentLine) return;
    const draftJson = JSON.stringify({ lineIndex, mode, typed: typedByWord });
    onSaveResume(lineIndex, draftJson);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineIndex, mode, typedByWord, previewMode]);

  // Schedule auto-resume ONLY when the last letter is typed while paused (waiting at end or manual pause)
  const triggerLineCompleted = useCallback(
    (finalCombo: number) => {
      setPraiseBurst(pickPraiseWord(finalCombo, lineIndexRef.current));
      lineCompletedRef.current = true;
      const idx = lineIndexRef.current;
      const isLast = idx + 1 >= level.lines.length;

      if (isPlayingRef.current) {
        // Playing seamlessly! Clear praise shortly and let the 40ms poll switch lines right at next.startSec.
        if (autoAdvanceTimerRef.current !== null) window.clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = window.setTimeout(() => {
          setPraiseBurst(null);
        }, 650);
        if (isLast) {
          // Wait until line.endSec in poll (or finish quickly if already past endSec)
          const nowSec = getPlayerTime();
          const line = level.lines[idx];
          if (nowSec !== null && line && nowSec >= line.endSec - 0.2) {
            finishLevel();
          }
        }
        return;
      }

      // Paused when finishing the last letter: ~0.6s non-blocking praise, then auto-resume playing!
      if (autoAdvanceTimerRef.current !== null) window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = window.setTimeout(() => {
        autoAdvanceTimerRef.current = null;
        if (isLast) {
          finishLevel();
        } else {
          loadLine(idx + 1, true);
        }
      }, 600);
    },
    [finishLevel, getPlayerTime, level.lines, loadLine]
  );

  // Record active typing time (capped at 4s gap so idle listening doesn't deflate WPM)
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
        setWrongFlashKey(`${cursor.wordIndex}:${cursor.charIndex}`);
        setShakeWordIdx(cursor.wordIndex);
        setMissedWords((prev) => (prev.includes(cursor.token.clean) ? prev : [...prev, cursor.token.clean]));
        window.setTimeout(() => {
          setWrongFlashKey(null);
          setShakeWordIdx(null);
        }, 320);
      }
    },
    [blankTokens, combo, currentLine, cursor, maxCombo, mode, recordActiveTyping, score, totalChars, triggerLineCompleted, typedByWord]
  );

  // Replay seeks to startSec and KEEPS typed letters (Part 1 requirement #4)
  const handleReplay = useCallback(() => {
    if (!currentLine) return;
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    resumePlayback(currentLine.startSec, 1);
  }, [currentLine, resumePlayback]);

  const handleSlowReplay = useCallback(() => {
    if (!currentLine) return;
    setSlowMode((prev) => {
      const next = !prev;
      resumePlayback(currentLine.startSec, next ? 0.75 : 1);
      return next;
    });
  }, [currentLine, resumePlayback]);

  const handleTogglePlayPause = useCallback(() => {
    if (!currentLine) return;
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
  }, [currentLine, getPlayerTime, pausePlayback, resumePlayback]);

  const handlePrevLine = useCallback(() => {
    if (lineIndex <= 0) return;
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    loadLine(lineIndex - 1, true);
  }, [lineIndex, loadLine]);

  const handleHint = useCallback(() => {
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
  }, [blankTokens, currentLine, cursor, focusInput, hintsUsed, triggerLineCompleted, typedByWord]);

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

  // Global keyboard shortcuts matching Part 1 spec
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
  }, [handleHint, handleReplay, handleSlowReplay, handleTogglePlayPause, handleTypedChar, hasStarted]);

  // Switch between Easy and Expert mode mid-stage cleanly
  const handleModeSwitch = useCallback(
    (nextMode: ScenePlayMode) => {
      if (nextMode === mode) return;
      setMode(nextMode);
      setTypedByWord({});
      setShowTranslation(nextMode === 'easy');
      lineCompletedRef.current = false;
      focusInput();
    },
    [focusInput, mode]
  );

  // In Expert mode, translation is only shown after the current line completes
  const canShowTranslation =
    showTranslation && lang !== 'off' && (mode === 'easy' || lineCompleted) && Boolean(currentLine?.translations?.[lang]);
  const activeTranslation = canShowTranslation ? currentLine?.translations?.[lang] || '' : '';

  if (!currentLine) {
    return (
      <div className="fixed inset-0 z-50 bg-[#F7F9FC] text-slate-900 dark:bg-[#0B101B] dark:text-slate-100 flex flex-col items-center justify-center p-6 text-center gap-4">
        <AlertTriangle className="w-10 h-10 text-teal-600 dark:text-teal-400" />
        <h2 className="font-display font-bold text-xl">{level.title}</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md">
          This scene does not have timed dialogue lines yet. Upload a transcript in Admin to play it.
        </p>
        <button
          type="button"
          onClick={onExit}
          className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm cursor-pointer"
        >
          Back to map
        </button>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#F7F9FC] text-slate-900 dark:bg-[#0B101B] dark:text-slate-100 flex flex-col overflow-hidden select-none"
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

      {/* 1. Calm minimal header: Close button + scene title */}
      <header className="shrink-0 h-12 px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              pausePlayback('system');
              onExit();
            }}
            aria-label="Close scene player"
            className="w-8 h-8 rounded-full hover:bg-slate-200/80 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <h1 className="font-display font-bold text-sm sm:text-base truncate text-slate-900 dark:text-white">
            {level.title}
          </h1>
          {previewMode && (
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-400/20 dark:text-amber-300 shrink-0">
              Preview
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex items-center rounded-full bg-slate-200/70 dark:bg-white/10 p-0.5 text-[11px] font-bold">
            {(['easy', 'expert'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleModeSwitch(m);
                }}
                className={`px-2.5 py-0.5 rounded-full capitalize cursor-pointer transition-colors ${
                  mode === m
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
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
                  ? 'text-teal-700 dark:text-teal-300 bg-teal-100/80 dark:bg-teal-500/20'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-white/10'
              }`}
            >
              <Flag className="w-3 h-3" />
              <span className="hidden sm:inline">{flaggedLines[currentLine.id] ? 'Flagged' : 'Flag'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Main vertical calm layout: video (~55%) -> thin progress + quiet stats -> icon row -> large monospace sentence */}
      <main className="flex-1 min-h-0 flex flex-col items-center px-4 sm:px-6 pb-4 pt-1 gap-3 max-w-5xl w-full mx-auto overflow-hidden">
        {/* 2. Centred 16:9 YouTube video (~55% height) */}
        <div className="w-full flex items-center justify-center shrink-0" style={{ height: 'min(55dvh, 460px)' }}>
          <div className="relative h-full max-w-full aspect-video rounded-2xl overflow-hidden bg-slate-950 shadow-lg ring-1 ring-slate-900/10 dark:ring-white/10">
            {level.provider === 'youtube' ? (
              <div ref={ytHostRef} className="w-full h-full [&_iframe]:w-full [&_iframe]:h-full pointer-events-none" />
            ) : (
              <video
                ref={htmlVideoRef}
                src={level.videoUrl}
                playsInline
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

            {/* Transparent click-catcher preserves typing focus & toggles play/pause */}
            {hasStarted && !playerError && (
              <button
                type="button"
                aria-label={isPlaying ? 'Pause video' : 'Play video'}
                onClick={(e) => {
                  e.stopPropagation();
                  handleTogglePlayPause();
                  focusInput();
                }}
                className="absolute inset-0 bg-transparent cursor-pointer"
              />
            )}

            {/* Initial click-to-start overlay */}
            {!hasStarted && !playerError && (
              <button
                type="button"
                disabled={!playerReady}
                onClick={(e) => {
                  e.stopPropagation();
                  resumePlayback(currentLine.startSec);
                }}
                className="absolute inset-0 bg-black/45 hover:bg-black/35 flex flex-col items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-wait"
              >
                <span className="w-14 h-14 rounded-full bg-teal-500 text-white flex items-center justify-center shadow-xl transition-transform hover:scale-105">
                  <Play className="w-6 h-6 fill-white ml-0.5" />
                </span>
                <span className="text-xs font-semibold text-white/95 drop-shadow">
                  {playerReady ? 'Play clip' : 'Loading video…'}
                </span>
              </button>
            )}

            {/* Subtle buffering pill */}
            {isBuffering && hasStarted && !playerError && (
              <div className="pointer-events-none absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/60 text-white/90 text-[11px] font-medium">
                Buffering…
              </div>
            )}

            {/* Non-blocking praise word */}
            {praiseBurst && (
              <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
                <span className="px-4 py-1.5 rounded-full bg-teal-600/95 text-white font-display font-bold text-base shadow-lg">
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

        {/* 3. Thin progress bar + small quiet stats row */}
        <div className="w-full max-w-3xl shrink-0 space-y-1.5">
          <div className="h-1 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-teal-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono-num text-slate-500 dark:text-slate-400 px-0.5">
            <span>
              {lineIndex + 1} / {level.lines.length}
            </span>
            <span>{liveWpm} WPM</span>
            <span>{liveAccuracy}%</span>
            <span>
              {formatClockSec(elapsedDisplaySec)} / {formatClockSec(totalDurationSec)}
            </span>
          </div>
        </div>

        {/* 4. Quiet icon row: prev, play/pause, replay, slow 0.75x, hint */}
        <div
          className="flex flex-wrap items-center justify-center gap-2 shrink-0"
          onClick={(e) => {
            e.stopPropagation();
            focusInput();
          }}
        >
          <button
            type="button"
            disabled={lineIndex <= 0}
            onClick={(e) => {
              e.stopPropagation();
              handlePrevLine();
            }}
            aria-label="Previous line"
            title="Previous line"
            className="w-9 h-9 rounded-full bg-slate-200/70 hover:bg-slate-300/80 dark:bg-white/8 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer disabled:opacity-35 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleTogglePlayPause();
            }}
            aria-label={isPlaying ? 'Pause clip' : 'Play clip'}
            title="Play / Pause (Esc)"
            className="w-10 h-10 rounded-full bg-teal-600 hover:bg-teal-700 text-white flex items-center justify-center cursor-pointer transition-colors shadow-sm"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleReplay();
            }}
            aria-label="Replay line"
            title="Replay (Tab)"
            className="w-9 h-9 rounded-full bg-slate-200/70 hover:bg-slate-300/80 dark:bg-white/8 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleSlowReplay();
            }}
            aria-label="Slow replay 0.75x"
            title="Slow 0.75× (Shift+Tab)"
            className={`h-9 px-2.5 rounded-full inline-flex items-center gap-1 text-xs font-medium cursor-pointer transition-colors ${
              slowMode
                ? 'bg-teal-100 text-teal-800 dark:bg-teal-500/25 dark:text-teal-200'
                : 'bg-slate-200/70 hover:bg-slate-300/80 dark:bg-white/8 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Turtle className="w-4 h-4" />
            <span className="hidden sm:inline">0.75×</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleHint();
            }}
            aria-label="Hint letter"
            title="Hint (Ctrl+H)"
            className="w-9 h-9 rounded-full bg-slate-200/70 hover:bg-slate-300/80 dark:bg-white/8 dark:hover:bg-white/15 text-amber-600 dark:text-amber-300 flex items-center justify-center cursor-pointer transition-colors"
          >
            <Lightbulb className="w-4 h-4" />
          </button>

          <span className="hidden sm:inline-block h-4 w-px bg-slate-300 dark:bg-white/15 mx-0.5" />

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowTranslation((v) => !v);
            }}
            title={mode === 'expert' ? 'Translation shows after line finishes' : 'Toggle translation'}
            className={`inline-flex items-center gap-1 px-2.5 h-8 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
              showTranslation
                ? 'bg-slate-200 text-slate-800 dark:bg-white/15 dark:text-slate-100'
                : 'bg-transparent text-slate-500 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-white/10'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <select
              value={lang}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => {
                setLang(e.target.value);
                if (e.target.value !== 'off') setShowTranslation(true);
              }}
              aria-label="Translation language"
              className="bg-transparent text-[11px] outline-none cursor-pointer"
            >
              {LANG_OPTIONS.map((o) => (
                <option key={o.code} value={o.code} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                  {o.label}
                </option>
              ))}
            </select>
          </button>
        </div>

        {/* 5. Large monospace centred sentence wrapping only between words */}
        <div
          className="flex-1 min-h-0 w-full max-w-4xl flex flex-col items-center justify-center gap-2.5 px-1 overflow-y-auto"
          onClick={(e) => {
            e.stopPropagation();
            focusInput();
          }}
        >
          <div className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-2 text-center font-mono text-xl sm:text-2xl md:text-[28px] leading-[1.65]">
            {tokens.map((tok) => {
              if (!tok.isBlank) {
                return (
                  <span
                    key={tok.wordIndex}
                    className="whitespace-nowrap text-slate-800 dark:text-slate-100 font-medium"
                  >
                    {tok.raw}
                  </span>
                );
              }
              const typed = typedByWord[tok.wordIndex] || '';
              const wordFinished = typed.length >= tok.clean.length;
              const isShaking = shakeWordIdx === tok.wordIndex;
              return (
                <span
                  key={tok.wordIndex}
                  className={`inline-flex items-baseline whitespace-nowrap ${
                    wordFinished ? 'border-b border-teal-500/80 dark:border-teal-400/70' : ''
                  } ${isShaking ? 'animate-[shake_0.28s_ease-in-out]' : ''}`}
                >
                  {tok.prefixPunct && (
                    <span className="text-slate-500 dark:text-slate-400">{tok.prefixPunct}</span>
                  )}
                  <span className="inline-flex items-baseline tracking-[0.06em]">
                    {tok.clean.split('').map((ch, cIdx) => {
                      const isFilled = cIdx < typed.length;
                      const isCurrent = cursor?.wordIndex === tok.wordIndex && cursor?.charIndex === cIdx;
                      const isWrong = wrongFlashKey === `${tok.wordIndex}:${cIdx}`;
                      const showFaint = mode === 'easy' && !isFilled;
                      return (
                        <span
                          key={cIdx}
                          className={`inline-flex items-center justify-center min-w-[0.95ch] rounded-sm transition-colors ${
                            isWrong
                              ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                              : isFilled
                                ? 'text-teal-600 dark:text-teal-400 font-semibold'
                                : isCurrent
                                  ? 'bg-teal-500/15 dark:bg-teal-400/20 text-slate-900 dark:text-white underline decoration-teal-500 decoration-2 underline-offset-4'
                                  : 'text-slate-400/60 dark:text-slate-500/60'
                          }`}
                        >
                          {isFilled ? typed[cIdx] : showFaint ? ch : '·'}
                        </span>
                      );
                    })}
                  </span>
                  {tok.suffixPunct && (
                    <span className="text-slate-500 dark:text-slate-400">{tok.suffixPunct}</span>
                  )}
                </span>
              );
            })}
          </div>

          {/* 6. Optional small grey translation */}
          {activeTranslation ? (
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 text-center max-w-2xl px-2">
              {activeTranslation}
            </p>
          ) : waitingAtEnd && !lineCompleted ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
              Paused — type the missing letters to continue.
            </p>
          ) : manualPaused && !lineCompleted ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
              Paused — keep typing, or press Esc to resume.
            </p>
          ) : null}

          <p className="hidden md:block text-[10px] text-slate-400 dark:text-slate-500 tracking-wide pt-1">
            Tab replay · Shift+Tab 0.75× · Esc pause/resume · Ctrl+H hint
          </p>
        </div>
      </main>
    </div>
  );
}
