import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Mic,
  Pause,
  Play,
  Puzzle,
  RotateCcw,
  Search,
  Sparkles,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { StudentLevel } from '@/src/types';
import { useAppStore } from '@/src/store/useAppStore';
import {
  GRAMMAR_COURSES,
  GRAMMAR_LESSONS,
  getCourseById,
  getLessonOfTheDay,
  loadLessonProgress,
  saveLessonProgress,
  type CourseId,
  type GrammarLesson,
  type LessonProgressMap,
} from '@/src/constants/grammarLessons';
import { SpeechService } from '@/src/services/SpeechService';
import { UiSoundService } from '@/src/services/UiSoundService';
import { LessonStage } from '@/src/components/Learn/LessonStage';
import { GrammarSceneArt, resolveGrammarVisual } from '@/src/components/Learn/GrammarSceneArt';

function ProgressRing({ pct, color, size = 44 }: { pct: number; color: string; size?: number }) {
  const stroke = 4;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.max(0, Math.min(100, pct)) / 100) * c;
  return (
    <svg width={size} height={size} className="shrink-0 -rotate-90" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" className="text-slate-200 dark:text-slate-700" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeDasharray={c}
        strokeDashoffset={offset}
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Extract a clean target sentence from a lesson for the interactive Word Builder */
function extractBuilderWords(lesson: GrammarLesson): string[] {
  const fromFix = lesson.scenes.find((s) => s.fix?.right)?.fix?.right;
  const fromTimeline = lesson.scenes.find((s) => s.timeline?.example)?.timeline?.example;
  const fromTiles = lesson.scenes
    .find((s) => s.tiles && s.tiles.length >= 3 && s.tiles.length <= 6)
    ?.tiles?.map((t) => t.text)
    .join(' ');
  const fromMorph = lesson.scenes.find((s) => s.morph?.to)?.morph?.to;
  const raw = (fromTiles || fromFix || fromTimeline || fromMorph || 'She reads a good book.').replace(/[.!?]+$/g, '');
  const parts = raw.split(/\s+/).filter(Boolean).slice(0, 7);
  return parts.length >= 3 ? parts : ['She', 'reads', 'good', 'books'];
}

function deterministicShuffle(words: string[], seedStr: string): string[] {
  const arr = [...words];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) | 0;
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) | 0;
    const j = Math.abs(seed) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Ensure order differs from target when possible
  if (arr.length > 1 && arr.every((w, i) => w === words[i])) {
    [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
  }
  return arr;
}

