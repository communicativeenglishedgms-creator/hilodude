import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CameraOff,
  FastForward,
  Keyboard,
  Lightbulb,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  SkipForward,
  Square,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { InterviewTurnRecord, Report } from '@/src/types';
import {
  DIFFICULTY_OPTIONS,
  findTopicById,
  getAnimalById,
  pickCastLine,
  TOPIC_HINTS,
  type InterviewDifficulty,
  type InterviewState,
  type MouthBeakShape,
} from '@/src/constants/animalCast';
import { pickKeywordFollowUp } from '@/src/constants/keywordFollowUps';
import { AnimalInterviewScene } from '@/src/components/Interview/AnimalInterviewScene';
import { OfficeDoorTransition } from '@/src/components/Interview/OfficeDoorTransition';
import { resolveActiveState } from '@/src/components/Interview/springRig';
import { useUserMediaRig } from '@/src/components/Interview/useUserMediaRig';
import { KokoroTtsService } from '@/src/services/KokoroTtsService';
import { isSpeechRecognitionSupported, SpeechService } from '@/src/services/SpeechService';
import { AIService } from '@/src/services/AIService';
import { DataService } from '@/src/services/DataService';
import { buildInstantReport, mergeFinalAI } from '@/src/services/ScoringService';
import { useAppStore } from '@/src/store/useAppStore';
import { calcWpm, detectFillers, formatDuration, uid } from '@/src/utils/helpers';

type VoiceSource = 'kokoro' | 'browser' | 'silent';

