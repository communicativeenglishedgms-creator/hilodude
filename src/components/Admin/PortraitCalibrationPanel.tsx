import { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Play, RotateCcw, Save, Square, Volume2, Waves } from 'lucide-react';
import {
  CHARACTER_SLUGS,
  CHARACTER_TO_JUDGE_ID,
  DEFAULT_PORTRAIT_CALIBRATION,
  getMaxAllowedCalScale,
  getPortraitCalibration,
  type CharacterSlug,
  type MouthShape,
  type PortraitCalibration,
  type PortraitFrameKey,
} from '@/src/constants/portraitRig';
import {
  IllustratedOffice,
  type FrameLoadDiagnostics,
} from '@/src/components/InterviewRoom/IllustratedOffice';
import { SpeechService } from '@/src/services/SpeechService';
import { DataService } from '@/src/services/DataService';
import { useAppStore } from '@/src/store/useAppStore';

const SLUG_LABELS: Record<CharacterSlug, string> = {
  ananya: 'Ananya',
  rohan: 'Rohan',
  nandhini: 'Nandhini',
  karthik: 'Karthik',
};

const FRAME_BUTTONS: Array<{ id: 'auto' | PortraitFrameKey; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'base', label: 'Base' },
  { id: 'mid', label: 'Mid' },
  { id: 'open', label: 'Open' },
  { id: 'round', label: 'Round' },
  { id: 'blink', label: 'Blink' },
];

