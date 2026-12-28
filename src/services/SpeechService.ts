import type { Viseme } from '@/src/types';
import type { MouthShape } from '@/src/constants/portraitRig';

export type { MouthShape };
export type VoiceMode = 'neural' | 'browser';

export interface VoiceProfile {
  id: string;
  label: string;
  accent: string;
  neuralVoiceId: string;
  lang: string;
  pitch: number;
  rate: number;
  preferFemale: boolean;
  emotion: 'warm' | 'friendly' | 'calm' | 'neutral';
}

export const VOICE_PROFILES: Record<string, VoiceProfile> = {
  judge_female: {
    id: 'judge_female',
    label: 'Ananya (Warm Teacher)',
    accent: 'en-IN',
    neuralVoiceId: 'judge_female',
    lang: 'en-IN',
    pitch: 1.06,
    rate: 1.0,
    preferFemale: true,
    emotion: 'warm',
  },
  judge_male: {
    id: 'judge_male',
    label: 'Rohan (Friendly Manager)',
    accent: 'en-IN',
    neuralVoiceId: 'judge_male',
    lang: 'en-IN',
    pitch: 0.94,
    rate: 1.0,
    preferFemale: false,
    emotion: 'friendly',
  },
  judge_prof: {
    id: 'judge_prof',
    label: 'Nandhini (Calm Senior Chair)',
    accent: 'en-IN',
    neuralVoiceId: 'judge_prof',
    lang: 'en-IN',
    pitch: 1.0,
    rate: 0.94,
    preferFemale: true,
    emotion: 'calm',
  },
  judge_karthik: {
    id: 'judge_karthik',
    label: 'Karthik (Direct Hiring Lead)',
    accent: 'en-IN',
    neuralVoiceId: 'judge_karthik',
    lang: 'en-IN',
    pitch: 0.86,
    rate: 1.08,
    preferFemale: false,
    emotion: 'neutral',
  },
  judge_meera: {
    id: 'judge_meera',
    label: 'Meera (Speaking Mentor)',
    accent: 'en-IN',
    neuralVoiceId: 'judge_meera',
    lang: 'en-IN',
    pitch: 1.05,
    rate: 0.96,
    preferFemale: true,
    emotion: 'warm',
  },
  judge_imran: {
    id: 'judge_imran',
    label: 'Imran (Panel Lead & Mentor)',
    accent: 'en-IN',
    neuralVoiceId: 'judge_imran',
    lang: 'en-IN',
    pitch: 0.86,
    rate: 0.96,
    preferFemale: false,
    emotion: 'calm',
  },
  judge_priya: {
    id: 'judge_priya',
    label: 'Priya (Career Coach)',
    accent: 'en-IN',
    neuralVoiceId: 'judge_priya',
    lang: 'en-IN',
    pitch: 1.08,
    rate: 1.0,
    preferFemale: true,
    emotion: 'friendly',
  },
  judge_harpreet: {
    id: 'judge_harpreet',
    label: 'Harpreet (Public Speaking Chair)',
    accent: 'en-IN',
    neuralVoiceId: 'judge_harpreet',
    lang: 'en-IN',
    pitch: 0.9,
    rate: 0.96,
    preferFemale: false,
    emotion: 'neutral',
  },
  judge_lakshmi: {
    id: 'judge_lakshmi',
    label: 'Lakshmi (Senior Educator)',
    accent: 'en-IN',
    neuralVoiceId: 'judge_lakshmi',
    lang: 'en-IN',
    pitch: 1.1,
    rate: 0.98,
    preferFemale: true,
    emotion: 'warm',
  },
  npc_warm: {
    id: 'npc_warm',
    label: 'Warm Host',
    accent: 'en-IN',
    neuralVoiceId: 'npc_warm',
    lang: 'en-IN',
    pitch: 1.05,
    rate: 1.0,
    preferFemale: true,
    emotion: 'warm',
  },
  npc_crisp: {
    id: 'npc_crisp',
    label: 'Crisp Attendant',
    accent: 'en-IN',
    neuralVoiceId: 'npc_crisp',
    lang: 'en-IN',
    pitch: 0.96,
    rate: 1.0,
    preferFemale: false,
    emotion: 'friendly',
  },
};

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechCtor(): (new () => SpeechRecognitionInstance) | null {
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return typeof window !== 'undefined' && getSpeechCtor() !== null;
}

export function pickVisemeFromChar(ch: string, nextCh = ''): Viseme {
  const c = ch.toLowerCase();
  const n = nextCh.toLowerCase();
  if (c === 't' && n === 'h') return 'th';
  if ('mbp'.includes(c)) return 'mbp';
  if ('fv'.includes(c)) return 'fv';
  if (c === 'u' || c === 'w') return 'uu';
  if (c === 'o') return 'oo';
  if ('ei'.includes(c)) return 'ee';
  if (c === 'a') return 'aa';
  if (',.;:!?'.includes(c)) return 'rest';
  return 'rest';
}

