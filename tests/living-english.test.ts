import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BREAK_AND_FIX_ITEMS,
  PLACE_OPTIONS,
  POLITENESS_STEPS,
  TIME_SCENARIOS,
  WHO_DID_WHAT_PAIRS,
} from '../src/components/LivingEnglish/livingEnglishData.ts';

function readRel(p: string) {
  return fs.readFileSync(path.resolve(process.cwd(), p), 'utf8');
}

// 1. Living English data integrity (rule-based, zero AI, English + Tamil present everywhere)
assert.ok(TIME_SCENARIOS.length >= 2);
for (const sc of TIME_SCENARIOS) {
  for (const tense of ['past', 'now', 'future'] as const) {
    const s = sc.states[tense];
    assert.ok(s.verb.trim().length > 0);
    assert.ok(s.reason.trim().length > 10);
    assert.ok(s.tamil.trim().length > 10, `Missing Tamil in time scenario ${sc.id}:${tense}`);
  }
}

assert.deepEqual(PLACE_OPTIONS.map((p) => p.key), ['in', 'on', 'under', 'behind']);
for (const p of PLACE_OPTIONS) {
  assert.ok(p.sentence.includes(p.label));
  assert.ok(p.reason.trim().length > 10);
  assert.ok(p.tamil.trim().length > 10);
}

assert.ok(WHO_DID_WHAT_PAIRS.length >= 3);
for (const pair of WHO_DID_WHAT_PAIRS) {
  assert.ok(pair.reasonNormal.trim().length > 10);
  assert.ok(pair.reasonFlipped.trim().length > 10);
  assert.ok(pair.tamil.trim().length > 10);
}

assert.equal(POLITENESS_STEPS.length, 4);
assert.equal(POLITENESS_STEPS[0].sentence, 'Give me water.');
assert.equal(POLITENESS_STEPS[2].sentence, 'Could I have some water, please?');
for (const st of POLITENESS_STEPS) {
  assert.ok(st.tamil.trim().length > 10);
}

assert.ok(BREAK_AND_FIX_ITEMS.length >= 5);
for (const bf of BREAK_AND_FIX_ITEMS) {
  assert.notEqual(bf.wrongWord, bf.correctWord);
  assert.ok(bf.reason.trim().length > 10);
  assert.ok(bf.tamil.trim().length > 10);
}

// 2. Verify LivingEnglishStudio has Try, Say it aloud, Tamil help, and zero AI/quiz calls
const studioSrc = readRel('src/components/LivingEnglish/LivingEnglishStudio.tsx');
for (const tok of ['Time Slider', 'Place It', 'Who Did What', 'Politeness Dial', 'Break and Fix', 'Say it aloud', 'Tamil help']) {
  assert.ok(studioSrc.includes(tok), `LivingEnglishStudio missing: ${tok}`);
}
assert.ok(!/AIService|fetch\(|gemini/i.test(studioSrc), 'LivingEnglishStudio must use zero AI calls');

// 3. Verify Real-Life Missions: 5 documents, practice labels, medical & financial disclaimers
const missionsSrc = readRel('src/components/Learn/RealLifeMissions.tsx');
for (const tok of [
  'Bus Ticket',
  'Job Email',
  'Medicine Label',
  'Bank Message',
  'Interview Invite',
  'Practice example',
  'Not real medical advice',
  'Not real financial advice',
  'Say it aloud',
  'Tamil help',
]) {
  assert.ok(missionsSrc.includes(tok), `RealLifeMissions missing: ${tok}`);
}

// 4. Verify LearnHub lazy-loads all 3 tabs and preserves Lesson Library
const learnHubSrc = readRel('src/components/Learn/LearnHub.tsx');
assert.ok(learnHubSrc.includes('lazy('), 'LearnHub must lazy-load panels');
assert.ok(learnHubSrc.includes('LivingEnglishStudio'));
assert.ok(learnHubSrc.includes('RealLifeMissions'));
assert.ok(learnHubSrc.includes('LessonLibraryView'));
assert.ok(fs.existsSync(path.resolve(process.cwd(), 'src/components/Learn/LessonLibraryView.tsx')), 'Preserved LessonLibraryView.tsx must exist');
assert.ok(fs.existsSync(path.resolve(process.cwd(), 'src/components/LivingEnglish/HeroTimeSliderDemo.tsx')), 'HeroTimeSliderDemo must be code-split into its own file');
const homeCheckSrc = readRel('src/pages/HomePage.tsx');
assert.ok(homeCheckSrc.includes("LivingEnglish/HeroTimeSliderDemo"), 'HomePage must import standalone HeroTimeSliderDemo');
const scenesCheckSrc = readRel('src/components/LivingEnglish/LivingEnglishScenes.tsx');
assert.ok(scenesCheckSrc.includes('dark:stroke-slate-300') && scenesCheckSrc.includes('y2="242"'), 'Scenes must include dark-mode contrast & flush box stand fixes');

// 5. Verify unified two-typeface identity & calm non-rainbow backdrop
const htmlSrc = readRel('index.html');
const cssSrc = readRel('src/index.css');
assert.ok(htmlSrc.includes('Bricolage+Grotesque') && htmlSrc.includes('DM+Sans'), 'Must load Bricolage Grotesque and DM Sans');
assert.ok(!cssSrc.includes('#ffe7f0'), 'Pastel rainbow gradient must be removed');
assert.ok(cssSrc.includes('#1d4ed8'), 'Single cobalt accent must be set');

console.log('[PASS] living-english.test.ts — all 5 Living English labs, 5 Real-Life Missions with disclaimers, lazy loading, preserved Lesson Library, and unified identity verified.');
