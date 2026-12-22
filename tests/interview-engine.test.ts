import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  getAllStructuredQuestions,
  STRUCTURED_QUESTION_BANKS,
} from '../src/constants/interviewEngineBank';
import {
  createInterviewEngineState,
  detectKnowledgeGap,
  interviewEngineReducer,
  wordSetSimilarity,
} from '../src/services/InterviewEngine';
import type { QuestionLimit, StudentLevel } from '../src/types';

function runTests() {
  const levels: StudentLevel[] = ['junior', 'school', 'college'];
  const limits: QuestionLimit[] = [5, 8, 12, null];

  // 1. Bank size & coverage checks
  const all = getAllStructuredQuestions();
  console.log('Bank counts:', {
    junior: STRUCTURED_QUESTION_BANKS.junior.length,
    school: STRUCTURED_QUESTION_BANKS.school.length,
    college: STRUCTURED_QUESTION_BANKS.college.length,
    total: all.length,
  });
  assert.ok(all.length >= 500, `Expected >= 500 total questions, got ${all.length}`);
  for (const lvl of levels) {
    assert.ok(
      STRUCTURED_QUESTION_BANKS[lvl].length >= 100,
      `Expected >= 100 questions for ${lvl}, got ${STRUCTURED_QUESTION_BANKS[lvl].length}`
    );
  }

  // 2. Zero forbidden subject / PYQ questions
  const forbidden = /\b(newton|quadratic|photosynthesis|trigonometry|pythagoras|bernoulli|thermodynamics|molarity|integration by parts)\b/i;
  for (const q of all) {
    assert.ok(!forbidden.test(q.question), `Forbidden subject question found: ${q.id} - ${q.question}`);
  }
  console.log('PASS: Question bank >= 500 total, >= 100/level, zero subject questions');

  // 3. Zero duplicate or >0.55 similarity inside each bank
  for (const lvl of levels) {
    const bank = STRUCTURED_QUESTION_BANKS[lvl];
    for (let i = 0; i < bank.length; i++) {
      for (let j = i + 1; j < bank.length; j++) {
        assert.notEqual(
          bank[i].question.trim().toLowerCase(),
          bank[j].question.trim().toLowerCase(),
          `Exact duplicate in ${lvl}: ${bank[i].id} & ${bank[j].id}`
        );
        const sim = wordSetSimilarity(bank[i].question, bank[j].question);
        assert.ok(
          sim <= 0.55,
          `Near-duplicate (>0.55) in ${lvl}: ${bank[i].id} & ${bank[j].id} (${sim.toFixed(2)})`
        );
      }
    }
  }
  console.log('PASS: Zero exact duplicates and zero >0.55 near-duplicates inside each bank');

  // 4. Simulate 200 full interviews with random answers
  const sampleAnswers = [
    'I really enjoy reading storybooks and talking with my classmates during lunch break.',
    'My parents taught me to stay calm, listen carefully, and help teammates whenever they feel stuck.',
    'I played cricket last weekend with my friends and learned how teamwork keeps everyone cheerful.',
    'When I faced a tight deadline, I split the work clearly and communicated updates early.',
    'I think speaking clearly with simple words is much stronger than trying to impress with jargon.',
    "I don't know",
    'Maybe music and drawing help me relax before big presentations.',
    'Good morning, I am eager to improve my spoken English and share real examples.',
  ];

  const recentByLevel: Record<StudentLevel, string[][]> = {
    junior: [],
    school: [],
    college: [],
  };

  let totalGapsVerified = 0;
  let totalTurns = 0;

  for (let i = 0; i < 200; i++) {
    const level = levels[i % levels.length];
    const limit = limits[i % limits.length];
    const turnCount = limit === null ? 15 : limit;
    const recentWindow = recentByLevel[level].slice(-5).flat();

    let state = createInterviewEngineState({
      sessionId: `sim_${i}`,
      level,
      questionLimit: limit,
      sessionNumber: i,
      recentSessionTexts: recentWindow,
      seed: i * 31 + 7,
    });

    const sessionTexts: string[] = [state.currentQuestion!.question];
    const seenIds = new Set<string>([state.currentQuestion!.id]);

    for (let t = 1; t < turnCount; t++) {
      const prevDiff = state.difficulty;
      const prevTopic = state.currentQuestion!.topicTag;
      const answer = sampleAnswers[(i + t * 3) % sampleAnswers.length];
      const isGap = detectKnowledgeGap({ answer });

      state = interviewEngineReducer(state, {
        type: 'ADVANCE_TURN',
        turnIndex: t,
        answer,
        seed: i * 97 + t * 13,
      });

      const q = state.currentQuestion!;
      assert.ok(!seenIds.has(q.id), `Duplicate ID inside session sim_${i}: ${q.id}`);
      seenIds.add(q.id);

      // Zero similarity > 0.55 with earlier turns in the same session
      for (const prev of sessionTexts) {
        const sim = wordSetSimilarity(q.question, prev);
        assert.ok(sim <= 0.55, `Session sim_${i} turn ${t} too similar (${sim.toFixed(2)}): "${q.question}" vs "${prev}"`);
      }

      // Zero repeat of exact questions from last 5 sessions
      const recentSet = new Set(recentWindow.map((x) => x.trim().toLowerCase()));
      assert.ok(
        !recentSet.has(q.question.trim().toLowerCase()),
        `Session sim_${i} repeated question from last 5 sessions: "${q.question}"`
      );

      // Verify "I don't know" behavior
      if (isGap) {
        assert.ok(
          state.difficulty <= Math.max(1, prevDiff - 1),
          `Expected difficulty drop on gap in sim_${i}: ${prevDiff} -> ${state.difficulty}`
        );
        assert.ok(state.lastReaction.length > 0, 'Expected kind non-empty reaction on gap');
        assert.ok(
          state.topicsToRevisit.includes(prevTopic),
          `Expected missed topic "${prevTopic}" recorded in topicsToRevisit`
        );
        totalGapsVerified += 1;
      }

      sessionTexts.push(q.question);
      totalTurns += 1;
    }

    recentByLevel[level].push(sessionTexts);
  }
  console.log(`PASS: 200 simulated interviews (${totalTurns} turns, ${totalGapsVerified} gap recoveries) passed with zero loops/repeats`);

  // 5. Idempotent turn lock test
  const s0 = createInterviewEngineState({ sessionId: 'idem_1', level: 'school', questionLimit: 8, seed: 42 });
  const s1 = interviewEngineReducer(s0, { type: 'ADVANCE_TURN', turnIndex: 1, answer: 'I love playing badminton every morning.' });
  const s1Dup = interviewEngineReducer(s1, { type: 'ADVANCE_TURN', turnIndex: 1, answer: 'Different answer on duplicate turn index' });
  assert.deepEqual(s1Dup, s1, 'Idempotency lock failed: duplicate turnIndex mutated state!');
  console.log('PASS: Idempotent turn lock prevents double-generating the same turn');

  // 6. Verify explicitSkip handling on difficulty 5 drops by 2 and switches topic
  let hard = createInterviewEngineState({ sessionId: 'skip_1', level: 'college', questionLimit: 8, seed: 99 });
  hard = { ...hard, difficulty: 5 };
  const prevTopic = hard.currentQuestion!.topicTag;
  const afterSkip = interviewEngineReducer(hard, {
    type: 'ADVANCE_TURN',
    turnIndex: 1,
    answer: '',
    explicitSkip: true,
    seed: 101,
  });
  assert.equal(afterSkip.difficulty, 3, 'Expected difficulty 5 -> 3 on explicit skip');
  assert.notEqual(afterSkip.currentQuestion!.topicTag, prevTopic, 'Expected different topic after skip');
  assert.ok(afterSkip.topicsToRevisit.includes(prevTopic));
  console.log('PASS: Explicit skip drops difficulty (5->3), switches topic, logs topicsToRevisit');

  // 7. Verify InterviewLivePage keeps exactly ONE End button label and uses WaitingHallScene + InterviewEngine
  const liveSrc = fs.readFileSync('src/pages/InterviewLivePage.tsx', 'utf8');
  const endMatches = liveSrc.match(/>End</g) || [];
  assert.equal(endMatches.length, 1, `Expected exactly 1 >End< button label, found ${endMatches.length}`);
  assert.ok(liveSrc.includes('WaitingHallScene'), 'Expected WaitingHallScene wired in InterviewLivePage');
  assert.ok(liveSrc.includes('interviewEngineReducer'), 'Expected interviewEngineReducer wired in InterviewLivePage');
  assert.ok(liveSrc.includes('handleSkipQuestion'), 'Expected Skip button wired in InterviewLivePage');
  console.log('PASS: InterviewLivePage invariants verified (1 >End< button, WaitingHall, Engine, Skip)');
}

runTests();
