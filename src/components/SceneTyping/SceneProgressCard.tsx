import { useEffect, useRef, useState } from 'react';
import { Award, Bookmark, Download, Film, Play, RotateCcw, Sparkles, Star, TrendingDown, TrendingUp } from 'lucide-react';
import type { SceneAttemptRecord, SceneLevel, SceneProgressCardSummary } from '@/src/types/sceneTyping';
import {
  buildRuleBasedProgressCard,
  extractTopMissedWords,
  isLetterMatch,
  normalizeWordLetters,
} from '@/src/utils/sceneTypingLogic';
import { loadSavedCinemaWords } from './CinemaTicketPoster';

interface SceneProgressCardProps {
  level: SceneLevel;
  attempt: SceneAttemptRecord;
  lastFive: SceneAttemptRecord[];
  weakLineIndices?: number[];
  unlockedNextTitle?: string | null;
  aiSummary?: SceneProgressCardSummary | null;
  onReplay: () => void;
  onReplayWeakLines?: () => void;
  onBackToMap: () => void;
  onNextLevel?: () => void;
}

export function SceneProgressCard({
  level,
  attempt,
  lastFive,
  weakLineIndices = [],
  unlockedNextTitle,
  aiSummary,
  onReplay,
  onReplayWeakLines,
  onBackToMap,
  onNextLevel,
}: SceneProgressCardProps) {
  const cardCopy = aiSummary || buildRuleBasedProgressCard(attempt, lastFive);
  const compliments = cardCopy.compliments && cardCopy.compliments.length > 0 ? cardCopy.compliments : [cardCopy.compliment];
  const weaknesses = cardCopy.weaknesses && cardCopy.weaknesses.length > 0 ? cardCopy.weaknesses : [cardCopy.weakness];
  const tips = cardCopy.tips && cardCopy.tips.length > 0 ? cardCopy.tips : [cardCopy.tip];

  const topMissed = extractTopMissedWords(attempt.missedWords, 8);
  const savedWords = loadSavedCinemaWords().slice(0, 8);
  const prevAvg =
    lastFive.length > 0
      ? Math.round(lastFive.reduce((s, a) => s + a.accuracy, 0) / lastFive.length)
      : null;
  const delta = prevAvg !== null ? attempt.accuracy - prevAvg : null;

  // 30-second quick drill state for missed words
  const [drillActive, setDrillActive] = useState(false);
  const [drillSecLeft, setDrillSecLeft] = useState(30);
  const [drillIdx, setDrillIdx] = useState(0);
  const [drillTyped, setDrillTyped] = useState('');
  const [drillCleared, setDrillCleared] = useState(0);
  const [drillShake, setDrillShake] = useState(false);
  const drillInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!drillActive) return;
    drillInputRef.current?.focus();
    const timer = window.setInterval(() => {
      setDrillSecLeft((prev) => {
        if (prev <= 1) {
          setDrillActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [drillActive]);

  const currentDrillWord = topMissed.length > 0 ? topMissed[drillIdx % topMissed.length] : '';

  function startDrill() {
    if (topMissed.length === 0) return;
    setDrillIdx(0);
    setDrillTyped('');
    setDrillCleared(0);
    setDrillSecLeft(30);
    setDrillActive(true);
    window.setTimeout(() => drillInputRef.current?.focus(), 60);
  }

  function handleDrillKey(val: string) {
    const cleanTarget = normalizeWordLetters(currentDrillWord);
    const nextChar = val.slice(-1);
    if (!nextChar || !cleanTarget) return;
    const expectedChar = cleanTarget[drillTyped.length];
    if (!expectedChar) return;
    if (isLetterMatch(nextChar, expectedChar)) {
      const updated = drillTyped + expectedChar;
      if (updated.length >= cleanTarget.length) {
        setDrillCleared((c) => c + 1);
        setDrillTyped('');
        setDrillIdx((i) => i + 1);
      } else {
        setDrillTyped(updated);
      }
    } else {
      setDrillShake(true);
      window.setTimeout(() => setDrillShake(false), 260);
    }
  }

  function exportCardPng() {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 680;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1080, 680);
    grad.addColorStop(0, '#090D16');
    grad.addColorStop(1, '#1A1120');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 680);

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, 1024, 624);

    ctx.fillStyle = '#FBBF24';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`HILO CINEMA · END CREDITS · ${(attempt.mode || 'easy').toUpperCase()}`, 64, 82);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 38px system-ui, sans-serif';
    ctx.fillText(level.title.slice(0, 38), 64, 138);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText(cardCopy.headline, 64, 178);

    const stats = [
      ['ACCURACY', `${attempt.accuracy}%`],
      ['SPEED', `${attempt.wpm || 0} WPM`],
      ['STARS', `${'★'.repeat(attempt.stars)}${'☆'.repeat(3 - attempt.stars)}`],
      ['XP EARNED', `+${attempt.xpEarned}`],
    ];
    stats.forEach(([label, value], i) => {
      const x = 64 + i * 245;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(x, 214, 220, 112);
      ctx.fillStyle = '#94A3B8';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText(label, x + 20, 248);
      ctx.fillStyle = i === 2 ? '#FBBF24' : '#FFFFFF';
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.fillText(value, x + 20, 300);
    });

    const wrapLine = (text: string, y: number, color: string, prefix: string) => {
      ctx.fillStyle = color;
      ctx.font = '19px system-ui, sans-serif';
      ctx.fillText(`${prefix} ${text}`.slice(0, 92), 64, y);
    };
    let y = 378;
    compliments.slice(0, 2).forEach((c) => { wrapLine(c, y, '#99F6E4', '✓'); y += 34; });
    weaknesses.slice(0, 2).forEach((w) => { wrapLine(w, y, '#FDE68A', '•'); y += 34; });
    tips.slice(0, 3).forEach((t) => { wrapLine(t, y, '#BAE6FD', '→'); y += 34; });

    ctx.fillStyle = '#64748B';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(new Date(attempt.completedAt).toLocaleDateString(), 64, 622);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `hilo-cinema-credits-${level.slug}.png`;
    a.click();
  }

  const compareSeries = [...lastFive.slice(0, 5).reverse(), attempt];
  const modeLabel = attempt.mode === 'expert' ? 'Challenge' : 'Cinema';

  return (
    <div className="max-w-3xl mx-auto">
      <div className="rounded-3xl bg-gradient-to-b from-[#0E1320] via-[#13192B] to-[#0B0F1A] border border-amber-400/30 p-6 sm:p-8 text-slate-100 shadow-2xl">
        {/* Cinema End Credits Header */}
        <div className="text-center border-b border-amber-400/20 pb-5 space-y-2">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.26em] text-amber-400">
            <Film className="w-3.5 h-3.5" />
            End Credits · {modeLabel}
          </p>
          <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-white">
            {cardCopy.headline}
          </h2>
          <p className="text-sm text-slate-300">{level.title}</p>

          <div className="flex items-center justify-center gap-2 pt-1" aria-label={`${attempt.stars} out of 3 stars`}>
            {[1, 2, 3].map((n) => (
              <Star
                key={n}
                style={{ animationDelay: `${(n - 1) * 180}ms` }}
                className={`w-10 h-10 opacity-0 animate-star-pop ${
                  n <= attempt.stars
                    ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.45)]'
                    : 'text-slate-700'
                }`}
              />
            ))}
          </div>
          {attempt.accuracy < (level.unlockThreshold || 70) && (
            <p className="text-xs font-semibold text-amber-300 bg-amber-500/15 border border-amber-400/35 rounded-xl px-3 py-1.5 inline-block mt-2">
              Reach {level.unlockThreshold || 70}% accuracy across the scene to unlock the next level.
            </p>
          )}
        </div>

        {/* Credits Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-6">
          <div className="rounded-2xl bg-white/5 p-4 border border-white/10 text-center">
            <p className="text-[10px] uppercase tracking-widest text-slate-400">Accuracy</p>
            <p className="mt-1 text-3xl font-mono-num font-extrabold text-teal-300">{attempt.accuracy}%</p>
            {delta !== null && (
              <p className={`mt-1 flex items-center justify-center gap-1 text-[11px] font-semibold ${delta >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {delta >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {delta >= 0 ? `+${delta}` : delta} vs last {lastFive.length}
              </p>
            )}
          </div>
          <div className="rounded-2xl bg-white/5 p-4 border border-white/10 text-center">
            <p className="text-[10px] uppercase tracking-widest text-slate-400">Speed</p>
            <p className="mt-1 text-3xl font-mono-num font-extrabold text-white">{attempt.wpm || 0}</p>
            <p className="mt-1 text-[11px] text-slate-400">WPM</p>
          </div>
          <div className="rounded-2xl bg-white/5 p-4 border border-white/10 text-center">
            <p className="text-[10px] uppercase tracking-widest text-slate-400">Score</p>
            <p className="mt-1 text-3xl font-mono-num font-extrabold text-amber-300">{attempt.score}</p>
            <p className="mt-1 text-[11px] text-teal-300 font-semibold">+{attempt.xpEarned} XP</p>
          </div>
          <div className="rounded-2xl bg-white/5 p-4 border border-white/10 text-center">
            <p className="text-[10px] uppercase tracking-widest text-slate-400">Best Combo</p>
            <p className="mt-1 text-3xl font-mono-num font-extrabold text-white">{attempt.maxCombo}×</p>
            <p className="mt-1 text-[11px] text-slate-400">{attempt.wrongChars} slips</p>
          </div>
        </div>

        {/* Credits Highlights */}
        <div className="space-y-3 text-sm leading-relaxed">
          <div className="rounded-2xl bg-teal-500/10 border border-teal-400/20 px-4 py-3 text-teal-100">
            <p className="font-bold text-teal-300 text-[11px] uppercase tracking-widest mb-1">Scene Highlights</p>
            <ul className="space-y-1">
              {compliments.slice(0, 2).map((item, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-teal-300 font-bold">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-amber-500/10 border border-amber-400/20 px-4 py-3 text-amber-100">
            <p className="font-bold text-amber-300 text-[11px] uppercase tracking-widest mb-1">Next Time</p>
            <ul className="space-y-1">
              {weaknesses.slice(0, 2).map((item, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-amber-300 font-bold">•</span>
                  <span>{item}</span>
                </li>
              ))}
              {tips.slice(0, 2).map((item, i) => (
                <li key={`t-${i}`} className="flex gap-2 text-slate-200">
                  <span className="text-sky-300 font-bold">→</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Saved Vocabulary Review */}
        {savedWords.length > 0 && (
          <div className="mt-5 rounded-2xl bg-white/5 border border-white/10 p-4">
            <p className="text-xs font-bold uppercase tracking-widest text-amber-300 flex items-center gap-1.5 mb-2">
              <Bookmark className="w-3.5 h-3.5" />
              Saved Words ({savedWords.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {savedWords.map((sw) => (
                <span
                  key={sw.word}
                  title={`${sw.meaning} — ${sw.tamil}`}
                  className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-white/10 text-xs text-slate-100"
                >
                  <strong className="text-amber-300">{sw.word}</strong> · <span className="text-teal-300">{sw.tamil}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Recent Accuracy Bars */}
        {compareSeries.length >= 2 && (
          <div className="mt-6 pt-5 border-t border-white/10">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 mb-3">
              Recent Accuracy
            </p>
            <div className="flex items-end gap-2 h-24">
              {compareSeries.map((item, i) => {
                const isLatest = i === compareSeries.length - 1;
                return (
                  <div key={`${item.id}-${i}`} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-[11px] font-bold text-slate-300">{item.accuracy}%</span>
                    <div
                      className={`w-full rounded-t-lg transition-all ${
                        isLatest ? 'bg-amber-400' : 'bg-slate-700'
                      }`}
                      style={{ height: `${Math.max(10, Math.round((item.accuracy / 100) * 68))}px` }}
                    />
                    <span className="text-[10px] text-slate-400">{isLatest ? 'Now' : `#${i + 1}`}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Missed Words & 30s Drill */}
        {topMissed.length > 0 && (
          <div className="mt-6 rounded-2xl bg-white/5 border border-white/10 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold flex items-center gap-1.5 text-white">
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  Missed Words &amp; 30s Drill
                </p>
                <p className="text-xs text-slate-300 mt-0.5">
                  Missed: {topMissed.slice(0, 8).join(', ')}
                </p>
              </div>
              {!drillActive ? (
                <button
                  type="button"
                  onClick={startDrill}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-slate-950" />
                  {drillCleared > 0 ? `Drill Again (${drillCleared})` : 'Start 30s Drill'}
                </button>
              ) : (
                <span className="text-sm font-mono font-bold text-amber-300">
                  {drillSecLeft}s · {drillCleared} cleared
                </span>
              )}
            </div>

            {drillActive && currentDrillWord && (
              <div className={`mt-4 flex flex-col items-center gap-3 ${drillShake ? 'animate-[shake_0.28s_ease-in-out]' : ''}`}>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {normalizeWordLetters(currentDrillWord)
                    .split('')
                    .map((ch, i) => (
                      <span
                        key={`${drillIdx}-${i}`}
                        className={`w-9 h-10 rounded-lg border-2 flex items-center justify-center font-mono text-lg font-bold uppercase ${
                          i < drillTyped.length
                            ? 'border-teal-400 bg-teal-400/20 text-teal-200'
                            : drillShake && i === drillTyped.length
                              ? 'border-rose-400 bg-rose-400/20 text-rose-200'
                              : i === drillTyped.length
                                ? 'border-amber-400 bg-amber-400/10 text-slate-300'
                                : 'border-slate-700 text-slate-500'
                        }`}
                      >
                        {i < drillTyped.length ? drillTyped[i] : ch}
                      </span>
                    ))}
                </div>
                <input
                  ref={drillInputRef}
                  type="text"
                  value=""
                  onChange={(e) => handleDrillKey(e.target.value)}
                  placeholder="Type the letters here..."
                  aria-label="Type missed drill word"
                  className="w-56 text-center rounded-xl bg-slate-900 border border-slate-700 text-white px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
                />
              </div>
            )}
          </div>
        )}

        {unlockedNextTitle && (
          <div className="mt-5 rounded-2xl bg-teal-500/15 border border-teal-400/40 px-4 py-3 flex items-center gap-2.5 text-teal-200 text-sm font-semibold">
            <Award className="w-5 h-5 text-teal-300 shrink-0" />
            Next ticket unlocked: {unlockedNextTitle}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {onReplayWeakLines && weakLineIndices.length > 0 && (
              <button
                type="button"
                onClick={onReplayWeakLines}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Practise weak lines ({weakLineIndices.length})
              </button>
            )}
            <button
              type="button"
              onClick={exportCardPng}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Save credits
            </button>
            <button
              type="button"
              onClick={onReplay}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Watch again
            </button>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onBackToMap}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-semibold cursor-pointer"
            >
              Tickets
            </button>
            {onNextLevel ? (
              <button
                type="button"
                onClick={onNextLevel}
                className="px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm font-extrabold cursor-pointer"
              >
                Next level →
              </button>
            ) : (
              <button
                type="button"
                onClick={onReplay}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-extrabold cursor-pointer"
              >
                Try again for {level.unlockThreshold || 70}%
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
