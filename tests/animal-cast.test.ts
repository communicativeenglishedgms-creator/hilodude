import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ANIMAL_CAST, ALL_INTERVIEW_STATES, INTERVIEW_TOPICS, getAnimalById } from '../src/constants/animalCast.ts';
import { JUDGES, JUDGE_ROTATION } from '../src/constants/config.ts';
import type { JudgeId } from '../src/types/index.ts';
import { getKeywordClusterCount, pickKeywordFollowUp } from '../src/constants/keywordFollowUps.ts';
import {
  computeResponsiveViewBox,
  computeTargetPose,
  createInitialSpringPose,
  pickNextIdleHabit,
  SIX_MOUTH_TARGETS,
  stepSpring,
} from '../src/components/Interview/springRig.ts';
import { classifyMouthBeakShape } from '../src/services/KokoroTtsService.ts';

function readRel(p: string) {
  return fs.readFileSync(path.resolve(process.cwd(), p), 'utf8');
}

// 1. Verify exact 7 cast members, names, and distinct verified Kokoro voices in kokoro-js bundle
const EXPECTED_CAST: Array<[string, string, string]> = [
  ['hoot', 'Hoot', 'bm_george'],
  ['zara', 'Zara', 'af_bella'],
  ['tara', 'Tara', 'af_heart'],
  ['bruno', 'Bruno', 'am_puck'],
  ['misha', 'Misha', 'bf_emma'],
  ['leo', 'Leo', 'am_michael'],
  ['pip', 'Pip', 'bm_fable'],
];

assert.equal(ANIMAL_CAST.length, 7, 'Cast must contain exactly 7 animals');
assert.equal(ALL_INTERVIEW_STATES.length, 8, 'Must support all 8 animation states');

const kokoroBundle = readRel('node_modules/kokoro-js/dist/kokoro.web.js');
const seenVoices = new Set<string>();
for (const [id, name, voice] of EXPECTED_CAST) {
  const profile = getAnimalById(id);
  assert.equal(profile.id, id);
  assert.equal(profile.name, name);
  assert.equal(profile.kokoroVoice, voice);
  assert.ok(!seenVoices.has(voice), `Duplicate Kokoro voice: ${voice}`);
  seenVoices.add(voice);
  assert.ok(kokoroBundle.includes(voice), `Kokoro voice ${voice} must exist in kokoro.web.js`);
  const jid = profile.judgeId as JudgeId;
  assert.ok(JUDGES[jid], `JUDGES missing ${profile.judgeId}`);
  assert.equal(JUDGES[jid]?.name, name);
  assert.ok(JUDGE_ROTATION.includes(jid), `JUDGE_ROTATION missing ${profile.judgeId}`);
}

// 2. Dynamic responsive viewBox: 320px portrait through 1920px ultrawide — no cropping of safe zone, no side bars
const viewports: Array<[number, number, string]> = [
  [320, 480, '320px portrait phone'],
  [390, 844, '390px tall portrait phone'],
  [844, 390, '844x390 landscape phone'],
  [768, 1024, '768px tablet portrait'],
  [1280, 720, '1280x720 laptop'],
  [1920, 1080, '1920x1080 desktop'],
  [1920, 640, '1920x640 ultrawide'],
];
for (const [w, h, label] of viewports) {
  const vb = computeResponsiveViewBox(w, h);
  const [x, y, vw, vh] = vb.split(/\s+/).map(Number);
  assert.ok([x, y, vw, vh].every((n) => Number.isFinite(n)), `${label}: non-finite viewBox ${vb}`);
  assert.ok(x <= 261 && x + vw >= 1339, `${label}: safe zone [260..1340] cropped by ${vb}`);
  assert.ok(x >= -901 && x + vw <= 2501, `${label}: viewBox exceeds backdrop walls (-900..2500): ${vb}`);
  assert.ok(y >= -221 && y + vh <= 1181, `${label}: viewBox exceeds backdrop height (-220..1180): ${vb}`);
}

// 3. Spring-damper physics: converges smoothly without NaN or snaps
const pose = createInitialSpringPose();
const initialHead = pose.headRot.value;
let current = initialHead;
for (let i = 0; i < 60; i++) {
  current = stepSpring(pose.headRot, 8, 90, 14, 1 / 60);
  assert.ok(Number.isFinite(current), 'Spring value became non-finite');
}
assert.ok(Math.abs(current - 8) < 0.8, `Spring did not converge smoothly to target 8 (got ${current})`);

