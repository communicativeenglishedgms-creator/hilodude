import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  MessageCircle,
  PlayCircle,
  Scale,
  Square,
  Star,
  Users,
  Volume2,
} from 'lucide-react';
import type { JudgeId, QuestionLimit } from '@/src/types';
import {
  ANIMAL_CAST,
  DIFFICULTY_OPTIONS,
  getAnimalById,
  INTERVIEW_QUESTION_COUNTS,
  INTERVIEW_TOPICS,
  type AnimalId,
  type InterviewDifficulty,
} from '@/src/constants/animalCast';
import { KokoroTtsService } from '@/src/services/KokoroTtsService';
import { SpeechService } from '@/src/services/SpeechService';
import { AnimalInterviewScene } from '@/src/components/Interview/AnimalInterviewScene';
import { useAppStore, SELECTED_ANIMAL_KEY } from '@/src/store/useAppStore';
import { REAL_LIFE_SCENARIOS, type ScenarioDef } from '@/src/constants/scenarios';
import { loadScenarioProgress, RealLifeTalkHub } from '@/src/components/RealLifeTalk/RealLifeTalkHub';
import { ScenarioPreview } from '@/src/components/RealLifeTalk/ScenarioPreview';
import ScenarioSession from '@/src/components/RealLifeTalk/ScenarioSession';
import { REAL_LIFE_SCENARIO_HANDOFF_KEY } from '@/src/components/Town/TownDioramaStaticSvg';
import type { ConversationMode } from '@/src/services/RealLifeConversationEngine';

const FAV_ANIMAL_KEY = 'hilodude_fav_animal_v1';

function readSelectedAnimal(): AnimalId | null {
  try {
    const raw = localStorage.getItem(SELECTED_ANIMAL_KEY);
    if (!raw) return null;
    return ANIMAL_CAST.some((a) => a.id === raw) ? (raw as AnimalId) : null;
  } catch {
    return null;
  }
}

function saveSelectedAnimal(id: AnimalId) {
  try {
    localStorage.setItem(SELECTED_ANIMAL_KEY, id);
  } catch {
    // ignore
  }
}

function readFavAnimal(): AnimalId | null {
  try {
    const raw = localStorage.getItem(FAV_ANIMAL_KEY);
    if (!raw) return null;
    return ANIMAL_CAST.some((a) => a.id === raw) ? (raw as AnimalId) : null;
  } catch {
    return null;
  }
}

function saveFavAnimal(id: AnimalId | null) {
  try {
    if (id) localStorage.setItem(FAV_ANIMAL_KEY, id);
    else localStorage.removeItem(FAV_ANIMAL_KEY);
  } catch {
    // ignore
  }
}

const PRIMARY_TOPICS = [
  { id: 'hr', label: 'HR', icon: MessageCircle },
  { id: 'academic', label: 'College', icon: GraduationCap },
  { id: 'job', label: 'Job', icon: Briefcase },
  { id: 'teamwork', label: 'Teamwork', icon: Users },
  { id: 'opinions', label: 'Debate', icon: Scale },
] as const;

const EXTRA_TOPIC_IDS = ['everyday'] as const;

/**
 * Two-screen interview setup.
 * Screen 1: "Who do you want to talk to?"
 * Screen 2: "What shall we talk about?"
 */
