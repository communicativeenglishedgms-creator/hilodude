import type { StudentLevel } from '@/src/types';

export const VERDICT_DISCLAIMER =
  'This is practice feedback from an AI mock panel. It is not a prediction of real admission results.';

export type VerdictBand =
  | 'selected'
  | 'shortlisted'
  | 'not_selected_close'
  | 'not_selected_training'
  | 'too_short';

export type TrainingStatus = 'trained' | 'almost_trained' | 'needs_training';

export const VERDICT_WEIGHTS_WITH_CAMERA = {
  relevance: 25,
  fluency: 20,
  grammar: 15,
  vocabulary: 10,
  clarity: 10,
  confidence: 10,
  structure: 10,
  bodyLanguage: 5,
} as const;

export const RUBRIC_ANCHORS = {
  skipped: {
    relevance: 0,
    depth: 0,
    label: 'Skipped or "I don\'t know"',
  },
  tooShortMax3Words: {
    maxRelevance: 3,
    maxDepth: 3,
    label: '3 words or fewer cannot score above 3/10 for relevance or depth',
  },
  bands: [
    { min: 0, max: 3, label: 'Minimal', note: 'Very brief, skipped, or missing a direct answer.' },
    { min: 4, max: 5, label: 'Developing', note: 'Addresses the prompt lightly but lacks concrete detail.' },
    { min: 6, max: 7, label: 'Competent', note: 'Clear main idea with one supporting reason or example.' },
    { min: 8, max: 10, label: 'Strong', note: 'Structured, specific, natural phrasing with personal evidence.' },
  ],
} as const;

export function getVerdictLabel(band: VerdictBand, level: StudentLevel): string {
  if (band === 'too_short') {
    return level === 'junior' ? 'Short Warm-up!' : 'Too short to judge';
  }
  if (level === 'junior') {
    if (band === 'selected') return 'Star Speaker!';
    if (band === 'shortlisted') return 'Rising Star!';
    return 'Training Time!';
  }
  if (band === 'selected') return 'Selected';
  if (band === 'shortlisted') return 'Shortlisted (waiting list)';
  if (band === 'not_selected_close') return 'Not selected this time (close)';
  return 'Not selected (needs training)';
}

export function getTrainingLabel(status: TrainingStatus, level: StudentLevel): string {
  if (level === 'junior') {
    if (status === 'trained') return 'Ready for a real interview? Yes!';
    if (status === 'almost_trained') return 'Ready for a real interview? Almost!';
    return "Ready for a real interview? Not yet, let's train!";
  }
  if (status === 'trained') return 'Trained';
  if (status === 'almost_trained') return 'Almost trained';
  return 'Needs training';
}

export function getTrainingStatus(score0to100: number): TrainingStatus {
  if (score0to100 >= 75) return 'trained';
  if (score0to100 >= 55) return 'almost_trained';
  return 'needs_training';
}

export const DEFAULT_SEVEN_DAY_PLAN: Array<{ day: number; focus: string; task: string; route: 'grammar-fix' | 'practice' | 'interview' }> = [
  { day: 1, focus: 'Clean Core Mistakes', task: 'Fix highlighted grammar items from this report.', route: 'grammar-fix' },
  { day: 2, focus: 'Word of the Day', task: 'Learn today’s word and take its 3-question mini quiz.', route: 'practice' },
  { day: 3, focus: 'Short Mock Warm-up', task: 'Run a calm 5-question interview focusing on pauses.', route: 'interview' },
  { day: 4, focus: 'Daily Quiz Sprint', task: 'Complete one 10-question English quiz for sharpness.', route: 'practice' },
  { day: 5, focus: 'Structure Practice', task: 'Record answers using Point → Reason → Example.', route: 'interview' },
  { day: 6, focus: 'Filler Reset', task: 'Review your Fix My Mistakes list and read answers aloud.', route: 'grammar-fix' },
  { day: 7, focus: 'Full Panel Dress Rehearsal', task: 'Complete an 8-question session to lift your verdict band.', route: 'interview' },
];