// 4. Random idle habit picker never repeats twice in a row
const allowed = ANIMAL_CAST[0].habits;
let prev = null;
for (let i = 0; i < 40; i++) {
  const next = pickNextIdleHabit(allowed, prev);
  assert.notEqual(next, prev, 'Idle habit repeated twice in a row');
  prev = next;
}

// Verify all 8 states produce finite pose targets
for (const s of ALL_INTERVIEW_STATES) {
  const t = computeTargetPose({
    state: s.id,
    habit: 'breathe',
    habitProgress: 0.5,
    t: 1.2,
    isVoiced: s.id === 'speaking',
    mouthOpenAmt: 0.6,
    glanceX: 2,
    glanceY: -1,
  });
  assert.ok(Number.isFinite(t.headRot) && Number.isFinite(t.bodyScaleY), `Non-finite pose for state ${s.id}`);
}

// 5. All 6 mouth/beak shapes exist and audio classifier returns every shape + closes on silence
const mouthKeys = Object.keys(SIX_MOUTH_TARGETS).sort();
assert.deepEqual(mouthKeys, ['closed', 'mid', 'open', 'round', 'slight', 'wide']);

const silentBins = new Uint8Array(64);
assert.equal(classifyMouthBeakShape(0.004, silentBins, 'open'), 'closed', 'Must close on silence');

const flatBins = new Uint8Array(64).fill(90);
const midBins = new Uint8Array(64);
midBins.fill(70, 0, 12);
midBins.fill(150, 12, 32);
midBins.fill(60, 32, 64);
assert.equal(classifyMouthBeakShape(0.024, flatBins, 'closed'), 'slight');
assert.equal(classifyMouthBeakShape(0.075, midBins, 'slight'), 'mid');
assert.equal(classifyMouthBeakShape(0.20, flatBins, 'open'), 'wide');

const openBins = new Uint8Array(64);
openBins.fill(70, 0, 12);
openBins.fill(40, 12, 32);
openBins.fill(100, 32, 64);
assert.equal(classifyMouthBeakShape(0.08, openBins, 'mid'), 'open');

const roundBins = new Uint8Array(64);
roundBins.fill(200, 1, 10);
roundBins.fill(80, 10, 32);
roundBins.fill(30, 32, 64);
assert.equal(classifyMouthBeakShape(0.09, roundBins, 'mid'), 'round', 'Low-freq vowel energy must produce round shape');

// 6. Keyword follow-up bank: rich clusters, matches keywords, never repeats already-asked follow-ups
assert.ok(getKeywordClusterCount() >= 20, 'Expected at least 20 keyword follow-up clusters');
const kw1 = pickKeywordFollowUp({
  animalId: 'zara',
  answer: 'I worked closely with my team before a tight deadline last week.',
  askedQuestions: [],
  seed: 0,
});
assert.ok(kw1 && kw1.matchedKeyword, 'Expected keyword match');
const kw2 = pickKeywordFollowUp({
  animalId: 'zara',
  answer: 'I worked closely with my team before a tight deadline last week.',
  askedQuestions: kw1 ? [kw1.question] : [],
  seed: 0,
});
assert.ok(kw2 && kw2.question !== kw1?.question, 'Must not repeat already asked follow-up');

// 7. No translucent light-beam polygon overlays over objects in AnimalOffices.tsx
const officesSrc = readRel('src/components/Interview/AnimalOffices.tsx');
assert.ok(!/light[-_ ]?beam/i.test(officesSrc.replace(/NO translucent polygon light-beam shapes/gi, '')), 'Unexpected light-beam overlay');
assert.ok(!officesSrc.includes('fill="url(#') || !officesSrc.includes('beam'), 'AnimalOffices must not draw see-through beam cones');

// 8. Topic bank intact
assert.ok(INTERVIEW_TOPICS.length >= 6, 'Expected at least 6 interview topics');

// 9. Zero horizontal overflow & required always-visible controls in InterviewLivePage
const liveSrc = readRel('src/pages/InterviewLivePage.tsx');
assert.ok(liveSrc.includes('overflow-x-clip'), 'InterviewLivePage must prevent horizontal overflow');
assert.ok(liveSrc.includes('OfficeDoorTransition'), 'InterviewLivePage must include OfficeDoorTransition');
for (const label of ["'Speak'", '>Type<', '>Repeat<', "'End'"]) {
  assert.ok(liveSrc.includes(label), `InterviewLivePage missing always-visible control: ${label}`);
}

console.log('[PASS] animal-cast.test.ts — 7 cast members, 7 verified Kokoro voices, 8 states, 6 mouth shapes, spring rig, responsive viewBox (320-1920px), idle randomizer, keyword follow-up bank, and layout invariants verified.');