export function wordToVisemes(word: string): Viseme[] {
  const clean = word.toLowerCase();
  if (!clean) return ['rest'];
  const seq: Viseme[] = [];
  for (let i = 0; i < clean.length; i++) {
    const v = pickVisemeFromChar(clean[i], clean[i + 1] || '');
    if (v === 'th') i += 1;
    if (v !== 'rest' || seq.length === 0) {
      if (seq[seq.length - 1] !== v) seq.push(v);
    }
  }
  return seq.slice(0, 4);
}

function splitPhrases(text: string): Array<{ text: string; pauseMs: number }> {
  const parts = text.match(/[^,.!?;:]+[,.!?;:]*/g) || [text];
  return parts
    .map((p) => {
      const trimmed = p.trim();
      if (!trimmed) return null;
      const last = trimmed.slice(-1);
      let pauseMs = 0;
      if ('.!?'.includes(last)) pauseMs = 520;
      else if (',;:'.includes(last)) pauseMs = 240;
      return { text: trimmed, pauseMs };
    })
    .filter((x): x is { text: string; pauseMs: number } => Boolean(x));
}

export interface SpeakOptions {
  pitch?: number;
  rate?: number;
  lang?: string;
  preferFemale?: boolean;
  englishOnly?: boolean;
  voiceProfileId?: string;
  voiceId?: string;
  emotion?: string;
  isFixedLine?: boolean;
  onWord?: (word: string, charIdx: number) => void;
  onViseme?: (v: Viseme) => void;
  onEnd?: () => void;
}

class SpeechServiceImpl {
  private recognition: SpeechRecognitionInstance | null = null;
  private visemeTimers: number[] = [];
  private listening = false;
  private shouldKeepListening = false;
  private activeToken = 0;
  private currentAudio: HTMLAudioElement | null = null;
  private currentAudioUrl: string | null = null;
  private activeFetchAbort: AbortController | null = null;
  private lipRafId: number | null = null;
  private voiceMode: VoiceMode = 'browser';
  private neuralAvailable: boolean | null = null;
  private modeListeners = new Set<(mode: VoiceMode) => void>();
  private noticeListeners = new Set<(notice: { reason: string; message: string }) => void>();
  private preparingListeners = new Set<(preparing: boolean) => void>();
  private isPreparing = false;
  private lastFallbackNotice: { reason: string; message: string } | null = null;
  private audioBlobCache = new Map<string, string>();
  private readonly maxBlobCache = 80;

  private analyserCtx: AudioContext | null = null;
  private analyserNode: AnalyserNode | null = null;
  private analyserConnected = false;
  private analyserTimeData: Uint8Array<ArrayBuffer> | null = null;
  private audioSourceMap = new WeakMap<HTMLAudioElement, MediaElementAudioSourceNode>();
  private mouthListeners = new Set<(shape: MouthShape) => void>();
  private levelListeners = new Set<(level: number) => void>();
  private currentMouthShape: MouthShape = 'closed';
  private currentAudioLevel = 0;
  private lipSyncDelayMs = 0;
  private smoothedLevel = 0;
  private peakEnv = 0.065;
  private lastShapeChangeMs = 0;
  private silenceSinceMs = 0;
  private roundPulseCounter = 0;
  private pendingMouthTimers: number[] = [];
  private activeSyncTestNodes: { stop: () => void } | null = null;

  public getVoiceMode(): VoiceMode {
    return this.voiceMode;
  }

  public getLastFallbackNotice(): { reason: string; message: string } | null {
    return this.lastFallbackNotice;
  }

  public onModeChange(cb: (mode: VoiceMode) => void): () => void {
    this.modeListeners.add(cb);
    cb(this.voiceMode);
    return () => this.modeListeners.delete(cb);
  }

  public onFallbackNotice(cb: (notice: { reason: string; message: string }) => void): () => void {
    this.noticeListeners.add(cb);
    if (this.lastFallbackNotice) cb(this.lastFallbackNotice);
    return () => this.noticeListeners.delete(cb);
  }

  private emitFallbackNotice(reason: string, message: string): void {
    this.lastFallbackNotice = { reason, message };
    this.noticeListeners.forEach((cb) => cb({ reason, message }));
  }

  public getIsPreparing(): boolean {
    return this.isPreparing;
  }

  public onPreparingChange(cb: (preparing: boolean) => void): () => void {
    this.preparingListeners.add(cb);
    cb(this.isPreparing);
    return () => this.preparingListeners.delete(cb);
  }

