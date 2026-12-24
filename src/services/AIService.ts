import type {
  AvatarEmotion,
  GroundedSource,
  InstituteGoal,
  QuizQuestion,
  ReportTip,
  StudentLevel,
  TopicType,
  TurnEval,
} from '@/src/types';
import { buildAuthHeaders } from '@/src/services/DataService';
import { computeDeterministicTurnScore } from '@/src/services/ScoringService';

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

async function callProxy<T extends { available?: boolean; source?: AiSourceMode }>(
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
  reaction: string;
  nextAction: 'followup' | 'next';
  spokenText: string;
  questionOnly: string;
  emotion: AvatarEmotion;
  qualityEstimate: number;
  summaryUpdate: string;
  source?: AiSourceMode;
}

export interface FinalizeReportAIResult {
  strengths: string[];
  weaknesses: string[];
  tips: ReportTip[];
  coachSummary: string;
  nextPractice: string[];
}

export interface CameraObsResult {
  eyeContact: 'good' | 'fair' | 'away';
  posture: 'upright' | 'slouching' | 'leaning';
  smile: 'warm' | 'neutral' | 'tense';
  notes: string;
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'like', 'just',
  'very', 'really', 'about', 'would', 'could', 'should', 'because', 'when',
  'what', 'your', 'mine', 'they', 'them', 'their', 'there', 'here', 'been',
  'were', 'will', 'also', 'into', 'some', 'more', 'much', 'many', 'good',
  'nice', 'well', 'yes', 'yeah', 'okay', 'um', 'uh', 'think', 'know', 'said',
]);

