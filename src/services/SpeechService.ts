import type { Viseme } from '@/src/types';
import { getVoiceProfileById, loadVoicePrefs } from '@/src/constants/voiceProfiles';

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

// Section 8 phoneme-to-viseme mapper supporting full judge viseme set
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

// Map a whole word into a brief natural sequence of visemes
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

// Split speech text into natural phrases with realistic comma/full-stop pauses (200–350ms, 500–700ms)
function splitPhrases(text: string): Array<{ text: string; pauseMs: number }> {
  const parts = text.match(/[^,.!?;:]+[,.!?;:]*/g) || [text];
  return parts
    .map((p) => {
      const trimmed = p.trim();
      if (!trimmed) return null;
      const last = trimmed.slice(-1);
      let pauseMs = 0;
      if ('.!?'.includes(last)) pauseMs = 550; // 500–700 ms breath pause
      else if (',;:'.includes(last)) pauseMs = 260; // 200–350 ms short pause
      return { text: trimmed, pauseMs };
    })
    .filter((x): x is { text: string; pauseMs: number } => Boolean(x));
}

class SpeechServiceImpl {
  private recognition: SpeechRecognitionInstance | null = null;
  private visemeTimers: number[] = [];
  private listening = false;
  private shouldKeepListening = false;
  private activeToken = 0;

  // Optional Web Audio AnalyserNode helper for audio-element lip-sync (Section 8)
  private analyserCtx: AudioContext | null = null;
  private analyserNode: AnalyserNode | null = null;
  private analyserData: Uint8Array<ArrayBuffer> | null = null;

  public attachAudioElement(el: HTMLAudioElement): () => number {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return () => 0;
      const ctx = this.analyserCtx || new AudioCtx();
      this.analyserCtx = ctx;
      const source = ctx.createMediaElementSource(el);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      this.analyserNode = analyser;
      this.analyserData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      return () => {
        if (!this.analyserNode || !this.analyserData) return 0;
        this.analyserNode.getByteFrequencyData(this.analyserData);
        let sum = 0;
        for (let i = 0; i < this.analyserData.length; i++) sum += this.analyserData[i];
        return Math.min(1, sum / (this.analyserData.length * 140));
      };
    } catch {
      return () => 0;
    }
  }

  private clearVisemeTimers() {
    for (const id of this.visemeTimers) window.clearTimeout(id);
    this.visemeTimers = [];
  }

  private scheduleWordVisemes(word: string, onViseme?: (v: Viseme) => void) {
    if (!onViseme) return;
    this.clearVisemeTimers();
    const seq = wordToVisemes(word);
    seq.forEach((v, idx) => {
      const id = window.setTimeout(() => onViseme(v), idx * 78);
      this.visemeTimers.push(id);
    });
    const endId = window.setTimeout(() => onViseme('rest'), seq.length * 78 + 45);
    this.visemeTimers.push(endId);
  }

  speak(
    text: string,
    opts: {
      pitch?: number;
      rate?: number;
      lang?: string;
      preferFemale?: boolean;
      profileId?: string;
      voiceURI?: string;
      englishOnly?: boolean;
      onViseme?: (v: Viseme) => void;
      onWord?: (word: string, charIndex: number) => void;
      onEnd?: () => void;
    } = {}
  ): void {
    this.stopSpeaking();
    const token = ++this.activeToken;

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      opts.onEnd?.();
      return;
    }

    const saved = loadVoicePrefs();
    const profile = getVoiceProfileById(opts.profileId || saved.profileId);
    const desiredLang = opts.englishOnly
      ? 'en-IN'
      : opts.lang || profile.preferredLang || 'en-IN';
    const wantFemale =
      opts.preferFemale !== undefined
        ? opts.preferFemale
        : profile.genderHint === 'female';

    const phrases = splitPhrases(text);
    const voices = window.speechSynthesis.getVoices();

    const pickVoice = (): SpeechSynthesisVoice | undefined => {
      if (opts.voiceURI) {
        const exact = voices.find((v) => v.voiceURI === opts.voiceURI);
        if (exact && (!opts.englishOnly || exact.lang.toLowerCase().startsWith('en'))) return exact;
      }
      if (saved.customVoiceURI && !opts.voiceURI && !desiredLang.toLowerCase().startsWith('ta')) {
        const custom = voices.find((v) => v.voiceURI === saved.customVoiceURI);
        if (custom && (!opts.englishOnly || custom.lang.toLowerCase().startsWith('en'))) return custom;
      }
      if (!opts.englishOnly && desiredLang.toLowerCase().startsWith('ta')) {
        const taVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ta'));
        if (taVoice) return taVoice;
      }
      const inVoices = voices.filter((v) => v.lang.toLowerCase().includes('in') && v.lang.toLowerCase().startsWith('en'));
      const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
      const pool = inVoices.length > 0 ? inVoices : enVoices;

      for (const hint of profile.preferredVoiceNames) {
        const m = pool.find((v) => v.name.toLowerCase().includes(hint));
        if (m) return m;
      }
      const byGender = pool.find((v) =>
        wantFemale
          ? /female|veena|heera|lekha|samantha|aria|zira/i.test(v.name)
          : /male|rishi|prabhat|daniel|david|guy/i.test(v.name)
      );
      return byGender || pool[0] || (opts.englishOnly ? enVoices[0] : voices[0]);
    };

    const chosen = pickVoice();
    const effectivePitch = opts.pitch ?? profile.pitch ?? 1;
    const effectiveRate = opts.rate ?? profile.rate ?? 0.96;

    let phraseIdx = 0;

    const speakNextPhrase = () => {
      if (token !== this.activeToken) return;
      if (phraseIdx >= phrases.length) {
        this.clearVisemeTimers();
        opts.onViseme?.('rest');
        opts.onEnd?.();
        return;
      }
      const phrase = phrases[phraseIdx++];
      const utter = new SpeechSynthesisUtterance(phrase.text);
      utter.lang = desiredLang.toLowerCase().startsWith('ta') && chosen && !chosen.lang.toLowerCase().startsWith('ta')
        ? 'en-IN'
        : desiredLang;
      utter.pitch = effectivePitch;
      utter.rate = effectiveRate;
      if (chosen) utter.voice = chosen;

      let sawBoundary = false;
      utter.onboundary = (ev) => {
        if (token !== this.activeToken) return;
        sawBoundary = true;
        const slice = phrase.text.slice(ev.charIndex).split(/\s+/)[0] || '';
        opts.onWord?.(slice, ev.charIndex);
        this.scheduleWordVisemes(slice, opts.onViseme);
      };

      // Gentle fallback syllable pulse only if browser emits zero word boundaries
      const words = phrase.text.split(/\s+/).filter(Boolean);
      const fallbackTimer = window.setTimeout(() => {
        if (token !== this.activeToken || sawBoundary) return;
        let delay = 0;
        words.forEach((w) => {
          const tid = window.setTimeout(() => {
            if (token === this.activeToken && !sawBoundary) {
              this.scheduleWordVisemes(w, opts.onViseme);
            }
          }, delay);
          this.visemeTimers.push(tid);
          delay += Math.max(180, Math.min(420, w.length * 52));
        });
      }, 140);
      this.visemeTimers.push(fallbackTimer);

      const onPhraseDone = () => {
        if (token !== this.activeToken) return;
        this.clearVisemeTimers();
        opts.onViseme?.('rest'); // mouth stays closed during pause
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

  stopSpeaking(): void {
    this.activeToken += 1;
    this.clearVisemeTimers();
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
