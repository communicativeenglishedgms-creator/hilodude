import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  FastForward,
  Globe,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Turtle,
  X,
} from 'lucide-react';
import type { SceneBlankDensity, SceneLevel, SceneProgressRecord } from '@/src/types/sceneTyping';
import {
  computeCharAccuracy,
  getBlankPercentForDensity,
  isLetterMatch,
  parseYouTubeVideoId,
  pickPraiseWord,
  tokenizeLineForBlanks,
  type BlankToken,
} from '@/src/utils/sceneTypingLogic';
import {
  loadYouTubeIframeApi,
  mapYouTubeError,
  type YouTubePlayerLike,
} from '@/src/services/VideoPlayerAdapter';

interface SceneTypingStageProps {
  level: SceneLevel;
  initialResume?: SceneProgressRecord | null;
  previewMode?: boolean;
  onExit: () => void;
  onSaveResume: (lineIndex: number, draftJson: string) => void;
  onComplete: (result: {
    accuracy: number;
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

export function SceneTypingStage({
  level,
  initialResume,
  previewMode = false,
  onExit,
  onSaveResume,
  onComplete,
}: SceneTypingStageProps) {
  const startIdx =
    !previewMode &&
    initialResume &&
    initialResume.lastLineIndex > 0 &&
    initialResume.lastLineIndex < level.lines.length
      ? initialResume.lastLineIndex
      : 0;

  const [lineIndex, setLineIndex] = useState(startIdx);
  const [density, setDensity] = useState<SceneBlankDensity | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [slowMode, setSlowMode] = useState(false);
  const [playerError, setPlayerError] = useState('');
  const [playerReady, setPlayerReady] = useState(level.provider === 'html5');
  const [lang, setLang] = useState<string>('ta');
  const [showTranslation, setShowTranslation] = useState(false);
  const [viewportH, setViewportH] = useState<number | null>(null);

  const [typedByWord, setTypedByWord] = useState<Record<number, string>>(() => {
    if (previewMode || !initialResume?.resumeDraftJson) return {};
    try {
      const parsed = JSON.parse(initialResume.resumeDraftJson) as {
        lineIndex?: number;
        typed?: Record<number, string>;
      };
      return parsed.lineIndex === startIdx && parsed.typed ? parsed.typed : {};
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
  const [missedWords, setMissedWords] = useState<string[]>([]);

  const startTimeRef = useRef<number>(Date.now());
  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YouTubePlayerLike | null>(null);
  const htmlVideoRef = useRef<HTMLVideoElement | null>(null);
  const hiddenInputRef = useRef<HTMLInputElement | null>(null);
  const advancingRef = useRef(false);
  const pauseTargetRef = useRef<number | null>(null);
  const isPlayingRef = useRef(false);

  const currentLine = level.lines[lineIndex];
  const youtubeId = useMemo(
    () => (level.provider === 'youtube' ? parseYouTubeVideoId(level.youtubeVideoId || level.videoUrl) : ''),
    [level.provider, level.youtubeVideoId, level.videoUrl]
  );

  const activeBlankPercent = getBlankPercentForDensity(density ?? undefined, level.blankPercent || 45);
  const tokens: BlankToken[] = useMemo(() => {
    if (!currentLine) return [];
    return tokenizeLineForBlanks(currentLine, activeBlankPercent);
  }, [currentLine, activeBlankPercent]);

  const blankTokens = useMemo(() => tokens.filter((t) => t.isBlank), [tokens]);

  // Compute current active cursor slot (wordIndex + charIndex)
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
  const progressPct = level.lines.length > 0 ? Math.min(100, Math.round(((lineIndex + (lineCompleted ? 1 : 0)) / level.lines.length) * 100)) : 0;

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  // Keep layout above mobile virtual keyboard using visualViewport
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const update = () => {
      setViewportH(Math.round(vv.height));
    };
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
    }, 30);
  }, []);

  // Pause & seek helpers
  const pausePlayback = useCallback(() => {
    pauseTargetRef.current = null;
    setIsPlaying(false);
    try {
      if (level.provider === 'youtube' && ytPlayerRef.current) {
        ytPlayerRef.current.pauseVideo();
      } else if (level.provider === 'html5' && htmlVideoRef.current) {
        htmlVideoRef.current.pause();
      }
    } catch {
      // ignore player teardown race
    }
  }, [level.provider]);

  const playSegment = useCallback(
    (startSec: number, endSec: number, rate?: number) => {
      if (!currentLine) return;
      const playRate = typeof rate === 'number' ? rate : slowMode ? 0.75 : 1;
      pauseTargetRef.current = endSec;
      setHasStarted(true);
      setIsPlaying(true);
      setPlayerError('');
      try {
        if (level.provider === 'youtube' && ytPlayerRef.current) {
          ytPlayerRef.current.setPlaybackRate(playRate);
          ytPlayerRef.current.seekTo(Math.max(0, startSec), true);
          ytPlayerRef.current.playVideo();
        } else if (level.provider === 'html5' && htmlVideoRef.current) {
          htmlVideoRef.current.playbackRate = playRate;
          htmlVideoRef.current.currentTime = Math.max(0, startSec);
          void htmlVideoRef.current.play().catch(() => {
            setIsPlaying(false);
          });
        }
      } catch {
        setIsPlaying(false);
      }
      focusInput();
    },
    [currentLine, focusInput, level.provider, slowMode]
  );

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
            if (!disposed) {
              setPlayerReady(true);
              try {
                ytPlayerRef.current?.seekTo(Math.max(0, currentLine?.startSec || level.clipStart || 0), true);
                ytPlayerRef.current?.pauseVideo();
              } catch {
                // ignore
              }
            }
          },
          onStateChange: (ev) => {
            if (disposed) return;
            // 1 = playing, 2 = paused, 0 = ended
            if (ev.data === 1) setIsPlaying(true);
            if (ev.data === 2 || ev.data === 0) setIsPlaying(false);
          },
          onError: (ev) => {
            if (disposed) return;
            setPlayerError(mapYouTubeError(Number(ev.data)).message);
            setIsPlaying(false);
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

  // Precision 60ms timer poll so video auto-pauses within ≤0.2s of line.endSec
  useEffect(() => {
    const timer = window.setInterval(() => {
      const targetEnd = pauseTargetRef.current;
      if (targetEnd === null || !isPlayingRef.current) return;
      try {
        let nowSec = 0;
        if (level.provider === 'youtube' && ytPlayerRef.current && typeof ytPlayerRef.current.getCurrentTime === 'function') {
          nowSec = ytPlayerRef.current.getCurrentTime() || 0;
        } else if (level.provider === 'html5' && htmlVideoRef.current) {
          nowSec = htmlVideoRef.current.currentTime || 0;
        } else {
          return;
        }
        if (nowSec >= targetEnd - 0.04) {
          pausePlayback();
          focusInput();
        }
      } catch {
        // ignore polling error
      }
    }, 60);
    return () => window.clearInterval(timer);
  }, [focusInput, level.provider, pausePlayback]);

  // Persist resume state gently
  useEffect(() => {
    if (previewMode || !currentLine) return;
    const draftJson = JSON.stringify({ lineIndex, typed: typedByWord });
    onSaveResume(lineIndex, draftJson);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineIndex, typedByWord, previewMode]);

  const finishLevel = useCallback(
    (finalSkippedChars: number, finalSkippedCount: number, finalWrongChars: number, finalTotalChars: number, finalHints: number, finalScore: number, finalMaxCombo: number, finalMissed: string[]) => {
      pausePlayback();
      const durationSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      const accuracy = computeCharAccuracy(finalTotalChars, finalWrongChars, finalHints, finalSkippedChars);
      onComplete({
        accuracy,
        score: finalScore,
        maxCombo: finalMaxCombo,
        hintsUsed: finalHints,
        skippedCount: finalSkippedCount,
        totalChars: finalTotalChars,
        wrongChars: finalWrongChars,
        missedWords: finalMissed,
        durationSec,
      });
    },
    [onComplete, pausePlayback]
  );

  // Advance automatically after praise burst when a line completes
  const advanceToNextLine = useCallback(
    (fromSkipped = false, extraSkipChars = 0) => {
      if (advancingRef.current) return;
      advancingRef.current = true;
      const nextIdx = lineIndex + 1;
      const nextSkipCount = skippedCount + (fromSkipped ? 1 : 0);
      const nextSkipChars = skippedChars + extraSkipChars;

      if (nextIdx >= level.lines.length) {
        window.setTimeout(() => {
          advancingRef.current = false;
          finishLevel(nextSkipChars, nextSkipCount, wrongChars, totalChars, hintsUsed, score, maxCombo, missedWords);
        }, fromSkipped ? 120 : 650);
        return;
      }

      window.setTimeout(() => {
        setLineIndex(nextIdx);
        setTypedByWord({});
        setPraiseBurst(null);
        advancingRef.current = false;
        const nextLine = level.lines[nextIdx];
        if (nextLine) {
          playSegment(nextLine.startSec, nextLine.endSec);
        }
      }, fromSkipped ? 120 : 850);
    },
    [finishLevel, hintsUsed, level.lines, lineIndex, maxCombo, missedWords, playSegment, score, skippedChars, skippedCount, totalChars, wrongChars]
  );

  // Handle single letter typed
  const handleTypedChar = useCallback(
    (rawChar: string) => {
      if (!currentLine || !cursor || lineCompleted || advancingRef.current) return;
      if (rawChar.length !== 1 || !/[a-zA-Z0-9]/.test(rawChar)) return;

      const expected = cursor.token.clean[cursor.charIndex];
      if (!expected) return;

      if (isLetterMatch(rawChar, expected)) {
        const nextTyped = (typedByWord[cursor.wordIndex] || '') + expected;
        const updatedTyped = { ...typedByWord, [cursor.wordIndex]: nextTyped };
        const nextCombo = combo + 1;
        const nextMaxCombo = Math.max(maxCombo, nextCombo);
        const nextTotal = totalChars + 1;
        const nextScore = score + 10 + Math.min(20, nextCombo * 2);

        setTypedByWord(updatedTyped);
        setCombo(nextCombo);
        setMaxCombo(nextMaxCombo);
        setTotalChars(nextTotal);
        setScore(nextScore);

        // Check if this letter completed the entire line
        const allDone = blankTokens.every((tok) => (updatedTyped[tok.wordIndex] || '').length >= tok.clean.length);
        if (allDone) {
          setPraiseBurst(pickPraiseWord(nextCombo, lineIndex));
          advanceToNextLine(false, 0);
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
    [advanceToNextLine, blankTokens, combo, currentLine, cursor, lineCompleted, lineIndex, maxCombo, score, totalChars, typedByWord]
  );

  const handleReplay = useCallback(() => {
    if (!currentLine) return;
    playSegment(currentLine.startSec, currentLine.endSec, 1);
  }, [currentLine, playSegment]);

  const handleSlowReplay = useCallback(() => {
    if (!currentLine) return;
    setSlowMode(true);
    playSegment(currentLine.startSec, currentLine.endSec, 0.75);
  }, [currentLine, playSegment]);

  const handleTogglePlayPause = useCallback(() => {
    if (!currentLine) return;
    if (isPlaying) pausePlayback();
    else playSegment(currentLine.startSec, currentLine.endSec);
  }, [currentLine, isPlaying, pausePlayback, playSegment]);

  const handleHint = useCallback(() => {
    if (!currentLine || !cursor || advancingRef.current) return;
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

    const allDone = blankTokens.every((tok) => (updatedTyped[tok.wordIndex] || '').length >= tok.clean.length);
    if (allDone) {
      setPraiseBurst('Got it!');
      advanceToNextLine(false, 0);
    }
    focusInput();
  }, [advanceToNextLine, blankTokens, currentLine, cursor, focusInput, hintsUsed, typedByWord]);

  const handleSkip = useCallback(() => {
    if (!currentLine || advancingRef.current) return;
    const remainingChars = blankTokens.reduce(
      (sum, tok) => sum + Math.max(0, tok.clean.length - (typedByWord[tok.wordIndex] || '').length),
      0
    );
    const remainingWords = blankTokens
      .filter((tok) => (typedByWord[tok.wordIndex] || '').length < tok.clean.length)
      .map((tok) => tok.clean);
    setSkippedCount((c) => c + 1);
    setSkippedChars((c) => c + remainingChars);
    setCombo(0);
    if (remainingWords.length) {
      setMissedWords((prev) => Array.from(new Set([...prev, ...remainingWords])));
    }
    advanceToNextLine(true, remainingChars);
  }, [advanceToNextLine, blankTokens, currentLine, typedByWord]);

  // Global keyboard shortcuts (desktop)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        pausePlayback();
        onExit();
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
      if (e.ctrlKey && e.key === 'Enter') {
        e.preventDefault();
        handleSkip();
        return;
      }
      if (e.target === hiddenInputRef.current) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ') {
        if (!hasStarted || lineCompleted) {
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
  }, [handleHint, handleReplay, handleSkip, handleSlowReplay, handleTogglePlayPause, handleTypedChar, hasStarted, lineCompleted, onExit, pausePlayback]);

  const activeTranslation =
    showTranslation && lang !== 'off' && currentLine?.translations
      ? currentLine.translations[lang] || ''
      : '';

  if (!currentLine) {
    return (
      <div className="fixed inset-0 z-50 bg-[#06090F] text-white flex flex-col items-center justify-center p-6 text-center gap-4">
        <AlertTriangle className="w-10 h-10 text-amber-400" />
        <h2 className="font-display font-bold text-xl">{level.title}</h2>
        <p className="text-sm text-slate-300 max-w-md">
          This movie scene does not have timed dialogue lines yet. Add a transcript in Admin to play it.
        </p>
        <button
          type="button"
          onClick={onExit}
          className="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
        >
          Back to map
        </button>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#06090F] text-white flex flex-col overflow-hidden select-none"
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

      {/* Slim progress bar at very top edge */}
      <div className="h-1 w-full bg-white/10 shrink-0">
        <div
          className="h-full bg-gradient-to-r from-amber-400 via-orange-400 to-emerald-400 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Minimal top cinema header: single Close (X), title, combo, score */}
      <header className="shrink-0 h-12 px-3 sm:px-5 flex items-center justify-between gap-3 border-b border-white/10 bg-[#06090F]/95">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              pausePlayback();
              onExit();
            }}
            aria-label="Close scene player"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="min-w-0 flex items-baseline gap-2">
            <h1 className="font-display font-bold text-sm sm:text-base truncate">{level.title}</h1>
            <span className="hidden sm:inline text-xs text-slate-400 font-mono-num shrink-0">
              {lineIndex + 1}/{level.lines.length}
            </span>
          </div>
          {previewMode && (
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/40 shrink-0">
              Preview
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 sm:gap-5 shrink-0 font-mono-num text-xs sm:text-sm">
          <div className="flex items-center gap-1 text-amber-300">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 hidden sm:inline">Combo</span>
            <span className="font-bold">{combo}x</span>
          </div>
          <div className="flex items-center gap-1 text-emerald-300">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 hidden sm:inline">Score</span>
            <span className="font-bold">{score}</span>
          </div>
        </div>
      </header>

      {/* Main full-screen stage: 16:9 video (~60% height) + underline sentence cells directly beneath */}
      <main className="flex-1 min-h-0 flex flex-col items-center justify-between px-3 sm:px-6 py-2 sm:py-3 gap-2 sm:gap-3 overflow-hidden">
        {/* Centered 16:9 Video Area */}
        <div className="w-full flex-1 min-h-0 flex items-center justify-center">
          <div className="relative h-full max-h-full aspect-video max-w-full rounded-xl overflow-hidden bg-black shadow-2xl shadow-black/70 border border-white/10">
            {level.provider === 'youtube' ? (
              <div ref={ytHostRef} className="w-full h-full [&_iframe]:w-full [&_iframe]:h-full" />
            ) : (
              <video
                ref={htmlVideoRef}
                src={level.videoUrl}
                playsInline
                preload="metadata"
                onCanPlay={() => setPlayerReady(true)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onError={() => setPlayerError('Video file failed to load.')}
                className="w-full h-full object-contain bg-black"
              />
            )}

            {/* Click-to-start overlay before first play */}
            {!hasStarted && !playerError && (
              <button
                type="button"
                disabled={!playerReady}
                onClick={(e) => {
                  e.stopPropagation();
                  playSegment(currentLine.startSec, currentLine.endSec);
                }}
                className="absolute inset-0 bg-black/55 hover:bg-black/45 flex flex-col items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-wait"
              >
                <span className="w-16 h-16 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-2xl shadow-amber-400/30 transition-transform hover:scale-105">
                  <Play className="w-7 h-7 fill-slate-950 ml-1" />
                </span>
                <span className="text-sm font-bold text-white drop-shadow">
                  {playerReady ? 'Click to play clip' : 'Loading video...'}
                </span>
              </button>
            )}

            {/* Praise word burst floating over the video on line completion */}
            {praiseBurst && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25 animate-fade-in">
                <div className="px-6 py-2.5 rounded-full bg-amber-400 text-slate-950 font-display font-extrabold text-2xl sm:text-3xl shadow-2xl shadow-amber-400/40 animate-bounce">
                  {praiseBurst}
                </div>
              </div>
            )}

            {/* Embed / playback error overlay */}
            {playerError && (
              <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-5 text-center gap-2">
                <AlertTriangle className="w-8 h-8 text-rose-400" />
                <p className="text-sm font-semibold text-rose-200 max-w-sm">{playerError}</p>
              </div>
            )}
          </div>
        </div>

        {/* Sentence Typing Strip directly under video — small underline letter cells, words never break */}
        <div
          className="w-full max-w-4xl shrink-0 flex flex-col items-center gap-2 pb-1"
          onClick={(e) => {
            e.stopPropagation();
            focusInput();
          }}
        >
          {/* Spoken sentence line */}
          <div className="flex flex-wrap items-baseline justify-center gap-x-2.5 sm:gap-x-3 gap-y-2.5 px-2 text-center leading-relaxed">
            {tokens.map((tok) => {
              if (!tok.isBlank) {
                return (
                  <span
                    key={tok.wordIndex}
                    className="whitespace-nowrap text-lg sm:text-2xl font-medium text-slate-200 tracking-wide"
                  >
                    {tok.raw}
                  </span>
                );
              }
              const typed = typedByWord[tok.wordIndex] || '';
              const isShaking = shakeWordIdx === tok.wordIndex;
              return (
                <span
                  key={tok.wordIndex}
                  className={`inline-flex items-baseline whitespace-nowrap ${
                    isShaking ? 'animate-[shake_0.28s_ease-in-out]' : ''
                  }`}
                >
                  {tok.prefixPunct && (
                    <span className="text-lg sm:text-2xl text-slate-400 mr-0.5">{tok.prefixPunct}</span>
                  )}
                  <span className="inline-flex items-baseline gap-[3px]">
                    {tok.clean.split('').map((ch, cIdx) => {
                      const isFilled = cIdx < typed.length;
                      const isCurrent = cursor?.wordIndex === tok.wordIndex && cursor?.charIndex === cIdx;
                      const isWrong = wrongFlashKey === `${tok.wordIndex}:${cIdx}`;
                      return (
                        <span
                          key={cIdx}
                          className={`inline-flex items-center justify-center w-[1.15ch] sm:w-[1.25ch] h-[1.55em] text-lg sm:text-2xl font-mono font-bold border-b-2 transition-colors ${
                            isWrong
                              ? 'border-rose-500 text-rose-400 bg-rose-500/15'
                              : isFilled
                                ? 'border-emerald-400 text-emerald-300'
                                : isCurrent
                                  ? 'border-amber-400 text-white bg-amber-400/10'
                                  : 'border-white/40 text-transparent'
                          }`}
                        >
                          {isFilled ? typed[cIdx] : isCurrent ? '_' : '\u00A0'}
                        </span>
                      );
                    })}
                  </span>
                  {tok.suffixPunct && (
                    <span className="text-lg sm:text-2xl text-slate-400 ml-0.5">{tok.suffixPunct}</span>
                  )}
                </span>
              );
            })}
          </div>

          {/* Optional Translation Line */}
          {activeTranslation && (
            <p className="text-xs sm:text-sm text-amber-200/85 text-center max-w-2xl px-2">
              {activeTranslation}
            </p>
          )}

          {/* Quiet icon controls + subtle density/translation + shortcut hints */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleTogglePlayPause();
              }}
              aria-label={isPlaying ? 'Pause clip' : 'Play clip'}
              title="Play / Pause"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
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
              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-full bg-white/8 hover:bg-white/16 text-slate-200 text-xs font-medium cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Replay</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleSlowReplay();
              }}
              aria-label="Slow replay 0.75x"
              title="Slow 0.75x (Shift+Tab)"
              className={`inline-flex items-center gap-1 px-2.5 h-8 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                slowMode ? 'bg-sky-500/25 text-sky-200' : 'bg-white/8 hover:bg-white/16 text-slate-200'
              }`}
            >
              <Turtle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Slow</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleHint();
              }}
              aria-label="Hint letter"
              title="Hint (Ctrl+H)"
              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-full bg-white/8 hover:bg-white/16 text-amber-200 text-xs font-medium cursor-pointer transition-colors"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Hint</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleSkip();
              }}
              aria-label="Skip line"
              title="Skip (Ctrl+Enter)"
              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-full bg-white/8 hover:bg-white/16 text-slate-300 text-xs font-medium cursor-pointer transition-colors"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Skip</span>
            </button>

            <span className="hidden sm:inline h-4 w-px bg-white/15" />

            {/* Compact blank density toggle */}
            <div className="inline-flex items-center gap-0.5 rounded-full bg-white/6 p-0.5">
              {(['easy', 'normal', 'hard'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDensity(d);
                    setTypedByWord({});
                    focusInput();
                  }}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize cursor-pointer transition-colors ${
                    density === d ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            {/* Translation toggle if available */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowTranslation((v) => !v);
              }}
              title="Toggle translation"
              className={`inline-flex items-center gap-1 px-2 h-7 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                showTranslation ? 'bg-emerald-500/20 text-emerald-200' : 'bg-white/6 text-slate-400 hover:text-white'
              }`}
            >
              <Globe className="w-3 h-3" />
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
                  <option key={o.code} value={o.code} className="bg-slate-900 text-white">
                    {o.label}
                  </option>
                ))}
              </select>
            </button>
          </div>

          <p className="hidden md:block text-[10px] text-slate-500 tracking-wide">
            Tab replay · Shift+Tab slow · Ctrl+H hint · Ctrl+Enter skip · Esc close
          </p>
        </div>
      </main>
    </div>
  );
}
