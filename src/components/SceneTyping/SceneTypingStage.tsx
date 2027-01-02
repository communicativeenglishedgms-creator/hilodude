import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  Clock,
  Flag,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { SceneLevel, SceneLine, ScenePlayMode, SceneProgressRecord } from '@/src/types/sceneTyping';
import {
  computeCharAccuracy,
  computeDeterministicBlanks,
  computeWpm,
  evaluatePeakApplause,
  getEffectivePeakTime,
  isLetterMatch,
  normalizeWordLetters,
  parseYouTubeVideoId,
  pickPraiseWord,
  savePeakTimeOverride,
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
import { isLowEndDevice } from '@/src/utils/deviceCapabilities';
import {
  readCinemaSoundEnabled,
  TheatreAudioEngine,
} from '@/src/services/TheatreAudioEngine';
import { FilmConfettiCanvas } from './FilmConfettiCanvas';
import {
  AudienceSilhouettes,
  ClapperboardIcon,
  FilmReelIcon,
  ProjectorLampIcon,
  SpeedAnimalIcon,
} from './TheatreControls';
import { AnimalInterviewScene } from '@/src/components/Interview/AnimalInterviewScene';
import type { AnimalId } from '@/src/constants/animalCast';
import { SELECTED_ANIMAL_KEY } from '@/src/store/useAppStore';

const VALID_ANIMALS = new Set<AnimalId>(['hoot', 'zara', 'tara', 'bruno', 'leo']);

function readUserAnimalId(): AnimalId {
  if (typeof window === 'undefined') return 'hoot';
  try {
    const raw = window.localStorage.getItem(SELECTED_ANIMAL_KEY) || '';
    return VALID_ANIMALS.has(raw as AnimalId) ? (raw as AnimalId) : 'hoot';
  } catch {
    return 'hoot';
  }
}

interface SceneTypingStageProps {
  level: SceneLevel;
  initialMode?: ScenePlayMode;
  initialCinemaMode?: CinemaMode;
  autoStartIntro?: boolean;
  weakLineIndices?: number[];
  initialResume?: SceneProgressRecord | null;
  previewMode?: boolean;
  isAdmin?: boolean;
  onExit: () => void;
  onSaveResume: (lineIndex: number, draftJson: string) => void;
  onFlagLine?: (line: SceneLine, currentVideoSec: number) => Promise<void> | void;
  onSavePeakTime?: (levelId: string, peakTimeSec: number | null) => Promise<void> | void;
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
  isAdmin = false,
  onExit,
  onSaveResume,
  onFlagLine,
  onSavePeakTime,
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
  const [, setCompletedLinesSet] = useState<number[]>([]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [, setIsBuffering] = useState(false);
  const [waitingAtEnd, setWaitingAtEnd] = useState(false);
  const [, setManualPaused] = useState(false);
  const [slowMode, setSlowMode] = useState(false);
  const [playerError, setPlayerError] = useState('');
  const [playerReady, setPlayerReady] = useState(level.provider === 'html5');
  const [ytRetryCount, setYtRetryCount] = useState(0);
  const [lang, setLang] = useState<string>('ta');
  const [showTranslation, setShowTranslation] = useState(defaultCinemaMode !== 'listen_type');
  const [viewportH, setViewportH] = useState<number | null>(null);
  const [currentSec, setCurrentSec] = useState<number>(() => activeLines[startIdx]?.startSec || level.clipStart || 0);
  const [flaggedLines, setFlaggedLines] = useState<Record<string, boolean>>({});
  const [flagBusy, setFlagBusy] = useState(false);

  // Theatre audio, applause, tactile animation triggers & editable peakTime
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => readCinemaSoundEnabled());
  const [applauseActive, setApplauseActive] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [replayAnimKey, setReplayAnimKey] = useState(0);
  const [speedAnimKey, setSpeedAnimKey] = useState(0);
  const [lampAnimKey, setLampAnimKey] = useState(0);
  const [ticketFlipKey, setTicketFlipKey] = useState(0);
  const [clapModeId, setClapModeId] = useState<CinemaMode | null>(null);
  const [peakTimeSec, setPeakTimeSec] = useState<number | null>(() => getEffectivePeakTime(level));
  const [peakEditorOpen, setPeakEditorOpen] = useState(false);
  const [peakDraft, setPeakDraft] = useState<string>(() => {
    const val = getEffectivePeakTime(level);
    return val !== null ? String(val) : '';
  });
  const [peakStatus, setPeakStatus] = useState('');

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
  const [praiseKey, setPraiseKey] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [totalChars, setTotalChars] = useState(0);
  const [wrongChars, setWrongChars] = useState(0);
  const [, setActiveTypingMs] = useState(0);
  const [missedWords, setMissedWords] = useState<string[]>([]);
  const [weakLinesSet, setWeakLinesSet] = useState<number[]>([]);

  const startTimeRef = useRef<number>(Date.now());
  const lastKeyTimeRef = useRef<number | null>(null);
  const activeTypingMsRef = useRef<number>(0);
  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YouTubePlayerLike | null>(null);
  const htmlVideoRef = useRef<HTMLVideoElement | null>(null);
  const hiddenInputRef = useRef<HTMLInputElement | null>(null);
  const audioEngineRef = useRef<TheatreAudioEngine | null>(null);
  const peakTriggeredRef = useRef(false);
  const lastPollSecRef = useRef<number>(activeLines[startIdx]?.startSec || level.clipStart || 0);
  const applauseTimerRef = useRef<number | null>(null);
  const praiseTimerRef = useRef<number | null>(null);
  const clapTimerRef = useRef<number | null>(null);

  const isPlayingRef = useRef(false);
  const lineIndexRef = useRef(lineIndex);
  const lineCompletedRef = useRef(false);
  const waitingAtEndRef = useRef(false);
  const manualPausedRef = useRef(false);
  const resumeMountSkippedRef = useRef(false);
  const timingOffsetSec = Math.max(-2, Math.min(2, Number(level.timingOffsetSec || 0)));
  const peakTimeRef = useRef<number | null>(peakTimeSec);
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
      skippedChars: 0,
      skippedCount: 0,
      wrongChars,
      totalChars,
      hintsUsed,
      score,
      maxCombo,
      missedWords,
      weakLines: weakLinesSet,
    };
  }, [hintsUsed, maxCombo, missedWords, score, totalChars, weakLinesSet, wrongChars]);

  useEffect(() => {
    peakTimeRef.current = peakTimeSec;
    peakTriggeredRef.current = false;
  }, [peakTimeSec, level.id]);

  useEffect(() => {
    const val = getEffectivePeakTime(level);
    setPeakTimeSec(val);
    setPeakDraft(val !== null ? String(val) : '');
    peakTriggeredRef.current = false;
  }, [level.id, level.peakTimeSec]);

  // Mount synthesized theatre audio engine (does NOT start sound until first user tap)
  useEffect(() => {
    const engine = new TheatreAudioEngine();
    audioEngineRef.current = engine;
    return () => {
      engine.dispose();
      audioEngineRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioEngineRef.current?.setDialoguePlaying(isPlaying);
  }, [isPlaying]);

  const unlockAudio = useCallback(() => {
    audioEngineRef.current?.unlock();
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      const engine = audioEngineRef.current;
      if (engine) {
        engine.setEnabled(next);
        if (next) engine.unlock();
      }
      return next;
    });
  }, []);

  const currentLine = activeLines[lineIndex];
  const youtubeId = useMemo(
    () => (level.provider === 'youtube' ? parseYouTubeVideoId(level.youtubeVideoId || level.videoUrl) : ''),
    [level.provider, level.youtubeVideoId, level.videoUrl]
  );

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
    playerReadyRef.current = playerReady;
  }, [playerReady]);

  const clearIntroTimers = useCallback(() => {
    introTimersRef.current.forEach((id) => window.clearTimeout(id));
    introTimersRef.current = [];
  }, []);

  // Clear pending timers on unmount
  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current !== null) window.clearTimeout(autoAdvanceTimerRef.current);
      if (wrongFlashTimerRef.current !== null) window.clearTimeout(wrongFlashTimerRef.current);
      if (applauseTimerRef.current !== null) window.clearTimeout(applauseTimerRef.current);
      if (praiseTimerRef.current !== null) window.clearTimeout(praiseTimerRef.current);
      if (clapTimerRef.current !== null) window.clearTimeout(clapTimerRef.current);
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
    audioEngineRef.current?.playTheatreBell();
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
                // Automatically select playback quality based on device/network (no manual quality buttons)
                const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
                const lowData = isLowEndDevice() || Boolean(conn?.saveData) || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g';
                try {
                  const p = ytPlayerRef.current as (YouTubePlayerLike & { setPlaybackQuality?: (q: string) => void }) | null;
                  if (lowData) p?.setPlaybackQuality?.('small');
                } catch {
                  // ignore unsupported quality call
                }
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
      setWaitingAtEnd(false);
      waitingAtEndRef.current = false;
      lineCompletedRef.current = false;

      if (nextIdx === 0) {
        peakTriggeredRef.current = false;
      }

      if (seekAndPlay) {
        const targetLine = activeLines[nextIdx];
        if (targetLine) {
          resumePlayback(targetLine.startSec);
        }
      }
    },
    [activeLines, finishLevel, resumePlayback]
  );

  // Precision 40ms poll with seek/ad resync, stale-seek guard, and peakTime applause trigger
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!isPlayingRef.current || finishedRef.current) return;
      const nowSec = getPlayerTime();
      if (nowSec === null || !Number.isFinite(nowSec) || nowSec < -0.5) return;
      const effectiveSec = nowSec + timingOffsetSec;
      setCurrentSec(Math.max(0, nowSec));

      // Check peakTime applause trigger (fires once per viewing, resets only if clip restarts)
      const peakDecision = evaluatePeakApplause({
        currentSec: nowSec,
        lastSec: lastPollSecRef.current,
        peakTimeSec: peakTimeRef.current,
        hasTriggered: peakTriggeredRef.current,
      });
      peakTriggeredRef.current = peakDecision.nextHasTriggered;
      lastPollSecRef.current = nowSec;
      if (peakDecision.trigger) {
        setApplauseActive(true);
        audioEngineRef.current?.playPeakWhistleAndClap();
        if (applauseTimerRef.current !== null) window.clearTimeout(applauseTimerRef.current);
        applauseTimerRef.current = window.setTimeout(() => {
          applauseTimerRef.current = null;
          setApplauseActive(false);
        }, 2800);
      }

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
      const praise = pickPraiseWord(finalCombo, lineIndexRef.current);
      setPraiseBurst(praise);
      setPraiseKey((k) => k + 1);
      setConfettiKey((k) => k + 1);
      audioEngineRef.current?.playCheer();
      if (praiseTimerRef.current !== null) window.clearTimeout(praiseTimerRef.current);
      praiseTimerRef.current = window.setTimeout(() => {
        praiseTimerRef.current = null;
        setPraiseBurst(null);
      }, 1500);

      lineCompletedRef.current = true;
      const idx = lineIndexRef.current;
      setCompletedLinesSet((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
      const isLast = idx + 1 >= activeLines.length;

      if (isPlayingRef.current) {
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
      }, 1150);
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
        // Burst guard: debounce rapid double-taps
        const now = Date.now();
        if (now - lastWrongTryAtRef.current >= 450) {
          lastWrongTryAtRef.current = now;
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
    unlockAudio();
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    setReplayAnimKey((k) => k + 1);
    setSlowMode(false);
    setCurtainPhase('done');
    // Reset peak applause if replaying from near the start
    if (lineIndexRef.current === 0 || (peakTimeRef.current !== null && currentLine.startSec <= peakTimeRef.current)) {
      peakTriggeredRef.current = false;
    }
    resumePlayback(currentLine.startSec, 1);
  }, [currentLine, resumePlayback, unlockAudio]);

  const handleSlowReplay = useCallback(() => {
    if (!currentLine) return;
    unlockAudio();
    setSpeedAnimKey((k) => k + 1);
    setSlowMode((prev) => {
      const next = !prev;
      setCurtainPhase('done');
      resumePlayback(currentLine.startSec, next ? 0.75 : 1);
      return next;
    });
  }, [currentLine, resumePlayback, unlockAudio]);

  const handleTogglePlayPause = useCallback(() => {
    if (!currentLine) return;
    unlockAudio();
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
  }, [currentLine, getPlayerTime, hasStarted, pausePlayback, resumePlayback, startCinemaShow, unlockAudio]);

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

  const handleSavePeak = useCallback(async (val: number | null) => {
    setPeakTimeSec(val);
    setPeakDraft(val !== null ? String(val) : '');
    savePeakTimeOverride(level.id, val);
    peakTriggeredRef.current = false;
    if (onSavePeakTime && isAdmin) {
      try {
        await onSavePeakTime(level.id, val);
        setPeakStatus(val !== null ? `Saved ${val.toFixed(1)}s` : 'Cleared');
      } catch {
        setPeakStatus('Saved locally');
      }
    } else {
      setPeakStatus(val !== null ? `Saved ${val.toFixed(1)}s` : 'Cleared');
    }
    window.setTimeout(() => setPeakStatus(''), 2000);
  }, [isAdmin, level.id, onSavePeakTime]);

  const handleHint = useCallback(() => {
    // Strictly no hints in Listen and Type mode
    if (cinemaMode === 'listen_type') return;
    if (!currentLine || !cursor || lineCompletedRef.current || finishedRef.current) return;
    unlockAudio();
    setLampAnimKey((k) => k + 1);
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
    unlockAudio,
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
      unlockAudio();
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
      setClapModeId(nextMode);
      if (clapTimerRef.current !== null) window.clearTimeout(clapTimerRef.current);
      clapTimerRef.current = window.setTimeout(() => {
        clapTimerRef.current = null;
        setClapModeId(null);
      }, 420);
      setCinemaMode(nextMode);
      setTypedByWord({});
      setWaitingAtEnd(false);
      waitingAtEndRef.current = false;
      setShowTranslation(nextMode !== 'listen_type');
      lineCompletedRef.current = false;
      focusInput();
    },
    [cinemaMode, focusInput, unlockAudio]
  );

  const canShowTranslation =
    showTranslation &&
    lang !== 'off' &&
    (cinemaMode !== 'listen_type' || lineCompleted) &&
    Boolean(currentLine?.translations?.[lang]);
  const activeTranslation = canShowTranslation ? currentLine?.translations?.[lang] || '' : '';

  const fanAnimalId = useMemo(() => readUserAnimalId(), []);
  const isIntervalPause =
    hasStarted &&
    !isPlaying &&
    activeLines.length >= 4 &&
    lineIndex === Math.floor(activeLines.length / 2) &&
    !lineCompleted;
  const intervalBellPlayedRef = useRef(false);
  useEffect(() => {
    if (isIntervalPause && !intervalBellPlayedRef.current) {
      intervalBellPlayedRef.current = true;
      audioEngineRef.current?.playIntervalBell();
    }
  }, [isIntervalPause]);

  if (!currentLine) {
    return (
      <div className="cinema-theme fixed inset-0 z-50 bg-[#1C0A0D] text-[#F5E6C8] flex flex-col items-center justify-center p-6 text-center gap-4">
        <AlertTriangle className="w-10 h-10 text-[#D4AF6A]" />
        <h2 className="font-display font-bold text-xl">{level.title}</h2>
        <p className="text-sm text-[#DECBA4] max-w-md">
          This scene does not have timed dialogue lines yet. Upload a transcript in Admin to play it.
        </p>
        <button
          type="button"
          onClick={onExit}
          className="px-5 py-2.5 rounded-xl bg-[#D4AF6A] hover:bg-[#E2C282] text-[#261114] font-bold text-sm cursor-pointer"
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

  return (
    <div
      className={`cinema-theme fixed inset-0 z-50 flex flex-col overflow-hidden select-none ${
        lightsDimmed ? 'bg-[#120709] text-[#F5E6C8]' : 'bg-[#1C0A0D] text-[#F5E6C8]'
      }`}
      style={viewportH ? { height: `${viewportH}px` } : { height: '100dvh' }}
      onClick={() => {
        unlockAudio();
        focusInput();
      }}
    >
      <FilmConfettiCanvas burstKey={confettiKey} />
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

      {/* Minimal dark auditorium header — flat solid colors, zero pills/glow, >=44px targets */}
      <header className="relative z-30 shrink-0 min-h-[48px] px-2 sm:px-5 flex items-center justify-between gap-2 bg-[#0D0709] border-b border-[#2D1A1E]">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              pausePlayback('system');
              onExit();
            }}
            aria-label="Exit cinema player"
            className="min-h-[44px] px-3 rounded-[8px] bg-[#221417] hover:bg-[#311C21] text-[#F6F0E4] text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Exit</span>
          </button>
          <h1 className="font-display font-bold text-sm sm:text-base truncate text-[#F6F0E4]">
            {level.title.replace(/\.+$/, '')}
          </h1>
          {isWeakReplay && (
            <span className="text-[11px] font-bold text-[#D9931E] shrink-0">
              Weak lines
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Editable peak applause time trigger */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setPeakDraft(peakTimeSec !== null ? String(peakTimeSec) : '');
              setPeakEditorOpen((v) => !v);
            }}
            aria-label="Set peak applause moment"
            title={peakTimeSec !== null ? `Applause at ${peakTimeSec}s` : 'Set applause time'}
            className={`min-h-[44px] px-2.5 rounded-[8px] inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
              peakTimeSec !== null
                ? 'bg-[#2B2014] text-[#F2DFB6]'
                : 'bg-[#221417] hover:bg-[#311C21] text-[#D8CFC4]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span className="hidden sm:inline font-mono-num">
              {peakTimeSec !== null ? `Peak ${peakTimeSec}s` : 'Set peak'}
            </span>
          </button>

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
              className={`min-h-[44px] px-2.5 rounded-[8px] inline-flex items-center gap-1 text-xs font-bold cursor-pointer ${
                flaggedLines[currentLine.id]
                  ? 'text-[#7DD3C0] bg-[#162C28]'
                  : 'bg-[#221417] text-[#D8CFC4] hover:bg-[#311C21]'
              }`}
            >
              <Flag className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{flaggedLines[currentLine.id] ? 'Flagged' : 'Flag'}</span>
            </button>
          )}

          {/* Small sound on/off button (theatre ambience, applause & cheer) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleToggleSound();
            }}
            aria-label={soundEnabled ? 'Mute theatre sound' : 'Turn on theatre sound'}
            aria-pressed={soundEnabled}
            className={`min-w-[44px] min-h-[44px] rounded-[8px] flex items-center justify-center cursor-pointer ${
              soundEnabled
                ? 'bg-[#2B2014] text-[#F2DFB6] hover:bg-[#3B2B1B]'
                : 'bg-[#221417] text-[#9A8F87] hover:bg-[#311C21]'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>

        {/* Simple peakTime editor popover — never guesses values */}
        {peakEditorOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute right-2 sm:right-5 top-[52px] z-50 w-72 rounded-[8px] bg-[#1A1013] border border-[#52383D] p-3.5 text-left space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <p className="font-display font-bold text-sm text-[#F6F0E4]">Peak applause time</p>
              <button
                type="button"
                onClick={() => setPeakEditorOpen(false)}
                aria-label="Close peak time editor"
                className="w-8 h-8 rounded-[6px] hover:bg-[#2C1B20] text-[#D8CFC4] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block text-xs text-[#C8BDB4]">
              Seconds in video (leave blank for none)
              <input
                type="number"
                min="0"
                step="0.5"
                value={peakDraft}
                onChange={(e) => setPeakDraft(e.target.value)}
                placeholder="e.g. 42.5"
                className="mt-1 w-full min-h-[44px] px-3 rounded-[8px] bg-[#120A0C] border border-[#4D3439] text-[#F6F0E4] font-mono-num text-sm"
              />
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const now = getPlayerTime() ?? currentSec;
                  const rounded = Math.round(Math.max(0, now) * 10) / 10;
                  setPeakDraft(String(rounded));
                }}
                className="flex-1 min-h-[44px] px-2.5 rounded-[8px] bg-[#26181C] hover:bg-[#342227] text-[#F2DFB6] text-xs font-bold cursor-pointer"
              >
                Use current ({currentSec.toFixed(1)}s)
              </button>
              <button
                type="button"
                onClick={() => {
                  const raw = peakDraft.trim();
                  if (raw === '') {
                    void handleSavePeak(null);
                  } else {
                    const num = Number(raw);
                    if (Number.isFinite(num) && num >= 0) {
                      void handleSavePeak(Math.round(num * 100) / 100);
                    }
                  }
                }}
                className="min-h-[44px] px-4 rounded-[8px] bg-[#D4AF6A] hover:bg-[#E2C282] text-[#261114] text-xs font-bold cursor-pointer"
              >
                Save
              </button>
            </div>
            {peakTimeSec !== null && (
              <button
                type="button"
                onClick={() => void handleSavePeak(null)}
                className="w-full min-h-[40px] rounded-[8px] bg-[#2A1518] hover:bg-[#3A1E22] text-[#F2B8B5] text-xs font-bold cursor-pointer"
              >
                Clear peak time
              </button>
            )}
            {peakStatus && <p className="text-xs font-bold text-[#9BE2C0]">{peakStatus}</p>}
          </div>
        )}
      </header>

      {/* Main auditorium layout — flat dark curtains + subtle projector light cone + video NEVER covered */}
      <main
        className={`relative flex-1 min-h-0 flex flex-col items-center px-2 sm:px-10 md:px-16 pb-1 w-full mx-auto overflow-hidden ${
          isCompactMobile ? 'pt-1 gap-1.5' : 'pt-2 gap-2'
        }`}
      >
        {/* Deep maroon curtains framing sides (never overlap video player) */}
        <div
          aria-hidden="true"
          className="hidden md:flex flex-col items-center justify-between py-6 pointer-events-none absolute inset-y-0 left-0 w-12 lg:w-16 bg-[#3B1117] border-r-4 border-[#5C3A2C]"
        >
          {/* Side brass wall lamp */}
          <span className="w-3.5 h-6 rounded-b-full bg-[#D4AF6A] border border-[#5C3A2C]" />
          {/* Flower-garlanded cutout badge of user's chosen animal character */}
          <div className="relative flex flex-col items-center">
            <div className="w-10 h-10 lg:w-11 lg:h-11 rounded-full overflow-hidden bg-[#261114] border-2 border-[#D4AF6A] p-0.5">
              <AnimalInterviewScene animalId={fanAnimalId} portraitBust className="w-full h-full" />
            </div>
            <svg viewBox="0 0 44 12" className="w-10 h-3 -mt-1.5" aria-hidden="true">
              <circle cx="8" cy="4" r="3.2" fill="#D4AF6A" />
              <circle cx="15" cy="7.5" r="3.2" fill="#E8C784" />
              <circle cx="22" cy="9" r="3.2" fill="#D4AF6A" />
              <circle cx="29" cy="7.5" r="3.2" fill="#E8C784" />
              <circle cx="36" cy="4" r="3.2" fill="#D4AF6A" />
            </svg>
          </div>
          <span className="w-3.5 h-6 rounded-b-full bg-[#D4AF6A] border border-[#5C3A2C]" />
        </div>
        <div
          aria-hidden="true"
          className="hidden md:flex flex-col items-center justify-between py-6 pointer-events-none absolute inset-y-0 right-0 w-12 lg:w-16 bg-[#3B1117] border-l-4 border-[#5C3A2C]"
        >
          <span className="w-3.5 h-6 rounded-b-full bg-[#D4AF6A] border border-[#5C3A2C]" />
          {/* Subtle Tamil theatre etiquette sign */}
          <span className="font-tamil text-[9px] font-bold tracking-wide text-[#D4AF6A] text-center leading-tight px-1">
            அமைதி<br />காக்கவும்
          </span>
          <span className="w-3.5 h-6 rounded-b-full bg-[#D4AF6A] border border-[#5C3A2C]" />
        </div>
        {/* Subtle serial lights strand & ceiling fan silhouettes high above screen (never cover video) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 flex items-start justify-around px-16 opacity-60"
        >
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <span
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-[#D4AF6A] mt-0.5"
            />
          ))}
        </div>
        <svg
          aria-hidden="true"
          viewBox="0 0 60 22"
          className="hidden lg:block pointer-events-none absolute top-1 left-20 w-12 h-5 text-[#5C3A2C] opacity-45"
        >
          <line x1="30" y1="0" x2="30" y2="8" stroke="currentColor" strokeWidth="2" />
          <line x1="6" y1="10" x2="54" y2="10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <circle cx="30" cy="10" r="3.5" fill="currentColor" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 60 22"
          className="hidden lg:block pointer-events-none absolute top-1 right-20 w-12 h-5 text-[#5C3A2C] opacity-45"
        >
          <line x1="30" y1="0" x2="30" y2="8" stroke="currentColor" strokeWidth="2" />
          <line x1="6" y1="10" x2="54" y2="10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <circle cx="30" cy="10" r="3.5" fill="currentColor" />
        </svg>
        {/* Subtle solid projector beam polygon from top center behind screen */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1000 320"
          preserveAspectRatio="none"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-5xl h-48 opacity-[0.07]"
        >
          <polygon points="485,0 515,0 860,320 140,320" fill="#F5E6C8" />
        </svg>

        {/* 1. Large 16:9 Cinema Screen — YouTube player, controls & ads are NEVER covered once playing */}
        <div
          className="relative z-10 w-full min-w-0 flex items-center justify-center shrink-0"
          style={{ maxHeight: isCompactMobile ? 'min(36vh, 190px)' : 'min(48dvh, 420px)' }}
        >
          <div
            className="relative w-full aspect-video rounded-[6px] overflow-hidden bg-black border-2 border-[#B67812] mx-auto"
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

            {/* Pre-playback Start button (disappears permanently when show starts) */}
            {!hasStarted && curtainPhase === 'idle' && !playerError && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  unlockAudio();
                  startCinemaShow();
                }}
                className="absolute inset-0 bg-[#0A0607]/70 hover:bg-[#0A0607]/55 flex flex-col items-center justify-center gap-2.5 cursor-pointer"
              >
                <span className="w-16 h-16 rounded-[12px] bg-[#D9931E] text-[#16243E] flex items-center justify-center">
                  <Play className="w-7 h-7 fill-[#16243E] ml-0.5" />
                </span>
                <span className="text-sm font-display font-bold text-[#F6F0E4]">
                  {playerReady ? 'Start the movie' : 'Start (loading video)'}
                </span>
              </button>
            )}

            {/* Temporary Ticket-Tear -> Curtain Open -> 3-2-1 Intro — unmounts permanently after ~2s so YouTube/ads are never covered */}
            {showIntroOverlay && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  unlockAudio();
                  skipIntro();
                }}
                className="absolute inset-0 z-20 flex items-center justify-center overflow-hidden cursor-pointer bg-[#0D0709]/92"
              >
                {curtainPhase === 'tear' ? (
                  <div className="relative flex items-center justify-center px-4">
                    <div className="flex items-stretch">
                      <div className="cinema-tear-left w-20 sm:w-24 rounded-l-[8px] bg-[#F2DFB6] text-[#16243E] border-2 border-[#B67812] border-r-2 border-r-dashed border-r-[#7C111B] px-2.5 py-4 flex flex-col items-center justify-center">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#7C111B]">Admit</span>
                        <span className="font-mono-num font-extrabold text-xl text-[#7C111B]">01</span>
                      </div>
                      <div className="cinema-tear-right w-44 sm:w-56 rounded-r-[8px] bg-[#FFFBF3] text-[#16243E] border-2 border-[#B67812] border-l-0 px-4 py-4 flex flex-col justify-center">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#B67812]">
                          Now showing
                        </span>
                        <span className="font-display font-extrabold text-sm sm:text-base leading-tight line-clamp-2 mt-0.5">
                          {level.title.replace(/\.+$/, '')}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <div
                      className="absolute inset-y-0 left-0 w-1/2 origin-left bg-[#57131D] border-r-2 border-[#B67812] transition-transform duration-700 ease-out"
                      style={{ transform: curtainPhase === 'countdown' ? 'scaleX(0)' : 'scaleX(1)' }}
                    />
                    <div
                      className="absolute inset-y-0 right-0 w-1/2 origin-right bg-[#57131D] border-l-2 border-[#B67812] transition-transform duration-700 ease-out"
                      style={{ transform: curtainPhase === 'countdown' ? 'scaleX(0)' : 'scaleX(1)' }}
                    />
                    {curtainPhase === 'countdown' ? (
                      <div className="relative z-10 w-20 h-20 sm:w-24 sm:h-24 rounded-[8px] border-4 border-[#D9931E] bg-[#0D0709] flex items-center justify-center">
                        <span className="font-display font-extrabold text-4xl sm:text-5xl text-[#F2DFB6]">
                          {countdownNum}
                        </span>
                      </div>
                    ) : (
                      <span className="relative z-10 px-4 py-2 rounded-[6px] bg-[#0D0709] text-[#F2DFB6] text-xs font-bold uppercase tracking-widest">
                        Lights dimming
                      </span>
                    )}
                  </>
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    unlockAudio();
                    skipIntro();
                  }}
                  className="absolute bottom-3 right-3 z-30 min-h-[44px] px-4 rounded-[8px] bg-[#0D0709] hover:bg-[#221417] text-[#F2DFB6] border border-[#B67812] text-xs font-bold cursor-pointer"
                >
                  Skip intro
                </button>
              </div>
            )}

            {/* Embed error with Retry & Back */}
            {playerError && (
              <div className="absolute inset-0 bg-[#120A0C] flex flex-col items-center justify-center p-5 text-center gap-3 z-30">
                <AlertTriangle className="w-7 h-7 text-[#E05B49]" />
                <p className="text-sm font-medium text-[#F6F0E4] max-w-sm">{playerError}</p>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      pausePlayback('system');
                      onExit();
                    }}
                    className="min-h-[44px] px-4 rounded-[8px] bg-[#221417] hover:bg-[#311C21] text-[#F6F0E4] text-xs font-bold cursor-pointer"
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
                    className="min-h-[44px] px-4 rounded-[8px] bg-[#D9931E] hover:bg-[#B67812] text-[#16243E] text-xs font-bold cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Large non-blocking animated praise words when a full line is typed correctly (~1.5s) */}
        {praiseBurst && (
          <div
            key={praiseKey}
            aria-live="polite"
            className="pointer-events-none fixed inset-x-0 top-[24%] z-40 flex items-center justify-center px-4"
          >
            <p className="cinema-praise-pop font-display font-extrabold text-4xl sm:text-6xl tracking-tight text-[#F2DFB6] bg-[#16243E]/90 px-6 py-2 rounded-[8px] border-2 border-[#D9931E]">
              {praiseBurst}
            </p>
          </div>
        )}

        {/* 2. Large Tactile Theatre Controls (Play/Pause, Replay, Speed, Hint, Language) — min 44px touch targets */}
        <div
          className="relative z-10 w-full max-w-3xl flex flex-wrap items-center justify-center gap-2 shrink-0 pt-0.5"
          onClick={(e) => {
            e.stopPropagation();
            unlockAudio();
            focusInput();
          }}
        >
          {/* Play / Pause with spinning film reel */}
          <button
            type="button"
            onClick={handleTogglePlayPause}
            aria-label={isPlaying ? 'Pause clip' : 'Play clip'}
            className="min-h-[44px] px-4 rounded-[8px] bg-[#D9931E] hover:bg-[#B67812] active:scale-95 text-[#16243E] inline-flex items-center gap-2 text-sm font-bold cursor-pointer transition-transform"
          >
            <FilmReelIcon spinning={isPlaying} paused={isPlaying} className="w-6 h-6" />
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          {/* Replay with rewinding film reel */}
          <button
            type="button"
            onClick={handleReplay}
            aria-label="Replay line"
            className="min-h-[44px] px-3.5 rounded-[8px] bg-[#26181C] hover:bg-[#352227] active:scale-95 text-[#F6F0E4] inline-flex items-center gap-2 text-sm font-bold cursor-pointer transition-transform"
          >
            <FilmReelIcon key={replayAnimKey} rewinding={replayAnimKey > 0} className="w-5 h-5" />
            <span>Replay</span>
          </button>

          {/* Speed toggle with walking turtle (0.75x) or rabbit (1x) */}
          <button
            type="button"
            onClick={handleSlowReplay}
            aria-label={slowMode ? 'Speed 0.75x slow' : 'Speed 1x normal'}
            aria-pressed={slowMode}
            className={`min-h-[44px] px-3.5 rounded-[8px] active:scale-95 inline-flex items-center gap-1.5 text-sm font-bold cursor-pointer transition-transform ${
              slowMode
                ? 'bg-[#2A6049] text-[#F6F0E4]'
                : 'bg-[#26181C] hover:bg-[#352227] text-[#F6F0E4]'
            }`}
          >
            <SpeedAnimalIcon slow={slowMode} walkKey={speedAnimKey} />
            <span className="font-mono-num">{slowMode ? '0.75×' : '1×'}</span>
          </button>

          {/* Hint button with flickering projector lamp (strictly hidden in Listen and Type) */}
          {cinemaMode !== 'listen_type' && (
            <button
              type="button"
              onClick={handleHint}
              aria-label="Hint letter"
              className="min-h-[44px] px-3.5 rounded-[8px] bg-[#26181C] hover:bg-[#352227] active:scale-95 text-[#F2DFB6] inline-flex items-center gap-1.5 text-sm font-bold cursor-pointer transition-transform"
            >
              <ProjectorLampIcon flickerKey={lampAnimKey} />
              <span>Hint</span>
            </button>
          )}

          {/* Language button shaped as a flipping ticket */}
          <div
            key={ticketFlipKey}
            className={`min-h-[44px] px-3 rounded-[8px] bg-[#F2DFB6] text-[#16243E] border-2 border-dashed border-[#7C111B] inline-flex items-center gap-1.5 text-sm font-bold ${
              ticketFlipKey > 0 ? 'cinema-ticket-flip' : ''
            }`}
            onClick={(e) => {
              e.stopPropagation();
              setTicketFlipKey((k) => k + 1);
              setShowTranslation((v) => !v);
            }}
          >
            <select
              value={lang}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => {
                setTicketFlipKey((k) => k + 1);
                setLang(e.target.value);
                if (e.target.value !== 'off') setShowTranslation(true);
              }}
              aria-label="Subtitle language"
              className="bg-transparent text-[#16243E] text-sm font-bold outline-none cursor-pointer min-h-[38px]"
            >
              {LANG_OPTIONS.map((o) => (
                <option key={o.code} value={o.code} className="bg-[#FFFBF3] text-[#16243E]">
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 3. Mode Switcher with snapping clapperboard */}
        <div
          className="relative z-10 flex items-center gap-1.5 overflow-x-auto max-w-full px-1 shrink-0"
          role="tablist"
          aria-label="Cinema mode"
          onClick={(e) => e.stopPropagation()}
        >
          {CINEMA_MODE_OPTIONS.map((opt) => {
            const active = cinemaMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleCinemaModeSwitch(opt.id)}
                className={`min-h-[44px] px-3 rounded-[8px] text-xs sm:text-sm font-bold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? 'bg-[#D4AF6A] text-[#261114]'
                    : 'bg-[#2B1216] text-[#F5E6C8] border border-[#5C3A2C] hover:bg-[#3B1117]'
                }`}
              >
                <ClapperboardIcon snapping={clapModeId === opt.id} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        {/* 4. Subtitle Typing Stage (no WPM/accuracy bar, no progress dots, no shortcut footer) */}
        <div
          className={`relative z-10 flex-1 min-h-0 w-full max-w-4xl flex flex-col items-center justify-center px-1 overflow-y-auto ${
            isCompactMobile ? 'gap-1' : 'gap-2'
          }`}
          onClick={(e) => {
            e.stopPropagation();
            focusInput();
          }}
        >
          {/* Listen and Type audio-only prompt before line is completed */}
          {cinemaMode === 'listen_type' && !lineCompleted ? (
            <div className="flex flex-col items-center gap-2 py-2 px-4 text-center">
              <p className="font-display font-bold text-base sm:text-lg text-[#F2DFB6]">
                Listen carefully and type what you hear
              </p>
              <div className="mt-1 px-4 py-2 rounded-[8px] bg-[#221417] border border-[#4D3439] font-mono text-base sm:text-xl text-[#9BE2C0] min-h-[44px] max-w-2xl break-words">
                {blankTokens.map((t) => typedByWord[t.wordIndex] || '').filter(Boolean).join(' ') || '…'}
              </div>
            </div>
          ) : (
            <div
              className={`flex flex-wrap items-baseline justify-center gap-x-2.5 gap-y-1.5 text-center font-mono leading-[1.45] ${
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
                      className="whitespace-nowrap text-[#F6F0E4] font-semibold underline-offset-4 hover:text-[#F2DFB6] hover:underline decoration-[#D9931E] cursor-pointer"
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
                      wordFinished ? 'border-b border-[#6EE7B7]' : ''
                    } ${isShaking ? 'animate-[shake_0.28s_ease-in-out]' : ''}`}
                  >
                    {tok.prefixPunct && <span className="text-[#9E938B]">{tok.prefixPunct}</span>}
                    <span className="inline-flex items-baseline tracking-[0.06em]">
                      {tok.clean.split('').map((ch, cIdx) => {
                        const isFilled = cIdx < typed.length;
                        const isCurrent = cursor?.wordIndex === tok.wordIndex && cursor?.charIndex === cIdx;
                        const isWrong = wrongFlashKey === `${tok.wordIndex}:${cIdx}`;
                        const showFirstLetterHint = cinemaMode === 'full_hints' && cIdx === 0;
                        return (
                          <span
                            key={cIdx}
                            className={`inline-flex items-center justify-center min-w-[0.95ch] rounded-[2px] ${
                              isWrong
                                ? 'bg-[#7F1D1D] text-[#FECACA] font-bold'
                                : isFilled
                                  ? 'text-[#6EE7B7] font-bold'
                                  : isCurrent
                                    ? 'bg-[#3D2E15] text-[#F6F0E4] underline decoration-[#D9931E] decoration-2 underline-offset-4'
                                    : showFirstLetterHint
                                      ? 'text-[#F2DFB6] font-semibold'
                                      : 'text-[#8B8079]'
                            }`}
                          >
                            {isFilled ? typed[cIdx] : showFirstLetterHint ? ch : '_'}
                          </span>
                        );
                      })}
                    </span>
                    {tok.suffixPunct && <span className="text-[#9E938B]">{tok.suffixPunct}</span>}
                  </span>
                );
              })}
            </div>
          )}

          {/* Simple tap-to-type prompt + combo */}
          <div className="w-full max-w-md flex items-center gap-2 shrink-0">
            <div
              onClick={(e) => {
                e.stopPropagation();
                hiddenInputRef.current?.focus({ preventScroll: true });
              }}
              className="flex-1 min-w-0 min-h-[44px] rounded-[8px] bg-[#221417] border border-[#4D3439] hover:border-[#D9931E] px-3.5 flex items-center justify-between gap-2 cursor-text"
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
              <span className="font-mono text-xs sm:text-sm text-[#E6DEC8] truncate">
                {lineCompleted
                  ? 'Line complete — press Enter'
                  : cursor
                    ? cinemaMode === 'listen_type'
                      ? 'Listen and type'
                      : cinemaMode === 'full_hints'
                        ? `${cursor.token.clean.length} letters (starts with ${cursor.token.clean[0]?.toUpperCase() || ''})`
                        : `Type missing word (${cursor.token.clean.length} letters)`
                    : 'Tap here to type'}
              </span>
              <span className="text-xs font-bold text-[#D9931E] shrink-0">
                {cursor ? 'Type' : 'Done'}
              </span>
            </div>

            {combo >= 2 && (
              <span
                key={combo}
                className="cinema-combo-pop shrink-0 min-h-[44px] px-3 rounded-[8px] bg-[#2B2014] border border-[#B67812] text-[#F2DFB6] font-mono-num text-sm font-extrabold flex items-center"
                aria-label={`${combo} combo`}
              >
                {combo}×
              </span>
            )}
          </div>

          {/* Translation (Tamil supported; hidden during Listen and Type until completed) */}
          {activeTranslation && (
            <p className="font-tamil text-xs sm:text-sm text-[#9AD5CA] text-center max-w-2xl px-2">
              {activeTranslation}
            </p>
          )}
          {!selectedWord && isIntervalPause && (
            <p className="font-tamil text-xs font-bold text-[#D4AF6A] text-center">
              இடைவேளை — Samosa &amp; coffee break! Type this line to resume
            </p>
          )}
          {!selectedWord && !isIntervalPause && waitingAtEnd && !lineCompleted && (
            <p className="text-xs text-[#F5E6C8] text-center">
              Paused at line end — type the line to continue
            </p>
          )}

          {/* Inline word help + Tamil meaning + Save (never covers video) */}
          {selectedWord && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-1 w-full max-w-lg rounded-[8px] bg-[#1C1215] border border-[#B67812] px-4 py-2.5 flex items-center justify-between gap-3 text-left"
            >
              <div className="min-w-0">
                <p className="font-display font-bold text-sm text-[#F2DFB6]">{selectedWord.word}</p>
                <p className="text-xs text-[#E6DEC8]">{selectedWord.meaning}</p>
                <p className="font-tamil text-xs text-[#9AD5CA] mt-0.5">{selectedWord.tamil}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleSaveSelectedWord}
                  className={`min-h-[44px] px-3 rounded-[8px] text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    isWordSaved
                      ? 'bg-[#2A6049] text-[#F6F0E4]'
                      : 'bg-[#D9931E] hover:bg-[#B67812] text-[#16243E]'
                  }`}
                >
                  {isWordSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                  <span>{isWordSaved ? 'Saved' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedWord(null)}
                  aria-label="Close word help"
                  className="min-w-[44px] min-h-[44px] rounded-[8px] hover:bg-[#2F1E22] text-[#D8CFC4] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Light audience silhouettes row at the bottom of the auditorium — stands and claps at peakTime */}
      <AudienceSilhouettes applauding={applauseActive} />
    </div>
  );
}
