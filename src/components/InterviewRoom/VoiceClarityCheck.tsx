import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Mic, MicOff, RefreshCw, ShieldAlert, Volume2 } from 'lucide-react';
import { isSpeechRecognitionSupported, SpeechService } from '@/src/services/SpeechService';

interface VoiceClarityCheckProps {
  compact?: boolean;
  onResult?: (status: 'clear' | 'quiet' | 'loud' | 'noisy' | 'unavailable', clarityScore: number) => void;
}

const SAMPLE_PHRASE = 'Good morning, I am ready to speak clearly.';

type ClarityVerdict = 'idle' | 'listening' | 'clear' | 'quiet' | 'loud' | 'noisy' | 'unavailable';

function computeWordMatchScore(target: string, spoken: string): number {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z\s]/g, '')
      .split(/\s+/)
      .filter(Boolean);
  const tWords = clean(target);
  const sWords = new Set(clean(spoken));
  if (!tWords.length || !sWords.size) return 0;
  let matched = 0;
  for (const w of tWords) {
    if (sWords.has(w)) matched += 1;
  }
  return Math.round((matched / tWords.length) * 100);
}

export function VoiceClarityCheck({ compact = false, onResult }: VoiceClarityCheckProps) {
  const [verdict, setVerdict] = useState<ClarityVerdict>('idle');
  const [level, setLevel] = useState(0);
  const [peak, setPeak] = useState(0);
  const [noiseFloor, setNoiseFloor] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [clarityScore, setClarityScore] = useState<number | null>(null);
  const [advice, setAdvice] = useState('');
  const [countdown, setCountdown] = useState(0);

  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef(0);
  const timerRef = useRef(0);
  const samplesRef = useRef<number[]>([]);
  const clipCountRef = useRef(0);
  const transcriptRef = useRef('');

  function cleanupAudio() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (timerRef.current) window.clearInterval(timerRef.current);
    rafRef.current = 0;
    timerRef.current = 0;
    SpeechService.stopListening();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (ctxRef.current) {
      void ctxRef.current.close();
      ctxRef.current = null;
    }
  }

  useEffect(() => {
    return () => cleanupAudio();
  }, []);

  function evaluateRecording() {
    const samples = samplesRef.current;
    const spoken = transcriptRef.current.trim();
    const clips = clipCountRef.current;
    cleanupAudio();

    if (!samples.length) {
      setVerdict('quiet');
      setClarityScore(0);
      setAdvice('We did not hear your microphone signal. Move closer or try speaking again.');
      onResult?.('quiet', 0);
      return;
    }

    const sorted = [...samples].sort((a, b) => a - b);
    const floor = sorted[Math.floor(sorted.length * 0.2)] || 0;
    const avg = samples.reduce((a, b) => a + b, 0) / samples.length;
    const maxVal = sorted[sorted.length - 1] || 0;
    const activeSamples = samples.filter((v) => v > 0.08);
    const activeAvg = activeSamples.length
      ? activeSamples.reduce((a, b) => a + b, 0) / activeSamples.length
      : avg;

    setNoiseFloor(Math.round(floor * 100));
    setPeak(Math.round(maxVal * 100));

    const matchPct = isSpeechRecognitionSupported()
      ? computeWordMatchScore(SAMPLE_PHRASE, spoken)
      : Math.round(Math.min(100, (activeAvg / 0.35) * 100));

    if (clips > 18 || maxVal > 0.96) {
      const score = Math.max(40, Math.min(72, Math.round(matchPct * 0.7 + 20)));
      setVerdict('loud');
      setClarityScore(score);
      setAdvice('Your voice is slightly too loud or close to the mic. Step back a little for crisp audio.');
      onResult?.('loud', score);
      return;
    }

    if (activeAvg < 0.075 && !spoken) {
      setVerdict('quiet');
      setClarityScore(25);
      setAdvice('Voice sounded very quiet. Speak slightly louder or check your microphone input level.');
      onResult?.('quiet', 25);
      return;
    }

    if (floor > 0.28 && activeAvg < floor * 1.8) {
      const score = Math.max(45, Math.min(76, Math.round(matchPct * 0.65 + 22)));
      setVerdict('noisy');
      setClarityScore(score);
      setAdvice('Noticeable background noise detected. Moving to a quieter spot or using earphones will help.');
      onResult?.('noisy', score);
      return;
    }

    const score = Math.min(100, Math.max(72, isSpeechRecognitionSupported() && spoken ? Math.round(matchPct * 0.55 + 45) : 88));
    setVerdict('clear');
    setClarityScore(score);
    setAdvice(
      spoken
        ? 'Great clarity! Your microphone level and pronunciation came through cleanly.'
        : 'Signal looks clean and balanced! You are ready to enter the interview room.'
    );
    onResult?.('clear', score);
  }

  async function startCheck() {
    cleanupAudio();
    samplesRef.current = [];
    clipCountRef.current = 0;
    transcriptRef.current = '';
    setTranscript('');
    setClarityScore(null);
    setAdvice('');
    setLevel(0);

    if (!navigator.mediaDevices?.getUserMedia) {
      setVerdict('unavailable');
      setAdvice('Microphone API is unavailable in this browser — you can still use Typed Answers.');
      onResult?.('unavailable', 0);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: false,
      });
      streamRef.current = stream;

      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      ctxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const data = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));

      setVerdict('listening');
      setCountdown(4);

      if (isSpeechRecognitionSupported()) {
        SpeechService.startListening({
          lang: 'en-IN',
          onTranscript: (finalText, interim) => {
            const combined = `${finalText} ${interim}`.trim();
            transcriptRef.current = combined;
            setTranscript(combined);
          },
          onError: () => {},
        });
      }

      const loop = () => {
        if (!ctxRef.current) return;
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        let maxAbs = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          const a = Math.abs(v);
          if (a > maxAbs) maxAbs = a;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);
        const norm = Math.min(1, rms * 3.8);
        samplesRef.current.push(norm);
        if (maxAbs > 0.92) clipCountRef.current += 1;
        setLevel(norm);
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);

      let secs = 4;
      timerRef.current = window.setInterval(() => {
        secs -= 1;
        setCountdown(secs);
        if (secs <= 0) evaluateRecording();
      }, 1000);
    } catch {
      setVerdict('unavailable');
      setAdvice('Microphone permission was blocked. Allow microphone access or continue with Typed Answers.');
      onResult?.('unavailable', 0);
    }
  }

  const badgeTone =
    verdict === 'clear'
      ? 'bg-emerald-100 text-emerald-900 border-emerald-400 dark:bg-emerald-950/60 dark:text-emerald-200'
      : verdict === 'listening'
      ? 'bg-indigo-100 text-indigo-900 border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-200'
      : verdict === 'idle'
      ? 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
      : 'bg-amber-100 text-amber-950 border-amber-400 dark:bg-amber-950/60 dark:text-amber-200';

  const statusLabel =
    verdict === 'clear'
      ? 'Clear & Ready'
      : verdict === 'quiet'
      ? 'Speak Slightly Louder'
      : verdict === 'loud'
      ? 'Too Loud / Clipping'
      : verdict === 'noisy'
      ? 'Background Noise'
      : verdict === 'unavailable'
      ? 'Mic Unavailable'
      : verdict === 'listening'
      ? `Listening (${countdown}s)`
      : 'Not Tested Yet';

  return (
    <div
      className={`rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/60 ${
        compact ? 'p-4 space-y-3' : 'p-5 space-y-4'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
            <Volume2 className="w-4 h-4" />
          </span>
          <div>
            <h3 className="font-display font-bold text-sm sm:text-base leading-tight">
              Voice Clarity Check
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Checks loudness, background noise, clipping, and speech clarity
            </p>
          </div>
        </div>
        <span className={`px-2.5 py-1 rounded-full border text-[11px] font-extrabold ${badgeTone}`}>
          {statusLabel}
          {clarityScore !== null ? ` · ${clarityScore}%` : ''}
        </span>
      </div>

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-xs sm:text-sm">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-teal-600 dark:text-teal-400 block mb-0.5">
          Say this phrase clearly
        </span>
        <p className="font-semibold text-slate-900 dark:text-slate-100">“{SAMPLE_PHRASE}”</p>
      </div>

      {/* Live level bar */}
      <div className="space-y-1">
        <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-950 overflow-hidden relative">
          <div
            className="h-full rounded-full transition-all duration-75"
            style={{
              width: `${Math.max(verdict === 'listening' ? 6 : 0, Math.round(level * 100))}%`,
              background:
                level > 0.85
                  ? '#F43F5E'
                  : level > 0.2
                  ? 'linear-gradient(90deg, #10B981, #14B8A6)'
                  : '#6366F1',
            }}
          />
          {/* Ideal sweet-spot guide ticks */}
          <div className="absolute top-0 bottom-0 left-[25%] w-px bg-emerald-900/20 dark:bg-white/20" />
          <div className="absolute top-0 bottom-0 left-[78%] w-px bg-rose-900/25 dark:bg-rose-300/30" />
        </div>
        <div className="flex justify-between text-[10px] font-semibold text-slate-500 dark:text-slate-400">
          <span>Quiet</span>
          <span>Sweet Spot</span>
          <span>Too Loud</span>
        </div>
      </div>

      {transcript && (
        <p className="text-xs italic text-slate-600 dark:text-slate-300 bg-white/70 dark:bg-slate-900/60 px-3 py-1.5 rounded-lg border border-slate-200/70 dark:border-slate-700/70">
          Heard: “{transcript}”
        </p>
      )}

      {advice && (
        <div className="flex items-start gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
          {verdict === 'clear' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : verdict === 'unavailable' ? (
            <MicOff className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          ) : (
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          )}
          <span>
            {advice}
            {peak > 0 && verdict !== 'listening' && verdict !== 'unavailable' ? (
              <span className="text-slate-500 dark:text-slate-400"> (Peak {peak}%, Noise floor {noiseFloor}%)</span>
            ) : null}
          </span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {verdict === 'listening' ? (
          <button
            type="button"
            onClick={evaluateRecording}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold"
          >
            <MicOff className="w-3.5 h-3.5" /> Finish &amp; Score
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void startCheck()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold shadow-sm"
          >
            {verdict === 'idle' ? <Mic className="w-3.5 h-3.5" /> : <RefreshCw className="w-3.5 h-3.5" />}
            {verdict === 'idle' ? 'Test Voice Clarity (4s)' : 'Test Again'}
          </button>
        )}
      </div>
    </div>
  );
}
