import { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, RotateCcw, Square } from 'lucide-react';

interface Segment {
  kind: 'speech' | 'pause';
  ms: number;
}

const PRACTICE_PROMPTS = [
  'Yesterday I went to the town library and borrowed two short books.',
  'Could you please explain how this bus route reaches the railway station?',
  'In my previous project, I organized our slides and practised with my team.',
];

const FILLER_WORDS = ['um', 'uh', 'like'];
const LONG_PAUSE_MS = 1200;

function countFillers(text: string): Array<{ word: string; count: number }> {
  const lower = text.toLowerCase();
  const out: Array<{ word: string; count: number }> = [];
  for (const fw of FILLER_WORDS) {
    const matches = lower.match(new RegExp(`\\b${fw}\\b`, 'g'));
    if (matches && matches.length > 0) {
      out.push({ word: fw, count: matches.length });
    }
  }
  return out;
}

type SpeechRecLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function getSpeechRecCtor(): (new () => SpeechRecLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecLike;
    webkitSpeechRecognition?: new () => SpeechRecLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

/**
 * Pause Map — 100% browser-local Web Audio speech/silence timeline.
 * Audio never leaves the device. Never invents a score.
 * Full typing fallback if microphone or SpeechRecognition is unavailable.
 */
export function PauseMap() {
  const [promptIdx, setPromptIdx] = useState(0);
  const [recording, setRecording] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [transcript, setTranscript] = useState('');
  const [typedFallback, setTypedFallback] = useState('');
  const [speechSupported, setSpeechSupported] = useState(true);

  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number>(0);
  const recRef = useRef<SpeechRecLike | null>(null);
  const lastKindRef = useRef<'speech' | 'pause'>('pause');
  const lastFlipMsRef = useRef<number>(0);

  useEffect(() => {
    setSpeechSupported(Boolean(getSpeechRecCtor()));
    return () => {
      stopAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stopAll() {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (recRef.current) {
      try {
        recRef.current.stop();
      } catch {
        // ignore stop errors
      }
      recRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (ctxRef.current) {
      void ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
    }
    setRecording(false);
  }

  async function startRecording() {
    setErrorMsg(null);
    setSegments([]);
    setTranscript('');

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Microphone recording is not supported in this browser. Use the typing box below instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtx();
      ctxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const buf = new Uint8Array(analyser.frequencyBinCount);

      lastKindRef.current = 'pause';
      lastFlipMsRef.current = performance.now();
      setRecording(true);

      const Ctor = getSpeechRecCtor();
      if (Ctor) {
        try {
          const rec = new Ctor();
          rec.lang = 'en-IN';
          rec.continuous = true;
          rec.interimResults = true;
          rec.onresult = (ev) => {
            const parts: string[] = [];
            for (let i = 0; i < ev.results.length; i++) {
              parts.push(ev.results[i][0].transcript);
            }
            setTranscript(parts.join(' ').trim());
          };
          rec.onerror = () => {
            // Keep timeline working even if transcription drops
          };
          rec.start();
          recRef.current = rec;
        } catch {
          setSpeechSupported(false);
        }
      }

      const tick = () => {
        if (!ctxRef.current) return;
        analyser.getByteTimeDomainData(buf);
        let sumSq = 0;
        for (let i = 0; i < buf.length; i++) {
          const norm = (buf[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / buf.length);
        const nowKind: 'speech' | 'pause' = rms > 0.032 ? 'speech' : 'pause';
        const now = performance.now();

        if (nowKind !== lastKindRef.current && now - lastFlipMsRef.current >= 140) {
          const duration = Math.round(now - lastFlipMsRef.current);
          const prevKind = lastKindRef.current;
          setSegments((prev) => [...prev.slice(-80), { kind: prevKind, ms: duration }]);
          lastKindRef.current = nowKind;
          lastFlipMsRef.current = now;
        }
        rafRef.current = window.requestAnimationFrame(tick);
      };
      rafRef.current = window.requestAnimationFrame(tick);
    } catch {
      stopAll();
      setErrorMsg('Could not access the microphone. Check browser permissions or use the typing fallback below.');
    }
  }

  function handleStop() {
    if (recording) {
      const duration = Math.round(performance.now() - lastFlipMsRef.current);
      if (duration >= 140) {
        const finalKind = lastKindRef.current;
        setSegments((prev) => [...prev, { kind: finalKind, ms: duration }]);
      }
    }
    stopAll();
  }

  function retrySentence() {
    stopAll();
    setSegments([]);
    setTranscript('');
    setTypedFallback('');
    setErrorMsg(null);
  }

  const totalMs = useMemo(() => segments.reduce((a, b) => a + b.ms, 0), [segments]);
  const longPauses = useMemo(
    () => segments.filter((s) => s.kind === 'pause' && s.ms >= LONG_PAUSE_MS),
    [segments]
  );

  const effectiveTranscript = (transcript || typedFallback).trim();
  const fillerHits = useMemo(() => countFillers(effectiveTranscript), [effectiveTranscript]);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="nb-tag bg-[#2F6B4F] text-[#FFFDF8]">On-device only · never uploaded</p>
        <h2 className="font-display font-extrabold text-3xl sm:text-4xl">
          Pause Map
        </h2>
        <p className="text-sm sm:text-base text-[var(--nb-ink-soft)] max-w-2xl">
          Read one sentence out loud to see where you spoke and where you paused longer than 1.2 seconds. Audio stays strictly inside your browser — no invented scores.
        </p>
      </div>

      <div className="nb-card p-5 sm:p-7 space-y-5">
        {/* Practice sentence selector */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-num text-xs font-bold uppercase text-[var(--nb-ink-soft)]">
              Sentence to try ({promptIdx + 1}/{PRACTICE_PROMPTS.length})
            </span>
            <button
              type="button"
              onClick={() => {
                retrySentence();
                setPromptIdx((i) => (i + 1) % PRACTICE_PROMPTS.length);
              }}
              className="text-xs font-bold underline underline-offset-4 cursor-pointer"
            >
              Switch sentence
            </button>
          </div>
          <p className="p-4 border-2 border-[var(--pop-border)] rounded-[5px] bg-[var(--nb-paper)] font-display font-bold text-xl leading-snug">
            “{PRACTICE_PROMPTS[promptIdx]}”
          </p>
        </div>

        {/* Record / Stop / Retry controls */}
        <div className="flex flex-wrap items-center gap-3">
          {!recording ? (
            <button
              type="button"
              onClick={() => void startRecording()}
              className="min-h-[48px] px-5 nb-btn nb-btn-red font-bold inline-flex items-center gap-2"
            >
              <Mic className="w-4 h-4" />
              Start local recording
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStop}
              className="min-h-[48px] px-5 nb-btn nb-btn-turmeric font-bold inline-flex items-center gap-2"
            >
              <Square className="w-4 h-4 fill-current" />
              Stop & map pauses
            </button>
          )}
          <button
            type="button"
            onClick={retrySentence}
            className="min-h-[48px] px-4 nb-btn nb-btn-paper text-sm font-bold inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            Retry just this sentence
          </button>
        </div>

        {errorMsg && (
          <div role="alert" className="p-3.5 border-2 border-[var(--pop-border)] rounded-[5px] bg-[#F8E5D8] text-[#1C1B19] text-sm font-medium">
            {errorMsg}
          </div>
        )}

        {/* Speech / Pause timeline bars */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-mono-num font-bold text-[var(--nb-ink-soft)]">
            <span>Timeline (green = speaking, red = pause ≥ 1.2s, cream = short breath)</span>
            <span>{totalMs > 0 ? `${(totalMs / 1000).toFixed(1)}s captured` : 'Waiting'}</span>
          </div>

          <div className="min-h-[68px] p-3 border-2 border-[var(--pop-border)] rounded-[5px] bg-[var(--nb-paper)] flex items-end gap-1 overflow-x-auto">
            {segments.length === 0 ? (
              <p className="text-xs font-mono-num text-[var(--nb-ink-soft)] self-center">
                {recording ? 'Listening locally... speak normally and click Stop when done.' : 'Press Start to record your speech & silence bars.'}
              </p>
            ) : (
              segments.map((seg, i) => {
                const isLongPause = seg.kind === 'pause' && seg.ms >= LONG_PAUSE_MS;
                const widthPx = Math.max(10, Math.min(180, Math.round(seg.ms / 28)));
                return (
                  <div
                    key={i}
                    title={`${seg.kind === 'speech' ? 'Speech' : isLongPause ? 'Long pause' : 'Short pause'}: ${(seg.ms / 1000).toFixed(1)}s`}
                    style={{ width: `${widthPx}px` }}
                    className={`shrink-0 border border-[#1C1B19] rounded-[3px] flex items-center justify-center font-mono-num text-[10px] font-bold ${
                      seg.kind === 'speech'
                        ? 'h-10 bg-[#2F6B4F] text-[#FFFDF8]'
                        : isLongPause
                          ? 'h-10 bg-[#D9432F] text-[#FFFDF8]'
                          : 'h-5 bg-[#EBE3D2] text-[#1C1B19]'
                    }`}
                  >
                    {seg.ms >= 700 ? `${(seg.ms / 1000).toFixed(1)}s` : ''}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Honest facts only — never invent a score */}
        {segments.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm font-mono-num">
            <div className="p-3.5 border-2 border-[var(--pop-border)] rounded-[5px] bg-[var(--nb-paper)]">
              <p className="text-xs text-[var(--nb-ink-soft)]">Long pauses (1.2s+)</p>
              <p className="text-2xl font-extrabold mt-0.5">{longPauses.length}</p>
            </div>
            <div className="p-3.5 border-2 border-[var(--pop-border)] rounded-[5px] bg-[var(--nb-paper)]">
              <p className="text-xs text-[var(--nb-ink-soft)]">Transcript filler words</p>
              {effectiveTranscript ? (
                fillerHits.length > 0 ? (
                  <p className="text-base font-bold mt-1">
                    {fillerHits.map((f) => `"${f.word}" × ${f.count}`).join(', ')}
                  </p>
                ) : (
                  <p className="text-base font-bold mt-1">None detected in transcript</p>
                )
              ) : (
                <p className="text-sm mt-1">No transcript available (mic text or type below)</p>
              )}
            </div>
          </div>
        )}

        {/* Transcript display / typing fallback */}
        <div className="space-y-2 pt-2 border-t-2 border-dashed border-[var(--pop-border)]/35">
          <label htmlFor="pause-map-text" className="block font-mono-num text-xs font-bold text-[var(--nb-ink-soft)]">
            {speechSupported
              ? 'Transcript / typing fallback (check fillers in your actual words):'
              : 'Live speech recognition is unavailable here — type what you said to check filler words:'}
          </label>
          <textarea
            id="pause-map-text"
            rows={2}
            value={transcript || typedFallback}
            onChange={(e) => {
              setTranscript('');
              setTypedFallback(e.target.value);
            }}
            placeholder="Type or dictate your sentence here..."
            className="w-full p-3 border-2 border-[var(--pop-border)] rounded-[5px] bg-[var(--nb-paper-card)] text-sm font-medium resize-y"
          />
        </div>
      </div>
    </div>
  );
}