export default function LearnHub() {
  const { user, setRoute, pushToast } = useAppStore();
  const [progress, setProgress] = useState<LessonProgressMap>(() => loadLessonProgress());
  const [selectedCourse, setSelectedCourse] = useState<CourseId | 'all'>('all');
  const [levelFilter, setLevelFilter] = useState<StudentLevel | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLesson, setActiveLesson] = useState<GrammarLesson | null>(null);

  // Player state
  const [sceneIndex, setSceneIndex] = useState(0);
  const [elapsedInScene, setElapsedInScene] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.75 | 1 | 1.25>(1);
  const [voiceOn, setVoiceOn] = useState(true);
  const [activeWordIndex, setActiveWordIndex] = useState(-1);

  // Interactive Word Builder state
  const [placedIndices, setPlacedIndices] = useState<number[]>([]);
  const [builderStatus, setBuilderStatus] = useState<null | 'ok' | 'retry'>(null);

  // Quiz state
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizIdx, setQuizIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  // Optional WebM recorder state
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const canRecord =
    typeof window !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    typeof HTMLCanvasElement !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.captureStream === 'function';

  const lessonOfTheDay = useMemo(() => getLessonOfTheDay(), []);

  const continueLesson = useMemo(() => {
    const entries = Object.entries(progress).sort((a, b) =>
      b[1].updatedAt.localeCompare(a[1].updatedAt)
    );
    for (const [id, entry] of entries) {
      const found = GRAMMAR_LESSONS.find((l) => l.id === id);
      if (found && !entry.completed) return found;
    }
    const nextUnfinished = GRAMMAR_LESSONS.find((l) => !progress[l.id]?.completed);
    return nextUnfinished || GRAMMAR_LESSONS[0];
  }, [progress]);

  const completedCount = useMemo(
    () => GRAMMAR_LESSONS.filter((l) => progress[l.id]?.completed).length,
    [progress]
  );

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GRAMMAR_LESSONS.filter((lesson) => {
      if (selectedCourse !== 'all' && lesson.courseId !== selectedCourse) return false;
      if (levelFilter !== 'all' && lesson.level !== levelFilter) return false;
      if (!q) return true;
      return (
        lesson.title.toLowerCase().includes(q) ||
        lesson.summary.toLowerCase().includes(q) ||
        lesson.interviewTag.toLowerCase().includes(q)
      );
    });
  }, [selectedCourse, levelFilter, searchQuery]);

  const speakCurrentScene = useCallback(
    (lesson: GrammarLesson, idx: number, rateMult: number) => {
      if (!voiceOn) return;
      const sc = lesson.scenes[idx];
      if (!sc) return;
      setActiveWordIndex(-1);
      SpeechService.speak(sc.narrationEn, {
        lang: 'en-IN',
        englishOnly: true,
        rate: Math.max(0.7, Math.min(1.35, 0.96 * rateMult)),
        onWord: (_word, charIdx) => {
          const prefix = sc.narrationEn.slice(0, charIdx).trim();
          const wIdx = prefix ? prefix.split(/\s+/).length : 0;
          setActiveWordIndex(wIdx);
        },
        onEnd: () => setActiveWordIndex(-1),
      });
    },
    [voiceOn]
  );

  const openLesson = useCallback(
    (lesson: GrammarLesson) => {
      UiSoundService.play('pop');
      SpeechService.stopSpeaking();
      setActiveLesson(lesson);
      setSceneIndex(0);
      setElapsedInScene(0);
      setShowQuiz(false);
      setQuizIdx(0);
      setPicked(null);
      setQuizScore(0);
      setQuizDone(false);
      setPlacedIndices([]);
      setBuilderStatus(null);
      setActiveWordIndex(-1);
      setIsPlaying(true);
      window.setTimeout(() => speakCurrentScene(lesson, 0, speed), 120);
    },
    [speakCurrentScene, speed]
  );

  const closeLesson = useCallback(() => {
    SpeechService.stopSpeaking();
    setIsPlaying(false);
    setActiveLesson(null);
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  }, []);

  useEffect(() => {
    return () => {
      SpeechService.stopSpeaking();
    };
  }, []);

  // Timer loop for active scene playback
  useEffect(() => {
    if (!activeLesson || !isPlaying || showQuiz) return;
    const sc = activeLesson.scenes[sceneIndex];
    if (!sc) return;

    const tickMs = 100;
    const id = window.setInterval(() => {
      setElapsedInScene((prev) => {
        const next = prev + (tickMs / 1000) * speed;
        if (next >= sc.durationSec) {
          if (sceneIndex + 1 < activeLesson.scenes.length) {
            const ni = sceneIndex + 1;
            setSceneIndex(ni);
            speakCurrentScene(activeLesson, ni, speed);
            return 0;
          }
          setIsPlaying(false);
          SpeechService.stopSpeaking();
          return sc.durationSec;
        }
        return next;
      });
    }, tickMs);
    return () => window.clearInterval(id);
  }, [activeLesson, isPlaying, sceneIndex, showQuiz, speed, speakCurrentScene]);

  // Draw live summary card onto hidden canvas when optional WebM recording is active
  useEffect(() => {
    if (!recording || !activeLesson) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const sc = activeLesson.scenes[sceneIndex];
    const course = getCourseById(activeLesson.courseId);

    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = course.accent;
    ctx.fillRect(0, 0, canvas.width, 16);
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(activeLesson.title, 48, 86);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(sc.heading, 48, 152);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(sc.narrationEn.slice(0, 74), 48, 224);
    ctx.fillText(sc.narrationEn.slice(74, 150), 48, 258);
    if (sc.fix) {
      ctx.fillStyle = '#BE123C';
      ctx.fillText(`X ${sc.fix.wrong}`, 48, 340);
      ctx.fillStyle = '#047857';
      ctx.fillText(`OK ${sc.fix.right}`, 48, 388);
    }
    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(`HILODUDE Learn · Scene ${sceneIndex + 1}/${activeLesson.scenes.length}`, 48, 492);
  }, [recording, activeLesson, sceneIndex, elapsedInScene]);

  const toggleRecordClip = () => {
    if (!canRecord || !activeLesson) {
      pushToast('Video clip export is not supported in this browser.', 'info');
      return;
    }
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const stream = canvas.captureStream(15);
      const chunks: Blob[] = [];
      const rec = new MediaRecorder(stream, { mimeType: 'video/webm' });
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${activeLesson.id}-clip.webm`;
        a.click();
        URL.revokeObjectURL(url);
        pushToast('Lesson clip saved as WebM!', 'success');
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
      if (!isPlaying) {
        setIsPlaying(true);
        speakCurrentScene(activeLesson, sceneIndex, speed);
      }
      pushToast('Recording lesson clip — tap Stop when ready.', 'info');
    } catch {
      pushToast('Could not start video recording on this device.', 'warning');
    }
  };

  if (activeLesson) {
    const course = getCourseById(activeLesson.courseId);
    const totalDuration = activeLesson.scenes.reduce((s, x) => s + x.durationSec, 0);
    const elapsedBefore = activeLesson.scenes
      .slice(0, sceneIndex)
      .reduce((s, x) => s + x.durationSec, 0);
    const totalElapsed = elapsedBefore + elapsedInScene;
    const sc = activeLesson.scenes[sceneIndex];
    const sceneProgress = sc ? Math.min(1, elapsedInScene / sc.durationSec) : 0;

    const targetWords = extractBuilderWords(activeLesson);
    const scrambledWords = deterministicShuffle(targetWords, activeLesson.id);
    const builtSentence = placedIndices.map((i) => scrambledWords[i]).join(' ');
    const targetSentence = targetWords.join(' ');

    const seekTotal = (sec: number) => {
      const clamped = Math.max(0, Math.min(totalDuration - 0.05, sec));
      let acc = 0;
      for (let i = 0; i < activeLesson.scenes.length; i++) {
        const d = activeLesson.scenes[i].durationSec;
        if (clamped < acc + d || i === activeLesson.scenes.length - 1) {
          setSceneIndex(i);
          setElapsedInScene(Math.max(0, clamped - acc));
          if (isPlaying) speakCurrentScene(activeLesson, i, speed);
          return;
        }
        acc += d;
      }
    };

    const currentQuizQ = activeLesson.check[quizIdx];
    const nextLessonIdx = GRAMMAR_LESSONS.findIndex((l) => l.id === activeLesson.id) + 1;
    const nextLesson = nextLessonIdx < GRAMMAR_LESSONS.length ? GRAMMAR_LESSONS[nextLessonIdx] : null;

    const handlePick = (optIdx: number) => {
      if (picked !== null || !currentQuizQ) return;
      setPicked(optIdx);
      const ok = optIdx === currentQuizQ.correctIndex;
      if (ok) {
        setQuizScore((s) => s + 1);
        UiSoundService.play('pop');
      }
    };

    const handleNextQuiz = () => {
      if (quizIdx + 1 < activeLesson.check.length) {
        setQuizIdx((i) => i + 1);
        setPicked(null);
        return;
      }
      setQuizDone(true);
      const updated = saveLessonProgress(activeLesson.id, {
        completed: true,
        bestScore: Math.max(progress[activeLesson.id]?.bestScore || 0, quizScore),
        totalQuestions: activeLesson.check.length,
        lastSceneIndex: activeLesson.scenes.length - 1,
        updatedAt: new Date().toISOString(),
      });
      setProgress(updated);
      pushToast(`Lesson completed! Score: ${quizScore}/${activeLesson.check.length}`, 'success');
    };

    const handleAddWord = (idx: number) => {
      if (placedIndices.includes(idx)) return;
      const next = [...placedIndices, idx];
      setPlacedIndices(next);
      setBuilderStatus(null);
      if (next.length === scrambledWords.length) {
        const candidate = next.map((i) => scrambledWords[i]).join(' ').toLowerCase();
        if (candidate === targetSentence.toLowerCase()) {
          setBuilderStatus('ok');
          UiSoundService.play('pop');
        } else {
          setBuilderStatus('retry');
        }
      }
    };

    const handleRemoveWord = (pos: number) => {
      setPlacedIndices((prev) => prev.filter((_, p) => p !== pos));
      setBuilderStatus(null);
    };

    return (
      <div className="space-y-5 max-w-4xl mx-auto">
        <canvas ref={canvasRef} width={960} height={540} className="hidden" aria-hidden="true" />

        {/* Player top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={closeLesson}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            All Lessons
          </button>

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
            <Sparkles className="w-3.5 h-3.5" />
            English Visual Lesson
          </span>
        </div>

        {/* Lesson title */}
        <div>
          <span className={`inline-block text-xs font-extrabold uppercase tracking-wider ${course.textClass}`}>
            {course.title} · {activeLesson.minutes} min
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 dark:text-white leading-tight">
            {activeLesson.title}
          </h1>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            {activeLesson.summary}
          </p>
        </div>

        {!showQuiz ? (
          <>
            <LessonStage
              course={course}
              lessonId={activeLesson.id}
              scene={sc}
              sceneIndex={sceneIndex}
              totalScenes={activeLesson.scenes.length}
              progress={sceneProgress}
              isPlaying={isPlaying}
              activeWordIndex={activeWordIndex}
              buddyId={user?.buddyId || 'balu'}
            />

            {/* Scrub Bar with Scene Markers */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-sm">
              <div className="relative">
                <input
                  type="range"
                  aria-label="Lesson timeline"
                  min={0}
                  max={totalDuration}
                  step={0.1}
                  value={Math.min(totalDuration, totalElapsed)}
                  onChange={(e) => seekTotal(parseFloat(e.target.value))}
                  className="w-full accent-indigo-600 h-2 cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-500 mt-1">
                  <span>{Math.floor(totalElapsed)}s</span>
                  <span>
                    Scene {sceneIndex + 1} of {activeLesson.scenes.length}
                  </span>
                  <span>{Math.ceil(totalDuration)}s</span>
                </div>
              </div>

              {/* Transport Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => seekTotal(totalElapsed - 10)}
                    className="px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold hover:bg-slate-200 dark:hover:bg-slate-700 min-h-[42px]"
                  >
                    -10s
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (isPlaying) {
                        setIsPlaying(false);
                        SpeechService.stopSpeaking();
                      } else {
                        if (totalElapsed >= totalDuration - 0.1) {
                          setSceneIndex(0);
                          setElapsedInScene(0);
                          speakCurrentScene(activeLesson, 0, speed);
                        } else {
                          speakCurrentScene(activeLesson, sceneIndex, speed);
                        }
                        setIsPlaying(true);
                      }
                    }}
                    aria-label={isPlaying ? 'Pause lesson' : 'Play lesson'}
                    className="inline-flex items-center justify-center w-12 h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
                  >
                    {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => seekTotal(totalElapsed + 10)}
                    className="px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold hover:bg-slate-200 dark:hover:bg-slate-700 min-h-[42px]"
                  >
                    +10s
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setElapsedInScene(0);
                      setIsPlaying(true);
                      speakCurrentScene(activeLesson, sceneIndex, speed);
                    }}
                    title="Replay scene"
                    aria-label="Replay current scene"
                    className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 min-h-[42px]"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !voiceOn;
                      setVoiceOn(next);
                      if (!next) SpeechService.stopSpeaking();
                    }}
                    aria-label={voiceOn ? 'Mute buddy voice' : 'Unmute buddy voice'}
                    className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 min-h-[42px]"
                  >
                    {voiceOn ? <Volume2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
                  </button>

                  {([0.75, 1, 1.25] as Array<0.75 | 1 | 1.25>).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSpeed(s)}
                      className={`px-2 py-2 rounded-lg text-xs font-extrabold min-h-[40px] ${
                        speed === s
                          ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                          : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {s}x
                    </button>
                  ))}

                  {canRecord && (
                    <button
                      type="button"
                      onClick={toggleRecordClip}
                      title="Optional: Save a WebM clip of this lesson"
                      className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold min-h-[40px] border ${
                        recording
                          ? 'bg-rose-600 text-white border-rose-700'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <Video className="w-3.5 h-3.5" />
                      {recording ? 'Stop Clip' : 'Save Clip'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Scene Jump + Try It CTA */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {activeLesson.scenes.map((sceneItem, i) => (
                  <button
                    key={sceneItem.id}
                    type="button"
                    onClick={() => {
                      setSceneIndex(i);
                      setElapsedInScene(0);
                      setIsPlaying(true);
                      speakCurrentScene(activeLesson, i, speed);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                      i === sceneIndex
                        ? 'bg-indigo-600 text-white border-indigo-700'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {i + 1}. {sceneItem.heading.split(' ').slice(0, 3).join(' ')}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  SpeechService.stopSpeaking();
                  setIsPlaying(false);
                  setShowQuiz(true);
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-extrabold text-sm shadow-sm shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                Try 5-Question Check
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Interactive Word-Order Builder Activity (drag or tap!) */}
            <div
              className={`rounded-3xl bg-white dark:bg-slate-900 border-2 p-5 space-y-3 shadow-sm transition-colors ${
                builderStatus === 'ok'
                  ? 'border-emerald-400 dark:border-emerald-600 quiz-pop-yes'
                  : builderStatus === 'retry'
                    ? 'border-amber-400 dark:border-amber-600 quiz-wiggle-no'
                    : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="inline-flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                    <Puzzle className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="font-display font-extrabold text-sm sm:text-base text-slate-900 dark:text-white leading-tight">
                      Word Builder Challenge
                    </h3>
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Drag or tap the word tiles in the right order to build the sentence!
                    </p>
                  </div>
                </div>
                {placedIndices.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setPlacedIndices([]);
                      setBuilderStatus(null);
                    }}
                    className="text-xs font-bold text-slate-500 hover:text-indigo-600"
                  >
                    Reset tiles
                  </button>
                )}
              </div>

              {/* Drop / Answer Strip */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const rawIdx = e.dataTransfer.getData('text/plain');
                  const num = Number.parseInt(rawIdx, 10);
                  if (!Number.isNaN(num)) handleAddWord(num);
                }}
                className="min-h-[54px] rounded-2xl border-2 border-dashed border-indigo-300 dark:border-indigo-700 bg-indigo-50/50 dark:bg-indigo-950/25 px-3 py-2 flex flex-wrap items-center gap-2"
              >
                {placedIndices.length === 0 ? (
                  <span className="text-xs font-semibold text-slate-400 px-1">
                    Drop or tap words here...
                  </span>
                ) : (
                  placedIndices.map((wordIdx, pos) => (
                    <button
                      key={`${wordIdx}-${pos}`}
                      type="button"
                      onClick={() => handleRemoveWord(pos)}
                      className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-extrabold shadow-sm hover:bg-indigo-700 transition-colors"
                    >
                      {scrambledWords[wordIdx]}
                    </button>
                  ))
                )}
              </div>

              {/* Scrambled Bank */}
              <div className="flex flex-wrap gap-2">
                {scrambledWords.map((word, idx) => {
                  const used = placedIndices.includes(idx);
                  return (
                    <button
                      key={`${word}-${idx}`}
                      type="button"
                      draggable={!used}
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', String(idx))}
                      disabled={used}
                      onClick={() => handleAddWord(idx)}
                      className={`px-3.5 py-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold transition-all ${
                        used
                          ? 'opacity-30 border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 cursor-default'
                          : 'cursor-grab active:cursor-grabbing border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:border-indigo-500 hover:-translate-y-0.5 text-slate-900 dark:text-white shadow-sm'
                      }`}
                    >
                      {word}
                    </button>
                  );
                })}
              </div>

              {builderStatus === 'ok' && (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 px-3 py-2 text-xs font-extrabold text-emerald-800 dark:text-emerald-200">
                  <span>Awesome job! “{builtSentence}”</span>
                  <button
                    type="button"
                    onClick={() => SpeechService.speak(targetSentence, { englishOnly: true, rate: 0.92 })}
                    className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 hover:underline shrink-0"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Hear it
                  </button>
                </div>
              )}
              {builderStatus === 'retry' && (
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 px-3 py-2 text-xs font-bold text-amber-900 dark:text-amber-200">
                  Almost there! Tap any placed word to move it back, or compare with the scene above.
                </div>
              )}
            </div>
          </>
        ) : quizDone ? (
          <div className="rounded-[28px] bg-white dark:bg-slate-900 border-2 border-emerald-300 dark:border-emerald-700 p-7 text-center space-y-4 shadow-sm quiz-pop-yes">
            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 mx-auto flex items-center justify-center gram-bob">
              <CheckCircle2 className="w-9 h-9 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Lesson Mastered
              </p>
              <h2 className="font-display font-extrabold text-3xl text-slate-900 dark:text-white mt-1">
                {quizScore} / {activeLesson.check.length} Correct
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                {quizScore >= 4
                  ? 'Awesome clarity! Take this skill straight into a speaking round.'
                  : 'Great effort! Replay any scene once and you will nail all 5.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => openLesson(activeLesson)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-bold hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                Replay Lesson
              </button>
              <button
                type="button"
                onClick={() => setRoute('interview')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold"
              >
                <Mic className="w-4 h-4" />
                Practice in Interview
              </button>
              {nextLesson && (
                <button
                  type="button"
                  onClick={() => openLesson(nextLesson)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold"
                >
                  Next: {nextLesson.title}
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-[28px] bg-white dark:bg-slate-900 border-2 border-indigo-200 dark:border-indigo-800 p-5 sm:p-7 space-y-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Try It · Question {quizIdx + 1} of {activeLesson.check.length}
              </span>
              <button
                type="button"
                onClick={() => setShowQuiz(false)}
                className="text-xs font-bold text-slate-500 hover:text-indigo-600"
              >
                Back to lesson
              </button>
            </div>
            <GrammarSceneArt visual={resolveGrammarVisual(activeLesson.id)} compact />
            <h2 className="font-display font-extrabold text-xl sm:text-2xl text-slate-900 dark:text-white text-center">
              {currentQuizQ.prompt}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentQuizQ.options.map((opt, idx) => {
                const isPicked = picked === idx;
                const isRight = idx === currentQuizQ.correctIndex;
                let cls =
                  'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-900 dark:text-white';
                if (picked !== null) {
                  if (isRight) cls = 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-900 dark:text-emerald-100 quiz-pop-yes';
                  else if (isPicked) cls = 'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-900 dark:text-rose-100 quiz-wiggle-no';
                  else cls = 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-60';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handlePick(idx)}
                    disabled={picked !== null}
                    className={`text-left px-4 py-3.5 rounded-2xl border-2 text-sm font-bold transition-colors min-h-[52px] ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {picked !== null && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/45 border border-indigo-200 dark:border-indigo-800 p-4 quiz-pop-yes">
                <p className="text-sm font-semibold text-indigo-950 dark:text-indigo-100">
                  {currentQuizQ.explanation}
                </p>
                <button
                  type="button"
                  onClick={handleNextQuiz}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shrink-0"
                >
                  {quizIdx + 1 < activeLesson.check.length ? 'Next' : 'Finish'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Animated Grammar Studio
          </p>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-slate-900 dark:text-white leading-tight">
            Learn English Visually
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Short animated English lessons with playful visuals, word-builder games, and friendly Buddy narration.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-extrabold font-mono-num shrink-0">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          <span>{completedCount} / {GRAMMAR_LESSONS.length} done</span>
        </div>
      </div>

      {/* Continue + Lesson of the Day */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => openLesson(continueLesson)}
          className="text-left rounded-[26px] p-5 bg-gradient-to-br from-indigo-600 to-violet-600 text-white border-2 border-indigo-900 shadow-[4px_4px_0_#1e1b4b] hover:-translate-y-0.5 transition-transform flex items-center justify-between gap-4"
        >
          <div className="min-w-0">
            <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider text-amber-200">
              Continue Learning
            </span>
            <h2 className="font-display font-extrabold text-xl sm:text-2xl truncate mt-0.5">
              {continueLesson.title}
            </h2>
            <p className="text-xs sm:text-sm text-indigo-100 mt-0.5">
              {continueLesson.interviewTag} · {continueLesson.minutes} min
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
            <Play className="w-6 h-6 ml-0.5 fill-white" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => openLesson(lessonOfTheDay)}
          className="text-left rounded-[26px] p-5 bg-white dark:bg-slate-900 border-2 border-amber-300 dark:border-amber-700 shadow-[4px_4px_0_rgba(217,119,6,0.28)] hover:-translate-y-0.5 transition-transform flex items-center justify-between gap-4"
        >
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              <Sparkles className="w-3.5 h-3.5" />
              Lesson of the Day
            </span>
            <h2 className="font-display font-extrabold text-xl text-slate-900 dark:text-white truncate mt-0.5">
              {lessonOfTheDay.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
              {lessonOfTheDay.interviewTag} · {lessonOfTheDay.minutes} min
            </p>
          </div>
          <ArrowRight className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
        </button>
      </div>

      {/* Course Cards with Progress Rings */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {GRAMMAR_COURSES.map((course) => {
          const items = GRAMMAR_LESSONS.filter((l) => l.courseId === course.id);
          const done = items.filter((l) => progress[l.id]?.completed).length;
          const pct = items.length ? Math.round((done / items.length) * 100) : 0;
          const active = selectedCourse === course.id;
          return (
            <button
              key={course.id}
              type="button"
              onClick={() => setSelectedCourse(active ? 'all' : course.id)}
              className={`text-left rounded-2xl p-3.5 sm:p-4 border-2 transition-all ${course.bgClass} ${
                active ? 'ring-2 ring-indigo-500 border-indigo-500' : course.borderClass
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className={`font-display font-extrabold text-sm sm:text-base leading-tight ${course.textClass}`}>
                    {course.title}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-1">
                    {course.description}
                  </p>
                </div>
                <ProgressRing pct={pct} color={course.accent} size={36} />
              </div>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-2 font-mono-num">
                {done}/{items.length} completed
              </p>
            </button>
          );
        })}
      </div>

      {/* Search & Level Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search grammar topics (e.g. tenses, nouns, articles)..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(['all', 'junior', 'school', 'college'] as Array<StudentLevel | 'all'>).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`px-3.5 py-2.5 rounded-2xl text-xs font-extrabold capitalize whitespace-nowrap border transition-colors ${
                levelFilter === lvl
                  ? 'bg-indigo-600 text-white border-indigo-700'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Lesson Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredLessons.map((lesson) => {
          const course = getCourseById(lesson.courseId);
          const entry = progress[lesson.id];
          return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => openLesson(lesson)}
              className="text-left rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 p-4 flex flex-col justify-between gap-3 transition-all shadow-sm hover:-translate-y-0.5"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className={`text-[10px] font-extrabold uppercase tracking-wider ${course.textClass}`}>
                    {course.title}
                  </span>
                  {entry?.completed ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {entry.bestScore}/{entry.totalQuestions}
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold text-slate-400 capitalize">{lesson.level}</span>
                  )}
                </div>
                <h3 className="font-display font-extrabold text-base text-slate-900 dark:text-white leading-snug">
                  {lesson.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                  {lesson.summary}
                </p>
              </div>
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span>{lesson.minutes} min · {lesson.scenes.length} scenes</span>
                <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-extrabold">
                  Play <Play className="w-3 h-3 fill-current" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {filteredLessons.length === 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center text-sm font-semibold text-slate-500">
          No lessons match your filter yet. Clear search or choose another course.
        </div>
      )}
    </div>
  );
}
