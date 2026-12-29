import { useEffect, useState } from 'react';
import { BookMarked, CheckCircle2, PhoneCall, Plus, Trash2, Volume2 } from 'lucide-react';
import { SpeechService } from '@/src/services/SpeechService';
import {
  addWordToBank,
  loadStudioState,
  recordStudioPractice,
  removeWordFromBank,
  reviewWordInBank,
  saveWeeklyCheck,
  type SpeakingStudioState,
  type StudioFeatureId,
} from '@/src/utils/speakingStudioStore';
import {
  FILLER_WORDS_LIST,
  PHONE_CALL_SCRIPTS,
  QUESTION_GAME_PROMPTS,
  SAY_IT_BETTER_PAIRS,
  STORY_CHAIN_STARTERS,
  TAMIL_BRIDGE_PHRASES,
  WEEKLY_CHECK_PROMPTS,
} from './SpeakingStudioData';

interface InteractiveProps {
  featureId: StudioFeatureId;
  onComplete: () => void;
}

function speakLine(text: string, slow = false) {
  SpeechService.speak(text, {
    voiceProfileId: 'professor_owl',
    lang: 'en-IN',
    rate: slow ? 0.78 : 1.0,
  });
}

function countFillers(text: string): number {
  const lower = text.toLowerCase();
  return FILLER_WORDS_LIST.reduce((acc, fw) => {
    const m = lower.match(new RegExp(`\\b${fw.replace(/\s+/g, '\\s+')}\\b`, 'g'));
    return acc + (m ? m.length : 0);
  }, 0);
}

