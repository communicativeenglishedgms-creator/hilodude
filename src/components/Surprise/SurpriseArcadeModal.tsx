import { useMemo, useState } from 'react';
import { BookOpen, Gift, Info, Mic, MicOff, Shield, Sparkles, Swords, X, Zap } from 'lucide-react';
import {
  BOSS_PROMPTS,
  DEBATE_TOPICS,
  MYSTERY_RARITY_ODDS,
  MYSTERY_REWARDS,
  STORY_CARDS,
  TONGUE_TWISTERS,
  type MysteryReward,
  type StoryCard,
} from '@/src/constants/surpriseBanks';
import { SpeechService } from '@/src/services/SpeechService';
import { UiSoundService } from '@/src/services/UiSoundService';
import { useAppStore } from '@/src/store/useAppStore';
import { todayISO } from '@/src/utils/helpers';
import { addStreakFreeze, markSurpriseQuestDone } from '@/src/components/Eagerness/TodaysMissionCard';

export type ArcadeTab = 'box' | 'twister' | 'story' | 'boss' | 'duel';

const KEYS = {
  box: 'hilodude_mystery_box_v3',
  twisters: 'hilodude_twister_scores_v3',
  stories: 'hilodude_stories_v3',
  boss: 'hilodude_boss_runs_v3',
  duels: 'hilodude_duels_v3',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore
  }
  return fallback;
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

function scoreTwister(target: string, spoken: string) {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean);
  const tWords = norm(target);
  const sWords = norm(spoken);
  const missed: string[] = [];
  let hits = 0;
  for (const tw of tWords) {
    if (sWords.includes(tw)) hits += 1;
    else missed.push(tw);
  }
  const accuracy = tWords.length ? Math.round((hits / tWords.length) * 100) : 0;
  const stars = accuracy >= 88 ? 3 : accuracy >= 65 ? 2 : accuracy >= 35 ? 1 : 0;
  return { accuracy, stars, missed };
}

interface SurpriseArcadeModalProps {
  initialTab?: ArcadeTab;
  onClose: () => void;
}

