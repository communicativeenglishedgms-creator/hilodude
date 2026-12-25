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
    canvas.height = 640;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1080, 640);
    grad.addColorStop(0, '#090D16');
    grad.addColorStop(1, '#111827');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 640);

    ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, 1024, 584);

    ctx.fillStyle = '#F59E0B';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('HILODUDE · SCENE TYPING REPORT', 64, 86);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText(level.title.slice(0, 38), 64, 146);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText(cardCopy.headline, 64, 190);

    // Big metric row
    const stats = [
      ['ACCURACY', `${attempt.accuracy}%`],
      ['BEST COMBO', `${attempt.maxCombo}×`],
      ['STARS', `${'★'.repeat(attempt.stars)}${'☆'.repeat(3 - attempt.stars)}`],
      ['XP EARNED', `+${attempt.xpEarned}`],
    ];
    stats.forEach(([label, value], i) => {
      const x = 64 + i * 245;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(x, 232, 220, 118);
      ctx.fillStyle = '#94A3B8';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(label, x + 20, 268);
      ctx.fillStyle = i === 2 ? '#FBBF24' : '#FFFFFF';
      ctx.font = 'bold 38px system-ui, sans-serif';
      ctx.fillText(value, x + 20, 322);
    });

    const wrapLine = (text: string, y: number, color: string, prefix: string) => {
      ctx.fillStyle = color;
      ctx.font = '22px system-ui, sans-serif';
      const line = `${prefix} ${text}`.slice(0, 88);
      ctx.fillText(line, 64, y);
    };
    wrapLine(cardCopy.compliment, 420, '#E2E8F0', '✓');
    wrapLine(cardCopy.weakness, 468, '#FDE68A', '•');
    wrapLine(cardCopy.tip, 516, '#93C5FD', '→');

    ctx.fillStyle = '#64748B';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(new Date(attempt.completedAt).toLocaleDateString(), 64, 578);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `hilo-scene-typing-${level.slug}.png`;
    a.click();
  }

  const compareSeries = [...lastFive.slice(0, 5).reverse(), attempt];

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="rounded-3xl bg-[#0B1120] border border-amber-500/30 p-6 sm:p-8 text-slate-100 shadow-2xl">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
              {level.sourceFilm || 'Scene Typing'} · {cardCopy.source === 'provider' ? 'Coach Note' : 'Session Stats'}
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-white">{cardCopy.headline}</h2>
            <p className="mt-1 text-sm text-slate-400">{level.title}</p>
          </div>
          <div className="flex items-center gap-1" aria-label={`${attempt.stars} out of 3 stars`}>
            {[1, 2, 3].map((n) => (
              <Star
                key={n}
                className={`w-8 h-8 ${
                  n <= attempt.stars ? 'fill-amber-400 text-amber-400' : 'text-slate-700'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Real-number metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-6">
          <div className="rounded-2xl bg-white/5 p-4 border border-white/10">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Accuracy</p>
            <p className="mt-1 text-3xl font-extrabold text-white">{attempt.accuracy}%</p>
            {delta !== null && (
              <p className={`mt-1 flex items-center gap-1 text-xs font-semibold ${delta >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {delta >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                {delta >= 0 ? `+${delta}` : delta} vs last {lastFive.length}
              </p>
            )}
          </div>
          <div className="rounded-2xl bg-white/5 p-4 border border-white/10">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Score</p>
            <p className="mt-1 text-3xl font-extrabold text-white">{attempt.score}</p>
            <p className="mt-1 text-xs text-amber-400 font-semibold">+{attempt.xpEarned} XP</p>
          </div>
          <div className="rounded-2xl bg-white/5 p-4 border border-white/10">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Best Combo</p>
            <p className="mt-1 text-3xl font-extrabold text-white">{attempt.maxCombo}×</p>
            <p className="mt-1 text-xs text-slate-400">{attempt.wrongChars} wrong keys</p>
          </div>
          <div className="rounded-2xl bg-white/5 p-4 border border-white/10">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Hints / Skips</p>
            <p className="mt-1 text-3xl font-extrabold text-white">
              {attempt.hintsUsed}/{attempt.skippedCount}
            </p>
            <p className="mt-1 text-xs text-slate-400">{attempt.totalChars} letters</p>
          </div>
        </div>

        {/* Compliment / Weakness / Tip */}
        <div className="space-y-3 text-sm leading-relaxed">
          <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 text-emerald-100">
            <span className="font-bold text-emerald-300">What went well: </span>
            {cardCopy.compliment}
          </div>
          <div className="rounded-2xl bg-amber-500/10 border border-amber-500/20 px-4 py-3 text-amber-100">
            <span className="font-bold text-amber-300">Focus area: </span>
            {cardCopy.weakness}
          </div>
          <div className="rounded-2xl bg-sky-500/10 border border-sky-500/20 px-4 py-3 text-sky-100">
            <span className="font-bold text-sky-300">Next tip: </span>
            {cardCopy.tip}
          </div>
        </div>

        {/* Last-5 comparison chart */}
        {compareSeries.length >= 2 && (
          <div className="mt-6 pt-5 border-t border-white/10">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Recent Accuracy Comparison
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
                    <span className="text-[10px] text-slate-500">{isLatest ? 'Now' : `#${i + 1}`}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 30s Drill from missed words */}
        {topMissed.length > 0 && (
          <div className="mt-6 rounded-2xl bg-white/5 border border-white/10 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  30-Second Missed Words Drill
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Words to lock in: {topMissed.slice(0, 6).join(', ')}
                </p>
              </div>
              {!drillActive ? (
                <button
                  type="button"
                  onClick={startDrill}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  {drillCleared > 0 ? `Drill Again (${drillCleared} cleared)` : 'Start 30s Drill'}
                </button>
              ) : (
                <span className="text-sm font-mono font-bold text-amber-400">
                  {drillSecLeft}s · {drillCleared} cleared
                </span>
              )}
            </div>

            {drillActive && currentDrillWord && (
              <div className={`mt-4 flex flex-col items-center gap-3 ${drillShake ? 'animate-pulse' : ''}`}>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {normalizeWordLetters(currentDrillWord)
                    .split('')
                    .map((ch, i) => (
                      <span
                        key={`${drillIdx}-${i}`}
                        className={`w-9 h-10 rounded-lg border-2 flex items-center justify-center font-mono text-lg font-bold uppercase ${
                          i < drillTyped.length
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                            : drillShake && i === drillTyped.length
                              ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                              : i === drillTyped.length
                                ? 'border-amber-400 bg-amber-500/10 text-slate-400'
                                : 'border-slate-700 bg-slate-900 text-slate-500'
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
                  className="w-56 text-center rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            )}
          </div>
        )}

        {unlockedNextTitle && (
          <div className="mt-5 rounded-2xl bg-amber-500/15 border border-amber-400/40 px-4 py-3 flex items-center gap-2.5 text-amber-200 text-sm font-semibold">
            <Award className="w-5 h-5 text-amber-400 shrink-0" />
            Next ticket unlocked: {unlockedNextTitle}
          </div>
        )}

        {/* Action buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={exportCardPng}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Save as image
            </button>
            <button
              type="button"
              onClick={onReplay}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Replay
            </button>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onBackToMap}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-semibold cursor-pointer"
            >
              Ticket Map
            </button>
            {onNextLevel && (
              <button
                type="button"
                onClick={onNextLevel}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-extrabold cursor-pointer"
              >
                Next Ticket →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
