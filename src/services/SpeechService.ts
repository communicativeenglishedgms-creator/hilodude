import type { Viseme } from '@/src/types';

export type MouthShape = 'closed' | 'mid' | 'open' | 'round';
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
  professor_owl: {
    id: 'professor_owl',
    label: 'Hoot (British Warm)',
    accent: 'en-GB',
    neuralVoiceId: 'professor_owl',
    lang: 'en-GB',
    pitch: 0.95,
    rate: 0.94,
    preferFemale: false,
    emotion: 'warm',
  },
  animal_zara: {
    id: 'animal_zara',
    label: 'Zara (Crisp US)',
    accent: 'en-US',
    neuralVoiceId: 'animal_zara',
    lang: 'en-US',
    pitch: 1.08,
    rate: 1.05,
    preferFemale: true,
    emotion: 'friendly',
  },
  animal_tara: {
    id: 'animal_tara',
    label: 'Tara (Warm Calm)',
    accent: 'en-US',
    neuralVoiceId: 'animal_tara',
    lang: 'en-US',
    pitch: 0.96,
    rate: 0.9,
    preferFemale: true,
    emotion: 'calm',
  },
  animal_bruno: {
    id: 'animal_bruno',
    label: 'Bruno (Upbeat US)',
    accent: 'en-US',
    neuralVoiceId: 'animal_bruno',
    lang: 'en-US',
    pitch: 1.04,
    rate: 1.04,
    preferFemale: false,
    emotion: 'friendly',
  },
  animal_misha: {
    id: 'animal_misha',
    label: 'Misha (Poised British)',
    accent: 'en-GB',
    neuralVoiceId: 'animal_misha',
    lang: 'en-GB',
    pitch: 1.03,
    rate: 0.98,
    preferFemale: true,
    emotion: 'neutral',
  },
  animal_leo: {
    id: 'animal_leo',
    label: 'Leo (Deep Executive)',
    accent: 'en-US',
    neuralVoiceId: 'animal_leo',
    lang: 'en-US',
    pitch: 0.86,
    rate: 0.94,
    preferFemale: false,
    emotion: 'calm',
  },
  animal_pip: {
    id: 'animal_pip',
    label: 'Pip (Gentle British)',
    accent: 'en-GB',
    neuralVoiceId: 'animal_pip',
    lang: 'en-GB',
    pitch: 1.0,
    rate: 0.96,
    preferFemale: false,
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

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence?: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives?: number;
  lang: string;
  onresult: ((ev: { resultIndex: number; results: ArrayLike<SpeechRecognitionResultLike> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function pickBestAlternative(res: SpeechRecognitionResultLike): string {
  const count = Math.max(1, res.length || 1);
  let bestText = (res[0]?.transcript || '').trim();
  let bestConf = typeof res[0]?.confidence === 'number' ? res[0].confidence : 0;
  for (let a = 1; a < count; a++) {
    const alt = res[a];
    const txt = (alt?.transcript || '').trim();
    if (!txt) continue;
    const conf = typeof alt?.confidence === 'number' ? alt.confidence : 0;
    if (!bestText || conf > bestConf) {
      bestText = txt;
      bestConf = conf;
    }
  }
  return bestText;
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
  private listenSessionId = 0;
  private restartTimer: number | null = null;
  private activeToken = 0;
  private currentAudio: HTMLAudioElement | null = null;
  private currentAudioUrl: string | null = null;
  private currentBufferSource: AudioBufferSourceNode | null = null;
  private activeFetchAbort: AbortController | null = null;
  private lipRafId: number | null = null;
  private voiceMode: VoiceMode = 'browser';
  private neuralAvailable: boolean | null = null;
  private modeListeners = new Set<(mode: VoiceMode) => void>();
  private noticeListeners = new Set<(notice: { reason: string; message: string }) => void>();
  private preparingListeners = new Set<(preparing: boolean) => void>();
  private isPreparing = false;
  // ONE unified speaking state (mirrored by onVoicePlayingChange for backwards compatibility)
  private isSpeaking = false;
  private speakingListeners = new Set<(speaking: boolean) => void>();
  private speakingSilenceTimer: number | null = null;
  private speakingSilenceSinceMs = 0;
  private readonly silenceHoldMs = 500;
  private readonly soundOnThreshold = 0.012;
  private readonly trimSampleThreshold = 0.008;
  private lastFallbackNotice: { reason: string; message: string } | null = null;
  private audioBlobCache = new Map<string, string>();
  private audioBytesCache = new Map<string, ArrayBuffer>();
  private decodedBufferCache = new Map<string, { buffer: AudioBuffer; startSec: number; endSec: number }>();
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
  private lastSpeakIsBackup = false;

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
    if (next && !this.isSpeaking) {
      this.emitMouthShape('closed', true);
      this.emitAudioLevel(0);
    }
  }

  public getIsSpeaking(): boolean {
    return this.isSpeaking;
  }

  public onSpeakingChange(cb: (speaking: boolean) => void): () => void {
    this.speakingListeners.add(cb);
    cb(this.isSpeaking);
    return () => this.speakingListeners.delete(cb);
  }

  public getIsVoicePlaying(): boolean {
    return this.isSpeaking;
  }

  public onVoicePlayingChange(cb: (playing: boolean) => void): () => void {
    return this.onSpeakingChange(cb);
  }

  public isUsingBackupVoice(): boolean {
    return this.lastSpeakIsBackup || this.voiceMode === 'browser';
  }

  private clearSpeakingSilenceTimer(): void {
    if (this.speakingSilenceTimer !== null) {
      window.clearTimeout(this.speakingSilenceTimer);
      this.speakingSilenceTimer = null;
    }
    this.speakingSilenceSinceMs = 0;
  }

  private setSpeaking(next: boolean): void {
    if (next) {
      this.clearSpeakingSilenceTimer();
    } else {
      this.clearSpeakingSilenceTimer();
    }
    if (this.isSpeaking !== next) {
      this.isSpeaking = next;
      this.speakingListeners.forEach((cb) => cb(next));
    }
  }

  /**
   * Feeds a live RMS reading into the unified speaking state:
   * - Turns ON only when actual sound is heard (rms >= soundOnThreshold).
   * - Holds ON across pauses shorter than 500ms.
   * - Turns OFF after 500ms of continuous silence.
   */
  private updateSpeakingFromRms(rms: number, nowMs: number): void {
    if (rms >= this.soundOnThreshold) {
      this.speakingSilenceSinceMs = 0;
      if (this.speakingSilenceTimer !== null) {
        window.clearTimeout(this.speakingSilenceTimer);
        this.speakingSilenceTimer = null;
      }
      if (!this.isSpeaking) {
        this.isSpeaking = true;
        this.speakingListeners.forEach((cb) => cb(true));
      }
      return;
    }
    if (!this.isSpeaking) return;
    if (this.speakingSilenceSinceMs === 0) {
      this.speakingSilenceSinceMs = nowMs;
      return;
    }
    if (nowMs - this.speakingSilenceSinceMs >= this.silenceHoldMs) {
      this.setSpeaking(false);
    }
  }

  /** Finds non-silent [startSec, endSec] bounds in a decoded AudioBuffer with 25ms padding. */
  private computeTrimBounds(buffer: AudioBuffer): { startSec: number; endSec: number } {
    const chCount = buffer.numberOfChannels;
    const len = buffer.length;
    const sr = buffer.sampleRate;
    if (chCount === 0 || len === 0 || sr <= 0) {
      return { startSec: 0, endSec: Math.max(0, buffer.duration) };
    }
    const thr = this.trimSampleThreshold;
    let first = -1;
    let last = -1;
    // Scan in 1ms steps first for fast trimming on long clips, then refine
    const stride = Math.max(1, Math.floor(sr / 1000));
    for (let i = 0; i < len; i += stride) {
      let loud = false;
      for (let c = 0; c < chCount; c++) {
        if (Math.abs(buffer.getChannelData(c)[i]) >= thr) {
          loud = true;
          break;
        }
      }
      if (loud) {
        first = i;
        break;
      }
    }
    for (let i = len - 1; i >= 0; i -= stride) {
      let loud = false;
      for (let c = 0; c < chCount; c++) {
        if (Math.abs(buffer.getChannelData(c)[i]) >= thr) {
          loud = true;
          break;
        }
      }
      if (loud) {
        last = i;
        break;
      }
    }
    if (first === -1 || last === -1 || last <= first) {
      return { startSec: 0, endSec: buffer.duration };
    }
    const padSamples = Math.floor(sr * 0.025);
    const startSample = Math.max(0, first - padSamples);
    const endSample = Math.min(len, last + padSamples);
    return {
      startSec: startSample / sr,
      endSec: endSample / sr,
    };
  }

  private ensurePersistentAnalyser(): { ctx: AudioContext; analyser: AnalyserNode } | null {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = this.analyserCtx || new AudioCtx();
      this.analyserCtx = ctx;
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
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
      return { ctx, analyser };
    } catch {
      return null;
    }
  }

  private sampleCurrentRms(): number {
    if (!this.analyserNode || !this.analyserTimeData) return 0;
    this.analyserNode.getByteTimeDomainData(this.analyserTimeData);
    let sq = 0;
    for (let i = 0; i < this.analyserTimeData.length; i++) {
      const v = (this.analyserTimeData[i] - 128) / 128;
      sq += v * v;
    }
    return Math.sqrt(sq / this.analyserTimeData.length);
  }

  private async decodeAndCacheBuffer(cacheKey: string, bytes: ArrayBuffer): Promise<{ buffer: AudioBuffer; startSec: number; endSec: number } | null> {
    const existing = this.decodedBufferCache.get(cacheKey);
    if (existing) return existing;
    const audio = this.ensurePersistentAnalyser();
    if (!audio) return null;
    try {
      const decoded = await audio.ctx.decodeAudioData(bytes.slice(0));
      const bounds = this.computeTrimBounds(decoded);
      const entry = { buffer: decoded, startSec: bounds.startSec, endSec: bounds.endSec };
      if (this.decodedBufferCache.size >= this.maxBlobCache) {
        const oldestKey = this.decodedBufferCache.keys().next().value;
        if (oldestKey) this.decodedBufferCache.delete(oldestKey);
      }
      this.decodedBufferCache.set(cacheKey, entry);
      return entry;
    } catch {
      return null;
    }
  }

  private setVoicePlaying(next: boolean): void {
    this.setSpeaking(next);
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
      this.ensurePersistentAnalyser();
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
        this.setVoicePlaying(false);
        this.emitAudioLevel(0);
        this.emitMouthShape('closed', true);
        onDone?.();
      };
      this.activeSyncTestNodes = { stop: finish };

      osc.start(now);
      osc.stop(now + totalSec);
      osc.onended = finish;
      this.setVoicePlaying(true);

      const tick = () => {
        if (stopped || token !== this.activeToken || !this.analyserNode || !this.analyserTimeData) return;
        const rms = this.sampleCurrentRms();
        const nowMs = performance.now();
        this.updateSpeakingFromRms(rms, nowMs);
        const shape = this.updateMouthFromRms(rms, nowMs);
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

  /** Silently pre-fetch, decode, and trim fixed greetings/common lines for gapless playback. */
  prefetchLines(lines: string[], voiceProfileId: string): void {
    if (typeof window === 'undefined' || this.neuralAvailable === false) return;
    const unique = Array.from(new Set(lines.map((l) => String(l || '').trim()).filter((l) => l.length > 0 && l.length <= 240))).slice(0, 6);
    for (const line of unique) {
      const cacheKey = `${voiceProfileId}|${line.toLowerCase()}`;
      if (this.decodedBufferCache.has(cacheKey) || this.audioBlobCache.has(cacheKey)) continue;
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
          const bytes = await res.arrayBuffer();
          if (bytes.byteLength < 512) return;
          if (!this.audioBytesCache.has(cacheKey) && this.audioBytesCache.size < this.maxBlobCache) {
            this.audioBytesCache.set(cacheKey, bytes);
          }
          if (!this.audioBlobCache.has(cacheKey) && this.audioBlobCache.size < this.maxBlobCache) {
            this.audioBlobCache.set(cacheKey, URL.createObjectURL(new Blob([bytes], { type: ct || 'audio/mpeg' })));
          }
          void this.decodeAndCacheBuffer(cacheKey, bytes);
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
        const charId = opts.voiceProfileId || voiceId || 'professor_owl';
        // Preload & decode remaining sentences ahead of time so transitions stay gapless (<500ms)
        this.prefetchLines(sentences.slice(1), charId);
        let idx = 0;
        const playNextSentence = () => {
          if (token !== this.activeToken) return;
          if (idx >= sentences.length) {
            // Final sentence finished: turn speaking OFF immediately
            this.setSpeaking(false);
            this.emitAudioLevel(0);
            this.emitMouthShape('closed', true);
            opts.onViseme?.('rest');
            opts.onEnd?.();
            return;
          }
          const part = sentences[idx++];
          const isLastSentence = idx >= sentences.length;
          // Preload the next sentence as soon as current one begins
          if (idx < sentences.length) {
            this.prefetchLines([sentences[idx]], charId);
          }
          void this.tryNeuralSpeak(token, part, {
            ...opts,
            rate,
            pitch,
            lang,
            preferFemale,
            voiceId,
            emotion,
            isLastSentence,
            onEnd: playNextSentence,
          });
        };
        playNextSentence();
        return;
      }
      void this.tryNeuralSpeak(token, cleanText, { ...opts, rate, pitch, lang, preferFemale, voiceId, emotion, isLastSentence: true });
      return;
    }

    this.speakWithBrowserBackup(token, cleanText, { ...opts, rate: opts.rate ?? 1.0, pitch, lang, preferFemale });
  }

  private async tryNeuralSpeak(
    token: number,
    text: string,
    opts: SpeakOptions & { rate: number; pitch: number; lang: string; preferFemale: boolean; isLastSentence?: boolean }
  ): Promise<void> {
    const characterId = opts.voiceProfileId || opts.voiceId || 'professor_owl';
    const cacheKey = `${characterId}|${text.trim().toLowerCase()}`;
    const isLast = opts.isLastSentence !== false;

    const finishClip = () => {
      if (token !== this.activeToken) return;
      this.clearVisemeTimers();
      this.cleanupAudio();
      this.emitAudioLevel(0);
      this.emitMouthShape('closed', true);
      opts.onViseme?.('rest');
      if (isLast) {
        // Turn OFF immediately when the last sentence finishes
        this.setSpeaking(false);
      } else if (this.isSpeaking && this.speakingSilenceTimer === null) {
        // Keep talk alive during a short gap to the next sentence, capped at 500ms
        this.speakingSilenceSinceMs = performance.now();
        this.speakingSilenceTimer = window.setTimeout(() => {
          this.speakingSilenceTimer = null;
          if (token === this.activeToken) {
            this.setSpeaking(false);
          }
        }, this.silenceHoldMs);
      }
      opts.onEnd?.();
    };

    const playDecodedTrimmed = async (entry: { buffer: AudioBuffer; startSec: number; endSec: number }): Promise<boolean> => {
      const rig = this.ensurePersistentAnalyser();
      if (!rig || token !== this.activeToken) return false;
      const dur = Math.max(0.05, entry.endSec - entry.startSec);
      this.lastSpeakIsBackup = false;
      this.neuralAvailable = true;
      this.setVoiceMode('neural');
      this.cleanupAudio();
      this.resetLipEnvelope();
      this.emitMouthShape('closed', true);
      opts.onViseme?.('rest');

      if (rig.ctx.state === 'suspended') {
        await rig.ctx.resume().catch(() => {});
      }
      if (token !== this.activeToken) return true;

      const source = rig.ctx.createBufferSource();
      source.buffer = entry.buffer;
      source.playbackRate.value = Math.max(0.65, Math.min(1.4, opts.rate || 1.0));
      source.connect(rig.analyser);
      this.currentBufferSource = source;

      let ended = false;
      const onEnd = () => {
        if (ended) return;
        ended = true;
        if (this.currentBufferSource === source) {
          this.currentBufferSource = null;
        }
        try {
          source.disconnect();
        } catch {
          // ignore
        }
        finishClip();
      };
      source.onended = onEnd;

      const stepLip = () => {
        if (ended || token !== this.activeToken || !this.currentBufferSource) {
          this.emitAudioLevel(0);
          return;
        }
        const rms = this.sampleCurrentRms();
        const nowMs = performance.now();
        this.updateSpeakingFromRms(rms, nowMs);
        const shape = this.updateMouthFromRms(rms, nowMs);
        this.emitMouthShape(shape);
        opts.onViseme?.(this.mouthToViseme(shape));
        this.lipRafId = requestAnimationFrame(stepLip);
      };

      try {
        source.start(0, entry.startSec, dur);
        if (this.lipRafId !== null) cancelAnimationFrame(this.lipRafId);
        this.lipRafId = requestAnimationFrame(stepLip);
        return true;
      } catch {
        this.currentBufferSource = null;
        return false;
      }
    };

    const playBlobUrlFallback = async (url: string, fromCache: boolean) => {
      if (token !== this.activeToken) return;
      this.lastSpeakIsBackup = false;
      this.neuralAvailable = true;
      this.setVoiceMode('neural');
      const audio = new Audio(url);
      audio.setAttribute('playsinline', '');
      (audio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
      audio.preload = 'auto';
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
        if (audio.readyState >= 2 && audio.currentTime > 0) {
          const rms = getRms();
          const nowMs = performance.now();
          this.updateSpeakingFromRms(rms, nowMs);
          const shape = this.updateMouthFromRms(rms, nowMs);
          this.emitMouthShape(shape);
          opts.onViseme?.(this.mouthToViseme(shape));
        }
        this.lipRafId = requestAnimationFrame(stepLip);
      };

      audio.onplaying = () => {
        if (token !== this.activeToken) return;
        if (this.lipRafId !== null) cancelAnimationFrame(this.lipRafId);
        this.lipRafId = requestAnimationFrame(stepLip);
      };
      audio.onpause = () => {
        if (token === this.activeToken) this.setSpeaking(false);
        if (this.lipRafId !== null) {
          cancelAnimationFrame(this.lipRafId);
          this.lipRafId = null;
        }
        this.emitAudioLevel(0);
        this.emitMouthShape('closed', true);
        opts.onViseme?.('rest');
      };
      audio.onended = finishClip;
      audio.onerror = () => {
        if (token === this.activeToken) this.setSpeaking(false);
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
        if (token === this.activeToken) this.setSpeaking(false);
        this.emitAudioLevel(0);
        this.emitMouthShape('closed', true);
        opts.onViseme?.('rest');
        this.cleanupAudio();
        this.setVoiceMode('browser');
        this.speakWithBrowserBackup(token, text, opts);
      });
    };

    const cachedDecoded = this.decodedBufferCache.get(cacheKey);
    if (cachedDecoded) {
      const ok = await playDecodedTrimmed(cachedDecoded);
      if (ok) return;
    }

    const cachedBytes = this.audioBytesCache.get(cacheKey);
    if (cachedBytes) {
      const decoded = await this.decodeAndCacheBuffer(cacheKey, cachedBytes);
      if (decoded && token === this.activeToken) {
        const ok = await playDecodedTrimmed(decoded);
        if (ok) return;
      }
    }

    const cachedUrl = this.audioBlobCache.get(cacheKey);
    if (cachedUrl) {
      await playBlobUrlFallback(cachedUrl, true);
      return;
    }

    const controller = new AbortController();
    this.activeFetchAbort = controller;
    let timedOut = false;
    this.setPreparing(true);
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 24000);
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
        let message = 'Backup voice';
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

      const bytes = await res.arrayBuffer();
      if (token !== this.activeToken) return;
      if (bytes.byteLength < 512) {
        this.emitFallbackNotice('error', 'Backup voice — empty audio received.');
        this.setVoiceMode('browser');
        this.speakWithBrowserBackup(token, text, { ...opts, rate: 1.0 });
        return;
      }

      if (this.audioBytesCache.size >= this.maxBlobCache) {
        const oldestKey = this.audioBytesCache.keys().next().value;
        if (oldestKey) this.audioBytesCache.delete(oldestKey);
      }
      this.audioBytesCache.set(cacheKey, bytes);

      const url = URL.createObjectURL(new Blob([bytes], { type: contentType || 'audio/mpeg' }));
      if (this.audioBlobCache.size >= this.maxBlobCache) {
        const oldestKey = this.audioBlobCache.keys().next().value;
        if (oldestKey) {
          const oldUrl = this.audioBlobCache.get(oldestKey);
          if (oldUrl) URL.revokeObjectURL(oldUrl);
          this.audioBlobCache.delete(oldestKey);
        }
      }
      this.audioBlobCache.set(cacheKey, url);

      // Prefer trimmed Web Audio AudioBufferSourceNode through persistent AnalyserNode
      const decoded = await this.decodeAndCacheBuffer(cacheKey, bytes);
      if (token !== this.activeToken) return;
      if (decoded) {
        const ok = await playDecodedTrimmed(decoded);
        if (ok) return;
      }
      await playBlobUrlFallback(url, true);
    } catch (err) {
      window.clearTimeout(timeoutId);
      if (token !== this.activeToken) return;
      this.setPreparing(false);
      if (!timedOut && (err as Error)?.name === 'AbortError') return;
      this.emitFallbackNotice(
        timedOut ? 'timeout' : 'error',
        timedOut
          ? 'Backup voice — natural voice timed out after 24s.'
          : 'Backup voice — natural voice could not connect.'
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
    this.lastSpeakIsBackup = true;
    this.setVoiceMode('browser');
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.setSpeaking(false);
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
        this.setVoicePlaying(true);
        const t = window.setTimeout(() => {
          if (!sawBoundary) startTimedPattern();
        }, 90);
        this.visemeTimers.push(t);
      };

      utter.onpause = () => {
        if (token !== this.activeToken) return;
        this.setVoicePlaying(false);
      };

      utter.onresume = () => {
        if (token !== this.activeToken) return;
        this.setVoicePlaying(true);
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
        this.setVoicePlaying(false);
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
    if (this.currentBufferSource) {
      try {
        this.currentBufferSource.onended = null;
        this.currentBufferSource.stop();
        this.currentBufferSource.disconnect();
      } catch {
        // ignore if already stopped
      }
      this.currentBufferSource = null;
    }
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
    this.setVoicePlaying(false);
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
    this.clearSpeakingSilenceTimer();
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
    this.setSpeaking(false);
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

    const sessionId = ++this.listenSessionId;
    let activeLang = callbacks.lang || 'en-IN';
    let didFallbackLang = activeLang === 'en-US';
    let committedFinal = '';
    let sessionFinal = '';
    let fatalError = false;
    this.shouldKeepListening = true;
    this.listening = true;

    const launch = (): boolean => {
      if (!this.shouldKeepListening || this.listenSessionId !== sessionId) return false;
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 3;
      rec.lang = activeLang;
      sessionFinal = '';

      rec.onresult = (ev) => {
        if (this.listenSessionId !== sessionId) return;
        const finals: string[] = [];
        const interims: string[] = [];
        // Read full results array for this instance so no words are ever skipped or duplicated
        for (let i = 0; i < ev.results.length; i++) {
          const res = ev.results[i];
          if (!res) continue;
          const text = pickBestAlternative(res);
          if (!text) continue;
          if (res.isFinal) {
            finals.push(text);
          } else {
            interims.push(text);
          }
        }
        sessionFinal = finals.join(' ').replace(/\s+/g, ' ').trim();
        const combinedFinal = [committedFinal, sessionFinal].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
        const liveInterim = interims.join(' ').replace(/\s+/g, ' ').trim();
        // Zero-delay callback on every recognition packet
        callbacks.onTranscript(combinedFinal, liveInterim);
      };

      rec.onerror = (ev) => {
        if (this.listenSessionId !== sessionId) return;
        if (ev.error === 'no-speech' && this.shouldKeepListening) return;
        if (ev.error === 'language-not-supported' && !didFallbackLang && this.shouldKeepListening) {
          didFallbackLang = true;
          activeLang = 'en-US';
          committedFinal = [committedFinal, sessionFinal].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
          sessionFinal = '';
          try {
            rec.stop();
          } catch {
            // ignore
          }
          return;
        }
        if (ev.error === 'aborted' && this.shouldKeepListening) return;
        fatalError = true;
        this.shouldKeepListening = false;
        this.listening = false;
        const messageMap: Record<string, string> = {
          'not-allowed': 'Microphone is blocked. Allow mic permission or type below.',
          'service-not-allowed': 'Voice typing is blocked by the browser. You can type below.',
          'audio-capture': 'No microphone was found. Check your mic or type below.',
          network: 'Speech recognition needs an internet connection. You can type below.',
        };
        callbacks.onError?.(messageMap[ev.error] || ev.error || 'Microphone unavailable.');
      };

      rec.onend = () => {
        if (this.listenSessionId !== sessionId) return;
        if (sessionFinal) {
          committedFinal = [committedFinal, sessionFinal].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
          sessionFinal = '';
        }
        if (this.shouldKeepListening && !fatalError) {
          if (this.restartTimer !== null) {
            window.clearTimeout(this.restartTimer);
          }
          this.restartTimer = window.setTimeout(() => {
            this.restartTimer = null;
            if (!this.shouldKeepListening || this.listenSessionId !== sessionId) return;
            if (!launch()) {
              this.shouldKeepListening = false;
              this.listening = false;
              callbacks.onEnd?.();
            }
          }, 80);
          return;
        }
        this.listening = false;
        this.recognition = null;
        callbacks.onEnd?.();
      };

      try {
        rec.start();
        this.recognition = rec;
        return true;
      } catch {
        return false;
      }
    };

    const ok = launch();
    if (!ok) {
      this.shouldKeepListening = false;
      this.listening = false;
      this.recognition = null;
      return false;
    }
    return true;
  }

  stopListening(): void {
    this.listenSessionId += 1;
    this.shouldKeepListening = false;
    this.listening = false;
    if (this.restartTimer !== null) {
      window.clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    if (this.recognition) {
      const active = this.recognition;
      this.recognition = null;
      try {
        active.onresult = null;
        active.onerror = null;
        active.onend = null;
        active.stop();
      } catch {
        // ignore
      }
    }
  }

  isListening(): boolean {
    return this.listening;
  }
}

export const SpeechService = new SpeechServiceImpl();
