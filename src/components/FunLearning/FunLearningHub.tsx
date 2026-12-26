import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Coffee,
  Compass,
  Lock,
  Mic,
  MicOff,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  Waves,
} from 'lucide-react';
import type { BuddyId } from '@/src/types';
import {
  CAFE_SCENARIOS,
  DETECTIVE_MYSTERIES,
  ECHO_PHRASES,
  ROOM_FURNITURE,
  STICKER_ALBUM,
  STORY_PROMPTS,
  TREASURE_CLUES,
  type FunActivityId,
  type FunDifficulty,
  type StickerItem,
} from '@/src/constants/funLearningBanks';
import {
  loadFunLearningState,
  recordFunActivityCompletion,
  saveFunLearningState,
  saveFunStory,
  type FunLearningState,
} from '@/src/utils/funLearningStore';
import { BuddyAvatar } from '@/src/components/Avatar/BuddyAvatar';
import { SpeechService } from '@/src/services/SpeechService';
import { UiSoundService } from '@/src/services/UiSoundService';

interface FunLearningHubProps {
  userId: string;
  buddyId: BuddyId;
  accessory?: string;
  initialActivity?: FunActivityId;
  onBack: () => void;
}

const ACTIVITY_TABS: Array<{ id: FunActivityId; label: string; icon: typeof Coffee }> = [
  { id: 'cafe', label: 'Buddy Café', icon: Coffee },
  { id: 'detective', label: 'Detective', icon: Search },
  { id: 'story_builder', label: 'Story Builder', icon: BookOpen },
  { id: 'echo', label: 'Echo', icon: Waves },
  { id: 'treasure', label: 'Word Hunt', icon: Compass },
  { id: 'room_stickers', label: 'Room & Stickers', icon: Sparkles },
];

const DIFFICULTIES: Array<{ id: FunDifficulty; label: string }> = [
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'hard', label: 'Hard' },
];

const WALL_THEMES: Record<FunLearningState['wallTheme'], { bg: string; wainscot: string; label: string }> = {
  sunny: { bg: '#FEF9C3', wainscot: '#FDE68A', label: 'Sunny' },
  mint: { bg: '#DCFCE7', wainscot: '#BBF7D0', label: 'Mint' },
  lavender: { bg: '#F3E8FF', wainscot: '#E9D5FF', label: 'Lavender' },
  twilight: { bg: '#334155', wainscot: '#1E293B', label: 'Night' },
};

function cleanWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function renderStickerGlyph(shape: StickerItem['shape']) {
  switch (shape) {
    case 'star':
      return <path d="M24 6l5.4 11 12.1 1.8-8.8 8.5 2.1 12.1L24 33.7 13.2 39.4l2.1-12.1-8.8-8.5 12.1-1.8z" fill="currentColor" />;
    case 'cup':
      return (
        <g fill="currentColor">
          <rect x="11" y="18" width="20" height="16" rx="4" />
          <path d="M31 21h4a4 4 0 0 1 0 8h-4" fill="none" stroke="currentColor" strokeWidth="3" />
          <rect x="9" y="34" width="26" height="3" rx="1.5" />
        </g>
      );
    case 'magnifier':
      return (
        <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
          <circle cx="21" cy="20" r="10" />
          <line x1="28.5" y1="27.5" x2="37" y2="36" />
        </g>
      );
    case 'book':
      return (
        <path
          d="M10 13h11a3 3 0 0 1 3 3v20a2 2 0 0 0-2-2H10V13zm28 0H27a3 3 0 0 0-3 3v20a2 2 0 0 1 2-2h12V13z"
          fill="currentColor"
        />
      );
    case 'wave':
      return (
        <path
          d="M8 24c4-9 8-9 12 0s8 9 12 0 8-9 10-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
      );
    case 'compass':
      return (
        <g>
          <circle cx="24" cy="24" r="14" fill="none" stroke="currentColor" strokeWidth="3.5" />
          <path d="M24 12l4.5 12L24 36l-4.5-12z" fill="currentColor" />
        </g>
      );
    case 'heart':
      return (
        <path
          d="M24 37C12 29 9 22 9 17.5a7.5 7.5 0 0 1 15-1 7.5 7.5 0 0 1 15 1C39 22 36 29 24 37z"
          fill="currentColor"
        />
      );
    case 'crown':
      return <path d="M9 32L6 15l10 7 8-11 8 11 10-7-3 17z" fill="currentColor" />;
  }
}

