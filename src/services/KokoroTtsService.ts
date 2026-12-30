import {
  KOKORO_SHARED_CONFIG,
  type MouthBeakShape,
} from '@/src/constants/animalCast';

export type LegacyMouthShape = 'closed' | 'mid' | 'open' | 'round';

export interface KokoroProgressState {
  status: 'idle' | 'loading' | 'ready' | 'failed';
  progress: number;
  loadedBytes: number;
  totalBytes: number;
  device?: string;
  weakDevice?: boolean;
  error?: string;
}

export type PcmAudioSink = (
  pcm: Float32Array,
  sampleRate: number,
  isActive: () => boolean
) => Promise<void>;

export interface SpeakQueueOptions {
  voice?: string;
  speed?: number;
  onStart?: () => void;
  onSentenceStart?: (sentence: string, index: number, total: number) => void;
  onEnd?: () => void;
  onFallback?: (reason: string) => void;
}

type ProgressListener = (state: KokoroProgressState) => void;
type SpeakingListener = (speaking: boolean) => void;
type BeakListener = (shape: MouthBeakShape) => void;
type MouthListener = (shape: LegacyMouthShape) => void;
type LevelListener = (level: number) => void;

export function isWeakDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const mem = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 8;
  const cores = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 4;
  return mem <= 2 || cores <= 2;
}

export function splitIntoSentences(text: string): string[] {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  // Protect common abbreviations so they never trigger premature sentence breaks
  const shielded = clean.replace(/\b(Mr|Mrs|Ms|Dr|Prof|St|Jr|Sr|vs|etc|e\.g|i\.e)\./gi, '$1\u2024');
  const rawParts = shielded
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.replace(/\u2024/g, '.').trim())
    .filter(Boolean);

  // Split extra-long sentences (>165 chars) on natural clause boundaries to avoid cuts/stalls
  const out: string[] = [];
  for (const part of rawParts) {
    if (part.length <= 165) {
      out.push(part);
      continue;
    }
    let remaining = part;
    while (remaining.length > 165) {
      const slice = remaining.slice(0, 165);
      const breakIdx = Math.max(
        slice.lastIndexOf('; '),
        slice.lastIndexOf(', '),
        slice.lastIndexOf(' — '),
        slice.lastIndexOf(' ')
      );
      if (breakIdx > 40) {
        out.push(remaining.slice(0, breakIdx + 1).trim());
        remaining = remaining.slice(breakIdx + 1).trim();
      } else {
        out.push(slice.trim());
        remaining = remaining.slice(165).trim();
      }
    }
    if (remaining) out.push(remaining);
  }
  return out.length > 0 ? out : [clean];
}

function shapeToLegacyMouth(shape: MouthBeakShape): LegacyMouthShape {
  if (shape === 'wide' || shape === 'open') return 'open';
  if (shape === 'round' || shape === 'mid') return 'round';
  if (shape === 'slight') return 'mid';
  return 'closed';
}

/**
 * Classifies live playing audio into 6 distinct mouth/beak shapes
 * ('closed' | 'slight' | 'mid' | 'open' | 'round' | 'wide') using RMS energy
 * plus low/mid/high frequency balance. Closes immediately on silence.
 */
export function classifyMouthBeakShape(
  rms: number,
  freqData: Uint8Array,
  current: MouthBeakShape
): MouthBeakShape {
  if (rms < 0.017) return 'closed';

  let low = 0;
  let mid = 0;
  let high = 0;
  const lowEnd = Math.max(4, Math.floor(freqData.length * 0.14));
  const midEnd = Math.max(lowEnd + 4, Math.floor(freqData.length * 0.46));
  const highEnd = Math.max(midEnd + 4, Math.floor(freqData.length * 0.85));

  for (let i = 1; i < lowEnd; i++) low += freqData[i];
  for (let i = lowEnd; i < midEnd; i++) mid += freqData[i];
  for (let i = midEnd; i < highEnd; i++) high += freqData[i];

  const lowAvg = low / Math.max(1, lowEnd - 1);
  const midAvg = mid / Math.max(1, midEnd - lowEnd);
  const highAvg = high / Math.max(1, highEnd - midEnd);

  // Strong low-fundamental vowel energy -> rounded 'oh'/'oo' shape
  const isRounded = lowAvg > midAvg * 1.42 && lowAvg > highAvg * 1.8 && rms >= 0.048 && rms < 0.15;
  if (rms >= 0.165) return 'wide';
  if (isRounded) return 'round';
  if (rms >= 0.105) return lowAvg > midAvg * 1.15 ? 'open' : 'wide';
  if (rms >= 0.062) return midAvg > highAvg * 1.25 ? 'mid' : 'open';
  if (rms >= 0.036) return current === 'wide' ? 'mid' : 'slight';
  return 'slight';
}

