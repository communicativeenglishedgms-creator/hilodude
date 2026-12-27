import type { InterviewTrack, QuestionLimit, StudentLevel } from '@/src/types';
import {
  STRUCTURED_QUESTION_BANKS,
  type InterviewStage,
  type InterviewerStyle,
  type StructuredQuestion,
} from '@/src/constants/interviewEngineBank';
import {
  ASK_INTERVIEWER_BANK,
  buildInterviewerReply,
  generateAnswerAwareFollowUp,
  PICTURE_BANK,
  ROLEPLAY_BANK,
  TRACK_CORE_BANKS,
  WARMUP_BANK,
  type InterviewRoundKind,
  type PictureSceneId,
  type TrackInterviewQuestion,
} from '@/src/constants/interviewBanks';

export type { InterviewStage, InterviewerStyle, StructuredQuestion, InterviewRoundKind, PictureSceneId };
export { generateAnswerAwareFollowUp, buildInterviewerReply };

export interface InterviewEngineState {
  sessionId: string;
  level: StudentLevel;
  track?: InterviewTrack;
  questionLimit: QuestionLimit;
  style: InterviewerStyle;
  stagePlan: InterviewStage[];
  roundPlan?: InterviewRoundKind[];
  currentRound?: InterviewRoundKind;
  pictureScene?: PictureSceneId;
  roleplayBrief?: string;
  turnIndex: number;
  difficulty: 1 | 2 | 3 | 4 | 5;
  goodStreak: number;
  askedIds: string[];
  askedTexts: string[];
  recentSessionTexts: string[]; // from last 5 sessions + account DB
  currentQuestion: StructuredQuestion | null;
  currentTurnId: string;
  isFollowUpTurn: boolean;
  topicsToRevisit: string[];
  knowledgeGapCount: number;
  lastReaction: string;
  lockedTurnIds: string[]; // idempotency guard: never generate a turn twice
}

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'to', 'of', 'in', 'on', 'at', 'for', 'with',
  'and', 'or', 'but', 'if', 'you', 'your', 'yours', 'me', 'my', 'mine', 'i', 'we', 'our', 'us', 'they',
  'their', 'it', 'its', 'that', 'this', 'those', 'these', 'do', 'does', 'did', 'can', 'could', 'would',
  'should', 'will', 'what', 'how', 'why', 'when', 'where', 'who', 'which', 'about', 'tell', 'please',
  'give', 'share', 'one', 'two', 'three', 'some', 'any', 'have', 'has', 'had', 'from', 'more', 'most',
  'very', 'really', 'just', 'like', 'would', 'make', 'made', 'think',
]);

export function tokenizeWords(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  return new Set(words);
}

/**
 * Word-set Jaccard similarity (0..1). Used to reject repeats & paraphrases > 0.55.
 */