export function StudioInteractiveActivities({ featureId, onComplete }: InteractiveProps) {
  const [studio, setStudio] = useState<SpeakingStudioState>(() => loadStudioState());
  const [idx, setIdx] = useState(0);
  const [textInput, setTextInput] = useState('');
  const [storyLog, setStoryLog] = useState<string[]>([]);
  const [newWord, setNewWord] = useState('');
  const [newMeaning, setNewMeaning] = useState('');
  const [newExample, setNewExample] = useState('');
  const [phoneStep, setPhoneStep] = useState(0);
  const [phoneReplies, setPhoneReplies] = useState<string[]>([]);
  const [quizFeedback, setQuizFeedback] = useState('');
  const [doneMsg, setDoneMsg] = useState('');

  useEffect(() => {
    setIdx(0);
    setTextInput('');
    setStoryLog([]);
    setPhoneStep(0);
    setPhoneReplies([]);
    setQuizFeedback('');
    setDoneMsg('');
    setStudio(loadStudioState());
    return () => SpeechService.stopSpeaking();
  }, [featureId]);

  // 6. STORY CHAIN WITH BUDDY
  if (featureId === 'story_chain') {
    const starter = STORY_CHAIN_STARTERS[idx % STORY_CHAIN_STARTERS.length];
    const turns = storyLog.length === 0 ? [starter.buddyLines[0]] : storyLog;
    const addTurn = () => {
      if (!textInput.trim()) return;
      const buddyNext = starter.buddyLines[(Math.floor(turns.length / 2) + 1) % starter.buddyLines.length];
      setStoryLog([...turns, `You: ${textInput.trim()}`, `Buddy: ${buddyNext}`]);
      setTextInput('');
      recordStudioPractice('story_chain', 2);
      onComplete();
    };
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-600 dark:text-slate-300">Build a fun story together — one sentence from Buddy, one sentence from you!</p>
        <div className="rounded-2xl bg-amber-50 dark:bg-slate-800/70 border border-amber-200 dark:border-slate-700 p-4 space-y-2.5 max-h-60 overflow-y-auto">
          {turns.map((line, i) => (
            <p key={i} className={`text-sm rounded-xl p-2.5 ${line.startsWith('You:') ? 'bg-blue-700 text-white ml-6' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 mr-6'}`}>
              {line}
            </p>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addTurn()}
            placeholder={starter.prompt}
            className="flex-1 min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm"
          />
          <button onClick={addTurn} className="min-h-[48px] px-5 rounded-xl bg-emerald-600 text-white font-bold">Add Line</button>
        </div>
        <button onClick={() => { setIdx((i) => i + 1); setStoryLog([]); }} className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-bold">
          New Story Starter
        </button>
      </div>
    );
  }

  // 10. PERSONAL WORD BANK WITH SPACED REVIEW
  if (featureId === 'word_bank') {
    const today = new Date().toISOString().slice(0, 10);
    const dueWords = studio.wordBank.filter((w) => w.nextReviewISO <= today);
    const handleAdd = () => {
      if (!newWord.trim()) return;
      setStudio(addWordToBank({ word: newWord, meaning: newMeaning, example: newExample }));
      setNewWord('');
      setNewMeaning('');
      setNewExample('');
      recordStudioPractice('word_bank', 1);
      onComplete();
    };
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Words review automatically on a gentle schedule: <strong>1d → 3d → 7d → 14d → 30d</strong>. Due today: <strong>{dueWords.length}</strong>.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input value={newWord} onChange={(e) => setNewWord(e.target.value)} placeholder="New word (e.g. brave)" className="min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm" />
          <input value={newMeaning} onChange={(e) => setNewMeaning(e.target.value)} placeholder="Simple meaning" className="min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm" />
          <input value={newExample} onChange={(e) => setNewExample(e.target.value)} placeholder="Short sentence" className="min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm" />
        </div>
        <button onClick={handleAdd} className="min-h-[48px] px-4 rounded-xl bg-blue-700 text-white font-bold inline-flex items-center gap-2">
          <Plus className="w-4 h-4" /> Save Word to Bank
        </button>

        <div className="space-y-2.5">
          {studio.wordBank.slice(0, 12).map((w) => {
            const isDue = w.nextReviewISO <= today;
            return (
              <div key={w.id} className={`rounded-2xl p-4 border ${isDue ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'} space-y-2`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-display font-bold text-lg">{w.word}</span>
                    {w.tamilHint && <span className="ml-2 text-xs font-semibold text-teal-700 dark:text-teal-300">{w.tamilHint}</span>}
                    <span className="ml-2 text-xs text-slate-500">Next review: {isDue ? 'Today' : w.nextReviewISO}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => speakLine(w.word, true)} className="min-h-[40px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700" aria-label={`Hear ${w.word}`}>
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => setStudio(removeWordFromBank(w.id))} className="min-h-[40px] px-2.5 rounded-lg text-rose-600 border border-rose-200 dark:border-rose-900" aria-label={`Remove ${w.word}`}>
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300">{w.meaning} — <em>"{w.example}"</em></p>
                {isDue && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button onClick={() => { setStudio(reviewWordInBank(w.id, true)); recordStudioPractice('word_bank', 1); onComplete(); }} className="min-h-[44px] px-3.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                      I Remembered It
                    </button>
                    <button onClick={() => setStudio(reviewWordInBank(w.id, false))} className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold">
                      Review Again Soon
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 11. "SAY IT BETTER" REWRITES
  if (featureId === 'say_it_better') {
    const pair = SAY_IT_BETTER_PAIRS[idx % SAY_IT_BETTER_PAIRS.length];
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 p-4 space-y-1">
            <p className="text-xs font-bold uppercase text-slate-500">Basic</p>
            <p className="text-lg font-bold">{pair.basic}</p>
          </div>
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-4 space-y-2">
            <p className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-300">Say It Better</p>
            <p className="text-lg font-bold text-emerald-950 dark:text-emerald-100">{pair.better}</p>
            <button onClick={() => speakLine(pair.better)} className="min-h-[44px] px-3.5 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5">
              <Volume2 className="w-4 h-4" /> Hear It
            </button>
          </div>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300"><strong>Tip:</strong> {pair.tip}</p>
        <button
          onClick={() => {
            recordStudioPractice('say_it_better', 1);
            onComplete();
            setIdx((i) => i + 1);
            setDoneMsg('Saved rewrite practice!');
          }}
          className="min-h-[48px] px-5 rounded-xl bg-blue-700 text-white font-bold"
        >
          Got It — Next Phrase
        </button>
        {doneMsg && <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">{doneMsg}</p>}
      </div>
    );
  }

  // 12. TAMIL-TO-ENGLISH SPEAKING BRIDGE
  if (featureId === 'tamil_bridge') {
    return (
      <div className="space-y-3">
        <p className="text-sm text-slate-600 dark:text-slate-300">Tap any Tamil phrase to hear smooth, natural English you can use right away.</p>
        <div className="grid grid-cols-1 gap-2.5">
          {TAMIL_BRIDGE_PHRASES.map((p) => (
            <div key={p.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-bold text-base text-teal-800 dark:text-teal-300">{p.tamil}</p>
                <p className="text-xs text-slate-500">{p.translit}</p>
                <p className="font-bold text-sm mt-1">→ {p.english}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => {
                    speakLine(p.english, true);
                    recordStudioPractice('tamil_bridge', 1);
                    onComplete();
                  }}
                  className="min-h-[48px] px-4 rounded-xl bg-blue-700 text-white font-bold inline-flex items-center gap-1.5"
                >
                  <Volume2 className="w-4 h-4" /> Hear English
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 13. PHONE CALL PRACTICE
  if (featureId === 'phone_call') {
    const script = PHONE_CALL_SCRIPTS[idx % PHONE_CALL_SCRIPTS.length];
    const current = script.steps[phoneStep];
    const submitStep = () => {
      if (!textInput.trim()) return;
      setPhoneReplies((prev) => [...prev, textInput.trim()]);
      setTextInput('');
      if (phoneStep + 1 < script.steps.length) {
        setPhoneStep((s) => s + 1);
      } else {
        recordStudioPractice('phone_call', 2);
        onComplete();
        setDoneMsg('Nice polite phone call! Watered your Skill Garden.');
      }
    };
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-base font-bold">
          <PhoneCall className="w-5 h-5 text-emerald-600" /> {script.title}
        </div>
        {current && (
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 space-y-2.5">
            <p className="text-xs font-bold uppercase text-slate-500">Step {phoneStep + 1} of {script.steps.length}</p>
            <p className="font-bold text-base">"{current.text}"</p>
            <p className="text-sm text-indigo-700 dark:text-indigo-300">Your turn: {current.prompt}</p>
            <button onClick={() => speakLine(current.text)} className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5">
              <Volume2 className="w-4 h-4" /> Hear Caller
            </button>
          </div>
        )}
        <div className="flex flex-col sm:flex-row gap-2">
          <input value={textInput} onChange={(e) => setTextInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submitStep()} placeholder="Type what you say on the phone..." className="flex-1 min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm" />
          <button onClick={submitStep} className="min-h-[48px] px-5 rounded-xl bg-emerald-600 text-white font-bold">Reply</button>
        </div>
        {phoneReplies.length > 0 && (
          <div className="text-xs text-slate-500 space-y-1">
            {phoneReplies.map((r, i) => <p key={i}>You ({i + 1}): {r}</p>)}
          </div>
        )}
        <button onClick={() => { setIdx((i) => i + 1); setPhoneStep(0); setPhoneReplies([]); setDoneMsg(''); }} className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-bold">
          Switch Call Scenario
        </button>
        {doneMsg && <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">{doneMsg}</p>}
      </div>
    );
  }

  // 14. QUESTION-ASKING GAME
  if (featureId === 'question_game') {
    const q = QUESTION_GAME_PROMPTS[idx % QUESTION_GAME_PROMPTS.length];
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-600 dark:text-slate-300">Pick the best natural English question for this sentence:</p>
        <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 p-4 font-bold text-lg">
          {q.statement}
        </div>
        <div className="grid grid-cols-1 gap-2.5">
          {q.options.map((opt, i) => (
            <button
              key={opt}
              onClick={() => {
                if (i === q.correctIndex) {
                  setQuizFeedback('Correct! Smooth question order.');
                  recordStudioPractice('question_game', 1);
                  onComplete();
                } else {
                  setQuizFeedback('Not quite — try checking where "does/do/did" goes!');
                }
              }}
              className="min-h-[52px] px-4 rounded-xl bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 hover:border-blue-500 text-left font-bold"
            >
              {opt}
            </button>
          ))}
        </div>
        {quizFeedback && <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{quizFeedback}</p>}
        <button onClick={() => { setIdx((i) => i + 1); setQuizFeedback(''); }} className="min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 font-bold">
          Next Question
        </button>
      </div>
    );
  }

  // 15. WEEKLY BEFORE-AND-AFTER SPEAKING CHECK
  const prompt = WEEKLY_CHECK_PROMPTS[idx % WEEKLY_CHECK_PROMPTS.length];
  const saveCheck = () => {
    const clean = textInput.trim();
    if (!clean) return;
    const words = clean.split(/\s+/).length;
    const fillers = countFillers(clean);
    const updated = saveWeeklyCheck({
      promptId: prompt.id,
      promptTitle: prompt.title,
      transcript: clean,
      wordCount: words,
      fillerCount: fillers,
      durationSec: Math.max(10, Math.round(words * 0.7)),
    });
    setStudio(updated);
    setTextInput('');
    setDoneMsg('Saved this week’s speaking snapshot!');
    onComplete();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 p-4 space-y-1">
        <p className="text-xs font-bold uppercase text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
          <BookMarked className="w-4 h-4" /> Weekly Before-and-After Check
        </p>
        <p className="font-bold text-lg">{prompt.title}</p>
        <p className="text-sm text-slate-600 dark:text-slate-300">{prompt.guide}</p>
      </div>
      <textarea rows={3} value={textInput} onChange={(e) => setTextInput(e.target.value)} placeholder="Type your spoken answer here to save this week's snapshot..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm" />
      <div className="flex flex-wrap gap-2">
        <button onClick={saveCheck} className="min-h-[48px] px-5 rounded-xl bg-emerald-600 text-white font-bold">
          Save Weekly Check
        </button>
        <button onClick={() => setIdx((i) => i + 1)} className="min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 font-bold">
          Switch Prompt
        </button>
      </div>
      {doneMsg && <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> {doneMsg}</p>}
      {studio.weeklyChecks.length > 0 && (
        <div className="space-y-2 pt-2">
          <h4 className="font-bold text-sm">Saved Checks (Compare Progress)</h4>
          {studio.weeklyChecks.slice(0, 5).map((chk) => (
            <div key={chk.id} className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 flex flex-wrap items-center justify-between gap-2 text-sm">
              <div>
                <p className="font-bold">{chk.dateISO} — {chk.wordCount} words</p>
                <p className="text-xs text-slate-500 line-clamp-1">{chk.transcript}</p>
              </div>
              <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">Fillers: {chk.fillerCount}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
