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
  JOINT_LIMITS,
  nextIdlePauseSeconds,
  pickNextIdleHabit,
  resolveActiveState,
  SIX_MOUTH_TARGETS,
  stepSpring,
} from '../src/components/Interview/springRig.ts';
import { classifyMouthBeakShape } from '../src/services/KokoroTtsService.ts';

function readRel(p: string) {
  return fs.readFileSync(path.resolve(process.cwd(), p), 'utf8');
}

// 1. Exact 5 offered cast members, names, and verified distinct Kokoro voices
const EXPECTED_CAST: Array<[string, string, string]> = [
  ['hoot', 'Hoot', 'bm_george'],
  ['zara', 'Zara', 'af_bella'],
  ['tara', 'Tara', 'af_heart'],
  ['bruno', 'Bruno', 'am_puck'],
  ['leo', 'Leo', 'am_michael'],
];

assert.equal(ANIMAL_CAST.length, 5);
assert.equal(ALL_INTERVIEW_STATES.length, 8);

const kokoroBundle = readRel('node_modules/kokoro-js/dist/kokoro.web.js');
const seenVoices = new Set<string>();
for (const [id, name, voice] of EXPECTED_CAST) {
  const profile = getAnimalById(id);
  assert.equal(profile.id, id);
  assert.equal(profile.name, name);
  assert.equal(profile.kokoroVoice, voice);
  assert.ok(!seenVoices.has(voice));
  seenVoices.add(voice);
  assert.ok(kokoroBundle.includes(voice), `Kokoro voice ${voice} missing from bundle`);
  const jid = profile.judgeId as JudgeId;
  assert.ok(JUDGES[jid]);
  assert.equal(JUDGES[jid]?.name, name);
  assert.ok(JUDGE_ROTATION.includes(jid));
}

// Legacy reports referencing removed interviewers (misha, pip) must still resolve cleanly
assert.equal(getAnimalById('misha').name, 'Misha');
assert.equal(getAnimalById('pip').name, 'Pip');
assert.ok(!ANIMAL_CAST.some((a) => a.id === 'misha' || a.id === 'pip'));

// 5 core interview rounds with large question sets (>= 16 Qs each)
for (const roundId of ['hr', 'academic', 'job', 'teamwork', 'opinions']) {
  const topic = INTERVIEW_TOPICS.find((t) => t.id === roundId);
  assert.ok(topic, `Missing round: ${roundId}`);
  assert.ok(topic.questions.length >= 16, `Expected >= 16 questions in ${roundId}, got ${topic.questions.length}`);
}

// 2. Exact SVG layer order: chair -> body & head -> desk -> resting hands -> props
const sceneSrc = readRel('src/components/Interview/AnimalInterviewScene.tsx');
const layerIndices = [
  sceneSrc.indexOf('<OfficeBackdropLayer'),
  sceneSrc.indexOf('<AnimalBodyAndHeadLayer'),
  sceneSrc.indexOf('<OfficeDeskLayer'),
  sceneSrc.indexOf('<AnimalArmsAndHandsLayer'),
  sceneSrc.indexOf('<OfficePropsLayer'),
];
assert.ok(layerIndices.every((i) => i > -1), 'All 5 scene layers must be rendered');
for (let i = 1; i < layerIndices.length; i++) {
  assert.ok(layerIndices[i] > layerIndices[i - 1], `Layer order broken at index ${i}`);
}

const charSrc = readRel('src/components/Interview/AnimalCharacters.tsx');
assert.ok(!charSrc.includes('owl-feet'), 'Floating feet must be removed');
assert.ok(charSrc.includes('data-layer="hands"'), 'Hands layer must be drawn above desk edge');
assert.ok(charSrc.includes('data-layer="lower-beak"'), 'Lower beak layer required');

// 3. Strict state priority: speaking > listening > thinking > idle
assert.equal(resolveActiveState({ isSpeaking: true, isListening: true, isThinking: true }), 'speaking');
assert.equal(resolveActiveState({ isSpeaking: false, isListening: true, isThinking: true }), 'listening');
assert.equal(resolveActiveState({ isSpeaking: false, isListening: false, isThinking: true }), 'thinking');
assert.equal(resolveActiveState({ isSpeaking: false, isListening: false, isThinking: false }), 'idle');

