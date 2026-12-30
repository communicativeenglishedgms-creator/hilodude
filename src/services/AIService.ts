import type {
  AvatarEmotion,
  ClassifiedTurnResult,
  GroundedSource,
  InstituteGoal,
  InterviewAnswerCategory,
  QuizQuestion,
  ReportTip,
  StudentLevel,
  TopicType,
  TurnEval,
} from '@/src/types';
import { buildAuthHeaders } from '@/src/services/DataService';
import {
  classifyInterviewAnswer,
  type AnswerRelevanceCategory,
} from '@/src/utils/answerRelevance';

export type AiSourceMode = 'provider' | 'scripted';

let lastAiSource: AiSourceMode = 'scripted';
const sourceListeners = new Set<(mode: AiSourceMode) => void>();

export function getLastAiSource(): AiSourceMode {
  return lastAiSource;
}

export function onAiSourceChange(cb: (mode: AiSourceMode) => void): () => void {
  sourceListeners.add(cb);
  cb(lastAiSource);
  return () => sourceListeners.delete(cb);
}

function setAiSource(mode: AiSourceMode) {
  if (lastAiSource !== mode) {
    lastAiSource = mode;
    sourceListeners.forEach((cb) => cb(mode));
  }
}

async function callProxy<T extends { available?: boolean; source?: string }>(
  action: string,
  payload: Record<string, unknown>,
  timeoutMs = 12000
): Promise<T | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch('/api/ai', {
      method: 'POST',
      credentials: 'include',
      headers: buildAuthHeaders(),
      body: JSON.stringify({ action, payload }),
      signal: controller.signal,
    });
    if (!res.ok) {
      setAiSource('scripted');
      return null;
    }
    const data = (await res.json()) as T;
    if (data && data.available === false) {
      setAiSource('scripted');
      return null;
    }
    setAiSource(data?.source === 'provider' ? 'provider' : 'scripted');
    return data;
  } catch {
    setAiSource('scripted');
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export interface TurnAIResult {
  category: InterviewAnswerCategory;
  evidence_from_answer: string;
  score: number;
  next_action: 'followup' | 'clarify' | 'redirect' | 'next' | 'close';
  reply: string;
  reaction: string;
  nextAction: 'followup' | 'next';
  spokenText: string;
  questionOnly: string;
  emotion: AvatarEmotion;
  qualityEstimate: number;
  summaryUpdate: string;
  source?: AiSourceMode;
  needsRetry?: boolean;
  gradeLater?: boolean;
  fallbackReason?: string;
  errorMessage?: string;
  relevanceCategory?: AnswerRelevanceCategory;
  praisedDetail?: string;
  retrySameQuestion?: boolean;
  movedOnAfterMaxTries?: boolean;
}

export interface FinalizeReportAIResult {
  strengths: string[];
  weaknesses: string[];
  tips: ReportTip[];
  coachSummary: string;
  nextPractice: string[];
}

export interface EvaluateInterviewEndResult {
  available: boolean;
  limitReached?: boolean;
  pendingAiReview?: boolean;
  usedToday?: number;
  dailyLimit?: number;
  source: 'provider' | 'scripted';
  message?: string;
  overallScore?: number;
  coachSummary?: string;
  strengths?: string[];
  weaknesses?: string[];
  tips?: ReportTip[];
  nextPractice?: string[];
  turns?: Array<{
    turnIndex: number;
    score: number;
    note: string;
    mistakes: Array<{ original: string; corrected: string; explanation: string; type: string }>;
    modelAnswer: string;
  }>;
}

export interface CameraObsResult {
  eyeContact: 'good' | 'fair' | 'away';
  posture: 'upright' | 'slouching' | 'leaning';
  smile: 'warm' | 'neutral' | 'tense';
  notes: string;
}

const RUDE_PATTERN =
  /\b(shut up|stupid|idiot|dumb|hate you|fuck|shit|bitch|asshole|bastard|loser|go away|useless)\b/i;

const DONT_KNOW_PATTERN =
  /\b(i don'?t know|idk|no idea|not sure|i have no clue|can'?t answer|cannot answer|skip this|pass on this)\b|^(uh+|um+|hmm+|nothing|pass|skip|none)\.?$/i;

const CLARIFICATION_PATTERN =
  /\b(repeat that|say that again|pardon|what do you mean|can you explain|could you clarify|didn'?t understand|don'?t understand|speak slower|rephrase)\b/i;

const KEYBOARD_MASH_WORDS = new Set([
  'asdf', 'asdfg', 'asdfgh', 'qwerty', 'zxcv', 'zxcvb', 'hjkl', 'jkl', 'blah', 'lalala', 'test', 'testing', 'abc', 'abcd', 'xyz',
]);

function looksLikeGibberish(raw: string): boolean {
  const words = raw
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return true;
  let suspect = 0;
  for (const w of words) {
    if (KEYBOARD_MASH_WORDS.has(w)) {
      suspect += 1;
      continue;
    }
    if (/(.)\1{3,}/.test(w)) {
      suspect += 1;
      continue;
    }
    if (w.length >= 4 && !/[aeiouy]/.test(w)) {
      suspect += 1;
    }
  }
  return suspect > 0 && suspect / words.length >= 0.5;
}

/**
 * Honest deterministic pre-classifier for clear non-answer categories.
 * NEVER praises silence, gibberish, rude messages, "I don't know", or clarification requests.
 * Returns null for substantive answers so they can be strictly graded by the server AI provider.
 */
export function preClassifyInterviewAnswer(params: {
  question: string;
  studentAnswer: string;
  level: StudentLevel;
  nextBankQuestion: string;
  summary: string;
}): ClassifiedTurnResult | null {
  const raw = String(params.studentAnswer || '').trim();
  const words = raw.split(/\s+/).filter(Boolean);
  const isJunior = params.level === 'junior';

  if (!raw || words.length === 0) {
    return {
      category: 'silence',
      evidence_from_answer: '(No spoken or typed answer received)',
      score: 0,
      next_action: 'next',
      reply: isJunior
        ? 'No problem — I did not hear an answer that time. Let us try the next question.'
        : 'I did not hear a response on that question, so I scored it 0. Let us move forward.',
      emotion: 'neutral',
      summaryUpdate: params.summary,
      source: 'rule-based',
    };
  }

  if (RUDE_PATTERN.test(raw)) {
    return {
      category: 'rude',
      evidence_from_answer: `Flagged disrespectful phrasing in: "${raw.slice(0, 80)}"`,
      score: 0,
      next_action: 'redirect',
      reply: isJunior
        ? 'Let us use kind, respectful words in our practice room. Please try answering again politely.'
        : 'Please keep our conversation respectful. In a real interview, rude language ends the round immediately. Please rephrase politely.',
      emotion: 'concerned',
      summaryUpdate: `${params.summary} [Redirected disrespectful tone.]`.slice(-400),
      source: 'rule-based',
    };
  }

  if (CLARIFICATION_PATTERN.test(raw)) {
    return {
      category: 'clarification',
      evidence_from_answer: `Asked to clarify or repeat: "${raw.slice(0, 80)}"`,
      score: 4,
      next_action: 'clarify',
      reply: isJunior
        ? `Of course! In simple words: ${params.question}`
        : `Happy to repeat clearly: ${params.question}`,
      emotion: 'encouraging',
      summaryUpdate: params.summary,
      source: 'rule-based',
    };
  }

  if (DONT_KNOW_PATTERN.test(raw)) {
    return {
      category: 'dont_know',
      evidence_from_answer: `Explicitly stated unsure / skipped: "${raw.slice(0, 80)}"`,
      score: 1,
      next_action: 'next',
      reply: isJunior
        ? 'Thank you for being honest! We will skip this one and try a different question.'
        : 'Thanks for saying honestly that you are unsure. I cannot give points for a skipped answer, so let us move on.',
      emotion: 'neutral',
      summaryUpdate: `${params.summary} [Unsure/skipped previous question.]`.slice(-400),
      source: 'rule-based',
    };
  }

  if (looksLikeGibberish(raw)) {
    return {
      category: 'off-topic',
      evidence_from_answer: `Unintelligible / random text detected: "${raw.slice(0, 80)}"`,
      score: 0,
      next_action: 'redirect',
      reply: isJunior
        ? 'That sounded scrambled! Could you say a real short sentence answering my question?'
        : 'That reply looks like random or unclear text rather than an answer to the question. Please give a clear answer.',
      emotion: 'thoughtful',
      summaryUpdate: params.summary,
      source: 'rule-based',
    };
  }

  // Real words present -> pass through to strict server AI classification (NO fake praise fallback!)
  return null;
}

export const AIService = {
  async nextTurn(params: {
    level: StudentLevel;
    goal: InstituteGoal;
    topicType: TopicType;
    topicId?: string;
    attemptCount?: number;
    questionIndex: number;
    limit: number | null;
    allowFollowUp: boolean;
    difficulty: number;
    summary: string;
    studentAnswer: string;
    nextBankQuestion: string;
    currentQuestion?: string;
    askedQuestions?: string[];
    interviewerStyle?: string;
    strictness?: string;
    roundMode?: 'Friendly' | 'Job' | 'Challenge';
    recentTurns?: Array<{ q: string; a: string }>;
  }): Promise<TurnAIResult> {
    const attemptCount = Math.max(1, Number(params.attemptCount || 1));
    const currentQ = params.currentQuestion || params.nextBankQuestion;

    // 1. Always classify relevance deterministically BEFORE replying or calling AI
    const relevance = classifyInterviewAnswer({
      question: currentQ,
      answer: params.studentAnswer,
      topicId: params.topicId || params.topicType,
      attemptCount,
      neutralOnly: false,
    });

    // Block rude, unclear/gibberish, too_short, and off_topic IMMEDIATELY so they never get praised
    if (
      relevance.category === 'rude' ||
      relevance.category === 'unclear' ||
      relevance.category === 'too_short' ||
      relevance.category === 'off_topic'
    ) {
      const stay = relevance.retrySameQuestion;
      const targetQ = stay ? currentQ : params.nextBankQuestion;
      return {
        category: relevance.legacyCategory,
        evidence_from_answer: relevance.matchedKeywords.length > 0
          ? `Keywords: ${relevance.matchedKeywords.join(', ')}`
          : `Classified as ${relevance.category} (try ${attemptCount})`,
        score: relevance.score,
        next_action: stay ? 'redirect' : 'next',
        reply: relevance.reply,
        reaction: relevance.reply,
        nextAction: stay ? 'followup' : 'next',
        spokenText: stay ? relevance.reply : `${relevance.reply} ${targetQ}`,
        questionOnly: targetQ,
        emotion: relevance.category === 'rude' ? 'concerned' : 'thoughtful',
        qualityEstimate: relevance.score,
        summaryUpdate: params.summary,
        source: 'scripted',
        needsRetry: stay,
        relevanceCategory: relevance.category,
        praisedDetail: '',
        retrySameQuestion: stay,
        movedOnAfterMaxTries: relevance.movedOnAfterMaxTries,
      };
    }

    // 2. Relevant or partly relevant -> single call to server AI (strict prompt: only praise relevant + named detail)
    const remote = await callProxy<
      TurnAIResult & {
        available?: boolean;
        gradeLater?: boolean;
        fallbackReason?: string;
        relevanceCategory?: AnswerRelevanceCategory;
        praisedDetail?: string;
      }
    >(
      'turn',
      {
        ...params,
        attemptCount,
        relevanceCategory: relevance.category,
        matchedKeywords: relevance.matchedKeywords.slice(0, 6),
        recentTurns: Array.isArray(params.recentTurns) ? params.recentTurns.slice(-2) : [],
      },
      6000
    );
    if (remote && remote.available !== false && remote.category) {
      const serverRel = remote.relevanceCategory || relevance.category;
      const rawReply = String(remote.spokenText || remote.reply || params.nextBankQuestion);
      // Safety strip: never allow generic "amazing input" style praise through
      const safeReply = /\bamazing\s+input\b/i.test(rawReply)
        ? relevance.reply
        : rawReply;
      const stay = Boolean(remote.retrySameQuestion) && attemptCount < 2;
      const qOnly = stay ? currentQ : remote.questionOnly || safeReply;
      return {
        ...remote,
        reply: safeReply,
        reaction: '',
        spokenText: safeReply,
        questionOnly: qOnly,
        qualityEstimate: serverRel === 'relevant' ? (remote.score ?? relevance.score) : Math.min(remote.score ?? relevance.score, 6),
        nextAction: stay || remote.next_action === 'followup' || remote.next_action === 'clarify' || remote.next_action === 'redirect' ? 'followup' : 'next',
        source: 'provider',
        needsRetry: stay,
        gradeLater: false,
        relevanceCategory: serverRel,
        praisedDetail: serverRel === 'relevant' ? (remote.praisedDetail || relevance.praisedDetail) : '',
        retrySameQuestion: stay,
        movedOnAfterMaxTries: Boolean(remote.movedOnAfterMaxTries),
      };
    }

    // 3. No Gemini -> strictly keyword-based NEUTRAL reply (NEVER praise without Gemini!)
    const neutral = classifyInterviewAnswer({
      question: currentQ,
      answer: params.studentAnswer,
      topicId: params.topicId || params.topicType,
      attemptCount,
      neutralOnly: true,
    });
    return {
      category: neutral.legacyCategory,
      evidence_from_answer: neutral.matchedKeywords.length > 0
        ? `Matched: ${neutral.matchedKeywords.slice(0, 5).join(', ')}`
        : 'Checked offline by keyword relevance.',
      score: neutral.score,
      next_action: 'next',
      reply: neutral.reply,
      reaction: neutral.reply,
      nextAction: 'next',
      spokenText: `${neutral.reply} ${params.nextBankQuestion}`.trim(),
      questionOnly: params.nextBankQuestion,
      emotion: 'neutral',
      qualityEstimate: neutral.score,
      summaryUpdate: params.summary,
      source: 'scripted',
      needsRetry: false,
      gradeLater: true,
      fallbackReason: remote?.fallbackReason || 'error',
      errorMessage: 'Keyword fallback (no praise)',
      relevanceCategory: neutral.category,
      praisedDetail: '',
      retrySameQuestion: false,
      movedOnAfterMaxTries: false,
    };
  },

  async getHint(_question: string, level?: StudentLevel): Promise<string> {
    if (level === 'junior') {
      return 'Try starting with: "I really like..." and give one clear reason.';
    }
    return 'Start with a direct answer to the question, then support it with one specific example.';
  },

  async evalTurn(level: StudentLevel, question: string, answer: string): Promise<TurnEval | null> {
    const clean = answer.trim();
    const pre = preClassifyInterviewAnswer({
      question,
      studentAnswer: clean,
      level,
      nextBankQuestion: '',
      summary: '',
    });
    if (pre) {
      return {
        score: pre.score,
        mistakes: [],
        note: `${pre.category}: ${pre.evidence_from_answer}`,
        modelAnswer: '',
      };
    }

    const remote = await callProxy<TurnEval & { available?: boolean; evidence_from_answer?: string; category?: string }>(
      'eval-turn',
      { level, question, answer: clean },
      12000
    );
    if (remote && typeof remote.score === 'number') {
      return {
        score: remote.score,
        mistakes: Array.isArray(remote.mistakes) ? remote.mistakes : [],
        note: remote.evidence_from_answer
          ? `[${remote.category || 'graded'}] ${remote.evidence_from_answer} — ${remote.note || ''}`
          : remote.note || '',
        modelAnswer: remote.modelAnswer || '',
      };
    }
    // Honest null when AI grading is unavailable (NEVER return fake encouraging text!)
    return null;
  },

  async finalizeReport(payload: {
    level: StudentLevel;
    goal: InstituteGoal;
    avgTurnScore: number;
    wpm: number;
    fillerWords: Record<string, number>;
    mistakeCount: number;
    notes: string[];
  }): Promise<FinalizeReportAIResult | null> {
    const remote = await callProxy<FinalizeReportAIResult & { available?: boolean }>(
      'finalize-report',
      payload,
      10000
    );
    if (remote && Array.isArray(remote.strengths)) {
      return remote;
    }
    return null;
  },

  /**
   * Single end-of-interview Gemini call grading ALL answers together.
   * Respects the editable per-user daily limit (default 2/day). Never throws.
   */
  async evaluateInterviewEnd(payload: {
    track: string;
    level: StudentLevel;
    turns: Array<{ turnIndex: number; question: string; answer: string; skipped: boolean }>;
  }): Promise<EvaluateInterviewEndResult> {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        credentials: 'include',
        headers: buildAuthHeaders(),
        body: JSON.stringify({ action: 'evaluate-interview', payload }),
        signal: controller.signal,
      });
      if (!res.ok) {
        setAiSource('scripted');
        return { available: false, pendingAiReview: true, source: 'scripted' };
      }
      const data = (await res.json()) as EvaluateInterviewEndResult;
      setAiSource(data?.available && data?.source === 'provider' ? 'provider' : 'scripted');
      return {
        ...data,
        available: Boolean(data?.available),
        pendingAiReview: Boolean(data?.pendingAiReview ?? !data?.available),
        source: data?.available && data?.source === 'provider' ? 'provider' : 'scripted',
      };
    } catch {
      setAiSource('scripted');
      return { available: false, pendingAiReview: true, source: 'scripted' };
    } finally {
      window.clearTimeout(timer);
    }
  },

  // Camera frames are NEVER uploaded to any server or third-party AI.
  async observeFrame(_imageBase64: string): Promise<CameraObsResult | null> {
    return null;
  },

  async getWebCoachAdvice(
    institute: InstituteGoal,
    level: StudentLevel,
    topicType: TopicType,
    weaknesses: string[]
  ): Promise<{ advice: string; sources: GroundedSource[]; source: AiSourceMode }> {
    const remote = await callProxy<{ advice?: string; sources?: GroundedSource[]; available?: boolean }>(
      'web-coach',
      { institute, level, topicType, weaknesses },
      10000
    );
    if (remote?.advice) {
      return { advice: remote.advice, sources: remote.sources || [], source: 'provider' };
    }
    return {
      advice: 'Connect a server AI provider (AI_PROVIDER + AI_API_KEY) for live personalized interview coaching.',
      sources: [],
      source: 'scripted',
    };
  },

  async generateQuiz(topic: string, level: StudentLevel | 'all', count: number): Promise<QuizQuestion[]> {
    const r = await callProxy<{ questions?: Array<Omit<QuizQuestion, 'id'>>; available?: boolean }>(
      'generate-quiz',
      { topic, level, count },
      18000
    );
    if (!r?.questions?.length) {
      throw new Error('No external AI provider is configured yet. Add AI_PROVIDER and AI_API_KEY on the server to generate quizzes.');
    }
    return r.questions.map((q, i) => ({
      ...q,
      id: `ai_q_${Date.now()}_${i}`,
      options: q.options.slice(0, 4),
      correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex) || 0)),
    }));
  },

  async getWeakAreasSummary(stats: unknown): Promise<string> {
    const r = await callProxy<{ summary?: string; available?: boolean }>('weak-areas-summary', { stats }, 10000);
    return r?.summary || '';
  },
};
