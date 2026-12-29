import { useEffect, useState } from 'react';
import { Play, Square, Volume2 } from 'lucide-react';
import {
  OWL_STATES,
  PROFESSOR_OWL_CONFIG,
  type BeakShape,
  type OwlState,
} from '@/src/constants/professorOwl';
import { KokoroTtsService, type KokoroProgressState } from '@/src/services/KokoroTtsService';
import { ProfessorOwlScene } from './ProfessorOwlScene';

const ALL_BEAK_SHAPES: BeakShape[] = ['closed', 'slight', 'mid', 'open', 'wide'];

export function OwlAdminPreview() {
  const [state, setState] = useState<OwlState>('idle');
  const [beakShape, setBeakShape] = useState<BeakShape>('closed');
  const [reducedMotion, setReducedMotion] = useState(false);
  const [testingTone, setTestingTone] = useState(false);
  const [testingVoice, setTestingVoice] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string>('');
  const [kokoroState, setKokoroState] = useState<KokoroProgressState>(() => KokoroTtsService.getState());

  useEffect(() => {
    const offProgress = KokoroTtsService.onProgress(setKokoroState);
    const offBeak = KokoroTtsService.onBeakShape((shape) => {
      setBeakShape(shape);
    });
    return () => {
      offProgress();
      offBeak();
      KokoroTtsService.stop();
    };
  }, []);

  function runTalkTest() {
    if (testingTone) {
      KokoroTtsService.stop();
      setTestingTone(false);
      setState('idle');
      return;
    }
    setVoiceNote('');
    setTestingVoice(false);
    setTestingTone(true);
    setState('speaking');
    KokoroTtsService.playTalkTest(() => {
      setTestingTone(false);
      setState('idle');
    });
  }

  async function runKokoroSample() {
    if (testingVoice) {
      KokoroTtsService.stop();
      setTestingVoice(false);
      setState('idle');
      return;
    }
    setTestingTone(false);
    setTestingVoice(true);
    setState('speaking');
    setVoiceNote(`Loading ${PROFESSOR_OWL_CONFIG.kokoroVoice} (Kokoro local worker)…`);
    KokoroTtsService.unlockAudio();

    const ok = await KokoroTtsService.speak(
      'Good evening! I am Professor Owl. Let us test all five beak shapes with clear spoken English.',
      {
        voice: PROFESSOR_OWL_CONFIG.kokoroVoice,
        speed: 1.0,
        onStart: () => setVoiceNote(`Playing Kokoro voice ${PROFESSOR_OWL_CONFIG.kokoroVoice}`),
        onEnd: () => {
          setTestingVoice(false);
          setState('idle');
          setVoiceNote('Finished playing sample.');
        },
        onFallback: (reason) => {
          setTestingVoice(false);
          setState('idle');
          setVoiceNote(`Kokoro unavailable (${reason}). In interviews, Browser voice takes over.`);
        },
      }
    );
    if (!ok) {
      setTestingVoice(false);
      setState('idle');
    }
  }

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
            Professor Owl Preview (Admin)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Voice: <span className="font-mono font-semibold">{PROFESSOR_OWL_CONFIG.kokoroVoice}</span> · 1600×900 multi-layer SVG · 5 audio-driven beak shapes
          </p>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={reducedMotion}
            onChange={(e) => setReducedMotion(e.target.checked)}
            className="w-4 h-4 accent-amber-700"
          />
          Reduced motion
        </label>
      </div>

      {/* Live 16:9 Stage */}
      <div className="max-w-3xl mx-auto">
        <ProfessorOwlScene
          state={state}
          beakShape={beakShape}
          reducedMotion={reducedMotion}
          className="border border-stone-300 dark:border-slate-700"
        />
      </div>

      {/* State Buttons */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Animation States (7)
        </p>
        <div className="flex flex-wrap gap-2">
          {OWL_STATES.map((s) => (
            <button
              key={s.id}
              type="button"
              title={s.description}
              onClick={() => {
                if (testingTone || testingVoice) {
                  KokoroTtsService.stop();
                  setTestingTone(false);
                  setTestingVoice(false);
                }
                setState(s.id);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                state === s.id
                  ? 'bg-amber-800 text-amber-50 border-amber-900'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Talk Test + Manual Beak Shape Inspector */}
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
            {testingVoice ? 'Stop voice' : `Test ${PROFESSOR_OWL_CONFIG.kokoroVoice}`}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
            Beak:
          </span>
          {ALL_BEAK_SHAPES.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => {
                setState('speaking');
                setBeakShape(b);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold border cursor-pointer ${
                beakShape === b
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
            ? `Downloading voice model… ${Math.round(kokoroState.progress)}%`
            : voiceNote}
        </p>
      )}
    </div>
  );
}