export function PortraitCalibrationPanel() {
  const settings = useAppStore((s) => s.settings);
  const setSettings = useAppStore((s) => s.setSettings);

  const [selectedSlug, setSelectedSlug] = useState<CharacterSlug>('ananya');
  const [frameMode, setFrameMode] = useState<'auto' | PortraitFrameKey>('auto');
  const [showGuides, setShowGuides] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [testingMode, setTestingMode] = useState<'none' | 'tone' | 'voice'>('none');
  const [blinkPulse, setBlinkPulse] = useState(false);
  const blinkTimerRef = useRef<number | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const [mouthShape, setMouthShape] = useState<MouthShape>('closed');
  const [diag, setDiag] = useState<FrameLoadDiagnostics | null>(null);

  const [draftMap, setDraftMap] = useState<Record<CharacterSlug, PortraitCalibration>>(() => {
    const saved = settings.portraitCalibration as Record<string, Partial<PortraitCalibration>> | undefined;
    return {
      ananya: getPortraitCalibration('ananya', saved),
      rohan: getPortraitCalibration('rohan', saved),
      nandhini: getPortraitCalibration('nandhini', saved),
      karthik: getPortraitCalibration('karthik', saved),
    };
  });

  useEffect(() => {
    const saved = settings.portraitCalibration as Record<string, Partial<PortraitCalibration>> | undefined;
    if (!saved) return;
    setDraftMap({
      ananya: getPortraitCalibration('ananya', saved),
      rohan: getPortraitCalibration('rohan', saved),
      nandhini: getPortraitCalibration('nandhini', saved),
      karthik: getPortraitCalibration('karthik', saved),
    });
  }, [settings.portraitCalibration]);

  useEffect(() => {
    const unsubLevel = SpeechService.onAudioLevel(setAudioLevel);
    const unsubMouth = SpeechService.onMouthShape(setMouthShape);
    return () => {
      unsubLevel();
      unsubMouth();
      if (blinkTimerRef.current !== null) window.clearTimeout(blinkTimerRef.current);
      SpeechService.stopSpeaking();
    };
  }, []);

  const current = draftMap[selectedSlug];
  const judgeId = CHARACTER_TO_JUDGE_ID[selectedSlug];
  const maxCalScale = Math.max(1, getMaxAllowedCalScale(selectedSlug));

  useEffect(() => {
    SpeechService.setLipSyncDelayMs(current.delayMs);
  }, [current.delayMs]);

  function updateField<K extends keyof PortraitCalibration>(key: K, value: PortraitCalibration[K]) {
    setSaveMsg(null);
    setDraftMap((prev) => ({
      ...prev,
      [selectedSlug]: {
        ...prev[selectedSlug],
        [key]: value,
      },
    }));
  }

  function handleResetCharacter() {
    setSaveMsg(null);
    setDraftMap((prev) => ({
      ...prev,
      [selectedSlug]: { ...DEFAULT_PORTRAIT_CALIBRATION[selectedSlug] },
    }));
  }

  async function handleSaveAll() {
    setSaving(true);
    setSaveMsg(null);
    try {
      const res = await DataService.saveSettings({
        portraitCalibration: draftMap as unknown as Record<string, Record<string, number | boolean>>,
      });
      if (res?.settings) {
        setSettings(res.settings);
      }
      setSaveMsg('Saved for all users.');
    } catch (err) {
      setSaveMsg(err instanceof Error ? `Save failed: ${err.message}` : 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  /** Step 10 primary test: local synthesized speech-cadence tone — zero API credits spent. */
  function handleTalkTestTone() {
    setFrameMode('auto');
    setTestingMode('tone');
    SpeechService.setLipSyncDelayMs(current.delayMs);
    SpeechService.playSyncTest(() => setTestingMode('none'));
  }

  /** Optional live voice preview using the character's configured TTS voice. */
  function handleVoicePreview() {
    setFrameMode('auto');
    setTestingMode('voice');
    SpeechService.unlockAudio();
    SpeechService.setLipSyncDelayMs(current.delayMs);
    SpeechService.speak('Hello, welcome to your interview. Tell me a little about yourself.', {
      voiceProfileId: judgeId,
      isFixedLine: true,
      onEnd: () => setTestingMode('none'),
    });
  }

  function handleBlinkTest() {
    setFrameMode('auto');
    setBlinkPulse(true);
    if (blinkTimerRef.current !== null) window.clearTimeout(blinkTimerRef.current);
    blinkTimerRef.current = window.setTimeout(() => {
      setBlinkPulse(false);
      blinkTimerRef.current = null;
    }, 220);
  }

  function handleStopTest() {
    SpeechService.stopSpeaking();
    setTestingMode('none');
  }

  const sliderRows = useMemo(
    () => [
      { group: 'Size, Position & Desk (all 5 frames move together)', items: [
        { key: 'scale' as const, label: 'Size (max 1.5× pixels)', min: 0.7, max: maxCalScale, step: 0.01, unit: '×' },
        { key: 'offsetX' as const, label: 'Position X', min: -220, max: 220, step: 1, unit: 'px' },
        { key: 'offsetY' as const, label: 'Position Y', min: -220, max: 220, step: 1, unit: 'px' },
        { key: 'deskTopY' as const, label: 'Desk Height (Y)', min: 540, max: 720, step: 2, unit: 'px' },
      ]},
      { group: 'Mouth Soft Patch', items: [
        { key: 'mouthCx' as const, label: 'Mouth X', min: 25, max: 75, step: 0.2, unit: '%' },
        { key: 'mouthCy' as const, label: 'Mouth Y', min: 20, max: 90, step: 0.2, unit: '%' },
        { key: 'mouthRx' as const, label: 'Mouth W', min: 3, max: 22, step: 0.2, unit: '%' },
        { key: 'mouthRy' as const, label: 'Mouth H', min: 2, max: 18, step: 0.2, unit: '%' },
      ]},
      { group: 'Eye Blink Soft Patch', items: [
        { key: 'eyeCx' as const, label: 'Eye X', min: 25, max: 75, step: 0.2, unit: '%' },
        { key: 'eyeCy' as const, label: 'Eye Y', min: 15, max: 80, step: 0.2, unit: '%' },
        { key: 'eyeRx' as const, label: 'Eye W', min: 5, max: 28, step: 0.2, unit: '%' },
        { key: 'eyeRy' as const, label: 'Eye H', min: 2, max: 16, step: 0.2, unit: '%' },
      ]},
      { group: 'Blend & Audio Sync', items: [
        { key: 'softCore' as const, label: 'Edge Hold', min: 25, max: 80, step: 1, unit: '%' },
        { key: 'delayMs' as const, label: 'Sync Delay', min: -150, max: 250, step: 5, unit: 'ms' },
      ]},
    ],
    [maxCalScale]
  );

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-base">Interviewer Portraits, Desk &amp; Lip-Sync Preview</h3>
          <p className="text-xs text-slate-500">
            Inspect every frame, run local Talk &amp; Blink tests, adjust size, position, mouth/eye patches, desk height, and sync delay, then save for all users.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetCharacter}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset {SLUG_LABELS[selectedSlug]}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveAll()}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving…' : 'Save for all users'}
          </button>
        </div>
      </div>

      {saveMsg && (
        <p className={`text-xs font-semibold ${saveMsg.includes('failed') ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-300'}`}>
          {saveMsg}
        </p>
      )}

      {/* Character Selector */}
      <div className="flex flex-wrap gap-2">
        {CHARACTER_SLUGS.map((slug) => (
          <button
            key={slug}
            type="button"
            onClick={() => {
              setSelectedSlug(slug);
              setSaveMsg(null);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              selectedSlug === slug
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
            }`}
          >
            {SLUG_LABELS[slug]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4 items-start">
        {/* Live Stage Preview */}
        <div className="xl:col-span-3 space-y-3">
          <div className="aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100">
            <IllustratedOffice
              judgeId={judgeId}
              activity={testingMode !== 'none' ? 'speaking' : 'idle'}
              emotion="neutral"
              viseme="rest"
              forceBlink={blinkPulse}
              forceFrame={frameMode === 'auto' ? null : frameMode}
              calibrationOverride={current}
              showMaskGuides={showGuides}
              onFrameDiagnostics={setDiag}
            />
          </div>

          {/* Frame buttons + Guides */}
          <div className="flex flex-wrap items-center gap-2">
            {FRAME_BUTTONS.map((fb) => (
              <button
                key={fb.id}
                type="button"
                onClick={() => setFrameMode(fb.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  frameMode === fb.id
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                {fb.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setShowGuides((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border inline-flex items-center gap-1 cursor-pointer ${
                showGuides
                  ? 'bg-amber-100 border-amber-300 text-amber-900 dark:bg-amber-950/50 dark:border-amber-700 dark:text-amber-200'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Guides
            </button>
          </div>

          {/* Talk test (local tone), Blink test, Optional voice preview */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleTalkTestTone}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Waves className="w-3.5 h-3.5" />
              Talk test (local tone)
            </button>
            <button
              type="button"
              onClick={handleBlinkTest}
              className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              Blink test
            </button>
            <button
              type="button"
              onClick={handleVoicePreview}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Voice preview
            </button>
            {testingMode !== 'none' && (
              <button
                type="button"
                onClick={handleStopTest}
                className="px-3 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
                Stop
              </button>
            )}
            <label className="ml-auto flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={current.lipSyncEnabled}
                onChange={(e) => updateField('lipSyncEnabled', e.target.checked)}
                className="w-4 h-4 accent-indigo-600"
              />
              Enable lip-sync &amp; blink
            </label>
          </div>

          {/* Live Web Audio Meter */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 px-3 py-2.5 flex items-center gap-3 text-xs">
            <Play className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <div className="flex-1 h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-[width] duration-75"
                style={{ width: `${Math.round(Math.min(1, audioLevel) * 100)}%` }}
              />
            </div>
            <span className="font-mono font-bold uppercase w-14 text-right">{mouthShape}</span>
          </div>

          {/* Loaded frame & alignment diagnostics */}
          {diag && diag.slug === selectedSlug && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className={`px-2 py-1 rounded-md border font-bold ${diag.officeLoaded ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
                office.png: {diag.officeLoaded ? 'OK' : 'Missing'}
              </span>
              {(['base', 'mid', 'open', 'round', 'blink'] as PortraitFrameKey[]).map((k) => {
                const ok = diag.loaded[k];
                const sz = diag.sizes[k];
                return (
                  <span
                    key={k}
                    className={`px-2 py-1 rounded-md border font-mono ${ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200' : 'bg-rose-50 border-rose-200 text-rose-800'}`}
                  >
                    {k}: {ok && sz ? `${sz.w}×${sz.h}` : 'Missing'}
                  </span>
                );
              })}
              <span className={`px-2 py-1 rounded-md border font-mono ${diag.naturalScale <= 1.501 ? 'bg-slate-50 border-slate-200 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200' : 'bg-amber-50 border-amber-300 text-amber-900'}`}>
                zoom: {diag.naturalScale.toFixed(2)}×
              </span>
              <span className={`px-2 py-1 rounded-md border font-bold ${diag.aligned ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
                {diag.aligned ? 'Aligned' : diag.reason || 'Misaligned'}
              </span>
            </div>
          )}
        </div>

        {/* Sliders */}
        <div className="xl:col-span-2 space-y-3 max-h-[540px] overflow-y-auto pr-1">
          {sliderRows.map((group) => (
            <div key={group.group} className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-3 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{group.group}</p>
              {group.items.map((item) => (
                <label key={item.key} className="block space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <span>{item.label}</span>
                    <span className="font-mono text-[11px] text-indigo-700 dark:text-indigo-300">
                      {Number(current[item.key]).toFixed(item.step < 1 ? (item.step < 0.1 ? 2 : 1) : 0)}{item.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={item.min}
                    max={item.max}
                    step={item.step}
                    value={current[item.key] as number}
                    onChange={(e) => updateField(item.key, Number(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </label>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
