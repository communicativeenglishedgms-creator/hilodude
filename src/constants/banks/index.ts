import type { CheckedBankQuestion, QuestionAge, QuestionDifficulty } from './types';
import {
  POS_ADJECTIVES_BANK,
  POS_NOUNS_BANK,
  POS_PRONOUNS_BANK,
  POS_VERBS_BANK,
} from './partsOfSpeechBanks';
import {
  SB_ARTICLES_BANK,
  SB_SENTENCE_TYPES_BANK,
  SB_STRUCTURE_BANK,
  SB_SUBJECT_PREDICATE_BANK,
} from './sentenceBasicsBanks';
import {
  TEN_FUTURE_BANK,
  TEN_PAST_BANK,
  TEN_PERFECT_CONTINUOUS_BANK,
  TEN_PRESENT_BANK,
} from './tensesBanks';
import {
  TRI_ACTIVE_PASSIVE_BANK,
  TRI_CONJUNCTIONS_BANK,
  TRI_MODALS_BANK,
  TRI_PREPOSITIONS_BANK,
} from './trickyBanks';
import {
  SPK_EVERYDAY_BANK,
  SPK_INTERVIEW_BANK,
  SPK_INTRO_BANK,
  SPK_QUESTIONS_BANK,
} from './speakingBanks';
import {
  MIS_CONFUSED_BANK,
  MIS_SPOKEN_BANK,
  MIS_STRUCTURES_BANK,
  MIS_SVA_BANK,
} from './mistakesBanks';

export type {
  BankQuestionType,
  CheckedBankQuestion,
  QuestionAge,
  QuestionDifficulty,
} from './types';

export const LESSON_BANKS: Record<string, CheckedBankQuestion[]> = {
  'pos-nouns': POS_NOUNS_BANK,
  'pos-pronouns': POS_PRONOUNS_BANK,
  'pos-verbs': POS_VERBS_BANK,
  'pos-adjectives': POS_ADJECTIVES_BANK,
  'sb-structure': SB_STRUCTURE_BANK,
  'sb-subject-predicate': SB_SUBJECT_PREDICATE_BANK,
  'sb-sentence-types': SB_SENTENCE_TYPES_BANK,
  'sb-articles': SB_ARTICLES_BANK,
  'ten-present': TEN_PRESENT_BANK,
  'ten-past': TEN_PAST_BANK,
  'ten-future': TEN_FUTURE_BANK,
  'ten-perfect-continuous': TEN_PERFECT_CONTINUOUS_BANK,
  'tri-prepositions': TRI_PREPOSITIONS_BANK,
  'tri-conjunctions': TRI_CONJUNCTIONS_BANK,
  'tri-modals': TRI_MODALS_BANK,
  'tri-active-passive': TRI_ACTIVE_PASSIVE_BANK,
  'spk-everyday': SPK_EVERYDAY_BANK,
  'spk-questions': SPK_QUESTIONS_BANK,
  'spk-intro': SPK_INTRO_BANK,
  'spk-interview': SPK_INTERVIEW_BANK,
  'mis-confused': MIS_CONFUSED_BANK,
  'mis-sva': MIS_SVA_BANK,
  'mis-structures': MIS_STRUCTURES_BANK,
  'mis-spoken': MIS_SPOKEN_BANK,
};

export const ALL_LESSON_BANK_QUESTIONS: CheckedBankQuestion[] = Object.values(LESSON_BANKS).flat();

/**
 * Practice banks grouped by skill/type — each has >= 40 checked unique questions
 * drawn cleanly from the lesson banks without duplicate prompts.
 */
function uniqueByPrompt(items: CheckedBankQuestion[], bankId: string): CheckedBankQuestion[] {
  const seen = new Set<string>();
  const out: CheckedBankQuestion[] = [];
  for (const item of items) {
    const key = `${item.type}:${item.prompt.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...item, bankId });
  }
  return out;
}

export const PRACTICE_TYPE_BANKS: Record<string, CheckedBankQuestion[]> = {
  articles: uniqueByPrompt(
    [...SB_ARTICLES_BANK, ...SB_STRUCTURE_BANK.filter((q) => q.difficulty !== 'hard')],
    'practice-articles'
  ).slice(0, 48),
  prepositions: uniqueByPrompt(
    [...TRI_PREPOSITIONS_BANK, ...MIS_STRUCTURES_BANK.filter((q) => q.type !== 'reorder_words')],
    'practice-prepositions'
  ).slice(0, 48),
  tenses: uniqueByPrompt(
    [...TEN_PRESENT_BANK, ...TEN_PAST_BANK, ...TEN_FUTURE_BANK, ...TEN_PERFECT_CONTINUOUS_BANK],
    'practice-tenses'
  ),
  'subject-verb': uniqueByPrompt(
    [...SB_SUBJECT_PREDICATE_BANK, ...MIS_SVA_BANK],
    'practice-subject-verb'
  ),
  'word choice': uniqueByPrompt(
    [...POS_ADJECTIVES_BANK, ...MIS_CONFUSED_BANK, ...MIS_SPOKEN_BANK],
    'practice-word-choice'
  ),
  speaking: uniqueByPrompt(
    [...SPK_EVERYDAY_BANK, ...SPK_INTRO_BANK, ...SPK_INTERVIEW_BANK],
    'practice-speaking'
  ),
  grammar: uniqueByPrompt(
    [...POS_NOUNS_BANK, ...POS_PRONOUNS_BANK, ...SB_SENTENCE_TYPES_BANK, ...TRI_CONJUNCTIONS_BANK, ...TRI_MODALS_BANK, ...TRI_ACTIVE_PASSIVE_BANK],
    'practice-grammar'
  ),
  reorder_words: uniqueByPrompt(
    ALL_LESSON_BANK_QUESTIONS.filter((q) => q.type === 'reorder_words'),
    'practice-reorder-words'
  ),
  listen_choose: uniqueByPrompt(
    ALL_LESSON_BANK_QUESTIONS.filter((q) => q.type === 'listen_choose'),
    'practice-listen-choose'
  ),
  speak_answer: uniqueByPrompt(
    ALL_LESSON_BANK_QUESTIONS.filter((q) => q.type === 'speak_answer'),
    'practice-speak-answer'
  ),
  mixed_all: ALL_LESSON_BANK_QUESTIONS,
};

export function getLessonBank(
  lessonId: string,
  opts?: { age?: QuestionAge; difficulty?: QuestionDifficulty }
): CheckedBankQuestion[] {
  const full = LESSON_BANKS[lessonId] || [];
  if (!opts?.age && !opts?.difficulty) return full;
  const filtered = full.filter(
    (q) =>
      (!opts.age || q.age === opts.age) &&
      (!opts.difficulty || q.difficulty === opts.difficulty)
  );
  return filtered.length >= 5 ? filtered : full;
}

export function getBankSummaryCounts(): {
  lessonBankCount: number;
  lessonTotalQuestions: number;
  practiceTypeCounts: Record<string, number>;
  lessonCounts: Record<string, number>;
} {
  const lessonCounts: Record<string, number> = {};
  for (const [id, qs] of Object.entries(LESSON_BANKS)) {
    lessonCounts[id] = qs.length;
  }
  const practiceTypeCounts: Record<string, number> = {};
  for (const [id, qs] of Object.entries(PRACTICE_TYPE_BANKS)) {
    practiceTypeCounts[id] = qs.length;
  }
  return {
    lessonBankCount: Object.keys(LESSON_BANKS).length,
    lessonTotalQuestions: ALL_LESSON_BANK_QUESTIONS.length,
    practiceTypeCounts,
    lessonCounts,
  };
}
