const UI_SFX_MUTE_KEY = 'hilodude_ui_sfx_muted_v3';

export type UiSfxType = 'pop' | 'chime' | 'celebrate' | 'flip' | 'error';

class UiSoundServiceImpl {
  private muted = false;
  private ctx: AudioContext | null = null;

  constructor() {
    try {
      this.muted = localStorage.getItem(UI_SFX_MUTE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem(UI_SFX_MUTE_KEY, this.muted ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    return this.muted;
  }

  public play(kind: UiSfxType = 'pop'): void {
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator && !this.muted) {
        if (kind === 'celebrate') navigator.vibrate([18, 30, 22]);
        else if (kind === 'pop') navigator.vibrate(10);
      }
      if (this.muted || typeof window === 'undefined') return;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = this.ctx || new AudioCtx();
      this.ctx = ctx;
      if (ctx.state === 'suspended') void ctx.resume();

      const t = ctx.currentTime;
      const tone = (hz: number, endHz: number, dur: number, offset = 0, vol = 0.08) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(hz, t + offset);
        osc.frequency.exponentialRampToValueAtTime(endHz, t + offset + dur);
        g.gain.setValueAtTime(0.0001, t + offset);
        g.gain.linearRampToValueAtTime(vol, t + offset + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + offset + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t + offset);
        osc.stop(t + offset + dur + 0.02);
      };

      if (kind === 'pop') tone(420, 620, 0.08, 0, 0.07);
      else if (kind === 'flip') tone(320, 480, 0.11, 0, 0.06);
      else if (kind === 'chime') {
        tone(587, 587, 0.16, 0, 0.07);
        tone(880, 880, 0.24, 0.09, 0.06);
      } else if (kind === 'celebrate') {
        tone(523, 523, 0.14, 0, 0.07);
        tone(659, 659, 0.14, 0.09, 0.07);
        tone(784, 784, 0.16, 0.18, 0.07);
        tone(1046, 1046, 0.28, 0.27, 0.08);
      } else if (kind === 'error') {
        tone(280, 190, 0.18, 0, 0.06);
      }
    } catch {
      // ignore audio context errors
    }
  }
}

export const UiSoundService = new UiSoundServiceImpl();
