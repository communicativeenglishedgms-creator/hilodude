import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import {
  getCapabilities,
  resolveFishVoiceId,
  sanitizeChildSafeReply,
  scrubPersonalInfoForTts,
  synthesizeSpeechWithFallback,
} from '../server/aiAdapter.ts';
import { JUDGES } from '../src/constants/config.ts';
import { getOrderedScenarios, getScenarioUnlockStatus } from '../src/constants/scenarios.ts';
import { STUDIO_FEATURES } from '../src/components/SpeakingStudio/SpeakingStudioHub.tsx';

function readRel(p: string) {
  return fs.readFileSync(path.resolve(process.cwd(), p), 'utf8');
}

// 1. Zero active Gemini / @google/genai references
const pkg = JSON.parse(readRel('package.json'));
assert.equal(pkg.dependencies?.['@google/genai'], undefined, '@google/genai must be removed from package.json');
assert.equal(pkg.devDependencies?.['@google/genai'], undefined, '@google/genai must not be in devDependencies');

const envExample = readRel('.env.example');
assert.ok(!envExample.includes('GEMINI_API_KEY'), '.env.example must not reference GEMINI_API_KEY');
assert.ok(envExample.includes('FISH_AUDIO_API_KEY='), '.env.example must include FISH_AUDIO_API_KEY');
assert.ok(envExample.includes('FISH_AUDIO_MODEL='), '.env.example must include FISH_AUDIO_MODEL');
assert.ok(envExample.includes('FISH_VOICE_ANANYA='), '.env.example must include FISH_VOICE_ANANYA');
assert.ok(envExample.includes('FISH_VOICE_ROHAN='), '.env.example must include FISH_VOICE_ROHAN');
assert.ok(envExample.includes('FISH_VOICE_NANDHINI='), '.env.example must include FISH_VOICE_NANDHINI');

const grepGemini = execSync(
  `grep -rnIE 'GEMINI_API_KEY|@google/genai|generativelanguage|gemini-|/api/gemini' src server api .env.example package.json --exclude-dir=node_modules || true`,
  { encoding: 'utf8' }
).trim();
assert.equal(grepGemini, '', `Unexpected Gemini references found:\n${grepGemini}`);

// 2. HR completely removed (login, dashboard, invites, Alt+H shortcut)
assert.equal(fs.existsSync(path.resolve(process.cwd(), 'src/pages/HrDashboardPage.tsx')), false, 'HrDashboardPage must be deleted');
assert.equal(fs.existsSync(path.resolve(process.cwd(), 'src/components/Profile/AdultHrInvitesPanel.tsx')), false, 'AdultHrInvitesPanel must be deleted');
const apiSrc = readRel('server/apiHandler.ts');
assert.ok(!apiSrc.includes("sub === 'auth/hr'"), 'Server must NOT expose auth/hr');
assert.ok(!apiSrc.includes("sub === 'hr/reports'"), 'Server must NOT expose hr/reports');
assert.ok(!apiSrc.includes('hr-invites/'), 'Server must NOT expose hr-invites');
assert.ok(apiSrc.includes("sub === 'safety/report'"), 'Server must preserve safety report endpoint');
const shortcutsSrc = readRel('src/components/Common/ShortcutHelpModal.tsx');
assert.ok(!/Alt\s*\+\s*H/i.test(shortcutsSrc), 'Shortcut modal must not list Alt+H');

// 3. First-name-only interviewers, zero Meenakshi / Iyer / surnames
assert.equal(JUDGES.judge_female.name, 'Ananya');
assert.equal(JUDGES.judge_male.name, 'Rohan');
assert.equal(JUDGES.judge_prof.name, 'Nandhini');
const nameGrep = execSync(
  `grep -rnIE 'Meenakshi|Mr\\. Iyer|Ananya Nair|Rohan Kapoor' src public/privacy/index.html || true`,
  { encoding: 'utf8' }
).trim();
assert.equal(nameGrep, '', `Old interviewer surnames/caste names still found:\n${nameGrep}`);

// 4. Fish Audio adapter: never guesses model/voice IDs, scrubs PII, handles missing env gracefully
const capsEmpty = getCapabilities({});
assert.equal(capsEmpty.tts.enabled, false);
assert.equal(capsEmpty.tts.mode, 'browser_backup');

const capsFishMissingModel = getCapabilities({
  FISH_AUDIO_API_KEY: 'test-key-only',
  FISH_VOICE_ANANYA: 'voice-id-123',
});
assert.equal(capsFishMissingModel.tts.enabled, false, 'Fish Audio must NOT guess a model ID when FISH_AUDIO_MODEL is blank');