// 4. All 7 target viewports produce valid uncropped viewBoxes within backdrop walls
const viewports: Array<[number, number, 'full' | 'closeup', string]> = [
  [360, 800, 'closeup', '360x800 phone portrait'],
  [390, 844, 'closeup', '390x844 phone portrait'],
  [768, 1024, 'closeup', '768x1024 tablet portrait'],
  [1024, 768, 'full', '1024x768 tablet landscape'],
  [844, 390, 'full', '844x390 phone landscape'],
  [1366, 768, 'full', '1366x768 laptop'],
  [1920, 1080, 'full', '1920x1080 desktop'],
];
for (const [w, h, mode, label] of viewports) {
  const vb = computeResponsiveViewBox(w, h, mode);
  const [x, y, vw, vh] = vb.split(/\s+/).map(Number);
  assert.ok([x, y, vw, vh].every((n) => Number.isFinite(n)), `${label}: non-finite ${vb}`);
  assert.ok(x >= -901 && x + vw <= 2501, `${label}: exceeds backdrop width ${vb}`);
  assert.ok(y >= -221 && y + vh <= 1181, `${label}: exceeds backdrop height ${vb}`);
  assert.ok(x <= 550 && x + vw >= 1050, `${label}: character face/shoulders cropped in ${vb}`);
}

// 5. Spring physics, joint clamps, and 3-8s idle pauses
const pose = createInitialSpringPose();
let cur = 0;
for (let i = 0; i < 60; i++) {
  cur = stepSpring(pose.headRot, 7, 90, 14, 1 / 60);
  assert.ok(Number.isFinite(cur));
}
assert.ok(Math.abs(cur - 7) < 0.8);

for (const s of ALL_INTERVIEW_STATES) {
  const p = computeTargetPose({
    state: s.id,
    habit: 'adjust_glasses',
    habitProgress: 0.5,
    t: 1.5,
    isVoiced: s.id === 'speaking',
    mouthOpenAmt: 0.7,
    glanceX: 4,
    glanceY: -2,
  });
  assert.ok(p.headRot >= JOINT_LIMITS.headRot[0] && p.headRot <= JOINT_LIMITS.headRot[1]);
  assert.ok(p.armLRot >= JOINT_LIMITS.armLRot[0] && p.armLRot <= JOINT_LIMITS.armLRot[1]);
  assert.ok(p.armRRot >= JOINT_LIMITS.armRRot[0] && p.armRRot <= JOINT_LIMITS.armRRot[1]);
}

assert.equal(nextIdlePauseSeconds(() => 0), 3);
assert.equal(nextIdlePauseSeconds(() => 1), 8);

const allowed = ANIMAL_CAST[0].habits;
let prev = null;
for (let i = 0; i < 30; i++) {
  const next = pickNextIdleHabit(allowed, prev);
  assert.notEqual(next, prev);
  assert.notEqual(next, 'breathe');
  prev = next;
}

// 6. All 6 mouth shapes + silence closure
assert.deepEqual(Object.keys(SIX_MOUTH_TARGETS).sort(), ['closed', 'mid', 'open', 'round', 'slight', 'wide']);
const silentBins = new Uint8Array(64);
assert.equal(classifyMouthBeakShape(0.004, silentBins, 'open'), 'closed');
const midBins = new Uint8Array(64);
midBins.fill(70, 0, 12);
midBins.fill(150, 12, 32);
midBins.fill(60, 32, 64);
assert.equal(classifyMouthBeakShape(0.075, midBins, 'slight'), 'mid');
const roundBins = new Uint8Array(64);
roundBins.fill(200, 1, 10);
roundBins.fill(80, 10, 32);
roundBins.fill(30, 32, 64);
assert.equal(classifyMouthBeakShape(0.09, roundBins, 'mid'), 'round');

// 7. Keyword follow-ups
assert.ok(getKeywordClusterCount() >= 20);
const kw1 = pickKeywordFollowUp({ animalId: 'zara', answer: 'I worked closely with my team before a deadline.', askedQuestions: [], seed: 0 });
assert.ok(kw1 && kw1.matchedKeyword);

