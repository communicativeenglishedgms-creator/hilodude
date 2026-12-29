import { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowRight, Keyboard, Mic, PlayCircle, Store, Volume2 } from 'lucide-react';
import type { JudgeId, QuestionLimit } from '@/src/types';
import {
  ANIMAL_CAST,
  getAnimalById,
  INTERVIEW_QUESTION_COUNTS,
  INTERVIEW_TOPICS,
  KOKORO_SHARED_CONFIG,
  type AnimalId,
} from '@/src/constants/animalCast';
import type { ScenarioDef } from '@/src/constants/scenarios';
import { loadScenarioProgress, RealLifeTalkHub } from '@/src/components/RealLifeTalk/RealLifeTalkHub';
import { ScenarioPreview } from '@/src/components/RealLifeTalk/ScenarioPreview';
import type { ConversationMode } from '@/src/services/RealLifeConversationEngine';
import { isWeakDevice, KokoroTtsService, type KokoroProgressState } from '@/src/services/KokoroTtsService';
import { AnimalInterviewScene } from '@/src/components/Interview/AnimalInterviewScene';
import { MicCheckPanel } from '@/src/components/Interview/MicCheckPanel';
import { useAppStore } from '@/src/store/useAppStore';

const ScenarioSession = lazy(() => import('@/src/components/RealLifeTalk/ScenarioSession'));

const PRIVACY_ACK_KEY = 'hilodude_privacy_ack_owl_v1';
const LAST_ANIMAL_KEY = 'hilodude_selected_animal_v1';

function readPrivacyAck(): boolean {
  try {
    return localStorage.getItem(PRIVACY_ACK_KEY) === '1';
  } catch {
    return false;
  }
}

function savePrivacyAck() {
  try {
    localStorage.setItem(PRIVACY_ACK_KEY, '1');
  } catch {
    // ignore
  }
}

function readLastAnimal(): AnimalId {
  try {
    const raw = localStorage.getItem(LAST_ANIMAL_KEY);
    return getAnimalById(raw).id;
  } catch {
    return 'hoot';
  }
}

function saveLastAnimal(id: AnimalId) {
  try {
    localStorage.setItem(LAST_ANIMAL_KEY, id);
  } catch {
    // ignore
  }
}

