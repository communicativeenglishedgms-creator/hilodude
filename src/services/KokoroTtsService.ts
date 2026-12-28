import { ANANYA_3D_ASSETS } from '@/src/constants/ananya3d';

export interface KokoroProgressState {
  status: 'idle' | 'loading' | 'ready' | 'failed';
  progress: number;
  loadedBytes: number;
  totalBytes: number;
  device?: string;
  error?: string;
}

export type PcmAudioSink = (
  pcm: Float32Array,
  sampleRate: number,
  isActive: () => boolean
) => Promise<void>;

export interface SpeakQueueOptions {
  speed?: number;
  onStart?: () => void;
  onSentenceStart?: (sentence: string, index: number, total: number) => void;
  onEnd?: () => void;
  onFallback?: (reason: string) => void;
}

type ProgressListener = (state: KokoroProgressState) => void;
type SpeakingListener = (speaking: boolean) => void;

export function splitIntoSentences(text: string): string[] {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const parts = clean
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [clean];
}

class KokoroTtsManager {
  private worker: Worker | null = null;
  private state: KokoroProgressState = {
    status: 'idle',
    progress: 0,
    loadedBytes: 0,
    totalBytes: 0,
  };
  private progressListeners = new Set<ProgressListener>();
  private speakingListeners = new Set<SpeakingListener>();
  private pending = new Map<
    number,
    { resolve: (res: { pcm: Float32Array; sampleRate: number; elapsedMs: number }) => void; reject: (err: Error) => void }
  >();
  private nextReqId = 1;
  private loadPromise: Promise<boolean> | null = null;
  private generationToken = 0;
  private isSpeaking = false;
  private audioSink: PcmAudioSink | null = null;
  private fallbackCtx: AudioContext | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private lastLatencyMs: number | null = null;

  public getState(): KokoroProgressState {
    return { ...this.state };
  }

  public getIsSpeaking(): boolean {
    return this.isSpeaking;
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
          this.setState({
            status: 'failed',
            error: String(msg.message || 'Voice download failed'),
          });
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
      if (!this.fallbackCtx) this.fallbackCtx = new AC();
      if (this.fallbackCtx.state === 'suspended') {
        void this.fallbackCtx.resume().catch(() => {});
      }
    } catch {
      // ignore unlock errors
    }
  }

  public ensureLoaded(): Promise<boolean> {
    if (this.state.status === 'ready') return Promise.resolve(true);
    if (this.loadPromise) return this.loadPromise;
    const worker = this.ensureWorker();
    if (!worker) {
      this.setState({ status: 'failed', error: 'Web Workers are unavailable in this browser.' });
      return Promise.resolve(false);
    }

    this.setState({ status: 'loading', progress: Math.max(this.state.progress, 1), error: undefined });
    this.loadPromise = new Promise<boolean>((resolve) => {
      const off = this.onProgress((st) => {
        if (st.status === 'ready') {
          off();
          resolve(true);
        } else if (st.status === 'failed') {
          off();
          this.loadPromise = null;
          resolve(false);
        }
      });
      worker.postMessage({
        type: 'load',
        modelId: ANANYA_3D_ASSETS.kokoroModelId,
        dtype: ANANYA_3D_ASSETS.kokoroDtype,
      });
    });
    return this.loadPromise;
  }

  private synthesizeSentence(text: string, speed = 1.0): Promise<{ pcm: Float32Array; sampleRate: number; elapsedMs: number }> {
    const worker = this.ensureWorker();
    if (!worker || this.state.status !== 'ready') {
      return Promise.reject(new Error('Kokoro TTS not ready'));
    }
    const id = this.nextReqId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      worker.postMessage({
        type: 'generate',
        id,
        text,
        voice: ANANYA_3D_ASSETS.kokoroVoice,
        speed,
      });
    });
  }

  private async playWithFallbackCtx(
    pcm: Float32Array,
    sampleRate: number,
    isActive: () => boolean
  ): Promise<void> {
    if (!isActive()) return;
    this.unlockAudio();
    const ctx = this.fallbackCtx;
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
    const buffer = ctx.createBuffer(1, pcm.length, sampleRate);
    buffer.getChannelData(0).set(pcm);
    await new Promise<void>((resolve) => {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      this.activeSource = src;
      src.onended = () => {
        if (this.activeSource === src) this.activeSource = null;
        resolve();
      };
      src.start();
    });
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

    if (this.state.status !== 'ready') {
      const ok = await this.ensureLoaded();
      if (!isActive()) return false;
      if (!ok) {
        opts.onFallback?.(this.state.error || 'Voice download unavailable');
        return false;
      }
    }

    try {
      // Kick off synthesis for sentence 0 immediately, then pipeline sentence i+1 while sentence i plays
      let currentPromise = this.synthesizeSentence(sentences[0], speed);
      let started = false;

      for (let i = 0; i < sentences.length; i++) {
        if (!isActive()) return false;
        const audio = await currentPromise;
        if (!isActive()) return false;

        const nextPromise =
          i + 1 < sentences.length ? this.synthesizeSentence(sentences[i + 1], speed) : null;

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
          await this.playWithFallbackCtx(audio.pcm, audio.sampleRate, isActive);
        }

        if (nextPromise) {
          currentPromise = nextPromise;
        }
      }

      if (isActive()) {
        this.setSpeaking(false);
        opts.onEnd?.();
      }
      return true;
    } catch (err) {
      if (isActive()) {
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
    if (this.fallbackCtx) {
      void this.fallbackCtx.close().catch(() => {});
      this.fallbackCtx = null;
    }
    this.loadPromise = null;
    this.audioSink = null;
  }
}

export const KokoroTtsService = new KokoroTtsManager();
