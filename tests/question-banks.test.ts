import assert from 'node:assert/strict';
import {
  ALL_LESSON_BANK_QUESTIONS,
  LESSON_BANKS,
  PRACTICE_TYPE_BANKS,
} from '../src/constants/banks/index.ts';
import type { CheckedBankQuestion } from '../src/constants/banks/types.ts';
import { QUIZ_BANK_JUNIOR } from '../src/constants/quizBankJunior.ts';
import { QUIZ_BANK_SCHOOL } from '../src/constants/quizBankSchool.ts';
import { QUIZ_BANK_COLLEGE } from '../src/constants/quizBankCollege.ts';
import {
  ASK_INTERVIEWER_BANK,
  PICTURE_BANK,
  ROLEPLAY_BANK,
  TRACK_CORE_BANKS,
  WARMUP_BANK,
  generateAnswerAwareFollowUp,
  getInterviewBankCounts,
} from '../src/constants/interviewBanks.ts';
import {
  bankQuestionToQuizQuestion,
  checkReorderAnswer,
  checkSpeakAnswer,
  selectNextQuestions,
  type SeenMap,
} from '../src/utils/questionSelector.ts';

function normText(s: string): string {
  return String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function checkFourOptionQuality(
  bankName: string,
  items: Array<{ options?: string[]; correctIndex?: number }>
) {
  const fourOpt = items.filter(
    (q) => Array.isArray(q.options) && q.options.length === 4 && typeof q.correctIndex === 'number'
  );
  if (fourOpt.length === 0) return;

  const posCounts = [0, 0, 0, 0];
  let strictlyLongestCount = 0;

  for (const q of fourOpt) {
    const opts = q.options!;
    const ci = q.correctIndex!;
    assert.ok(ci >= 0 && ci <= 3, `${bankName}: invalid correctIndex ${ci}`);
    posCounts[ci] += 1;

    const lengths = opts.map((o) => o.trim().length);
    const correctLen = lengths[ci];
    const maxOtherLen = Math.max(...lengths.filter((_, idx) => idx !== ci));
    if (correctLen > maxOtherLen) {
      strictlyLongestCount += 1;
    }
  }

  const spread = Math.max(...posCounts) - Math.min(...posCounts);
  const maxAllowedSpread = Math.max(2, Math.ceil(fourOpt.length * 0.01));
  assert.ok(
    spread <= maxAllowedSpread,
    `${bankName}: unbalanced correctIndex distribution ${JSON.stringify(posCounts)} (spread=${spread}, max=${maxAllowedSpread})`
  );

  const longestRate = strictlyLongestCount / fourOpt.length;
  assert.ok(
    longestRate <= 0.3,
    `${bankName}: correct option is strictly longest ${(longestRate * 100).toFixed(1)}% (${strictlyLongestCount}/${fourOpt.length}), max allowed is 30.0%`
  );
}

// 1. All 24 lesson banks: >= 40 checked unique questions, valid fields, all 5 types
const lessonIds = Object.keys(LESSON_BANKS);
assert.equal(lessonIds.length, 24, `Expected 24 lesson banks, found ${lessonIds.length}`);

const validAges = new Set(['junior', 'school', 'college']);
const validDiffs = new Set(['easy', 'medium', 'hard']);
const seenTypes = new Set<string>();

for (const [lessonId, questions] of Object.entries(LESSON_BANKS)) {
  assert.ok(
    questions.length >= 40,
    `Lesson bank ${lessonId} has ${questions.length} questions (expected >= 40)`
  );

  const seenIds = new Set<string>();
  const seenPrompts = new Set<string>();

  for (const q of questions as CheckedBankQuestion[]) {
    assert.ok(q.id && !seenIds.has(q.id), `${lessonId}: duplicate or missing id ${q.id}`);
    seenIds.add(q.id);

    const promptKey = `${q.type}:${normText(q.prompt)}:${normText(q.listenText || '')}:${normText(q.answer || '')}`;
    assert.ok(!seenPrompts.has(promptKey), `${lessonId}: duplicate prompt "${q.prompt}"`);
    seenPrompts.add(promptKey);

    assert.ok(q.explanation && q.explanation.trim().length >= 8, `${lessonId}/${q.id}: missing explanation`);
    assert.ok(validAges.has(q.age), `${lessonId}/${q.id}: invalid age ${q.age}`);
    assert.ok(validDiffs.has(q.difficulty), `${lessonId}/${q.id}: invalid difficulty ${q.difficulty}`);
    seenTypes.add(q.type);

    if (q.type === 'mcq' || q.type === 'fill_blank' || q.type === 'listen_choose') {
      assert.equal(q.options?.length, 4, `${lessonId}/${q.id}: must have 4 options`);
      const optSet = new Set(q.options!.map((o) => o.trim().toLowerCase().replace(/\s+/g, ' ')));
      assert.equal(optSet.size, 4, `${lessonId}/${q.id}: duplicate options found`);
      if (q.type === 'listen_choose') {
        assert.ok(q.listenText && q.listenText.trim().length >= 3, `${lessonId}/${q.id}: missing listenText`);
      }
    } else if (q.type === 'reorder_words') {
      assert.ok(Array.isArray(q.words) && q.words.length >= 3, `${lessonId}/${q.id}: missing words[]`);
      assert.ok(q.answer && q.answer.trim().length >= 5, `${lessonId}/${q.id}: missing answer`);
    } else if (q.type === 'speak_answer') {
      assert.ok(
        Array.isArray(q.acceptKeywords) && q.acceptKeywords.length >= 1,
        `${lessonId}/${q.id}: missing acceptKeywords`
      );
    }
  }

  checkFourOptionQuality(`LESSON_BANKS.${lessonId}`, questions);
}

for (const expectedType of ['mcq', 'fill_blank', 'reorder_words', 'listen_choose', 'speak_answer']) {
  assert.ok(seenTypes.has(expectedType), `Missing question type "${expectedType}" across lesson banks`);
}

// 2. PRACTICE_TYPE_BANKS: >= 40 unique each
for (const [practiceId, questions] of Object.entries(PRACTICE_TYPE_BANKS)) {
  assert.ok(
    questions.length >= 40,
    `PRACTICE_TYPE_BANKS.${practiceId} has ${questions.length} questions (expected >= 40)`
  );
  const keys = new Set<string>();
  for (const q of questions) {
    const key = `${q.type}:${normText(q.prompt)}:${normText(q.listenText || '')}:${normText(q.answer || '')}`;
    assert.ok(!keys.has(key), `PRACTICE_TYPE_BANKS.${practiceId}: duplicate prompt "${q.prompt}"`);
    keys.add(key);
  }
}

// Overall mixed length-bias sanity check (should sit near chance ~25%)
checkFourOptionQuality('ALL_LESSON_BANK_QUESTIONS', ALL_LESSON_BANK_QUESTIONS);

// 3. Legacy quiz banks: zero duplicates, balanced positions, <= 30% strictly longest
for (const [name, bank] of [
  ['QUIZ_BANK_JUNIOR', QUIZ_BANK_JUNIOR],
  ['QUIZ_BANK_SCHOOL', QUIZ_BANK_SCHOOL],
  ['QUIZ_BANK_COLLEGE', QUIZ_BANK_COLLEGE],
] as const) {
  assert.ok(bank.length >= 100, `${name} too small (${bank.length})`);
  const seenPrompts = new Set<string>();
  for (const q of bank) {
    const key = normText(q.prompt);
    assert.ok(!seenPrompts.has(key), `${name}: duplicate prompt "${q.prompt}"`);
    seenPrompts.add(key);
  }
  checkFourOptionQuality(name, bank);
}

// 4. Question selector: non-repeat until exhausted, wrong-first resurfacing, balanced shuffle
const samplePool = LESSON_BANKS['pos-nouns'].map(bankQuestionToQuizQuestion);
const seenMap: SeenMap = {};
const pickedAllIds = new Set<string>();

for (let round = 0; round < 4; round++) {
  const res = selectNextQuestions({ bank: samplePool, count: 10, seenMap, seed: 100 + round });
  assert.equal(res.questions.length, 10);
  assert.equal(res.bankExhausted, false, `Round ${round} should not be exhausted yet`);
  for (const q of res.questions) {
    assert.ok(!pickedAllIds.has(q.id), `Question ${q.id} repeated before bank exhaustion`);
    pickedAllIds.add(q.id);
    seenMap[q.id] = {
      bankId: 'pos-nouns',
      questionId: q.id,
      seenCount: 1,
      wrongCount: q.id === samplePool[0].id || q.id === samplePool[1].id ? 2 : 0,
      lastWasWrong: q.id === samplePool[0].id || q.id === samplePool[1].id,
      lastSeenAt: '2026-12-20T10:00:00.000Z',
    };
  }
}
assert.equal(pickedAllIds.size, samplePool.length, 'Should exhaust all 40 unique questions in 4 rounds');

const resurfaced = selectNextQuestions({ bank: samplePool, count: 5, seenMap, seed: 999 });
assert.equal(resurfaced.bankExhausted, true, 'Round 5 must mark bank as exhausted');
assert.equal(resurfaced.wrongFirstUsed, 2, 'Should bring back the 2 wrong answers first');
const resurfacedIds = new Set(resurfaced.questions.map((q) => q.id));
assert.ok(resurfacedIds.has(samplePool[0].id), 'Wrong question 0 must resurface first');
assert.ok(resurfacedIds.has(samplePool[1].id), 'Wrong question 1 must resurface first');

// 5. Reorder & speak helpers
assert.equal(checkReorderAnswer(['She', 'reads', 'books', 'daily'], 'She reads books daily.'), true);
assert.equal(checkReorderAnswer(['reads', 'She', 'books', 'daily'], 'She reads books daily.'), false);
assert.equal(checkSpeakAnswer('I enjoy reading stories at night', ['reading', 'stories']).matched, true);
assert.equal(checkSpeakAnswer('hi', ['reading']).matched, false);

// 6. Interview banks: track counts, zero duplicates, answer-aware follow-up
const counts = getInterviewBankCounts();
assert.ok(counts.school >= 24, `school track too small: ${counts.school}`);
assert.ok(counts.college >= 24, `college track too small: ${counts.college}`);
assert.ok(counts.job >= 24, `job track too small: ${counts.job}`);
assert.ok(counts.daily_life >= 24, `daily_life track too small: ${counts.daily_life}`);
assert.ok(WARMUP_BANK.length >= 6);
assert.ok(PICTURE_BANK.length >= 6);
assert.ok(ROLEPLAY_BANK.length >= 6);
assert.ok(ASK_INTERVIEWER_BANK.length >= 2);

for (const [trackName, list] of Object.entries(TRACK_CORE_BANKS)) {
  const seenQ = new Set<string>();
  for (const item of list) {
    const key = normText(item.question);
    assert.ok(!seenQ.has(key), `TRACK_CORE_BANKS.${trackName}: duplicate question "${item.question}"`);
    seenQ.add(key);
  }
}

const fu = generateAnswerAwareFollowUp('I built a weather app with my friend last semester.', 'Tell me about a project.', 'college');
assert.ok(fu && /\b(weather|built|friend|semester)\b/i.test(fu), `Expected follow-up to quote learner keyword, got: ${fu}`);

console.log(
  `[PASS] question-banks.test.ts — ${lessonIds.length} lesson banks (${ALL_LESSON_BANK_QUESTIONS.length} Qs), ` +
    `legacy (${QUIZ_BANK_JUNIOR.length}/${QUIZ_BANK_SCHOOL.length}/${QUIZ_BANK_COLLEGE.length}), ` +
    `interview (${counts.total} Qs), zero duplicates, balanced options, non-repeat & wrong-first verified.`
);