export function FunLearningHub({
  userId,
  buddyId,
  accessory,
  initialActivity = 'cafe',
  onBack,
}: FunLearningHubProps) {
  const [activity, setActivity] = useState<FunActivityId>(initialActivity);
  const [difficulty, setDifficulty] = useState<FunDifficulty>('easy');
  const [state, setState] = useState<FunLearningState>(() => loadFunLearningState(userId));

  // Shared game step indices per difficulty
  const [cafeIdx, setCafeIdx] = useState(0);
  const [cafePick, setCafePick] = useState<number | null>(null);

  const [detIdx, setDetIdx] = useState(0);
  const [detQPick, setDetQPick] = useState<number | null>(null);
  const [detSuspectPick, setDetSuspectPick] = useState<number | null>(null);

  const [storyIdx, setStoryIdx] = useState(0);
  const [storyText, setStoryText] = useState('');
  const [storySavedBanner, setStorySavedBanner] = useState(false);

  const [echoIdx, setEchoIdx] = useState(0);
  const [echoTyped, setEchoTyped] = useState('');
  const [echoChecked, setEchoChecked] = useState(false);

  const [treasureIdx, setTreasureIdx] = useState(0);
  const [treasurePick, setTreasurePick] = useState<string | null>(null);
  const [showTreasureHint, setShowTreasureHint] = useState(false);

  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState('');
  const [speakingText, setSpeakingText] = useState(false);

  const cafePool = useMemo(() => CAFE_SCENARIOS.filter((c) => c.difficulty === difficulty), [difficulty]);
  const detPool = useMemo(() => DETECTIVE_MYSTERIES.filter((d) => d.difficulty === difficulty), [difficulty]);
  const storyPool = useMemo(() => STORY_PROMPTS.filter((s) => s.difficulty === difficulty), [difficulty]);
  const echoPool = useMemo(() => ECHO_PHRASES.filter((e) => e.difficulty === difficulty), [difficulty]);
  const treasurePool = useMemo(() => TREASURE_CLUES.filter((t) => t.difficulty === difficulty), [difficulty]);

  const currentCafe = cafePool[cafeIdx % cafePool.length];
  const currentDet = detPool[detIdx % detPool.length];
  const currentStory = storyPool[storyIdx % storyPool.length];
  const currentEcho = echoPool[echoIdx % echoPool.length];
  const currentTreasure = treasurePool[treasureIdx % treasurePool.length];

  function speakLine(text: string, rate = 1.0) {
    setSpeakingText(true);
    SpeechService.speak(text, {
      rate,
      onEnd: () => setSpeakingText(false),
    });
  }

  function stopMic() {
    SpeechService.stopListening();
    setListening(false);
  }

  function startMicInto(onText: (t: string) => void) {
    setMicNote('');
    if (listening) {
      stopMic();
      return;
    }
    const started = SpeechService.startListening({
      lang: 'en-IN',
      onTranscript: (finalText, interimText) => {
        const combined = [finalText, interimText].filter(Boolean).join(' ').trim();
        if (combined) onText(combined);
      },
      onError: () => {
        setListening(false);
        setMicNote('Microphone is unavailable right now — you can type your answer instead.');
      },
      onEnd: () => setListening(false),
    });
    if (!started) {
      setMicNote('Voice typing is not supported here — just type your answer below.');
      return;
    }
    setListening(true);
  }

  function changeDifficulty(next: FunDifficulty) {
    stopMic();
    setDifficulty(next);
    setCafeIdx(0);
    setCafePick(null);
    setDetIdx(0);
    setDetQPick(null);
    setDetSuspectPick(null);
    setStoryIdx(0);
    setStorySavedBanner(false);
    setEchoIdx(0);
    setEchoTyped('');
    setEchoChecked(false);
    setTreasureIdx(0);
    setTreasurePick(null);
    setShowTreasureHint(false);
    setMicNote('');
  }

  function switchActivity(next: FunActivityId) {
    stopMic();
    setActivity(next);
    setMicNote('');
    UiSoundService.play('pop');
  }

  function toggleRoomItem(itemId: string) {
    const nextPlaced = state.placedRoomIds.includes(itemId)
      ? state.placedRoomIds.filter((id) => id !== itemId)
      : [...state.placedRoomIds, itemId];
    const next = { ...state, placedRoomIds: nextPlaced };
    setState(next);
    saveFunLearningState(userId, next);
    UiSoundService.play('pop');
  }

  function changeWallTheme(wallTheme: FunLearningState['wallTheme']) {
    const next = { ...state, wallTheme };
    setState(next);
    saveFunLearningState(userId, next);
    UiSoundService.play('pop');
  }

  // Honest word-match breakdown for Echo Challenge (zero fake pronunciation scores)
  const echoComparison = useMemo(() => {
    const targetWords = cleanWords(currentEcho.phrase);
    const spokenSet = new Set(cleanWords(echoTyped));
    const matched = targetWords.filter((w) => spokenSet.has(w)).length;
    return { targetWords, spokenSet, matched, total: targetWords.length };
  }, [currentEcho.phrase, echoTyped]);

  const unlockedFurnitureCount = ROOM_FURNITURE.filter((f) => f.unlockCheck(state)).length;
  const unlockedStickerCount = STICKER_ALBUM.filter((s) => s.unlockCheck(state)).length;
  const wall = WALL_THEMES[state.wallTheme];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            stopMic();
            onBack();
          }}
          className="min-h-[48px] inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-bold text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to English Town</span>
        </button>

        <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
          {unlockedStickerCount}/{STICKER_ALBUM.length} stickers · {unlockedFurnitureCount}/{ROOM_FURNITURE.length} room items
        </div>
      </div>

      {/* Activity Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Fun learning activities">
        {ACTIVITY_TABS.map(({ id, label, icon: Icon }) => {
          const active = activity === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => switchActivity(id)}
              className={`min-h-[48px] px-4 py-2 rounded-2xl text-sm font-bold border transition-all inline-flex items-center gap-2 whitespace-nowrap ${
                active
                  ? 'bg-indigo-600 border-indigo-700 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-300'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Difficulty Selector (shown for the 5 games) */}
      {activity !== 'room_stickers' && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800" role="group" aria-label="Difficulty level">
            {DIFFICULTIES.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => changeDifficulty(d.id)}
                className={`min-h-[44px] px-4 py-1.5 rounded-xl text-sm font-bold transition-colors ${
                  difficulty === d.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 1. BUDDY CAFÉ */}
      {activity === 'cafe' && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-7 space-y-5 shadow-sm">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <BuddyAvatar buddyId={buddyId} accessory={accessory} size="md" speaking={speakingText} emotion={cafePick === currentCafe.correctIndex ? 'happy' : 'encouraging'} />
            <div className="flex-1 text-center sm:text-left space-y-1.5">
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">Buddy Café · Polite Ordering</p>
              <h2 className="font-display font-bold text-xl sm:text-2xl leading-snug">
                “{currentCafe.customerLine}”
              </h2>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => speakLine(currentCafe.customerLine, 1.0)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Volume2 className="w-4 h-4" />
                  Listen 1.0x
                </button>
                <button
                  type="button"
                  onClick={() => speakLine(currentCafe.customerLine, 0.78)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Volume2 className="w-4 h-4" />
                  Slow 0.78x
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-sm">
            {currentCafe.menuItems.map((item) => (
              <div key={item.id} className="flex items-center justify-between px-4 py-3 rounded-2xl bg-amber-50/70 dark:bg-slate-800/70 border border-amber-200/70 dark:border-slate-700">
                <span className="font-semibold">{item.label}</span>
                <span className="tabular-nums font-bold text-amber-800 dark:text-amber-300">{item.price}</span>
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{currentCafe.prompt}</p>
            <div className="space-y-2">
              {currentCafe.options.map((opt, idx) => {
                const picked = cafePick === idx;
                const isRight = idx === currentCafe.correctIndex;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setCafePick(idx);
                      if (idx === currentCafe.correctIndex) {
                        UiSoundService.play('chime');
                        const next = recordFunActivityCompletion(userId, 'cafe', currentCafe.id);
                        setState(next);
                        speakLine(currentCafe.replyAfterCorrect, 1.0);
                      } else {
                        UiSoundService.play('pop');
                      }
                    }}
                    className={`w-full min-h-[52px] text-left px-4 py-3 rounded-2xl border-2 text-sm sm:text-base font-semibold transition-colors ${
                      picked && isRight
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                        : picked && !isRight
                          ? 'bg-amber-50 border-amber-400 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200'
                          : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          {cafePick !== null && (
            <div className="pt-2 space-y-3 border-t border-slate-100 dark:border-slate-800">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {cafePick === currentCafe.correctIndex
                  ? `Café reply: “${currentCafe.replyAfterCorrect}” ${currentCafe.politeTip}`
                  : `Good try! ${currentCafe.politeTip}`}
              </p>
              <button
                type="button"
                onClick={() => {
                  setCafePick(null);
                  setCafeIdx((i) => i + 1);
                }}
                className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm"
              >
                Next Café Order
              </button>
            </div>
          )}
        </section>
      )}

      {/* 2. MYSTERY DETECTIVE */}
      {activity === 'detective' && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-7 space-y-5 shadow-sm">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-sky-700 dark:text-sky-300">Mystery Detective · Ask Smart Questions</p>
            <h2 className="font-display font-bold text-2xl">{currentDet.title}</h2>
          </div>

          <ul className="space-y-2 text-sm sm:text-base text-slate-700 dark:text-slate-200">
            {currentDet.clues.map((clue, i) => (
              <li key={clue} className="flex gap-2.5 items-start">
                <span className="font-bold text-sky-600 dark:text-sky-400 tabular-nums">{i + 1}.</span>
                <span>{clue}</span>
              </li>
            ))}
          </ul>

          <div className="space-y-2.5">
            <p className="text-sm font-bold">{currentDet.questionPrompt}</p>
            {currentDet.options.map((opt, idx) => {
              const picked = detQPick === idx;
              const right = idx === currentDet.correctIndex;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setDetQPick(idx);
                    UiSoundService.play(right ? 'chime' : 'pop');
                  }}
                  className={`w-full min-h-[50px] text-left px-4 py-3 rounded-2xl border-2 text-sm font-semibold transition-colors ${
                    picked && right
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                      : picked
                        ? 'bg-amber-50 border-amber-400 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200'
                        : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-sky-400'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {detQPick === currentDet.correctIndex && (
            <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <p className="text-sm font-bold text-sky-700 dark:text-sky-300">Now solve the case! What fits best?</p>
              {currentDet.suspectOptions.map((opt, idx) => {
                const picked = detSuspectPick === idx;
                const right = idx === currentDet.correctSuspectIndex;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setDetSuspectPick(idx);
                      if (right) {
                        UiSoundService.play('chime');
                        const next = recordFunActivityCompletion(userId, 'detective', currentDet.id);
                        setState(next);
                      }
                    }}
                    className={`w-full min-h-[50px] text-left px-4 py-3 rounded-2xl border-2 text-sm font-semibold transition-colors ${
                      picked && right
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                        : picked
                          ? 'bg-amber-50 border-amber-400 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200'
                          : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-sky-400'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          )}

          {detSuspectPick === currentDet.correctSuspectIndex && (
            <div className="space-y-3 pt-2">
              <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                Case solved! {currentDet.explanation}
              </p>
              <button
                type="button"
                onClick={() => {
                  setDetQPick(null);
                  setDetSuspectPick(null);
                  setDetIdx((i) => i + 1);
                }}
                className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm"
              >
                Next Mystery
              </button>
            </div>
          )}
        </section>
      )}

      {/* 3. SPOKEN STORY BUILDER */}
      {activity === 'story_builder' && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-7 space-y-5 shadow-sm">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-violet-700 dark:text-violet-300">
              Spoken Story Builder · {currentStory.setting}
            </p>
            <h2 className="font-display font-bold text-2xl">{currentStory.title}</h2>
            <p className="text-base text-slate-700 dark:text-slate-200 leading-relaxed pt-1">
              “{currentStory.starter}”
            </p>
          </div>

          <div className="text-xs text-slate-600 dark:text-slate-400">
            Try weaving in a word: <span className="font-bold text-violet-700 dark:text-violet-300">{currentStory.wordSparks.join(' · ')}</span>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => speakLine(currentStory.starter, 0.96)}
                className="min-h-[48px] px-4 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 font-bold text-sm inline-flex items-center gap-2"
              >
                <Volume2 className="w-4 h-4" />
                Hear Starter
              </button>
              <button
                type="button"
                onClick={() => startMicInto((txt) => setStoryText(txt))}
                className={`min-h-[48px] px-4 py-2 rounded-2xl font-bold text-sm inline-flex items-center gap-2 transition-colors ${
                  listening
                    ? 'bg-rose-600 text-white'
                    : 'bg-violet-600 hover:bg-violet-700 text-white'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                {listening ? 'Stop Mic' : 'Speak Your Ending'}
              </button>
            </div>
            {micNote && <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">{micNote}</p>}

            <textarea
              rows={3}
              value={storyText}
              onChange={(e) => {
                setStorySavedBanner(false);
                setStoryText(e.target.value);
              }}
              placeholder="Say or type what happens next..."
              aria-label="Your story ending"
              className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3.5 text-sm sm:text-base outline-none focus:border-violet-500"
            />

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={storyText.trim().length < 8}
                onClick={() => {
                  const next = saveFunStory(userId, currentStory.title, storyText);
                  setState(next);
                  setStorySavedBanner(true);
                  UiSoundService.play('chime');
                }}
                className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white font-bold text-sm"
              >
                Save to My Story Shelf
              </button>
              <button
                type="button"
                onClick={() => {
                  setStorySavedBanner(false);
                  setStoryText('');
                  setStoryIdx((i) => i + 1);
                }}
                className="min-h-[48px] px-5 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 font-bold text-sm"
              >
                New Story Idea
              </button>
            </div>

            {storySavedBanner && (
              <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                Saved! You can read your story shelf below anytime.
              </p>
            )}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Example ending: “{currentStory.sampleEnding}”
          </p>

          {state.stories.length > 0 && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <h3 className="text-sm font-bold">Your Story Shelf ({state.stories.length})</h3>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {state.stories.slice(0, 5).map((s) => (
                  <div key={s.id} className="py-2 border-b border-slate-100 dark:border-slate-800 last:border-0 text-sm">
                    <p className="font-bold">{s.title}</p>
                    <p className="text-slate-600 dark:text-slate-300">{s.ending}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 4. ECHO CHALLENGE */}
      {activity === 'echo' && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-7 space-y-5 shadow-sm">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-teal-700 dark:text-teal-300">
              Echo Challenge · Listen &amp; Repeat Clearly
            </p>
            <h2 className="font-display font-bold text-xl sm:text-2xl leading-snug">
              “{currentEcho.phrase}”
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{currentEcho.focusTip}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => speakLine(currentEcho.phrase, 1.0)}
              className="min-h-[48px] px-4 py-2 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm inline-flex items-center gap-2"
            >
              <Volume2 className="w-4 h-4" />
              Play 1.0x
            </button>
            <button
              type="button"
              onClick={() => speakLine(currentEcho.phrase, 0.78)}
              className="min-h-[48px] px-4 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 font-bold text-sm inline-flex items-center gap-2"
            >
              <Volume2 className="w-4 h-4" />
              Slow 0.78x
            </button>
            <button
              type="button"
              onClick={() => startMicInto((txt) => { setEchoTyped(txt); setEchoChecked(false); })}
              className={`min-h-[48px] px-4 py-2 rounded-2xl font-bold text-sm inline-flex items-center gap-2 ${
                listening ? 'bg-rose-600 text-white' : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {listening ? 'Stop Mic' : 'Repeat with Mic'}
            </button>
          </div>
          {micNote && <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">{micNote}</p>}

          <input
            type="text"
            value={echoTyped}
            onChange={(e) => {
              setEchoTyped(e.target.value);
              setEchoChecked(false);
            }}
            placeholder="Or type the sentence you heard..."
            aria-label="Echo sentence"
            className="w-full min-h-[50px] rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-4 py-3 text-sm sm:text-base outline-none focus:border-teal-500"
          />

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={!echoTyped.trim()}
              onClick={() => {
                setEchoChecked(true);
                if (echoComparison.matched >= Math.ceil(echoComparison.total * 0.7)) {
                  UiSoundService.play('chime');
                  const next = recordFunActivityCompletion(userId, 'echo', currentEcho.id);
                  setState(next);
                }
              }}
              className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white font-bold text-sm"
            >
              Check Word Match
            </button>
            <button
              type="button"
              onClick={() => {
                setEchoTyped('');
                setEchoChecked(false);
                setEchoIdx((i) => i + 1);
              }}
              className="min-h-[48px] px-5 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 font-bold text-sm inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              Next Phrase
            </button>
          </div>

          {echoChecked && (
            <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <p className="text-sm font-bold tabular-nums">
                Words matched: {echoComparison.matched}/{echoComparison.total}
              </p>
              <div className="flex flex-wrap gap-x-2 gap-y-1 text-base font-semibold">
                {echoComparison.targetWords.map((w, i) => (
                  <span
                    key={`${w}-${i}`}
                    className={echoComparison.spokenSet.has(w) ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400 underline decoration-dotted'}
                  >
                    {w}
                  </span>
                ))}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                This compares matched words only — listen again anytime to practice rhythm.
              </p>
            </div>
          )}
        </section>
      )}

      {/* 5. TREASURE WORD HUNT */}
      {activity === 'treasure' && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-7 space-y-5 shadow-sm">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
              Treasure Word Hunt · {currentTreasure.spotLabel}
            </p>
            <h2 className="font-display font-bold text-xl sm:text-2xl leading-snug">
              “{currentTreasure.riddle}”
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => speakLine(currentTreasure.riddle, 0.96)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Volume2 className="w-4 h-4" />
              Read Riddle
            </button>
            <button
              type="button"
              onClick={() => setShowTreasureHint((v) => !v)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 text-xs font-bold"
            >
              {showTreasureHint ? 'Hide Hint' : 'Need a Hint?'}
            </button>
          </div>
          {showTreasureHint && (
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">{currentTreasure.hint}</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {currentTreasure.options.map((word) => {
              const picked = treasurePick === word;
              const right = word === currentTreasure.answer;
              return (
                <button
                  key={word}
                  type="button"
                  onClick={() => {
                    setTreasurePick(word);
                    if (right) {
                      UiSoundService.play('chime');
                      const next = recordFunActivityCompletion(userId, 'treasure', currentTreasure.id);
                      setState(next);
                    } else {
                      UiSoundService.play('pop');
                    }
                  }}
                  className={`min-h-[56px] px-4 py-3 rounded-2xl border-2 text-base font-bold transition-colors ${
                    picked && right
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                      : picked
                        ? 'bg-amber-50 border-amber-400 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200'
                        : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                  }`}
                >
                  {word}
                </button>
              );
            })}
          </div>

          {treasurePick === currentTreasure.answer && (
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                Found it! “{currentTreasure.answer}” is added to your Treasure journal.
              </p>
              <button
                type="button"
                onClick={() => {
                  setTreasurePick(null);
                  setShowTreasureHint(false);
                  setTreasureIdx((i) => i + 1);
                }}
                className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm"
              >
                Next Treasure Spot
              </button>
            </div>
          )}
        </section>
      )}

      {/* 6. BUDDY ROOM & STICKER ALBUM */}
      {activity === 'room_stickers' && (
        <div className="space-y-6">
          {/* Interactive SVG Buddy Room */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-7 space-y-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-2xl">My Buddy Room</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Every item unlocks by finishing town games — zero luck or coins needed.
                </p>
              </div>
              <div className="flex gap-1.5" role="group" aria-label="Wall color">
                {(Object.keys(WALL_THEMES) as Array<FunLearningState['wallTheme']>).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => changeWallTheme(t)}
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-bold border transition-colors ${
                      state.wallTheme === t
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {WALL_THEMES[t].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative w-full aspect-[16/9] max-h-[360px] rounded-3xl overflow-hidden border-2 border-slate-900/15 dark:border-slate-700">
              <svg viewBox="0 0 800 450" className="w-full h-full">
                {/* Wall + Wainscoting + Wood Floor */}
                <rect x="0" y="0" width="800" height="320" fill={wall.bg} />
                <rect x="0" y="250" width="800" height="70" fill={wall.wainscot} />
                <rect x="0" y="320" width="800" height="130" fill="#B47B48" />
                <line x1="0" y1="320" x2="800" y2="320" stroke="#784B24" strokeWidth="4" />

                {/* Sunny Window */}
                <g transform="translate(320, 48)">
                  <rect x="0" y="0" width="160" height="120" rx="14" fill={state.wallTheme === 'twilight' ? '#0F172A' : '#BAE6FD'} stroke="#92400E" strokeWidth="8" />
                  <line x1="80" y1="0" x2="80" y2="120" stroke="#92400E" strokeWidth="5" />
                  <line x1="0" y1="60" x2="160" y2="60" stroke="#92400E" strokeWidth="5" />
                  {state.wallTheme === 'twilight' ? (
                    <circle cx="122" cy="30" r="14" fill="#FEF08A" />
                  ) : (
                    <circle cx="40" cy="34" r="16" fill="#FDE047" />
                  )}
                </g>

                {/* Optional Starlight Garland */}
                {state.placedRoomIds.includes('furn-stars') && (
                  <g>
                    <path d="M 60 65 Q 200 105 320 55 Q 400 85 480 55 Q 600 105 740 65" fill="none" stroke="#475569" strokeWidth="2.5" />
                    {[120, 210, 590, 680].map((cx, i) => (
                      <circle key={cx} cx={cx} cy={i % 2 === 0 ? 80 : 78} r="8" fill={i % 2 === 0 ? '#FACC15' : '#EC4899'} />
                    ))}
                  </g>
                )}

                {/* Optional Detective Map Poster */}
                {state.placedRoomIds.includes('furn-poster') && (
                  <g transform="translate(105, 80)">
                    <rect x="0" y="0" width="110" height="120" rx="10" fill="#E0F2FE" stroke="#0369A1" strokeWidth="4" />
                    <path d="M 20 85 Q 50 40 90 55" fill="none" stroke="#0284C7" strokeWidth="3" strokeDasharray="6 5" />
                    <circle cx="20" cy="85" r="6" fill="#F59E0B" />
                    <circle cx="90" cy="55" r="7" fill="#EF4444" />
                  </g>
                )}

                {/* Optional Story Bookshelf */}
                {state.placedRoomIds.includes('furn-books') && (
                  <g transform="translate(575, 130)">
                    <rect x="0" y="0" width="145" height="190" rx="8" fill="#7C3AED" stroke="#4C1D95" strokeWidth="4" />
                    <rect x="12" y="18" width="121" height="46" rx="4" fill="#4C1D95" />
                    <rect x="12" y="80" width="121" height="46" rx="4" fill="#4C1D95" />
                    <rect x="18" y="28" width="18" height="36" fill="#FDE047" />
                    <rect x="40" y="22" width="16" height="42" fill="#38BDF8" />
                    <rect x="60" y="30" width="22" height="34" fill="#FDA4AF" />
                    <rect x="24" y="88" width="20" height="38" fill="#6EE7B7" />
                    <rect x="48" y="92" width="22" height="34" fill="#FDBA74" />
                  </g>
                )}

                {/* Optional Rug */}
                {state.placedRoomIds.includes('furn-rug') && (
                  <g>
                    <ellipse cx="400" cy="390" rx="220" ry="38" fill="#3B82F6" />
                    <ellipse cx="400" cy="390" rx="185" ry="28" fill="#60A5FA" />
                    <ellipse cx="400" cy="390" rx="135" ry="18" fill="#FDE047" opacity="0.8" />
                  </g>
                )}

                {/* Optional Sunny Fern */}
                {state.placedRoomIds.includes('furn-plant') && (
                  <g transform="translate(95, 255)">
                    <path d="M 38 68 Q 5 35 28 8 Q 48 35 38 68 Z" fill="#16A34A" />
                    <path d="M 38 68 Q 72 30 52 5 Q 32 32 38 68 Z" fill="#22C55E" />
                    <path d="M 16 66 L 60 66 L 52 108 L 24 108 Z" fill="#C2410C" stroke="#7C2D12" strokeWidth="3" />
                  </g>
                )}

                {/* Optional Desk Lamp */}
                {state.placedRoomIds.includes('furn-lamp') && (
                  <g transform="translate(225, 250)">
                    <ellipse cx="30" cy="95" rx="24" ry="8" fill="#78350F" />
                    <rect x="26" y="34" width="8" height="60" fill="#B45309" />
                    <path d="M 4 38 L 56 38 L 44 4 L 16 4 Z" fill="#F59E0B" stroke="#92400E" strokeWidth="3" />
                  </g>
                )}

                {/* Optional Echo Globe */}
                {state.placedRoomIds.includes('furn-globe') && (
                  <g transform="translate(515, 275)">
                    <circle cx="28" cy="24" r="22" fill="#14B8A6" stroke="#0F766E" strokeWidth="3" />
                    <path d="M 16 18 Q 28 12 36 26 Q 24 34 18 28 Z" fill="#86EFAC" />
                    <path d="M 28 48 L 28 66 M 12 68 L 44 68" stroke="#78350F" strokeWidth="5" strokeLinecap="round" />
                  </g>
                )}

                {/* Optional Compass Trophy */}
                {state.placedRoomIds.includes('furn-trophy') && (
                  <g transform="translate(655, 275)">
                    <rect x="14" y="42" width="32" height="22" rx="4" fill="#92400E" />
                    <circle cx="30" cy="24" r="18" fill="#FACC15" stroke="#B45309" strokeWidth="3" />
                    <path d="M 30 12 L 35 24 L 30 36 L 25 24 Z" fill="#DC2626" />
                  </g>
                )}
              </svg>

              {/* Chosen Buddy standing proudly in the center of the room */}
              <div className="pointer-events-none absolute bottom-[12%] left-1/2 -translate-x-1/2">
                <BuddyAvatar buddyId={buddyId} accessory={accessory} size="lg" interactive={false} />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {ROOM_FURNITURE.map((item) => {
                const unlocked = item.unlockCheck(state);
                const placed = state.placedRoomIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => toggleRoomItem(item.id)}
                    className={`min-h-[60px] p-3 rounded-2xl border text-left transition-colors ${
                      !unlocked
                        ? 'bg-slate-50 dark:bg-slate-800/40 border-dashed border-slate-300 dark:border-slate-700 text-slate-400 cursor-not-allowed'
                        : placed
                          ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500 text-slate-900 dark:text-white'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold truncate">{item.name}</span>
                      {unlocked ? (
                        placed && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      {unlocked ? (placed ? 'Tap to hide' : 'Tap to place') : item.unlockRule}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Sticker Album */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-7 space-y-4 shadow-sm">
            <h2 className="font-display font-bold text-2xl">Sticker Album</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {STICKER_ALBUM.map((stk) => {
                const earned = stk.unlockCheck(state);
                return (
                  <div
                    key={stk.id}
                    className={`rounded-2xl p-4 text-center border space-y-2 ${
                      earned
                        ? 'bg-amber-50/40 dark:bg-slate-800/70 border-amber-200 dark:border-amber-800/60'
                        : 'bg-slate-50/60 dark:bg-slate-900 border-dashed border-slate-300 dark:border-slate-700 opacity-70'
                    }`}
                  >
                    <div
                      className="w-12 h-12 mx-auto rounded-2xl flex items-center justify-center"
                      style={{
                        backgroundColor: earned ? `${stk.color}18` : '#94a3b822',
                        color: earned ? stk.color : '#64748b',
                      }}
                    >
                      <svg viewBox="0 0 48 48" className="w-8 h-8">
                        {renderStickerGlyph(stk.shape)}
                      </svg>
                    </div>
                    <p className="text-xs font-bold">{stk.title}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {earned ? stk.note : stk.unlockRule}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
