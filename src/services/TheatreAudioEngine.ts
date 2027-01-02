// Synthesized stereo Web Audio theatre ambience, applause, and cheer engine.
// Zero copyrighted audio, zero external downloads, starts strictly after user gesture.

const SOUND_PREF_KEY = 'hilodude_cinema_sound_v1';

export function readCinemaSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SOUND_PREF_KEY);
    if (raw === null) return true;
    return raw !== '0' && raw !== 'false';
  } catch {
    return true;
  }
}

export function saveCinemaSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_PREF_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export class TheatreAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private roomGain: GainNode | null = null;
  private roomSource: AudioBufferSourceNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private murmurTimer: number | null = null;
  private enabled = readCinemaSoundEnabled();
  private dialoguePlaying = false;
  private unlocked = false;
  private disposed = false;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    saveCinemaSoundEnabled(enabled);
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(enabled ? 1 : 0, now, 0.08);
    if (enabled && !this.dialoguePlaying && this.unlocked) {
      this.scheduleMurmurLoop();
    } else if (!enabled) {
      this.clearMurmurTimer();
    }
    this.updateRoomDuck();
  }

  public unlock(): void {
    if (this.disposed || typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.enabled ? 1 : 0;
        this.masterGain.connect(this.ctx.destination);

        this.noiseBuffer = this.createStereoPinkNoiseBuffer(this.ctx, 3.0);
        this.startRoomTone();
      } catch {
        this.ctx = null;
        return;
      }
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    this.updateRoomDuck();
    if (this.enabled && !this.dialoguePlaying) {
      this.scheduleMurmurLoop();
    }
  }

  public setDialoguePlaying(playing: boolean): void {
    this.dialoguePlaying = playing;
    this.updateRoomDuck();
    if (!this.unlocked || !this.enabled || this.disposed) {
      this.clearMurmurTimer();
      return;
    }
    if (playing) {
      this.clearMurmurTimer();
    } else {
      this.scheduleMurmurLoop();
    }
  }

  private createStereoPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.09) * 0.45));
      }
    }
    return buffer;
  }

  private startRoomTone(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.0;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();

    this.roomSource = src;
    this.roomGain = gain;
  }

  private updateRoomDuck(): void {
    if (!this.ctx || !this.roomGain) return;
    const now = this.ctx.currentTime;
    // Lower all ambience sharply during video dialogue so spoken words stay crisp
    const target = !this.enabled || !this.unlocked ? 0 : this.dialoguePlaying ? 0.008 : 0.036;
    this.roomGain.gain.cancelScheduledValues(now);
    this.roomGain.gain.setTargetAtTime(target, now, this.dialoguePlaying ? 0.14 : 0.35);
  }

  private clearMurmurTimer(): void {
    if (this.murmurTimer !== null) {
      window.clearTimeout(this.murmurTimer);
      this.murmurTimer = null;
    }
  }

  private scheduleMurmurLoop(): void {
    this.clearMurmurTimer();
    if (this.disposed || !this.enabled || !this.unlocked || this.dialoguePlaying) return;
    const delayMs = 2600 + Math.random() * 3400;
    this.murmurTimer = window.setTimeout(() => {
      if (this.disposed || !this.enabled || !this.unlocked || this.dialoguePlaying) return;
      const roll = Math.random();
      if (roll < 0.56) {
        this.playMurmurSwell();
      } else if (roll < 0.78) {
        this.playWhisperBurst();
      } else {
        this.playShhh();
      }
      this.scheduleMurmurLoop();
    }, delayMs);
  }

  private createPanner(ctx: AudioContext, pan: number): AudioNode {
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      return panner;
    }
    return ctx.createGain();
  }

  // Soft unintelligible crowd murmur swell (no speech, no spoilers)
  private playMurmurSwell(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = 0.75 + Math.random() * 0.75;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340 + Math.random() * 240;
    filter.Q.value = 2.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.022, now + dur * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const panner = this.createPanner(ctx, Math.random() * 1.4 - 0.7);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(panner);
    panner.connect(this.masterGain);

    src.start(now, Math.random() * 1.2, dur);
  }

  // Brief unintelligible whisper burst — zero real spoilers
  private playWhisperBurst(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const pan = Math.random() > 0.5 ? 0.58 : -0.58;
    const syllables = 2 + Math.floor(Math.random() * 2);

    for (let i = 0; i < syllables; i++) {
      const start = now + i * (0.14 + Math.random() * 0.06);
      const dur = 0.1 + Math.random() * 0.06;

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1450 + Math.random() * 700;
      filter.Q.value = 3.2;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.015, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      const panner = this.createPanner(ctx, pan);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(panner);
      panner.connect(this.masterGain);

      src.start(start, Math.random() * 1.5, dur + 0.02);
    }
  }

  // Occasional gentle "shhh" before the show or while paused
  private playShhh(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = 0.42;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2900, now);
    filter.frequency.exponentialRampToValueAtTime(1900, now + dur);
    filter.Q.value = 2.0;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.018, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const panner = this.createPanner(ctx, Math.random() > 0.5 ? -0.45 : 0.45);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(panner);
    panner.connect(this.masterGain);

    src.start(now, Math.random(), dur + 0.02);
  }

  // Short synthesized stereo applause for peakTime moment
  public playApplause(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const clapCount = 28;

    for (let i = 0; i < clapCount; i++) {
      const offset = (i / clapCount) * 1.65 + (Math.random() * 0.16);
      const start = now + offset;
      const envFade = i < 6 ? 0.55 + i * 0.08 : i > 20 ? Math.max(0.2, 1 - (i - 20) * 0.1) : 1;
      const dur = 0.065 + Math.random() * 0.045;

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 950 + Math.random() * 1100;
      filter.Q.value = 1.6;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.055 * envFade, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      const panner = this.createPanner(ctx, Math.random() * 1.6 - 0.8);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(panner);
      panner.connect(this.masterGain);

      src.start(start, Math.random() * 1.5, dur + 0.02);
    }

    // Subtle crowd bed swell under claps
    const bed = ctx.createBufferSource();
    bed.buffer = this.noiseBuffer;
    const bedFilter = ctx.createBiquadFilter();
    bedFilter.type = 'bandpass';
    bedFilter.frequency.value = 1200;
    bedFilter.Q.value = 0.9;
    const bedGain = ctx.createGain();
    bedGain.gain.setValueAtTime(0.0001, now);
    bedGain.gain.linearRampToValueAtTime(0.045, now + 0.25);
    bedGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);

    bed.connect(bedFilter);
    bedFilter.connect(bedGain);
    bedGain.connect(this.masterGain);
    bed.start(now, 0.1, 2.2);
  }

  // Brass single-screen theatre warning bell before curtain rises
  public playTheatreBell(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const strikes = [0, 0.24, 0.48];
    strikes.forEach((offset) => {
      const start = now + offset;
      [880, 1760, 2637].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, start);

        const gain = ctx.createGain();
        const peak = idx === 0 ? 0.075 : 0.025;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(peak, start + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + (idx === 0 ? 0.42 : 0.22));

        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(start);
        osc.stop(start + 0.45);
      });
    });
  }

  // Soft two-tone interval chime ("இடைவேளை") — skipped while dialogue is playing
  public playIntervalBell(): void {
    if (!this.enabled || !this.unlocked || this.dialoguePlaying || !this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = [659.25, 523.25];
    notes.forEach((freq, i) => {
      const start = now + i * 0.28;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.06, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 0.58);
    });
  }

  // Celebratory whistles + stereo applause burst for editable peakTime moments
  public playPeakWhistleAndClap(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    this.playApplause();
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Two gentle playful rising crowd whistles (stereo panned)
    const whistles = [
      { delay: 0.08, startF: 1750, peakF: 2650, endF: 2150, dur: 0.34, pan: -0.55 },
      { delay: 0.28, startF: 1950, peakF: 2950, endF: 2350, dur: 0.38, pan: 0.55 },
    ];
    whistles.forEach((w) => {
      const t0 = now + w.delay;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(w.startF, t0);
      osc.frequency.exponentialRampToValueAtTime(w.peakF, t0 + w.dur * 0.52);
      osc.frequency.exponentialRampToValueAtTime(w.endF, t0 + w.dur);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.028, t0 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + w.dur);

      const panner = this.createPanner(ctx, w.pan);
      osc.connect(gain);
      gain.connect(panner);
      panner.connect(this.masterGain!);
      osc.start(t0);
      osc.stop(t0 + w.dur + 0.03);
    });
  }

  // Short warm cheer chord when the user completes a whole line correctly
  public playCheer(): void {
    if (!this.enabled || !this.unlocked || !this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now + idx * 0.055);
      gain.gain.linearRampToValueAtTime(0.065, now + idx * 0.055 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 0.38);

      const panner = this.createPanner(ctx, (idx - 1) * 0.35);
      osc.connect(gain);
      gain.connect(panner);
      panner.connect(this.masterGain!);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.42);
    });

    // Brief soft burst of applause-like air on top
    if (this.noiseBuffer) {
      const burst = ctx.createBufferSource();
      burst.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1400;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.03, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      burst.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      burst.start(now, Math.random() * 0.8, 0.7);
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.clearMurmurTimer();
    try {
      this.roomSource?.stop();
    } catch {
      // ignore
    }
    this.roomSource = null;
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.roomGain = null;
    this.noiseBuffer = null;
  }
}
