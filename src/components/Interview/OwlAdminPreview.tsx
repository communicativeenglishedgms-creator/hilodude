import { useEffect, useState } from 'react';
import { Play, Square, Volume2 } from 'lucide-react';
import {
  ALL_IDLE_HABITS,
  ALL_INTERVIEW_STATES,
  ANIMAL_CAST,
  getAnimalById,
  type AnimalId,
  type IdleHabit,
  type InterviewState,
  type MouthBeakShape,
} from '@/src/constants/animalCast';
import { isWeakDevice, KokoroTtsService, type KokoroProgressState } from '@/src/services/KokoroTtsService';
import { AnimalInterviewScene } from './AnimalInterviewScene';

const ALL_SHAPES: MouthBeakShape[] = ['closed', 'slight', 'mid', 'open', 'round', 'wide'];

export function OwlAdminPreview() {
  const [animalId, setAnimalId] = useState<AnimalId>('hoot');
  const [state, setState] = useState<InterviewState>('idle');
  const [forcedHabit, setForcedHabit] = useState<IdleHabit | null>(null);
  const [mouthShape, setMouthShape] = useState<MouthBeakShape>('closed');
  const [reducedMotion, setReducedMotion] = useState(false);
  const [testingTone, setTestingTone] = useState(false);
  const [testingVoice, setTestingVoice] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string>('');
  const [kokoroState, setKokoroState] = useState<KokoroProgressState>(() => KokoroTtsService.getState());

  const animal = getAnimalById(animalId);
  const weak = isWeakDevice();

  useEffect(() => {
    const offProgress = KokoroTtsService.onProgress(setKokoroState);
    const offBeak = KokoroTtsService.onBeakShape((shape) => {
      setMouthShape(shape);
    });
    return () => {
      offProgress();
      offBeak();
      KokoroTtsService.stop();
    };
  }, []);

  function stopAnyAudio() {
    KokoroTtsService.stop();
    setTestingTone(false);
    setTestingVoice(false);
  }

  function runTalkTest() {
    if (testingTone) {
      stopAnyAudio();
      setState('idle');
      return;
    }
    setVoiceNote('');
    setTestingVoice(false);
    setForcedHabit(null);
    setTestingTone(true);
    setState('speaking');
    KokoroTtsService.playTalkTest(() => {
      setTestingTone(false);
      setState('idle');
    });
  }

  async function runKokoroSample() {
    if (testingVoice) {
      stopAnyAudio();
      setState('idle');
      return;
    }
    setTestingTone(false);
    setForcedHabit(null);
    setTestingVoice(true);
    setState('speaking');
    setVoiceNote(`Loading ${animal.name} (${animal.kokoroVoice} @ ${animal.speakingSpeed.toFixed(2)}×)…`);
    KokoroTtsService.unlockAudio();

    const ok = await KokoroTtsService.speak(animal.adminSampleLine, {
      voice: animal.kokoroVoice,
      speed: animal.speakingSpeed,
      onStart: () => setVoiceNote(`Playing ${animal.name} — ${animal.kokoroVoice} (${animal.speakingSpeed.toFixed(2)}×)`),
      onEnd: () => {
        setTestingVoice(false);
        setState('idle');
        setVoiceNote(`Finished playing ${animal.name}.`);
      },
      onFallback: (reason) => {
        setTestingVoice(false);
        setState('idle');
        setVoiceNote(`Kokoro unavailable (${reason}). Interviews fall back to Browser voice.`);
      },
    });
    if (!ok) {
      setTestingVoice(false);
      setState('idle');
    }
  }

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-4 overflow-x-clip">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
            Animal Cast Preview (Admin)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {animal.name} ({animal.species}) · Voice:{' '}
            <span className="font-mono font-semibold">{animal.kokoroVoice}</span> · Speed:{' '}
            <span className="font-mono tabular-nums">{animal.speakingSpeed.toFixed(2)}×</span> ·{' '}
            {weak ? 'Weak device (Browser voice)' : 'Shared Kokoro cache'}
          </p>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={reducedMotion}
            onChange={(e) => setReducedMotion(e.target.checked)}
            className="w-4 h-4 accent-amber-700"
          />
          Reduced motion
        </label>
      </div>

      {/* 7-Character Cast Selector */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Cast (7)
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
          {ANIMAL_CAST.map((c) => {
            const active = c.id === animalId;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  stopAnyAudio();
                  setAnimalId(c.id);
                  setForcedHabit(null);
                  setVoiceNote('');
                }}
                className={`px-2.5 py-2 rounded-xl text-left border transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-800 text-amber-50 border-amber-900'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700'
                }`}
              >
                <p className="text-xs font-bold truncate">{c.name}</p>
                <p className={`text-[10px] font-mono truncate ${active ? 'text-amber-200' : 'text-slate-500 dark:text-slate-400'}`}>
                  {c.kokoroVoice}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Full-Bleed Stage */}
      <div className="w-full max-w-4xl mx-auto aspect-video rounded-2xl overflow-hidden border border-stone-300 dark:border-slate-700">
        <AnimalInterviewScene
          animalId={animalId}
          state={state}
          mouthShape={mouthShape}
          forcedHabit={forcedHabit}
          reducedMotion={reducedMotion}
        />
      </div>

      {/* 8 State Buttons */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Animation States (8)
        </p>
        <div className="flex flex-wrap gap-1.5">
          {ALL_INTERVIEW_STATES.map((s) => (
            <button
              key={s.id}
              type="button"
              title={s.description}
              onClick={() => {
                stopAnyAudio();
                setForcedHabit(null);
                setState(s.id);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                state === s.id && !forcedHabit
                  ? 'bg-amber-800 text-amber-50 border-amber-900'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Idle Habits Preview */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Idle Habits (preview any)
        </p>
        <div className="flex flex-wrap gap-1.5">
          {ALL_IDLE_HABITS.map((h) => {
            const supported = animal.habits.includes(h.id);
            return (
              <button
                key={h.id}
                type="button"
                disabled={!supported}
                onClick={() => {
                  stopAnyAudio();
                  setState('idle');
                  setForcedHabit((prev) => (prev === h.id ? null : h.id));
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                  forcedHabit === h.id
                    ? 'bg-emerald-700 text-white border-emerald-800'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {h.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Talk Test + Kokoro Voice + 6 Mouth Shapes */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={runTalkTest}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
          >
            {testingTone ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            {testingTone ? 'Stop Talk test' : 'Talk test'}
          </button>
          <button
            type="button"
            onClick={() => void runKokoroSample()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            {testingVoice ? 'Stop voice' : `Test ${animal.kokoroVoice}`}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
            Mouth (6):
          </span>
          {ALL_SHAPES.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => {
                setForcedHabit(null);
                setState('speaking');
                setMouthShape(b);
              }}
              className={`px-2 py-1 rounded-lg text-[11px] font-mono font-semibold border cursor-pointer ${
                mouthShape === b
                  ? 'bg-amber-600 text-white border-amber-700'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      </div>

      {(voiceNote || kokoroState.status === 'loading') && (
        <p className="text-xs text-slate-600 dark:text-slate-300 font-mono">
          {kokoroState.status === 'loading'
            ? `Downloading shared voice model… ${Math.round(kokoroState.progress)}%`
            : voiceNote}
        </p>
      )}
    </div>
  );
}
