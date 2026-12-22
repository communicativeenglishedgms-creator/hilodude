import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  BOSS_PROMPTS,
  DEBATE_TOPICS,
  MYSTERY_RARITY_ODDS,
  MYSTERY_REWARDS,
  STORY_CARDS,
  TONGUE_TWISTERS,
} from '../src/constants/surpriseBanks';

// 1. 60 tongue twisters across 3 levels (20 each)
assert.equal(TONGUE_TWISTERS.length, 60, 'Expected 60 tongue twisters');
for (const lv of ['junior', 'school', 'college'] as const) {
  assert.equal(
    TONGUE_TWISTERS.filter((t) => t.level === lv).length,
    20,
    `Expected 20 tongue twisters for ${lv}`
  );
}

// 2. Story spinner cards
assert.ok(STORY_CARDS.length >= 20, 'Expected >=20 story spinner cards');

// 3. 100 debate topics
assert.equal(DEBATE_TOPICS.length, 100, 'Expected 100 debate topics');
assert.equal(new Set(DEBATE_TOPICS).size, 100, 'Debate topics must be unique');

// 4. Mystery Box odds sum to 100%
const totalPct = MYSTERY_RARITY_ODDS.reduce((sum, o) => sum + Number(o.chance.replace('%', '')), 0);
assert.equal(totalPct, 100, 'Mystery box odds must sum to 100%');
assert.ok(MYSTERY_REWARDS.length >= 6, 'Expected >=6 mystery rewards');

// 5. Boss prompts for all 3 levels (Junior gets Riddle Dragon)
assert.equal(BOSS_PROMPTS.junior.bossName, 'Riddle Dragon');
assert.equal(BOSS_PROMPTS.school.bossName, 'The Dean');
assert.equal(BOSS_PROMPTS.college.bossName, 'The Dean');

// 6. Eagerness layer has zero guilt wording
const missionSrc = fs.readFileSync('src/components/Eagerness/TodaysMissionCard.tsx', 'utf8');
assert.ok(!/shame|pathetic|loser|you failed|lazy/i.test(missionSrc), 'No guilt wording allowed');
assert.ok(missionSrc.includes('Good to see you back'), 'Must include welcome-back kindness');
assert.ok(missionSrc.includes('45'), 'Must include 45-minute break prompt');

console.log('Stage 7 PASS: 60 twisters, 100 debate topics, story cards, mystery odds=100%, boss prompts, and kind eagerness layer verified.');
