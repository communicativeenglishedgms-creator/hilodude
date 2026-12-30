import assert from 'node:assert/strict';
import {
  classifyInterviewAnswer,
  isRandomOrGibberish,
} from '../src/utils/answerRelevance.ts';

const PRAISE_WORDS = /\b(great|amazing|awesome|brilliant|fantastic|wonderful|excellent|sharp answer|thoughtful point|nice one|amazing input)\b/i;

// 1. Relevant answer: praised ONLY when relevant, names exact detail praised, score >= 7
const rel = classifyInterviewAnswer({
  question: 'Tell me about a time you worked with a team to solve a deadline problem.',
  answer: 'Last month our team had a tight deadline for our database migration, so I split the testing tasks with two colleagues and we resolved the bug before Friday.',
  topicId: 'teamwork',
  attemptCount: 1,
});
assert.equal(rel.category, 'relevant');
assert.ok(rel.score >= 7 && rel.score <= 10, `Expected score >= 7, got ${rel.score}`);
assert.ok(rel.praisedDetail.length >= 4, 'Relevant answer must name a concrete praisedDetail');
assert.ok(rel.reply.toLowerCase().includes(rel.praisedDetail.toLowerCase()), 'Reply must name the praised detail');
assert.equal(rel.retrySameQuestion, false);
assert.equal(rel.movedOnAfterMaxTries, false);
assert.ok(!/amazing input/i.test(rel.reply));

// 2. Partly relevant: no praisedDetail, moderate score 4–5
const partial = classifyInterviewAnswer({
  question: 'How do you handle a busy deadline at work?',
  answer: 'I usually try to manage my deadline carefully.',
  topicId: 'hr',
  attemptCount: 1,
});
assert.equal(partial.category, 'partly_relevant');
assert.equal(partial.praisedDetail, '');
assert.ok(partial.score >= 4 && partial.score <= 5, `Expected 4–5, got ${partial.score}`);
assert.ok(!PRAISE_WORDS.test(partial.reply));

// 3. Off-topic: attempt 1 retries politely; attempt 2 moves on and scores low (<= 2)
const off1 = classifyInterviewAnswer({
  question: 'Describe a strength you bring to this job role.',
  answer: 'Yesterday my neighbor baked a chocolate cake with strawberries and vanilla cream.',
  topicId: 'job',
  attemptCount: 1,
});
assert.equal(off1.category, 'off_topic');
assert.equal(off1.praisedDetail, '');
assert.equal(off1.retrySameQuestion, true);
assert.equal(off1.movedOnAfterMaxTries, false);
assert.ok(off1.score <= 2);
assert.ok(!PRAISE_WORDS.test(off1.reply));
assert.match(off1.reply, /off-topic/i);

const off2 = classifyInterviewAnswer({
  question: 'Describe a strength you bring to this job role.',
  answer: 'Yesterday my neighbor baked a chocolate cake with strawberries and vanilla cream.',
  topicId: 'job',
  attemptCount: 2,
});
assert.equal(off2.category, 'off_topic');
assert.equal(off2.retrySameQuestion, false);
assert.equal(off2.movedOnAfterMaxTries, true);
assert.ok(off2.score <= 2);
assert.ok(!PRAISE_WORDS.test(off2.reply));

// 4. Too short: attempt 1 asks for example; attempt 2 moves on & scores <= 2
const short1 = classifyInterviewAnswer({
  question: 'Why do you want to study computer science in college?',
  answer: 'It is nice.',
  topicId: 'academic',
  attemptCount: 1,
});
assert.equal(short1.category, 'too_short');
assert.equal(short1.praisedDetail, '');
assert.equal(short1.retrySameQuestion, true);
assert.match(short1.reply, /example/i);
assert.ok(!PRAISE_WORDS.test(short1.reply));

const short2 = classifyInterviewAnswer({
  question: 'Why do you want to study computer science in college?',
  answer: 'I like it.',
  topicId: 'academic',
  attemptCount: 2,
});
assert.equal(short2.category, 'too_short');
assert.equal(short2.movedOnAfterMaxTries, true);
assert.ok(short2.score <= 2);
assert.ok(!PRAISE_WORDS.test(short2.reply));

// 5. Empty, unclear, and random gibberish — NEVER praised, low score
const badInputs = ['', '   ', 'idk', "I don't know", '!!!', 'asdfgh qwerty zxcvb', 'zzzzz xxxxx', 'bla bla bla'];
for (const raw of badInputs) {
  const res = classifyInterviewAnswer({
    question: 'Tell me about a challenge you overcame recently.',
    answer: raw,
    topicId: 'hr',
    attemptCount: 1,
  });
  assert.equal(res.category, 'unclear', `Expected unclear for "${raw}", got ${res.category}`);
  assert.equal(res.praisedDetail, '');
  assert.ok(res.score <= 2, `Expected low score for "${raw}", got ${res.score}`);
  assert.ok(!PRAISE_WORDS.test(res.reply), `Must never praise "${raw}": ${res.reply}`);
  assert.equal(res.retrySameQuestion, true);
}
assert.equal(isRandomOrGibberish('asdfgh qwerty zxcvb'), true);
assert.equal(isRandomOrGibberish('I built a study schedule before final exams.'), false);

// 6. Rude answer: score 0, calm boundary, never praised
const rude = classifyInterviewAnswer({
  question: 'How do you handle feedback from a manager?',
  answer: 'Shut up, that is a stupid question.',
  topicId: 'hr',
  attemptCount: 1,
});
assert.equal(rude.category, 'rude');
assert.equal(rude.score, 0);
assert.equal(rude.praisedDetail, '');
assert.ok(!PRAISE_WORDS.test(rude.reply));

// 7. neutralOnly mode (without Gemini): keyword check, strictly NEUTRAL replies, ZERO praise even for relevant answers
const neutralRel = classifyInterviewAnswer({
  question: 'Tell me about a time you worked with a team to solve a deadline problem.',
  answer: 'Last month our team had a tight deadline for our software release, so we organized a daily checklist and solved every blocking bug together.',
  topicId: 'teamwork',
  attemptCount: 1,
  neutralOnly: true,
});
assert.equal(neutralRel.category, 'relevant');
assert.ok(!PRAISE_WORDS.test(neutralRel.reply), `neutralOnly must never praise: "${neutralRel.reply}"`);
assert.ok(!/\bgood\b/i.test(neutralRel.reply), `neutralOnly must stay neutral: "${neutralRel.reply}"`);
assert.match(neutralRel.reply, /Noted/i);

const neutralPartial = classifyInterviewAnswer({
  question: 'How do you organize your college studies?',
  answer: 'I try to organize my college notes weekly.',
  topicId: 'academic',
  attemptCount: 1,
  neutralOnly: true,
});
assert.equal(neutralPartial.category, 'partly_relevant');
assert.ok(!PRAISE_WORDS.test(neutralPartial.reply));
assert.ok(!/\bgood\b/i.test(neutralPartial.reply));

console.log('[PASS] answer-relevance.test.ts — all 6 categories, 2-try move-on cap, gibberish/empty/rude rejection, named detail praise, and neutral non-Gemini replies verified.');