export default function SurpriseArcadeModal({ initialTab = 'box', onClose }: SurpriseArcadeModalProps) {
  const { user, pushToast } = useAppStore();
  const level = user?.level || 'school';
  const today = todayISO();

  const [tab, setTab] = useState<ArcadeTab>(initialTab);

  // F1 Mystery Box
  const [boxData, setBoxData] = useState<{ lastFreeDate: string; inventory: MysteryReward[] }>(() =>
    readJson(KEYS.box, { lastFreeDate: '', inventory: [] })
  );
  const [showOdds, setShowOdds] = useState(false);
  const [openedReward, setOpenedReward] = useState<MysteryReward | null>(null);

  // F2 Tongue Twister Arena
  const twisters = useMemo(() => TONGUE_TWISTERS.filter((t) => t.level === level), [level]);
  const [ttIdx, setTtIdx] = useState(0);
  const [ttInput, setTtInput] = useState('');
  const [ttResult, setTtResult] = useState<ReturnType<typeof scoreTwister> | null>(null);
  const [ttBest, setTtBest] = useState<Record<string, number>>(() => readJson(KEYS.twisters, {}));
  const [listening, setListening] = useState(false);

  // F3 Story Spinner
  const [storyCards, setStoryCards] = useState<StoryCard[]>(() => STORY_CARDS.slice(0, 3));
  const [storyText, setStoryText] = useState('');
  const [stories, setStories] = useState<Array<{ id: string; words: string[]; text: string; date: string; usedCount: number }>>(() =>
    readJson(KEYS.stories, [])
  );

  // F4 Weekly Boss Interview
  const boss = BOSS_PROMPTS[level];
  const [bossStep, setBossStep] = useState(0);
  const [skepticism, setSkepticism] = useState(100);
  const [bossReply, setBossReply] = useState('');
  const [bossRuns, setBossRuns] = useState<number>(() => readJson(KEYS.boss, 0));

  // F5 Buddy Duel (Debate Dash)
  const [duelIdx, setDuelIdx] = useState(() => Math.floor(Math.random() * DEBATE_TOPICS.length));
  const [duelSide, setDuelSide] = useState<'for' | 'against'>('for');
  const [duelArg, setDuelArg] = useState('');
  const [duelFeedback, setDuelFeedback] = useState<{ score: number; buddyReply: string; breakdown: string } | null>(null);
  const [duelStreak, setDuelStreak] = useState<number>(() => readJson(KEYS.duels, 0));

  function toggleMic(setter: (v: string) => void) {
    if (listening) {
      SpeechService.stopListening();
      setListening(false);
      return;
    }
    const ok = SpeechService.startListening({
      onTranscript: (finalText, interim) => setter((finalText + (interim ? ' ' + interim : '')).trim()),
      onError: () => setListening(false),
      onEnd: () => setListening(false),
    });
    if (ok) setListening(true);
    else pushToast('Mic unavailable — type your answer instead!', 'info');
  }

  function handleOpenBox() {
    if (boxData.lastFreeDate === today) {
      pushToast('Today’s free box is already opened! Come back tomorrow for another.', 'info');
      return;
    }
    const roll = Math.random() * 100;
    const rarity: MysteryReward['rarity'] =
      roll < 3 ? 'legendary' : roll < 15 ? 'epic' : roll < 45 ? 'rare' : 'common';
    const pool = MYSTERY_REWARDS.filter((r) => r.rarity === rarity);
    const reward = pool[Math.floor(Math.random() * pool.length)] || MYSTERY_REWARDS[0];
    if (reward.type === 'freeze') addStreakFreeze(1);
    const next = { lastFreeDate: today, inventory: [reward, ...boxData.inventory].slice(0, 20) };
    setBoxData(next);
    setOpenedReward(reward);
    writeJson(KEYS.box, next);
    markSurpriseQuestDone();
    UiSoundService.play('celebrate');
    pushToast(`Unboxed: ${reward.label}!`, 'success');
  }

  function handleCheckTwister() {
    const active = twisters[ttIdx % twisters.length];
    const res = scoreTwister(active.text, ttInput);
    setTtResult(res);
    const nextBest = { ...ttBest, [active.id]: Math.max(ttBest[active.id] || 0, res.accuracy) };
    setTtBest(nextBest);
    writeJson(KEYS.twisters, nextBest);
    markSurpriseQuestDone();
    UiSoundService.play(res.stars >= 2 ? 'chime' : 'pop');
  }

  function spinStoryCards() {
    const copy = [...STORY_CARDS].sort(() => Math.random() - 0.5);
    setStoryCards(copy.slice(0, 3));
    setStoryText('');
    UiSoundService.play('flip');
  }

  function saveStory() {
    const text = storyText.trim();
    if (!text) return;
    const lower = text.toLowerCase();
    const usedCount = storyCards.filter((c) => lower.includes(c.word.toLowerCase())).length;
    const entry = {
      id: `st_${Date.now()}`,
      words: storyCards.map((c) => c.word),
      text,
      date: today,
      usedCount,
    };
    const next = [entry, ...stories].slice(0, 12);
    setStories(next);
    writeJson(KEYS.stories, next);
    setStoryText('');
    markSurpriseQuestDone();
    UiSoundService.play('celebrate');
    pushToast(`Story saved! Used ${usedCount}/3 spinner words.`, 'success');
  }

  function submitBossReply() {
    const words = bossReply.trim().split(/\s+/).filter(Boolean);
    if (words.length < 3) {
      pushToast('Give a slightly longer answer to sway the boss!', 'info');
      return;
    }
    const hasReason = /\b(because|since|example|for instance|learned|helped|changed|plan)\b/i.test(bossReply);
    const drain = Math.min(45, 22 + Math.min(18, words.length) + (hasReason ? 10 : 0));
    const nextSkep = Math.max(0, skepticism - drain);
    setSkepticism(nextSkep);
    setBossReply('');
    markSurpriseQuestDone();
    if (nextSkep === 0 || bossStep >= boss.prompts.length - 1) {
      const nextRuns = bossRuns + 1;
      setBossRuns(nextRuns);
      writeJson(KEYS.boss, nextRuns);
      UiSoundService.play('celebrate');
      pushToast(nextSkep === 0 ? `Victory! You convinced ${boss.bossName}!` : 'Boss run finished! Great effort.', 'success');
    } else {
      setBossStep((s) => s + 1);
      UiSoundService.play('chime');
    }
  }

  function submitDuel() {
    const words = duelArg.trim().split(/\s+/).filter(Boolean);
    if (words.length < 4) {
      pushToast('Share at least one short reason for your side!', 'info');
      return;
    }
    const hasReason = /\b(because|reason|therefore|so|helps)\b/i.test(duelArg);
    const hasExample = /\b(example|like|when|once|for instance)\b/i.test(duelArg);
    const isPolite = /\b(i think|in my view|respect|agree|however|believe|maybe)\b/i.test(duelArg);
    const score = Math.min(100, 48 + Math.min(20, words.length) + (hasReason ? 14 : 0) + (hasExample ? 10 : 0) + (isPolite ? 8 : 0));
    const won = score >= 68;
    const nextStreak = won ? duelStreak + 1 : 0;
    setDuelStreak(nextStreak);
    writeJson(KEYS.duels, nextStreak);
    setDuelFeedback({
      score,
      breakdown: `Reason: ${hasReason ? 'Yes' : 'Add "because"'} · Example: ${hasExample ? 'Yes' : 'Add one'} · Politeness: ${isPolite ? 'Great' : 'Try "I believe"'}`,
      buddyReply:
        duelSide === 'for'
          ? 'Interesting point! On the other hand, some people worry about fairness and balance. Can you handle that concern?'
          : 'Fair argument! Still, many students feel the opposite side builds good habits. Nice respectful debate!',
    });
    markSurpriseQuestDone();
    UiSoundService.play(won ? 'celebrate' : 'pop');
  }

  const tabs: Array<{ id: ArcadeTab; label: string; icon: typeof Gift }> = [
    { id: 'box', label: 'Mystery Box', icon: Gift },
    { id: 'twister', label: 'Twisters', icon: Zap },
    { id: 'story', label: 'Story Spinner', icon: BookOpen },
    { id: 'boss', label: 'Weekly Boss', icon: Shield },
    { id: 'duel', label: 'Buddy Duel', icon: Swords },
  ];

  const activeTwister = twisters[ttIdx % twisters.length];
  const bossLockedHint = (user?.levelNumber || 1) < 5;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="pop-card bg-white dark:bg-slate-900 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            <h2 className="font-display font-bold text-xl">Surprise Arcade</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close Surprise Arcade" className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab strip */}
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex gap-1.5 overflow-x-auto">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors ${
                tab === id
                  ? 'bg-violet-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {tab === 'box' && (
            <div className="text-center space-y-4">
              <div className="flex justify-center items-center gap-2">
                <h3 className="font-display font-bold text-2xl">Daily Mystery Box</h3>
                <button
                  type="button"
                  onClick={() => setShowOdds((v) => !v)}
                  aria-label="Show rarity odds"
                  className="p-1 rounded-full border border-slate-300 dark:border-slate-700 text-slate-500"
                >
                  <Info className="w-4 h-4" />
                </button>
              </div>
              {showOdds && (
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3 text-xs flex flex-wrap justify-center gap-3 border border-slate-200 dark:border-slate-700">
                  {MYSTERY_RARITY_ODDS.map((o) => (
                    <span key={o.rarity} className={`font-bold capitalize ${o.color}`}>
                      {o.rarity}: {o.chance}
                    </span>
                  ))}
                  <span className="text-slate-500">100% free · Zero spending</span>
                </div>
              )}
              <div className="py-4">
                <div className="w-28 h-28 mx-auto rounded-3xl bg-gradient-to-br from-amber-300 via-orange-400 to-rose-400 border-2 border-slate-900 shadow-[5px_5px_0_#0f172a] flex items-center justify-center">
                  <Gift className="w-14 h-14 text-slate-950" />
                </div>
              </div>
              {openedReward ? (
                <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-400 p-4">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    {openedReward.rarity} reward!
                  </p>
                  <p className="font-display font-bold text-2xl mt-1">{openedReward.label}</p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenBox}
                  className="pop-btn px-7 py-3.5 rounded-2xl bg-amber-400 text-slate-950 font-extrabold text-base"
                >
                  {boxData.lastFreeDate === today ? 'Already Opened Today' : 'Unbox Free Gift'}
                </button>
              )}
              {boxData.inventory.length > 0 && (
                <div className="text-left space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-extrabold uppercase text-slate-500">Your Unlocked Rewards ({boxData.inventory.length})</p>
                  <div className="flex flex-wrap gap-2">
                    {boxData.inventory.slice(0, 6).map((item, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-full bg-violet-50 dark:bg-violet-950/50 text-violet-800 dark:text-violet-200 text-xs font-bold">
                        {item.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'twister' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold uppercase text-teal-600">
                  {level} Twister #{(ttIdx % twisters.length) + 1} / {twisters.length}
                </p>
                <span className="text-xs font-bold text-slate-500">Best: {ttBest[activeTwister.id] || 0}%</span>
              </div>
              <div className="rounded-2xl bg-teal-50 dark:bg-teal-950/40 border-2 border-teal-300 dark:border-teal-700 p-5 text-center space-y-2">
                <p className="font-display font-bold text-2xl leading-snug">{activeTwister.text}</p>
                <p className="text-xs text-teal-800 dark:text-teal-300">Tip: {activeTwister.tip}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => toggleMic(setTtInput)}
                  className={`p-3 rounded-2xl border-2 shrink-0 ${listening ? 'bg-rose-500 text-white' : 'bg-indigo-600 text-white border-slate-900'}`}
                >
                  {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
                <input
                  value={ttInput}
                  onChange={(e) => setTtInput(e.target.value)}
                  placeholder="Speak with mic or type what you said..."
                  className="flex-1 px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={handleCheckTwister} className="pop-btn px-5 py-2.5 rounded-2xl bg-teal-600 text-white font-bold text-sm">
                  Score My Speed
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTtIdx((i) => i + 1);
                    setTtInput('');
                    setTtResult(null);
                  }}
                  className="px-4 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 text-sm font-bold"
                >
                  Next Twister
                </button>
              </div>
              {ttResult && (
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4 space-y-1 text-sm border border-slate-200 dark:border-slate-700">
                  <p className="font-display font-bold text-xl">
                    {ttResult.accuracy}% · {'⭐'.repeat(ttResult.stars)}{'☆'.repeat(3 - ttResult.stars)}
                  </p>
                  {ttResult.missed.length > 0 ? (
                    <p className="text-xs text-rose-600 dark:text-rose-400">Missed words: {ttResult.missed.join(', ')}</p>
                  ) : (
                    <p className="text-xs text-emerald-600 font-bold">Flawless tongue twister!</p>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'story' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-xl">Story Spinner (45s)</h3>
                <button type="button" onClick={spinStoryCards} className="pop-btn px-4 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs">
                  Spin 3 Cards
                </button>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {storyCards.map((c) => (
                  <div
                    key={c.word}
                    className="rounded-2xl border-2 border-slate-900 p-4 text-center shadow-[3px_3px_0_#0f172a]"
                    style={{ backgroundColor: `${c.color}30` }}
                  >
                    <div className="text-3xl">{c.emoji}</div>
                    <p className="font-display font-bold text-base mt-1 capitalize">{c.word}</p>
                  </div>
                ))}
              </div>
              <textarea
                rows={4}
                value={storyText}
                onChange={(e) => setStoryText(e.target.value)}
                placeholder="Tell a fun short story using all 3 picture words..."
                className="w-full p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm"
              />
              <div className="flex gap-2">
                <button type="button" onClick={() => toggleMic(setStoryText)} className="px-4 py-2.5 rounded-2xl bg-indigo-600 text-white font-bold text-sm">
                  {listening ? 'Stop Mic' : 'Speak Story'}
                </button>
                <button type="button" onClick={saveStory} className="pop-btn px-5 py-2.5 rounded-2xl bg-emerald-600 text-white font-bold text-sm">
                  Save to My Stories
                </button>
              </div>
              {stories.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <p className="text-xs font-extrabold uppercase text-slate-500">My Stories ({stories.length})</p>
                  {stories.slice(0, 3).map((st) => (
                    <div key={st.id} className="rounded-2xl p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
                      <p className="font-bold text-violet-700 dark:text-violet-300">{st.words.join(' · ')} ({st.usedCount}/3 used)</p>
                      <p className="text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">{st.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'boss' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold uppercase text-rose-600">{boss.title}</p>
                  <h3 className="font-display font-bold text-2xl">{boss.bossName}</h3>
                </div>
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-100 text-amber-900">
                  {bossLockedHint ? 'Preview Mode (Lv 5+ full)' : `Wins: ${bossRuns}`}
                </span>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>Skepticism Bar</span>
                  <span>{skepticism}%</span>
                </div>
                <div className="h-4 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden border border-slate-900/30">
                  <div className="h-full bg-gradient-to-r from-rose-500 to-amber-500 transition-all duration-500" style={{ width: `${skepticism}%` }} />
                </div>
              </div>
              <div className="rounded-2xl bg-slate-900 text-white p-5 text-sm leading-relaxed">
                <p className="text-[11px] font-bold uppercase text-amber-300 mb-1">
                  Round {bossStep + 1} / {boss.prompts.length}
                </p>
                {boss.prompts[bossStep]}
              </div>
              <textarea
                rows={3}
                value={bossReply}
                onChange={(e) => setBossReply(e.target.value)}
                placeholder="Use a specific example and clear reason to drain the skepticism bar..."
                className="w-full p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm"
              />
              <div className="flex gap-2">
                <button type="button" onClick={submitBossReply} className="pop-btn px-5 py-2.5 rounded-2xl bg-rose-600 text-white font-extrabold text-sm">
                  Deliver Answer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBossStep(0);
                    setSkepticism(100);
                    setBossReply('');
                  }}
                  className="px-4 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 text-sm font-bold"
                >
                  Restart
                </button>
              </div>
            </div>
          )}

          {tab === 'duel' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold uppercase text-orange-600">Debate Dash (90s)</p>
                <span className="text-xs font-bold text-slate-500">Duel Streak: {duelStreak}</span>
              </div>
              <div className="rounded-2xl bg-orange-50 dark:bg-orange-950/35 border-2 border-orange-300 dark:border-orange-700 p-4 space-y-2">
                <p className="font-display font-bold text-xl">{DEBATE_TOPICS[duelIdx % DEBATE_TOPICS.length]}</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDuelSide('for')}
                    className={`px-3 py-1 rounded-xl text-xs font-bold border ${duelSide === 'for' ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-white dark:bg-slate-800 border-slate-300'}`}
                  >
                    I Agree
                  </button>
                  <button
                    type="button"
                    onClick={() => setDuelSide('against')}
                    className={`px-3 py-1 rounded-xl text-xs font-bold border ${duelSide === 'against' ? 'bg-rose-600 text-white border-rose-700' : 'bg-white dark:bg-slate-800 border-slate-300'}`}
                  >
                    I Disagree
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDuelIdx((i) => i + 1);
                      setDuelFeedback(null);
                      setDuelArg('');
                    }}
                    className="ml-auto text-xs font-bold underline text-orange-700 dark:text-orange-300"
                  >
                    New Topic
                  </button>
                </div>
              </div>
              <textarea
                rows={3}
                value={duelArg}
                onChange={(e) => setDuelArg(e.target.value)}
                placeholder="State your view politely with a reason and example..."
                className="w-full p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm"
              />
              <button type="button" onClick={submitDuel} className="pop-btn px-5 py-2.5 rounded-2xl bg-orange-500 text-white font-extrabold text-sm">
                Challenge Buddy
              </button>
              {duelFeedback && (
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4 space-y-1.5 border border-slate-200 dark:border-slate-700 text-sm">
                  <p className="font-display font-bold text-lg">Score: {duelFeedback.score}/100</p>
                  <p className="text-xs font-semibold text-teal-700 dark:text-teal-300">{duelFeedback.breakdown}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">Buddy says: “{duelFeedback.buddyReply}”</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