  private setPreparing(next: boolean): void {
    if (this.isPreparing !== next) {
      this.isPreparing = next;
      this.preparingListeners.forEach((cb) => cb(next));
    }
    if (next) {
      this.emitMouthShape('closed', true);
      this.emitAudioLevel(0);
    }
  }

  public setLipSyncDelayMs(ms: number): void {
    this.lipSyncDelayMs = Number.isFinite(ms) ? Math.max(-150, Math.min(250, Math.round(ms))) : 0;
  }

  public getCurrentMouthShape(): MouthShape {
    return this.currentMouthShape;
  }

  public getCurrentAudioLevel(): number {
    return this.currentAudioLevel;
  }

  public onMouthShape(cb: (shape: MouthShape) => void): () => void {
    this.mouthListeners.add(cb);
    cb(this.currentMouthShape);
    return () => this.mouthListeners.delete(cb);
  }

  public onAudioLevel(cb: (level: number) => void): () => void {
    this.levelListeners.add(cb);
    cb(this.currentAudioLevel);
    return () => this.levelListeners.delete(cb);
  }

  private emitAudioLevel(level: number): void {
    this.currentAudioLevel = level;
    this.levelListeners.forEach((cb) => cb(level));
  }

  private emitMouthShape(shape: MouthShape, immediate = false): void {
    const apply = () => {
      if (this.currentMouthShape !== shape) {
        this.currentMouthShape = shape;
        this.mouthListeners.forEach((cb) => cb(shape));
      }
    };
    if (immediate || this.lipSyncDelayMs <= 0) {
      if (immediate) {
        for (const id of this.pendingMouthTimers) window.clearTimeout(id);
        this.pendingMouthTimers = [];
      }
      apply();
      return;
    }
    const id = window.setTimeout(() => {
      this.pendingMouthTimers = this.pendingMouthTimers.filter((t) => t !== id);
      apply();
    }, this.lipSyncDelayMs);
    this.pendingMouthTimers.push(id);
  }

  private mouthToViseme(shape: MouthShape): Viseme {
    if (shape === 'open') return 'aa';
    if (shape === 'round') return 'oo';
    if (shape === 'mid') return 'ee';
    return 'rest';
  }

  private resetLipEnvelope(): void {
    this.smoothedLevel = 0;
    this.peakEnv = 0.065;
    this.lastShapeChangeMs = 0;
    this.silenceSinceMs = 0;
    this.roundPulseCounter = 0;
  }

  /**
   * Maps real-time RMS audio level to a mouth shape using adaptive loudness scaling,
   * fast attack / gentler release, >=80ms hold, and <=100ms close on silence.
   */
  private updateMouthFromRms(rms: number, nowMs: number): MouthShape {
    // Adaptive peak envelope calibrated for quiet neural MP3 speech (0.02..0.08 RMS) as well as louder tones
    if (rms > this.peakEnv) {
      this.peakEnv = this.peakEnv * 0.68 + rms * 0.32;
    } else if (rms > 0.008) {
      this.peakEnv = Math.max(0.028, this.peakEnv * 0.992);
    }
    const clampedPeak = Math.max(0.028, Math.min(0.35, this.peakEnv));
    const normalized = Math.min(1, rms / clampedPeak);

    // Asymmetric smoothing: quick opening (0.58), slightly gentler closing (0.28)
    const alpha = normalized > this.smoothedLevel ? 0.58 : 0.28;
    this.smoothedLevel = this.smoothedLevel + (normalized - this.smoothedLevel) * alpha;
    this.emitAudioLevel(this.smoothedLevel);

    // Negative delay subtly lowers the opening threshold so movement feels slightly earlier
    const bias = this.lipSyncDelayMs < 0 ? Math.min(0.05, Math.abs(this.lipSyncDelayMs) / 2800) : 0;
    const closedThr = Math.max(0.05, 0.09 - bias);
    const midThr = Math.max(0.18, 0.28 - bias);
    const openThr = Math.max(0.42, 0.55 - bias);

    if (this.smoothedLevel < closedThr) {
      if (this.silenceSinceMs === 0) this.silenceSinceMs = nowMs;
      // Close crisply within <=100ms (65ms debounce prevents tiny mid-syllable snaps)
      if (nowMs - this.silenceSinceMs >= 65 || this.currentMouthShape === 'closed') {
        if (this.currentMouthShape !== 'closed') {
          this.lastShapeChangeMs = nowMs;
        }
        return 'closed';
      }
      return this.currentMouthShape;
    }

    this.silenceSinceMs = 0;

    let target: MouthShape = 'mid';
    if (this.smoothedLevel >= openThr) {
      if (this.currentMouthShape === 'closed' || this.currentMouthShape === 'mid') {
        this.roundPulseCounter += 1;
        target = this.roundPulseCounter % 4 === 0 ? 'round' : 'open';
      } else {
        target = this.currentMouthShape === 'round' ? 'round' : 'open';
      }
    } else if (this.smoothedLevel >= midThr) {
      target = this.currentMouthShape === 'open' && this.smoothedLevel > midThr + 0.08 ? 'open' : 'mid';
    } else {
      target = 'mid';
    }

    // Hold each non-closed shape for at least 80ms to prevent jitter
    if (target !== this.currentMouthShape && nowMs - this.lastShapeChangeMs < 80) {
      return this.currentMouthShape;
    }
    if (target !== this.currentMouthShape) {
      this.lastShapeChangeMs = nowMs;
    }
    return target;
  }