export function InterviewSetupPage() {
  const {
    user,
    resumableInterview,
    reducedMotion,
    interviewStartPhase,
    setInterviewStartPhase,
    setActiveSetup,
    setResumableInterview,
    setRoute,
    pushToast,
    setInScenario,
  } = useAppStore();

  const [phase, setPhase] = useState<'setup' | 'reallife' | 'preview' | 'scenario'>(() =>
    interviewStartPhase === 'reallife' ? 'reallife' : 'setup'
  );
  const [selectedAnimalId, setSelectedAnimalId] = useState<AnimalId>(() => readLastAnimal());
  const [topicId, setTopicId] = useState<string>(INTERVIEW_TOPICS[0].id);
  const [questionCount, setQuestionCount] = useState<3 | 5 | 8 | 12>(5);
  const [inputMode, setInputMode] = useState<'voice' | 'type'>('voice');
  const [privacyAcked, setPrivacyAcked] = useState<boolean>(() => readPrivacyAck());
  const [fadingOut, setFadingOut] = useState(false);
  const [kokoroState, setKokoroState] = useState<KokoroProgressState>(() => KokoroTtsService.getState());
  const weak = isWeakDevice();

  // Real-Life Scenarios state (preserved unchanged)
  const [activeScenario, setActiveScenario] = useState<ScenarioDef | null>(null);
  const [scenarioMode, setScenarioMode] = useState<ConversationMode>('challenge');
  const [scenarioLowPerf, setScenarioLowPerf] = useState<boolean>(false);

  useEffect(() => {
    const off = KokoroTtsService.onProgress(setKokoroState);
    return () => off();
  }, []);

  useEffect(() => {
    setPhase(interviewStartPhase === 'reallife' ? 'reallife' : 'setup');
  }, [interviewStartPhase]);

  useEffect(() => {
    setInScenario(phase === 'scenario');
    return () => setInScenario(false);
  }, [phase, setInScenario]);

  if (phase === 'reallife') {
    return (
      <RealLifeTalkHub
        onBack={() => {
          if (interviewStartPhase === 'reallife') {
            setInterviewStartPhase('setup');
            setRoute('home');
          } else {
            setPhase('setup');
          }
        }}
        onSelectScenario={(scene) => {
          setActiveScenario(scene);
          setPhase('preview');
        }}
      />
    );
  }

  if (phase === 'preview' && activeScenario) {
    const progress = loadScenarioProgress();
    return (
      <ScenarioPreview
        scene={activeScenario}
        completedCount={Object.keys(progress.completed).length}
        progressMap={progress.completed}
        userXp={user?.xp ?? 0}
        bypassLock={user?.role === 'admin'}
        onBack={() => setPhase('reallife')}
        onStart={(mode, lowPerf) => {
          setScenarioMode(mode);
          setScenarioLowPerf(lowPerf);
          setPhase('scenario');
        }}
      />
    );
  }

  if (phase === 'scenario' && activeScenario) {
    return (
      <Suspense
        fallback={
          <div className="max-w-3xl mx-auto p-10 text-center font-display font-bold text-lg text-slate-600 dark:text-slate-300">
            Setting up {activeScenario.title}...
          </div>
        }
      >
        <ScenarioSession
          scene={activeScenario}
          initialMode={scenarioMode}
          lowPerf={scenarioLowPerf}
          onExit={() => setPhase('preview')}
          onPickAnother={() => setPhase('reallife')}
        />
      </Suspense>
    );
  }

  const selectedAnimal = getAnimalById(selectedAnimalId);
  const selectedTopic = INTERVIEW_TOPICS.find((t) => t.id === topicId) || INTERVIEW_TOPICS[0];

  function handleSelectAnimal(id: AnimalId) {
    setSelectedAnimalId(id);
    saveLastAnimal(id);
  }

  function startInterview(resumeExisting = false) {
    if (!privacyAcked && !resumeExisting) {
      pushToast('Please confirm the 18+ notice before starting.', 'info');
      return;
    }
    KokoroTtsService.unlockAudio();

    const go = () => {
      if (resumeExisting && resumableInterview) {
        const resumeAnimal = getAnimalById(resumableInterview.judgeId || selectedAnimal.id);
        setActiveSetup({
          topicType: resumableInterview.topicType || 'english',
          subject: resumableInterview.subject || selectedTopic.label,
          topicId: selectedTopic.id,
          judgeId: resumeAnimal.judgeId as JudgeId,
          animalId: resumeAnimal.id,
          questionLimit: (resumableInterview.questionLimit as QuestionLimit) || 5,
          cameraEnabled: false,
          audioOnly: inputMode === 'voice',
          typedMode: inputMode === 'type',
          resumeInterview: resumableInterview,
        });
        setRoute('interview-live');
        return;
      }

      setActiveSetup({
        topicType: 'english',
        subject: selectedTopic.label,
        topicId: selectedTopic.id,
        judgeId: selectedAnimal.judgeId as JudgeId,
        animalId: selectedAnimal.id,
        questionLimit: questionCount,
        cameraEnabled: false,
        audioOnly: inputMode === 'voice',
        typedMode: inputMode === 'type',
      });
      setRoute('interview-live');
    };

    if (reducedMotion) {
      go();
      return;
    }
    setFadingOut(true);
    window.setTimeout(go, 180);
  }

  return (
    <div
      className={`max-w-5xl mx-auto space-y-6 pb-8 overflow-x-clip transition-opacity duration-200 ${
        fadingOut ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-amber-800 dark:text-amber-400">
            Interview Rooms
          </p>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-slate-900 dark:text-white tracking-tight mt-0.5">
            Choose your interviewer
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Seven animated offices with unique voices, pace, and style.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPhase('reallife')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
        >
          <Store className="w-3.5 h-3.5" />
          Real-Life Scenarios
        </button>
      </div>

      {/* Resume Card */}
      {resumableInterview && (
        <div className="rounded-2xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/35 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-sm text-amber-950 dark:text-amber-100">
              Unfinished interview saved
            </p>
            <p className="text-xs text-amber-800 dark:text-amber-300">
              {resumableInterview.subject || 'English Conversation'} ·{' '}
              {resumableInterview.turns.length} turn{resumableInterview.turns.length === 1 ? '' : 's'} saved
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setResumableInterview(null)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-amber-900 dark:text-amber-200 hover:underline cursor-pointer"
            >
              Dismiss
            </button>
            <button
              type="button"
              onClick={() => startInterview(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold cursor-pointer"
            >
              <PlayCircle className="w-3.5 h-3.5" /> Resume
            </button>
          </div>
        </div>
      )}

      {/* Interactive 7-Animal Picker with Live Previews */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Meet the cast ({ANIMAL_CAST.length})
          </h2>
          <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <Volume2 className="w-3.5 h-3.5" />
            {weak
              ? 'Browser voice active for smooth performance on this device'
              : kokoroState.status === 'ready'
                ? 'Shared voice model cached on this device'
                : kokoroState.status === 'loading'
                  ? `Caching shared voices… ${Math.round(kokoroState.progress)}%`
                  : `One ~${KOKORO_SHARED_CONFIG.estimatedMb} MB download powers all 7 voices`}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {ANIMAL_CAST.map((animal) => {
            const active = animal.id === selectedAnimalId;
            return (
              <button
                key={animal.id}
                type="button"
                onClick={() => handleSelectAnimal(animal.id)}
                className={`group rounded-2xl overflow-hidden border text-left transition-all cursor-pointer flex flex-col ${
                  active
                    ? 'border-amber-700 ring-2 ring-amber-600/35 bg-amber-50/70 dark:bg-amber-950/35 dark:border-amber-500'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-amber-400 dark:hover:border-slate-600'
                }`}
              >
                <div className="w-full aspect-[16/10] overflow-hidden bg-[#231812]">
                  <AnimalInterviewScene
                    animalId={animal.id}
                    state={active ? 'happy' : 'idle'}
                    reducedMotion={reducedMotion || !active}
                    compact
                  />
                </div>
                <div className="p-2.5 sm:p-3 space-y-0.5 flex-1">
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">
                      {animal.name}
                    </span>
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                      {animal.speakingSpeed.toFixed(2)}×
                    </span>
                  </div>
                  <p className="text-[11px] font-medium text-amber-800 dark:text-amber-400 truncate">
                    {animal.species} · {animal.officeName}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 hidden sm:block">
                    {animal.shortBio}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Setup Card */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-7 space-y-6 shadow-sm">
        {/* Shared Kokoro Progress Bar if currently downloading */}
        {kokoroState.status === 'loading' && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
              <span>Caching shared voices for all 7 interviewers…</span>
              <span className="font-mono tabular-nums">{Math.round(kokoroState.progress)}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-amber-700 transition-all duration-300"
                style={{ width: `${Math.max(4, Math.min(100, kokoroState.progress))}%` }}
              />
            </div>
          </div>
        )}

        {/* Topic Selector */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Choose a topic
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">{selectedTopic.shortDesc}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {INTERVIEW_TOPICS.map((t) => {
              const active = t.id === topicId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTopicId(t.id)}
                  className={`p-3.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-amber-700 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-500'
                      : 'border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-slate-600'
                  }`}
                >
                  <p className="font-semibold text-sm text-slate-900 dark:text-white leading-snug">
                    {t.label}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                    {t.shortDesc}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Questions + Answer Mode */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <section className="space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Questions
            </h2>
            <div className="flex gap-2">
              {INTERVIEW_QUESTION_COUNTS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setQuestionCount(n)}
                  className={`flex-1 py-2.5 rounded-xl border text-sm font-bold tabular-nums transition-colors cursor-pointer ${
                    questionCount === n
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-amber-600 dark:border-amber-600'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-400'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              How you answer
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setInputMode('voice')}
                className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-semibold cursor-pointer ${
                  inputMode === 'voice'
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-amber-600 dark:border-amber-600'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Mic className="w-4 h-4" /> Voice + Type
              </button>
              <button
                type="button"
                onClick={() => setInputMode('type')}
                className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-semibold cursor-pointer ${
                  inputMode === 'type'
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-amber-600 dark:border-amber-600'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Keyboard className="w-4 h-4" /> Type only
              </button>
            </div>
          </section>
        </div>

        {/* Quick Mic & Speaker Check */}
        <MicCheckPanel compact />

        {/* Privacy Confirmation (18+ adults only) */}
        {!privacyAcked && (
          <div className="rounded-2xl bg-stone-50 dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700 p-4 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-700 dark:text-slate-300">
              Before you begin (18+ adults only)
            </p>
            <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
              Your spoken or typed replies are sent to the server coach for tailored follow-ups and feedback. Voices play locally in your browser using one shared voice download (or your browser&apos;s built-in English voice on lightweight devices or when offline).
            </p>
            <label className="flex items-center gap-2.5 text-xs font-semibold text-stone-800 dark:text-slate-100 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={privacyAcked}
                onChange={(e) => {
                  if (e.target.checked) {
                    savePrivacyAck();
                    setPrivacyAcked(true);
                  }
                }}
                className="w-4 h-4 accent-amber-700 cursor-pointer"
              />
              I am 18 or older and ready to practise
            </label>
          </div>
        )}

        {/* Start Button */}
        <button
          type="button"
          onClick={() => startInterview(false)}
          className={`w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl text-base font-bold transition-colors cursor-pointer ${
            privacyAcked
              ? 'bg-amber-800 hover:bg-amber-900 text-amber-50'
              : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
          }`}
        >
          Knock on {selectedAnimal.name}&apos;s door
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