class KokoroTtsManager {
  private worker: Worker | null = null;
  private state: KokoroProgressState = {
    status: 'idle',
    progress: 0,
    loadedBytes: 0,
    totalBytes: 0,
    weakDevice: false,
  };
  private progressListeners = new Set<ProgressListener>();
  private speakingListeners = new Set<SpeakingListener>();
  private beakListeners = new Set<BeakListener>();
  private mouthListeners = new Set<MouthListener>();
  private levelListeners = new Set<LevelListener>();
  private pending = new Map<
    number,
    { resolve: (res: { pcm: Float32Array; sampleRate: number; elapsedMs: number }) => void; reject: (err: Error) => void }
  >();
  private nextReqId = 1;
  private loadPromise: Promise<boolean> | null = null;
  private generationToken = 0;
  private isSpeaking = false;
  private currentBeak: MouthBeakShape = 'closed';
  private currentLevel = 0;
  private audioSink: PcmAudioSink | null = null;
  private playbackCtx: AudioContext | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private activeTestOsc: OscillatorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private rafId: number | null = null;
  private lastLatencyMs: number | null = null;

  public getState(): KokoroProgressState {
    return { ...this.state };
  }

  public getIsSpeaking(): boolean {
    return this.isSpeaking;
  }

  public getBeakShape(): MouthBeakShape {
    return this.currentBeak;
  }

  public getMouthShape(): LegacyMouthShape {
    return shapeToLegacyMouth(this.currentBeak);
  }

  public getAudioLevel(): number {
    return this.currentLevel;
  }

  public getLastLatencyMs(): number | null {
    return this.lastLatencyMs;
  }

  public onProgress(cb: ProgressListener): () => void {
    this.progressListeners.add(cb);
    cb(this.getState());
    return () => this.progressListeners.delete(cb);
  }

  public onSpeakingChange(cb: SpeakingListener): () => void {
    this.speakingListeners.add(cb);
    cb(this.isSpeaking);
    return () => this.speakingListeners.delete(cb);
  }

  public onBeakShape(cb: BeakListener): () => void {
    this.beakListeners.add(cb);
    cb(this.currentBeak);
    return () => this.beakListeners.delete(cb);
  }

  public onMouthShape(cb: MouthListener): () => void {
    this.mouthListeners.add(cb);
    cb(this.getMouthShape());
    return () => this.mouthListeners.delete(cb);
  }

  public onAudioLevel(cb: LevelListener): () => void {
    this.levelListeners.add(cb);
    cb(this.currentLevel);
    return () => this.levelListeners.delete(cb);
  }

  public setAudioSink(sink: PcmAudioSink | null): void {
    this.audioSink = sink;
  }

  private setState(patch: Partial<KokoroProgressState>) {
    this.state = { ...this.state, ...patch };
    const snap = this.getState();
    this.progressListeners.forEach((cb) => cb(snap));
  }

  private setSpeaking(val: boolean) {
    if (this.isSpeaking === val) return;
    this.isSpeaking = val;
    this.speakingListeners.forEach((cb) => cb(val));
  }

  private setBeak(shape: MouthBeakShape) {
    if (this.currentBeak === shape) return;
    this.currentBeak = shape;
    this.beakListeners.forEach((cb) => cb(shape));
    const legacy = shapeToLegacyMouth(shape);
    this.mouthListeners.forEach((cb) => cb(legacy));
  }

