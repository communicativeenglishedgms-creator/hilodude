import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Mic, MicOff, RotateCcw, Sparkles, Timer, Volume2 } from 'lucide-react';
import { isSpeechRecognitionSupported, SpeechService } from '@/src/services/SpeechService';
import { recordStudioPractice, type StudioFeatureId } from '@/src/utils/speakingStudioStore';
import {
  FILLER_WORDS_LIST,
  LISTEN_RETELL_STORIES,
  MINIMAL_PAIRS,
  PICTURE_SCENES,
  SENTENCE_PUZZLES,
  SHADOWING_LINES,
  SIXTY_SEC_TOPICS,
  SOUND_COACH_GUIDES,
} from './SpeakingStudioData';

interface ActivityProps {
  featureId: StudioFeatureId;
  onComplete: () => void;
}

function countFillers(text: string): number {
  const lower = text.toLowerCase();
  let total = 0;
  for (const fw of FILLER_WORDS_LIST) {
    const m = lower.match(new RegExp(`\\b${fw.replace(/\s+/g, '\\s+')}\\b`, 'g'));
    if (m) total += m.length;
  }
  return total;
}

function countWordOverlap(target: string, spoken: string): { matched: number; total: number } {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .filter(Boolean);
  const t = norm(target);
  const sSet = new Set(norm(spoken));
  const matched = t.filter((w) => sSet.has(w)).length;
  return { matched, total: t.length };
}

function useMicCapture() {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const supported = isSpeechRecognitionSupported();

  useEffect(() => {
    return () => {
      SpeechService.stopListening();
      SpeechService.stopSpeaking();
    };
  }, []);

  function start(onFinal?: (txt: string) => void) {
    if (!supported) return;
    setListening(true);
    SpeechService.startListening({
      lang: 'en-IN',
      onTranscript: (finalText, interimText) => {
        const combined = `${finalText} ${interimText}`.trim();
        setTranscript(combined);
        if (finalText.trim()) onFinal?.(finalText.trim());
      },
      onError: () => setListening(false),
      onEnd: () => setListening(false),
    });
  }

  function stop() {
    setListening(false);
    SpeechService.stopListening();
  }

  return { listening, transcript, setTranscript, supported, start, stop };
}

function speakLine(text: string, slow = false) {
  SpeechService.speak(text, {
    voiceProfileId: 'professor_owl',
    lang: 'en-IN',
    rate: slow ? 0.78 : 1.0,
  });
}

