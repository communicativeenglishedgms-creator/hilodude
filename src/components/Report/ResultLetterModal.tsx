import { useEffect, useState } from 'react';
import { Award, CheckCircle2, MailOpen, Calendar, AlertTriangle, ArrowRight, Volume2 } from 'lucide-react';
import type { VerdictResult } from '@/src/services/VerdictService';
import type { AppRoute, StudentLevel } from '@/src/types';
import { SpeechService } from '@/src/services/SpeechService';

interface ResultLetterModalProps {
  candidateName: string;
  level: StudentLevel;
  verdict: VerdictResult;
  onContinueToReport: () => void;
  onNavigate: (route: AppRoute) => void;
}

/**
 * Animated Result Letter reveal screen (Section 8).
 * Envelope opens on tap (or reveals letter smoothly), speaks the 2-sentence verdict aloud,
 * shows Selected/Shortlisted/Not selected + Trained/Almost trained/Needs training meter,
 * 3 likes with quotes, 3 concerns with quotes, 3 exact fixes, 7-day plan, and disclaimer.
 */
export function ResultLetterModal({
  candidateName,
  level,
  verdict,
  onContinueToReport,
  onNavigate,
}: ResultLetterModalProps) {
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    if (!opened) return;
    SpeechService.speak(verdict.spokenSummary, { rate: level === 'junior' ? 0.92 : 0.98 });
    return () => SpeechService.stopSpeaking();
  }, [opened, verdict.spokenSummary, level]);

  const bandColor =
    verdict.band === 'selected'
      ? 'from-emerald-600 to-teal-700 text-white'
      : verdict.band === 'shortlisted'
      ? 'from-amber-500 to-orange-600 text-slate-950'
      : verdict.band === 'too_short'
      ? 'from-slate-600 to-slate-800 text-white'
      : 'from-rose-600 to-pink-700 text-white';

  const meterColor =
    verdict.trainingStatus === 'trained'
      ? 'bg-emerald-500'
      : verdict.trainingStatus === 'almost_trained'
      ? 'bg-amber-500'
      : 'bg-rose-500';

  if (!opened) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Interview Result Letter">
        <button
          type="button"
          onClick={() => setOpened(true)}
          className="group max-w-md w-full rounded-[32px] bg-[#FFF8EB] border-4 border-amber-700/80 p-8 text-center shadow-[0_24px_60px_rgba(0,0,0,0.45)] hover:scale-[1.02] transition-transform cursor-pointer"
        >
          <div className="w-20 h-20 mx-auto rounded-full bg-amber-600 text-amber-50 flex items-center justify-center shadow-lg mb-5 group-hover:rotate-6 transition-transform">
            <MailOpen className="w-10 h-10" />
          </div>
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-800 mb-2">
            Official Mock Panel Letter
          </p>
          <h2 className="font-display font-bold text-3xl text-slate-900 mb-2">
            Dear {candidateName}
          </h2>
          <p className="text-slate-600 text-sm mb-6">
            The panel has sealed your result letter and training status. Tap to open and hear your verdict.
          </p>
          <span className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-indigo-600 text-white font-bold shadow-md">
            Open Result Letter
            <ArrowRight className="w-4 h-4" />
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/82 backdrop-blur-sm overflow-y-auto p-4 sm:p-6" role="dialog" aria-modal="true" aria-label="Opened Result Letter">
      <div className="max-w-2xl mx-auto my-4 rounded-[30px] bg-white dark:bg-slate-900 border-2 border-amber-300/60 dark:border-amber-700/50 shadow-2xl overflow-hidden">
        {/* Verdict Banner */}
        <div className={`bg-gradient-to-br ${bandColor} p-6 sm:p-8 text-center space-y-2`}>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/20 text-xs font-bold uppercase tracking-wider">
            <Award className="w-3.5 h-3.5" />
            Panel Verdict
          </div>
          <h2 className="font-display font-bold text-3xl sm:text-4xl">{verdict.verdictLabel}</h2>
          <p className="font-mono-num text-lg font-bold opacity-95">
            Composite Score: {verdict.compositeScore} / 100
          </p>
          <button
            type="button"
            onClick={() => SpeechService.speak(verdict.spokenSummary, { rate: level === 'junior' ? 0.92 : 0.98 })}
            className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-black/20 hover:bg-black/30 mt-1"
          >
            <Volume2 className="w-3.5 h-3.5" />
            Replay Verdict
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Trained Status Progress Meter */}
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4 space-y-2">
            <div className="flex items-center justify-between text-sm font-bold">
              <span>{verdict.trainingLabel}</span>
              <span className="font-mono-num">{verdict.compositeScore}%</span>
            </div>
            <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div
                className={`h-full rounded-full ${meterColor} transition-all duration-700`}
                style={{ width: `${Math.min(100, Math.max(4, verdict.compositeScore))}%` }}
              />
            </div>
            {verdict.gateApplied && (
              <p className="text-xs text-amber-700 dark:text-amber-300 flex items-start gap-1.5 pt-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{verdict.gateApplied}</span>
              </p>
            )}
          </div>

          {/* 3 Liked + 3 Concerns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900 p-4 space-y-2">
              <h3 className="font-display font-bold text-sm text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> What the panel liked
              </h3>
              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                {verdict.likedWithQuotes.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900 p-4 space-y-2">
              <h3 className="font-display font-bold text-sm text-amber-800 dark:text-amber-300">
                Key concerns to polish
              </h3>
              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                {verdict.concernsWithQuotes.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* 3 Exact Fixes */}
          <div className="space-y-2">
            <h3 className="font-display font-bold text-base">3 Exact Fixes Before the Real Interview</h3>
            <ol className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-decimal pl-5">
              {verdict.threeExactFixes.map((fix, i) => (
                <li key={i}>{fix}</li>
              ))}
            </ol>
          </div>

          {/* 7-Day Practice Plan */}
          <div className="space-y-2.5">
            <h3 className="font-display font-bold text-base flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-indigo-600" /> Your 7-Day Practice Plan
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {verdict.sevenDayPlan.map((d) => (
                <button
                  key={d.day}
                  type="button"
                  onClick={() => {
                    onContinueToReport();
                    onNavigate(d.route);
                  }}
                  className="text-left p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-200/70 dark:border-slate-700 transition-colors"
                >
                  <p className="text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                    Day {d.day}: {d.focus}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{d.task}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Mandatory AI Mock Panel Disclaimer */}
          <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center bg-slate-100 dark:bg-slate-800/50 rounded-xl px-3 py-2">
            {verdict.disclaimer}
          </p>

          <button
            type="button"
            onClick={onContinueToReport}
            className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-md"
          >
            View Full Report
          </button>
        </div>
      </div>
    </div>
  );
}