  private setLevel(lvl: number) {
    const clamped = Math.max(0, Math.min(1, lvl));
    this.currentLevel = clamped;
    this.levelListeners.forEach((cb) => cb(clamped));
  }

  private stopBeakLoop() {
    if (this.rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.setLevel(0);
    this.setBeak('closed');
  }

  private startBeakLoop(analyser: AnalyserNode) {
    this.stopBeakLoop();
    if (typeof requestAnimationFrame !== 'function') return;
    const freqData = new Uint8Array(analyser.frequencyBinCount);
    const timeData = new Uint8Array(analyser.fftSize);
    let lastShape: MouthBeakShape = 'closed';
    let lastChangeTs = 0;

    const tick = (now: number) => {
      if (!this.activeSource && !this.activeTestOsc) {
        this.setLevel(0);
        this.setBeak('closed');
        this.rafId = null;
        return;
      }
      analyser.getByteTimeDomainData(timeData);
      let sumSq = 0;
      for (let i = 0; i < timeData.length; i++) {
        const centered = (timeData[i] - 128) / 128;
        sumSq += centered * centered;
      }
      const rms = Math.sqrt(sumSq / timeData.length);
      analyser.getByteFrequencyData(freqData);
      this.setLevel(Math.min(1, rms * 5.2));

      const nextShape = classifyMouthBeakShape(rms, freqData, lastShape);
      const minHoldMs = nextShape === 'closed' ? 30 : 42;
      if (nextShape !== lastShape && now - lastChangeTs >= minHoldMs) {
        lastShape = nextShape;
        lastChangeTs = now;
        this.setBeak(nextShape);
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private ensureWorker(): Worker | null {
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      return null;
    }
    if (this.worker) return this.worker;
    const worker = new Worker(new URL('../workers/kokoroTts.worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (event: MessageEvent) => {
      const msg = event.data as Record<string, unknown>;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'progress') {
        this.setState({
          status: this.state.status === 'ready' ? 'ready' : 'loading',
          progress: Number(msg.progress) || 0,
          loadedBytes: Number(msg.loaded) || 0,
          totalBytes: Number(msg.total) || 0,
        });
      } else if (msg.type === 'ready') {
        this.setState({
          status: 'ready',
          progress: 100,
          device: String(msg.device || 'wasm'),
          error: undefined,
        });
      } else if (msg.type === 'audio') {
        const id = Number(msg.id);
        const p = this.pending.get(id);
        if (p) {
          this.pending.delete(id);
          const buf = msg.buffer as ArrayBuffer;
          const elapsedMs = Number(msg.elapsedMs) || 0;
          this.lastLatencyMs = elapsedMs;
          p.resolve({
            pcm: new Float32Array(buf),
            sampleRate: Number(msg.sampleRate) || 24000,
            elapsedMs,
          });
        }
      } else if (msg.type === 'error') {
        if (msg.phase === 'load') {
          const reason = String(msg.message || 'Voice download unavailable');
          this.setState({
            status: 'failed',
            error: reason,
          });
          this.pending.forEach((p) => p.reject(new Error(reason)));
          this.pending.clear();
        } else {
          const id = Number(msg.id);
          const p = this.pending.get(id);
          if (p) {
            this.pending.delete(id);
            p.reject(new Error(String(msg.message || 'Speech generation failed')));
          }
        }
      }
    };
    worker.onerror = (err) => {
      this.setState({ status: 'failed', error: err.message || 'Voice worker error' });
      this.pending.forEach((p) => p.reject(new Error('Voice worker crashed')));
      this.pending.clear();
    };
    this.worker = worker;
    return worker;
  }

  public unlockAudio(): void {
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      if (!this.playbackCtx || this.playbackCtx.state === 'closed') {
        this.playbackCtx = new AC();
        this.analyser = null;
      }
      if (this.playbackCtx.state === 'suspended') {
        void this.playbackCtx.resume().catch(() => {});
      }
    } catch {
      // ignore unlock errors
    }
  }

  /**
   * Shared cached download for all 7 animal cast voices (downloads Kokoro-82M once).
   * Weak devices skip download cleanly and use labelled Browser voice.
   */
  public ensureLoaded(opts?: { allowWeakDevice?: boolean }): Promise<boolean> {
    if (this.state.status === 'ready') return Promise.resolve(true);
    if (!opts?.allowWeakDevice && isWeakDevice()) {
      this.setState({
        status: 'failed',
        weakDevice: true,
        error: 'Lightweight device detected — using Browser voice.',
      });
      return Promise.resolve(false);
    }
    if (this.loadPromise) return this.loadPromise;
    const worker = this.ensureWorker();
    if (!worker) {
      this.setState({ status: 'failed', error: 'Web Workers are unavailable in this browser.' });
      return Promise.resolve(false);
    }

    this.setState({ status: 'loading', progress: Math.max(this.state.progress, 1), error: undefined });
    this.loadPromise = new Promise<boolean>((resolve) => {
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(loadTimer);
        off();
        if (!ok) this.loadPromise = null;
        resolve(ok);
      };
      const loadTimer = window.setTimeout(() => {
        if (this.state.status !== 'ready') {
          this.setState({ status: 'failed', error: 'Voice download timed out — using Browser voice.' });
          finish(false);
        }
      }, 12000);
      const off = this.onProgress((st) => {
        if (st.status === 'ready') finish(true);
        else if (st.status === 'failed') finish(false);
      });
      worker.postMessage({
        type: 'load',
        modelId: KOKORO_SHARED_CONFIG.modelId,
        dtype: KOKORO_SHARED_CONFIG.dtype,
      });
    });
    return this.loadPromise;
  }

  private synthesizeSentence(
    text: string,
    voice: string = 'bm_george',
    speed = 1.0
  ): Promise<{ pcm: Float32Array; sampleRate: number; elapsedMs: number }> {
    const worker = this.ensureWorker();
    if (!worker || this.state.status !== 'ready') {
      return Promise.reject(new Error('Kokoro TTS not ready'));
    }
    const id = this.nextReqId++;
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error('Speech synthesis timed out'));
        }
      }, 14000);
      this.pending.set(id, {
        resolve: (res) => {
          window.clearTimeout(timer);
          resolve(res);
        },
        reject: (err) => {
          window.clearTimeout(timer);
          reject(err);
        },
      });
      worker.postMessage({ type: 'generate', id, text, voice, speed });
    });
  }

  private async playWithWebAudio(
    pcm: Float32Array,
    sampleRate: number,
    isActive: () => boolean
  ): Promise<void> {
    if (!isActive()) return;
    this.unlockAudio();
    const ctx = this.playbackCtx;
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
    if (!isActive()) return;

    if (!this.analyser) {
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.52;
      analyser.connect(ctx.destination);
      this.analyser = analyser;
    }

    const buffer = ctx.createBuffer(1, pcm.length, sampleRate);
    buffer.getChannelData(0).set(pcm);

    await new Promise<void>((resolve) => {
      let settled = false;
      const src = ctx.createBufferSource();
      const finish = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(safety);
        try {
          src.disconnect();
        } catch {
          // ignore
        }
        if (this.activeSource === src) {
          this.activeSource = null;
          this.stopBeakLoop();
        }
        resolve();
      };
      const safety = window.setTimeout(finish, Math.max(4000, buffer.duration * 1000 + 1800));
      src.buffer = buffer;
      src.connect(this.analyser!);
      this.activeSource = src;
      this.startBeakLoop(this.analyser!);
      src.onended = finish;
      try {
        src.start();
      } catch {
        finish();
      }
    });
  }

  /**
   * Plays a syllable-varied test tone through the exact same AnalyserNode
   * so Admin can verify all 6 mouth/beak shapes open smoothly and close on silence.
   */
  public playTalkTest(onDone?: () => void): void {
    this.stop();
    this.unlockAudio();
    const ctx = this.playbackCtx;
    if (!ctx) {
      onDone?.();
      return;
    }
    if (!this.analyser) {
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.52;
      analyser.connect(ctx.destination);
      this.analyser = analyser;
    }
    const token = ++this.generationToken;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);

    const pulses: Array<[number, number, number, number]> = [
      [0.05, 0.14, 0.08, 175], // slight
      [0.30, 0.19, 0.18, 220], // mid
      [0.60, 0.22, 0.20, 125], // round (low-frequency)
      [0.96, 0.24, 0.30, 260], // open
      [1.34, 0.28, 0.44, 210], // wide
      [1.76, 0.15, 0.13, 185], // slight -> close
    ];
    for (const [start, dur, amp, freq] of pulses) {
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.linearRampToValueAtTime(amp, now + start + 0.025);
      gain.gain.setValueAtTime(amp, now + start + dur - 0.03);
      gain.gain.linearRampToValueAtTime(0.0001, now + start + dur);
    }

    osc.connect(gain);
    gain.connect(this.analyser);
    this.activeTestOsc = osc;
    this.setSpeaking(true);
    this.startBeakLoop(this.analyser);

    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
      if (this.activeTestOsc === osc) {
        this.activeTestOsc = null;
      }
      if (token === this.generationToken) {
        this.stopBeakLoop();
        this.setSpeaking(false);
        onDone?.();
      }
    };
    osc.start(now);
    osc.stop(now + 2.15);
  }

  public stop(): void {
    this.generationToken += 1;
    if (this.activeSource) {
      try {
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // already stopped
      }
      this.activeSource = null;
    }
    if (this.activeTestOsc) {
      try {
        this.activeTestOsc.stop();
        this.activeTestOsc.disconnect();
      } catch {
        // already stopped
      }
      this.activeTestOsc = null;
    }
    this.stopBeakLoop();
    this.setSpeaking(false);
  }

  public async speak(text: string, opts: SpeakQueueOptions = {}): Promise<boolean> {
    const sentences = splitIntoSentences(text);
    if (sentences.length === 0) {
      opts.onEnd?.();
      return true;
    }

    this.stop();
    const token = ++this.generationToken;
    const isActive = () => token === this.generationToken;
    const speed = typeof opts.speed === 'number' && Number.isFinite(opts.speed) ? opts.speed : 1.0;
    const voice = opts.voice || 'bm_george';

    if (this.state.status !== 'ready') {
      const ok = await this.ensureLoaded();
      if (!isActive()) return false;
      if (!ok) {
        opts.onFallback?.(this.state.error || 'Voice download unavailable');
        return false;
      }
    }

    try {
      let currentPromise = this.synthesizeSentence(sentences[0], voice, speed);
      let started = false;

      for (let i = 0; i < sentences.length; i++) {
        if (!isActive()) return false;
        const audio = await currentPromise;
        if (!isActive()) return false;

        const nextPromise =
          i + 1 < sentences.length ? this.synthesizeSentence(sentences[i + 1], voice, speed) : null;

        if (!started) {
          started = true;
          this.setSpeaking(true);
          opts.onStart?.();
        }
        opts.onSentenceStart?.(sentences[i], i, sentences.length);

        const sink = this.audioSink;
        if (sink) {
          await sink(audio.pcm, audio.sampleRate, isActive);
        } else {
          await this.playWithWebAudio(audio.pcm, audio.sampleRate, isActive);
        }

        if (nextPromise) currentPromise = nextPromise;
      }

      if (isActive()) {
        this.stopBeakLoop();
        this.setSpeaking(false);
        opts.onEnd?.();
      }
      return true;
    } catch (err) {
      if (isActive()) {
        this.stopBeakLoop();
        this.setSpeaking(false);
        opts.onFallback?.(err instanceof Error ? err.message : 'Local voice failed');
      }
      return false;
    }
  }

  public dispose(): void {
    this.stop();
    this.pending.forEach((p) => p.reject(new Error('Disposed')));
    this.pending.clear();
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    if (this.analyser) {
      try {
        this.analyser.disconnect();
      } catch {
        // ignore
      }
      this.analyser = null;
    }
    if (this.playbackCtx) {
      void this.playbackCtx.close().catch(() => {});
      this.playbackCtx = null;
    }
    this.loadPromise = null;
    this.audioSink = null;
  }
}

export const KokoroTtsService = new KokoroTtsManager();