  public setNeuralAvailableHint(enabled: boolean): void {
    this.neuralAvailable = enabled;
    this.setVoiceMode(enabled ? 'neural' : 'browser');
  }

  private setVoiceMode(mode: VoiceMode): void {
    if (this.voiceMode !== mode) {
      this.voiceMode = mode;
      this.modeListeners.forEach((cb) => cb(mode));
    }
  }

  public unlockAudio(): void {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = this.analyserCtx || new AudioCtx();
        this.analyserCtx = ctx;
        if (ctx.state === 'suspended') {
          void ctx.resume().catch(() => {});
        }
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.getVoices();
      }
    } catch {
      // Ignore audio unlock errors on restricted browsers
    }
  }

  public attachAudioElement(el: HTMLAudioElement): () => number {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return () => 0;
      const ctx = this.analyserCtx || new AudioCtx();
      this.analyserCtx = ctx;
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      let source = this.audioSourceMap.get(el);
      if (!source) {
        source = ctx.createMediaElementSource(el);
        this.audioSourceMap.set(el, source);
      }
      const analyser = this.analyserNode || ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.08;
      this.analyserNode = analyser;
      if (!this.analyserTimeData) {
        this.analyserTimeData = new Uint8Array(new ArrayBuffer(analyser.fftSize));
      }
      // Keep ONE persistent analyser -> destination connection to avoid Safari/Chrome sentence-switch glitches
      if (!this.analyserConnected) {
        analyser.connect(ctx.destination);
        this.analyserConnected = true;
      }
      try {
        source.disconnect();
      } catch {
        // ignore if not connected yet
      }
      source.connect(analyser);
      return () => {
        if (!this.analyserNode || !this.analyserTimeData) return 0;
        this.analyserNode.getByteTimeDomainData(this.analyserTimeData);
        let sq = 0;
        for (let i = 0; i < this.analyserTimeData.length; i++) {
          const v = (this.analyserTimeData[i] - 128) / 128;
          sq += v * v;
        }
        return Math.sqrt(sq / this.analyserTimeData.length);
      };
    } catch {
      return () => 0;
    }
  }

  /**
   * Plays a short speech-cadence local audio test through the exact same AnalyserNode
   * so Admin can verify mouth-to-audio sync and delay without spending Fish Audio credits.
   */
  public playSyncTest(onDone?: () => void): void {
    this.stopSpeaking();
    this.unlockAudio();
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        onDone?.();
        return;
      }
      const ctx = this.analyserCtx || new AudioCtx();
      this.analyserCtx = ctx;
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      const token = ++this.activeToken;
      this.resetLipEnvelope();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const analyser = this.analyserNode || ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.08;
      this.analyserNode = analyser;
      if (!this.analyserTimeData) {
        this.analyserTimeData = new Uint8Array(new ArrayBuffer(analyser.fftSize));
      }
      if (!this.analyserConnected) {
        analyser.connect(ctx.destination);
        this.analyserConnected = true;
      }

      osc.type = 'triangle';
      osc.frequency.value = 195;
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);

      // 5 distinct voiced syllable pulses with crisp silent gaps
      const pulses: Array<[number, number, number, number]> = [
        [0.05, 0.14, 0.24, 210],
        [0.36, 0.22, 0.20, 175],
        [0.68, 0.26, 0.28, 225],
        [1.12, 0.12, 0.16, 185],
        [1.36, 0.28, 0.30, 200],
      ];
      for (const [start, dur, amp, freq] of pulses) {
        osc.frequency.setValueAtTime(freq, now + start);
        gain.gain.setValueAtTime(0.0001, now + start);
        gain.gain.linearRampToValueAtTime(amp, now + start + 0.03);
        gain.gain.setValueAtTime(amp, now + start + dur - 0.03);
        gain.gain.linearRampToValueAtTime(0.0001, now + start + dur);
      }
      const totalSec = 1.85;

      osc.connect(gain);
      gain.connect(analyser);

      let stopped = false;
      const finish = () => {
        if (stopped) return;
        stopped = true;
        try {
          osc.stop();
          osc.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
        if (this.activeSyncTestNodes) this.activeSyncTestNodes = null;
        if (this.lipRafId !== null) {
          cancelAnimationFrame(this.lipRafId);
          this.lipRafId = null;
        }
        this.emitAudioLevel(0);
        this.emitMouthShape('closed', true);
        onDone?.();
      };
      this.activeSyncTestNodes = { stop: finish };

      osc.start(now);
      osc.stop(now + totalSec);
      osc.onended = finish;

      const tick = () => {
        if (stopped || token !== this.activeToken || !this.analyserNode || !this.analyserTimeData) return;
        this.analyserNode.getByteTimeDomainData(this.analyserTimeData);
        let sq = 0;
        for (let i = 0; i < this.analyserTimeData.length; i++) {
          const v = (this.analyserTimeData[i] - 128) / 128;
          sq += v * v;
        }
        const rms = Math.sqrt(sq / this.analyserTimeData.length);
        const shape = this.updateMouthFromRms(rms, performance.now());
        this.emitMouthShape(shape);
        this.lipRafId = requestAnimationFrame(tick);
      };
      this.lipRafId = requestAnimationFrame(tick);
    } catch {
      onDone?.();
    }
  }

  private clearVisemeTimers() {
    for (const id of this.visemeTimers) window.clearTimeout(id);
    this.visemeTimers = [];
    for (const id of this.pendingMouthTimers) window.clearTimeout(id);
    this.pendingMouthTimers = [];
    if (this.lipRafId !== null) {
      cancelAnimationFrame(this.lipRafId);
      this.lipRafId = null;
    }
  }

  private scheduleWordVisemes(word: string, onViseme?: (v: Viseme) => void) {
    this.clearVisemeTimers();
    const seq = wordToVisemes(word);
    seq.forEach((v, idx) => {
      const id = window.setTimeout(() => {
        onViseme?.(v);
        const shape: MouthShape = v === 'aa' ? 'open' : v === 'oo' || v === 'uu' ? 'round' : v === 'rest' || v === 'mbp' ? 'closed' : 'mid';
        this.emitMouthShape(shape, true);
      }, idx * 85);
      this.visemeTimers.push(id);
    });
    const endId = window.setTimeout(() => {
      onViseme?.('rest');
      this.emitMouthShape('closed', true);
    }, seq.length * 85 + 50);
    this.visemeTimers.push(endId);
  }

  /** Silently pre-fetch and cache fixed greetings/common lines for instant (<100ms) playback. */
  prefetchLines(lines: string[], voiceProfileId: string): void {
    if (typeof window === 'undefined' || this.neuralAvailable === false) return;
    const unique = Array.from(new Set(lines.map((l) => String(l || '').trim()).filter((l) => l.length > 0 && l.length <= 240))).slice(0, 6);
    for (const line of unique) {
      const cacheKey = `${voiceProfileId}|${line.toLowerCase()}`;
      if (this.audioBlobCache.has(cacheKey)) continue;
      void fetch('/api/voice/tts', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: line,
          characterId: voiceProfileId,
          lang: 'en-IN',
          rate: 1.0,
          isFixedLine: true,
        }),
      })
        .then(async (res) => {
          const ct = (res.headers.get('content-type') || '').toLowerCase();
          if (!res.ok || !ct.startsWith('audio/')) return;
          const blob = await res.blob();
          if (blob.size < 512) return;
          if (!this.audioBlobCache.has(cacheKey) && this.audioBlobCache.size < this.maxBlobCache) {
            this.audioBlobCache.set(cacheKey, URL.createObjectURL(blob));
          }
        })
        .catch(() => {});
    }
  }

  speak(text: string, opts: SpeakOptions = {}): void {
    this.stopSpeaking();
    const cleanText = String(text || '').trim();
    if (!cleanText) {
      opts.onEnd?.();
      return;
    }
    const token = ++this.activeToken;
    const profile = opts.voiceProfileId ? VOICE_PROFILES[opts.voiceProfileId] : undefined;
    const rate = opts.rate ?? profile?.rate ?? 1.0;
    const pitch = opts.pitch ?? profile?.pitch ?? 1.0;
    const lang = opts.englishOnly ? 'en-IN' : opts.lang ?? profile?.lang ?? 'en-IN';
    const preferFemale = opts.preferFemale ?? profile?.preferFemale ?? true;
    const voiceId = opts.voiceId ?? profile?.neuralVoiceId;
    const emotion = opts.emotion ?? profile?.emotion ?? 'warm';

    // Try server-side neural TTS first unless we already confirmed server TTS is disabled
    if (typeof window !== 'undefined' && this.neuralAvailable !== false && !lang.toLowerCase().startsWith('ta')) {
      const sentences = cleanText
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (sentences.length > 1) {
        const charId = opts.voiceProfileId || voiceId || 'judge_female';
        // Start prefetching remaining sentences immediately while sentence 1 plays
        this.prefetchLines(sentences.slice(1), charId);
        let idx = 0;
        const playNextSentence = () => {
          if (token !== this.activeToken) return;
          if (idx >= sentences.length) {
            opts.onEnd?.();
            return;
          }
          const part = sentences[idx++];
          void this.tryNeuralSpeak(token, part, {
            ...opts,
            rate,
            pitch,
            lang,
            preferFemale,
            voiceId,
            emotion,
            onEnd: playNextSentence,
          });
        };
        playNextSentence();
        return;
      }
      void this.tryNeuralSpeak(token, cleanText, { ...opts, rate, pitch, lang, preferFemale, voiceId, emotion });
      return;
    }

    this.speakWithBrowserBackup(token, cleanText, { ...opts, rate: opts.rate ?? 1.0, pitch, lang, preferFemale });
  }

  private async tryNeuralSpeak(
    token: number,
    text: string,
    opts: SpeakOptions & { rate: number; pitch: number; lang: string; preferFemale: boolean }
  ): Promise<void> {
    const characterId = opts.voiceProfileId || opts.voiceId || 'judge_female';
    const cacheKey = `${characterId}|${text.trim().toLowerCase()}`;
    const playBlobUrl = async (url: string, fromCache: boolean) => {
      if (token !== this.activeToken) return;
      this.neuralAvailable = true;
      this.setVoiceMode('neural');
      const audio = new Audio(url);
      audio.setAttribute('playsinline', '');
      (audio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
      audio.preload = 'auto';
      // Adjust playback speed locally so Slow (0.78x) never burns extra Fish Audio credits!
      audio.playbackRate = Math.max(0.65, Math.min(1.4, opts.rate || 1.0));
      this.currentAudio = audio;
      this.currentAudioUrl = fromCache ? null : url;
      this.resetLipEnvelope();
      this.emitMouthShape('closed', true);
      opts.onViseme?.('rest');

      const getRms = this.attachAudioElement(audio);
      const stepLip = () => {
        if (token !== this.activeToken || audio.paused || audio.ended) {
          this.emitAudioLevel(0);
          this.emitMouthShape('closed', true);
          opts.onViseme?.('rest');
          return;
        }
        // Only open mouth once sound is genuinely playing past start buffer
        if (audio.readyState >= 2 && audio.currentTime > 0) {
          const rms = getRms();
          const shape = this.updateMouthFromRms(rms, performance.now());
          this.emitMouthShape(shape);
          opts.onViseme?.(this.mouthToViseme(shape));
        } else {
          this.emitAudioLevel(0);
          this.emitMouthShape('closed', true);
          opts.onViseme?.('rest');
        }
        this.lipRafId = requestAnimationFrame(stepLip);
      };

      const finish = () => {
        if (token !== this.activeToken) return;
        this.clearVisemeTimers();
        this.emitAudioLevel(0);
        this.emitMouthShape('closed', true);
        opts.onViseme?.('rest');
        this.cleanupAudio();
        opts.onEnd?.();
      };

      audio.onplay = () => {
        if (this.lipRafId !== null) cancelAnimationFrame(this.lipRafId);
        this.lipRafId = requestAnimationFrame(stepLip);
      };
      audio.onpause = () => {
        if (this.lipRafId !== null) {
          cancelAnimationFrame(this.lipRafId);
          this.lipRafId = null;
        }
        this.emitAudioLevel(0);
        this.emitMouthShape('closed', true);
        opts.onViseme?.('rest');
      };
      audio.onended = finish;
      audio.onerror = () => {
        this.emitAudioLevel(0);
        this.emitMouthShape('closed', true);
        opts.onViseme?.('rest');
        this.cleanupAudio();
        this.setVoiceMode('browser');
        this.speakWithBrowserBackup(token, text, opts);
      };
      if (this.analyserCtx?.state === 'suspended') {
        await this.analyserCtx.resume().catch(() => {});
      }
      await audio.play().catch(() => {
        this.emitAudioLevel(0);
        this.emitMouthShape('closed', true);
        opts.onViseme?.('rest');
        this.cleanupAudio();
        this.setVoiceMode('browser');
        this.speakWithBrowserBackup(token, text, opts);
      });
    };

    const cachedUrl = this.audioBlobCache.get(cacheKey);
    if (cachedUrl) {
      await playBlobUrl(cachedUrl, true);
      return;
    }

    const controller = new AbortController();
    this.activeFetchAbort = controller;
    let timedOut = false;
    this.setPreparing(true);
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 15000);
    try {
      const res = await fetch('/api/voice/tts', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          text,
          voiceId: opts.voiceId,
          characterId,
          lang: opts.lang,
          rate: 1.0,
          pitch: opts.pitch,
          emotion: opts.emotion,
          isFixedLine: opts.isFixedLine,
        }),
      });
      window.clearTimeout(timeoutId);
      if (token !== this.activeToken) return;
      this.setPreparing(false);
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.startsWith('audio/')) {
        let reason = 'not_configured';
        let message = 'Backup voice active — natural voice is not ready yet.';
        try {
          const payload = (await res.json()) as { reason?: string; message?: string };
          if (payload?.reason) reason = payload.reason;
          if (payload?.message) message = payload.message;
        } catch {
          // ignore JSON parse error
        }
        if (reason === 'not_configured' || reason === 'quota') {
          this.neuralAvailable = false;
        }
        this.emitFallbackNotice(reason, message);
        this.setVoiceMode('browser');
        this.speakWithBrowserBackup(token, text, { ...opts, rate: 1.0 });
        return;
      }

      const blob = await res.blob();
      if (token !== this.activeToken) return;
      if (blob.size < 512) {
        this.emitFallbackNotice('error', 'Backup voice active — empty audio received.');
        this.setVoiceMode('browser');
        this.speakWithBrowserBackup(token, text, { ...opts, rate: 1.0 });
        return;
      }
      const url = URL.createObjectURL(blob);
      if (this.audioBlobCache.size >= this.maxBlobCache) {
        const oldestKey = this.audioBlobCache.keys().next().value;
        if (oldestKey) {
          const oldUrl = this.audioBlobCache.get(oldestKey);
          if (oldUrl) URL.revokeObjectURL(oldUrl);
          this.audioBlobCache.delete(oldestKey);
        }
      }
      this.audioBlobCache.set(cacheKey, url);
      await playBlobUrl(url, true);
    } catch (err) {
      window.clearTimeout(timeoutId);
      if (token !== this.activeToken) return;
      this.setPreparing(false);
      if (!timedOut && (err as Error)?.name === 'AbortError') return;
      this.emitFallbackNotice(
        timedOut ? 'timeout' : 'error',
        timedOut
          ? 'Backup voice active (1.0x) — natural voice timed out after 15s.'
          : 'Backup voice active (1.0x) — natural voice could not connect right now.'
      );
      this.setVoiceMode('browser');
      this.speakWithBrowserBackup(token, text, { ...opts, rate: 1.0 });
    } finally {
      window.clearTimeout(timeoutId);
      if (this.activeFetchAbort === controller) {
        this.activeFetchAbort = null;
        this.setPreparing(false);
      }
    }
  }

  private speakWithBrowserBackup(
    token: number,
    text: string,
    opts: SpeakOptions & { rate: number; pitch: number; lang: string; preferFemale: boolean }
  ): void {
    this.setVoiceMode('browser');
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      opts.onEnd?.();
      return;
    }

    const phrases = splitPhrases(text);
    const voices = window.speechSynthesis.getVoices();
    const isTamil = !opts.englishOnly && opts.lang.toLowerCase().startsWith('ta');
    const candidateVoices = isTamil
      ? voices.filter((v) => v.lang.toLowerCase().startsWith('ta'))
      : voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    const chosen =
      candidateVoices.find((v) =>
        opts.preferFemale
          ? /female|veena|heera|neerja|samantha|aria|zira|natural/i.test(v.name)
          : /male|rishi|prabhat|daniel|david|guy|natural/i.test(v.name)
      ) ||
      candidateVoices.find((v) => v.lang.includes('IN')) ||
      candidateVoices[0];

    let phraseIdx = 0;
    let charOffset = 0;

    const speakNextPhrase = () => {
      if (token !== this.activeToken) return;
      if (phraseIdx >= phrases.length) {
        this.clearVisemeTimers();
        opts.onViseme?.('rest');
        opts.onEnd?.();
        return;
      }
      const phrase = phrases[phraseIdx++];
      const phraseStart = Math.max(0, text.indexOf(phrase.text, charOffset));
      charOffset = phraseStart + phrase.text.length;

      const utter = new SpeechSynthesisUtterance(phrase.text);
      utter.lang = isTamil && candidateVoices.length === 0 ? 'en-IN' : opts.lang;
      utter.pitch = opts.pitch;
      utter.rate = opts.rate;
      if (chosen) utter.voice = chosen;

      let sawBoundary = false;
      let started = false;
      const startTimedPattern = () => {
        if (token !== this.activeToken || started) return;
        started = true;
        const words = phrase.text.split(/\s+/).filter(Boolean);
        let delay = 0;
        let localPos = 0;
        words.forEach((w) => {
          const foundAt = phrase.text.indexOf(w, localPos);
          const pos = foundAt >= 0 ? foundAt : localPos;
          localPos = pos + w.length;
          const tid = window.setTimeout(() => {
            if (token === this.activeToken && !sawBoundary) {
              opts.onWord?.(w, phraseStart + pos);
              this.scheduleWordVisemes(w, opts.onViseme);
            }
          }, delay);
          this.visemeTimers.push(tid);
          const rateScale = Math.max(0.65, Math.min(1.6, opts.rate));
          delay += Math.max(150, Math.min(380, (w.length * 52) / rateScale));
        });
      };

      utter.onstart = () => {
        if (token !== this.activeToken) return;
        const t = window.setTimeout(() => {
          if (!sawBoundary) startTimedPattern();
        }, 90);
        this.visemeTimers.push(t);
      };

      utter.onboundary = (ev) => {
        if (token !== this.activeToken) return;
        sawBoundary = true;
        const slice = phrase.text.slice(ev.charIndex).split(/\s+/)[0] || '';
        opts.onWord?.(slice, phraseStart + ev.charIndex);
        this.scheduleWordVisemes(slice, opts.onViseme);
      };

      const onPhraseDone = () => {
        if (token !== this.activeToken) return;
        this.clearVisemeTimers();
        this.emitAudioLevel(0);
        this.emitMouthShape('closed', true);
        opts.onViseme?.('rest');
        if (phraseIdx >= phrases.length) {
          opts.onEnd?.();
        } else {
          const pid = window.setTimeout(speakNextPhrase, phrase.pauseMs);
          this.visemeTimers.push(pid);
        }
      };

      utter.onend = onPhraseDone;
      utter.onerror = onPhraseDone;
      window.speechSynthesis.speak(utter);
    };

    speakNextPhrase();
  }

  private cleanupAudio(): void {
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.src = '';
      } catch {
        // ignore
      }
      this.currentAudio = null;
    }
    if (this.currentAudioUrl) {
      try {
        URL.revokeObjectURL(this.currentAudioUrl);
      } catch {
        // ignore
      }
      this.currentAudioUrl = null;
    }
  }

  pauseSpeaking(): void {
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
      } catch {
        // ignore
      }
    }
    this.emitAudioLevel(0);
    this.emitMouthShape('closed', true);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.pause();
      } catch {
        // ignore
      }
    }
  }

  resumeSpeaking(): void {
    if (this.currentAudio) {
      try {
        void this.currentAudio.play();
      } catch {
        // ignore
      }
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.resume();
      } catch {
        // ignore
      }
    }
  }

  stopSpeaking(): void {
    this.activeToken += 1;
    if (this.activeSyncTestNodes) {
      this.activeSyncTestNodes.stop();
    }
    if (this.activeFetchAbort) {
      try {
        this.activeFetchAbort.abort();
      } catch {
        // ignore
      }
      this.activeFetchAbort = null;
    }
    this.cleanupAudio();
    this.clearVisemeTimers();
    this.emitAudioLevel(0);
    this.emitMouthShape('closed', true);
    this.setPreparing(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  startListening(callbacks: {
    lang?: string;
    onTranscript: (finalText: string, interimText: string) => void;
    onError?: (err: string) => void;
    onEnd?: () => void;
  }): boolean {
    const Ctor = getSpeechCtor();
    if (!Ctor) return false;
    this.stopListening();

    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = callbacks.lang || 'en-IN';
    let finalAcc = '';
    this.shouldKeepListening = true;
    this.listening = true;

    rec.onresult = (ev) => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i];
        if (res.isFinal) {
          finalAcc += (finalAcc ? ' ' : '') + res[0].transcript.trim();
        } else {
          interim += res[0].transcript;
        }
      }
      callbacks.onTranscript(finalAcc, interim.trim());
    };

    rec.onerror = (ev) => {
      if (ev.error === 'no-speech' && this.shouldKeepListening) return;
      callbacks.onError?.(ev.error);
    };

    rec.onend = () => {
      if (this.shouldKeepListening) {
        try {
          rec.start();
          return;
        } catch {
          // stop cleanly below
        }
      }
      this.listening = false;
      callbacks.onEnd?.();
    };

    try {
      rec.start();
      this.recognition = rec;
      return true;
    } catch {
      this.listening = false;
      return false;
    }
  }

  stopListening(): void {
    this.shouldKeepListening = false;
    this.listening = false;
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // ignore
      }
      this.recognition = null;
    }
  }

  isListening(): boolean {
    return this.listening;
  }
}

export const SpeechService = new SpeechServiceImpl();
