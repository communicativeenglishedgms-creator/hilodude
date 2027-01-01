import { useState } from 'react';
import {
  ArrowLeft,
  Download,
  MailOpen,
  RotateCcw,
  Share2,
  Sparkles,
  Volume2,
  Wrench,
} from 'lucide-react';
import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAppStore, SELECTED_ANIMAL_KEY } from '@/src/store/useAppStore';
import { ANIMAL_CAST, getAnimalById } from '@/src/constants/animalCast';
import { DataService } from '@/src/services/DataService';
import { PdfService } from '@/src/services/PdfService';
import { SpeechService } from '@/src/services/SpeechService';
import { ResultLetterModal } from '@/src/components/Report/ResultLetterModal';
import {
  formatInterviewLabel,
  formatShortDate,
  highlightDiff,
} from '@/src/utils/helpers';

export function ReportPage() {
  const {
    activeReport,
    reports,
    setRoute,
    setActiveSetup,
    setGrammarFixTopic,
    pushToast,
    applyXpResult,
  } = useAppStore();

  const report = activeReport || reports[0] || null;
  const [sharing, setSharing] = useState(false);
  const [shared, setShared] = useState(Boolean(report?.sharedWithTeacher));
  const [letterOpen, setLetterOpen] = useState(false);

  if (!report) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center space-y-4">
        <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
          No report selected yet
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Finish a conversation with one of the interviewers or open a past session from Progress.
        </p>
        <button
          type="button"
          onClick={() => setRoute('interview')}
          className="px-5 py-2.5 rounded-xl bg-amber-800 hover:bg-amber-900 text-white text-sm font-bold cursor-pointer"
        >
          Go to Interview Room
        </button>
      </div>
    );
  }

  const fmtSkill = (v: number | null | undefined) =>
    typeof v === 'number' && Number.isFinite(v) ? `${v.toFixed(1)}` : '—';

  const skillRows = [
    { label: 'Grammar', value: report.scores?.grammar },
    { label: 'Vocabulary', value: report.scores?.vocabulary },
    { label: 'Fluency', value: report.scores?.fluency },
    { label: 'Clarity', value: report.scores?.clarity },
    { label: 'Confidence', value: report.scores?.confidence },
    { label: 'Relevance', value: report.scores?.relevance },
    { label: 'Pace & Time', value: report.scores?.timeManagement },
    { label: 'Depth', value: report.scores?.depth },
  ];

  const fillerData = Object.entries(report.fillerWords || {})
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const hasScore = report.overallScore > 0;
  const delta =
    typeof report.previousScore === 'number' && report.previousScore > 0 && hasScore
      ? report.overallScore - report.previousScore
      : null;

  const progressTrend = [...reports]
    .filter((r) => r.overallScore > 0)
    .slice(0, 8)
    .reverse()
    .map((r, i) => ({ label: `#${i + 1}`, score: r.overallScore }));

  const weakQuestionList = Array.from(
    new Set(
      (report.answerFeedback || [])
        .filter((af) => af.relevanceScore < 7 || af.depthScore < 7)
        .map((af) => af.question)
        .filter(Boolean)
    )
  ).slice(0, 6);

  function resolvePreferredAnimal() {
    try {
      const saved = localStorage.getItem(SELECTED_ANIMAL_KEY) || localStorage.getItem('hilodude_fav_animal_v1');
      if (saved && ANIMAL_CAST.some((a) => a.id === saved)) {
        return getAnimalById(saved);
      }
    } catch {
      // ignore
    }
    const subj = String(report?.subject || '').toLowerCase();
    const bySubject = ANIMAL_CAST.find((a) => subj.includes(a.name.toLowerCase()));
    return bySubject || ANIMAL_CAST[0];
  }

  function handlePractiseWeakQuestions() {
    if (weakQuestionList.length === 0) {
      setRoute('interview');
      return;
    }
    const chosen = resolvePreferredAnimal();
    setActiveSetup({
      topicType: 'english',
      subject: 'Weak Questions',
      topicId: 'everyday',
      judgeId: chosen.judgeId as import('@/src/types').JudgeId,
      animalId: chosen.id,
      difficulty: 'normal',
      questionLimit: 6,
      weakQuestions: weakQuestionList,
      cameraEnabled: false,
      audioOnly: true,
      typedMode: false,
    });
    setRoute('interview-live');
  }

  async function handleShare() {
    if (!report || sharing || shared) return;
    setSharing(true);
    try {
      const res = await DataService.shareReportWithTeacher(report.id);
      setShared(true);
      if (res.user) applyXpResult({ user: res.user, newBadges: res.newBadges });
      pushToast('Report shared with your teacher.', 'success');
    } catch {
      pushToast('Could not share report right now.', 'error');
    } finally {
      setSharing(false);
    }
  }

  function hearCorrection(text: string) {
    const chosen = resolvePreferredAnimal();
    SpeechService.stopSpeaking();
    SpeechService.speak(text, {
      voiceProfileId: chosen.judgeId,
      lang: chosen.browserLang,
      rate: chosen.browserRate,
      pitch: chosen.browserPitch,
    });
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10 overflow-x-clip">
      {/* Top Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setRoute('home')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Home
        </button>
        <div className="flex flex-wrap items-center gap-2">
          {report.verdict && (
            <button
              type="button"
              onClick={() => setLetterOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-800 hover:bg-amber-900 text-amber-50 text-xs font-bold cursor-pointer"
            >
              <MailOpen className="w-3.5 h-3.5" /> Result Letter
            </button>
          )}
          <button
            type="button"
            onClick={() => void PdfService.exportReport(report)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> PDF
          </button>
          <button
            type="button"
            disabled={sharing || shared}
            onClick={() => void handleShare()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-60 text-xs font-semibold cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" /> {shared ? 'Shared' : sharing ? 'Sharing…' : 'Share'}
          </button>
        </div>
      </div>

      {/* Hero Summary Card */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">
              {formatInterviewLabel(report.topicType, report.subject)} · {formatShortDate(report.createdAt)}
            </p>
            <h1 className="font-display font-bold text-3xl text-slate-900 dark:text-white tracking-tight">
              {report.userName}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed pt-1">
              {report.coachSummary}
            </p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Overall</p>
            <p className="font-display font-bold text-5xl tabular-nums text-slate-900 dark:text-white">
              {hasScore ? report.overallScore : '—'}
              {hasScore && <span className="text-xl text-slate-400">/100</span>}
            </p>
            {delta !== null && (
              <p
                className={`text-xs font-bold tabular-nums mt-0.5 ${
                  delta >= 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {delta >= 0 ? `+${delta}` : delta} vs previous
              </p>
            )}
          </div>
        </div>

        {/* Unattended notice */}
        {!hasScore && (
          <p className="text-sm text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-3">
            No spoken or typed answers were recorded for this session, so no performance score was generated.
          </p>
        )}

        {/* Speaking stats strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          {[
            ['Speaking Pace', `${report.wpm || 0} WPM`],
            ['Avg Words', `${report.avgAnswerWords || 0}`],
            ['Pauses', `${report.pauses || 0}`],
            ['Word Variety', `${report.vocabVariety || 0}%`],
          ].map(([label, value]) => (
            <div key={label} className="space-y-0.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
              <p className="font-display font-bold text-xl tabular-nums text-slate-900 dark:text-white">
                {value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Skill Breakdown Grid */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
          Skill Scores (out of 10)
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {skillRows.map((s) => {
            const pct = typeof s.value === 'number' ? Math.max(0, Math.min(100, s.value * 10)) : 0;
            return (
              <div key={s.label} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {s.label}
                  </span>
                  <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                    {fmtSkill(s.value)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-amber-700 dark:bg-amber-500 rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Strengths & Focus Next */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
          <h2 className="font-display font-bold text-lg text-emerald-700 dark:text-emerald-400">
            What went well
          </h2>
          <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
            {(report.strengths || []).map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
          <h2 className="font-display font-bold text-lg text-amber-800 dark:text-amber-400">
            Focus next
          </h2>
          <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
            {(report.weaknesses || []).map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>
      </div>

      {/* Mistakes with Diff + Hear It */}
      {(report.mistakes || []).length > 0 && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Suggested Fixes ({report.mistakes.length})
            </h2>
            <button
              type="button"
              onClick={() => {
                setGrammarFixTopic(report.mistakes[0]?.type || 'grammar');
                setRoute('grammar-fix');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-amber-700 text-white text-xs font-bold cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5" /> Fix My Mistakes
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {report.mistakes.map((m, i) => {
              const diff = highlightDiff(m.original, m.corrected);
              return (
                <div key={i} className="py-3.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {m.type}
                    </span>
                    <button
                      type="button"
                      onClick={() => hearCorrection(m.corrected)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 dark:text-amber-400 hover:underline cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Hear it
                    </button>
                  </div>
                  <p className="text-sm text-rose-700 dark:text-rose-400 line-through decoration-rose-400/70">
                    {diff.origParts.map((p, idx) => (
                      <span key={idx} className={p.changed ? 'font-bold' : ''}>
                        {p.text}{' '}
                      </span>
                    ))}
                  </p>
                  <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                    {diff.corrParts.map((p, idx) => (
                      <span key={idx} className={p.changed ? 'underline decoration-emerald-400' : ''}>
                        {p.text}{' '}
                      </span>
                    ))}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{m.explanation}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Filler Words Chart */}
      {fillerData.length > 0 && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
            Filler Words Used
          </h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fillerData}>
                <XAxis dataKey="word" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#b45309" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Progress Trend Chart across recent interviews */}
      {progressTrend.length >= 2 && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
            Progress Chart
          </h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={progressTrend}>
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="score" stroke="#b45309" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Actionable Tips */}
      {(report.tips || []).length > 0 && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-700 dark:text-amber-400" /> Coaching Tips
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {report.tips.map((tip, i) => (
              <div
                key={i}
                className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-4 space-y-1.5"
              >
                <p className="font-semibold text-sm text-slate-900 dark:text-white">{tip.title}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {tip.detail}
                </p>
                {tip.exercise && (
                  <p className="text-xs font-semibold text-amber-800 dark:text-amber-400 pt-0.5">
                    Try: {tip.exercise}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Answer-by-answer coaching (works for both new & legacy reports) */}
      {(report.answerFeedback || []).length > 0 && (
        <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
            Answer-by-Answer Notes
          </h2>
          <div className="space-y-4 divide-y divide-slate-100 dark:divide-slate-800">
            {report.answerFeedback!.map((af, idx) => (
              <div key={idx} className="pt-4 first:pt-0 space-y-1.5">
                <p className="font-semibold text-sm text-slate-900 dark:text-white">
                  Q{idx + 1}. {af.question}
                </p>
                {af.quote && (
                  <p className="text-xs text-slate-500">“{af.quote}”</p>
                )}
                <p className="text-xs text-emerald-700 dark:text-emerald-400">{af.whatWorked}</p>
                <p className="text-xs text-amber-800 dark:text-amber-400">{af.whatToFix}</p>
                {af.betterVersion && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    <strong>Stronger phrasing:</strong> {af.betterVersion}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Bottom CTA */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        {weakQuestionList.length > 0 && (
          <button
            type="button"
            onClick={handlePractiseWeakQuestions}
            className="inline-flex items-center gap-2 px-6 py-3 min-h-[48px] rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold cursor-pointer"
          >
            <Wrench className="w-4 h-4" /> Practise weak questions ({weakQuestionList.length})
          </button>
        )}
        <button
          type="button"
          onClick={() => setRoute('interview')}
          className="inline-flex items-center gap-2 px-6 py-3 min-h-[48px] rounded-2xl bg-amber-800 hover:bg-amber-900 text-amber-50 text-sm font-bold cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" /> Practise again
        </button>
        <button
          type="button"
          onClick={() => setRoute('progress')}
          className="px-6 py-3 min-h-[48px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold cursor-pointer"
        >
          View Progress
        </button>
      </div>

      {/* Optional Result Letter modal */}
      {letterOpen && report.verdict && (
        <ResultLetterModal
          candidateName={report.userName}
          level={report.level}
          verdict={report.verdict}
          onContinueToReport={() => setLetterOpen(false)}
          onNavigate={(r) => {
            setLetterOpen(false);
            setRoute(r);
          }}
        />
      )}
    </div>
  );
}
