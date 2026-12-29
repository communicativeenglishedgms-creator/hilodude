import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Mic, MicOff, Volume2 } from 'lucide-react';
import {
  isInIframe,
  MicVolumeMonitor,
  playTestChime,
  requestMediaWithFallback,
  stopStream,
} from '@/src/services/CameraService';

interface MicCheckPanelProps {
  compact?: boolean;
  onStatusChange?: (ready: boolean) => void;
}

export function MicCheckPanel({ compact = false, onStatusChange }: MicCheckPanelProps) {
  const [checking, setChecking] = useState(false);
  const [active, setActive] = useState(false);
  const [level, setLevel] = useState(0);
  const [heardPeak, setHeardPeak] = useState(false);
  const [message, setMessage] = useState<string>('');
  const streamRef = useRef<MediaStream | null>(null);
  const monitorRef = useRef<MicVolumeMonitor | null>(null);

  useEffect(() => {
    return () => {
      monitorRef.current?.stop();
      stopStream(streamRef.current);
    };
  }, []);

  async function toggleMicCheck() {
    if (active) {
      monitorRef.current?.stop();
      stopStream(streamRef.current);
      streamRef.current = null;
      setActive(false);
      setLevel(0);
      return;
    }

    setChecking(true);
    setMessage('');
    try {
      const res = await requestMediaWithFallback();
      // We only need audio tracks for Professor Owl
      res.stream?.getVideoTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore
        }
      });
      if (res.stream && res.hasAudio) {
        streamRef.current = res.stream;
        setActive(true);
        const monitor = new MicVolumeMonitor();
        monitorRef.current = monitor;
        monitor.start(res.stream, (lvl, isPeak) => {
          setLevel(lvl);
          if (isPeak) {
            setHeardPeak(true);
            onStatusChange?.(true);
          }
        });
        setMessage('Speak a short sentence to see the bar move.');
      } else {
        setMessage(
          res.friendlyMessage ||
            (isInIframe()
              ? 'Mic blocked inside preview frame. You can type your answers instead.'
              : 'No microphone ready. Typing always works.')
        );
        onStatusChange?.(false);
      }
    } finally {
      setChecking(false);
    }
  }

  return (
    <div
      className={`rounded-2xl border border-stone-200 dark:border-slate-700 bg-stone-50/70 dark:bg-slate-800/40 ${
        compact ? 'p-3.5 space-y-2.5' : 'p-4 space-y-3'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-stone-800 dark:text-slate-100">
          {heardPeak ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <Mic className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
          )}
          <span>{heardPeak ? 'Microphone sounds clear' : 'Quick mic & speaker check'}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => playTestChime()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-stone-100 dark:hover:bg-slate-800 text-xs font-semibold text-stone-700 dark:text-slate-200 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" /> Test speaker
          </button>
          <button
            type="button"
            disabled={checking}
            onClick={() => void toggleMicCheck()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
          >
            {active ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            {checking ? 'Checking…' : active ? 'Stop mic' : 'Test mic'}
          </button>
        </div>
      </div>

      {/* Live level bar */}
      <div className="h-2 w-full rounded-full bg-stone-200 dark:bg-slate-700 overflow-hidden">
        <div
          className={`h-full transition-all duration-75 ${
            level > 0.32 ? 'bg-emerald-500' : 'bg-amber-500'
          }`}
          style={{ width: `${Math.round(Math.min(1, level) * 100)}%` }}
        />
      </div>

      {message && (
        <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">{message}</p>
      )}
    </div>
  );
}
