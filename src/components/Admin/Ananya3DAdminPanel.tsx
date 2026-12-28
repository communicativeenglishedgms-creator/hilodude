import { useEffect, useState } from 'react';
import { RotateCcw, Save, Square, Volume2 } from 'lucide-react';
import { AnanyaAvatar3D } from '@/src/components/InterviewRoom/AnanyaAvatar3D';
import {
  ANANYA_3D_BOUNDS,
  DEFAULT_ANANYA_3D_CONFIG,
  sanitizeAnanya3DConfig,
  type Ananya3DConfig,
} from '@/src/constants/ananya3d';
import { DataService } from '@/src/services/DataService';
import { KokoroTtsService, type KokoroProgressState } from '@/src/services/KokoroTtsService';
import { useAppStore } from '@/src/store/useAppStore';

interface SliderMeta {
  key: keyof Ananya3DConfig;
  label: string;
  step: number;
  unit?: string;
}

const SLIDERS: Array<{ group: string; items: SliderMeta[] }> = [
  {
    group: 'Avatar',
    items: [
      { key: 'avatarScale', label: 'Size', step: 0.01, unit: '×' },
      { key: 'avatarY', label: 'Height', step: 0.01, unit: 'm' },
    ],
  },
  {
    group: 'Desk',
    items: [
      { key: 'deskY', label: 'Desk height', step: 0.01, unit: 'm' },
      { key: 'deskZ', label: 'Desk distance', step: 0.01, unit: 'm' },
    ],
  },
  {
    group: 'Camera',
    items: [
      { key: 'cameraY', label: 'Camera height', step: 0.01, unit: 'm' },
      { key: 'cameraZ', label: 'Camera distance', step: 0.02, unit: 'm' },
      { key: 'cameraFov', label: 'Field of view', step: 1, unit: '°' },
    ],
  },
  {
    group: 'Lights',
    items: [
      { key: 'keyLightIntensity', label: 'Key light (right window)', step: 0.05 },
      { key: 'fillLightIntensity', label: 'Fill light (left)', step: 0.05 },
      { key: 'rimLightIntensity', label: 'Rim light', step: 0.05 },
    ],
  },
];

const TEST_LINE =
  'Hello! Welcome to your interview. Tell me about a project or moment you feel proud of.';

export function Ananya3DAdminPanel() {
  const savedRaw = useAppStore((s) => s.settings.ananya3dConfig) as
    | Partial<Ananya3DConfig>
    | undefined;
  const setSettings = useAppStore((s) => s.setSettings);
  const pushToast = useAppStore((s) => s.pushToast);

  const [draft, setDraft] = useState<Ananya3DConfig>(() => sanitizeAnanya3DConfig(savedRaw));
  const [saving, setSaving] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceState, setVoiceState] = useState<KokoroProgressState>(() =>
    KokoroTtsService.getState()
  );
  const [lastDelayMs, setLastDelayMs] = useState<number | null>(null);
  const [stageStatus, setStageStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');

  useEffect(() => {
    setDraft(sanitizeAnanya3DConfig(savedRaw));
  }, [savedRaw]);

  useEffect(() => KokoroTtsService.onProgress(setVoiceState), []);
  useEffect(() => KokoroTtsService.onSpeakingChange(setSpeaking), []);

  useEffect(() => {
    return () => {
      KokoroTtsService.stop();
    };
  }, []);

  const handleChange = (key: keyof Ananya3DConfig, value: number) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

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

  const handleSave = async () => {
    setSaving(true);
    try {
      const clean = sanitizeAnanya3DConfig(draft);
      const res = await DataService.saveSettings({
        ananya3dConfig: clean as unknown as Record<string, number>,
      });
      if (res?.settings) {
        setSettings(res.settings);
      }
      pushToast('Saved Ananya 3D settings for all users.', 'success');
    } catch {
      pushToast('Could not save 3D settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setDraft({ ...DEFAULT_ANANYA_3D_CONFIG });
  };

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-base">Ananya 3D Avatar Preview &amp; Calibration</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Live TalkingHead + HeadAudio + on-device Kokoro TTS. Saved sliders apply to every user in Ananya’s room.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleTalkTest()}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              speaking
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-sky-600 hover:bg-sky-700 text-white'
            }`}
          >
            {speaking ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            {speaking ? 'Stop test' : 'Talk test'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving…' : 'Save for all users'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-2">
          <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-stone-900">
            <AnanyaAvatar3D
              firstName="Ananya"
              activity={speaking ? 'speaking' : 'idle'}
              emotion="pleased"
              isSpeaking={speaking}
              configOverride={draft}
              savedConfig={savedRaw}
              onStatusChange={(st) => setStageStatus(st)}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>
              3D stage: <strong className="text-slate-700 dark:text-slate-200">{stageStatus}</strong>
              {' · '}Voice: <strong className="text-slate-700 dark:text-slate-200">{voiceState.status}</strong>
              {voiceState.status === 'loading' ? ` (${voiceState.progress}%)` : ''}
            </span>
            {lastDelayMs !== null && (
              <span className="tabular-nums">First sentence synth: {lastDelayMs} ms</span>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
          {SLIDERS.map((section) => (
            <div
              key={section.group}
              className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 p-3 space-y-2.5"
            >
              <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                {section.group}
              </div>
              {section.items.map((item) => {
                const [min, max] = ANANYA_3D_BOUNDS[item.key];
                const val = draft[item.key];
                return (
                  <label key={item.key} className="block space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-200">{item.label}</span>
                      <span className="tabular-nums font-semibold text-slate-600 dark:text-slate-300">
                        {item.step >= 1 ? Math.round(val) : val.toFixed(2)}
                        {item.unit || ''}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      step={item.step}
                      value={val}
                      onChange={(e) => handleChange(item.key, Number(e.target.value))}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                  </label>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
