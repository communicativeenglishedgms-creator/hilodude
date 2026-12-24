import type { InterviewTurnRecord, Report, StudentLevel } from '@/src/types';
import {
  DEFAULT_SEVEN_DAY_PLAN,
  getTrainingLabel,
  getTrainingStatus,
  getVerdictLabel,
  VERDICT_DISCLAIMER,
  type TrainingStatus,
  type VerdictBand,
} from '@/src/constants/rubrics';
import { extractExactQuote } from './FeedbackEngine';

export interface VerdictResult {
  compositeScore: number; // 0..100
  band: VerdictBand;
  verdictLabel: string;
  trainingStatus: TrainingStatus;
  trainingLabel: string;
  gateApplied?: string;
  likedWithQuotes: string[];
  concernsWithQuotes: string[];
  threeExactFixes: string[];
  sevenDayPlan: typeof DEFAULT_SEVEN_DAY_PLAN;
  spokenSummary: string;
  disclaimer: string;
}

/**
 * Computes Section 8 Verdict Letter with exact weights, hard gates,
 * Junior-friendly wording, quotes, 7-day plan, and mandatory disclaimer.
 */
export function buildVerdictResult(params: {
  report: Report;
  turns: InterviewTurnRecord[];
}): VerdictResult {
  const { report, turns } = params;
  const level: StudentLevel = report.level;
  const s = report.scores;
  const hasCamera = s.bodyLanguage !== null;

  // Exact spec weights: rel 25, flu 20, gra 15, voc 10, cla 10, con 10, str/depth 10, body 5 (only w/ camera)
  const candidateEntries: Array<[number | null | undefined, number]> = [
    [s.relevance, 25],
    [s.fluency, 20],
    [s.grammar, 15],
    [s.vocabulary, 10],
    [s.clarity, 10],
    [s.confidence, 10],
    [s.depth, 10],
  ];
  if (hasCamera && s.bodyLanguage !== null) {
    candidateEntries.push([s.bodyLanguage, 5]);
  }
  const rawEntries = candidateEntries.filter((e): e is [number, number] => typeof e[0] === 'number' && Number.isFinite(e[0]));
  const weightSum = rawEntries.reduce((acc, [, w]) => acc + w, 0);
  const compositeScore = weightSum > 0
    ? Math.round(rawEntries.reduce((acc, [score, w]) => acc + score * 10 * (w / weightSum), 0))
    : 0;

  // Band from composite score
  let band: VerdictBand =
    compositeScore >= 82
      ? 'selected'
      : compositeScore >= 68
      ? 'shortlisted'
      : compositeScore >= 52
      ? 'not_selected_close'
      : 'not_selected_training';

  // Hard gates (Section 8 exact rules)
  const totalQ = turns.length;
  const skippedCount = turns.filter((t) => t.skipped || !t.studentAnswer.trim()).length;
  const answeredCount = totalQ - skippedCount;
  const answeredPct = totalQ > 0 ? answeredCount / totalQ : 0;
  const dontKnowPct = totalQ > 0 ? skippedCount / totalQ : 0;

  let gateApplied: string | undefined;
  if (totalQ > 0 && totalQ < 3) {
    band = 'too_short';
    gateApplied = 'Sessions under 3 questions are marked "Too short to judge".';
  } else if (totalQ >= 3 && dontKnowPct > 0.4) {
    if (band === 'selected' || band === 'shortlisted') {
      band = 'not_selected_close';
    }
    gateApplied = 'Over 40% of questions were skipped/"don\'t know", capping the verdict at "Not selected this time".';
  } else if (totalQ >= 3 && answeredPct < 0.6) {
    if (band === 'selected') {
      band = 'shortlisted';
    }
    gateApplied = 'Under 60% of questions were answered, capping the best verdict at "Shortlisted".';
  }

  const trainingStatus = getTrainingStatus(compositeScore);
  const verdictLabel = getVerdictLabel(band, level);
  const trainingLabel = getTrainingLabel(trainingStatus, level);

  // Build 3 liked items & 3 concerns grounded in real transcript quotes
  const answeredTurns = turns.filter((t) => !t.skipped && t.studentAnswer.trim().length > 0);
  const likedWithQuotes: string[] = [];
  const concernsWithQuotes: string[] = [];

  for (let i = 0; i < 3; i++) {
    const t = answeredTurns[i];
    if (t) {
      const q = extractExactQuote(t.studentAnswer);
      likedWithQuotes.push(
        i === 0
          ? `Clear opening voice: "${q}"`
          : i === 1
          ? `Genuine personal tone: "${q}"`
          : `Stayed composed while saying: "${q}"`
      );
    } else if (report.strengths[i]) {
      likedWithQuotes.push(report.strengths[i]);
    }
  }
  while (likedWithQuotes.length < 3) {
    likedWithQuotes.push(
      likedWithQuotes.length === 1
        ? 'Maintained polite interview manners throughout.'
        : 'Showed readiness to keep practising and growing.'
    );
  }

  for (let i = 0; i < 3; i++) {
    const m = report.mistakes[i];
    if (m) {
      concernsWithQuotes.push(`"${m.original}" → try "${m.corrected}" (${m.type}).`);
    } else if (answeredTurns[i]) {
      const q = extractExactQuote(answeredTurns[i].studentAnswer);
      concernsWithQuotes.push(`Add one concrete example right after "${q}".`);
    } else if (report.weaknesses[i]) {
      concernsWithQuotes.push(report.weaknesses[i]);
    }
  }
  while (concernsWithQuotes.length < 3) {
    concernsWithQuotes.push(
      concernsWithQuotes.length === 1
        ? 'Use a brief silent pause instead of rushing transitions.'
        : 'End each reply with one confident takeaway sentence.'
    );
  }

  const threeExactFixes: string[] = [
    report.mistakes[0]
      ? `Replace "${report.mistakes[0].original}" with "${report.mistakes[0].corrected}" in everyday speech.`
      : 'Add one real-life example inside every answer longer than 15 seconds.',
    Object.keys(report.fillerWords || {}).length > 0
      ? `Drop filler "${Object.keys(report.fillerWords)[0]}" and substitute a calm 1-second pause.`
      : 'Hold a steady 110–145 WPM pace on your opening self-introduction.',
    'Finish tough replies using Point → Reason → Example before stopping.',
  ];

  const spokenSummary =
    level === 'junior'
      ? `Wonderful effort, ${report.userName}! Your panel result is ${verdictLabel}, and your speaking score is ${compositeScore} out of 100.`
      : `Thank you for interviewing today, ${report.userName}. Your mock panel verdict is ${verdictLabel}, with a composite score of ${compositeScore} out of 100 and training status ${trainingLabel}.`;

  return {
    compositeScore,
    band,
    verdictLabel,
    trainingStatus,
    trainingLabel,
    gateApplied,
    likedWithQuotes: likedWithQuotes.slice(0, 3),
    concernsWithQuotes: concernsWithQuotes.slice(0, 3),
    threeExactFixes,
    sevenDayPlan: DEFAULT_SEVEN_DAY_PLAN,
    spokenSummary,
    disclaimer: VERDICT_DISCLAIMER,
  };
}
