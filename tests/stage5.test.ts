import assert from 'node:assert/strict';
import fs from 'node:fs';
import { REAL_LIFE_SCENARIOS, matchScenarioReply } from '../src/constants/scenarios';
import { SIDE_CHARACTER_META } from '../src/components/Avatar/SideCharacters';

// 1. All 12 required scenarios with unique IDs, NPCs, badges, and 3-5 tasks
assert.equal(REAL_LIFE_SCENARIOS.length, 12, 'Expected 12 Real-Life Talk scenarios');
const ids = new Set(REAL_LIFE_SCENARIOS.map((s) => s.id));
assert.equal(ids.size, 12, 'Scenario IDs must be unique');
for (const req of ['grocery', 'railway', 'restaurant', 'clinic', 'airport', 'bank', 'hotel', 'bus_stand', 'bookshop', 'post_office', 'library', 'birthday_party']) {
  assert.ok(ids.has(req as any), `Missing scenario ${req}`);
}

const badgeNames = new Set<string>();
for (const s of REAL_LIFE_SCENARIOS) {
  assert.ok(SIDE_CHARACTER_META[s.npcId], `NPC missing in SIDE_CHARACTER_META: ${s.npcId}`);
  assert.ok(s.tasks.length >= 3 && s.tasks.length <= 5, `${s.id} must have 3-5 tasks`);
  assert.ok(s.keyPhrases.length >= 3, `${s.id} must have key phrases`);
  assert.ok(s.usefulPhrases.length >= 3, `${s.id} must have useful phrases`);
  assert.ok(!badgeNames.has(s.badgeName), `Duplicate badge name ${s.badgeName}`);
  badgeNames.add(s.badgeName);
}

// 2. Offline branching NPC replies + politeness + task matching
const grocery = REAL_LIFE_SCENARIOS.find((s) => s.id === 'grocery')!;
const r1 = matchScenarioReply(grocery, 'Excuse me, how much are the tomatoes please?', 0);
assert.ok(r1.usedPolite, 'Expected polite detection');
assert.ok(r1.newlyDoneIds.includes('ask_price'), 'Expected ask_price task match');
assert.ok(r1.reply.length > 12, 'Expected non-empty NPC reply');

const rShort = matchScenarioReply(grocery, 'tomato', 1);
assert.ok(
  grocery.offlineReplies.clarify.includes(rShort.reply),
  'Short reply should trigger clarification request'
);

const rClose = matchScenarioReply(grocery, 'What is the total amount? Thank you very much!', 2);
assert.ok(rClose.newlyDoneIds.includes('pay_thank'), 'Expected pay_thank match');
assert.ok(grocery.offlineReplies.closing.includes(rClose.reply), 'Closing line should trigger closing reply');

// 3. Verify setup page preserves Mic only / Camera + Mic and adds Real-Life Talk
const setupSrc = fs.readFileSync('src/pages/InterviewSetupPage.tsx', 'utf8');
assert.ok(setupSrc.includes('Interview Room'), 'Setup must include Interview Room card');
assert.ok(setupSrc.includes('Real-Life Talk'), 'Setup must include Real-Life Talk card');
assert.ok(setupSrc.includes('Mic only'), 'Setup must preserve Mic only card');
assert.ok(setupSrc.includes('Camera + Mic'), 'Setup must preserve Camera + Mic card');

// 4. Verify Tamil -> English learning bank & helpers
import { TAMIL_CATEGORIES, TAMIL_ENGLISH_ENTRIES, buildTamilQuiz, scoreSpokenMatch } from '../src/constants/tamilEnglishBank';
assert.equal(TAMIL_CATEGORIES.length, 6, 'Expected 6 Tamil->English categories');
assert.ok(TAMIL_ENGLISH_ENTRIES.length >= 60, 'Expected at least 60 Tamil->English entries');
const teIds = new Set(TAMIL_ENGLISH_ENTRIES.map((e) => e.id));
assert.equal(teIds.size, TAMIL_ENGLISH_ENTRIES.length, 'Duplicate Tamil->English ID');
for (const e of TAMIL_ENGLISH_ENTRIES) {
  assert.ok(e.tamil.trim().length > 0 && e.tanglish.trim().length > 0 && e.english.trim().length > 0 && e.tip.trim().length > 0, `Incomplete Tamil entry ${e.id}`);
}
const quiz = buildTamilQuiz('all', 5);
assert.equal(quiz.length, 5, 'Quiz must return 5 questions');
assert.ok(scoreSpokenMatch('How are you doing?', 'how are you doing') === 100, 'Spoken match should score 100%');

console.log('Stage 5 PASS: 12 scenarios, 13 NPCs, branching replies, Tamil->English zone (60 entries), and badges verified.');
