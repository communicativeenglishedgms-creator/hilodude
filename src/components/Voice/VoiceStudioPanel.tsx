import { useEffect, useMemo, useState } from 'react';
import { Volume2 } from 'lucide-react';
import {
  loadVoicePrefs,
  saveVoicePrefs,
  VOICE_PROFILES,
  type SavedVoicePrefs,
} from '@/src/constants/voiceProfiles';
import { SpeechService } from '@/src/services/SpeechService';

interface VoiceStudioPanelProps {
  compact?: boolean;
  englishOnly?: boolean;
  onChange?: (prefs: SavedVoicePrefs) => void;
}

export function VoiceStudioPanel({ compact = false, englishOnly = false, onChange }: VoiceStudioPanelProps) {
  const [prefs, setPrefs] = useState<SavedVoicePrefs>(() => loadVoicePrefs());
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speakingId, setSpeakingId] = useState<string>('');

  useEffect(() => {
    const loadVoices = () => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      setVoices(window.speechSynthesis.getVoices());
    };
    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
      return () => window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    }
  }, []);

  const regionalVoices = useMemo(() => {
    const priority = voices.filter((v) => /^(en-in|en-gb|en-us|en-au)/i.test(v.lang));
    const list = priority.length > 0 ? priority : voices.filter((v) => /^en/i.test(v.lang));
    return (list.length > 0 ? list : voices).slice(0, 20);
  }, [voices]);

  const updatePrefs = (patch: Partial<SavedVoicePrefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    saveVoicePrefs(next);
    onChange?.(next);
  };

  const hearProfile = (profileId: string) => {
    const profile = VOICE_PROFILES.find((p) => p.id === profileId);
    if (!profile) return;
    setSpeakingId(profileId);
    SpeechService.speak(profile.sampleEn, {
      profileId,
      englishOnly: true,
      lang: 'en-IN',
      pitch: profile.pitch,
      rate: profile.rate,
      voiceURI: prefs.customVoiceURI || undefined,
      onEnd: () => setSpeakingId(''),
    });
  };

  const hearDeviceVoice = (voice: SpeechSynthesisVoice) => {
    setSpeakingId(voice.voiceURI);
    SpeechService.speak(
      'Hello! I am ready to help you practice clear, confident English.',
      {
        voiceURI: voice.voiceURI,
        englishOnly: true,
        lang: voice.lang.toLowerCase().startsWith('en') ? voice.lang : 'en-IN',
        pitch: 1.0,
        rate: 0.96,
        onEnd: () => setSpeakingId(''),
      }
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display font-bold text-lg text-slate-900 dark:text-slate-100">
            Voice Studio
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {englishOnly
              ? 'Interview Room uses English only. Choose your preferred English voice style.'
              : 'Pick a friendly English voice style for your interviewer and buddy.'}
          </p>
        </div>

        <span className="inline-flex items-center px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
          English Voices
        </span>
      </div>

      {/* 12 Original Voice Archetypes */}
      <div className={`grid gap-2.5 ${compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'}`}>
        {VOICE_PROFILES.map((p) => {
          const active = prefs.profileId === p.id;
          return (
            <div
              key={p.id}
              className={`rounded-2xl border p-3 flex flex-col justify-between gap-2 transition-all ${
                active
                  ? 'border-indigo-600 bg-indigo-50/90 dark:bg-indigo-950/50 shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-300'
              }`}
            >
              <button
                type="button"
                onClick={() => updatePrefs({ profileId: p.id, customPitch: p.pitch, customRate: p.rate })}
                className="text-left"
              >
                <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100 leading-tight">
                  {p.label}
                </div>
                {!compact && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                    {p.description}
                  </p>
                )}
              </button>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[10px] font-mono-num text-slate-400">
                  {Math.round(p.rate * 100)}% speed
                </span>
                <button
                  type="button"
                  onClick={() => hearProfile(p.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                    speakingId === p.id
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-900 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Volume2 className="w-3 h-3" />
                  {speakingId === p.id ? 'Playing' : 'Hear it'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Real installed device voices (optional exact override) */}
      {!compact && regionalVoices.length > 0 && (
        <div className="pt-2 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-600 dark:text-slate-300">
              Installed Voices on This Device ({regionalVoices.length})
            </h4>
            {prefs.customVoiceURI && (
              <button
                type="button"
                onClick={() => updatePrefs({ customVoiceURI: '' })}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Use Auto Best Voice
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto pr-1">
            {regionalVoices.map((v) => {
              const chosen = prefs.customVoiceURI === v.voiceURI;
              return (
                <div
                  key={v.voiceURI}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs ${
                    chosen
                      ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => updatePrefs({ customVoiceURI: v.voiceURI })}
                    className="font-semibold truncate max-w-[160px]"
                    title={`${v.name} (${v.lang})`}
                  >
                    {v.name.replace(/Google |Microsoft /i, '')} · {v.lang}
                  </button>
                  <button
                    type="button"
                    onClick={() => hearDeviceVoice(v)}
                    aria-label={`Preview ${v.name}`}
                    className="p-1 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
