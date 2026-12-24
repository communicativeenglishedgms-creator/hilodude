import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Flag,
  Lightbulb,
  Keyboard,
  Mic,
  MicOff,
  PhoneOff,
  RotateCcw,
  Send,
  SkipForward,
  Sliders,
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
import { WaitingHallScene } from '@/src/components/InterviewRoom/WaitingHallScene';
import {
  createInterviewEngineState,
  interviewEngineReducer,
  loadRecentQuestionHistory,
  recordSessionQuestionHistory,
  type InterviewEngineState,
} from '@/src/services/InterviewEngine';
import type { SoundCueType } from '@/src/components/Avatar/GestureScheduler';
import { useAppStore } from '@/src/store/useAppStore';
import { DataService } from '@/src/services/DataService';
import { AIService, getLastAiSource, onAiSourceChange, type AiSourceMode } from '@/src/services/AIService';
import { AmbienceService } from '@/src/services/AmbienceService';
import { SpeechService, isSpeechRecognitionSupported, type VoiceMode } from '@/src/services/SpeechService';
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

function greetingForHour(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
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

  const [showWaitingHall, setShowWaitingHall] = useState<boolean>(!isResuming);
  const [interviewId, setInterviewId] = useState<string | null>(setup?.resumeInterview?.id || null);
  const [turns, setTurns] = useState<InterviewTurnRecord[]>(setup?.resumeInterview?.turns || []);
  const [qIndex, setQIndex] = useState<number>(setup?.resumeInterview?.currentIndex || 0);
  const [currentQuestion, setCurrentQuestion] = useState<string>('');
  const [spokenSubtitle, setSpokenSubtitle] = useState<string>('');
  const [summary, setSummary] = useState<string>(setup?.resumeInterview?.summary || '');
  const [reactionBanner, setReactionBanner] = useState<string>('');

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
  const [voiceMode, setVoiceMode] = useState<VoiceMode>(() => SpeechService.getVoiceMode());
  const [voiceNotice, setVoiceNotice] = useState<{ reason: string; message: string } | null>(() =>
    SpeechService.getLastFallbackNotice()
  );
  const [aiSource, setAiSource] = useState<AiSourceMode>(() => getLastAiSource());
  const [finishing, setFinishing] = useState(false);
  const [cameraNotes] = useState<CameraObservation[]>(setup?.resumeInterview?.cameraNotes || []);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);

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
    const offNotice = SpeechService.onFallbackNotice(setVoiceNotice);
    const offAi = onAiSourceChange(setAiSource);
    return () => {
      offVoice();
      offNotice();
      offAi();
      SpeechService.stopSpeaking();
      SpeechService.stopListening();
    };
  }, []);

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
      setEmotion(nextEmotion);
      setActivity('speaking');
      setSpokenSubtitle(text);
      SpeechService.speak(text, {
        voiceProfileId: judgeId,
        pitch: judge.voicePitch,
        rate: slow ? 0.78 : judge.voiceRate || 1.0,
        preferFemale:
          judgeId === 'judge_female' ||
          judgeId === 'judge_prof' ||
          judgeId === 'judge_meera' ||
          judgeId === 'judge_priya' ||
          judgeId === 'judge_lakshmi',
        onViseme: setViseme,
        onEnd: () => {
          setViseme('closed');
          setActivity('idle');
          onDone?.();
        },
      });
    },
    [judge.voicePitch, judge.voiceRate, judgeId]
  );

  // Initialize structured InterviewEngine & DB row once WaitingHall completes
  useEffect(() => {
    if (!setup || !user || showWaitingHall || startedRef.current) return;
    startedRef.current = true;

    void (async () => {
      const recentHistory = loadRecentQuestionHistory(5);
      const localSessionId = setup.resumeInterview?.id || uid('sess');

      const initialEngine = createInterviewEngineState({
        sessionId: localSessionId,
        level: user.level,
        questionLimit: setup.questionLimit,
        sessionNumber: reports.length,
        recentSessionTexts: recentHistory,
        seed: Date.now() % 100000,
      });
      engineRef.current = initialEngine;

      const openingQ = initialEngine.currentQuestion?.question || 'Please introduce yourself.';
      recordSessionQuestionHistory(localSessionId, initialEngine.askedTexts, 5);

      if (isResuming && setup.resumeInterview) {
        setCurrentQuestion(openingQ);
        speakLine(`Welcome back, ${user.displayName}. Let us continue. ${openingQ}`, 'pleased');
        return;
      }

      try {
        const created = await DataService.createInterview({
          topicType: 'english',
          subject: '',
          judgeId,
          questionLimit: setup.questionLimit,
        });
        setInterviewId(created.id);
      } catch {
        pushToast('Could not sync session start, continuing locally.', 'warning');
      }

      setCurrentQuestion(openingQ);
      const opening = `${greetingForHour()}, ${user.displayName}. Please have a seat. We will begin your English interview now. ${openingQ}`;
      speakLine(opening, 'pleased');
    })();

    return () => {
      SpeechService.stopSpeaking();
      SpeechService.stopListening();
    };
  }, [setup, user, showWaitingHall, isResuming, judgeId, reports.length, speakLine, pushToast]);

  function startMic() {
    SpeechService.stopSpeaking();
    AmbienceService.start();
    setViseme('closed');
    setHintText('');
    if (!isSpeechRecognitionSupported()) {
      setTypedOpen(true);
      pushToast('Voice recognition is unavailable here — please type your answer.', 'info');
      return;
    }
    setTranscript('');
    setInterim('');
    turnStartRef.current = Date.now();
    lastAudioRef.current = Date.now();
    const ok = SpeechService.startListening({
      lang: 'en-IN',
      onTranscript: (finalText, interimText) => {
        setTranscript(finalText);
        setInterim(interimText);
        lastAudioRef.current = Date.now();
      },
      onError: () => {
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
    SpeechService.stopListening();
    setMicActive(false);
    const answer = `${transcript} ${interim}`.trim();
    setTranscript('');
    setInterim('');
    if (!answer) {
      setActivity('idle');
      pushToast('Say a short answer first, or tap Type Answer.', 'info');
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
    const activeId = interviewId || uid('int');
    speakLine('Thank you for your time. That concludes our English interview. Preparing your feedback report now.', 'pleased');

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

    // Show instant report in <1s
    recordWinOutcome(instant.overallScore >= 75, 'English Interview');
    setActiveReport(instant);
    setResumableInterview(null);
    setRoute('report');

    // Run fast single aggregation call (<10s) & save to DB
    const avgTurnScore = finalTurns.filter((t) => t.evalJson).length
      ? Number(
          (
            finalTurns.reduce((a, t) => a + (t.evalJson?.score || 0), 0) /
            finalTurns.filter((t) => t.evalJson).length
          ).toFixed(1)
        )
      : Number((instant.overallScore / 10).toFixed(1));

    const aiSummary = await AIService.finalizeReport({
      level: user.level,
      goal: user.goal,
      avgTurnScore,
      wpm: instant.wpm,
      fillerWords: instant.fillerWords,
      mistakeCount: instant.mistakes.length,
      notes: finalTurns.map((t) => t.evalJson?.note || '').filter(Boolean),
    });

    const finalReport = mergeFinalAI(instant, aiSummary);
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

    // Grounded web coach runs asynchronously after report renders
    void AIService.getWebCoachAdvice(user.goal, user.level, 'english', finalReport.weaknesses).then((wc) => {
      if (!wc.advice) return;
      const withCoach = { ...finalReport, webCoachAdvice: wc.advice, webCoachSources: wc.sources };
      setActiveReport(withCoach);
      void DataService.saveReport(withCoach).catch(() => {});
    });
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
    setUsedHintThisTurn(false);
    setHintText('');
    setTypedDraft('');
    if (!setup.typedMode) setTypedOpen(false);
    setActivity('thinking');

    if (interviewId) {
      void DataService.saveTurn(interviewId, { ...newTurn, totalElapsedSec: elapsedSec }).catch(() => {});
    }

    if (!explicitSkip) {
      void AIService.evalTurn(user.level, currentQuestion, answerText).then((ev) => {
        if (!ev) return;
        setTurns((prev) => prev.map((t) => (t.id === turnId ? { ...t, evalJson: ev } : t)));
        if (interviewId) {
          void DataService.saveTurnEval(turnId, ev).catch(() => {});
        }
      });
    }

    const nextIdx = qIndex + 1;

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
    let aiFollowUp: string | null = null;
    let spokenLead = '';
    let nextEmotion: AvatarEmotion = explicitSkip ? 'pleased' : 'neutral';
    let nextSummary = summary;

    // Only request an AI follow-up when it is NOT a skip/knowledge gap
    if (!explicitSkip && !previewState.lastReaction) {
      const next = await AIService.nextTurn({
        level: user.level,
        goal: user.goal,
        topicType: 'english',
        questionIndex: nextIdx + 1,
        limit: setup.questionLimit,
        allowFollowUp: !engine.isFollowUpTurn && nextIdx % 2 === 1,
        difficulty: previewState.difficulty,
        summary,
        studentAnswer: lastAnswer,
        nextBankQuestion: bankQ,
        askedQuestions: engine.askedTexts,
        interviewerStyle: engine.style,
      });
      nextSummary = next.summaryUpdate || summary;
      nextEmotion = next.emotion || 'neutral';
      if (next.nextAction === 'followup' && next.questionOnly) {
        aiFollowUp = next.questionOnly;
      } else {
        spokenLead = next.reaction || '';
      }
    }

    // Commit final transition through the single pure reducer (idempotency locked by turnId)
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

    const finalQ = committed.currentQuestion?.question || bankQ;
    const reaction = committed.lastReaction || spokenLead;
    if (committed.lastReaction) {
      setReactionBanner(committed.lastReaction);
      window.setTimeout(() => setReactionBanner(''), 4500);
    } else {
      setReactionBanner('');
    }

    setQIndex(nextIdx);
    setSummary(nextSummary);
    setCurrentQuestion(finalQ);
    turnStartRef.current = Date.now();
    const spoken = reaction ? `${reaction} ${finalQ}` : finalQ;
    speakLine(spoken, nextEmotion);
  }

  function handleSkipQuestion() {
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
    Boolean(setup && user && !showWaitingHall && !showEndConfirm && !showMicCheck && !showReportConfirm)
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

  if (showWaitingHall) {
    return (
      <WaitingHallScene
        candidateName={user.displayName}
        reducedMotion={reducedMotion}
        onEnterRoom={() => setShowWaitingHall(false)}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 h-[100dvh] bg-slate-950 flex flex-col overflow-hidden">
      {/* Top bar — compact, safe-area aware, honest voice/coach mode badges */}
      <header className="relative z-30 shrink-0 safe-pt bg-slate-900/95 border-b border-white/10 text-white/95 text-xs sm:text-sm font-medium">
        <div className="flex items-center justify-between gap-2 px-3 sm:px-5 py-1.5 sm:py-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-semibold">
              <span className={`w-2 h-2 rounded-full ${micActive ? 'bg-emerald-400 animate-pulse' : 'bg-amber-300'}`} />
              {setup.questionLimit === null
                ? `Q${qIndex + 1}`
                : `Question ${Math.min(qIndex + 1, setup.questionLimit)} of ${setup.questionLimit}`}
            </span>
            <span className="font-mono-num text-white/65">{formatDuration(elapsedSec)}</span>
            <span
              className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/10 text-teal-200 border border-white/10"
              title="Voice engine currently in use"
            >
              {voiceMode === 'neural' ? 'Neural voice' : 'Browser voice backup'}
            </span>
            <span
              className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/10 text-amber-200 border border-white/10"
              title="Conversation engine currently in use"
            >
              {aiSource === 'provider' ? 'AI coach' : 'Scripted coach'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setShowReportConfirm(true)}
              aria-label="Report reply"
              title="Report reply"
              className="inline-flex items-center gap-1 px-2.5 h-9 rounded-lg bg-white/5 hover:bg-rose-900/50 border border-white/15 text-xs font-semibold text-rose-200 transition-colors"
            >
              <Flag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Report</span>
            </button>
            <button
              type="button"
              onClick={() => setShowMicCheck(true)}
              aria-label="Open voice clarity check"
              title="Voice Clarity Check"
              className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 text-xs font-semibold text-teal-200 transition-colors"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Mic Check</span>
            </button>
          </div>
        </div>
        {setup.questionLimit !== null && (
          <div className="w-full h-1 bg-white/10">
            <div
              className="h-full bg-amber-400 transition-all duration-500"
              style={{ width: `${Math.min(100, Math.round(((qIndex + 1) / setup.questionLimit) * 100))}%` }}
            />
          </div>
        )}
      </header>

      {/* Main 2D Illustrated Office Stage — zero scroll required on laptop & phone */}
      <main className="relative flex-1 min-h-0 flex flex-col items-center justify-center gap-2 sm:gap-2.5 px-2.5 sm:px-5 py-2 overflow-hidden bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950">
        {voiceNotice && voiceMode !== 'neural' && (
          <div className="w-full max-w-3xl shrink-0 rounded-xl bg-amber-950/80 border border-amber-500/40 px-3 py-1.5 text-[11px] sm:text-xs text-amber-100 text-center flex items-center justify-center gap-2">
            <span>{voiceNotice.message}</span>
            <button
              type="button"
              onClick={() => setVoiceNotice(null)}
              className="text-amber-300 font-bold underline shrink-0"
            >
              OK
            </button>
          </div>
        )}

        <div className="relative w-full max-w-4xl flex-1 min-h-0 flex items-center justify-center">
          <IllustratedOffice
            judgeId={judgeId}
            activity={activity}
            emotion={emotion}
            viseme={viseme}
            className="w-full max-h-full aspect-[960/460]"
          />

          {/* Candidate camera corner tile — local preview only, never recorded or uploaded */}
          {setup.cameraEnabled && (
            <div className="absolute top-2.5 right-2.5 z-20 w-20 sm:w-32 aspect-video rounded-xl overflow-hidden border-2 border-amber-300/60 shadow-xl bg-slate-900">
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
        </div>

        {/* Live captions box — compact & scrollable inside itself so controls NEVER move off screen */}
        <div className="w-full max-w-3xl shrink-0 max-h-[24vh] overflow-y-auto rounded-2xl bg-slate-900/90 border border-white/12 px-3.5 sm:px-5 py-2 sm:py-2.5 text-center shadow-lg">
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300/90 mb-0.5">
            {judge.name} · {judge.title}
          </p>
          <p className="text-sm sm:text-base text-white font-medium leading-snug" aria-live="polite">
            {spokenSubtitle || currentQuestion || 'Preparing your first question...'}
          </p>
          {(reactionBanner || hintText || silenceSec >= 8) && (
            <p className="mt-1.5 text-xs text-amber-200 font-medium">
              {reactionBanner
                ? reactionBanner
                : hintText
                  ? `Hint: ${hintText}`
                  : 'Take your time — answer whenever you are ready.'}
            </p>
          )}
          {micActive && (transcript || interim) && (
            <p className="mt-1.5 text-xs sm:text-sm text-emerald-200 border-t border-white/10 pt-1.5">
              You: {transcript} <span className="opacity-70">{interim}</span>
            </p>
          )}
        </div>
      </main>

      {/* Bottom controls — ALWAYS visible without scrolling on laptop & phone, safe-area aware, ≥48px targets */}
      <footer className="relative z-30 shrink-0 px-2 sm:px-4 pt-2 safe-pb bg-slate-950 border-t border-white/10">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
          <button
            onClick={() => speakLine(currentQuestion, 'neutral')}
            aria-label="Repeat question"
            title="Repeat (R)"
            className="min-h-[48px] flex items-center gap-1.5 px-3 rounded-xl bg-white/8 hover:bg-white/15 text-white/90 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden sm:inline">Repeat</span>
          </button>

          <button
            onClick={() => speakLine(currentQuestion, 'neutral', undefined, true)}
            aria-label="Speak question slowly"
            title="Slow 0.78× (S)"
            className="min-h-[48px] flex items-center gap-1.5 px-3 rounded-xl bg-white/8 hover:bg-white/15 text-sky-200 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Turtle className="w-4 h-4" />
            <span className="hidden sm:inline">Slow</span>
          </button>

          <button
            onClick={() => (micActive ? stopMicAndSubmit() : startMic())}
            aria-label={micActive ? 'Done speaking' : 'Speak answer'}
            title="Speak / Stop (Space)"
            className={`min-h-[48px] relative flex items-center justify-center gap-2 px-5 sm:px-7 rounded-xl font-bold text-sm sm:text-base transition-all whitespace-nowrap shrink-0 ${
              micActive
                ? 'bg-emerald-500 hover:bg-emerald-600 text-slate-950 shadow-lg shadow-emerald-500/35'
                : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg'
            }`}
          >
            {micActive ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            <span>{micActive ? 'Done' : 'Speak'}</span>
            {micActive && (
              <span className="w-8 h-1.5 rounded-full bg-slate-950/25 overflow-hidden ml-0.5" aria-hidden="true">
                <span
                  className="block h-full rounded-full bg-slate-950 transition-all duration-75"
                  style={{ width: `${Math.max(12, Math.round(micLevel * 100))}%` }}
                />
              </span>
            )}
          </button>

          <button
            onClick={() => setTypedOpen((v) => !v)}
            aria-label="Type answer"
            title="Type (T)"
            className="min-h-[48px] flex items-center gap-1.5 px-3 rounded-xl bg-white/8 hover:bg-white/15 text-white/90 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Keyboard className="w-4 h-4" />
            <span className="hidden sm:inline">Type</span>
          </button>

          <button
            onClick={() => void handleHint()}
            disabled={hintLoading}
            aria-label="Hint"
            title="Hint (H)"
            className="min-h-[48px] flex items-center gap-1.5 px-3 rounded-xl bg-white/8 hover:bg-white/15 text-amber-200 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Lightbulb className="w-4 h-4" />
            <span className="hidden sm:inline">{hintLoading ? '...' : 'Hint'}</span>
          </button>

          <button
            onClick={handleSkipQuestion}
            aria-label="Skip question"
            title="Skip (N)"
            className="min-h-[48px] flex items-center gap-1.5 px-3 rounded-xl bg-white/8 hover:bg-white/15 text-sky-200 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <SkipForward className="w-4 h-4" />
            <span className="hidden sm:inline">Skip</span>
          </button>

          <button
            onClick={() => setShowEndConfirm(true)}
            aria-label="End interview"
            title="End (Esc)"
            className="min-h-[48px] flex items-center gap-1.5 px-3.5 rounded-xl bg-rose-700 hover:bg-rose-600 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <PhoneOff className="w-4 h-4" />
            <span className="hidden sm:inline">End</span>
          </button>
        </div>
        <span className="sr-only">{micPeak ? 'peak' : ''}</span>
      </footer>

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
