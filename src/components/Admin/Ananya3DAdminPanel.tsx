import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Square, Volume2, AlertCircle } from 'lucide-react';
import { ANANYA_VOICE_CONFIG } from '@/src/constants/ananya3d';
import { KokoroTtsService, type KokoroProgressState } from '@/src/services/KokoroTtsService';
import { useAppStore } from '@/src/store/useAppStore';

const TEST_LINE =
  'Hello! Welcome to your interview. Tell me about a project or moment you feel proud of.';

export function Ananya3DAdminPanel() {
  const pushToast = useAppStore((s) => s.pushToast);

  const [speaking, setSpeaking] = useState(false);
  const [voiceState, setVoiceState] = useState<KokoroProgressState>(() =>
    KokoroTtsService.getState()
  );
  const [lastDelayMs, setLastDelayMs] = useState<number | null>(null);

  useEffect(() => KokoroTtsService.onProgress(setVoiceState), []);
  useEffect(() => KokoroTtsService.onSpeakingChange(setSpeaking), []);

  useEffect(() => {
    return () => {
      KokoroTtsService.stop();
    };
  }, []);

  const handleTalkTest = async () => {
    if (speaking) {
      KokoroTtsService.stop();
      return;
    }
    KokoroTtsService.unlockAudio();
    const ok = await KokoroTtsService.speak(TEST_LINE, {
      speed: 1.0,
      onStart: () => {
        setLastDelayMs(KokoroTtsService.getLastLatencyMs());
      },
      onFallback: (reason) => {
        pushToast(`Local voice unavailable (${reason}).`, 'warning');
      },
    });
    if (ok) {
      setLastDelayMs(KokoroTtsService.getLastLatencyMs());
    }
  };

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-base">Ananya On-Device Voice Check</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Ananya uses her aligned portrait frames with real-time audio lip-sync (zero GLB dependency). Her voice runs locally in the browser using Kokoro TTS (~{ANANYA_VOICE_CONFIG.kokoroEstimatedMb} MB first time, cached afterwards).
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleTalkTest()}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors shrink-0 ${
            speaking
              ? 'bg-rose-600 hover:bg-rose-700 text-white'
              : 'bg-sky-600 hover:bg-sky-700 text-white'
          }`}
        >
          {speaking ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          {speaking ? 'Stop test' : 'Test Ananya voice'}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-semibold text-slate-700 dark:text-slate-200">
          {voiceState.status === 'ready' ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          ) : voiceState.status === 'loading' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600" />
          ) : voiceState.status === 'failed' ? (
            <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 text-slate-500" />
          )}
          Status: {voiceState.status}
          {voiceState.status === 'loading' ? ` (${voiceState.progress}%)` : ''}
        </span>
        <span className="text-slate-500">
          Portrait calibration sliders are managed in the <strong>Portrait Calibration</strong> section below.
        </span>
        {lastDelayMs !== null && (
          <span className="tabular-nums text-slate-600 dark:text-slate-300 font-medium">
            First sentence synth: {lastDelayMs} ms
          </span>
        )}
      </div>

      {voiceState.status === 'failed' && voiceState.error && (
        <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2">
          {voiceState.error} — Interviews automatically fall back to Fish Audio / browser voice so learners are never blocked.
        </p>
      )}
    </div>
  );
}