function extractTopicKeyword(answer: string): string | null {
  const words = String(answer || '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
  if (words.length === 0) return null;
  return words.sort((a, b) => b.length - a.length)[0];
}

function buildScriptedTurn(params: {
  level: StudentLevel;
  studentAnswer: string;
  allowFollowUp: boolean;
  nextBankQuestion: string;
  summary: string;
}): TurnAIResult {
  const raw = String(params.studentAnswer || '').trim();
  const words = raw.split(/\s+/).filter(Boolean);
  const isJunior = params.level === 'junior';

  // Silence or skipped
  if (!raw || words.length === 0) {
    const reaction = isJunior
      ? 'No worries at all! Let us try another fun question.'
      : 'That is okay — take a calm breath and let us move to the next question.';
    return {
      reaction,
      nextAction: 'next',
      spokenText: `${reaction} ${params.nextBankQuestion}`,
      questionOnly: params.nextBankQuestion,
      emotion: 'encouraging',
      qualityEstimate: 2,
      summaryUpdate: params.summary,
      source: 'scripted',
    };
  }

  // Unclear / gibberish / filler only
  if (/^(uh+|um+|hmm+|idk|i don'?t know|nothing|pass|skip|no idea|not sure)\.?$/i.test(raw)) {
    const reaction = isJunior
      ? 'That is totally fine! We can skip this one and talk about something fun.'
      : 'No problem at all. Let us try a different question so you can shine.';
    return {
      reaction,
      nextAction: 'next',
      spokenText: `${reaction} ${params.nextBankQuestion}`,
      questionOnly: params.nextBankQuestion,
      emotion: 'encouraging',
      qualityEstimate: 3,
      summaryUpdate: params.summary,
      source: 'scripted',
    };
  }

  const keyword = extractTopicKeyword(raw);

  // One-word or very short answer: gently ask them to say one more sentence (if follow-up allowed)
  if (words.length <= 2) {
    if (params.allowFollowUp && keyword) {
      const followUp = isJunior
        ? `Ooh, ${keyword}! Can you tell me one tiny reason why you like ${keyword}?`
        : `You mentioned ${keyword}. Could you tell me one short sentence about why that matters to you?`;
      return {
        reaction: isJunior ? `I heard ${keyword}!` : 'Thank you for starting.',
        nextAction: 'followup',
        spokenText: followUp,
        questionOnly: followUp,
        emotion: 'pleased',
        qualityEstimate: 4,
        summaryUpdate: `${params.summary} Mentioned ${keyword}.`.slice(-380),
        source: 'scripted',
      };
    }
    const reaction = isJunior
      ? `Nice answer! ${keyword ? `I like that you said ${keyword}.` : ''}`
      : 'Thank you for answering briefly.';
    return {
      reaction,
      nextAction: 'next',
      spokenText: `${reaction} ${params.nextBankQuestion}`,
      questionOnly: params.nextBankQuestion,
      emotion: 'encouraging',
      qualityEstimate: 4,
      summaryUpdate: params.summary,
      source: 'scripted',
    };
  }

  // Real answer: echo a real keyword from what the learner actually said
  if (params.allowFollowUp && keyword && words.length >= 6) {
    const q = isJunior
      ? `Wow, you told me about ${keyword}! Who do you share that with?`
      : `You mentioned ${keyword}. What is one example or lesson you took from that?`;
    const reaction = isJunior ? 'That sounds so fun!' : 'Thank you — that is a clear point.';
    return {
      reaction,
      nextAction: 'followup',
      spokenText: `${reaction} ${q}`,
      questionOnly: q,
      emotion: 'pleased',
      qualityEstimate: 7,
      summaryUpdate: `${params.summary} Spoke about ${keyword}.`.slice(-380),
      source: 'scripted',
    };
  }

  const reaction = keyword
    ? isJunior
      ? `Thanks for telling me about ${keyword}!`
      : `Thank you for sharing your thoughts about ${keyword}.`
    : isJunior
      ? 'Great job speaking!'
      : 'Thank you for that clear answer.';

  return {
    reaction,
    nextAction: 'next',
    spokenText: `${reaction} ${params.nextBankQuestion}`,
    questionOnly: params.nextBankQuestion,
    emotion: words.length >= 10 ? 'pleased' : 'encouraging',
    qualityEstimate: Math.min(9, Math.max(4, Math.round(words.length / 4) + 3)),
    summaryUpdate: `${params.summary} ${keyword ? `Talked about ${keyword}.` : ''}`.slice(-380),
    source: 'scripted',
  };
}

export const AIService = {
  async nextTurn(params: {
    level: StudentLevel;
    goal: InstituteGoal;
    topicType: TopicType;
    questionIndex: number;
    limit: number | null;
    allowFollowUp: boolean;
    difficulty: number;
    summary: string;
    studentAnswer: string;
    nextBankQuestion: string;
    askedQuestions?: string[];
    interviewerStyle?: string;
  }): Promise<TurnAIResult> {
    const remote = await callProxy<TurnAIResult & { available?: boolean }>('turn', params, 10000);
    if (remote && remote.questionOnly) {
      return { ...remote, source: 'provider' };
    }
    return buildScriptedTurn(params);
  },

  async getHint(question: string, level?: StudentLevel): Promise<string> {
    const r = await callProxy<{ text?: string; available?: boolean }>('hint', { question }, 7000);
    if (r?.text) return r.text;
    if (level === 'junior') {
      return 'Try starting with: "I really like..." and say one fun thing!';
    }
    return 'Start with one clear sentence ("In my experience..." or "I prefer..."), then give one short example.';
  },

  async evalTurn(level: StudentLevel, question: string, answer: string): Promise<TurnEval | null> {
    const clean = answer.trim();
    if (!clean) return null;
    const remote = await callProxy<TurnEval & { available?: boolean }>(
      'eval-turn',
      { level, question, answer: clean },
      10000
    );
    if (remote && typeof remote.score === 'number') {
      return remote;
    }
    // Honest deterministic scripted evaluation (no fake AI claim)
    const det = computeDeterministicTurnScore(question, clean, level);
    const words = clean.split(/\s+/).filter(Boolean);
    const note =
      words.length < 4
        ? 'Try adding one more short sentence to share a clear reason or example.'
        : 'Clear effort! Keep speaking in steady, complete sentences.';
    const improved =
      words.length < 4
        ? `For example: "${clean.replace(/\.$/, '')}, because it helps me learn and enjoy my day."`
        : clean;
    return {
      score: det,
      mistakes: [],
      note,
      modelAnswer: improved,
    };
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
      advice:
        level === 'junior'
          ? 'Speak slowly, smile, and answer in one or two happy full sentences. Great listening makes great speaking!'
          : 'Pause briefly before answering, structure your point with one concrete example, and finish cleanly instead of trailing off.',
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
