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
  private sceneCtx: AudioContext | null = null;
  private sceneGain: GainNode | null = null;
  private sceneNoise: AudioBufferSourceNode | null = null;
  private sceneOsc: OscillatorNode | null = null;
  private sceneTimer: number | null = null;
  private sceneActive = false;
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
    const target = this.muted ? 0 : this.ducked ? 0.016 : 0.034;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      try {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.linearRampToValueAtTime(target, now + rampSec);
      } catch {
        // ignore audio state race
      }
    }
    if (this.sceneCtx && this.sceneGain) {
      const now = this.sceneCtx.currentTime;
      try {
        this.sceneGain.gain.cancelScheduledValues(now);
        this.sceneGain.gain.setValueAtTime(this.sceneGain.gain.value, now);
        this.sceneGain.gain.linearRampToValueAtTime(target, now + rampSec);
      } catch {
        // ignore audio state race
      }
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
      lfo.frequency.setValueAtTime(0.75, ctx.currentTime); // synced to 3-blade ceiling fan 0.75 rev/s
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

  // Per-scene Web Audio ambient soundscapes for Real-Life Talk (starts only on user gesture)
  public startSceneAmbience(sceneId: string): void {
    this.stopSceneAmbience();
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') void ctx.resume();
      this.sceneCtx = ctx;
      this.sceneActive = true;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.connect(ctx.destination);
      this.sceneGain = gain;

      const sceneParams: Record<string, { cutoff: number; q: number; toneHz: number; chimeEveryMs: number; chimeNotes: number[] }> = {
        grocery: { cutoff: 540, q: 0.9, toneHz: 110, chimeEveryMs: 9000, chimeNotes: [523, 659] },
        railway: { cutoff: 420, q: 1.1, toneHz: 84, chimeEveryMs: 11000, chimeNotes: [587, 740, 880] },
        restaurant: { cutoff: 620, q: 0.8, toneHz: 128, chimeEveryMs: 13000, chimeNotes: [1046, 1318] },
        clinic: { cutoff: 260, q: 0.7, toneHz: 68, chimeEveryMs: 18000, chimeNotes: [440] },
        airport: { cutoff: 340, q: 0.9, toneHz: 76, chimeEveryMs: 12000, chimeNotes: [523, 659, 784] },
        bank: { cutoff: 290, q: 0.7, toneHz: 72, chimeEveryMs: 16000, chimeNotes: [494, 659] },
        hotel: { cutoff: 380, q: 0.8, toneHz: 96, chimeEveryMs: 14000, chimeNotes: [392, 494, 587] },
        bus_stand: { cutoff: 480, q: 1.0, toneHz: 92, chimeEveryMs: 10000, chimeNotes: [440, 554] },
        bookshop: { cutoff: 250, q: 0.6, toneHz: 66, chimeEveryMs: 17000, chimeNotes: [523, 659] },
        post_office: { cutoff: 310, q: 0.8, toneHz: 74, chimeEveryMs: 15000, chimeNotes: [494, 587] },
        library: { cutoff: 210, q: 0.5, toneHz: 60, chimeEveryMs: 22000, chimeNotes: [392, 523] },
        birthday_party: { cutoff: 660, q: 0.9, toneHz: 142, chimeEveryMs: 9500, chimeNotes: [523, 659, 784, 1046] },
        shopping_mall: { cutoff: 520, q: 0.8, toneHz: 118, chimeEveryMs: 12000, chimeNotes: [659, 784] },
        classroom: { cutoff: 280, q: 0.6, toneHz: 70, chimeEveryMs: 19000, chimeNotes: [440, 554] },
        police_help: { cutoff: 270, q: 0.7, toneHz: 68, chimeEveryMs: 20000, chimeNotes: [392, 494] },
        college_admission: { cutoff: 310, q: 0.7, toneHz: 76, chimeEveryMs: 17000, chimeNotes: [523, 659] },
        job_interview: { cutoff: 230, q: 0.5, toneHz: 62, chimeEveryMs: 24000, chimeNotes: [440] },
        tourist_info: { cutoff: 430, q: 0.8, toneHz: 102, chimeEveryMs: 13000, chimeNotes: [587, 740] },
        asking_directions: { cutoff: 500, q: 0.9, toneHz: 94, chimeEveryMs: 14000, chimeNotes: [523, 659] },
        meeting_friends: { cutoff: 470, q: 0.8, toneHz: 108, chimeEveryMs: 13500, chimeNotes: [523, 659, 784] },
      };
      const p = sceneParams[sceneId] || sceneParams.grocery;

      // Soft filtered ambient bed
      const bufLen = ctx.sampleRate * 3;
      const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufLen; i++) {
        const w = Math.random() * 2 - 1;
        data[i] = (last + 0.04 * w) / 1.04;
        last = data[i];
        data[i] *= 2.4;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(p.cutoff, ctx.currentTime);
      filter.Q.setValueAtTime(p.q, ctx.currentTime);

      const bedGain = ctx.createGain();
      bedGain.gain.setValueAtTime(0.45, ctx.currentTime);

      noise.connect(filter);
      filter.connect(bedGain);
      bedGain.connect(gain);
      noise.start();
      this.sceneNoise = noise;

      // Gentle room hum
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.toneHz, ctx.currentTime);
      const oscGain = ctx.createGain();
      oscGain.gain.setValueAtTime(0.14, ctx.currentTime);
      osc.connect(oscGain);
      oscGain.connect(gain);
      osc.start();
      this.sceneOsc = osc;

      // Subtle periodic scene chime (station ding / hotel bell / cutlery glint)
      const playChime = () => {
        if (!this.sceneActive || !this.sceneCtx || !this.sceneGain || this.muted || document.hidden) return;
        p.chimeNotes.forEach((hz, idx) => {
          if (!this.sceneCtx || !this.sceneGain) return;
          const start = this.sceneCtx.currentTime + idx * 0.22;
          const co = this.sceneCtx.createOscillator();
          const cg = this.sceneCtx.createGain();
          co.type = 'sine';
          co.frequency.setValueAtTime(hz, start);
          cg.gain.setValueAtTime(0.0001, start);
          cg.gain.linearRampToValueAtTime(0.14, start + 0.02);
          cg.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
          co.connect(cg);
          cg.connect(this.sceneGain);
          co.start(start);
          co.stop(start + 0.6);
        });
      };
      this.sceneTimer = window.setInterval(playChime, p.chimeEveryMs);
      this.applyGain(1.2);
    } catch {
      this.sceneActive = false;
    }
  }

  public stopSceneAmbience(): void {
    this.sceneActive = false;
    if (this.sceneTimer !== null) {
      window.clearInterval(this.sceneTimer);
      this.sceneTimer = null;
    }
    try {
      this.sceneNoise?.stop();
      this.sceneOsc?.stop();
    } catch {
      // ignore already stopped
    }
    this.sceneNoise = null;
    this.sceneOsc = null;
    if (this.sceneCtx) {
      void this.sceneCtx.close().catch(() => {});
      this.sceneCtx = null;
    }
    this.sceneGain = null;
  }
}

export const AmbienceService = new RoomAmbienceService();