// 8. Simplified 2-screen Setup — ZERO 18+ checkbox, ZERO data notice, ZERO Real-Life Scenarios button
const setupSrc = readRel('src/pages/InterviewSetupPage.tsx');
assert.ok(setupSrc.includes('Who do you want to talk to?'));
assert.ok(setupSrc.includes('What shall we talk about?'));
assert.ok(setupSrc.includes('Daily Talk') && setupSrc.includes('Job') && setupSrc.includes('College'));
assert.ok(setupSrc.includes('More topics'));
assert.ok(setupSrc.includes('grid-cols-2 md:grid-cols-4'));
assert.ok(!/18\+|adults only|privacyAck|Real-Life Scenarios|data notice/i.test(setupSrc), 'Setup must NOT contain 18+ checkbox, data notice, or Real-Life Scenarios button');

// 9. Live interview: simplified 3 main buttons + Help menu (Hint, Repeat, Retry, Skip Q), single Skip replacing Speak, no floating Skip voice overlay
const liveSrc = readRel('src/pages/InterviewLivePage.tsx');
for (const token of ['Help', 'Skip', 'Hint', 'Repeat', 'Retry', '100dvh', 'safe-area-inset', 'overflow-x-clip', 'OfficeDoorTransition']) {
  assert.ok(liveSrc.includes(token), `InterviewLivePage missing: ${token}`);
}
assert.ok(!liveSrc.includes('>Skip voice<'), 'Floating Skip voice button must be removed');
assert.ok(INTERVIEW_TOPICS.length >= 6);

// 10. Report page has Progress Chart & Practise weak questions
const reportSrc = readRel('src/pages/ReportPage.tsx');
assert.ok(reportSrc.includes('Progress Chart'));
assert.ok(reportSrc.includes('Practise weak questions'));

// 11. Upgraded zero-delay speech recognition
const speechSrc = readRel('src/services/SpeechService.ts');
for (const token of ['maxAlternatives', 'interimResults', 'continuous', 'no-speech', 'language-not-supported', 'en-US', 'pickBestAlternative']) {
  assert.ok(speechSrc.includes(token), `SpeechService missing: ${token}`);
}

// 12. UserMedia rig: camera + mic level meter + track cleanup
const mediaSrc = readRel('src/components/Interview/useUserMediaRig.ts');
for (const token of ['echoCancellation', 'noiseSuppression', 'autoGainControl', 'facingMode', 'track.stop()', 'createAnalyser', 'userAudioLevelRef']) {
  assert.ok(mediaSrc.includes(token), `useUserMediaRig missing: ${token}`);
}

// 13. Voice-first InterviewLivePage: camera PiP, auto-mic echo guard, fallback-only type box, listening nods
for (const token of ['playsInline', 'autoPlay', '-scale-x-100', 'scheduleAutoMic', 'userAudioLevelRef={media.userAudioLevelRef}', 'toggleCamera', '{composerOpen && (', '180']) {
  assert.ok(liveSrc.includes(token), `InterviewLivePage voice/cam missing: ${token}`);
}
assert.ok(sceneSrc.includes('userAudioLevelRef'), 'AnimalInterviewScene must accept userAudioLevelRef');
const listenSilent = computeTargetPose({ state: 'listening', habit: 'breathe', habitProgress: 0, t: 1.0, isVoiced: false, mouthOpenAmt: 0, glanceX: 0, glanceY: 0, userAudioLevel: 0 });
const listenLoud = computeTargetPose({ state: 'listening', habit: 'breathe', habitProgress: 0, t: 1.0, isVoiced: false, mouthOpenAmt: 0, glanceX: 0, glanceY: 0, userAudioLevel: 0.9 });
assert.ok(listenLoud.headY > listenSilent.headY, 'Listening micro-nod should respond to userAudioLevel');
assert.ok(listenLoud.headY >= JOINT_LIMITS.headY[0] && listenLoud.headY <= JOINT_LIMITS.headY[1]);

console.log('[PASS] animal-cast.test.ts — layer order, state priority, joint clamps, 3-8s idle pauses, 7 viewports, 6 mouth shapes, simplified setup, voice-first mic/cam, listening nods, live controls, and report features verified.');