function PictureSvg({ sceneId }: { sceneId: string }) {
  if (sceneId === 'pic_market') {
    return (
      <svg viewBox="0 0 360 155" className="w-full h-36 sm:h-44 rounded-2xl border border-amber-200 dark:border-slate-700 bg-amber-50">
        <rect x="0" y="0" width="360" height="155" fill="#FEF3C7" />
        <rect x="20" y="18" width="320" height="24" rx="6" fill="#B45309" />
        <rect x="30" y="42" width="12" height="100" fill="#92400E" />
        <rect x="318" y="42" width="12" height="100" fill="#92400E" />
        <rect x="24" y="102" width="312" height="44" rx="6" fill="#D97706" />
        <ellipse cx="90" cy="98" rx="34" ry="12" fill="#78350F" />
        <circle cx="76" cy="92" r="10" fill="#DC2626" />
        <circle cx="96" cy="90" r="10" fill="#EF4444" />
        <circle cx="108" cy="96" r="9" fill="#B91C1C" />
        <ellipse cx="185" cy="98" rx="38" ry="12" fill="#78350F" />
        <path d="M 164 95 Q 185 68 206 94" stroke="#FACC15" strokeWidth="8" fill="none" strokeLinecap="round" />
        <path d="M 170 98 Q 190 78 210 96" stroke="#EAB308" strokeWidth="7" fill="none" strokeLinecap="round" />
        <ellipse cx="278" cy="98" rx="34" ry="12" fill="#78350F" />
        <ellipse cx="268" cy="91" rx="11" ry="13" fill="#F97316" />
        <ellipse cx="290" cy="90" rx="11" ry="13" fill="#FB923C" />
      </svg>
    );
  }
  if (sceneId === 'pic_study') {
    return (
      <svg viewBox="0 0 360 155" className="w-full h-36 sm:h-44 rounded-2xl border border-slate-200 dark:border-slate-700 bg-sky-50">
        <rect x="0" y="0" width="360" height="155" fill="#F5EFE6" />
        <rect x="28" y="18" width="96" height="72" rx="8" fill="#BAE6FD" stroke="#B45309" strokeWidth="5" />
        <circle cx="96" cy="40" r="11" fill="#FEF08A" />
        <line x1="76" y1="18" x2="76" y2="90" stroke="#FFFFFF" strokeWidth="4" />
        <line x1="28" y1="54" x2="124" y2="54" stroke="#FFFFFF" strokeWidth="4" />
        <rect x="0" y="114" width="360" height="41" fill="#8C5A34" />
        <rect x="130" y="96" width="84" height="22" rx="3" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
        <line x1="172" y1="96" x2="172" y2="118" stroke="#CBD5E1" strokeWidth="2" />
        <rect x="234" y="88" width="22" height="28" rx="4" fill="#2563EB" />
        <ellipse cx="296" cy="112" rx="20" ry="5" fill="#1E293B" />
        <line x1="296" y1="112" x2="306" y2="68" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
        <path d="M 278 68 L 310 50 L 320 68 Z" fill="#F59E0B" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 360 155" className="w-full h-36 sm:h-44 rounded-2xl border border-emerald-200 dark:border-slate-700 bg-sky-100">
      <rect x="0" y="0" width="360" height="112" fill="#BAE6FD" />
      <rect x="0" y="110" width="360" height="45" fill="#4ADE80" />
      <circle cx="304" cy="34" r="18" fill="#FDE047" />
      <ellipse cx="92" cy="34" rx="24" ry="10" fill="#FFFFFF" />
      <rect x="64" y="64" width="12" height="52" fill="#78350F" />
      <circle cx="70" cy="54" r="24" fill="#16A34A" />
      <rect x="228" y="72" width="10" height="44" fill="#78350F" />
      <circle cx="233" cy="60" r="20" fill="#15803D" />
      <rect x="132" y="102" width="66" height="10" rx="3" fill="#92400E" />
      <rect x="138" y="112" width="8" height="14" fill="#78350F" />
      <rect x="184" y="112" width="8" height="14" fill="#78350F" />
      <path d="M 148 56 Q 156 48 164 56 Q 172 48 180 56" stroke="#1E293B" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function StudioVoiceActivities({ featureId, onComplete }: ActivityProps) {
  const mic = useMicCapture();
  const [idx, setIdx] = useState(0);
  const [doneMsg, setDoneMsg] = useState('');

  // Minimal pairs state
  const [targetSide, setTargetSide] = useState<'A' | 'B'>('A');
  const [pairFeedback, setPairFeedback] = useState('');

  // Sentence builder state
  const [pickedWords, setPickedWords] = useState<string[]>([]);

  // 60-second talk / filler challenge timer
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [timerActive, setTimerActive] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setIdx(0);
    setDoneMsg('');
    setPairFeedback('');
    setPickedWords([]);
    setSecondsLeft(60);
    setTimerActive(false);
    mic.setTranscript('');
    mic.stop();
    if (timerRef.current) window.clearInterval(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [featureId]);

  useEffect(() => {
    if (!timerActive) return;
    timerRef.current = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setTimerActive(false);
          mic.stop();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timerActive]);

  const finishActivity = (msg: string, mins = 2) => {
    recordStudioPractice(featureId, mins);
    setDoneMsg(msg);
    onComplete();
  };

  // 1. SHADOWING
  if (featureId === 'shadowing') {
    const item = SHADOWING_LINES[idx % SHADOWING_LINES.length];
    const match = countWordOverlap(item.line, mic.transcript);
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Listen first, then say (or type) the exact same sentence smoothly. We compare words matched — no fake accent score!
        </p>
        <div className="rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 p-4 space-y-3">
          <p className="text-xs font-bold uppercase text-indigo-700 dark:text-indigo-300">{item.level}</p>
          <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">{item.line}</p>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => speakLine(item.line)} className="min-h-[48px] px-4 rounded-xl bg-blue-700 text-white font-bold inline-flex items-center gap-2">
              <Volume2 className="w-4 h-4" /> Listen 1.0×
            </button>
            <button onClick={() => speakLine(item.line, true)} className="min-h-[48px] px-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-bold">
              Slow 0.78×
            </button>
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            {mic.supported && (
              <button
                onClick={() => (mic.listening ? mic.stop() : mic.start())}
                className={`min-h-[48px] px-4 rounded-xl font-bold inline-flex items-center gap-2 ${mic.listening ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'}`}
              >
                {mic.listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                {mic.listening ? 'Stop Mic' : 'Repeat Aloud'}
              </button>
            )}
            <button onClick={() => { setIdx((i) => i + 1); mic.setTranscript(''); setDoneMsg(''); }} className="min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 font-bold">
              Next Sentence
            </button>
          </div>
          <textarea
            rows={2}
            value={mic.transcript}
            onChange={(e) => mic.setTranscript(e.target.value)}
            placeholder="Your spoken or typed sentence appears here..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm"
          />
          {mic.transcript.trim() && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 p-3 text-sm font-semibold text-emerald-800 dark:text-emerald-200">
              <span>Words matched: {match.matched} / {match.total}</span>
              <button onClick={() => finishActivity('Nice shadowing! Watered your Skill Garden.')} className="min-h-[40px] px-3 rounded-lg bg-emerald-600 text-white text-xs font-bold">
                Save Practice
              </button>
            </div>
          )}
        </div>
        {doneMsg && <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> {doneMsg}</p>}
      </div>
    );
  }

  // 2. PRONUNCIATION SOUND COACH (honest — NO fake pronunciation accuracy score!)
  if (featureId === 'sound_coach') {
    const guide = SOUND_COACH_GUIDES[idx % SOUND_COACH_GUIDES.length];
    return (
      <div className="space-y-4">
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3 text-xs font-semibold text-amber-900 dark:text-amber-200">
          Honest note: this coach gives mouth-shape tips and audio examples to copy. We do <strong>not</strong> score accent or exact sound accuracy automatically.
        </div>
        <div className="flex flex-wrap gap-2">
          {SOUND_COACH_GUIDES.map((g, i) => (
            <button
              key={g.id}
              onClick={() => { setIdx(i); setDoneMsg(''); }}
              className={`min-h-[48px] px-4 rounded-xl text-sm font-bold border ${idx % SOUND_COACH_GUIDES.length === i ? 'bg-blue-700 text-white border-blue-700' : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700'}`}
            >
              {g.title}
            </button>
          ))}
        </div>
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 space-y-3">
          <h3 className="font-display font-bold text-lg">{guide.title} ({guide.pair})</h3>
          <p className="text-sm text-slate-700 dark:text-slate-300">{guide.tip}</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {guide.examples.map((ex) => (
              <button
                key={ex.word}
                onClick={() => speakLine(ex.word, true)}
                className="min-h-[56px] p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-left hover:border-blue-400"
              >
                <div className="font-bold flex items-center justify-between">
                  <span>{ex.word}</span>
                  <Volume2 className="w-4 h-4 text-blue-600" />
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{ex.cue}</p>
              </button>
            ))}
          </div>
          <button onClick={() => finishActivity('Practiced tricky sounds! Watered your Skill Garden.')} className="min-h-[48px] px-5 rounded-xl bg-emerald-600 text-white font-bold">
            I Practiced These Sounds
          </button>
        </div>
        {doneMsg && <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> {doneMsg}</p>}
      </div>
    );
  }

  // 3. MINIMAL PAIRS LISTENING GAME
  if (featureId === 'minimal_pairs') {
    const pair = MINIMAL_PAIRS[idx % MINIMAL_PAIRS.length];
    const playTarget = () => {
      const side: 'A' | 'B' = Math.random() < 0.5 ? 'A' : 'B';
      setTargetSide(side);
      setPairFeedback('Listen carefully — which word did you hear?');
      speakLine(side === 'A' ? pair.wordA : pair.wordB, true);
    };
    const guess = (side: 'A' | 'B') => {
      if (side === targetSide) {
        setPairFeedback(`Yes! It was "${side === 'A' ? pair.wordA : pair.wordB}". Great ears!`);
        recordStudioPractice('minimal_pairs', 1);
        onComplete();
      } else {
        setPairFeedback(`Almost! It was "${targetSide === 'A' ? pair.wordA : pair.wordB}". Tip: ${pair.hint}.`);
      }
    };
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-600 dark:text-slate-300">Tap Play Word, listen closely, then tap the matching word.</p>
        <div className="rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 p-5 space-y-4 text-center">
          <p className="text-xs font-bold uppercase text-sky-700 dark:text-sky-300">{pair.hint}</p>
          <button onClick={playTarget} className="min-h-[52px] px-6 rounded-2xl bg-blue-700 text-white font-extrabold inline-flex items-center gap-2 mx-auto">
            <Volume2 className="w-5 h-5" /> Play Word
          </button>
          <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
            <button onClick={() => guess('A')} className="min-h-[56px] rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 font-display font-bold text-xl hover:border-blue-500">
              {pair.wordA}
            </button>
            <button onClick={() => guess('B')} className="min-h-[56px] rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 font-display font-bold text-xl hover:border-blue-500">
              {pair.wordB}
            </button>
          </div>
          {pairFeedback && <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{pairFeedback}</p>}
          <button onClick={() => { setIdx((i) => i + 1); setPairFeedback(''); }} className="min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 font-bold">
            Next Pair
          </button>
        </div>
      </div>
    );
  }

  // 4. SENTENCE BUILDER
  if (featureId === 'sentence_builder') {
    const puzzle = SENTENCE_PUZZLES[idx % SENTENCE_PUZZLES.length];
    const remaining = useMemo(() => {
      const counts = new Map<string, number>();
      pickedWords.forEach((w) => counts.set(w, (counts.get(w) || 0) + 1));
      return puzzle.words.filter((w) => {
        const c = counts.get(w) || 0;
        if (c > 0) {
          counts.set(w, c - 1);
          return false;
        }
        return true;
      });
    }, [pickedWords, puzzle.words]);
    const built = pickedWords.join(' ');
    const isMatch = built.trim() === puzzle.target;

    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-600 dark:text-slate-300">Tap the word tiles in order to build the sentence:</p>
        <p className="text-sm font-bold text-teal-700 dark:text-teal-300">{puzzle.tamil}</p>
        <div className="min-h-[64px] rounded-2xl border-2 border-dashed border-blue-300 dark:border-blue-700 bg-blue-50/50 dark:bg-blue-950/20 p-3 flex flex-wrap gap-2">
          {pickedWords.length === 0 ? (
            <span className="text-sm text-slate-400 self-center">Tap tiles below to build here...</span>
          ) : (
            pickedWords.map((w, i) => (
              <button key={`${w}-${i}`} onClick={() => setPickedWords((p) => p.filter((_, j) => j !== i))} className="min-h-[44px] px-3.5 rounded-xl bg-blue-700 text-white font-bold text-sm">
                {w}
              </button>
            ))
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {remaining.map((w, i) => (
            <button key={`${w}-${i}`} onClick={() => setPickedWords((p) => [...p, w])} className="min-h-[48px] px-4 rounded-xl bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 font-bold text-sm hover:border-blue-400">
              {w}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setPickedWords([])} className="min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 font-bold inline-flex items-center gap-1.5">
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
          <button onClick={() => speakLine(puzzle.target, true)} className="min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 font-bold inline-flex items-center gap-1.5">
            <Volume2 className="w-4 h-4" /> Hear Answer
          </button>
          {isMatch && (
            <button
              onClick={() => {
                finishActivity('Awesome sentence!');
                setIdx((i) => i + 1);
                setPickedWords([]);
              }}
              className="min-h-[48px] px-5 rounded-xl bg-emerald-600 text-white font-bold inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" /> Save & Next
            </button>
          )}
        </div>
        {isMatch && <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">Spot on! "{puzzle.target}"</p>}
        {doneMsg && <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">{doneMsg}</p>}
      </div>
    );
  }

  // 5. PICTURE DESCRIBING
  if (featureId === 'picture_describe') {
    const scene = PICTURE_SCENES[idx % PICTURE_SCENES.length];
    const hitWords = scene.keywords.filter((k) => mic.transcript.toLowerCase().includes(k));
    return (
      <div className="space-y-4">
        <PictureSvg sceneId={scene.id} />
        <p className="font-bold text-base">{scene.title}: <span className="font-normal text-sm text-slate-600 dark:text-slate-300">{scene.prompt}</span></p>
        <div className="flex flex-wrap gap-2">
          {mic.supported && (
            <button onClick={() => (mic.listening ? mic.stop() : mic.start())} className={`min-h-[48px] px-4 rounded-xl font-bold inline-flex items-center gap-2 ${mic.listening ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'}`}>
              {mic.listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {mic.listening ? 'Stop' : 'Speak About Picture'}
            </button>
          )}
          <button onClick={() => speakLine(scene.sample)} className="min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 font-bold inline-flex items-center gap-1.5">
            <Volume2 className="w-4 h-4" /> Sample Answer
          </button>
          <button onClick={() => { setIdx((i) => i + 1); mic.setTranscript(''); setDoneMsg(''); }} className="min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 font-bold">
            Next Picture
          </button>
        </div>
        <textarea rows={3} value={mic.transcript} onChange={(e) => mic.setTranscript(e.target.value)} placeholder="Type or speak what you see..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm" />
        {mic.transcript.trim().length > 5 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 p-3 text-sm">
            <span>Detail words used: <strong>{hitWords.length}</strong> ({hitWords.join(', ') || 'keep adding details!'})</span>
            <button onClick={() => finishActivity('Great picture description!')} className="min-h-[40px] px-3 rounded-lg bg-emerald-600 text-white text-xs font-bold">Save</button>
          </div>
        )}
        {doneMsg && <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">{doneMsg}</p>}
      </div>
    );
  }

  // 7. LISTEN & RETELL
  if (featureId === 'listen_retell') {
    const story = LISTEN_RETELL_STORIES[idx % LISTEN_RETELL_STORIES.length];
    const hit = story.keyPoints.filter((k) => mic.transcript.toLowerCase().includes(k));
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-600 dark:text-slate-300">Tap Listen to hear a short story, then retell the main idea in your own words.</p>
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4 space-y-3 border border-slate-200 dark:border-slate-700">
          <h3 className="font-bold text-lg">{story.title}</h3>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => speakLine(story.story)} className="min-h-[48px] px-4 rounded-xl bg-blue-700 text-white font-bold inline-flex items-center gap-2">
              <Volume2 className="w-4 h-4" /> Listen Story
            </button>
            <button onClick={() => speakLine(story.story, true)} className="min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 font-bold">
              Slow 0.78×
            </button>
          </div>
          <details className="text-xs text-slate-500">
            <summary className="cursor-pointer font-semibold">Show captions if you need help reading</summary>
            <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300">{story.story}</p>
          </details>
        </div>
        <div className="flex flex-wrap gap-2">
          {mic.supported && (
            <button onClick={() => (mic.listening ? mic.stop() : mic.start())} className={`min-h-[48px] px-4 rounded-xl font-bold inline-flex items-center gap-2 ${mic.listening ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'}`}>
              {mic.listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {mic.listening ? 'Stop' : 'Retell Aloud'}
            </button>
          )}
          <button onClick={() => { setIdx((i) => i + 1); mic.setTranscript(''); setDoneMsg(''); }} className="min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 font-bold">
            Next Story
          </button>
        </div>
        <textarea rows={3} value={mic.transcript} onChange={(e) => mic.setTranscript(e.target.value)} placeholder="Retell the story in your own words..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm" />
        {mic.transcript.trim().length > 5 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-sky-50 dark:bg-sky-950/30 p-3 text-sm">
            <span>Story clues recalled: <strong>{hit.length} / {story.keyPoints.length}</strong></span>
            <button onClick={() => finishActivity('Saved Listen & Retell practice!')} className="min-h-[40px] px-3 rounded-lg bg-emerald-600 text-white text-xs font-bold">Save</button>
          </div>
        )}
        {doneMsg && <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">{doneMsg}</p>}
      </div>
    );
  }

  // 8. 60-SECOND TALK & 9. FILLER-WORD CHALLENGE
  const isFillerMode = featureId === 'filler_challenge';
  const topic = SIXTY_SEC_TOPICS[idx % SIXTY_SEC_TOPICS.length];
  const words = mic.transcript.trim() ? mic.transcript.trim().split(/\s+/).length : 0;
  const fillers = countFillers(mic.transcript);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase text-indigo-700 dark:text-indigo-300">
            {isFillerMode ? 'Filler-Word Challenge (avoid um, uh, like, actually)' : '60-Second Smooth Talk'}
          </p>
          <p className="text-lg font-bold mt-1">{topic}</p>
        </div>
        <div className="flex items-center gap-1.5 text-2xl font-extrabold font-mono-num text-blue-700 dark:text-sky-300 shrink-0">
          <Timer className="w-5 h-5" /> {secondsLeft}s
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => {
            if (timerActive) {
              setTimerActive(false);
              mic.stop();
            } else {
              setSecondsLeft(isFillerMode ? 45 : 60);
              setTimerActive(true);
              if (mic.supported) mic.start();
            }
          }}
          className={`min-h-[48px] px-5 rounded-xl font-bold inline-flex items-center gap-2 ${timerActive ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'}`}
        >
          {timerActive ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          {timerActive ? 'Finish Early' : `Start ${isFillerMode ? '45s' : '60s'} Talk`}
        </button>
        <button onClick={() => { setIdx((i) => i + 1); mic.setTranscript(''); setSecondsLeft(isFillerMode ? 45 : 60); setTimerActive(false); setDoneMsg(''); }} className="min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 font-bold">
          Change Topic
        </button>
      </div>
      <textarea rows={3} value={mic.transcript} onChange={(e) => mic.setTranscript(e.target.value)} placeholder="Type or speak continuously — try pausing silently instead of saying 'um'!" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm" />
      <div className="grid grid-cols-2 gap-3 text-center">
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
          <p className="text-xs font-bold text-slate-500">Words</p>
          <p className="text-2xl font-extrabold font-mono-num">{words}</p>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
          <p className="text-xs font-bold text-slate-500">Filler words</p>
          <p className={`text-2xl font-extrabold font-mono-num ${fillers === 0 && words > 5 ? 'text-emerald-600' : 'text-amber-600'}`}>{fillers}</p>
        </div>
      </div>
      {words >= 5 && (
        <button onClick={() => finishActivity(fillers === 0 ? 'Clean talk with zero fillers!' : 'Great speaking practice!', 2)} className="min-h-[48px] px-5 rounded-xl bg-emerald-600 text-white font-bold">
          Save Result to Skill Garden
        </button>
      )}
      {doneMsg && <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">{doneMsg}</p>}
    </div>
  );
}
