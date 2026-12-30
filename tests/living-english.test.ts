import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BREAK_AND_FIX_ITEMS,
  EXPERIMENTS,
  PLACE_CHALLENGES,
  PLACE_OPTIONS,
  POLITENESS_STEPS,
  TIME_SCENARIOS,
  WHO_DID_WHAT_PAIRS,
} from '../src/components/LivingEnglish/livingEnglishData.ts';

function readRel(p: string) {
  return fs.readFileSync(path.resolve(process.cwd(), p), 'utf8');
}

// 1. Real-Life Missions fully removed
assert.ok(
  !fs.existsSync(path.resolve(process.cwd(), 'src/components/Learn/RealLifeMissions.tsx')),
  'RealLifeMissions.tsx must be deleted'
);
const learnHubSrc = readRel('src/components/Learn/LearnHub.tsx');
assert.ok(!/RealLifeMissions|Real-Life Missions|missions/.test(learnHubSrc), 'LearnHub must have zero Real-Life Missions references');
assert.ok(learnHubSrc.includes('lazy(') && learnHubSrc.includes('LivingEnglishStudio') && learnHubSrc.includes('LessonLibraryView'));
assert.ok(fs.existsSync(path.resolve(process.cwd(), 'src/components/Learn/LessonLibraryView.tsx')), 'Preserved LessonLibraryView.tsx must exist');

// 2. Five experiments metadata & valid educational content
assert.deepEqual(
  EXPERIMENTS.map((e) => e.id),
  ['time', 'place', 'who', 'politeness', 'fix']
);

// Time Slider — exact Asha examples & tense-matched explanations
assert.ok(TIME_SCENARIOS.length >= 3);
const asha = TIME_SCENARIOS[0];
assert.equal(`${asha.states.past.sentenceBefore}${asha.states.past.verb}${asha.states.past.sentenceAfter}`, 'Asha walked to the park.');
assert.equal(`${asha.states.now.sentenceBefore}${asha.states.now.verb}${asha.states.now.sentenceAfter}`, 'Asha is walking to the park.');
assert.equal(`${asha.states.future.sentenceBefore}${asha.states.future.verb}${asha.states.future.sentenceAfter}`, 'Asha will walk to the park.');
for (const sc of TIME_SCENARIOS) {
  assert.ok(/before now/i.test(sc.states.past.reason), 'Past explanation must describe past tense');
  assert.ok(/verb-ing/i.test(sc.states.now.reason), 'Now explanation must describe present continuous');
  assert.ok(/will \+ base verb/i.test(sc.states.future.reason), 'Future explanation must describe will + base verb');
  for (const tense of ['past', 'now', 'future'] as const) {
    assert.ok(sc.states[tense].tamil.trim().length > 10, `Missing Tamil in ${sc.id}:${tense}`);
  }
}

// Place It — 4 positions + optional mini-challenge
assert.deepEqual(PLACE_OPTIONS.map((p) => p.key), ['in', 'on', 'under', 'behind']);
for (const p of PLACE_OPTIONS) {
  assert.equal(p.sentence, `The cat is ${p.label} the box.`);
  assert.ok(p.tamil.trim().length > 10);
}
assert.equal(PLACE_CHALLENGES.length, 4);

// Who Did What — natural capitalization & validated swap
assert.ok(WHO_DID_WHAT_PAIRS.length >= 3);
const mr = WHO_DID_WHAT_PAIRS.find((p) => p.id === 'maya-ravi')!;
assert.equal(mr.normalSentence, 'Ravi hands a note to Maya.');
assert.equal(mr.flippedSentence, 'Maya hands a note to Ravi.');
for (const pair of WHO_DID_WHAT_PAIRS) {
  assert.ok(pair.tamilNormal.trim().length > 10 && pair.tamilFlipped.trim().length > 10);
}

