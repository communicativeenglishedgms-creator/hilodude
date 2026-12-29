import {
  ANIMAL_CAST,
  INTERVIEW_QUESTION_COUNTS,
  INTERVIEW_TOPICS,
  KOKORO_SHARED_CONFIG,
  pickCastLine,
  type InterviewState,
  type MouthBeakShape,
  type TopicDef,
} from './animalCast';

export type OwlState = InterviewState;
export type BeakShape = MouthBeakShape;

export const OWL_STATES = [
  { id: 'idle' as const, label: 'Idle', description: 'Random natural habits, breathing, blinks, glances' },
  { id: 'greeting' as const, label: 'Greeting', description: 'Warm wing wave, raised brows, welcoming nod' },
  { id: 'speaking' as const, label: 'Speaking', description: '6 audio-driven beak shapes, head emphasis, gestures' },
  { id: 'listening' as const, label: 'Listening', description: 'Leans in, tilted head, nods, taking notes' },
  { id: 'thinking' as const, label: 'Thinking', description: 'Thoughtful tilt, upward glance, brows' },
  { id: 'happy' as const, label: 'Happy', description: 'Bright squinted eyes, joyful nod' },
  { id: 'encouraging' as const, label: 'Encouraging', description: 'Warm smile, approving nods' },
  { id: 'goodbye' as const, label: 'Goodbye', description: 'Slow warm wave, closing nod' },
] as const;

const HOOT = ANIMAL_CAST[0];

export const PROFESSOR_OWL_CONFIG = {
  id: 'professor_owl' as const,
  name: HOOT.name,
  title: HOOT.role,
  department: 'Clear Speaking & Interviews',
  kokoroModelId: KOKORO_SHARED_CONFIG.modelId,
  kokoroVoice: HOOT.kokoroVoice,
  kokoroDtype: KOKORO_SHARED_CONFIG.dtype,
  kokoroEstimatedMb: KOKORO_SHARED_CONFIG.estimatedMb,
  browserVoiceLang: HOOT.browserLang,
  browserPitch: HOOT.browserPitch,
  browserRate: HOOT.browserRate,
} as const;

export type OwlTopicDef = TopicDef;
export const OWL_QUESTION_COUNTS = INTERVIEW_QUESTION_COUNTS;
export const OWL_TOPICS = INTERVIEW_TOPICS;
export const OWL_GREETING_LINES = HOOT.greetings;
export const OWL_GOODBYE_LINES = HOOT.goodbyes;
export const OWL_ENCOURAGE_SHORT = HOOT.encouragements;

export function pickOwlGreeting(seed = 0): string {
  return pickCastLine(HOOT.greetings, seed);
}
export function pickOwlGoodbye(seed = 0): string {
  return pickCastLine(HOOT.goodbyes, seed);
}
export function pickOwlEncouragement(seed = 0): string {
  return pickCastLine(HOOT.encouragements, seed);
}
export function findOwlTopic(topicId?: string | null): TopicDef {
  return INTERVIEW_TOPICS.find((t) => t.id === topicId) || INTERVIEW_TOPICS[0];
}
