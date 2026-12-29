import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Keyboard,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { InterviewTurnRecord, Report } from '@/src/types';
import {
  findTopicById,
  getAnimalById,
  pickCastLine,
  type InterviewState,
  type MouthBeakShape,
} from '@/src/constants/animalCast';
import { pickKeywordFollowUp } from '@/src/constants/keywordFollowUps';
import { AnimalInterviewScene } from '@/src/components/Interview/AnimalInterviewScene';
import { OfficeDoorTransition } from '@/src/components/Interview/OfficeDoorTransition';
import { KokoroTtsService } from '@/src/services/KokoroTtsService';
import { isSpeechRecognitionSupported, SpeechService } from '@/src/services/SpeechService';
import { AIService } from '@/src/services/AIService';
import { DataService } from '@/src/services/DataService';
import { buildInstantReport, mergeFinalAI } from '@/src/services/ScoringService';
import { useAppStore } from '@/src/store/useAppStore';
import { calcWpm, detectFillers, formatDuration, uid } from '@/src/utils/helpers';

type VoiceSource = 'kokoro' | 'browser' | 'silent';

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

  const animal = useMemo(
    () => getAnimalById(activeSetup?.animalId || activeSetup?.judgeId || resumableInterview?.judgeId),
    [activeSetup?.animalId, activeSetup?.judgeId, resumableInterview?.judgeId]
  );
  const topic = useMemo(() => findTopicById(activeSetup?.topicId), [activeSetup?.topicId]);
  const questionLimit = activeSetup?.questionLimit || 5;
  const allowMic = !activeSetup?.typedMode;

  const [doorOpen, setDoorOpen] = useState(false);
  const [stageState, setStageState] = useState<InterviewState>('idle');
  const [mouthShape, setMouthShape] = useState<MouthBeakShape>('closed');
  const [voiceSource, setVoiceSource] = useState<VoiceSource>('kokoro');
  const [muted, setMuted] = useState(false);
  const [caption, setCaption] = useState(() => `Stepping into ${animal.officeName}…`);
  const [replySourceNote, setReplySourceNote] = useState<string>('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [fadeOut, setFadeOut] = useState(false);

  // Conversation state
  const [turns, setTurns] = useState<InterviewTurnRecord[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [askedCount, setAskedCount] = useState(0);
  const [isBusy, setIsBusy] = useState(true); // Locks mic & double-submit while character speaks/thinks
  const [isFinishing, setIsFinishing] = useState(false);

  // Input state
  const [composerOpen, setComposerOpen] = useState(Boolean(activeSetup?.typedMode));
  const [draft, setDraft] = useState('');
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [micNote, setMicNote] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Stable refs for callbacks, double-tap guard & cleanup
  const mountedRef = useRef(true);
  const startedRef = useRef(false);
  const submittingRef = useRef(false);
  const finishingRef = useRef(false);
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

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    turnsRef.current = turns;
  }, [turns]);

  useEffect(() => {
    currentQuestionRef.current = currentQuestion;
  }, [currentQuestion]);

  // Redirect gently if navigated here directly without setup
  useEffect(() => {
    if (!activeSetup && !resumableInterview) {
      setRoute('interview');
    }
  }, [activeSetup, resumableInterview, setRoute]);

  // Elapsed timer (pauses cleanly when tab is hidden)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Subscribe to live 6-shape audio-driven mouth/beak output from Kokoro's AnalyserNode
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
    SpeechService.stopListening();
    if (mountedRef.current) {
      setListening(false);
      setInterimText('');
    }
  }, []);

  // Pause active mic if tab becomes hidden
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        stopMicImmediately();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [stopMicImmediately]);

  // Full cleanup on exit (stop audio, mic, timers)
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopBrowserMouthPulse();
      KokoroTtsService.stop();
      SpeechService.stopSpeaking();
      SpeechService.stopListening();
    };
  }, [stopBrowserMouthPulse]);

  /**
   * Speaks using the chosen animal's verified Kokoro voice and speaking speed.
   * Stops mic strictly BEFORE speaking. Falls back to labelled Browser voice on weak devices or failure.
   */
  const speakLine = useCallback(
    async (text: string, stateDuring: InterviewState = 'speaking'): Promise<void> => {
      stopMicImmediately();
      if (!mountedRef.current || !text.trim()) return;
      setCaption(text);
      setStageState(stateDuring);

      if (mutedRef.current) {
        setVoiceSource('silent');
        await new Promise((r) => window.setTimeout(r, Math.min(2000, Math.max(850, text.length * 14))));
        if (mountedRef.current) setMouthShape('closed');
        return;
      }

      let kokoroDone = false;
      const spokeKokoro = await KokoroTtsService.speak(text, {
        voice: animal.kokoroVoice,
        speed: animal.speakingSpeed,
        onStart: () => {
          if (mountedRef.current) {
            setVoiceSource('kokoro');
            setStageState(stateDuring);
          }
        },
        onEnd: () => {
          kokoroDone = true;
        },
        onFallback: () => {
          kokoroDone = false;
        },
      });

      if (!mountedRef.current) return;
      if (spokeKokoro || kokoroDone) {
        setMouthShape('closed');
        return;
      }

      // Labelled Browser voice fallback
      setVoiceSource('browser');
      await new Promise<void>((resolve) => {
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          stopBrowserMouthPulse();
          resolve();
        };
        const safety = window.setTimeout(finish, Math.max(4500, text.length * 95));
        setStageState(stateDuring);
        startBrowserMouthPulse();
        SpeechService.speak(text, {
          voiceProfileId: animal.judgeId,
          lang: animal.browserLang,
          rate: animal.browserRate,
          pitch: animal.browserPitch,
          onEnd: () => {
            window.clearTimeout(safety);
            finish();
          },
        });
      });
    },
    [
      animal.browserLang,
      animal.browserPitch,
      animal.browserRate,
      animal.judgeId,
      animal.kokoroVoice,
      animal.speakingSpeed,
      startBrowserMouthPulse,
      stopBrowserMouthPulse,
      stopMicImmediately,
    ]
  );

  const finishInterview = useCallback(
    async (finalTurns: InterviewTurnRecord[]) => {
      if (!user || finishingRef.current) return;
      finishingRef.current = true;
      setIsFinishing(true);
      setIsBusy(true);
      stopMicImmediately();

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
        subject: `${topic.label} · ${animal.name}`,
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
          }, 220);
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
      pushToast,
      reducedMotion,
      reports,
      setRoute,
      speakLine,
      stopMicImmediately,
      topic.label,
      user,
    ]
  );

  // Start greeting + first question once the office door finishes opening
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
            subject: topic.label,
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
        topic.questions[firstIdx % topic.questions.length]?.question ||
        topic.questions[0].question;
      askedQuestionsRef.current = [firstQ];
      setCurrentQuestion(firstQ);
      setAskedCount(firstIdx + 1);
      await speakLine(firstQ, 'speaking');
      if (!mountedRef.current) return;

      setIsBusy(false);
      setStageState('listening');
      answerStartedAtRef.current = Date.now();
    })();
  }, [activeSetup, animal.greetings, animal.judgeId, doorOpen, questionLimit, speakLine, topic, user]);

  function handleSpeakButton() {
    if (isBusy || isFinishing || !allowMic) {
      if (!allowMic) {
        setComposerOpen(true);
        window.setTimeout(() => textareaRef.current?.focus(), 60);
      }
      return;
    }
    if (listening) {
      stopMicImmediately();
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      setMicNote('Speech recognition is unavailable in this browser. Tap Type to answer.');
      setComposerOpen(true);
      window.setTimeout(() => textareaRef.current?.focus(), 60);
      return;
    }
    setMicNote('');
    draftBaseRef.current = draft.trim();
    const started = SpeechService.startListening({
      lang: 'en-IN',
      onTranscript: (finalText, interim) => {
        if (!mountedRef.current) return;
        const combined = [draftBaseRef.current, finalText].filter(Boolean).join(' ').trim();
        setDraft(combined);
        setInterimText(interim);
      },
      onError: (msg) => {
        if (mountedRef.current) {
          setListening(false);
          setMicNote(msg || 'Microphone unavailable or denied. Tap Type to answer instead.');
          setComposerOpen(true);
        }
      },
      onEnd: () => {
        if (mountedRef.current) {
          setListening(false);
          setInterimText('');
        }
      },
    });
    if (started) {
      setListening(true);
      setStageState('listening');
      setComposerOpen(true);
    } else {
      setMicNote('Microphone unavailable. Please tap Type to answer.');
      setComposerOpen(true);
    }
  }

  function handleTypeButton() {
    setComposerOpen((prev) => {
      const next = !prev;
      if (next) {
        window.setTimeout(() => textareaRef.current?.focus(), 60);
      }
      return next;
    });
  }

  async function handleRepeatButton() {
    if (isBusy || isFinishing || !currentQuestionRef.current) return;
    setIsBusy(true);
    await speakLine(currentQuestionRef.current, 'speaking');
    if (!mountedRef.current) return;
    setIsBusy(false);
    setStageState('listening');
  }

  async function submitAnswer(skipped = false) {
    if (isBusy || isFinishing || submittingRef.current || !user) return;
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
      setIsBusy(true);
      setDraft('');
      setInterimText('');
      setStageState('thinking');
      setCaption(`${animal.name} is thinking about your answer…`);

      const turnDuration = Math.max(2, Math.round((Date.now() - answerStartedAtRef.current) / 1000));
      const turnIndex = turnsRef.current.length;
      const newTurn: InterviewTurnRecord = {
        id: uid('turn'),
        turnIndex,
        questionText: currentQuestion,
        studentAnswer: answerText,
        isFollowUp: Boolean(followUpUsedRef.current[turnIndex]),
        usedHint: false,
        typedFallback: !allowMic || !listening,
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
        await finishInterview(updatedTurns);
        return;
      }

      const bankItem = topic.questions[askedCount % topic.questions.length];
      const nextBankQuestion = bankItem?.question || topic.questions[0].question;

      // Single short Gemini call per answer — falls back cleanly to keyword bank on limit/error
      const aiTurn = await AIService.nextTurn({
        level: user.level,
        goal: user.goal,
        topicType: activeSetup?.topicType || 'english',
        questionIndex: askedCount,
        limit: questionLimit,
        allowFollowUp: !skipped && !followUpUsedRef.current[turnIndex],
        difficulty: 2,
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
        setReplySourceNote('Tailored follow-up');
        chosenReaction = aiTurn.reaction || pickCastLine(animal.encouragements, turnIndex);
        chosenQuestion = aiTurn.questionOnly || nextBankQuestion;
        if (aiTurn.nextAction === 'followup') {
          followUpUsedRef.current[turnIndex] = true;
        }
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
          setReplySourceNote(kw.matchedKeyword ? 'Follow-up' : 'Guided question');
        } else {
          chosenReaction = pickCastLine(animal.encouragements, turnIndex);
          chosenQuestion = nextBankQuestion;
          setReplySourceNote('Guided question');
        }
      } else {
        chosenReaction = skipped ? '' : pickCastLine(animal.quickReactions, turnIndex);
        chosenQuestion = nextBankQuestion;
        setReplySourceNote('Guided question');
      }

      if (!skipped && chosenReaction) {
        await speakLine(chosenReaction, isProviderFollowUp ? 'happy' : 'encouraging');
        if (!mountedRef.current) return;
      }

      askedQuestionsRef.current = [...askedQuestionsRef.current, chosenQuestion];
      setCurrentQuestion(chosenQuestion);
      setAskedCount((c) => c + 1);

      await speakLine(
        isProviderFollowUp && aiTurn.spokenText && aiTurn.spokenText !== aiTurn.reaction
          ? aiTurn.spokenText
          : chosenQuestion,
        'speaking'
      );
      if (!mountedRef.current) return;

      setIsBusy(false);
      setStageState('listening');
      answerStartedAtRef.current = Date.now();
    } finally {
      submittingRef.current = false;
    }
  }

  function handleExit() {
    stopMicImmediately();
    stopBrowserMouthPulse();
    KokoroTtsService.stop();
    SpeechService.stopSpeaking();
    setRoute('interview');
  }

  return (
    <div
      className={`h-[100dvh] w-full overflow-hidden overflow-x-clip bg-[#1A130F] text-stone-100 flex flex-col transition-opacity duration-200 ${
        fadeOut ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Animated wooden door opening transition (<1s, skippable) */}
      {!doorOpen && (
        <OfficeDoorTransition
          animalId={animal.id}
          reducedMotion={reducedMotion}
          onDone={() => setDoorOpen(true)}
        />
      )}

      {/* Slim Unclipped Header — fits 320px to 1920px cleanly with zero clipping */}
      <header className="w-full px-2 sm:px-4 h-12 border-b border-stone-800/90 flex items-center justify-between gap-2 shrink-0 bg-[#1A130F]/95 z-10 min-w-0">
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={handleExit}
            aria-label="Leave interview"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg hover:bg-stone-800 text-xs font-semibold text-stone-300 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Leave</span>
          </button>
          <div className="min-w-0 flex-1">
            <p className="font-display font-bold text-xs sm:text-sm truncate leading-tight">
              {animal.name} · {topic.label}
            </p>
            <p className="text-[10px] sm:text-[11px] text-stone-400 tabular-nums truncate leading-tight">
              Q {Math.min(askedCount || 1, questionLimit)}/{questionLimit} · {formatDuration(elapsedSec)}
              {voiceSource === 'browser' && !muted ? ' · Browser voice' : ''}
              {muted ? ' · Muted' : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            const next = !muted;
            setMuted(next);
            if (next) {
              KokoroTtsService.stop();
              SpeechService.stopSpeaking();
              stopBrowserMouthPulse();
            }
          }}
          aria-label={muted ? `Unmute ${animal.name}` : `Mute ${animal.name}`}
          className="p-2 rounded-lg border border-stone-700 text-stone-300 hover:bg-stone-800 cursor-pointer shrink-0"
        >
          {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </header>

      {/* Full-Bleed Live Office Stage — zero side bars, zero face/desk cropping */}
      <main className="relative flex-1 min-h-[160px] w-full overflow-hidden">
        <AnimalInterviewScene
          animalId={animal.id}
          state={stageState}
          mouthShape={mouthShape}
          reducedMotion={reducedMotion}
        />
      </main>

      {/* Always-Visible Captions Strip + Input Composer + Speak / Type / Repeat / End Bar */}
      <footer className="w-full shrink-0 bg-[#1B1410] border-t border-stone-800 px-2 sm:px-4 pt-2 pb-2 sm:pb-3 space-y-2 z-10">
        {/* Always-Visible Captions */}
        <div className="max-w-4xl mx-auto rounded-xl bg-stone-900/95 border border-stone-700/80 px-3 py-2 text-center">
          <p className="text-xs sm:text-sm md:text-base font-medium text-stone-100 leading-snug max-h-[4.8rem] overflow-y-auto">
            {caption}
          </p>
          <p className="text-[10px] sm:text-[11px] text-stone-400 mt-0.5 truncate">
            {stageState === 'thinking'
              ? 'Thinking…'
              : isBusy
                ? `${animal.name} is speaking`
                : listening
                  ? 'Listening… speak clearly'
                  : 'Your turn'}
            {replySourceNote && !isBusy ? ` · ${replySourceNote}` : ''}
            {micNote ? ` · ${micNote}` : ''}
          </p>
        </div>

        {/* Optional expandable text composer when user taps Type or speaks */}
        {(composerOpen || draft || interimText) && (
          <div className="max-w-4xl mx-auto flex items-end gap-1.5 sm:gap-2">
            <textarea
              ref={textareaRef}
              rows={2}
              value={draft}
              disabled={isFinishing}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void submitAnswer(false);
                }
              }}
              placeholder={
                interimText
                  ? interimText
                  : isBusy
                    ? `Wait for ${animal.name} to finish…`
                    : 'Type your answer…'
              }
              className="flex-1 min-w-0 resize-none rounded-xl bg-stone-950 border border-stone-700 px-3 py-2 text-xs sm:text-sm text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-600"
            />
            <button
              type="button"
              disabled={isBusy || isFinishing}
              onClick={() => void submitAnswer(true)}
              aria-label="Skip question"
              title="Skip this question"
              className="h-10 px-2.5 rounded-xl border border-stone-700 hover:bg-stone-800 disabled:opacity-40 text-stone-300 shrink-0 cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={isBusy || isFinishing}
              onClick={() => void submitAnswer(false)}
              className="h-10 px-3 sm:px-4 rounded-xl bg-amber-700 hover:bg-amber-600 disabled:opacity-40 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        )}

        {/* Always-Visible Primary Bar: Speak, Type, Repeat, End */}
        <div className="max-w-4xl mx-auto grid grid-cols-4 gap-1.5 sm:gap-2">
          <button
            type="button"
            disabled={isBusy || isFinishing}
            onClick={handleSpeakButton}
            className={`h-10 sm:h-11 px-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed min-w-0 ${
              listening
                ? 'bg-rose-600 border-rose-500 text-white'
                : 'bg-stone-800 hover:bg-stone-700 border-stone-600 text-stone-100'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4 shrink-0" /> : <Mic className="w-4 h-4 shrink-0" />}
            <span className="truncate">{listening ? 'Stop' : 'Speak'}</span>
          </button>

          <button
            type="button"
            onClick={handleTypeButton}
            className={`h-10 sm:h-11 px-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer min-w-0 ${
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
            disabled={isBusy || isFinishing || !currentQuestion}
            onClick={() => void handleRepeatButton()}
            className="h-10 sm:h-11 px-2 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-600 disabled:opacity-40 text-xs sm:text-sm font-semibold text-stone-100 inline-flex items-center justify-center gap-1.5 cursor-pointer min-w-0"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span className="truncate">Repeat</span>
          </button>

          <button
            type="button"
            disabled={isFinishing}
            onClick={() => void finishInterview(turnsRef.current)}
            className="h-10 sm:h-11 px-2 rounded-xl bg-amber-700 hover:bg-amber-600 disabled:opacity-50 text-xs sm:text-sm font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer min-w-0"
          >
            <Square className="w-3.5 h-3.5 fill-current shrink-0" />
            <span className="truncate">{isFinishing ? 'Saving…' : 'End'}</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