// Politeness Dial — 4 levels with same water intent & non-judgmental copy
assert.deepEqual(
  POLITENESS_STEPS.map((s) => s.toneLabel),
  ['Direct', 'Polite', 'Considerate', 'Formal']
);
assert.equal(POLITENESS_STEPS[0].sentence, 'Give me some water.');
assert.equal(POLITENESS_STEPS[1].sentence, 'Please give me some water.');
assert.equal(POLITENESS_STEPS[2].sentence, 'Could you give me some water, please?');
assert.equal(POLITENESS_STEPS[3].sentence, 'Would you mind bringing me some water, please?');
assert.ok(/not always rude/i.test(POLITENESS_STEPS[0].context), 'Direct request must not be framed as always rude');

// Break and Fix — 6 validated items spanning required grammar categories
assert.ok(BREAK_AND_FIX_ITEMS.length >= 6);
const agree = BREAK_AND_FIX_ITEMS.find((b) => b.id === 'bf-agree')!;
assert.equal(agree.wrongWord, 'go');
assert.equal(agree.correctWord, 'goes');
assert.deepEqual(agree.choices, ['go', 'goes', 'went']);
for (const bf of BREAK_AND_FIX_ITEMS) {
  assert.ok(bf.choices.includes(bf.correctWord));
  assert.ok(bf.wrongWord !== bf.correctWord);
  assert.ok(bf.reason.trim().length > 10);
  assert.ok(bf.tamil.trim().length > 10);
}

// 3. Architecture: modular studio, zero AI calls, WebGL fallback, persisted progress, isolated HeroTimeSliderDemo
const studioSrc = readRel('src/components/LivingEnglish/LivingEnglishStudio.tsx');
assert.ok(studioSrc.includes('LivingEnglishHero'));
assert.ok(studioSrc.includes('ExperimentNavigation'));
assert.ok(studioSrc.includes('ExperimentFooterNavigation'));
assert.ok(studioSrc.includes('hilodude_living_english_progress_v1'));
assert.ok(!/AIService|gemini|fetch\(/i.test(studioSrc), 'LivingEnglishStudio must use zero AI calls');

const expSrc = readRel('src/components/LivingEnglish/Experiments.tsx');
assert.ok(!/AIService|gemini|fetch\(/i.test(expSrc), 'Experiments must use zero AI calls');
assert.ok(expSrc.includes('role="slider"') && expSrc.includes('Where should the cat go?'));

const hero3dSrc = readRel('src/components/LivingEnglish/LivingEnglishHero3D.tsx');
assert.ok(hero3dSrc.includes('RoomEnvironment') && hero3dSrc.includes('HeroSculptureFallback') && hero3dSrc.includes('isSoftwareWebGL'));
assert.ok(!/\.glb|\.gltf/i.test(hero3dSrc), 'Hero3D must not depend on unavailable GLB files');

const heroSrc = readRel('src/components/LivingEnglish/LivingEnglishHero.tsx');
assert.ok(heroSrc.includes('lazy(') && heroSrc.includes('HeroSculptureFallback') && heroSrc.includes('Start exploring'));

assert.ok(fs.existsSync(path.resolve(process.cwd(), 'src/components/LivingEnglish/HeroTimeSliderDemo.tsx')));
const homeSrc = readRel('src/pages/HomePage.tsx');
assert.ok(homeSrc.includes('LivingEnglish/HeroTimeSliderDemo'));
assert.ok(!/Real-Life Missions|RealLifeMissions/.test(homeSrc), 'HomePage must not mention Real-Life Missions');

// 4. Unified typography & calm neutral design tokens
const htmlSrc = readRel('index.html');
const cssSrc = readRel('src/index.css');
assert.ok(htmlSrc.includes('Bricolage+Grotesque') && htmlSrc.includes('DM+Sans'));
assert.ok(!cssSrc.includes('#ffe7f0') && cssSrc.includes('#1d4ed8'));

console.log('[PASS] living-english.test.ts — Real-Life Missions removed, all 5 upgraded experiments, tense explanations, WebGL hero fallback, and architecture verified.');