export function wordSetSimilarity(a: string, b: string): number {
  const setA = tokenizeWords(a);
  const setB = tokenizeWords(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let inter = 0;
  for (const w of setA) {
    if (setB.has(w)) inter += 1;
  }
  const union = setA.size + setB.size - inter;
  return union === 0 ? 0 : inter / union;
}

export function isTooSimilar(candidate: string, history: string[], threshold = 0.55): boolean {
  const norm = candidate.trim().toLowerCase();
  for (const prev of history) {
    if (prev.trim().toLowerCase() === norm) return true;
    if (wordSetSimilarity(candidate, prev) > threshold) return true;
  }
  return false;
}

// Section 3.2 exact stage schedules
export function buildStagePlan(limit: QuestionLimit): InterviewStage[] {
  if (limit === 5) {
    return ['intro', 'background', 'motivation', 'situational', 'candidate_questions'];
  }
  if (limit === 6) {
    return ['settling', 'intro', 'background', 'motivation', 'situational', 'candidate_questions'];
  }
  if (limit === 8) {
    return [
      'settling',
      'intro',
      'background',
      'background',
      'motivation',
      'situational',
      'language_probe',
      'candidate_questions',
    ];
  }
  if (limit === 12) {
    return [
      'settling',
      'intro',
      'background',
      'background',
      'background',
      'motivation',
      'motivation',
      'situational',
      'situational',
      'opinion',
      'language_probe',
      'candidate_questions',
    ];
  }
  // Unlimited starts warmly then cycles fresh topics through stages 5..9
  return [
    'settling',
    'intro',
    'background',
    'motivation',
    'situational',
    'opinion',
    'language_probe',
  ];
}

export function getInterviewerStyle(level: StudentLevel, sessionNumber: number): InterviewerStyle {
  if (level === 'junior') return 'warm';
  const mod = Math.max(0, sessionNumber) % 4;
  if (mod === 0) return 'warm';
  if (mod === 1) return 'neutral';
  if (mod === 2) return 'probing';
  return 'rapid_fire';
}

// Section 4: Knowledge-gap detection ("I don't know", skip, silence, <4 words after hint)
const GAP_PHRASES = [
  "i don't know",
  'i do not know',
  'dont know',
  'no idea',
  'not sure',
  'pass',
  "can't remember",
  'cant remember',
  'i forgot',
  'skip',
  'no clue',
  'blank',
  'nothing comes to mind',
];

export function detectKnowledgeGap(params: {
  answer: string;
  usedHint?: boolean;
  silenceSec?: number;
  explicitSkip?: boolean;
  questionText?: string;
}): boolean {
  if (params.explicitSkip) return true;
  const trimmed = params.answer.trim().toLowerCase();
  if (!trimmed) return true;
  if (GAP_PHRASES.some((p) => trimmed.includes(p))) return true;
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (params.usedHint && (params.silenceSec || 0) > 10) return true;
  if (params.usedHint && words.length < 4) return true;
  if (words.length <= 2 && /^(no|nah|um+|uh+|hmm+|maybe|idk)$/i.test(trimmed)) return true;
  return false;
}

const KIND_REACTIONS = [
  "That's perfectly fine — let's try something different.",
  'No worries at all! Let us move to a lighter topic.',
  'Good honesty! Every interview has tricky moments, so let us switch gears.',
  "That's completely okay — here is a fresher question you will enjoy.",
  'Thank you for being honest. Let us try an easier angle on another topic.',
  'No problem at all! Take a calm breath and try this one instead.',
];

// Topic keyword extraction for natural conversation threading
const THREAD_ENTITIES: Array<[string, string, string]> = [
  ['cricket', 'sports', 'You mentioned cricket'],
  ['football', 'sports', 'You mentioned football'],
  ['badminton', 'sports', 'You mentioned badminton'],
  ['chess', 'hobbies', 'You brought up chess'],
  ['drawing', 'hobbies', 'You mentioned drawing'],
  ['painting', 'hobbies', 'You talked about painting'],
  ['music', 'hobbies', 'You mentioned music'],
  ['singing', 'hobbies', 'You spoke about singing'],
  ['dancing', 'hobbies', 'You mentioned dancing'],
  ['reading', 'reading', 'You mentioned reading'],
  ['books', 'reading', 'You brought up books'],
  ['coding', 'school', 'You mentioned coding'],
  ['family', 'family', 'You spoke warmly about your family'],
  ['friend', 'friends', 'You mentioned your friends'],
  ['teacher', 'school', 'You brought up your teacher'],
  ['travel', 'places', 'You mentioned travelling'],
  ['cooking', 'food', 'You mentioned cooking'],
  ['dog', 'nature', 'You mentioned dogs'],
  ['pet', 'nature', 'You brought up pets'],
];

export function extractThreadCue(answer: string): { phrase: string; topicTag: string } | null {
  const lower = answer.toLowerCase();
  for (const [kw, topicTag, phrase] of THREAD_ENTITIES) {
    if (new RegExp(`\\b${kw}s?\\b`, 'i').test(lower)) {
      return { phrase, topicTag };
    }
  }
  return null;
}

export function makeTurnId(sessionId: string, turnIndex: number): string {
  return `${sessionId}::t${turnIndex}`;
}

function getStageForIndex(state: InterviewEngineState, idx: number): InterviewStage {
  if (idx < state.stagePlan.length) return state.stagePlan[idx];
  const cycle: InterviewStage[] = ['background', 'motivation', 'situational', 'opinion', 'language_probe'];
  return cycle[(idx - state.stagePlan.length) % cycle.length];
}

export function buildRoundPlan(limit: QuestionLimit): InterviewRoundKind[] {
  if (limit === 5) {
    return ['warmup', 'core', 'picture', 'roleplay', 'ask_interviewer'];
  }
  if (limit === 6) {
    return ['warmup', 'core', 'core', 'picture', 'roleplay', 'ask_interviewer'];
  }
  if (limit === 8) {
    return ['warmup', 'core', 'core', 'picture', 'core', 'roleplay', 'core', 'ask_interviewer'];
  }
  if (limit === 12) {
    return ['warmup', 'core', 'core', 'core', 'picture', 'core', 'core', 'roleplay', 'core', 'core', 'core', 'ask_interviewer'];
  }
  return ['warmup', 'core', 'picture', 'roleplay', 'core', 'core', 'ask_interviewer'];
}

function toStructuredQuestion(q: TrackInterviewQuestion, level: StudentLevel, stage: InterviewStage): StructuredQuestion {
  return {
    id: q.id,
    stage,
    topicTag: q.topicTag,
    difficulty: q.difficulty,
    level,
    question: q.question,
    paraphrases: [q.question, q.question, q.question],
    followUp: '',
  };
}

function pickTrackCandidate(params: {
  track: InterviewTrack;
  round: InterviewRoundKind;
  level: StudentLevel;
  targetStage: InterviewStage;
  targetDifficulty: 1 | 2 | 3 | 4 | 5;
  askedIds: Set<string>;
  allHistoryTexts: string[];
  seed: number;
}): TrackInterviewQuestion {
  let pool: TrackInterviewQuestion[];
  if (params.round === 'warmup') {
    pool = WARMUP_BANK;
  } else if (params.round === 'picture') {
    pool = PICTURE_BANK;
  } else if (params.round === 'roleplay') {
    const exact = ROLEPLAY_BANK.filter((q) => q.track === params.track);
    pool = exact.length > 0 ? exact : ROLEPLAY_BANK;
  } else if (params.round === 'ask_interviewer') {
    pool = ASK_INTERVIEWER_BANK;
  } else {
    pool = TRACK_CORE_BANKS[params.track] || TRACK_CORE_BANKS.daily_life;
  }

  const eligible = pool.filter(
    (q) => !params.askedIds.has(q.id) && !isTooSimilar(q.question, params.allHistoryTexts, 0.55)
  );
  const fallback = eligible.length > 0 ? eligible : pool.filter((q) => !params.askedIds.has(q.id));
  const safePool = fallback.length > 0 ? fallback : pool;

  const scored = safePool.map((q, idx) => {
    let score = 0;
    const diffGap = Math.abs(q.difficulty - params.targetDifficulty);
    score += Math.max(0, 30 - diffGap * 8);
    const jitter = ((Math.sin(params.seed * 9301 + idx * 49297) + 1) * 0.5) * 20;
    score += jitter;
    return { q, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0].q;
}

function pickCandidate(params: {
  level: StudentLevel;
  targetStage: InterviewStage;
  targetDifficulty: 1 | 2 | 3 | 4 | 5;
  askedIds: Set<string>;
  allHistoryTexts: string[];
  preferredTopic?: string | null;
  avoidTopic?: string | null;
  seed: number;
}): StructuredQuestion {
  const bank = STRUCTURED_QUESTION_BANKS[params.level];
  const eligible = bank.filter(
    (q) => !params.askedIds.has(q.id) && !isTooSimilar(q.question, params.allHistoryTexts, 0.55)
  );
  const pool = eligible.length > 0 ? eligible : bank.filter((q) => !params.askedIds.has(q.id));
  const safePool = pool.length > 0 ? pool : bank;

  // Score each candidate by stage fit, difficulty fit, topic threading, and avoidTopic penalty
  const scored = safePool.map((q, idx) => {
    let score = 0;
    if (q.stage === params.targetStage) score += 100;
    const diffGap = Math.abs(q.difficulty - params.targetDifficulty);
    score += Math.max(0, 30 - diffGap * 10);
    if (params.preferredTopic && q.topicTag === params.preferredTopic) score += 40;
    if (params.avoidTopic && q.topicTag === params.avoidTopic) score -= 90;
    // Deterministic subtle shuffle so interviews feel fresh without randomness bugs
    const jitter = ((Math.sin(params.seed * 9301 + idx * 49297) + 1) * 0.5) * 14;
    score += jitter;
    return { q, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0].q;
}

const HISTORY_STORAGE_KEY = 'hilodude_question_history_v3';

export interface StoredSessionQuestions {
  sessionId: string;
  texts: string[];
  ts: number;
}

export function loadRecentQuestionHistory(maxSessions = 5): string[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredSessionQuestions[];
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(-maxSessions).flatMap((s) => s.texts || []);
  } catch {
    return [];
  }
}

export function recordSessionQuestionHistory(sessionId: string, texts: string[], maxSessions = 5): void {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    const parsed: StoredSessionQuestions[] = raw ? JSON.parse(raw) : [];
    const filtered = Array.isArray(parsed) ? parsed.filter((s) => s.sessionId !== sessionId) : [];
    filtered.push({ sessionId, texts, ts: Date.now() });
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(filtered.slice(-maxSessions)));
  } catch {
    // ignore storage quota
  }
}

export function createInterviewEngineState(params: {
  sessionId: string;
  level: StudentLevel;
  track?: InterviewTrack;
  questionLimit: QuestionLimit;
  sessionNumber?: number;
  recentSessionTexts?: string[];
  seed?: number;
  customQuestions?: string[];
}): InterviewEngineState {
  const stagePlan = buildStagePlan(params.questionLimit);
  const roundPlan = params.track ? buildRoundPlan(params.questionLimit) : undefined;
  const style = getInterviewerStyle(params.level, params.sessionNumber || 0);
  const startDiff: 1 | 2 | 3 | 4 | 5 = params.level === 'junior' ? 1 : params.level === 'school' ? 2 : 3;
  const recent = params.recentSessionTexts || [];
  const firstStage = stagePlan[0];

  let firstQ: StructuredQuestion;
  let currentRound: InterviewRoundKind | undefined;
  let pictureScene: PictureSceneId | undefined;
  let roleplayBrief: string | undefined;

  if (params.track && roundPlan) {
    currentRound = roundPlan[0];
    const picked = pickTrackCandidate({
      track: params.track,
      round: currentRound,
      level: params.level,
      targetStage: firstStage,
      targetDifficulty: startDiff,
      askedIds: new Set(),
      allHistoryTexts: recent,
      seed: params.seed ?? 1,
    });
    firstQ = toStructuredQuestion(picked, params.level, firstStage);
    pictureScene = picked.pictureScene;
    roleplayBrief = picked.roleplayBrief;
  } else {
    firstQ = pickCandidate({
      level: params.level,
      targetStage: firstStage,
      targetDifficulty: startDiff,
      askedIds: new Set(),
      allHistoryTexts: recent,
      seed: params.seed ?? 1,
    });
  }

  const turnId = makeTurnId(params.sessionId, 0);
  return {
    sessionId: params.sessionId,
    level: params.level,
    track: params.track,
    questionLimit: params.questionLimit,
    style,
    stagePlan,
    roundPlan,
    currentRound,
    pictureScene,
    roleplayBrief,
    turnIndex: 0,
    difficulty: startDiff,
    goodStreak: 0,
    askedIds: [firstQ.id],
    askedTexts: [firstQ.question],
    recentSessionTexts: recent,
    currentQuestion: firstQ,
    currentTurnId: turnId,
    isFollowUpTurn: false,
    topicsToRevisit: [],
    knowledgeGapCount: 0,
    lastReaction: '',
    lockedTurnIds: [turnId],
  };
}

export type InterviewEngineAction =
  | {
      type: 'ADVANCE_TURN';
      turnIndex: number;
      answer: string;
      usedHint?: boolean;
      silenceSec?: number;
      explicitSkip?: boolean;
      aiFollowUp?: string | null;
      seed?: number;
    };

/**
 * Single pure reducer governing question progression, topic threading,
 * anti-loop memory, idempotent turn locking, and "I don't know" recovery.
 */
export function interviewEngineReducer(
  state: InterviewEngineState,
  action: InterviewEngineAction
): InterviewEngineState {
  if (action.type !== 'ADVANCE_TURN') return state;

  // Idempotency lock: if this exact turnId was already generated, return unchanged!
  const nextTurnId = makeTurnId(state.sessionId, action.turnIndex);
  if (state.lockedTurnIds.includes(nextTurnId)) {
    return state;
  }

  const allHistory = [...state.recentSessionTexts, ...state.askedTexts];
  const askedSet = new Set(state.askedIds);
  const currentTopic = state.currentQuestion?.topicTag || 'general';
  const gap = detectKnowledgeGap({
    answer: action.answer,
    usedHint: action.usedHint,
    silenceSec: action.silenceSec,
    explicitSkip: action.explicitSkip,
    questionText: state.currentQuestion?.question,
  });

  // Update difficulty ladder (1..5): 2 good answers go up +1; gap drops -1 or -2
  let nextDiff = state.difficulty;
  let nextGoodStreak = state.goodStreak;
  let reaction = '';
  const nextRevisit = [...state.topicsToRevisit];
  let nextGapCount = state.knowledgeGapCount;

  if (gap) {
    const drop = state.difficulty >= 4 ? 2 : 1;
    nextDiff = Math.max(1, state.difficulty - drop) as 1 | 2 | 3 | 4 | 5;
    nextGoodStreak = 0;
    nextGapCount += 1;
    reaction = KIND_REACTIONS[action.turnIndex % KIND_REACTIONS.length];
    if (state.currentQuestion && !nextRevisit.includes(currentTopic)) {
      nextRevisit.push(currentTopic);
    }
  } else {
    const words = action.answer.trim().split(/\s+/).filter(Boolean).length;
    if (words >= 8) {
      nextGoodStreak += 1;
      if (nextGoodStreak >= 2 && nextDiff < 5) {
        nextDiff = Math.min(5, nextDiff + 1) as 1 | 2 | 3 | 4 | 5;
        nextGoodStreak = 0;
      }
    } else {
      nextGoodStreak = 0;
    }
  }

  const nextStage = getStageForIndex(state, action.turnIndex);
  const thread = !gap ? extractThreadCue(action.answer) : null;
  const nextRound: InterviewRoundKind | undefined = state.roundPlan
    ? state.roundPlan[action.turnIndex % state.roundPlan.length]
    : undefined;

  // Allow at most ONE follow-up per base question, only on core turns when NOT a gap
  let nextQ: StructuredQuestion | null = null;
  let isFollowUp = false;
  let nextPictureScene: PictureSceneId | undefined;
  let nextRoleplayBrief: string | undefined;

  const canFollowUp =
    !gap &&
    !state.isFollowUpTurn &&
    (!nextRound || nextRound === 'core');

  const candidateFollowUp =
    action.aiFollowUp && action.aiFollowUp.trim().length > 10
      ? action.aiFollowUp.trim()
      : state.track && canFollowUp && state.currentRound === 'core'
        ? generateAnswerAwareFollowUp(action.answer, state.currentQuestion?.question, state.track)
        : null;

  if (canFollowUp && candidateFollowUp && !isTooSimilar(candidateFollowUp, allHistory, 0.55)) {
    nextQ = {
      id: `${state.sessionId}_fu_${action.turnIndex}`,
      stage: nextStage,
      topicTag: thread?.topicTag || currentTopic,
      difficulty: nextDiff,
      level: state.level,
      question: candidateFollowUp,
      paraphrases: [candidateFollowUp, candidateFollowUp, candidateFollowUp],
      followUp: '',
    };
    isFollowUp = true;
  }

  if (!nextQ) {
    if (state.track && nextRound) {
      const picked = pickTrackCandidate({
        track: state.track,
        round: nextRound,
        level: state.level,
        targetStage: nextStage,
        targetDifficulty: nextDiff,
        askedIds: askedSet,
        allHistoryTexts: allHistory,
        seed: action.seed ?? action.turnIndex * 17 + 5,
      });
      nextQ = toStructuredQuestion(picked, state.level, nextStage);
      nextPictureScene = picked.pictureScene;
      nextRoleplayBrief = picked.roleplayBrief;
    } else {
      const picked = pickCandidate({
        level: state.level,
        targetStage: nextStage,
        targetDifficulty: nextDiff,
        askedIds: askedSet,
        allHistoryTexts: allHistory,
        preferredTopic: gap ? null : thread?.topicTag || null,
        avoidTopic: gap ? currentTopic : null,
        seed: action.seed ?? action.turnIndex * 17 + 5,
      });

      // Apply gentle natural topic bridge when threading from the user's real words
      let displayText = picked.question;
      if (thread && !gap && !displayText.toLowerCase().includes(thread.topicTag)) {
        const bridged = `${thread.phrase}. ${picked.question}`;
        if (!isTooSimilar(bridged, allHistory, 0.55)) {
          displayText = bridged;
        }
      }

      nextQ = { ...picked, question: displayText };
    }
  }

  return {
    ...state,
    turnIndex: action.turnIndex,
    difficulty: nextDiff,
    goodStreak: nextGoodStreak,
    currentRound: isFollowUp ? 'core' : nextRound,
    pictureScene: nextPictureScene,
    roleplayBrief: nextRoleplayBrief,
    askedIds: [...state.askedIds, nextQ.id],
    askedTexts: [...state.askedTexts, nextQ.question],
    currentQuestion: nextQ,
    currentTurnId: nextTurnId,
    isFollowUpTurn: isFollowUp,
    topicsToRevisit: nextRevisit,
    knowledgeGapCount: nextGapCount,
    lastReaction: reaction,
    lockedTurnIds: [...state.lockedTurnIds, nextTurnId],
  };
}
