import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Captions,
  CaptionsOff,
  Flag,
  GitCompareArrows,
  Lightbulb,
  Keyboard,
  Mic,
  MicOff,
  MoreHorizontal,
  PhoneOff,
  RotateCcw,
  Send,
  SkipForward,
  Sliders,
  Timer,
  Turtle,
  X,
} from 'lucide-react';
import type {
  AvatarActivity,
  AvatarEmotion,
  CameraObservation,
  InterviewTurnRecord,
  Viseme,
} from '@/src/types';
import { JUDGES } from '@/src/constants/config';
import {
  ResumeIntro,
  buildResumeOpeningGreeting,
  buildResumeQuestions,
  buildResumeSummary,
  type CandidateResume,
} from '@/src/components/InterviewRoom/ResumeIntro';
import { InterviewPictureCard } from '@/src/components/InterviewRoom/InterviewPictureCard';
import {
  buildInterviewerReply,
  createInterviewEngineState,
  generateAnswerAwareFollowUp,
  interviewEngineReducer,
  loadRecentQuestionHistory,
  recordSessionQuestionHistory,
  type InterviewEngineState,
  type InterviewRoundKind,
  type PictureSceneId,
} from '@/src/services/InterviewEngine';
import type { SoundCueType } from '@/src/components/Avatar/GestureScheduler';
import { useAppStore } from '@/src/store/useAppStore';
import { DataService } from '@/src/services/DataService';
import {
  AIService,
  getLastAiSource,
  onAiSourceChange,
  preClassifyInterviewAnswer,
  type AiSourceMode,
} from '@/src/services/AIService';
import { AmbienceService } from '@/src/services/AmbienceService';
import { SpeechService, isSpeechRecognitionSupported, type VoiceMode } from '@/src/services/SpeechService';
import { KokoroTtsService } from '@/src/services/KokoroTtsService';
import {
  MicVolumeMonitor,
  requestMediaWithFallback,
  stopStream,
} from '@/src/services/CameraService';
import { buildInstantReport, mergeFinalAI } from '@/src/services/ScoringService';
import { calcWpm, detectFillers, formatDuration, uid } from '@/src/utils/helpers';
import { recordWinOutcome } from '@/src/services/HatTrickService';
import { VoiceClarityCheck } from '@/src/components/InterviewRoom/VoiceClarityCheck';
import { IllustratedOffice } from '@/src/components/InterviewRoom/IllustratedOffice';
import { useKeyboardShortcuts } from '@/src/hooks/useKeyboardShortcuts';

const TRANSITION_LINES = [
  'Thank you. Let us move on.',
  'Appreciate you sharing that. Next,',
  'Got it. Here is my next question.',
  'All right, let us try one more.',
];

function pickTransition(idx: number): string {
  return TRANSITION_LINES[idx % TRANSITION_LINES.length];
}

