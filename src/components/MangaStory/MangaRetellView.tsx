import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, ArrowRight } from 'lucide-react';
import type { MangaPalette, MangaRetellPrompt } from '@/src/data/mangaStoryTypes';

interface MangaRetellViewProps {
  palette: MangaPalette;
  retell: MangaRetellPrompt;
  onComplete: () => void;
}

interface GentleFeedback {
  headline: string;
  details: string[];
  usedCount: number;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function buildGentleFeedback(text: string, retell: MangaRetellPrompt): GentleFeedback {
  const clean = text.trim();
  const words = clean.split(/\s+/).filter(Boolean);
  const lower = clean.toLowerCase();
  const matched = retell.targetWords.filter((tw) => lower.includes(tw.toLowerCase()));
  const missing = retell.targetWords.filter((tw) => !lower.includes(tw.toLowerCase()));
  const hasGrammar = lower.includes(retell.grammarCheck.toLowerCase());

  if (words.length < 8) {
    return {
      headline: 'Good start — try adding one more full sentence',
      details: [
        'Describe what happened first and what changed after that.',
        missing.length > 0 ? `Helpful words you can try: ${missing.join(', ')}.` : 'Your word choice is on track.',
      ],
      usedCount: matched.length,
    };
  }

  const details: string[] = [];
  if (matched.length === retell.targetWords.length) {
    details.push(`You naturally included every key cue (${matched.join(', ')}).`);
  } else if (matched.length > 0) {
    details.push(`Nice use of ${matched.join(', ')}. You could also weave in ${missing.join(', ')}.`);
  } else {
    details.push(`Your story makes sense. Next time, try weaving in ${missing.join(', ')}.`);
  }

  if (hasGrammar) {
    details.push(`You used the lesson pattern ("${retell.grammarCheck}") cleanly inside your retelling.`);
  } else {
    details.push(`Try rewriting one sentence so it uses "${retell.grammarCheck}" clearly.`);
  }

  if (/[.!?]/.test(clean) && /^[A-Z]/.test(clean)) {
    details.push('Clear capitalization and punctuation make your writing easy to read.');
  } else {
    details.push('A quick polish: start your sentence with a capital letter and end with a full stop.');
  }

  return {
    headline: matched.length >= 2 && hasGrammar ? 'Warm, clear retelling' : 'Solid effort — one small step to shine',
    details,
    usedCount: matched.length,
  };
}

export function MangaRetellView({ palette, retell, onComplete }: MangaRetellViewProps) {
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');
  const [feedback, setFeedback] = useState<GentleFeedback | null>(null);
  const [showModel, setShowModel] = useState(false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  function toggleMic() {
    if (listening) {
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceNote('Voice typing is not supported on this browser — typing below works great.');
      return;
    }
    setVoiceNote('');
    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (event) => {
      let added = '';
      for (let i = 0; i < event.results.length; i++) {
        added += event.results[i][0].transcript + ' ';
      }
      setText(added.trim());
    };
    rec.onerror = () => {
      setListening(false);
      setVoiceNote('Could not hear clearly — you can try again or type your answer.');
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setVoiceNote('Microphone was blocked — please allow it or type your answer.');
    }
  }

  function handleCheck() {
    setFeedback(buildGentleFeedback(text, retell));
  }

  return (
    <div className="w-full space-y-6">
      <div className="space-y-2">
        <h3 className="font-display font-bold text-xl sm:text-2xl" style={{ color: palette.ink }}>
          Retell the scene in your own words
        </h3>
        <p className="text-base sm:text-lg leading-relaxed max-w-[65ch]" style={{ color: palette.muted }}>
          {retell.prompt}
        </p>
        <p className="text-sm" style={{ color: palette.muted }}>
          Helpful words: <span className="font-bold" style={{ color: palette.ink }}>{retell.targetWords.join(' · ')}</span>
        </p>
      </div>

      <textarea
        rows={5}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (feedback) setFeedback(null);
        }}
        placeholder="Write or speak 2 to 4 simple sentences describing what happened in the scene..."
        className="w-full p-4 text-base sm:text-lg leading-relaxed resize-y focus:outline-none"
        style={{
          backgroundColor: palette.paper,
          color: palette.ink,
          border: `3px solid ${palette.rule}`,
        }}
      />

      {voiceNote && (
        <p className="text-sm" style={{ color: palette.muted }}>
          {voiceNote}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={toggleMic}
          className="min-h-[46px] px-5 py-2 font-bold text-sm sm:text-base inline-flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
          style={{
            backgroundColor: listening ? palette.accent : palette.panel,
            color: listening ? palette.accentText : palette.ink,
            borderBottom: `3px solid ${palette.rule}`,
          }}
        >
          {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          <span>{listening ? 'Stop speaking' : 'Speak answer'}</span>
        </button>

        <button
          type="button"
          onClick={handleCheck}
          disabled={!text.trim()}
          className="min-h-[46px] px-6 py-2 font-bold text-sm sm:text-base cursor-pointer disabled:opacity-40 transition-transform active:scale-95"
          style={{ backgroundColor: palette.accent, color: palette.accentText }}
        >
          Get gentle feedback
        </button>

        <button
          type="button"
          onClick={() => setShowModel((v) => !v)}
          className="min-h-[46px] px-4 py-2 font-bold text-sm underline underline-offset-4 cursor-pointer"
          style={{ color: palette.ink }}
        >
          {showModel ? 'Hide sample' : 'See sample retelling'}
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className="py-5 space-y-2"
          style={{ borderTop: `2px solid ${palette.rule}`, borderBottom: `2px solid ${palette.rule}` }}
        >
          <p className="font-display font-bold text-lg sm:text-xl" style={{ color: palette.ink }}>
            {feedback.headline}
          </p>
          <ul className="space-y-1.5 text-base leading-relaxed" style={{ color: palette.muted }}>
            {feedback.details.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
          <div className="pt-3">
            <button
              type="button"
              onClick={onComplete}
              className="min-h-[46px] px-6 py-2 font-bold text-sm sm:text-base inline-flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
              style={{ backgroundColor: palette.ink, color: palette.paper }}
            >
              <span>Finish lesson & open Recall</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {showModel && (
        <div className="p-4 space-y-1.5" style={{ backgroundColor: palette.panel }}>
          <p className="text-sm font-bold" style={{ color: palette.ink }}>Sample retelling</p>
          <p className="text-base leading-relaxed" style={{ color: palette.ink }}>
            {retell.modelAnswer}
          </p>
        </div>
      )}
    </div>
  );
}
