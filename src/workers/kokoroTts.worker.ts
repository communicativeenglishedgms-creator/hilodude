import { KokoroTTS } from 'kokoro-js';

type WorkerIncoming =
  | { type: 'load'; modelId: string; dtype: 'q8' | 'fp32' | 'fp16' | 'q4' }
  | { type: 'generate'; id: number; text: string; voice: string; speed: number };

let ttsInstance: KokoroTTS | null = null;
let loadPromise: Promise<KokoroTTS> | null = null;

const fileProgress = new Map<string, { loaded: number; total: number }>();

function emitAggregateProgress(file?: string) {
  let loaded = 0;
  let total = 0;
  fileProgress.forEach((entry) => {
    loaded += entry.loaded;
    total += entry.total;
  });
  const progress = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
  self.postMessage({
    type: 'progress',
    progress,
    loaded,
    total,
    file: file || '',
  });
}

async function detectDevice(): Promise<'webgpu' | 'wasm'> {
  try {
    const nav = self.navigator as Navigator & { gpu?: { requestAdapter?: () => Promise<unknown> } };
    if (nav?.gpu?.requestAdapter) {
      const adapter = await nav.gpu.requestAdapter();
      if (adapter) return 'webgpu';
    }
  } catch {
    // Fall back to WASM
  }
  return 'wasm';
}

async function ensureLoaded(modelId: string, dtype: 'q8' | 'fp32' | 'fp16' | 'q4'): Promise<KokoroTTS> {
  if (ttsInstance) return ttsInstance;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const preferredDevice = await detectDevice();
    const progress_callback = (ev: { status?: string; file?: string; loaded?: number; total?: number; progress?: number }) => {
      const key = ev.file || 'model';
      if (typeof ev.loaded === 'number' && typeof ev.total === 'number' && ev.total > 0) {
        fileProgress.set(key, { loaded: ev.loaded, total: ev.total });
        emitAggregateProgress(ev.file);
      } else if (ev.status === 'done' && fileProgress.has(key)) {
        const prev = fileProgress.get(key)!;
        fileProgress.set(key, { loaded: prev.total, total: prev.total });
        emitAggregateProgress(ev.file);
      } else if (typeof ev.progress === 'number') {
        self.postMessage({
          type: 'progress',
          progress: Math.max(0, Math.min(100, Math.round(ev.progress))),
          loaded: 0,
          total: 0,
          file: ev.file || '',
        });
      }
    };

    try {
      const inst = await KokoroTTS.from_pretrained(modelId, {
        dtype,
        device: preferredDevice,
        progress_callback,
      });
      ttsInstance = inst;
      self.postMessage({ type: 'ready', device: preferredDevice });
      return inst;
    } catch (firstErr) {
      if (preferredDevice !== 'wasm') {
        fileProgress.clear();
        const inst = await KokoroTTS.from_pretrained(modelId, {
          dtype,
          device: 'wasm',
          progress_callback,
        });
        ttsInstance = inst;
        self.postMessage({ type: 'ready', device: 'wasm' });
        return inst;
      }
      throw firstErr;
    }
  })();

  try {
    return await loadPromise;
  } catch (err) {
    loadPromise = null;
    throw err;
  }
}

self.onmessage = async (event: MessageEvent<WorkerIncoming>) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === 'load') {
    try {
      await ensureLoaded(msg.modelId, msg.dtype);
    } catch (err) {
      self.postMessage({
        type: 'error',
        phase: 'load',
        message: err instanceof Error ? err.message : String(err),
      });
    }
    return;
  }

  if (msg.type === 'generate') {
    try {
      if (!ttsInstance) {
        throw new Error('Kokoro TTS model is not loaded yet.');
      }
      const t0 = performance.now();
      const rawAudio = await ttsInstance.generate(msg.text, {
        voice: msg.voice as Parameters<KokoroTTS['generate']>[1] extends { voice?: infer V } ? V : never,
        speed: msg.speed,
      });
      const pcm = rawAudio.audio instanceof Float32Array ? rawAudio.audio : new Float32Array(rawAudio.audio);
      const copy = new Float32Array(pcm.length);
      copy.set(pcm);
      const sampleRate = Number(rawAudio.sampling_rate) || 24000;
      const elapsedMs = Math.round(performance.now() - t0);
      self.postMessage(
        {
          type: 'audio',
          id: msg.id,
          buffer: copy.buffer,
          sampleRate,
          elapsedMs,
        },
        { transfer: [copy.buffer] }
      );
    } catch (err) {
      self.postMessage({
        type: 'error',
        phase: 'generate',
        id: msg.id,
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }
};