export function InterviewLivePage() {
  const {
    user,
    reports,
    activeSetup,
    reducedMotion,
    setRoute,
    setActiveReport,
    addReport,
    applyXpResult,
    pushToast,
    setResumableInterview,
  } = useAppStore();

  const setup = activeSetup;
  const judgeId = setup?.judgeId || 'judge_male';
  const judge = JUDGES[judgeId] || JUDGES.judge_male;
  const isResuming = Boolean(setup?.resumeInterview);

  const [showResumeIntro, setShowResumeIntro] = useState<boolean>(!isResuming);
  const [candidateResume, setCandidateResume] = useState<CandidateResume | null>(null);
  const resumeQueueRef = useRef<string[]>([]);
  const [interviewId, setInterviewId] = useState<string | null>(setup?.resumeInterview?.id || null);
  const [turns, setTurns] = useState<InterviewTurnRecord[]>(setup?.resumeInterview?.turns || []);
  const [qIndex, setQIndex] = useState<number>(setup?.resumeInterview?.currentIndex || 0);
  const [currentQuestion, setCurrentQuestion] = useState<string>('');
  const [spokenSubtitle, setSpokenSubtitle] = useState<string>('');
  const [revealedWordCount, setRevealedWordCount] = useState<number>(999);
  const [captionsOn, setCaptionsOn] = useState<boolean>(true);
  const [lookingAtFile, setLookingAtFile] = useState<boolean>(!isResuming);
  const [summary, setSummary] = useState<string>(setup?.resumeInterview?.summary || '');
  const [lastClassification, setLastClassification] = useState<{
    category: string;
    evidence: string;
    score: number;
    needsRetry?: boolean;
    errorMessage?: string;
    retryArgs?: { nextIdx: number; lastAnswer: string; turns: InterviewTurnRecord[]; explicitSkip: boolean; usedHint: boolean; silence: number };
  } | null>(null);

  const [activity, setActivity] = useState<AvatarActivity>('idle');
  const [emotion, setEmotion] = useState<AvatarEmotion>('neutral');
  const [viseme, setViseme] = useState<Viseme>('closed');
  const [micActive, setMicActive] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micPeak, setMicPeak] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');

  const [typedOpen, setTypedOpen] = useState(Boolean(setup?.typedMode));
  const [typedDraft, setTypedDraft] = useState('');
  const [hintText, setHintText] = useState('');
  const [hintLoading, setHintLoading] = useState(false);
  const [usedHintThisTurn, setUsedHintThisTurn] = useState(false);

  const [elapsedSec, setElapsedSec] = useState(setup?.resumeInterview?.durationSec || 0);
  const [silenceSec, setSilenceSec] = useState(0);
  const [showContinueModal, setShowContinueModal] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [showMicCheck, setShowMicCheck] = useState(false);
  const [showReportConfirm, setShowReportConfirm] = useState(false);
  const [reportSubmitting, setReportSubmitting] = useState(false);

  // Round metadata & learner practice tools (Thinking timer, Retry one answer, Compare with last attempt)
  const interviewTrack = setup?.interviewTrack || (user?.level === 'junior' ? 'school' : user?.level === 'school' ? 'school' : 'college');
  const [currentRound, setCurrentRound] = useState<InterviewRoundKind>('warmup');
  const [pictureScene, setPictureScene] = useState<PictureSceneId | undefined>(undefined);
  const [roleplayBrief, setRoleplayBrief] = useState<string>('');
  const [thinkSecLeft, setThinkSecLeft] = useState<number>(0);
  const [thinkDuration, setThinkDuration] = useState<15 | 30>(15);
  const [previousAttempt, setPreviousAttempt] = useState<{ question: string; text: string; wordCount: number; fillers: number } | null>(null);
  const [latestAttempt, setLatestAttempt] = useState<{ question: string; text: string; wordCount: number; fillers: number } | null>(null);
  const [showCompare, setShowCompare] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [scriptedTurnBadge, setScriptedTurnBadge] = useState(false);

  const isAnanya = judgeId === 'judge_female';
  const [voiceMode, setVoiceMode] = useState<VoiceMode>(() => SpeechService.getVoiceMode());
  const [voicePreparing, setVoicePreparing] = useState<boolean>(() => SpeechService.getIsPreparing());
  const [ananyaSpeaking, setAnanyaSpeaking] = useState<boolean>(() => KokoroTtsService.getIsSpeaking());
  const [voiceNotice, setVoiceNotice] = useState<{ reason: string; message: string } | null>(() =>
    SpeechService.getLastFallbackNotice()
  );
  const [, setAiSource] = useState<AiSourceMode>(() => getLastAiSource());
  const [finishing, setFinishing] = useState(false);
  const [cameraNotes] = useState<CameraObservation[]>(setup?.resumeInterview?.cameraNotes || []);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const subtitleTimerRef = useRef<number | null>(null);
  const autoSubmitTimerRef = useRef<number | null>(null);
  const hasSpokenRef = useRef<boolean>(false);
  const latestSpeechRef = useRef<string>('');
  const goodbyeNavigatedRef = useRef<boolean>(false);
  const submitAnswerRef = useRef<((answerText: string, typedFallback: boolean, explicitSkip?: boolean) => Promise<void>) | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const volMonitorRef = useRef<MicVolumeMonitor | null>(null);
  const turnStartRef = useRef<number>(Date.now());
  const turnsRef = useRef<InterviewTurnRecord[]>(turns);
  const lastAudioRef = useRef<number>(Date.now());
  const startedRef = useRef(false);
  const engineRef = useRef<InterviewEngineState | null>(null);

  turnsRef.current = turns;

  // Start room ambience cleanly & dispose when leaving room
  useEffect(() => {
    AmbienceService.start();
    const resumeOnGesture = () => AmbienceService.start();
    window.addEventListener('pointerdown', resumeOnGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', resumeOnGesture);
      AmbienceService.dispose();
    };
  }, []);

  // Duck ambience smoothly whenever judge speaks or student mic is listening
  useEffect(() => {
    AmbienceService.setDucked(activity === 'speaking' || micActive);
  }, [activity, micActive]);

  const handleSoundCue = useCallback((cue: SoundCueType) => {
    AmbienceService.playCue(cue);
  }, []);
  void handleSoundCue;

  useEffect(() => {
    const offVoice = SpeechService.onModeChange(setVoiceMode);
    const offPrep = SpeechService.onPreparingChange(setVoicePreparing);
    const offNotice = SpeechService.onFallbackNotice(setVoiceNotice);
    const offKokoro = KokoroTtsService.onSpeakingChange((speaking) => {
      setAnanyaSpeaking(speaking);
      if (speaking && judgeId === 'judge_female') {
        SpeechService.stopListening();
        setMicActive(false);
      }
    });
    const offAi = onAiSourceChange(setAiSource);
    return () => {
      offVoice();
      offPrep();
      offNotice();
      offKokoro();
      offAi();
      KokoroTtsService.stop();
      SpeechService.stopSpeaking();
      SpeechService.stopListening();
    };
  }, [judgeId]);

  // Pause CSS animations when tab hidden
  useEffect(() => {
    const onVis = () => document.body.classList.toggle('tab-hidden', document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      document.body.classList.remove('tab-hidden');
    };
  }, []);

  // Elapsed timer
  useEffect(() => {
    const t = window.setInterval(() => {
      if (!finishing) setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(t);
  }, [finishing]);

  // Silence nudge timer (8s gentle prompt while candidate's mic is on)
  useEffect(() => {
    const t = window.setInterval(() => {
      if (micActive && !transcript.trim() && !interim.trim()) {
        const diff = Math.floor((Date.now() - lastAudioRef.current) / 1000);
        setSilenceSec(diff);
      } else {
        setSilenceSec(0);
      }
    }, 1000);
    return () => window.clearInterval(t);
  }, [micActive, transcript, interim]);

  // Start candidate media only if opted into video/audio in Setup Check screen
  useEffect(() => {
    if (!setup || setup.typedMode) return;
    let active = true;
    void (async () => {
      const res = await requestMediaWithFallback();
      if (!active) {
        stopStream(res.stream);
        return;
      }
      streamRef.current = res.stream;
      setLocalStream(res.hasVideo ? res.stream : null);
      if (videoRef.current && res.hasVideo && res.stream) {
        videoRef.current.srcObject = res.stream;
        void videoRef.current.play().catch(() => {});
      }
      if (res.stream && res.hasAudio) {
        const mon = new MicVolumeMonitor();
        mon.start(res.stream, (lvl, peak) => {
          setMicLevel(lvl);
          setMicPeak(peak);
          if (lvl > 0.14) lastAudioRef.current = Date.now();
        });
        volMonitorRef.current = mon;
      }
    })();
    return () => {
      active = false;
      volMonitorRef.current?.stop();
      stopStream(streamRef.current);
      streamRef.current = null;
      setLocalStream(null);
    };
  }, [setup]);

  const speakLine = useCallback(
    (text: string, nextEmotion: AvatarEmotion = 'neutral', onDone?: () => void, slow = false) => {
      if (subtitleTimerRef.current) {
        window.clearInterval(subtitleTimerRef.current);
        subtitleTimerRef.current = null;
      }
      setEmotion(nextEmotion);
      setActivity('speaking');
      setSpokenSubtitle(text);
      const words = text.trim().split(/\s+/).filter(Boolean);
      if (reducedMotion || words.length <= 2) {
        setRevealedWordCount(words.length);
      } else {
        setRevealedWordCount(1);
        const msPerWord = slow ? 470 : 320;
        let count = 1;
        subtitleTimerRef.current = window.setInterval(() => {
          count += 1;
          setRevealedWordCount(count);
          if (count >= words.length && subtitleTimerRef.current) {
            window.clearInterval(subtitleTimerRef.current);
            subtitleTimerRef.current = null;
          }
        }, msPerWord);
      }
      const finishSpeakingUi = () => {
        if (subtitleTimerRef.current) {
          window.clearInterval(subtitleTimerRef.current);
          subtitleTimerRef.current = null;
        }
        setRevealedWordCount(words.length);
        setViseme('closed');
        setActivity('idle');
        onDone?.();
      };

      const speakWithBrowserOrFish = () => {
        SpeechService.speak(text, {
          voiceProfileId: judgeId,
          pitch: judge.voicePitch,
          rate: slow ? 0.78 : judge.voiceRate || 1.0,
          isFixedLine: true,
          preferFemale:
            judgeId === 'judge_female' ||
            judgeId === 'judge_prof' ||
            judgeId === 'judge_meera' ||
            judgeId === 'judge_priya' ||
            judgeId === 'judge_lakshmi',
          onViseme: setViseme,
          onEnd: finishSpeakingUi,
        });
      };

      if (judgeId === 'judge_female') {
        SpeechService.stopListening();
        setMicActive(false);
        SpeechService.stopSpeaking();
        KokoroTtsService.unlockAudio();
        void KokoroTtsService.speak(text, {
          speed: slow ? 0.85 : 1.0,
          onStart: () => {
            setVoiceNotice(null);
            setActivity('speaking');
          },
          onEnd: finishSpeakingUi,
          onFallback: (reason) => {
            setVoiceNotice({
              reason: reason || 'kokoro_unavailable',
              message: 'Using backup voice while Ananya’s local voice is unavailable.',
            });
            speakWithBrowserOrFish();
          },
        });
        return;
      }

      speakWithBrowserOrFish();
    },
    [judge.voicePitch, judge.voiceRate, judgeId, reducedMotion]
  );

  useEffect(() => {
    return () => {
      if (subtitleTimerRef.current) window.clearInterval(subtitleTimerRef.current);
      if (autoSubmitTimerRef.current) window.clearTimeout(autoSubmitTimerRef.current);
    };
  }, []);

  // Initialize structured InterviewEngine & DB row once ResumeIntro completes
  useEffect(() => {
    if (!setup || !user || showResumeIntro || startedRef.current) return;
    startedRef.current = true;

    void (async () => {
      const localHistory = loadRecentQuestionHistory(5);
      let serverHistory: string[] = [];
      try {
        const res = await DataService.getInterviewSeen(interviewTrack);
        if (Array.isArray(res?.items)) {
          serverHistory = res.items.map((it) => it.questionText).filter(Boolean);
        }
      } catch {
        // offline fallback — localHistory still prevents repeats
      }
      const recentHistory = Array.from(new Set([...localHistory, ...serverHistory]));
      const localSessionId = setup.resumeInterview?.id || uid('sess');

      const initialEngine = createInterviewEngineState({
        sessionId: localSessionId,
        level: user.level,
        track: interviewTrack,
        questionLimit: setup.questionLimit,
        sessionNumber: reports.length,
        recentSessionTexts: recentHistory,
        seed: Date.now() % 100000,
      });
      engineRef.current = initialEngine;
      setCurrentRound(initialEngine.currentRound || 'warmup');
      setPictureScene(initialEngine.pictureScene);
      setRoleplayBrief(initialEngine.roleplayBrief || '');

      const resumeQuestions = buildResumeQuestions(candidateResume);
      const resumeSummaryText = buildResumeSummary(candidateResume);
      if (resumeSummaryText) {
        setSummary(resumeSummaryText);
      }
      // If learner provided resume items, use the first one as the opener and keep the rest queued
      const openingQ =
        !isResuming && resumeQuestions.length > 0
          ? resumeQuestions[0]
          : initialEngine.currentQuestion?.question || 'Please introduce yourself.';
      resumeQueueRef.current = !isResuming ? resumeQuestions.slice(1) : [];

      recordSessionQuestionHistory(localSessionId, [...initialEngine.askedTexts, openingQ], 5);
      void DataService.recordInterviewSeen({
        track: interviewTrack,
        sessionId: localSessionId,
        questions: initialEngine.currentQuestion ? [{ id: initialEngine.currentQuestion.id, text: openingQ }] : [],
      }).catch(() => {});

      if (isResuming && setup.resumeInterview) {
        setCurrentQuestion(openingQ);
        speakLine(`Welcome back, ${user.displayName}. Let us continue. ${openingQ}`, 'pleased');
        return;
      }

      try {
        const created = await DataService.createInterview({
          topicType: 'english',
          subject: interviewTrack,
          judgeId,
          questionLimit: setup.questionLimit,
        });
        setInterviewId(created.id);
      } catch {
        pushToast('Could not sync session start, continuing locally.', 'warning');
      }

      setCurrentQuestion(openingQ);
      setLookingAtFile(true);
      setActivity('writing');
      const greeting = buildResumeOpeningGreeting(candidateResume, user.displayName);
      const opening = `${greeting} ${openingQ}`;
      // Pre-fetch opening & common transition lines for Fish Audio interviewers (Ananya runs locally via Kokoro TTS)
      if (judgeId !== 'judge_female') {
        SpeechService.prefetchLines(
          [
            opening,
            'Thanks for sharing that.',
            'Got it. Tell me a little more about that.',
            'Thank you for your time today. Goodbye.',
          ],
          judgeId
        );
      }
      window.setTimeout(() => {
        setLookingAtFile(false);
        speakLine(opening, 'pleased');
      }, reducedMotion ? 120 : 650);
    })();

    return () => {
      KokoroTtsService.stop();
      SpeechService.stopSpeaking();
      SpeechService.stopListening();
      if (autoSubmitTimerRef.current) {
        window.clearTimeout(autoSubmitTimerRef.current);
        autoSubmitTimerRef.current = null;
      }
    };
  }, [setup, user, showResumeIntro, candidateResume, isResuming, judgeId, reports.length, speakLine, pushToast, reducedMotion]);

  function clearAutoSubmitTimer() {
    if (autoSubmitTimerRef.current) {
      window.clearTimeout(autoSubmitTimerRef.current);
      autoSubmitTimerRef.current = null;
    }
  }

  function startMic() {
    if (isAnanya && (ananyaSpeaking || activity === 'speaking')) {
      return;
    }
    clearAutoSubmitTimer();
    SpeechService.unlockAudio();
    KokoroTtsService.stop();
    SpeechService.stopSpeaking();
    AmbienceService.start();
    setMoreOpen(false);
    setViseme('closed');
    setHintText('');
    if (!isSpeechRecognitionSupported()) {
      setTypedOpen(true);
      pushToast('Voice recognition is unavailable here — please type your answer.', 'info');
      return;
    }
    setTranscript('');
    setInterim('');
    hasSpokenRef.current = false;
    latestSpeechRef.current = '';
    turnStartRef.current = Date.now();
    lastAudioRef.current = Date.now();
    const ok = SpeechService.startListening({
      lang: 'en-IN',
      onTranscript: (finalText, interimText) => {
        setTranscript(finalText);
        setInterim(interimText);
        const combined = `${finalText} ${interimText}`.trim();
        latestSpeechRef.current = combined;
        lastAudioRef.current = Date.now();
        if (combined.length > 0) {
          hasSpokenRef.current = true;
          clearAutoSubmitTimer();
          // Auto-detect end of speech after ~2.2s of silence
          autoSubmitTimerRef.current = window.setTimeout(() => {
            autoSubmitTimerRef.current = null;
            if (!hasSpokenRef.current) return;
            const spoken = latestSpeechRef.current.trim();
            if (!spoken) return;
            SpeechService.stopListening();
            setMicActive(false);
            setTranscript('');
            setInterim('');
            hasSpokenRef.current = false;
            latestSpeechRef.current = '';
            void submitAnswerRef.current?.(spoken, false);
          }, 2200);
        }
      },
      onError: () => {
        clearAutoSubmitTimer();
        setMicActive(false);
        setActivity('idle');
      },
      onEnd: () => {
        setMicActive(false);
      },
    });
    if (ok) {
      setMicActive(true);
      setActivity('listening');
    } else {
      setTypedOpen(true);
    }
  }

  function stopMicAndSubmit() {
    clearAutoSubmitTimer();
    SpeechService.stopListening();
    setMicActive(false);
    const answer = (`${transcript} ${interim}`.trim() || latestSpeechRef.current).trim();
    setTranscript('');
    setInterim('');
    hasSpokenRef.current = false;
    latestSpeechRef.current = '';
    if (!answer) {
      setActivity('idle');
      pushToast('Say a short answer first, or tap Type.', 'info');
      return;
    }
    void submitAnswer(answer, false);
  }

  async function finishInterview(finalTurns: InterviewTurnRecord[]) {
    if (!user || !setup || finishing) return;
    SpeechService.stopListening();
    AmbienceService.dispose();
    setMicActive(false);
    volMonitorRef.current?.stop();
    stopStream(streamRef.current);

    // Do NOT generate or display a report if the learner never answered a single question
    const answeredTurns = finalTurns.filter(
      (t) => !t.skipped && (t.studentAnswer || '').trim().length > 0
    );
    if (answeredTurns.length === 0) {
      setResumableInterview(null);
      pushToast('You haven’t answered any questions yet — answer at least one question to unlock your detailed report!', 'info');
      setRoute('interview');
      return;
    }

    setFinishing(true);
    clearAutoSubmitTimer();
    goodbyeNavigatedRef.current = false;
    const activeId = interviewId || uid('int');

    const prevScore = reports[0]?.overallScore;
    const instant = buildInstantReport({
      interviewId: activeId,
      userId: user.id,
      userName: user.displayName,
      level: user.level,
      goal: user.goal,
      topicType: 'english',
      subject: '',
      turns: finalTurns,
      cameraNotes,
      previousScore: prevScore,
    });

    // Say goodbye cleanly first, then transition to the report (capped so slow TTS never blocks)
    const goToReport = () => {
      if (goodbyeNavigatedRef.current) return;
      goodbyeNavigatedRef.current = true;
      recordWinOutcome(instant.overallScore >= 75, 'English Interview');
      setActiveReport(instant);
      setResumableInterview(null);
      setRoute('report');
    };
    const fallbackTimer = window.setTimeout(goToReport, 2600);
    speakLine(
      'Thank you for speaking with me today. Goodbye, and let me prepare your report now.',
      'pleased',
      () => {
        window.clearTimeout(fallbackTimer);
        goToReport();
      }
    );

    // EXACTLY ONE end-of-interview Gemini call grading ALL answers together (respects daily limit, default 2/day).
    const aiEval = await AIService.evaluateInterviewEnd({
      track: interviewTrack,
      level: user.level,
      turns: finalTurns.map((t) => ({
        turnIndex: t.turnIndex,
        question: t.questionText,
        answer: t.studentAnswer,
        skipped: t.skipped,
      })),
    });

    let mergedTurns = finalTurns;
    if (aiEval.available && Array.isArray(aiEval.turns) && aiEval.turns.length > 0) {
      const byIdx = new Map(aiEval.turns.map((et) => [Number(et.turnIndex), et]));
      mergedTurns = finalTurns.map((t) => {
        const hit = byIdx.get(t.turnIndex);
        if (!hit) return t;
        const ev = {
          score: Math.max(0, Math.min(10, Number(hit.score || 0))),
          mistakes: Array.isArray(hit.mistakes) ? hit.mistakes : [],
          note: String(hit.note || ''),
          modelAnswer: String(hit.modelAnswer || ''),
        };
        if (interviewId && !t.skipped) {
          void DataService.saveTurnEval(t.id, ev).catch(() => {});
        }
        return { ...t, evalJson: ev };
      });
    }

    const baseMerged = aiEval.available
      ? mergeFinalAI(
          {
            ...instant,
            overallScore:
              typeof aiEval.overallScore === 'number' && aiEval.overallScore > 0
                ? Math.max(0, Math.min(100, Math.round(aiEval.overallScore)))
                : instant.overallScore,
          },
          Array.isArray(aiEval.strengths)
            ? {
                strengths: aiEval.strengths,
                weaknesses: Array.isArray(aiEval.weaknesses) ? aiEval.weaknesses : instant.weaknesses,
                tips: Array.isArray(aiEval.tips) ? aiEval.tips : instant.tips,
                coachSummary: String(aiEval.coachSummary || instant.coachSummary),
                nextPractice: Array.isArray(aiEval.nextPractice) ? aiEval.nextPractice : instant.nextPractice,
              }
            : null
        )
      : instant;

    const finalReport = {
      ...baseMerged,
      pendingAiReview: Boolean(!aiEval.available),
      coachSummary:
        !aiEval.available && aiEval.limitReached
          ? `${baseMerged.coachSummary} (Saved to grade later — daily AI feedback limit reached.)`
          : !aiEval.available
            ? `${baseMerged.coachSummary} (Saved to grade later.)`
            : baseMerged.coachSummary,
    };

    if (mergedTurns !== finalTurns) {
      setTurns(mergedTurns);
    }
    setActiveReport(finalReport);

    try {
      const saved = await DataService.saveReport(finalReport);
      addReport(saved.report || finalReport, saved.user);
      applyXpResult({
        xpGain: saved.xpGain,
        oldLevel: saved.oldLevel,
        newLevel: saved.newLevel,
        newBadges: saved.newBadges,
        breakdown: saved.breakdown,
        user: saved.user,
      });
    } catch {
      addReport(finalReport);
    }
  }

  async function submitAnswer(answerText: string, typedFallback: boolean, explicitSkip = false) {
    if (!user || !setup) return;
    const durationSec = Math.max(2, Math.round((Date.now() - turnStartRef.current) / 1000));
    const turnId = uid('trn');
    const newTurn: InterviewTurnRecord = {
      id: turnId,
      turnIndex: qIndex,
      questionText: currentQuestion,
      studentAnswer: explicitSkip ? 'I am not sure — skipped' : answerText,
      isFollowUp: Boolean(engineRef.current?.isFollowUpTurn),
      usedHint: usedHintThisTurn,
      typedFallback,
      skipped: explicitSkip,
      durationSec,
      wpm: explicitSkip ? 0 : calcWpm(answerText, durationSec),
      pauseCount: silenceSec >= 4 ? 1 : 0,
      fillerCounts: explicitSkip ? {} : detectFillers(answerText),
      evalJson: null,
    };

    const nextTurns = [...turns, newTurn];
    setTurns(nextTurns);
    setThinkSecLeft(0);
    if (!explicitSkip) {
      const wc = answerText.trim().split(/\s+/).filter(Boolean).length;
      const fc = Object.values(newTurn.fillerCounts).reduce((s, n) => s + n, 0);
      const snapshot = { question: currentQuestion, text: answerText, wordCount: wc, fillers: fc };
      if (latestAttempt && latestAttempt.question === currentQuestion) {
        setPreviousAttempt(latestAttempt);
      } else if (latestAttempt) {
        setPreviousAttempt(latestAttempt);
      }
      setLatestAttempt(snapshot);
    }
    setUsedHintThisTurn(false);
    setHintText('');
    setTypedDraft('');
    if (!setup.typedMode) setTypedOpen(false);
    setActivity('writing');
    window.setTimeout(() => {
      setActivity((cur) => (cur === 'writing' ? 'thinking' : cur));
    }, reducedMotion ? 150 : 950);

    if (interviewId) {
      void DataService.saveTurn(interviewId, { ...newTurn, totalElapsedSec: elapsedSec }).catch(() => {});
    }

    // Zero per-turn AI calls — all answers are graded together once at the end of the interview.

    const nextIdx = qIndex + 1;

    // If this was the "Ask the Interviewer" round, answer warmly before goodbye & report.
    if (currentRound === 'ask_interviewer' && !explicitSkip) {
      const reply = buildInterviewerReply(answerText, judge.name, interviewTrack);
      speakLine(reply, 'pleased', async () => {
        if (setup.questionLimit !== null && nextIdx >= setup.questionLimit) {
          if (engineRef.current) {
            recordSessionQuestionHistory(engineRef.current.sessionId, engineRef.current.askedTexts, 5);
          }
          await finishInterview(nextTurns);
        }
      });
      if (setup.questionLimit !== null && nextIdx >= setup.questionLimit) return;
    }

    if (setup.questionLimit !== null && nextIdx >= setup.questionLimit) {
      if (engineRef.current) {
        recordSessionQuestionHistory(engineRef.current.sessionId, engineRef.current.askedTexts, 5);
      }
      await finishInterview(nextTurns);
      return;
    }

    if (setup.questionLimit === null && nextIdx > 0 && nextIdx % 10 === 0) {
      setQIndex(nextIdx);
      setShowContinueModal(true);
      setActivity('idle');
      return;
    }

    await askNextQuestion(nextIdx, answerText, nextTurns, explicitSkip, usedHintThisTurn, silenceSec);
  }
  submitAnswerRef.current = submitAnswer;

  async function askNextQuestion(
    nextIdx: number,
    lastAnswer: string,
    _currentTurns: InterviewTurnRecord[],
    explicitSkip = false,
    usedHint = false,
    silence = 0
  ) {
    if (!user || !setup) return;
    const engine = engineRef.current;
    if (!engine) return;

    // Preview next candidate strictly through InterviewEngine (no repeats / similarity > 0.55)
    const previewState = interviewEngineReducer(engine, {
      type: 'ADVANCE_TURN',
      turnIndex: nextIdx,
      answer: lastAnswer,
      usedHint,
      silenceSec: silence,
      explicitSkip,
      seed: Date.now() % 100000,
    });

    const bankQ = previewState.currentQuestion?.question || 'Could you share one achievement you are proud of?';
    const roundMode: 'Friendly' | 'Job' | 'Challenge' =
      interviewTrack === 'daily_life' ? 'Friendly' : interviewTrack === 'job' ? 'Job' : 'Challenge';
    const recentTurns = _currentTurns.slice(-2).map((t) => ({ q: t.questionText, a: t.studentAnswer }));
    const isFinalRoundNext = previewState.currentRound === 'ask_interviewer';

    let aiFollowUp: string | null = null;
    let spokenLine = '';
    let nextEmotion: AvatarEmotion = explicitSkip ? 'pleased' : 'neutral';
    let nextSummary = summary;
    let usedScriptedFallback = false;

    if (!explicitSkip && !previewState.lastReaction) {
      const pre = preClassifyInterviewAnswer({
        question: currentQuestion,
        studentAnswer: lastAnswer,
        level: user.level,
        nextBankQuestion: bankQ,
        summary,
      });
      if (pre) {
        setLastClassification({
          category: pre.category,
          evidence: pre.evidence_from_answer,
          score: pre.score,
          needsRetry: false,
        });
        nextSummary = pre.summaryUpdate || summary;
        nextEmotion = pre.emotion || 'neutral';
        if (pre.next_action === 'clarify' || pre.next_action === 'redirect') {
          aiFollowUp = currentQuestion;
          spokenLine = pre.reply;
        } else {
          spokenLine = pre.reply;
        }
      } else if (!isFinalRoundNext) {
        // Show occasional note-taking while thinking of the next follow-up
        setActivity(nextIdx % 2 === 0 ? 'writing' : 'thinking');
        const allowFollowUp = !engine.isFollowUpTurn && nextIdx % 2 === 1;
        const turnResult = await AIService.nextTurn({
          level: user.level,
          goal: user.goal,
          topicType: setup.topicType,
          questionIndex: nextIdx,
          limit: setup.questionLimit,
          allowFollowUp,
          difficulty: previewState.currentQuestion?.difficulty || 2,
          summary,
          studentAnswer: lastAnswer,
          nextBankQuestion: bankQ,
          currentQuestion,
          askedQuestions: engine.askedTexts.slice(-6),
          roundMode,
          recentTurns,
        });

        setLastClassification({
          category: turnResult.category,
          evidence: turnResult.evidence_from_answer,
          score: turnResult.score,
          needsRetry: false,
        });
        nextSummary = turnResult.summaryUpdate || summary;
        nextEmotion = turnResult.emotion || 'neutral';

        if (turnResult.source === 'provider' && turnResult.spokenText) {
          // Guard against premature goodbye before the end of the interview
          const cleaned = turnResult.spokenText
            .replace(/\b(goodbye|bye for now|see you soon|that concludes our interview|nice meeting you)\b[.!]?/gi, '')
            .trim();
          if (cleaned) {
            spokenLine = cleaned;
            aiFollowUp = turnResult.questionOnly || null;
          }
          setScriptedTurnBadge(false);
        } else {
          usedScriptedFallback = true;
          setScriptedTurnBadge(true);
          const kwFollowUp = allowFollowUp
            ? generateAnswerAwareFollowUp(lastAnswer, currentQuestion, interviewTrack)
            : null;
          if (kwFollowUp) {
            aiFollowUp = kwFollowUp;
            spokenLine = 'Thanks for sharing that.';
            nextEmotion = 'interested';
          } else {
            spokenLine = '';
          }
        }
      }
    }

    // Commit final transition through the single pure reducer
    const committed = interviewEngineReducer(engine, {
      type: 'ADVANCE_TURN',
      turnIndex: nextIdx,
      answer: lastAnswer,
      usedHint,
      silenceSec: silence,
      explicitSkip,
      aiFollowUp,
      seed: Date.now() % 100000,
    });
    engineRef.current = committed;
    recordSessionQuestionHistory(committed.sessionId, committed.askedTexts, 5);
    if (committed.currentQuestion) {
      void DataService.recordInterviewSeen({
        track: interviewTrack,
        sessionId: committed.sessionId,
        questions: [{ id: committed.currentQuestion.id, text: committed.currentQuestion.question }],
      }).catch(() => {});
    }

    setCurrentRound(committed.currentRound || 'core');
    setPictureScene(committed.pictureScene);
    setRoleplayBrief(committed.roleplayBrief || '');
    setThinkSecLeft(0);

    const nextResumeQ =
      !explicitSkip &&
      committed.currentRound !== 'picture' &&
      committed.currentRound !== 'roleplay' &&
      committed.currentRound !== 'ask_interviewer' &&
      !aiFollowUp &&
      resumeQueueRef.current.length > 0
        ? resumeQueueRef.current.shift()!
        : null;
    const finalQ = nextResumeQ || committed.currentQuestion?.question || bankQ;

    setQIndex(nextIdx);
    setSummary(nextSummary);
    setCurrentQuestion(finalQ);
    turnStartRef.current = Date.now();

    let finalSpoken = '';
    if (committed.lastReaction) {
      finalSpoken = `${committed.lastReaction} ${finalQ}`;
    } else if (spokenLine && !usedScriptedFallback && spokenLine.includes('?')) {
      finalSpoken = spokenLine;
    } else if (spokenLine) {
      finalSpoken = `${spokenLine} ${finalQ}`;
    } else {
      finalSpoken = `${pickTransition(nextIdx)} ${finalQ}`;
    }
    speakLine(finalSpoken, nextEmotion);
  }

  // Thinking Timer countdown effect
  useEffect(() => {
    if (thinkSecLeft <= 0) return;
    const id = window.setInterval(() => {
      setThinkSecLeft((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [thinkSecLeft]);

  function startThinkingTimer() {
    if (thinkSecLeft > 0) {
      setThinkSecLeft(0);
      return;
    }
    KokoroTtsService.stop();
    SpeechService.stopSpeaking();
    setThinkSecLeft(thinkDuration);
  }

  function handleSkipQuestion() {
    KokoroTtsService.stop();
    SpeechService.stopSpeaking();
    SpeechService.stopListening();
    setMicActive(false);
    setTranscript('');
    setInterim('');
    void submitAnswer('I am not sure', false, true);
  }

  async function handleHint() {
    if (hintLoading || !currentQuestion) return;
    setHintLoading(true);
    setUsedHintThisTurn(true);
    const text = await AIService.getHint(currentQuestion, user?.level);
    setHintText(text);
    setHintLoading(false);
  }

  async function handleSubmitSafetyReport() {
    if (reportSubmitting) return;
    setReportSubmitting(true);
    try {
      await DataService.submitSafetyReport({
        context: 'interview-live',
        messageText: spokenSubtitle || currentQuestion,
        reason: 'flagged_by_learner',
      });
      pushToast('Thank you! We saved your report so our team can review it.', 'success');
    } catch {
      pushToast('Could not send the report right now. Please try again later.', 'warning');
    } finally {
      setReportSubmitting(false);
      setShowReportConfirm(false);
    }
  }

  useKeyboardShortcuts(
    [
      { key: ' ', handler: () => (micActive ? stopMicAndSubmit() : startMic()) },
      { key: 'r', handler: () => speakLine(currentQuestion, 'neutral') },
      { key: 's', handler: () => speakLine(currentQuestion, 'neutral', undefined, true) },
      { key: 't', handler: () => setTypedOpen((v) => !v) },
      { key: 'h', handler: () => void handleHint() },
      { key: 'n', handler: () => handleSkipQuestion() },
      { key: 'Escape', handler: () => setShowEndConfirm(true) },
    ],
    Boolean(setup && user && !showResumeIntro && !showEndConfirm && !showMicCheck && !showReportConfirm)
  );

  if (!setup || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center">
        <div>
          <p className="mb-4 text-slate-600 dark:text-slate-300">No active interview configured.</p>
          <button onClick={() => setRoute('interview')} className="px-6 py-3 rounded-2xl bg-indigo-600 text-white font-bold">
            Go to Setup
          </button>
        </div>
      </div>
    );
  }

  if (showResumeIntro) {
    return (
      <ResumeIntro
        defaultFirstName={user.displayName}
        track={interviewTrack}
        judgeId={judgeId}
        reducedMotion={reducedMotion}
        onComplete={(resumeData) => {
          setCandidateResume(resumeData);
          setShowResumeIntro(false);
        }}
      />
    );
  }

  const subtitleWords = (spokenSubtitle || currentQuestion || '').trim().split(/\s+/).filter(Boolean);
  const visibleSubtitle = subtitleWords.slice(0, revealedWordCount).join(' ');
  const progressPct =
    setup.questionLimit !== null
      ? Math.min(100, Math.round(((qIndex + 1) / setup.questionLimit) * 100))
      : Math.min(100, (qIndex + 1) * 10);

  return (
    <div className="fixed inset-0 z-50 h-[100dvh] bg-[#0B0E14] flex flex-col overflow-hidden">
      {/* Layer 1: Top bar (compact on landscape phone, respects safe-area top) */}
      <div className="relative z-40 shrink-0 safe-pt bg-slate-950/90">
        <div className="w-full h-[3px] bg-white/10">
          <div
            className="h-full bg-gradient-to-r from-amber-400 via-amber-300 to-teal-300 transition-all duration-700"
            style={{ width: `${progressPct}%` }}
            aria-hidden="true"
          />
        </div>
        <div className="iv-topbar-inner">
          <span className="mr-auto font-mono-num text-[11px] text-white/45 tracking-wide">
            {formatDuration(elapsedSec)}
          </span>
          <button
            type="button"
            onClick={() => setCaptionsOn((v) => !v)}
            aria-label={captionsOn ? 'Hide subtitles' : 'Show subtitles'}
            title={captionsOn ? 'Turn captions off' : 'Turn captions on'}
            className="iv-topbar-btn inline-flex items-center gap-1 px-2.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/12 text-[11px] font-semibold text-white/85 transition-colors cursor-pointer"
          >
            {captionsOn ? <Captions className="w-3.5 h-3.5 text-amber-300" /> : <CaptionsOff className="w-3.5 h-3.5 text-slate-400" />}
            <span className="hidden sm:inline">{captionsOn ? 'CC On' : 'CC Off'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowReportConfirm(true)}
            aria-label="Report reply"
            title="Report reply"
            className="iv-topbar-btn inline-flex items-center gap-1 px-2.5 rounded-lg bg-white/5 hover:bg-rose-900/50 border border-white/12 text-[11px] font-semibold text-rose-200 transition-colors cursor-pointer"
          >
            <Flag className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Report</span>
          </button>
          <button
            type="button"
            onClick={() => setShowMicCheck(true)}
            aria-label="Open voice clarity check"
            title="Voice Clarity Check"
            className="iv-topbar-btn inline-flex items-center gap-1 px-2.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/12 text-[11px] font-semibold text-teal-200 transition-colors cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Mic</span>
          </button>
        </div>
      </div>

      {/* Layer 2: Edge-to-edge 2D Illustrated Office Stage (separate compositions per viewport) */}
      <main className="relative flex-1 min-h-0 w-full overflow-hidden">
        <IllustratedOffice
          judgeId={judgeId}
          activity={activity}
          emotion={emotion}
          viseme={viseme}
          reducedMotion={reducedMotion}
          lookingAtFile={lookingAtFile}
          className="w-full h-full"
        />

        {/* Subtle picture round visual cue (round name stays internal) */}
        {currentRound === 'picture' && pictureScene && (
          <div className="absolute top-3 left-3 z-20 rounded-2xl overflow-hidden border border-white/20 shadow-2xl bg-black/50 backdrop-blur-sm p-1">
            <InterviewPictureCard scene={pictureScene} className="w-40 sm:w-56 h-24 sm:h-32" />
          </div>
        )}

        {/* Thinking timer pill only while actively counting down */}
        {thinkSecLeft > 0 && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-slate-950/75 border border-sky-400/50 text-sky-200 font-mono-num text-xs font-bold shadow-lg">
            {thinkSecLeft}s
          </div>
        )}

        {/* Candidate camera corner tile — local preview only, never recorded or uploaded */}
        {setup.cameraEnabled && (
          <div className="absolute top-3 right-3 z-20 w-24 sm:w-36 aspect-video rounded-xl overflow-hidden border-2 border-amber-300/60 shadow-xl bg-slate-900">
            <video
              ref={(el) => {
                videoRef.current = el;
                if (el && localStream && el.srcObject !== localStream) {
                  el.srcObject = localStream;
                  void el.play().catch(() => {});
                }
              }}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover -scale-x-100"
            />
            <span className="absolute bottom-1 left-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/70 text-[9px] font-semibold text-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Private
            </span>
          </div>
        )}

        {/* Quiet bottom-left notices (Preparing voice / Backup voice / Scripted) — never covers the interviewer's face */}
        {(voicePreparing || voiceNotice || voiceMode === 'browser' || scriptedTurnBadge) && (
          <div className="absolute bottom-3 left-3 z-30 flex flex-wrap items-center gap-1.5 max-w-xs">
            {voicePreparing && (
              <div className="rounded-xl bg-slate-950/90 border border-sky-400/50 px-3 py-1.5 text-[11px] text-sky-100 shadow-lg flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" aria-hidden="true" />
                <span>Preparing voice...</span>
              </div>
            )}
            {!voicePreparing && (voiceNotice || voiceMode === 'browser') && (
              <div className="rounded-xl bg-slate-950/90 border border-amber-400/40 px-3 py-1.5 text-[11px] text-amber-100 shadow-lg flex items-center gap-2">
                <span>Backup voice</span>
                {(voiceNotice?.reason === 'error' || voiceNotice?.reason === 'timeout') && (
                  <button
                    type="button"
                    onClick={() => {
                      SpeechService.unlockAudio();
                      setVoiceNotice(null);
                      speakLine(currentQuestion, 'neutral');
                    }}
                    className="px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 font-bold cursor-pointer shrink-0"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}
            {scriptedTurnBadge && (
              <div className="rounded-xl bg-slate-950/90 border border-white/20 px-2.5 py-1.5 text-[11px] text-slate-200 shadow-lg">
                Scripted
              </div>
            )}
          </div>
        )}
      </main>

      {/* Layer 3a: Single caption only (no duplicate yellow line) */}
      {(currentRound === 'roleplay' && roleplayBrief) ||
      hintText ||
      silenceSec >= 8 ||
      (captionsOn && visibleSubtitle) ||
      (micActive && (transcript || interim)) ? (
        <div className="iv-captions-box relative z-20 shrink-0 bg-slate-950/95 border-t border-white/10 flex flex-col items-center gap-1 overflow-y-auto overscroll-contain">
          {currentRound === 'roleplay' && roleplayBrief && (
            <p className="text-[11px] font-medium text-amber-100/90 max-w-2xl text-center">
              {roleplayBrief}
            </p>
          )}
          {(hintText || silenceSec >= 8) && !visibleSubtitle && (
            <p className="text-xs text-amber-200 max-w-2xl text-center">
              {hintText ? `Hint: ${hintText}` : 'Take your time — answer whenever you are ready.'}
            </p>
          )}
          {hintText && visibleSubtitle && (
            <p className="text-xs text-amber-200 max-w-2xl text-center">
              Hint: {hintText}
            </p>
          )}
          {captionsOn && visibleSubtitle && (
            <p
              aria-live="polite"
              className="iv-captions-text max-w-3xl text-center font-semibold text-white tracking-tight"
            >
              {visibleSubtitle}
            </p>
          )}
          {micActive && (transcript || interim) && (
            <div className="inline-flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm text-emerald-200">
              <span>
                {transcript} <span className="opacity-70">{interim}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  clearAutoSubmitTimer();
                  setTypedDraft(`${transcript} ${interim}`.trim());
                  setTypedOpen(true);
                }}
                className="text-[11px] font-bold underline text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                Edit
              </button>
            </div>
          )}
        </div>
      ) : null}

      {/* Layer 3b: Simple Controls — Speak (auto-stops), Type, Repeat, More (Slow, Hint, Skip, Timer, Compare), End */}
      <footer className="iv-footer-bar relative z-30 shrink-0 px-2 sm:px-4 pt-1.5 pb-1.5 safe-pb bg-slate-950 border-t border-white/10 opacity-100">
        {moreOpen && (
          <div
            role="menu"
            aria-label="More interview controls"
            className="absolute bottom-full right-3 mb-2 z-50 w-48 rounded-2xl bg-slate-900 border border-white/15 shadow-2xl p-1.5 flex flex-col gap-1"
          >
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                speakLine(currentQuestion, 'neutral', undefined, true);
              }}
              className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-sky-200 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Turtle className="w-4 h-4 shrink-0" />
              <span>Slow (0.78×)</span>
            </button>
            <button
              type="button"
              disabled={hintLoading}
              onClick={() => {
                setMoreOpen(false);
                void handleHint();
              }}
              className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-amber-200 hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Lightbulb className="w-4 h-4 shrink-0" />
              <span>{hintLoading ? 'Loading...' : 'Hint'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                handleSkipQuestion();
              }}
              className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-sky-200 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <SkipForward className="w-4 h-4 shrink-0" />
              <span>Skip</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                startThinkingTimer();
              }}
              className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-teal-200 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Timer className="w-4 h-4 shrink-0" />
              <span>{thinkSecLeft > 0 ? `Stop timer (${thinkSecLeft}s)` : `Timer (${thinkDuration}s)`}</span>
            </button>
            {previousAttempt && latestAttempt && (
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  setShowCompare(true);
                }}
                className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold text-emerald-200 hover:bg-white/10 transition-colors cursor-pointer"
              >
                <GitCompareArrows className="w-4 h-4 shrink-0" />
                <span>Compare</span>
              </button>
            )}
          </div>
        )}

        <div className="iv-controls-wrap">
          <div className="iv-speak-slot">
            <button
              onClick={() => (micActive ? stopMicAndSubmit() : startMic())}
              disabled={isAnanya && !micActive && (ananyaSpeaking || activity === 'speaking')}
              aria-label={micActive ? 'Done speaking' : 'Speak answer'}
              title={
                isAnanya && (ananyaSpeaking || activity === 'speaking')
                  ? 'Please wait while Ananya finishes speaking'
                  : 'Speak / Stop (Space)'
              }
              className={`iv-speak-btn relative flex items-center justify-center gap-2 rounded-xl font-bold text-sm sm:text-base transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                micActive
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-slate-950 shadow-lg shadow-emerald-500/35'
                  : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg'
              }`}
            >
              {micActive ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              <span>{micActive ? 'Done' : isAnanya && (ananyaSpeaking || activity === 'speaking') ? 'Speaking…' : 'Speak'}</span>
              {micActive && (
                <span className="w-8 h-1.5 rounded-full bg-slate-950/25 overflow-hidden ml-0.5" aria-hidden="true">
                  <span
                    className="block h-full rounded-full bg-slate-950 transition-all duration-75"
                    style={{ width: `${Math.max(12, Math.round(micLevel * 100))}%` }}
                  />
                </span>
              )}
            </button>
          </div>

          <div className="iv-actions-row">
            <button
              onClick={() => {
                setMoreOpen(false);
                setTypedOpen((v) => !v);
              }}
              aria-label="Type answer"
              title="Type (T)"
              className="iv-action-btn iv-order-1 flex items-center gap-1.5 rounded-xl bg-white/8 hover:bg-white/15 text-white/90 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Keyboard className="w-4 h-4 shrink-0" />
              <span className="iv-action-label">Type</span>
            </button>

            <button
              onClick={() => {
                SpeechService.unlockAudio();
                setMoreOpen(false);
                speakLine(currentQuestion, 'neutral');
              }}
              aria-label="Repeat question"
              title="Repeat (R)"
              className="iv-action-btn iv-order-1 flex items-center gap-1.5 rounded-xl bg-white/8 hover:bg-white/15 text-white/90 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span className="iv-action-label">Repeat</span>
            </button>

            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              aria-label="More controls"
              aria-expanded={moreOpen}
              title="More"
              className={`iv-action-btn iv-order-3 flex items-center gap-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                moreOpen ? 'bg-white/25 text-white' : 'bg-white/8 hover:bg-white/15 text-white/90'
              }`}
            >
              <MoreHorizontal className="w-4 h-4 shrink-0" />
              <span className="iv-action-label">More</span>
            </button>

            <button
              onClick={() => {
                setMoreOpen(false);
                setShowEndConfirm(true);
              }}
              aria-label="End interview"
              title="End (Esc)"
              className="iv-action-btn iv-order-3 flex items-center gap-1.5 rounded-xl bg-rose-700 hover:bg-rose-600 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <PhoneOff className="w-4 h-4 shrink-0" />
              <span className="iv-action-label">End</span>
            </button>
          </div>
        </div>
        <span className="sr-only">{micPeak ? 'peak' : ''}</span>
      </footer>

      {/* Compare With Last Attempt Modal */}
      {showCompare && previousAttempt && latestAttempt && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Compare attempts">
          <div className="bg-white dark:bg-slate-900 max-w-lg w-full rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg">Compare With Last Attempt</h2>
              <button
                type="button"
                onClick={() => setShowCompare(false)}
                aria-label="Close comparison"
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-2 text-xs font-bold">
              <span className="text-slate-500">Thinking timer preset:</span>
              {([15, 30] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setThinkDuration(sec)}
                  className={`px-2.5 py-1 rounded-lg ${thinkDuration === sec ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600'}`}
                >
                  {sec}s
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 space-y-1.5">
                <p className="text-[11px] font-black uppercase text-slate-500">Last Attempt</p>
                <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{previousAttempt.text}</p>
                <p className="text-[11px] font-mono-num font-bold text-slate-500">
                  {previousAttempt.wordCount} words · {previousAttempt.fillers} fillers
                </p>
              </div>
              <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3 space-y-1.5">
                <p className="text-[11px] font-black uppercase text-emerald-700 dark:text-emerald-300">Latest Attempt</p>
                <p className="text-xs text-slate-800 dark:text-emerald-100 leading-relaxed">{latestAttempt.text}</p>
                <p className="text-[11px] font-mono-num font-bold text-emerald-700 dark:text-emerald-300">
                  {latestAttempt.wordCount} words · {latestAttempt.fillers} fillers
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowCompare(false)}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm"
            >
              Back to Interview
            </button>
          </div>
        </div>
      )}

      {/* Safety Report Confirmation Modal */}
      {showReportConfirm && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Report reply">
          <div className="bg-white dark:bg-slate-900 max-w-sm w-full rounded-3xl p-6 text-center shadow-2xl space-y-4">
            <h2 className="font-display font-bold text-xl">Report this reply?</h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              If a question felt confusing, unkind, or unsafe, let us know. We will save it for review.
            </p>
            <div className="flex gap-2.5">
              <button
                onClick={() => setShowReportConfirm(false)}
                className="flex-1 min-h-[48px] rounded-2xl border border-slate-200 dark:border-slate-700 font-semibold text-sm"
              >
                Cancel
              </button>
              <button
                disabled={reportSubmitting}
                onClick={() => void handleSubmitSafetyReport()}
                className="flex-1 min-h-[48px] rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm"
              >
                {reportSubmitting ? 'Sending...' : 'Send report'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* End Interview Confirmation Modal */}
      {showEndConfirm && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Confirm end interview">
          <div className="bg-white dark:bg-slate-900 max-w-sm w-full rounded-3xl p-6 text-center shadow-2xl">
            <h2 className="font-display font-bold text-xl mb-2">End this interview?</h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm mb-5">
              We will save your completed answers and prepare your feedback report right away.
            </p>
            <div className="flex gap-2.5">
              <button
                onClick={() => setShowEndConfirm(false)}
                className="flex-1 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 font-semibold text-sm"
              >
                Keep Going
              </button>
              <button
                onClick={() => {
                  setShowEndConfirm(false);
                  void finishInterview(turnsRef.current);
                }}
                className="flex-1 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm"
              >
                End & Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Typed Answer Drawer */}
      {typedOpen && (
        <div className="absolute inset-x-4 bottom-24 z-40 max-w-2xl mx-auto bg-slate-950/92 backdrop-blur-md border border-white/20 rounded-2xl p-4 shadow-2xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-amber-200">Type your formal answer</span>
            <button onClick={() => setTypedOpen(false)} className="text-white/60 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex gap-2">
            <textarea
              rows={2}
              value={typedDraft}
              onChange={(e) => setTypedDraft(e.target.value)}
              placeholder="Write your reply here..."
              className="flex-1 rounded-xl bg-white/10 text-white placeholder:text-white/40 px-3 py-2 text-sm border border-white/15 focus:outline-none focus:border-amber-300 resize-none"
            />
            <button
              disabled={!typedDraft.trim()}
              onClick={() => void submitAnswer(typedDraft.trim(), true)}
              className="px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-600 text-slate-950 font-bold flex items-center justify-center"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Unlimited Mode 10-question Check-in */}
      {showContinueModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 max-w-sm w-full rounded-3xl p-7 text-center shadow-2xl">
            <h2 className="font-display font-bold text-2xl mb-2">10 questions complete!</h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm mb-6">
              You are doing wonderfully. Would you like to continue for another round or view your report?
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => {
                  setShowContinueModal(false);
                  void askNextQuestion(qIndex, 'Ready to continue.', turns);
                }}
                className="w-full py-3 rounded-2xl bg-indigo-600 text-white font-bold"
              >
                Continue Interview
              </button>
              <button
                onClick={() => {
                  setShowContinueModal(false);
                  void finishInterview(turns);
                }}
                className="w-full py-3 rounded-2xl border border-slate-200 dark:border-slate-700 font-semibold"
              >
                Finish & See Report
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Voice Clarity Check Modal */}
      {showMicCheck && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Voice clarity check"
        >
          <div className="bg-white dark:bg-slate-900 max-w-md w-full rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg">Voice Clarity Check</h2>
              <button
                type="button"
                onClick={() => setShowMicCheck(false)}
                aria-label="Close voice clarity check"
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <VoiceClarityCheck compact />
            <button
              type="button"
              onClick={() => setShowMicCheck(false)}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm"
            >
              Return to Room
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
