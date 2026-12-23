export const WIN_STREAK_STORAGE_KEY = 'hilodude_win_streak_v3';

export interface HatTrickPreset {
  id: 'collar_flip' | 'shoulder_groove' | 'hook_step';
  title: string;
  vibeTitle: string;
  subtitle: string;
  bpm: number;
  accent: string;
}

/** Original wholesome Kollywood-inspired hero celebration presets (zero copyrighted audio/lyrics) */
export const HAT_TRICK_PRESETS: HatTrickPreset[] = [
  {
    id: 'collar_flip',
    title: 'Collar-Flip Swag',
    vibeTitle: 'Superstar Mass Entry Groove',
    subtitle: 'Crisp shoulder pop, cool shades drop & collar-flip salute!',
    bpm: 132,
    accent: '#F59E0B',
  },
  {
    id: 'shoulder_groove',
    title: 'Shoulder Beat Bounce',
    vibeTitle: 'Kuthu Celebration Rhythm',
    subtitle: 'High-energy side-step bounce with cheerful beat claps!',
    bpm: 140,
    accent: '#EC4899',
  },
  {
    id: 'hook_step',
    title: 'Mass Hook Step',
    vibeTitle: 'Festival Stage Finale Beat',
    subtitle: 'Crisp criss-cross arm groove, spin salute & star burst!',
    bpm: 136,
    accent: '#14B8A6',
  },
];

export interface HatTrickEventDetail {
  streak: number;
  preset: HatTrickPreset;
  source: string;
  isPreview?: boolean;
}

export function getWinStreak(): number {
  try {
    const raw = localStorage.getItem(WIN_STREAK_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { streak?: number };
    return typeof parsed.streak === 'number' && parsed.streak >= 0 ? Math.floor(parsed.streak) : 0;
  } catch {
    return 0;
  }
}

export function isHatTrickStreak(streak: number): boolean {
  return streak > 0 && streak % 3 === 0;
}

export function pickHatTrickPreset(streak: number): HatTrickPreset {
  const idx = Math.max(0, Math.floor(streak / 3) - 1) % HAT_TRICK_PRESETS.length;
  return HAT_TRICK_PRESETS[idx];
}

/** Records a win (3-star mission or strong interview >= 75%) or resets streak on non-win. */
export function recordWinOutcome(
  isWin: boolean,
  source: string
): { streak: number; isHatTrick: boolean; preset: HatTrickPreset } {
  const prev = getWinStreak();
  const next = isWin ? prev + 1 : 0;
  try {
    localStorage.setItem(WIN_STREAK_STORAGE_KEY, JSON.stringify({ streak: next, updatedAt: new Date().toISOString() }));
  } catch {
    // ignore storage errors
  }
  const hit = isHatTrickStreak(next);
  const preset = pickHatTrickPreset(hit ? next : 3);
  if (hit && typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<HatTrickEventDetail>('hilodude:hattrick', {
        detail: { streak: next, preset, source },
      })
    );
  }
  return { streak: next, isHatTrick: hit, preset };
}

/** Fires the hat-trick dance celebration explicitly (used ONLY in Admin Testing Lab preview). */
export function triggerAdminHatTrickPreview(presetIndex = 0): void {
  if (typeof window === 'undefined') return;
  const preset = HAT_TRICK_PRESETS[presetIndex % HAT_TRICK_PRESETS.length];
  window.dispatchEvent(
    new CustomEvent<HatTrickEventDetail>('hilodude:hattrick', {
      detail: { streak: (presetIndex + 1) * 3, preset, source: 'Admin Preview', isPreview: true },
    })
  );
}

// --- Original Procedural Web Audio Kuthu-Style Beat Engine (Zero External MP3s) ---
class HatTrickAudioEngine {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private step = 0;

  start(bpm = 136): void {
    this.stop();
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      this.ctx = ctx;
      this.step = 0;
      const sixteenthMs = (60 / bpm / 4) * 1000;

      // Joyful South-Indian pentatonic celebratory riff (original sequence)
      const melodyHz = [293.66, 0, 329.63, 392.0, 440.0, 0, 392.0, 0, 329.63, 0, 392.0, 440.0, 587.33, 0, 440.0, 392.0];
      const kickPattern = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 0];
      const snarePattern = [0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1];

      const playKick = (t: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(145, t);
        osc.frequency.exponentialRampToValueAtTime(48, t + 0.14);
        gain.gain.setValueAtTime(0.28, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.19);
      };

      const playTap = (t: number, high: boolean) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(high ? 520 : 280, t);
        osc.frequency.exponentialRampToValueAtTime(high ? 180 : 120, t + 0.06);
        gain.gain.setValueAtTime(high ? 0.14 : 0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.09);
      };

      const playLead = (t: number, hz: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1800, t);
        osc.frequency.setValueAtTime(hz, t);
        gain.gain.setValueAtTime(0.048, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.2);
      };

      const tick = () => {
        if (!this.ctx) return;
        const s = this.step % 16;
        const now = ctx.currentTime;
        if (kickPattern[s]) playKick(now);
        if (snarePattern[s]) playTap(now, s % 4 === 2);
        const hz = melodyHz[s];
        if (hz > 0) playLead(now, hz);
        this.step += 1;
      };

      tick();
      this.timer = window.setInterval(tick, sixteenthMs);
    } catch {
      // ignore audio autoplay restrictions
    }
  }

  stop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const HatTrickBeat = new HatTrickAudioEngine();
