import { useEffect, useRef, useState } from 'react';
import { Award, Download, Play, RotateCcw, Sparkles, Star, TrendingDown, TrendingUp } from 'lucide-react';
import type { SceneAttemptRecord, SceneLevel, SceneProgressCardSummary } from '@/src/types/sceneTyping';
import {
  buildRuleBasedProgressCard,
  extractTopMissedWords,
  isLetterMatch,
  normalizeWordLetters,
} from '@/src/utils/sceneTypingLogic';

interface SceneProgressCardProps {
  level: SceneLevel;
  attempt: SceneAttemptRecord;
  lastFive: SceneAttemptRecord[];
  unlockedNextTitle?: string | null;
  aiSummary?: SceneProgressCardSummary | null;
  onReplay: () => void;
  onBackToMap: () => void;
  onNextLevel?: () => void;
}

export function SceneProgressCard({
  level,
  attempt,
  lastFive,
  unlockedNextTitle,
  aiSummary,
  onReplay,
  onBackToMap,
  onNextLevel,
}: SceneProgressCardProps) {
  const cardCopy = aiSummary || buildRuleBasedProgressCard(attempt, lastFive);
  const compliments = cardCopy.compliments && cardCopy.compliments.length > 0 ? cardCopy.compliments : [cardCopy.compliment];
  const weaknesses = cardCopy.weaknesses && cardCopy.weaknesses.length > 0 ? cardCopy.weaknesses : [cardCopy.weakness];
  const tips = cardCopy.tips && cardCopy.tips.length > 0 ? cardCopy.tips : [cardCopy.tip];

  const topMissed = extractTopMissedWords(attempt.missedWords, 8);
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
    grad.addColorStop(0, '#0F172A');
    grad.addColorStop(1, '#111827');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 680);

    ctx.strokeStyle = 'rgba(20, 184, 166, 0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, 1024, 624);

    ctx.fillStyle = '#2DD4BF';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`HILO · SCENE TYPING REPORT · ${(attempt.mode || 'easy').toUpperCase()}`, 64, 82);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 38px system-ui, sans-serif';
    ctx.fillText(level.title.slice(0, 38), 64, 138);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText(cardCopy.headline, 64, 178);

    const stats = [
      ['ACCURACY', `${attempt.accuracy}%`],
      ['WPM', `${attempt.wpm || 0}`],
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
      ctx.font = 'bold 36px system-ui, sans-serif';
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
    a.download = `hilo-scene-typing-${level.slug}.png`;
    a.click();
  }

  const compareSeries = [...lastFive.slice(0, 5).reverse(), attempt];
  const modeLabel = attempt.mode === 'expert' ? 'Expert' : 'Easy';

  return (
    <div className="max-w-3xl mx-auto">
      <div className="rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-white/10 p-6 sm:p-8 text-slate-900 dark:text-slate-100 shadow-xl">
        {/* Big animated praise header + sequential star pop */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-5">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-600 dark:text-teal-400">
              {level.sourceFilm || 'Scene Typing'} · {modeLabel} mode
            </p>
            <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 dark:text-white animate-fade-in">
              {cardCopy.headline}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">{level.title}</p>
          </div>
          <div className="flex items-center gap-1.5" aria-label={`${attempt.stars} out of 3 stars`}>
            {[1, 2, 3].map((n) => (
              <Star
                key={n}
                style={{ animationDelay: `${(n - 1) * 180}ms` }}
                className={`w-9 h-9 opacity-0 animate-star-pop ${
                  n <= attempt.stars
                    ? 'fill-amber-400 text-amber-400 drop-shadow-sm'
                    : 'text-slate-300 dark:text-slate-700'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Real-number metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-6">
          <div className="rounded-2xl bg-slate-50 dark:bg-white/5 p-4 border border-slate-200/80 dark:border-white/10">
            <p className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">Accuracy</p>
            <p className="mt-1 text-3xl font-mono-num font-extrabold text-teal-600 dark:text-teal-400">{attempt.accuracy}%</p>
            {delta !== null && (
              <p className={`mt-1 flex items-center gap-1 text-xs font-semibold ${delta >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                {delta >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                {delta >= 0 ? `+${delta}` : delta} vs last {lastFive.length}
              </p>
            )}
          </div>
          <div className="rounded-2xl bg-slate-50 dark:bg-white/5 p-4 border border-slate-200/80 dark:border-white/10">
            <p className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">WPM</p>
            <p className="mt-1 text-3xl font-mono-num font-extrabold">{attempt.wpm || 0}</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Active typing</p>
          </div>
          <div className="rounded-2xl bg-slate-50 dark:bg-white/5 p-4 border border-slate-200/80 dark:border-white/10">
            <p className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">Score</p>
            <p className="mt-1 text-3xl font-mono-num font-extrabold">{attempt.score}</p>
            <p className="mt-1 text-xs text-teal-600 dark:text-teal-400 font-semibold">+{attempt.xpEarned} XP</p>
          </div>
          <div className="rounded-2xl bg-slate-50 dark:bg-white/5 p-4 border border-slate-200/80 dark:border-white/10">
            <p className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">Best Combo</p>
            <p className="mt-1 text-3xl font-mono-num font-extrabold">{attempt.maxCombo}×</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{attempt.wrongChars} wrong keys</p>
          </div>
        </div>

        {/* 2 Compliments / 2 Weaknesses / 3 Tips */}
        <div className="space-y-3 text-sm leading-relaxed">
          <div className="rounded-2xl bg-teal-50 dark:bg-teal-500/10 border border-teal-200 dark:border-teal-500/20 px-4 py-3 text-teal-900 dark:text-teal-100">
            <p className="font-bold text-teal-700 dark:text-teal-300 text-xs uppercase tracking-wider mb-1.5">What went well</p>
            <ul className="space-y-1">
              {compliments.slice(0, 2).map((item, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-teal-600 dark:text-teal-400 font-bold">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 px-4 py-3 text-amber-900 dark:text-amber-100">
            <p className="font-bold text-amber-700 dark:text-amber-300 text-xs uppercase tracking-wider mb-1.5">Areas to sharpen</p>
            <ul className="space-y-1">
              {weaknesses.slice(0, 2).map((item, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-amber-600 dark:text-amber-400 font-bold">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-sky-50 dark:bg-sky-500/10 border border-sky-200 dark:border-sky-500/20 px-4 py-3 text-sky-900 dark:text-sky-100">
            <p className="font-bold text-sky-700 dark:text-sky-300 text-xs uppercase tracking-wider mb-1.5">3 tips for next run</p>
            <ul className="space-y-1">
              {tips.slice(0, 3).map((item, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-sky-600 dark:text-sky-400 font-bold">{i + 1}.</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Last-5 comparison chart */}
        {compareSeries.length >= 2 && (
          <div className="mt-6 pt-5 border-t border-slate-200 dark:border-white/10">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
              Recent Accuracy
            </p>
            <div className="flex items-end gap-2 h-24">
              {compareSeries.map((item, i) => {
                const isLatest = i === compareSeries.length - 1;
                return (
                  <div key={`${item.id}-${i}`} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">{item.accuracy}%</span>
                    <div
                      className={`w-full rounded-t-lg transition-all ${
                        isLatest ? 'bg-teal-500' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                      style={{ height: `${Math.max(10, Math.round((item.accuracy / 100) * 68))}px` }}
                    />
                    <span className="text-[10px] text-slate-500">{isLatest ? 'Now' : `#${i + 1}`}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 30s Drill from missed words */}
        {topMissed.length > 0 && (
          <div className="mt-6 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  30-Second Missed Words Drill
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Missed: {topMissed.slice(0, 6).join(', ')}
                </p>
              </div>
              {!drillActive ? (
                <button
                  type="button"
                  onClick={startDrill}
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  {drillCleared > 0 ? `Drill Again (${drillCleared})` : 'Start 30s Drill'}
                </button>
              ) : (
                <span className="text-sm font-mono font-bold text-teal-600 dark:text-teal-400">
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
                            ? 'border-teal-500 bg-teal-500/15 text-teal-700 dark:text-teal-200'
                            : drillShake && i === drillTyped.length
                              ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-200'
                              : i === drillTyped.length
                                ? 'border-teal-500 bg-teal-500/5 text-slate-400'
                                : 'border-slate-300 dark:border-slate-700 text-slate-400'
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
                  className="w-56 text-center rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm focus:outline-none focus:border-teal-500"
                />
              </div>
            )}
          </div>
        )}

        {unlockedNextTitle && (
          <div className="mt-5 rounded-2xl bg-teal-50 dark:bg-teal-500/15 border border-teal-200 dark:border-teal-400/40 px-4 py-3 flex items-center gap-2.5 text-teal-800 dark:text-teal-200 text-sm font-semibold">
            <Award className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
            Next level unlocked: {unlockedNextTitle}
          </div>
        )}

        {/* Action buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={exportCardPng}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Save image
            </button>
            <button
              type="button"
              onClick={onReplay}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Replay
            </button>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onBackToMap}
              className="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 text-sm font-semibold cursor-pointer"
            >
              Level Map
            </button>
            {onNextLevel && (
              <button
                type="button"
                onClick={onNextLevel}
                className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-extrabold cursor-pointer"
              >
                Next Level →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