export function InterviewSetupPage() {
  const {
    user,
    resumableInterview,
    interviewStartPhase,
    setInterviewStartPhase,
    setActiveSetup,
    setRoute,
  } = useAppStore();

  const [selectedScenario, setSelectedScenario] = useState<ScenarioDef | null>(null);
  const [activeScenarioSession, setActiveScenarioSession] = useState<{
    scene: ScenarioDef;
    mode: ConversationMode;
    lowPerf: boolean;
  } | null>(null);

  const [step, setStep] = useState<1 | 2>(1);
  const [favAnimalId, setFavAnimalId] = useState<AnimalId | null>(() => readFavAnimal());
  const [selectedAnimalId, setSelectedAnimalId] = useState<AnimalId>(
    () => readSelectedAnimal() || readFavAnimal() || 'hoot'
  );
  const [topicId, setTopicId] = useState<string>('hr');
  const [showMoreTopics, setShowMoreTopics] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [questionCount, setQuestionCount] = useState<3 | 6 | 9 | 12>(6);
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>('normal');
  const [typeOnly, setTypeOnly] = useState(false);
  const [playingSampleId, setPlayingSampleId] = useState<AnimalId | null>(null);

  useEffect(() => {
    try {
      const handoffId = window.sessionStorage.getItem(REAL_LIFE_SCENARIO_HANDOFF_KEY);
      if (handoffId) {
        window.sessionStorage.removeItem(REAL_LIFE_SCENARIO_HANDOFF_KEY);
        const found = REAL_LIFE_SCENARIOS.find((s) => s.id === handoffId);
        if (found) {
          setSelectedScenario(found);
          setInterviewStartPhase('reallife');
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [interviewStartPhase, setInterviewStartPhase]);

  useEffect(() => {
    return () => {
      KokoroTtsService.stop();
      SpeechService.stopSpeaking();
    };
  }, []);

  const orderedCast = [...ANIMAL_CAST].sort((a, b) => {
    if (a.id === favAnimalId) return -1;
    if (b.id === favAnimalId) return 1;
    return 0;
  });

  const selectedAnimal = getAnimalById(selectedAnimalId);
  const extraTopics = INTERVIEW_TOPICS.filter((t) => EXTRA_TOPIC_IDS.includes(t.id as (typeof EXTRA_TOPIC_IDS)[number]));

  function chooseAnimal(id: AnimalId) {
    setSelectedAnimalId(id);
    saveSelectedAnimal(id);
  }

  function toggleFavourite(id: AnimalId, e: React.MouseEvent) {
    e.stopPropagation();
    const next = favAnimalId === id ? null : id;
    setFavAnimalId(next);
    saveFavAnimal(next);
  }

  function playSample(id: AnimalId, e: React.MouseEvent) {
    e.stopPropagation();
    KokoroTtsService.stop();
    SpeechService.stopSpeaking();
    if (playingSampleId === id) {
      setPlayingSampleId(null);
      return;
    }
    const animal = getAnimalById(id);
    setPlayingSampleId(id);
    KokoroTtsService.unlockAudio();

    // Quick sample playback: use cached Kokoro if already loaded, otherwise crisp browser voice
    if (KokoroTtsService.getState().status === 'ready') {
      void KokoroTtsService.speak(animal.greetings[0], {
        voice: animal.kokoroVoice,
        speed: animal.speakingSpeed,
        onEnd: () => setPlayingSampleId((cur) => (cur === id ? null : cur)),
        onFallback: () => {
          SpeechService.speak(animal.greetings[0], {
            voiceProfileId: animal.judgeId,
            lang: animal.browserLang,
            rate: animal.browserRate,
            pitch: animal.browserPitch,
            onEnd: () => setPlayingSampleId((cur) => (cur === id ? null : cur)),
          });
        },
      });
    } else {
      SpeechService.speak(animal.greetings[0], {
        voiceProfileId: animal.judgeId,
        lang: animal.browserLang,
        rate: animal.browserRate,
        pitch: animal.browserPitch,
        onEnd: () => setPlayingSampleId((cur) => (cur === id ? null : cur)),
      });
    }
  }

  function handleContinueLast() {
    if (!resumableInterview) return;
    KokoroTtsService.stop();
    SpeechService.stopSpeaking();
    KokoroTtsService.unlockAudio();
    const savedKey = String(resumableInterview.judgeId || '');
    const matchedKnown = savedKey
      ? ANIMAL_CAST.find((a) => a.id === savedKey || a.judgeId === savedKey)
      : null;
    const resumeAnimal = matchedKnown || getAnimalById(selectedAnimalId);
    saveSelectedAnimal(resumeAnimal.id);
    setSelectedAnimalId(resumeAnimal.id);
    const matchedTopic = INTERVIEW_TOPICS.find(
      (t) => t.label.toLowerCase() === String(resumableInterview.subject || '').toLowerCase()
    );
    setActiveSetup({
      topicType: resumableInterview.topicType || 'english',
      subject: resumableInterview.subject || matchedTopic?.label || 'HR Round',
      topicId: matchedTopic?.id || topicId,
      judgeId: resumeAnimal.judgeId as JudgeId,
      animalId: resumeAnimal.id,
      difficulty,
      questionLimit: (resumableInterview.questionLimit as QuestionLimit) || 6,
      cameraEnabled: false,
      audioOnly: !typeOnly,
      typedMode: typeOnly,
      resumeInterview: resumableInterview,
    });
    setRoute('interview-live');
  }

  function handleStart() {
    KokoroTtsService.stop();
    SpeechService.stopSpeaking();
    KokoroTtsService.unlockAudio();
    const chosen = getAnimalById(selectedAnimalId);
    saveSelectedAnimal(chosen.id);
    const topicObj = INTERVIEW_TOPICS.find((t) => t.id === topicId) || INTERVIEW_TOPICS[0];
    setActiveSetup({
      topicType: 'english',
      subject: topicObj.label,
      topicId: topicObj.id,
      judgeId: chosen.judgeId as JudgeId,
      animalId: chosen.id,
      difficulty,
      questionLimit: questionCount,
      cameraEnabled: false,
      audioOnly: !typeOnly,
      typedMode: typeOnly,
    });
    setRoute('interview-live');
  }

  if (activeScenarioSession) {
    return (
      <ScenarioSession
        scene={activeScenarioSession.scene}
        initialMode={activeScenarioSession.mode}
        lowPerf={activeScenarioSession.lowPerf}
        onExit={() => {
          setActiveScenarioSession(null);
          setSelectedScenario(null);
        }}
        onPickAnother={() => {
          setActiveScenarioSession(null);
          setSelectedScenario(null);
        }}
      />
    );
  }

  if (interviewStartPhase === 'reallife') {
    const progress = loadScenarioProgress();
    if (selectedScenario) {
      return (
        <ScenarioPreview
          scene={selectedScenario}
          completedCount={Object.keys(progress.completed).length}
          progressMap={progress.completed}
          userXp={user?.xp ?? 0}
          bypassLock={user?.role === 'admin'}
          onBack={() => setSelectedScenario(null)}
          onStart={(mode, lowPerf) =>
            setActiveScenarioSession({ scene: selectedScenario, mode, lowPerf })
          }
        />
      );
    }
    return (
      <RealLifeTalkHub
        onBack={() => setInterviewStartPhase('setup')}
        onSelectScenario={(scene) => setSelectedScenario(scene)}
      />
    );
  }

  if (step === 1) {
    return (
      <div className="max-w-5xl mx-auto px-1 sm:px-0 py-3 sm:py-6 space-y-6 overflow-x-clip">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setRoute('home')}
              aria-label="Back to home"
              className="min-h-[48px] min-w-[48px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white tracking-tight">
              Who do you want to talk to?
            </h1>
          </div>

          {resumableInterview && (
            <button
              type="button"
              onClick={handleContinueLast}
              className="min-h-[48px] px-4 rounded-xl border border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <PlayCircle className="w-4 h-4" /> Continue last interview
            </button>
          )}
        </div>

        {/* Balanced 5-card layout: 5 across on desktop, 3+2 centered on tablet, 2+2+1 centered on phones — Leo is never orphaned */}
        <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
          {orderedCast.map((animal) => {
            const isFav = favAnimalId === animal.id;
            const isSelected = selectedAnimalId === animal.id;
            const isPlaying = playingSampleId === animal.id;
            return (
              <div
                key={animal.id}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`Choose ${animal.name}, ${animal.role}`}
                onClick={() => chooseAnimal(animal.id)}
                onDoubleClick={() => {
                  chooseAnimal(animal.id);
                  setStep(2);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    chooseAnimal(animal.id);
                  }
                }}
                className={`group relative w-[calc(50%-0.375rem)] sm:w-[calc(33.333%-0.7rem)] lg:w-[calc(20%-0.8rem)] max-w-[236px] min-w-[136px] rounded-2xl overflow-hidden border-2 bg-white dark:bg-slate-900 shadow-sm cursor-pointer transition-all flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 ${
                  isSelected
                    ? 'border-amber-600 ring-2 ring-amber-500/40 bg-amber-50/70 dark:bg-amber-950/30 shadow-md'
                    : 'border-slate-200 dark:border-slate-800 hover:border-amber-500/80'
                }`}
              >
                <div className="w-full aspect-square overflow-hidden bg-[#231812] p-1">
                  <AnimalInterviewScene animalId={animal.id} portraitBust />
                </div>

                {/* Favourite star */}
                <button
                  type="button"
                  onClick={(e) => toggleFavourite(animal.id, e)}
                  aria-label={isFav ? `Remove ${animal.name} from favourites` : `Save ${animal.name} as favourite`}
                  aria-pressed={isFav}
                  className="absolute top-2 left-2 min-w-[38px] min-h-[38px] rounded-full bg-stone-950/70 hover:bg-stone-950/90 text-white flex items-center justify-center cursor-pointer"
                >
                  <Star className={`w-4 h-4 ${isFav ? 'fill-amber-400 text-amber-400' : 'text-stone-200'}`} />
                </button>

                {/* Voice preview speaker button */}
                <button
                  type="button"
                  onClick={(e) => playSample(animal.id, e)}
                  aria-label={isPlaying ? `Stop ${animal.name} voice preview` : `Hear ${animal.name} voice preview`}
                  aria-pressed={isPlaying}
                  className={`absolute top-2 right-2 min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center cursor-pointer ${
                    isPlaying
                      ? 'bg-amber-600 text-white'
                      : 'bg-stone-950/70 hover:bg-stone-950/90 text-white'
                  }`}
                >
                  {isPlaying ? <Square className="w-3.5 h-3.5 fill-current" /> : <Volume2 className="w-4 h-4" />}
                </button>

                <div className="py-3 px-2.5 text-center flex-1 flex flex-col justify-between gap-1">
                  <div>
                    <p className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white leading-tight flex items-center justify-center gap-1.5">
                      <span>{animal.name}</span>
                      {isSelected && (
                        <span
                          aria-hidden="true"
                          className="w-4 h-4 rounded-full bg-amber-600 text-white inline-flex items-center justify-center shrink-0"
                        >
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </p>
                    <p className="text-xs font-semibold text-amber-800 dark:text-amber-400 leading-snug mt-0.5">
                      {animal.role}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Clear Continue button bound to exact selected character */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              KokoroTtsService.stop();
              SpeechService.stopSpeaking();
              setStep(2);
            }}
            className="w-full sm:w-auto min-w-[260px] min-h-[54px] px-7 rounded-2xl bg-amber-800 hover:bg-amber-900 text-amber-50 font-display font-bold text-lg inline-flex items-center justify-center gap-2.5 shadow-md cursor-pointer"
          >
            <span>Continue with {selectedAnimal.name}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  // SCREEN 2: "What shall we talk about?" — fits cleanly with NO scrolling needed to reach Start
  return (
    <div className="max-w-2xl mx-auto px-1 sm:px-0 py-3 sm:py-6 space-y-5 overflow-x-clip">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setStep(1)}
          className="min-h-[48px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-5 h-5" /> Back
        </button>

        {/* Selected character at the top */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-12 h-12 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-[#231812] shrink-0">
            <AnimalInterviewScene animalId={selectedAnimal.id} portraitBust />
          </div>
          <span className="font-display font-bold text-lg sm:text-xl text-slate-900 dark:text-white truncate">
            {selectedAnimal.name}
          </span>
        </div>
      </div>

      <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white text-center tracking-tight">
        What shall we talk about?
      </h1>

      {/* 5 core interview rounds: HR, College, Job, Teamwork, Debate */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
        {PRIMARY_TOPICS.map(({ id, label, icon: Icon }) => {
          const active = topicId === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTopicId(id)}
              className={`min-h-[72px] sm:min-h-[96px] p-4 rounded-2xl border-2 flex sm:flex-col items-center justify-center gap-3 text-base sm:text-lg font-bold transition-colors cursor-pointer ${
                active
                  ? 'border-amber-700 bg-amber-50 dark:bg-amber-950/45 text-amber-950 dark:text-amber-100'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-amber-400'
              }`}
            >
              <Icon className="w-6 h-6 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Small "More topics" link */}
      <div className="text-center space-y-3">
        <button
          type="button"
          onClick={() => setShowMoreTopics((v) => !v)}
          className="text-sm font-semibold text-amber-800 dark:text-amber-400 hover:underline inline-flex items-center gap-1 min-h-[40px] px-2 cursor-pointer"
        >
          More topics
          {showMoreTopics ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showMoreTopics && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {extraTopics.map((t) => {
              const active = topicId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTopicId(t.id)}
                  className={`min-h-[48px] px-3 py-2 rounded-xl border text-sm font-semibold cursor-pointer ${
                    active
                      ? 'border-amber-700 bg-amber-50 dark:bg-amber-950/45 text-amber-950 dark:text-amber-100'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* One big Start button — always reachable without scrolling */}
      <button
        type="button"
        onClick={handleStart}
        className="w-full min-h-[58px] rounded-2xl bg-amber-800 hover:bg-amber-900 text-amber-50 font-display font-bold text-xl inline-flex items-center justify-center gap-2.5 shadow-md cursor-pointer"
      >
        Start
        <ArrowRight className="w-5 h-5" />
      </button>

      {/* Options (closed by default: 6 questions, Normal, Voice + Type) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setOptionsOpen((v) => !v)}
          aria-expanded={optionsOpen}
          className="w-full min-h-[48px] px-4 flex items-center justify-between text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <span>Options ({questionCount} questions · {difficulty} · {typeOnly ? 'Type only' : 'Voice + Type'})</span>
          {optionsOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {optionsOpen && (
          <div className="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Questions</p>
              <div className="grid grid-cols-4 gap-2">
                {INTERVIEW_QUESTION_COUNTS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setQuestionCount(n)}
                    className={`min-h-[48px] rounded-xl border text-base font-bold tabular-nums cursor-pointer ${
                      questionCount === n
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-amber-600 dark:border-amber-600'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Difficulty</p>
              <div className="grid grid-cols-3 gap-2">
                {DIFFICULTY_OPTIONS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDifficulty(d.id)}
                    className={`min-h-[48px] rounded-xl border text-sm font-bold cursor-pointer ${
                      difficulty === d.id
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-amber-600 dark:border-amber-600'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between min-h-[48px] cursor-pointer">
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Typing only
              </span>
              <input
                type="checkbox"
                checked={typeOnly}
                onChange={(e) => setTypeOnly(e.target.checked)}
                className="w-5 h-5 accent-amber-700 cursor-pointer"
              />
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