function useViewportLayoutMode(): 'phone-portrait' | 'phone-landscape' | 'tablet-portrait' | 'tablet-landscape' | 'laptop' {
  const compute = () => {
    if (typeof window === 'undefined') return 'laptop' as const;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const landscape = w > h;
    if (landscape && h <= 520) return 'phone-landscape' as const;
    if (!landscape && w < 640) return 'phone-portrait' as const;
    if (!landscape && w < 1024) return 'tablet-portrait' as const;
    if (landscape && w < 1180) return 'tablet-landscape' as const;
    return 'laptop' as const;
  };
  const [mode, setMode] = useState(compute);
  useEffect(() => {
    const onResize = () => setMode(compute());
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);
  return mode;
}

export function InterviewLivePage() {
  const {
    user,
    reports,
    activeSetup,
    resumableInterview,
    reducedMotion,
    addReport,
    applyXpResult,
    setRoute,
    pushToast,
  } = useAppStore();

  const layoutMode = useViewportLayoutMode();
  const isSideSplit = layoutMode === 'phone-landscape' || layoutMode === 'tablet-landscape';
  const isTwoRowButtons = layoutMode === 'phone-portrait' || layoutMode === 'phone-landscape' || layoutMode === 'tablet-portrait';

  const animal = useMemo(
    () => getAnimalById(activeSetup?.animalId || activeSetup?.judgeId || resumableInterview?.judgeId),
    [activeSetup?.animalId, activeSetup?.judgeId, resumableInterview?.judgeId]
  );
  const topic = useMemo(() => findTopicById(activeSetup?.topicId), [activeSetup?.topicId]);
  const difficulty: InterviewDifficulty = activeSetup?.difficulty || 'normal';
  const diffCfg = useMemo(
    () => DIFFICULTY_OPTIONS.find((d) => d.id === difficulty) || DIFFICULTY_OPTIONS[1],
    [difficulty]
  );
  const weakQueue = useMemo(() => activeSetup?.weakQuestions || [], [activeSetup?.weakQuestions]);
  const questionLimit = weakQueue.length > 0 ? weakQueue.length : activeSetup?.questionLimit || 6;
  const allowMic = !activeSetup?.typedMode;
  const initialCamOn = activeSetup?.cameraEnabled !== false && !activeSetup?.typedMode;
  const media = useUserMediaRig({ initialCameraEnabled: initialCamOn });

  const [doorOpen, setDoorOpen] = useState(false);
  const [requestedState, setRequestedState] = useState<InterviewState>('idle');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [listening, setListening] = useState(false);
  const [mouthShape, setMouthShape] = useState<MouthBeakShape>('closed');
  const [voiceSource, setVoiceSource] = useState<VoiceSource>('kokoro');
  const [muted, setMuted] = useState(false);
  const [caption, setCaption] = useState(() => `Entering ${animal.name}'s room…`);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [thinkLeftSec, setThinkLeftSec] = useState(diffCfg.thinkSeconds);
  const [showHint, setShowHint] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);

  // Conversation state
  const [turns, setTurns] = useState<InterviewTurnRecord[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [askedCount, setAskedCount] = useState(0);
  const [isFinishing, setIsFinishing] = useState(false);
  const [micHelpMsg, setMicHelpMsg] = useState('');

  // Composer state — typing is ALWAYS enabled!
  const [composerOpen, setComposerOpen] = useState(Boolean(activeSetup?.typedMode));
  const [draft, setDraft] = useState('');
  const [interimText, setInterimText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Strict single active animation state: speaking > listening > thinking > idle
  const activeAnimState = useMemo(
    () =>
      resolveActiveState({
        isSpeaking,
        isListening: listening,
        isThinking,
        requested: requestedState,
      }),
    [isSpeaking, listening, isThinking, requestedState]
  );

  // Stable refs for cancellation, timeouts, double-tap guards, and cleanup
  const mountedRef = useRef(true);
  const startedRef = useRef(false);
  const submittingRef = useRef(false);
  const finishingRef = useRef(false);
  const speechTokenRef = useRef(0);
  const speechCancelRef = useRef<(() => void) | null>(null);
  const interviewIdRef = useRef<string | null>(null);
  const summaryRef = useRef('');
  const turnsRef = useRef<InterviewTurnRecord[]>([]);
  const askedQuestionsRef = useRef<string[]>([]);
  const followUpUsedRef = useRef<Record<number, boolean>>({});
  const answerStartedAtRef = useRef<number>(Date.now());
  const mutedRef = useRef(false);
  const draftBaseRef = useRef('');
  const browserMouthTimerRef = useRef<number | null>(null);
  const currentQuestionRef = useRef('');
  const autoMicTimerRef = useRef<number | null>(null);
  const micDeniedRef = useRef(false);
  const usedVoiceRef = useRef(false);
  const draftRef = useRef('');
  const isSpeakingRef = useRef(false);
  const isThinkingRef = useRef(false);

  useEffect(() => { mutedRef.current = muted; }, [muted]);
  useEffect(() => { turnsRef.current = turns; }, [turns]);
  useEffect(() => { currentQuestionRef.current = currentQuestion; }, [currentQuestion]);
  useEffect(() => { draftRef.current = draft; }, [draft]);
  useEffect(() => { isSpeakingRef.current = isSpeaking; }, [isSpeaking]);
  useEffect(() => { isThinkingRef.current = isThinking; }, [isThinking]);

  useEffect(() => {
    if (!activeSetup && !resumableInterview) {
      setRoute('interview');
    }
  }, [activeSetup, resumableInterview, setRoute]);

  // Keep focused input visible when phone keyboard opens
  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vv) return;
    const onResize = () => {
      if (document.activeElement === textareaRef.current) {
        textareaRef.current?.scrollIntoView({ block: 'nearest' });
      }
    };
    vv.addEventListener('resize', onResize);
    return () => vv.removeEventListener('resize', onResize);
  }, []);

  // Elapsed timer (pauses cleanly on hidden tab)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Thinking timer counts down gently while waiting for learner's answer
  useEffect(() => {
    if (!doorOpen || isSpeaking || isThinking || isFinishing || !currentQuestion) return;
    const id = window.setInterval(() => {
      if (!document.hidden) {
        setThinkLeftSec((s) => (s > 0 ? s - 1 : 0));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [currentQuestion, doorOpen, isFinishing, isSpeaking, isThinking]);

  // Subscribe to live 6-shape audio-driven mouth output from Kokoro's AnalyserNode
  useEffect(() => {
    const off = KokoroTtsService.onBeakShape((shape) => {
      if (mountedRef.current) setMouthShape(shape);
    });
    return () => off();
  }, []);

  const stopBrowserMouthPulse = useCallback(() => {
    if (browserMouthTimerRef.current !== null) {
      window.clearInterval(browserMouthTimerRef.current);
      browserMouthTimerRef.current = null;
    }
    if (mountedRef.current) setMouthShape('closed');
  }, []);

  const startBrowserMouthPulse = useCallback(() => {
    stopBrowserMouthPulse();
    const pattern: MouthBeakShape[] = ['slight', 'mid', 'round', 'open', 'slight', 'wide', 'mid', 'closed', 'open', 'slight'];
    let i = 0;
    browserMouthTimerRef.current = window.setInterval(() => {
      if (!mountedRef.current) return;
      setMouthShape(pattern[i % pattern.length]);
      i += 1;
    }, 110);
  }, [stopBrowserMouthPulse]);

  const stopMicImmediately = useCallback(() => {
    if (autoMicTimerRef.current !== null) {
      window.clearTimeout(autoMicTimerRef.current);
      autoMicTimerRef.current = null;
    }
    SpeechService.stopListening();
    media.stopMicMeter();
    if (mountedRef.current) {
      setListening(false);
      setInterimText('');
    }
  }, [media.stopMicMeter]);

  const startVoiceCapture = useCallback(
    (isAuto = false) => {
      if (!allowMic || !mountedRef.current || finishingRef.current) return;
      if (!isSpeechRecognitionSupported()) {
        micDeniedRef.current = true;
        setMicHelpMsg('Voice typing is unavailable in this browser. Please type your answer.');
        setComposerOpen(true);
        return;
      }
      if (isAuto && (micDeniedRef.current || document.hidden || isSpeakingRef.current || isThinkingRef.current)) {
        return;
      }
      setMicHelpMsg('');
      draftBaseRef.current = draftRef.current.trim();
      const started = SpeechService.startListening({
        lang: 'en-IN',
        onTranscript: (finalText, interim) => {
          if (!mountedRef.current) return;
          if (finalText || interim) {
            usedVoiceRef.current = true;
          }
          const combined = [draftBaseRef.current, finalText].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
          setDraft(combined);
          setInterimText(interim);
        },
        onError: (msg) => {
          if (!mountedRef.current) return;
          media.stopMicMeter();
          setListening(false);
          setInterimText('');
          if (/blocked|found|internet|unavailable/i.test(msg)) {
            micDeniedRef.current = true;
          }
          setMicHelpMsg(msg || 'Microphone unavailable or denied. You can type your answer below.');
          setComposerOpen(true);
        },
        onEnd: () => {
          if (!mountedRef.current) return;
          media.stopMicMeter();
          setListening(false);
          setInterimText('');
        },
      });
      if (started) {
        setListening(true);
        void media.startMicMeter();
      } else {
        micDeniedRef.current = true;
        setMicHelpMsg('Microphone unavailable. Please type your answer below.');
        setComposerOpen(true);
      }
    },
    [allowMic, media.startMicMeter, media.stopMicMeter]
  );

  // Brief 180ms echo guard after interviewer stops speaking before auto-opening the mic
  const scheduleAutoMic = useCallback(() => {
    if (!allowMic || micDeniedRef.current || finishingRef.current || document.hidden) return;
    if (autoMicTimerRef.current !== null) {
      window.clearTimeout(autoMicTimerRef.current);
    }
    autoMicTimerRef.current = window.setTimeout(() => {
      autoMicTimerRef.current = null;
      if (!mountedRef.current || finishingRef.current || isSpeakingRef.current || isThinkingRef.current) return;
      startVoiceCapture(true);
    }, 180);
  }, [allowMic, startVoiceCapture]);

  /**
   * Immediately cancels any active voice playback & releases "Speaking" lock.
   * Guarantees buttons never get stuck.
   */
  const skipVoice = useCallback(() => {
    speechTokenRef.current += 1;
    if (speechCancelRef.current) {
      const cancel = speechCancelRef.current;
      speechCancelRef.current = null;
      cancel();
    }
    KokoroTtsService.stop();
    SpeechService.stopSpeaking();
    stopBrowserMouthPulse();
    if (mountedRef.current) {
      setIsSpeaking(false);
      setMouthShape('closed');
      setRequestedState('idle');
    }
  }, [stopBrowserMouthPulse]);

  // Pause mic if tab is hidden
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) stopMicImmediately();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [stopMicImmediately]);

  // Full cleanup on exit
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      skipVoice();
      stopMicImmediately();
      media.stopCamera();
    };
  }, [media.stopCamera, skipVoice, stopMicImmediately]);

  /**
   * Guaranteed-terminating speech helper: ends on audio end, error, silence,
   * Skip voice tap, OR strict safety timeout so Speaking can NEVER stay stuck.
   */
  const speakLine = useCallback(
    async (text: string, stateDuring: InterviewState = 'speaking'): Promise<void> => {
      stopMicImmediately();
      skipVoice();
      if (!mountedRef.current || !text.trim()) return;

      const myToken = ++speechTokenRef.current;
      const effectiveSpeed = Math.max(0.82, Math.min(1.18, animal.speakingSpeed + diffCfg.speedDelta));

      setCaption(text);
      setRequestedState(stateDuring);
      setIsSpeaking(true);

      await new Promise<void>((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          window.clearTimeout(safetyTimer);
          stopBrowserMouthPulse();
          if (speechCancelRef.current === done) speechCancelRef.current = null;
          if (mountedRef.current && speechTokenRef.current === myToken) {
            setIsSpeaking(false);
            setMouthShape('closed');
            setRequestedState('idle');
          }
          resolve();
        };
        speechCancelRef.current = done;
        const safetyMs = Math.max(6000, Math.min(22000, text.length * 140));
        const safetyTimer = window.setTimeout(done, safetyMs);

        if (mutedRef.current) {
          setVoiceSource('silent');
          window.setTimeout(done, Math.min(1800, Math.max(600, text.length * 12)));
          return;
        }

        void (async () => {
          try {
            let kokoroEnded = false;
            const spokeKokoro = await KokoroTtsService.speak(text, {
              voice: animal.kokoroVoice,
              speed: effectiveSpeed,
              onStart: () => {
                if (!settled && mountedRef.current) {
                  setVoiceSource('kokoro');
                }
              },
              onEnd: () => {
                kokoroEnded = true;
              },
              onFallback: () => {
                kokoroEnded = false;
              },
            });
            if (settled || !mountedRef.current || speechTokenRef.current !== myToken) {
              done();
              return;
            }
            if (spokeKokoro || kokoroEnded) {
              done();
              return;
            }

            // Labelled Browser voice fallback
            setVoiceSource('browser');
            startBrowserMouthPulse();
            SpeechService.speak(text, {
              voiceProfileId: animal.judgeId,
              lang: animal.browserLang,
              rate: Math.max(0.82, Math.min(1.18, animal.browserRate + diffCfg.speedDelta)),
              pitch: animal.browserPitch,
              onEnd: done,
            });
          } catch {
            done();
          }
        })();
      });
    },
    [
      animal.browserLang,
      animal.browserPitch,
      animal.browserRate,
      animal.judgeId,
      animal.kokoroVoice,
      animal.speakingSpeed,
      diffCfg.speedDelta,
      skipVoice,
      startBrowserMouthPulse,
      stopBrowserMouthPulse,
      stopMicImmediately,
    ]
  );

  // Silent post-Start mic availability check (opens Type box only if mic fails)
  useEffect(() => {
    if (!doorOpen || !allowMic) return;
    if (!isSpeechRecognitionSupported()) {
      micDeniedRef.current = true;
      setMicHelpMsg('Voice typing is unavailable in this browser. You can type your answers.');
      setComposerOpen(true);
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      void navigator.permissions
        .query({ name: 'microphone' as PermissionName })
        .then((res) => {
          if (mountedRef.current && res.state === 'denied') {
            micDeniedRef.current = true;
            setMicHelpMsg('Microphone is blocked. Allow mic in browser settings or type below.');
            setComposerOpen(true);
          }
        })
        .catch(() => {});
    }
  }, [allowMic, doorOpen]);

  const finishInterview = useCallback(
    async (finalTurns: InterviewTurnRecord[]) => {
      if (!user || finishingRef.current) return;
      finishingRef.current = true;
      setIsFinishing(true);
      stopMicImmediately();
      media.stopCamera();
      skipVoice();

      const bye = pickCastLine(animal.goodbyes, finalTurns.length);
      await speakLine(bye, 'goodbye');

      const ivId = interviewIdRef.current || uid('iv');
      const prevScore = reports[0]?.overallScore;
      let report: Report = buildInstantReport({
        interviewId: ivId,
        userId: user.id,
        userName: user.displayName,
        level: user.level,
        goal: user.goal,
        topicType: activeSetup?.topicType || 'english',
        subject: weakQueue.length > 0 ? `Weak Questions · ${animal.name}` : `${topic.label} · ${animal.name}`,
        turns: finalTurns,
        cameraNotes: [],
        previousScore: prevScore,
      });

      try {
        const aiEnd = await AIService.evaluateInterviewEnd({
          track: topic.label,
          level: user.level,
          turns: finalTurns.map((t) => ({
            turnIndex: t.turnIndex,
            question: t.questionText,
            answer: t.studentAnswer,
            skipped: Boolean(t.skipped),
          })),
        });
        if (aiEnd.available && aiEnd.source === 'provider') {
          report = mergeFinalAI(report, {
            strengths: aiEnd.strengths || [],
            weaknesses: aiEnd.weaknesses || [],
            tips: aiEnd.tips || [],
            coachSummary: aiEnd.coachSummary || '',
            nextPractice: aiEnd.nextPractice || [],
          });
        }
      } catch {
        // Keep instant rubric report cleanly
      }

      try {
        if (interviewIdRef.current) {
          await DataService.updateInterview(interviewIdRef.current, {
            currentIndex: finalTurns.length,
            summary: summaryRef.current,
            durationSec: elapsedSec,
            status: 'completed',
          });
        }
        const saved = await DataService.saveReport(report);
        addReport(saved.report || report, saved.user);
        if (saved.xpGain) {
          applyXpResult({
            xpGain: saved.xpGain,
            oldLevel: saved.oldLevel,
            newLevel: saved.newLevel,
            newBadges: saved.newBadges,
            breakdown: saved.breakdown,
            user: saved.user,
          });
        }
      } catch {
        addReport(report);
        pushToast('Report saved locally while reconnecting.', 'info');
      }

      if (mountedRef.current) {
        if (reducedMotion) {
          setRoute('report');
        } else {
          setFadeOut(true);
          window.setTimeout(() => {
            if (mountedRef.current) setRoute('report');
          }, 180);
        }
      }
    },
    [
      activeSetup?.topicType,
      addReport,
      animal.goodbyes,
      animal.name,
      applyXpResult,
      elapsedSec,
      media.stopCamera,
      pushToast,
      reducedMotion,
      reports,
      setRoute,
      skipVoice,
      speakLine,
      stopMicImmediately,
      topic.label,
      user,
      weakQueue.length,
    ]
  );

  // Start greeting + first question once office door finishes opening
  useEffect(() => {
    if (!doorOpen || !user || !activeSetup || startedRef.current) return;
    startedRef.current = true;

    void (async () => {
      try {
        if (activeSetup.resumeInterview) {
          interviewIdRef.current = activeSetup.resumeInterview.id;
          setTurns(activeSetup.resumeInterview.turns);
          setAskedCount(activeSetup.resumeInterview.turns.length);
          summaryRef.current = activeSetup.resumeInterview.summary || '';
        } else {
          const created = await DataService.createInterview({
            topicType: activeSetup.topicType || 'english',
            subject: weakQueue.length > 0 ? 'Weak Questions' : topic.label,
            judgeId: animal.judgeId,
            questionLimit,
          });
          interviewIdRef.current = created.id;
        }
      } catch {
        interviewIdRef.current = uid('iv');
      }

      const greeting = pickCastLine(animal.greetings, Date.now());
      await speakLine(greeting, 'greeting');
      if (!mountedRef.current) return;

      const firstIdx = turnsRef.current.length;
      const firstQ =
        weakQueue.length > 0
          ? weakQueue[0]
          : topic.questions[firstIdx % topic.questions.length]?.question || topic.questions[0].question;
      askedQuestionsRef.current = [firstQ];
      setCurrentQuestion(firstQ);
      setAskedCount(firstIdx + 1);
      setShowHint(false);
      setThinkLeftSec(diffCfg.thinkSeconds);
      usedVoiceRef.current = false;
      await speakLine(firstQ, 'speaking');
      if (!mountedRef.current) return;
      answerStartedAtRef.current = Date.now();
      scheduleAutoMic();
    })();
  }, [activeSetup, animal.greetings, animal.judgeId, diffCfg.thinkSeconds, doorOpen, questionLimit, scheduleAutoMic, speakLine, topic, user, weakQueue]);

  function handleSpeakButton() {
    if (isFinishing) return;
    if (isSpeaking) {
      skipVoice();
      if (currentQuestionRef.current) scheduleAutoMic();
      return;
    }
    if (!allowMic) {
      setComposerOpen(true);
      window.setTimeout(() => textareaRef.current?.focus(), 60);
      return;
    }
    if (listening) {
      stopMicImmediately();
      return;
    }
    micDeniedRef.current = false;
    startVoiceCapture(false);
  }

  function handleTypeButton() {
    const nextOpen = !composerOpen;
    setComposerOpen(nextOpen);
    if (nextOpen) {
      window.setTimeout(() => textareaRef.current?.focus(), 60);
    }
  }

  function handleRetryAnswer() {
    if (isFinishing) return;
    skipVoice();
    stopMicImmediately();
    setDraft('');
    setInterimText('');
    usedVoiceRef.current = false;
    setThinkLeftSec(diffCfg.thinkSeconds);
    answerStartedAtRef.current = Date.now();
    if (allowMic && !micDeniedRef.current && !composerOpen) {
      scheduleAutoMic();
    } else {
      setComposerOpen(true);
      window.setTimeout(() => textareaRef.current?.focus(), 50);
    }
    pushToast('Answer cleared — try again.', 'info');
  }

  async function handleRepeatButton() {
    if (isFinishing || !currentQuestionRef.current) return;
    await speakLine(currentQuestionRef.current, 'speaking');
    if (mountedRef.current) scheduleAutoMic();
  }

  async function submitAnswer(skipped = false) {
    if (isSpeaking || isFinishing || submittingRef.current || !user) return;
    const answerText = skipped ? '' : `${draft} ${interimText}`.trim();
    if (!skipped && !answerText) {
      setComposerOpen(true);
      pushToast('Speak or type an answer, or tap Skip.', 'info');
      window.setTimeout(() => textareaRef.current?.focus(), 60);
      return;
    }

    submittingRef.current = true;
    try {
      stopMicImmediately();
      setIsThinking(true);
      setDraft('');
      setInterimText('');
      setShowHint(false);
      setCaption(`${animal.name} is thinking…`);

      const turnDuration = Math.max(2, Math.round((Date.now() - answerStartedAtRef.current) / 1000));
      const turnIndex = turnsRef.current.length;
      const newTurn: InterviewTurnRecord = {
        id: uid('turn'),
        turnIndex,
        questionText: currentQuestion,
        studentAnswer: answerText,
        isFollowUp: Boolean(followUpUsedRef.current[turnIndex]),
        usedHint: showHint,
        typedFallback: !allowMic || !usedVoiceRef.current,
        skipped,
        durationSec: turnDuration,
        wpm: skipped ? 0 : calcWpm(answerText, turnDuration),
        pauseCount: 0,
        fillerCounts: skipped ? {} : detectFillers(answerText),
        evalJson: null,
      };

      const updatedTurns = [...turnsRef.current, newTurn];
      setTurns(updatedTurns);

      if (interviewIdRef.current) {
        void DataService.saveTurn(interviewIdRef.current, {
          ...newTurn,
          totalElapsedSec: elapsedSec,
        }).catch(() => {});
      }

      if (askedCount >= questionLimit) {
        setIsThinking(false);
        await finishInterview(updatedTurns);
        return;
      }

      if (weakQueue.length > 0) {
        const nextQ = weakQueue[askedCount % weakQueue.length];
        askedQuestionsRef.current = [...askedQuestionsRef.current, nextQ];
        setCurrentQuestion(nextQ);
        setAskedCount((c) => c + 1);
        setThinkLeftSec(diffCfg.thinkSeconds);
        setIsThinking(false);
        usedVoiceRef.current = false;
        await speakLine(nextQ, 'speaking');
        answerStartedAtRef.current = Date.now();
        scheduleAutoMic();
        return;
      }

      const bankItem = topic.questions[askedCount % topic.questions.length];
      const nextBankQuestion = bankItem?.question || topic.questions[0].question;

      const aiTurn = await AIService.nextTurn({
        level: user.level,
        goal: user.goal,
        topicType: activeSetup?.topicType || 'english',
        questionIndex: askedCount,
        limit: questionLimit,
        allowFollowUp: !skipped && !followUpUsedRef.current[turnIndex],
        difficulty: difficulty === 'easy' ? 1 : difficulty === 'hard' ? 3 : 2,
        summary: summaryRef.current,
        studentAnswer: skipped ? '' : answerText,
        nextBankQuestion,
        currentQuestion,
        askedQuestions: askedQuestionsRef.current,
        recentTurns: updatedTurns.slice(-2).map((t) => ({ q: t.questionText, a: t.studentAnswer })),
      });

      if (!mountedRef.current) return;
      summaryRef.current = aiTurn.summaryUpdate || summaryRef.current;

      let chosenReaction = '';
      let chosenQuestion = nextBankQuestion;
      let isProviderFollowUp = false;

      if (aiTurn.source === 'provider') {
        isProviderFollowUp = true;
        chosenReaction = aiTurn.reaction || pickCastLine(animal.encouragements, turnIndex);
        chosenQuestion = aiTurn.questionOnly || nextBankQuestion;
        if (aiTurn.nextAction === 'followup') followUpUsedRef.current[turnIndex] = true;
      } else if (!skipped && !followUpUsedRef.current[turnIndex]) {
        const kw = pickKeywordFollowUp({
          animalId: animal.id,
          answer: answerText,
          askedQuestions: askedQuestionsRef.current,
          seed: turnIndex + answerText.length,
        });
        if (kw) {
          followUpUsedRef.current[turnIndex] = true;
          chosenReaction = kw.reaction;
          chosenQuestion = kw.question;
        } else {
          chosenReaction = pickCastLine(animal.encouragements, turnIndex);
        }
      } else {
        chosenReaction = skipped ? '' : pickCastLine(animal.quickReactions, turnIndex);
      }

      setIsThinking(false);
      if (!skipped && chosenReaction) {
        await speakLine(chosenReaction, isProviderFollowUp ? 'happy' : 'encouraging');
        if (!mountedRef.current) return;
      }

      askedQuestionsRef.current = [...askedQuestionsRef.current, chosenQuestion];
      setCurrentQuestion(chosenQuestion);
      setAskedCount((c) => c + 1);
      setThinkLeftSec(diffCfg.thinkSeconds);

      usedVoiceRef.current = false;
      await speakLine(
        isProviderFollowUp && aiTurn.spokenText && aiTurn.spokenText !== aiTurn.reaction
          ? aiTurn.spokenText
          : chosenQuestion,
        'speaking'
      );
      if (!mountedRef.current) return;
      answerStartedAtRef.current = Date.now();
      scheduleAutoMic();
    } finally {
      if (mountedRef.current) setIsThinking(false);
      submittingRef.current = false;
    }
  }

  function handleExit() {
    skipVoice();
    stopMicImmediately();
    media.stopCamera();
    setRoute('interview');
  }

  const hintText = TOPIC_HINTS[topic.id] || TOPIC_HINTS.everyday;

  return (
    <div
      className={`h-[100dvh] w-full overflow-hidden overflow-x-clip bg-[#1A130F] text-stone-100 flex flex-col transition-opacity duration-200 ${
        fadeOut ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      {!doorOpen && (
        <OfficeDoorTransition
          animalId={animal.id}
          reducedMotion={reducedMotion}
          onDone={() => setDoorOpen(true)}
        />
      )}

      {/* Slim Unclipped Header */}
      <header className="w-full px-2 sm:px-4 h-12 border-b border-stone-800/90 flex items-center justify-between gap-2 shrink-0 bg-[#1A130F]/95 z-10 min-w-0">
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={handleExit}
            aria-label="Back to setup"
            className="inline-flex items-center gap-1 px-2 min-h-[40px] rounded-lg hover:bg-stone-800 text-xs font-semibold text-stone-300 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back</span>
          </button>
          <div className="min-w-0 flex-1">
            <p className="font-display font-bold text-xs sm:text-sm truncate leading-tight">
              {animal.name} · {weakQueue.length > 0 ? 'Weak Questions' : topic.label}
            </p>
            <p className="text-[10px] sm:text-[11px] text-stone-400 tabular-nums truncate leading-tight">
              Q {Math.min(askedCount || 1, questionLimit)}/{questionLimit} · {formatDuration(elapsedSec)} · {diffCfg.label}
              {voiceSource === 'browser' && !muted ? ' · Browser voice' : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={media.toggleCamera}
            aria-label={media.cameraEnabled ? 'Turn off camera' : 'Turn on camera'}
            className={`min-w-[40px] min-h-[40px] rounded-lg border flex items-center justify-center cursor-pointer shrink-0 ${
              media.cameraActive
                ? 'border-emerald-600/80 bg-emerald-950/50 text-emerald-300'
                : 'border-stone-700 text-stone-300 hover:bg-stone-800'
            }`}
          >
            {media.cameraActive || media.cameraEnabled ? <Camera className="w-4 h-4" /> : <CameraOff className="w-4 h-4 text-stone-400" />}
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !muted;
              setMuted(next);
              if (next) skipVoice();
            }}
            aria-label={muted ? `Unmute ${animal.name}` : `Mute ${animal.name}`}
            className="min-w-[40px] min-h-[40px] rounded-lg border border-stone-700 text-stone-300 hover:bg-stone-800 flex items-center justify-center cursor-pointer shrink-0"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Layout adapts cleanly for ALL 5 modes: phone-portrait, phone-landscape, tablet-portrait, tablet-landscape, laptop */}
      <div className={`flex-1 min-h-0 w-full flex overflow-hidden ${isSideSplit ? 'flex-row' : 'flex-col'}`}>
        {/* Stage */}
        <main
          className={`relative overflow-hidden ${
            layoutMode === 'phone-landscape'
              ? 'w-[50%] h-full shrink-0'
              : layoutMode === 'tablet-landscape'
                ? 'w-[60%] h-full shrink-0'
                : layoutMode === 'tablet-portrait'
                  ? 'h-[48dvh] w-full shrink-0'
                  : 'flex-1 min-h-[180px] w-full'
          }`}
        >
          <AnimalInterviewScene
            animalId={animal.id}
            state={activeAnimState}
            mouthShape={mouthShape}
            reducedMotion={reducedMotion}
            userAudioLevelRef={media.userAudioLevelRef}
          />

          {/* Mirrored Camera Self-View PiP — kept compact in top-right so it never covers face or hands */}
          {media.cameraActive && (
            <div className="absolute top-2.5 right-2.5 w-24 h-[72px] sm:w-32 sm:h-24 md:w-36 md:h-[108px] rounded-2xl overflow-hidden border border-stone-500/70 bg-stone-950 shadow-xl pointer-events-none">
              <video
                ref={media.bindVideoEl}
                playsInline
                muted
                autoPlay
                aria-label="Your camera preview"
                className="w-full h-full object-cover -scale-x-100"
              />
            </div>
          )}

          {isSpeaking && (
            <button
              type="button"
              onClick={() => {
                skipVoice();
                if (currentQuestionRef.current) scheduleAutoMic();
              }}
              className="absolute bottom-3 right-3 min-h-[44px] px-3.5 rounded-xl bg-stone-950/90 hover:bg-stone-900 border border-amber-500/80 text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 shadow-lg cursor-pointer"
            >
              <FastForward className="w-4 h-4" /> Skip voice
            </button>
          )}
        </main>

        {/* Controls Panel — ALWAYS allows Typing & End! */}
        <footer
          className={`bg-[#1B1410] border-stone-800 px-2.5 sm:px-4 py-2 sm:py-3 flex flex-col justify-between gap-2 overflow-y-auto ${
            isSideSplit
              ? 'flex-1 h-full border-l min-w-0'
              : 'w-full shrink-0 border-t max-h-[54dvh]'
          }`}
        >
          <div className="max-w-4xl w-full mx-auto space-y-2">
            {/* Caption + Thinking timer */}
            <div className="rounded-xl bg-stone-900/95 border border-stone-700/80 px-3 py-2 text-center space-y-1">
              <p className="text-xs sm:text-sm md:text-base font-medium text-stone-100 leading-snug max-h-[5rem] overflow-y-auto">
                {caption}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 text-[10px] sm:text-[11px] text-stone-400">
                <span>
                  {isSpeaking
                    ? `${animal.name} is speaking`
                    : isThinking
                      ? 'Thinking…'
                      : listening
                        ? 'Listening…'
                        : 'Your turn'}
                </span>
                {!isSpeaking && !isThinking && currentQuestion && (
                  <span className={`tabular-nums font-semibold ${thinkLeftSec <= 10 ? 'text-amber-400' : 'text-stone-400'}`}>
                    {thinkLeftSec}s left
                  </span>
                )}
              </div>
              {showHint && (
                <p className="text-[11px] text-amber-200 bg-amber-950/60 border border-amber-800/70 rounded-lg px-2.5 py-1.5 text-left">
                  <strong>Hint:</strong> {hintText}
                </p>
              )}
              {micHelpMsg && (
                <p className="text-[11px] text-amber-300 text-left">{micHelpMsg}</p>
              )}
              {media.cameraError && (
                <p className="text-[11px] text-stone-400 text-left">{media.cameraError}</p>
              )}
            </div>

            {/* Zero-delay Live Voice Transcript + Web Audio Mic Level Meter (voice-first mode) */}
            {!composerOpen && (listening || draft || interimText) && (
              <div className="flex items-center gap-2 rounded-xl bg-stone-950/90 border border-stone-700/80 px-3 py-2">
                <div className="flex items-end gap-[3px] h-5 shrink-0" aria-hidden="true">
                  {[0.55, 0.9, 1.0, 0.7].map((mult, idx) => {
                    const barPct = listening
                      ? Math.max(18, Math.min(100, Math.round(media.micLevel * 100 * mult + 16)))
                      : 18;
                    return (
                      <span
                        key={idx}
                        className={`w-[3px] rounded-full transition-[height] duration-75 ${
                          listening ? 'bg-emerald-400' : 'bg-stone-600'
                        }`}
                        style={{ height: `${barPct}%` }}
                      />
                    );
                  })}
                </div>
                <p className="flex-1 min-w-0 text-xs sm:text-sm leading-snug max-h-[4.2rem] overflow-y-auto break-words">
                  {draft && <span className="text-stone-100">{draft} </span>}
                  {interimText && <span className="text-amber-300 italic">{interimText}</span>}
                  {!draft && !interimText && (
                    <span className="text-stone-500">Listening — speak your answer clearly…</span>
                  )}
                </p>
                {(draft.trim() || interimText.trim()) && (
                  <button
                    type="button"
                    disabled={isSpeaking || isThinking || isFinishing}
                    onClick={() => void submitAnswer(false)}
                    className="min-h-[40px] px-3 rounded-xl bg-amber-700 hover:bg-amber-600 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                )}
              </div>
            )}

            {/* Utility row: Hint + Retry + Skip Question */}
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="min-h-[36px] px-2.5 rounded-lg border border-stone-700 bg-stone-900 hover:bg-stone-800 text-[11px] font-semibold text-amber-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5" /> Hint
                </button>
                <button
                  type="button"
                  disabled={isFinishing}
                  onClick={handleRetryAnswer}
                  className="min-h-[36px] px-2.5 rounded-lg border border-stone-700 bg-stone-900 hover:bg-stone-800 disabled:opacity-40 text-[11px] font-semibold text-stone-300 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" /> Retry
                </button>
              </div>
              <button
                type="button"
                disabled={isSpeaking || isFinishing}
                onClick={() => void submitAnswer(true)}
                className="min-h-[36px] px-2.5 rounded-lg border border-stone-700 bg-stone-900 hover:bg-stone-800 disabled:opacity-40 text-[11px] font-semibold text-stone-300 inline-flex items-center gap-1 cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" /> Skip Q
              </button>
            </div>

            {/* Type Box Fallback — stays hidden in voice-first mode until user taps Type or mic fails */}
            {composerOpen && (
              <div className="flex items-end gap-1.5">
                <textarea
                  ref={textareaRef}
                  rows={layoutMode === 'phone-landscape' ? 1 : 2}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      if (!isSpeaking) void submitAnswer(false);
                    }
                  }}
                  placeholder={interimText || 'Type your answer…'}
                  className="flex-1 min-w-0 resize-none rounded-xl bg-stone-950 border border-stone-700 px-3 py-2 text-sm text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  disabled={isSpeaking || isThinking || isFinishing}
                  onClick={() => void submitAnswer(false)}
                  className="min-h-[48px] px-3.5 sm:px-4 rounded-xl bg-amber-700 hover:bg-amber-600 disabled:opacity-40 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Send</span>
                </button>
              </div>
            )}

            {/* Primary Control Buttons: 2 rows on phone/tablet portrait, 1 row on laptop */}
            <div className={`grid gap-2 ${isTwoRowButtons ? 'grid-cols-2' : 'grid-cols-4'}`}>
              <button
                type="button"
                disabled={isFinishing}
                onClick={handleSpeakButton}
                className={`min-h-[48px] px-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 min-w-0 ${
                  listening
                    ? 'bg-rose-600 border-rose-500 text-white'
                    : isSpeaking
                      ? 'bg-amber-900/60 border-amber-500 text-amber-100'
                      : 'bg-stone-800 hover:bg-stone-700 border-stone-600 text-stone-100'
                }`}
              >
                {listening ? (
                  <MicOff className="w-4 h-4 shrink-0" />
                ) : isSpeaking ? (
                  <FastForward className="w-4 h-4 shrink-0" />
                ) : (
                  <Mic className="w-4 h-4 shrink-0" />
                )}
                <span className="truncate">{listening ? 'Stop' : isSpeaking ? 'Skip voice' : 'Speak'}</span>
              </button>

              <button
                type="button"
                onClick={handleTypeButton}
                className={`min-h-[48px] px-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer min-w-0 ${
                  composerOpen
                    ? 'bg-amber-900/50 border-amber-600 text-amber-200'
                    : 'bg-stone-800 hover:bg-stone-700 border-stone-600 text-stone-100'
                }`}
              >
                <Keyboard className="w-4 h-4 shrink-0" />
                <span className="truncate">Type</span>
              </button>

              <button
                type="button"
                disabled={isFinishing || !currentQuestion}
                onClick={() => void handleRepeatButton()}
                className="min-h-[48px] px-2 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-600 disabled:opacity-40 text-xs sm:text-sm font-semibold text-stone-100 inline-flex items-center justify-center gap-1.5 cursor-pointer min-w-0"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span className="truncate">Repeat</span>
              </button>

              <button
                type="button"
                disabled={isFinishing}
                onClick={() => void finishInterview(turnsRef.current)}
                className="min-h-[48px] px-2 rounded-xl bg-amber-700 hover:bg-amber-600 disabled:opacity-50 text-xs sm:text-sm font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer min-w-0"
              >
                <Square className="w-3.5 h-3.5 fill-current shrink-0" />
                <span className="truncate">{isFinishing ? 'Saving…' : 'End'}</span>
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
