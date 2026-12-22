import assert from 'node:assert/strict';
import { buildNonTemplateFeedback, ngramSimilarity } from '../src/services/FeedbackEngine';
import { buildInstantReport } from '../src/services/ScoringService';
import { VERDICT_DISCLAIMER } from '../src/constants/rubrics';
import type { InterviewTurnRecord } from '../src/types';

function makeTurn(i: number, q: string, a: string, skipped = false): InterviewTurnRecord {
  return {
    id: `t_${i}`,
    turnIndex: i,
    questionText: q,
    studentAnswer: a,
    isFollowUp: false,
    usedHint: false,
    typedFallback: false,
    skipped,
    durationSec: 18,
    wpm: skipped ? 0 : 122,
    pauseCount: 1,
    fillerCounts: {},
    evalJson: null,
  };
}

function runStage4Tests() {
  const tenTurns: InterviewTurnRecord[] = [
    makeTurn(0, 'Tell me about yourself.', 'I am Asha from Pune and I love debating with my school club every Friday.'),
    makeTurn(1, 'Describe a hobby you enjoy.', 'Painting watercolour landscapes relaxes my mind after long exam weeks because colours tell quiet stories.'),
    makeTurn(2, 'Tell me about teamwork.', 'During our science exhibition we split tasks clearly and listened when someone got stuck.'),
    makeTurn(3, 'What is your biggest strength?', 'Staying calm under tight deadlines helps me organize notes and speak clearly in groups.'),
    makeTurn(4, 'Share a mistake you fixed.', 'Last month I rushed a speech without pausing, so I practised breathing between paragraphs.'),
    makeTurn(5, 'Why do you want this institute?', 'This institute encourages active discussions and strong mentorship, for example weekly speaking labs.'),
    makeTurn(6, 'Should students read daily?', 'Reading twenty minutes daily builds vocabulary naturally because you notice how strong sentences flow.'),
    makeTurn(7, 'Describe your favourite place.', 'Our quiet neighbourhood library smells of old paper and morning sunshine near the oak table.'),
    makeTurn(8, 'How do you handle failure?', 'When I lost a quiz round I wrote down every weak topic and reviewed them calmly.'),
    makeTurn(9, 'Do you have a question for us?', 'Could you share which speaking habit helps new students settle in fastest during term one?'),
  ];

  // 1. 10 different answers produce explanations with pairwise similarity < 0.5 and real quotes
  const feedback = buildNonTemplateFeedback(tenTurns, 'school', []);
  assert.equal(feedback.length, 10);
  for (let i = 0; i < feedback.length; i++) {
    assert.ok(feedback[i].quote.length > 0, `Turn ${i} missing quote`);
    assert.ok(
      tenTurns[i].studentAnswer.includes(feedback[i].quote),
      `Turn ${i} quote is not an exact substring of studentAnswer`
    );
    for (let j = i + 1; j < feedback.length; j++) {
      const sim = ngramSimilarity(feedback[i].explanationText, feedback[j].explanationText);
      assert.ok(
        sim < 0.5,
        `Pairwise explanation similarity >= 0.5 (${sim.toFixed(2)}) between turn ${i} and ${j}`
      );
    }
  }
  console.log('PASS: 10 distinct answers -> all pairwise similarities < 0.50, exact quotes present');

  // 2. Honest scoring anchors: 3-word answer <= 3/10, skipped = 0/10
  const shortTurns = [
    makeTurn(0, 'Why do you like reading?', 'Yes I read'),
    makeTurn(1, 'Tell me about teamwork.', '', true),
  ];
  const shortFb = buildNonTemplateFeedback(shortTurns, 'college', []);
  assert.ok(shortFb[0].relevanceScore <= 3 && shortFb[0].depthScore <= 3, '3-word answer scored above 3/10!');
  assert.equal(shortFb[1].relevanceScore, 0, 'Skipped answer must score 0 relevance');
  assert.equal(shortFb[1].depthScore, 0, 'Skipped answer must score 0 depth');
  console.log('PASS: Scoring honesty anchors enforced (3-word <= 3/10, skipped = 0/10)');

  // 3. Verdict Letter & Hard Gates
  const fullReport = buildInstantReport({
    interviewId: 'rep_full',
    userId: 'u1',
    userName: 'Asha',
    level: 'college',
    goal: 'IIT',
    topicType: 'english',
    subject: '',
    turns: tenTurns,
    cameraNotes: [],
  });
  assert.ok(fullReport.verdict, 'Expected verdict on generated report');
  assert.equal(fullReport.scores.bodyLanguage, null, 'Mic-only must omit bodyLanguage');
  assert.equal(fullReport.verdict.disclaimer, VERDICT_DISCLAIMER);
  assert.equal(fullReport.verdict.sevenDayPlan.length, 7);
  assert.equal(fullReport.verdict.likedWithQuotes.length, 3);
  assert.equal(fullReport.verdict.concernsWithQuotes.length, 3);

  // Hard gate: < 3 questions -> Too short to judge
  const tinyReport = buildInstantReport({
    interviewId: 'rep_tiny',
    userId: 'u1',
    userName: 'Asha',
    level: 'school',
    goal: 'Top School',
    topicType: 'english',
    subject: '',
    turns: tenTurns.slice(0, 2),
    cameraNotes: [],
  });
  assert.equal(tinyReport.verdict?.band, 'too_short', 'Expected too_short hard gate for < 3 turns');

  // Hard gate: > 40% skipped -> capped at not_selected_close or lower
  const skipHeavy = tenTurns.map((t, idx) => (idx < 5 ? makeTurn(idx, t.questionText, '', true) : t));
  const skipReport = buildInstantReport({
    interviewId: 'rep_skip',
    userId: 'u1',
    userName: 'Asha',
    level: 'college',
    goal: 'IIM',
    topicType: 'english',
    subject: '',
    turns: skipHeavy,
    cameraNotes: [],
  });
  assert.ok(
    skipReport.verdict?.band === 'not_selected_close' || skipReport.verdict?.band === 'not_selected_training',
    `Expected >40% skipped gate to cap verdict, got ${skipReport.verdict?.band}`
  );
  console.log('PASS: Verdict bands, hard gates (<3 Qs, >40% don\'t know), quotes, 7-day plan, and disclaimer verified');
}

runStage4Tests();
