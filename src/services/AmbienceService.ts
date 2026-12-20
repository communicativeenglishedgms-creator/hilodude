const MUTE_STORAGE_KEY = 'hilodude_room_ambience_muted';

class RoomAmbienceService {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private roomNoiseNode: AudioBufferSourceNode | null = null;
  private fanOsc: OscillatorNode | null = null;
  private fanHarmOsc: OscillatorNode | null = null;
  private whooshLfo: OscillatorNode | null = null;
  private tickInterval: number | null = null;
  private corridorTimeout: number | null = null;
  private running = false;
  private muted = false;
  private ducked = false;

  constructor() {
    this.muted = this.readMuted();
  }

  private readMuted(): boolean {
    try {
      return localStorage.getItem(MUTE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
    } catch {
      // ignore storage restrictions
    }
    this.applyGain(0.25);
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public setDucked(ducked: boolean): void {
    this.ducked = ducked;
    this.applyGain(0.32);
  }

  // Target ~ -30 dB when normal (0.032 linear), ducked by ~6 dB (0.016 linear) during speech
  private applyGain(rampSec = 0.35): void {
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted ? 0 : this.ducked ? 0.016 : 0.034;
    const now = this.ctx.currentTime;
    try {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(target, now + rampSec);
    } catch {
      // ignore audio state race
    }
  }

  // Call ONLY after a user gesture when entering the interview room
  public start(): void {
    if (this.running) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      this.ctx = ctx;
      this.running = true;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.connect(ctx.destination);
      this.masterGain = master;

      // 1. Soft brown/pink-filtered room tone
      const bufferSize = ctx.sampleRate * 3;
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.025 * white) / 1.025;
        lastOut = data[i];
        data[i] *= 2.8;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      noise.loop = true;

      const roomFilter = ctx.createBiquadFilter();
      roomFilter.type = 'lowpass';
      roomFilter.frequency.setValueAtTime(260, ctx.currentTime);

      const roomGain = ctx.createGain();
      roomGain.gain.setValueAtTime(0.45, ctx.currentTime);

      noise.connect(roomFilter);
      roomFilter.connect(roomGain);
      roomGain.connect(master);
      noise.start();
      this.roomNoiseNode = noise;

      // 2. Gentle ceiling fan hum + slow ~1 Hz whoosh synced to fan rotation
      const fanOsc = ctx.createOscillator();
      fanOsc.type = 'sine';
      fanOsc.frequency.setValueAtTime(58, ctx.currentTime);

      const fanHarm = ctx.createOscillator();
      fanHarm.type = 'triangle';
      fanHarm.frequency.setValueAtTime(116, ctx.currentTime);

      const fanGain = ctx.createGain();
      fanGain.gain.setValueAtTime(0.24, ctx.currentTime);

      const harmGain = ctx.createGain();
      harmGain.gain.setValueAtTime(0.05, ctx.currentTime);

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(1.1, ctx.currentTime); // synced to 3D fan 1.1 rev/s
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.setValueAtTime(0.06, ctx.currentTime);
      lfo.connect(lfoDepth);
      lfoDepth.connect(fanGain.gain);

      fanOsc.connect(fanGain);
      fanHarm.connect(harmGain);
      fanGain.connect(master);
      harmGain.connect(master);
      fanOsc.start();
      fanHarm.start();
      lfo.start();
      this.fanOsc = fanOsc;
      this.fanHarmOsc = fanHarm;
      this.whooshLfo = lfo;

      // Soft 2-second fade in
      this.applyGain(2.0);

      // 3. Quiet analog wall-clock tick every second
      this.tickInterval = window.setInterval(() => {
        if (!document.hidden) this.playClockTick();
      }, 1000);

      // 4. Faint distant corridor ambience every 20–60s
      this.scheduleCorridorCue();
    } catch {
      this.running = false;
    }
  }

  private scheduleCorridorCue(): void {
    const delay = 20000 + Math.random() * 40000;
    this.corridorTimeout = window.setTimeout(() => {
      if (!this.running) return;
      if (!document.hidden && !this.muted) {
        this.playDistantCorridor();
      }
      this.scheduleCorridorCue();
    }, delay);
  }

  private playClockTick(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1450 + Math.random() * 90, t);
    osc.frequency.exponentialRampToValueAtTime(320, t + 0.018);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.022);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.028);
  }

  private playDistantCorridor(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    // Two or three muffled distant footsteps
    const steps = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < steps; i++) {
      const start = this.ctx.currentTime + i * (0.48 + Math.random() * 0.08);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(92 + Math.random() * 14, start);
      osc.frequency.exponentialRampToValueAtTime(42, start + 0.09);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.16);
    }
  }

  private shortNoiseBurst(duration: number, filterHz: number, volume: number): void {
    if (!this.ctx || !this.masterGain || this.muted || document.hidden) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterHz, t);
    filter.Q.setValueAtTime(1.4, t);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume, t);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(t);
  }

  public paper(): void {
    this.shortNoiseBurst(0.28, 1750, 0.42);
  }

  public pen(): void {
    this.shortNoiseBurst(0.14, 2900, 0.24);
    window.setTimeout(() => this.shortNoiseBurst(0.11, 3100, 0.18), 160);
  }

  public glass(): void {
    if (!this.ctx || !this.masterGain || this.muted || document.hidden) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1820, t);
    osc.frequency.exponentialRampToValueAtTime(1420, t + 0.12);
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  public chair(): void {
    this.shortNoiseBurst(0.22, 420, 0.36);
  }

  public playCue(cue: 'paper' | 'pen' | 'glass' | 'chair'): void {
    if (cue === 'paper') this.paper();
    else if (cue === 'pen') this.pen();
    else if (cue === 'glass') this.glass();
    else if (cue === 'chair') this.chair();
  }

  public dispose(): void {
    this.running = false;
    if (this.tickInterval !== null) {
      window.clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
    if (this.corridorTimeout !== null) {
      window.clearTimeout(this.corridorTimeout);
      this.corridorTimeout = null;
    }
    try {
      this.roomNoiseNode?.stop();
      this.fanOsc?.stop();
      this.fanHarmOsc?.stop();
      this.whooshLfo?.stop();
    } catch {
      // ignore already stopped
    }
    this.roomNoiseNode = null;
    this.fanOsc = null;
    this.fanHarmOsc = null;
    this.whooshLfo = null;
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
  }
}

export const AmbienceService = new RoomAmbienceService();
