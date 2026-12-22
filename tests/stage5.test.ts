import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  getScenarioDetails,
  getScenarioUnlockStatus,
  matchScenarioReply,
  REAL_LIFE_SCENARIOS,
} from '../src/constants/scenarios';
import { SIDE_CHARACTER_META } from '../src/components/Avatar/SideCharacters';
import {
  BUDDY_PERSONALITIES,
  BUDDY_PERSONALITY_LIST,
  getBuddyReportReaction,
} from '../src/constants/buddyPersonalities';
import {
  createConversationMemory,
  runRealLifeTurn,
} from '../src/services/RealLifeConversationEngine';
import {
  buildTamilQuiz,
  scoreSpokenMatch,
  TAMIL_CATEGORIES,
  TAMIL_ENGLISH_ENTRIES,
} from '../src/constants/tamilEnglishBank';

// 1. All 20 required scenarios with unique IDs, NPCs, badges, tiers, and 3-5 tasks
assert.equal(REAL_LIFE_SCENARIOS.length, 20, 'Expected 20 Real-Life Talk scenarios');
const ids = new Set(REAL_LIFE_SCENARIOS.map((s) => s.id));
assert.equal(ids.size, 20, 'Scenario IDs must be unique');
for (const req of [
  'grocery',
  'railway',
  'restaurant',
  'clinic',
  'airport',
  'bank',
  'hotel',
  'bus_stand',
  'bookshop',
  'post_office',
  'library',
  'birthday_party',
  'shopping_mall',
  'classroom',
  'police_help',
  'college_admission',
  'job_interview',
  'tourist_info',
  'asking_directions',
  'meeting_friends',
]) {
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
  const details = getScenarioDetails(s);
  assert.ok(details.tier >= 1 && details.tier <= 5, `${s.id} invalid tier`);
  assert.ok(details.skills.length >= 2, `${s.id} missing skills`);
}

// 2. Progressive unlocking logic
const tier1 = REAL_LIFE_SCENARIOS.find((s) => s.id === 'grocery')!;
const tier5 = REAL_LIFE_SCENARIOS.find((s) => s.id === 'job_interview')!;
assert.equal(getScenarioUnlockStatus(tier1, 0, 0).unlocked, true, 'Tier 1 must always be unlocked');
assert.equal(getScenarioUnlockStatus(tier5, 0, 0).unlocked, false, 'Tier 5 must be locked at 0 progress');
assert.equal(getScenarioUnlockStatus(tier5, 0, 0, true).unlocked, true, 'Admin bypass must unlock Tier 5');
assert.equal(getScenarioUnlockStatus(tier5, 4, 0).unlocked, true, 'Completing 4 missions must unlock Tier 5');

// 3. Legacy offline matcher still works cleanly
const grocery = REAL_LIFE_SCENARIOS.find((s) => s.id === 'grocery')!;
const r1 = matchScenarioReply(grocery, 'Excuse me, how much are the tomatoes please?', 0);
assert.ok(r1.usedPolite, 'Expected polite detection');
assert.ok(r1.newlyDoneIds.includes('ask_price'), 'Expected ask_price task match');
assert.ok(r1.reply.length > 12, 'Expected non-empty NPC reply');

// 4. Intelligent RealLifeConversationEngine: intent, entities, off-topic bridge, grammar fix, loop guard, modes
let mem = createConversationMemory();
const offTopic = runRealLifeTurn(grocery, 'Yesterday I watched a funny anime movie about Japan!', mem, 'natural');
assert.equal(offTopic.intent, 'off_topic', 'Off-topic input should be classified');
assert.equal(offTopic.relevant, false, 'Off-topic input should be marked not relevant');
assert.ok(/japan|anime/i.test(offTopic.reply), 'Engine must acknowledge off-topic entities naturally');
mem = offTopic.memory;

const grammarTurn = runRealLifeTurn(grocery, 'Myself Ravi and I have hungry right now.', mem, 'guided');
assert.ok(grammarTurn.suggestedCorrection, 'Grammar error should produce suggested correction');
assert.equal(grammarTurn.memory.learnerName, 'Ravi', 'Engine should remember learner name');
mem = grammarTurn.memory;

const challengeTwist = runRealLifeTurn(grocery, 'Could you tell me the price of fresh tomatoes?', createConversationMemory(), 'challenge');
const challengeTurn2 = runRealLifeTurn(grocery, 'I would like two kilos please', challengeTwist.memory, 'challenge');
assert.ok(challengeTurn2.reply.toLowerCase().includes('twist') || challengeTurn2.memory.twistInjected, 'Challenge mode should inject unexpected twist');

// 5. All 10 Buddy Personalities
assert.equal(BUDDY_PERSONALITY_LIST.length, 10, 'Expected 10 buddy personalities');
for (const p of BUDDY_PERSONALITY_LIST) {
  assert.ok(p.greetings.length > 0 && p.jokes.length > 0 && p.mistakeFixes.length > 0, `Incomplete buddy personality ${p.id}`);
  assert.ok(getBuddyReportReaction(p.id, 85).length > 5, `Missing high reaction for ${p.id}`);
  assert.ok(getBuddyReportReaction(p.id, 30).length > 5, `Missing low reaction for ${p.id}`);
}
assert.ok(BUDDY_PERSONALITIES.funny && BUDDY_PERSONALITIES.sarcastic_comedy, 'Key personalities missing');

// 6. Verify setup page preserves Mic only / Camera + Mic and adds Real-Life Talk
const setupSrc = fs.readFileSync('src/pages/InterviewSetupPage.tsx', 'utf8');
assert.ok(setupSrc.includes('Interview Room'), 'Setup must include Interview Room card');
assert.ok(setupSrc.includes('Real-Life Talk'), 'Setup must include Real-Life Talk card');
assert.ok(setupSrc.includes('Mic only'), 'Setup must preserve Mic only card');
assert.ok(setupSrc.includes('Camera + Mic'), 'Setup must preserve Camera + Mic card');
assert.ok(setupSrc.includes('ScenarioPreview'), 'Setup must wire ScenarioPreview');

// 7. Verify Tamil -> English learning bank & helpers stay intact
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

console.log('Stage 5 PASS: 20 scenarios, 20 NPCs, tiers 1-5, smart conversation engine, 10 buddy personalities, and Tamil Zone (60+ entries) verified.');