const capsFishReady = getCapabilities({
  FISH_AUDIO_API_KEY: 'test-key',
  FISH_AUDIO_MODEL: 'custom-model-from-env',
  FISH_VOICE_ANANYA: 'voice-ananya',
  FISH_VOICE_ROHAN: 'voice-rohan',
  FISH_VOICE_NANDHINI: 'voice-nandhini',
});
assert.equal(capsFishReady.tts.enabled, true);
assert.equal(capsFishReady.tts.provider, 'fish_audio');
assert.equal(capsFishReady.tts.mode, 'neural');
assert.equal(resolveFishVoiceId({ FISH_VOICE_NANDHINI: 'vid-n' }, 'judge_prof'), 'vid-n');
assert.equal(resolveFishVoiceId({}, 'judge_prof'), '', 'Must never return a guessed voice ID');

const scrubbed = scrubPersonalInfoForTts('Hello Aarav Kumar, call me at 9876543210 or aarav@example.com PIN 1234', 'Aarav Kumar');
assert.ok(!scrubbed.includes('Aarav'), `Learner name must be scrubbed: ${scrubbed}`);
assert.ok(!scrubbed.includes('9876543210'), `Phone must be scrubbed: ${scrubbed}`);
assert.ok(!scrubbed.includes('aarav@example.com'), `Email must be scrubbed: ${scrubbed}`);
assert.ok(!scrubbed.includes('1234'), `Numeric PIN must be scrubbed: ${scrubbed}`);

const fallbackRes = await synthesizeSpeechWithFallback({}, { text: 'Hello' });
assert.equal(fallbackRes.response, null);
assert.equal(fallbackRes.reason, 'not_configured');

// 5. Child-safe reply sanitizer
const cleaned = sanitizeChildSafeReply('You are dumb and should kill that idea');
assert.ok(!/dumb|kill/i.test(cleaned), `Unsafe language should be filtered: ${cleaned}`);

// 6. Real-Life Scenarios: 2-star unlock rule
const ordered = getOrderedScenarios();
assert.equal(ordered.length, 20, 'Must have all 20 scenarios');
assert.equal(getScenarioUnlockStatus(ordered[0], {}, 0, false).unlocked, true);
assert.equal(getScenarioUnlockStatus(ordered[1], { [ordered[0].id]: { stars: 1, bestScore: 55 } }, 0, false).unlocked, false);
assert.equal(getScenarioUnlockStatus(ordered[1], { [ordered[0].id]: { stars: 2, bestScore: 70 } }, 0, false).unlocked, true);

// 7. Interview room: 2D SVG office, nameplate clearly bottom-left, zero ambience noise, no-scroll 100dvh
const liveSrc = readRel('src/pages/InterviewLivePage.tsx');
assert.ok(liveSrc.includes('IllustratedOffice'), 'InterviewLivePage must use 2D IllustratedOffice');
assert.ok(liveSrc.includes('100dvh'), 'InterviewLivePage must use 100dvh for mobile bar stability');
assert.ok(!liveSrc.includes('handleToggleAmbience'), 'InterviewLivePage must remove noisy ambience toggle');
const officeSrc = readRel('src/components/InterviewRoom/IllustratedOffice.tsx');
assert.ok(officeSrc.includes('/assets/interview/room.webp'), 'Office must load painted room.webp layer');
assert.ok(officeSrc.includes('/assets/interview/desk.webp'), 'Office must load painted desk.webp foreground layer');
assert.ok(officeSrc.includes('Placeholder Artwork'), 'Office must render clearly labelled placeholder until painted files exist');
assert.ok(officeSrc.includes('aria-label={`Interviewer: ${firstName}`}'), 'Compact desk name plate must render first name');
const ambienceSrc = readRel('src/services/AmbienceService.ts');
assert.ok(ambienceSrc.includes('Intentionally silent'), 'AmbienceService must be completely silenced');

// 8. All 15 Speaking & Learning Studio features exist & mount in PracticePage
assert.equal(STUDIO_FEATURES.length, 15, 'Must include all 15 Speaking Studio activities');
assert.ok(readRel('src/pages/PracticePage.tsx').includes('SpeakingStudioHub'), 'PracticePage must mount SpeakingStudioHub');
assert.ok(readRel('src/components/Progress/SkillGarden.tsx').includes('getStudioGardenContribution'), 'SkillGarden must be fed by Speaking Studio');

// 9. Under-18 consent + privacy policy checks
const privacyHtml = readRel('public/privacy/index.html');
assert.ok(privacyHtml.includes('zero Gemini'), 'Privacy policy must state zero Gemini usage');
assert.ok(privacyHtml.includes('under 18'), 'Privacy policy must state under-18 parent/guardian consent');
assert.ok(privacyHtml.includes('Fish Audio'), 'Privacy policy must disclose Fish Audio');
assert.ok(!privacyHtml.includes('HR reviewer'), 'Privacy policy must remove HR reviewer section');
const loginSrc = readRel('src/pages/LoginPage.tsx');
assert.ok(!loginSrc.includes('CONSENT_REQUIRED'), 'LoginPage must NOT require under-18 qualification checkbox');

console.log('ALL FINAL UPGRADE ASSERTIONS PASSED!');
