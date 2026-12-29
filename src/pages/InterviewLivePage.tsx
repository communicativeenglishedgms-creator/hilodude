import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Captions,
  Mic,
  MicOff,
  Send,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { InterviewTurnRecord, Report } from '@/src/types';
import {
  findOwlTopic,
  pickOwlEncouragement,
  pickOwlGoodbye,
  pickOwlGreeting,
  PROFESSOR_OWL_CONFIG,
  type BeakShape,
  type OwlState,
} from '@/src/constants/professorOwl';
import { ProfessorOwlScene } from '@/src/components/Interview/ProfessorOwlScene';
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

  const topic = findOwlTopic(activeSetup?.topicId);
  const questionLimit = activeSetup?.questionLimit || 5;
  const allowMic = !activeSetup?.typedMode;

  const [owlState, setOwlState] = useState<OwlState>('idle');
  const [beakShape, setBeakShape] = useState<BeakShape>('closed');
  const [voiceSource, setVoiceSource] = useState<VoiceSource>('kokoro');
  const [muted, setMuted] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [caption, setCaption] = useState('Preparing Professor Owl’s study…');
  const [replySourceNote, setReplySourceNote] = useState<string>('');
  const [elapsedSec, setElapsedSec] = useState(0);

  // Conversation state
  const [turns, setTurns] = useState<InterviewTurnRecord[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [askedCount, setAskedCount] = useState(0);
  const [isOwlBusy, setIsOwlBusy] = useState(true); // Locks mic while Owl speaks/thinks
  const [isFinishing, setIsFinishing] = useState(false);

  // Input state
  const [draft, setDraft] = useState('');
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [micNote, setMicNote] = useState('');

  // Stable refs for callbacks & cleanup
  const mountedRef = useRef(true);
  const startedRef = useRef(false);
  const interviewIdRef = useRef<string | null>(null);
  const summaryRef = useRef('');
  const turnsRef = useRef<InterviewTurnRecord[]>([]);
  const askedQuestionsRef = useRef<string[]>([]);
  const followUpUsedRef = useRef<Record<number, boolean>>({});
  const answerStartedAtRef = useRef<number>(Date.now());
  const mutedRef = useRef(false);
  const draftBaseRef = useRef('');
  const browserBeakTimerRef = useRef<number | null>(null);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    turnsRef.current = turns;
  }, [turns]);

  // Redirect gently if someone lands here directly without setup
  useEffect(() => {
    if (!activeSetup && !resumableInterview) {
      setRoute('interview');
    }
  }, [activeSetup, resumableInterview, setRoute]);

  // Elapsed timer
  useEffect(() => {
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Subscribe to live 5-shape beak output from Kokoro's AnalyserNode
  useEffect(() => {
    const offBeak = KokoroTtsService.onBeakShape((shape) => {
      if (mountedRef.current) setBeakShape(shape);
    });
    return () => {
      offBeak();
    };
  }, []);

  const stopBrowserBeakPulse = useCallback(() => {
    if (browserBeakTimerRef.current !== null) {
      window.clearInterval(browserBeakTimerRef.current);
      browserBeakTimerRef.current = null;
    }
    if (mountedRef.current) setBeakShape('closed');
  }, []);

  const startBrowserBeakPulse = useCallback(() => {
    stopBrowserBeakPulse();
    const pattern: BeakShape[] = ['slight', 'mid', 'open', 'slight', 'wide', 'mid', 'closed', 'open', 'slight'];
    let i = 0;
    browserBeakTimerRef.current = window.setInterval(() => {
      if (!mountedRef.current) return;
      setBeakShape(pattern[i % pattern.length]);
      i += 1;
    }, 115);
  }, [stopBrowserBeakPulse]);

  const stopMicImmediately = useCallback(() => {
    SpeechService.stopListening();
    if (mountedRef.current) {
      setListening(false);
      setInterimText('');
    }
  }, []);

  // Full cleanup on exit
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopBrowserBeakPulse();
      KokoroTtsService.stop();
      SpeechService.stopSpeaking();
      SpeechService.stopListening();
    };
  }, [stopBrowserBeakPulse]);

  /**
   * Speaks a line using Professor Owl's Kokoro voice (bm_george).
   * Strictly stops mic BEFORE speaking. Falls back to labelled Browser voice if needed.
   */
  const speakOwl = useCallback(
    async (text: string, stateDuring: OwlState = 'speaking'): Promise<void> => {
      stopMicImmediately();
      if (!mountedRef.current) return;
      setCaption(text);
      setOwlState(stateDuring);

      if (mutedRef.current) {
        setVoiceSource('silent');
        await new Promise((r) => window.setTimeout(r, Math.min(2200, Math.max(900, text.length * 16))));
        if (mountedRef.current) {
          setBeakShape('closed');
        }
        return;
      }

      // First try Kokoro local worker (bm_george) with reasonable timeout before falling back
      let kokoroDone = false;
      const spokeKokoro = await KokoroTtsService.speak(text, {
        voice: PROFESSOR_OWL_CONFIG.kokoroVoice,
        speed: 1.0,
        onStart: () => {
          if (mountedRef.current) {
            setVoiceSource('kokoro');
            setOwlState(stateDuring);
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
        setBeakShape('closed');
        return;
      }

      // Labelled Browser voice fallback (speechSynthesis en-GB)
      setVoiceSource('browser');
      await new Promise<void>((resolve) => {
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          stopBrowserBeakPulse();
          resolve();
        };
        const safety = window.setTimeout(finish, Math.max(4500, text.length * 95));
        setOwlState(stateDuring);
        startBrowserBeakPulse();
        SpeechService.speak(text, {
          voiceProfileId: 'professor_owl',
          lang: PROFESSOR_OWL_CONFIG.browserVoiceLang,
          rate: PROFESSOR_OWL_CONFIG.browserRate,
          pitch: PROFESSOR_OWL_CONFIG.browserPitch,
          onEnd: () => {
            window.clearTimeout(safety);
            finish();
          },
        });
      });
    },
    [startBrowserBeakPulse, stopBrowserBeakPulse, stopMicImmediately]
  );

  const finishInterview = useCallback(
    async (finalTurns: InterviewTurnRecord[]) => {
      if (!user || isFinishing) return;
      setIsFinishing(true);
      setIsOwlBusy(true);
      stopMicImmediately();

      const bye = pickOwlGoodbye(finalTurns.length);
      await speakOwl(bye, 'goodbye');

      const ivId = interviewIdRef.current || uid('iv');
      const prevScore = reports[0]?.overallScore;
      let report: Report = buildInstantReport({
        interviewId: ivId,
        userId: user.id,
        userName: user.displayName,
        level: user.level,
        goal: user.goal,
        topicType: activeSetup?.topicType || 'english',
        subject: topic.label,
        turns: finalTurns,
        cameraNotes: [],
        previousScore: prevScore,
      });

      // Optionally enrich with server-side end-of-interview Gemini review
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
        setRoute('report');
      }
    },
    [
      activeSetup?.topicType,
      addReport,
      applyXpResult,
      elapsedSec,
      isFinishing,
      pushToast,
      reports,
      setRoute,
      speakOwl,
      stopMicImmediately,
      topic.label,
      user,
    ]
  );

  // Kick off greeting + opening question exactly once
  useEffect(() => {
    if (!user || !activeSetup || startedRef.current) return;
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
            judgeId: 'professor_owl',
            questionLimit,
          });
          interviewIdRef.current = created.id;
        }
      } catch {
        interviewIdRef.current = uid('iv');
      }

      const greeting = pickOwlGreeting(Date.now());
      await speakOwl(greeting, 'greeting');
      if (!mountedRef.current) return;

      const firstIdx = turnsRef.current.length;
      const firstQ =
        topic.questions[firstIdx % topic.questions.length]?.question ||
        topic.questions[0].question;
      askedQuestionsRef.current = [firstQ];
      setCurrentQuestion(firstQ);
      setAskedCount(firstIdx + 1);
      await speakOwl(firstQ, 'speaking');
      if (!mountedRef.current) return;

      setIsOwlBusy(false);
      setOwlState('listening');
      answerStartedAtRef.current = Date.now();
    })();
  }, [activeSetup, questionLimit, resumableInterview, speakOwl, topic, user]);

  function toggleListening() {
    if (isOwlBusy || isFinishing) return;
    if (listening) {
      stopMicImmediately();
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      setMicNote('Speech recognition is unavailable in this browser. Type your answer below.');
      return;
    }
    setMicNote('');
    draftBaseRef.current = draft.trim();
    const started = SpeechService.startListening({
      lang: 'en-IN',
      onTranscript: (finalText, interim) => {
        if (!mountedRef.current) return;
        const base = draftBaseRef.current;
        const combined = [base, finalText].filter(Boolean).join(' ').trim();
        setDraft(combined);
        setInterimText(interim);
      },
      onError: (msg) => {
        if (mountedRef.current) {
          setListening(false);
          setMicNote(msg || 'Could not hear microphone. You can type your answer instead.');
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
      setOwlState('listening');
    } else {
      setMicNote('Microphone unavailable. Please type your answer below.');
    }
  }

  async function submitAnswer(skipped = false) {
    if (isOwlBusy || isFinishing || !user) return;
    const answerText = skipped ? '' : `${draft} ${interimText}`.trim();
    if (!skipped && !answerText) {
      pushToast('Speak or type an answer, or tap Skip.', 'info');
      return;
    }

    stopMicImmediately();
    setIsOwlBusy(true);
    setDraft('');
    setInterimText('');
    setOwlState('thinking');
    setCaption('Professor Owl is considering your answer…');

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

    // Done with scheduled questions?
    if (askedCount >= questionLimit) {
      await finishInterview(updatedTurns);
      return;
    }

    // Next scripted candidate from our topic bank
    const bankItem = topic.questions[askedCount % topic.questions.length];
    const nextBankQuestion =
      !skipped && !followUpUsedRef.current[turnIndex] && bankItem?.followUp
        ? topic.questions[askedCount % topic.questions.length].question
        : bankItem?.question || topic.questions[0].question;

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
    setReplySourceNote(aiTurn.source === 'provider' ? 'Tailored follow-up' : 'Guided question');

    const chosenQuestion = aiTurn.questionOnly || nextBankQuestion;
    if (aiTurn.nextAction === 'followup') {
      followUpUsedRef.current[turnIndex] = true;
    }

    // Brief warm encouragement on strong answers
    if (!skipped && aiTurn.source !== 'provider') {
      await speakOwl(pickOwlEncouragement(turnIndex), 'encouraging');
      if (!mountedRef.current) return;
    } else if (!skipped && aiTurn.reaction) {
      await speakOwl(aiTurn.reaction, 'encouraging');
      if (!mountedRef.current) return;
    }

    askedQuestionsRef.current = [...askedQuestionsRef.current, chosenQuestion];
    setCurrentQuestion(chosenQuestion);
    setAskedCount((c) => c + 1);

    await speakOwl(
      aiTurn.spokenText && aiTurn.spokenText !== aiTurn.reaction
        ? aiTurn.spokenText
        : chosenQuestion,
      'speaking'
    );
    if (!mountedRef.current) return;

    setIsOwlBusy(false);
    setOwlState('listening');
    answerStartedAtRef.current = Date.now();
  }

  function handleExit() {
    stopMicImmediately();
    stopBrowserBeakPulse();
    KokoroTtsService.stop();
    SpeechService.stopSpeaking();
    setRoute('interview');
  }

  return (
    <div className="min-h-screen bg-[#1A130F] text-stone-100 flex flex-col">
      {/* Slim top bar */}
      <header className="px-3 sm:px-6 h-14 border-b border-stone-800/90 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleExit}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-stone-800 text-xs font-semibold text-stone-300 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" /> Leave
          </button>
          <div className="min-w-0">
            <p className="font-display font-bold text-sm truncate">
              {PROFESSOR_OWL_CONFIG.name} · {topic.label}
            </p>
            <p className="text-[11px] text-stone-400 tabular-nums">
              Q {Math.min(askedCount || 1, questionLimit)}/{questionLimit} · {formatDuration(elapsedSec)}
              {voiceSource === 'browser' && !muted ? ' · Browser voice' : ''}
              {muted ? ' · Muted' : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowCaptions((v) => !v)}
            aria-label="Toggle captions"
            className={`p-2 rounded-lg border text-xs cursor-pointer ${
              showCaptions
                ? 'border-amber-600/70 bg-amber-900/40 text-amber-200'
                : 'border-stone-700 text-stone-400 hover:text-white'
            }`}
          >
            <Captions className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              const next = !muted;
              setMuted(next);
              if (next) {
                KokoroTtsService.stop();
                SpeechService.stopSpeaking();
                stopBrowserBeakPulse();
              }
            }}
            aria-label={muted ? 'Unmute Professor Owl' : 'Mute Professor Owl'}
            className="p-2 rounded-lg border border-stone-700 text-stone-300 hover:bg-stone-800 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            disabled={isFinishing}
            onClick={() => void finishInterview(turnsRef.current)}
            className="px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-600 disabled:opacity-50 text-xs font-bold text-white cursor-pointer"
          >
            {isFinishing ? 'Saving…' : 'Finish'}
          </button>
        </div>
      </header>

      {/* Main responsive stage — fits phone portrait, phone landscape, tablet, and laptop cleanly */}
      <main className="flex-1 flex flex-col justify-between max-w-5xl w-full mx-auto px-3 sm:px-6 py-3 sm:py-4 gap-3">
        <div className="w-full max-h-[54vh] flex items-center justify-center">
          <ProfessorOwlScene
            state={owlState}
            beakShape={beakShape}
            reducedMotion={reducedMotion}
            className="max-h-[54vh] w-full border border-stone-700/80 shadow-2xl"
          />
        </div>

        {/* Readable Caption Strip */}
        {showCaptions && (
          <div className="rounded-2xl bg-stone-900/90 border border-stone-700/80 px-4 py-3 text-center space-y-1">
            <p className="text-sm sm:text-base font-medium text-stone-100 leading-relaxed">
              {caption}
            </p>
            <p className="text-[11px] text-stone-400">
              {owlState === 'thinking'
                ? 'Thinking…'
                : isOwlBusy
                  ? `${PROFESSOR_OWL_CONFIG.name} is speaking · Microphone paused`
                  : listening
                    ? 'Listening… speak clearly'
                    : 'Your turn — speak or type below'}
              {replySourceNote && !isOwlBusy ? ` · ${replySourceNote}` : ''}
            </p>
          </div>
        )}

        {/* Always-working Answer Composer (Mic locked while Owl speaks!) */}
        <div className="rounded-2xl bg-stone-900 border border-stone-700 p-3 sm:p-4 space-y-2.5">
          {(interimText || micNote) && (
            <p className={`text-xs ${micNote ? 'text-amber-300' : 'text-emerald-300 italic'}`}>
              {micNote || interimText}
            </p>
          )}
          <div className="flex items-end gap-2">
            {allowMic && (
              <button
                type="button"
                disabled={isOwlBusy || isFinishing}
                onClick={toggleListening}
                aria-label={listening ? 'Stop microphone' : 'Start speaking'}
                className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  listening
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-stone-800 hover:bg-stone-700 border border-stone-600 text-stone-100'
                }`}
              >
                {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
            )}

            <textarea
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
                isOwlBusy
                  ? 'Wait for Professor Owl to finish speaking…'
                  : 'Type your answer here (or press the mic button)…'
              }
              className="flex-1 resize-none rounded-xl bg-stone-950 border border-stone-700 px-3.5 py-2.5 text-sm text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-600"
            />

            <button
              type="button"
              disabled={isOwlBusy || isFinishing}
              onClick={() => void submitAnswer(true)}
              title="Skip this question"
              className="h-11 px-3 rounded-xl border border-stone-700 hover:bg-stone-800 disabled:opacity-40 text-xs font-semibold text-stone-300 shrink-0 cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={isOwlBusy || isFinishing}
              onClick={() => void submitAnswer(false)}
              className="h-11 px-4 rounded-xl bg-amber-700 hover:bg-amber-600 disabled:opacity-40 text-white text-sm font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" /> Send
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
