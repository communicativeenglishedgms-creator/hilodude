import assert from 'node:assert/strict';
import {
  buildRuleBasedProgressCard,
  computeCharAccuracy,
  computeDeterministicBlanks,
  computeStars,
  computeWpm,
  extractTopMissedWords,
  formatClockSec,
  getBlankPercentForDensity,
  isLetterMatch,
  isLevelUnlocked,
  mergeTranscriptFragments,
  normalizeDictationText,
  parseSrtOrVtt,
  parseYouTubeVideoId,
  pickPraiseWord,
  tokenizeLineForBlanks,
} from '../src/utils/sceneTypingLogic.ts';
import { SEED_SCENE_LEVELS } from '../src/constants/sceneLevelsSeed.ts';
import {
  SERVER_SEED_SCENE_LEVELS,
  computeDeterministicBlanksServer,
  isSceneRestrictedForUserLevel,
  isSceneVisibleOnMap,
  isSceneVisibleToStudent,
  matchSceneByFileName,
  parseSrtOrVttServer,
  pickAutoSegmentServer,
  validateSceneLevelServer,
} from '../server/sceneTypingHelpers.ts';
import { preClassifyInterviewAnswer } from '../src/services/AIService.ts';
import { JUDGES } from '../src/constants/config.ts';
import {
  buildResumeOpeningGreeting,
  buildResumeQuestions,
  buildResumeSummary,
} from '../src/components/InterviewRoom/ResumeIntro.tsx';

// 1. Seed honesty: 12 exact user-provided movie links, hidden drafts, ZERO invented dialogue/timestamps
const EXPECTED_IDS = [
  'KcK_RuuEwkg', // Toy Story
  '68W45XqqZ48', // Kung Fu Panda
  'v4YnOf4uW-0', // The Lion King
  'f40PK1z7yyw', // Home Alone
  'vdtqSaJO-iM', // Forrest Gump
  'hPI0sQ_y9Nw', // Harry Potter (oEmbed 404)
  '1c49MzF2FRg', // Dead Poets Society (oEmbed 401)
  'szsU_Ce1Uss', // Pursuit of Happyness
  'K7ZUy7eKK70', // The Dark Knight
  'OLCL6OYbSTw', // No Country for Old Men
  'RoYEEjtDYKw', // The Sixth Sense
  'JhMWopjJiI8', // The Conjuring
];

const cinemaSlots = SEED_SCENE_LEVELS.filter((l) => !l.isOriginalPractice);
const practiceSets = SEED_SCENE_LEVELS.filter((l) => l.isOriginalPractice);
assert.equal(cinemaSlots.length, 12, `Expected 12 movie scenes, found ${cinemaSlots.length}`);
assert.equal(practiceSets.length, 0, 'Expected 0 TTS practice sets (removed)');
assert.equal(SERVER_SEED_SCENE_LEVELS.length, SEED_SCENE_LEVELS.length);

for (let i = 0; i < cinemaSlots.length; i++) {
  const slot = cinemaSlots[i];
  assert.equal(slot.youtubeVideoId, EXPECTED_IDS[i], `${slot.id} mismatch`);
  assert.equal(slot.lines.length, 0, `${slot.id}: must NOT invent movie dialogue`);
  assert.equal(slot.clipStart, 0, `${slot.id}: must NOT invent clipStart`);
  assert.equal(slot.clipEnd, 0, `${slot.id}: must NOT invent clipEnd`);
  assert.equal(slot.status, 'draft', `${slot.id}: must stay draft`);
  assert.equal(slot.published, false, `${slot.id}: must stay hidden from playback until published`);
}

// Verify exact recorded oEmbed failure statuses
assert.equal(cinemaSlots.find((s) => s.youtubeVideoId === 'hPI0sQ_y9Nw')?.embedStatus, 'failed');
assert.equal(cinemaSlots.find((s) => s.youtubeVideoId === '1c49MzF2FRg')?.embedStatus, 'failed');
assert.equal(cinemaSlots.filter((s) => s.embedStatus === 'ok').length, 10);

// Drafts are hidden from students (requirement D); published scenes respect age restriction
assert.equal(SERVER_SEED_SCENE_LEVELS.filter((s) => isSceneVisibleOnMap(s, 'college')).length, 0);
assert.equal(SERVER_SEED_SCENE_LEVELS.filter((s) => isSceneVisibleOnMap(s, 'junior')).length, 0);
assert.equal(isSceneVisibleOnMap(SERVER_SEED_SCENE_LEVELS.find((s) => s.youtubeVideoId === 'JhMWopjJiI8')!, 'junior'), false);

// 3. Server-side gating: drafts, invalid segments, and Horror/16+ blocked for junior/school
const samplePublishedHorror = {
  ...SERVER_SEED_SCENE_LEVELS.find((s) => s.youtubeVideoId === 'JhMWopjJiI8')!,
  clipStart: 10,
  clipEnd: 75,
  embedStatus: 'ok' as const,
  status: 'ready' as const,
  published: true,
  lines: [
    { id: 'l1', levelId: 'x', lineIndex: 0, startSec: 10, endSec: 14, speaker: 'A', text: 'Test line', translations: {} },
  ],
};
assert.equal(validateSceneLevelServer(samplePublishedHorror).ok, true);
assert.equal(isSceneRestrictedForUserLevel(samplePublishedHorror, 'junior'), true);
assert.equal(isSceneRestrictedForUserLevel(samplePublishedHorror, 'school'), true);
assert.equal(isSceneRestrictedForUserLevel(samplePublishedHorror, 'college'), false);
assert.equal(isSceneVisibleToStudent(samplePublishedHorror, 'junior'), false);
assert.equal(isSceneVisibleToStudent(samplePublishedHorror, 'school'), false);
assert.equal(isSceneVisibleToStudent(samplePublishedHorror, 'college'), true);

// Draft scene must NEVER be visible even to college
const draftScene = SERVER_SEED_SCENE_LEVELS.find((s) => s.youtubeVideoId === 'KcK_RuuEwkg')!;
assert.equal(isSceneVisibleToStudent(draftScene, 'college'), false);

// Segment outside 50–120s must fail publish validation
const tooShort = { ...samplePublishedHorror, clipStart: 10, clipEnd: 40 };
assert.equal(validateSceneLevelServer(tooShort).ok, false);
const tooLong = { ...samplePublishedHorror, clipStart: 0, clipEnd: 150 };
assert.equal(validateSceneLevelServer(tooLong).ok, false);

// 4. Text normalization & blank density override
assert.equal(normalizeDictationText("“We’re starting — NOW!”"), "we're starting now");
assert.equal(isLetterMatch('A', 'a'), true);
assert.equal(isLetterMatch('b', 'a'), false);
assert.equal(getBlankPercentForDensity('easy', 50), 40);
assert.equal(getBlankPercentForDensity('normal', 50), 60);
assert.equal(getBlankPercentForDensity('hard', 50), 80);

// 5. YouTube ID parser handles URLs and rejects invalid input
assert.equal(parseYouTubeVideoId('https://www.youtube.com/watch?v=KcK_RuuEwkg'), 'KcK_RuuEwkg');
assert.equal(parseYouTubeVideoId('https://youtu.be/68W45XqqZ48?t=12'), '68W45XqqZ48');
assert.equal(parseYouTubeVideoId('not-a-valid-id'), '');

// 6. SRT & VTT import parsers
const sampleSrt = `1
00:00:01,500 --> 00:00:04,200
Hello! Welcome to the station.

2
00:00:05,000 --> 00:00:08,500
<i>Your train arrives soon.</i>`;
const parsedClient = parseSrtOrVtt(sampleSrt, 'lvl-1');
const parsedServer = parseSrtOrVttServer(sampleSrt, 'lvl-1');
assert.equal(parsedClient.length, 2);
assert.equal(parsedServer.length, 2);
assert.equal(parsedClient[0].startSec, 1.5);
assert.equal(parsedClient[0].endSec, 4.2);
assert.equal(parsedClient[1].text, 'Your train arrives soon.');

// YouTube "Show transcript" pasted text & fragment merging
const ytTranscript = `0:08
Hello there
0:10
my friend.
0:14
Welcome back!`;
const ytClient = parseSrtOrVtt(ytTranscript, 'lvl-yt');
const ytServer = parseSrtOrVttServer(ytTranscript, 'lvl-yt');
assert.equal(ytClient.length, 3);
assert.equal(ytServer.length, 3);
const merged = mergeTranscriptFragments(ytClient, 'lvl-yt', 12);
assert.equal(merged.length, 2);
assert.equal(merged[0].text, 'Hello there my friend.');
assert.equal(merged[1].text, 'Welcome back!');

// 7. Blank tokenization (25% vs 100%)
const tokens25 = tokenizeLineForBlanks({ text: 'Good morning everyone on platform four', lineIndex: 0 }, 25);
const tokens100 = tokenizeLineForBlanks({ text: 'Good morning everyone on platform four', lineIndex: 0 }, 100);
assert.ok(tokens25.filter((t) => t.isBlank).length >= 1 && tokens25.filter((t) => t.isBlank).length < tokens25.length);
assert.equal(tokens100.filter((t) => t.isBlank).length, tokens100.length);

// 8. Stars, per-genre unlock gate & progress card
assert.equal(computeStars(69), 0);
assert.equal(computeStars(70), 1);
assert.equal(computeStars(85), 2);
assert.equal(computeStars(94), 3);
assert.ok(computeCharAccuracy(100, 0, 0, 0) === 100);
assert.ok(computeCharAccuracy(100, 10, 2, 0) < 100);
assert.notEqual(pickPraiseWord(1, 0), pickPraiseWord(2, 0));

const pubChain = cinemaSlots.map((s) => ({ ...s, published: true, status: 'ready' as const }));
const anim1 = pubChain.find((s) => s.title === 'Kung Fu Panda')!;
const anim2 = pubChain.find((s) => s.title === 'Toy Story')!;
const fam1 = pubChain.find((s) => s.title === 'Home Alone')!;
// Single chain skipping drafts: Kung Fu Panda -> Toy Story -> Rango -> rest by orderIndex
assert.equal(isLevelUnlocked(anim1, pubChain, {}), true);
assert.equal(isLevelUnlocked(anim2, pubChain, {}), false);
assert.equal(isLevelUnlocked(fam1, pubChain, {}), false);
const progressMap = {
  [anim1.id]: {
    levelId: anim1.id,
    unlocked: true,
    bestAccuracy: 72,
    bestScore: 500,
    stars: 1 as const,
    attemptsCount: 1,
    lastLineIndex: 0,
    resumeDraftJson: '',
    completedAt: '2026-12-25T00:00:00Z',
    updatedAt: '2026-12-25T00:00:00Z',
  },
};
assert.equal(isLevelUnlocked(anim2, pubChain, progressMap), true);

const topMissed = extractTopMissedWords(['station', 'ticket', 'station', 'morning']);
assert.equal(topMissed[0], 'station');
const card = buildRuleBasedProgressCard(
  {
    accuracy: 86,
    maxCombo: 14,
    hintsUsed: 1,
    skippedCount: 0,
    wrongChars: 3,
    totalChars: 80,
    missedWords: ['platform', 'platform', 'ticket'],
  },
  []
);
assert.equal(card.source, 'rule-based');
assert.ok(card.compliment.includes('86%'));
assert.ok(card.weakness.includes('platform'));

// 9. Realistic Interview: 4 distinct interviewers (first names only)
for (const jid of ['judge_female', 'judge_male', 'judge_prof', 'judge_karthik'] as const) {
  const j = JUDGES[jid];
  assert.ok(j, `Missing judge ${jid}`);
  assert.ok(!j.name.includes(' '), `${jid} must use first name only, got "${j.name}"`);
  assert.ok(j.personality && j.pace && j.strictness && j.voiceEnvKey, `${jid} missing persona metadata`);
}

// 10. Honest interview pre-classifier
assert.equal(preClassifyInterviewAnswer({ question: 'Tell me about your favorite project.', studentAnswer: '   ', level: 'college', nextBankQuestion: 'Next?', summary: '' })?.score, 0);
assert.equal(preClassifyInterviewAnswer({ question: 'Why?', studentAnswer: 'shut up you are stupid', level: 'college', nextBankQuestion: 'Next?', summary: '' })?.category, 'rude');
assert.equal(preClassifyInterviewAnswer({ question: 'Describe a challenge.', studentAnswer: 'Honestly I have no clue how to answer this', level: 'school', nextBankQuestion: 'Next?', summary: '' })?.category, 'dont_know');
assert.equal(preClassifyInterviewAnswer({ question: 'What motivates you?', studentAnswer: 'Sorry, could you repeat that?', level: 'school', nextBankQuestion: 'Next?', summary: '' })?.category, 'clarification');
assert.equal(preClassifyInterviewAnswer({ question: 'Strengths?', studentAnswer: 'asdf qwerty zxcvb', level: 'college', nextBankQuestion: 'Next?', summary: '' })?.category, 'off-topic');
assert.equal(preClassifyInterviewAnswer({ question: 'Project?', studentAnswer: 'Last semester I built a solar water heater model with two classmates.', level: 'college', nextBankQuestion: 'Next?', summary: '' }), null);

// 11. v4: Glued YouTube transcript parsing (spoken-time labels, chapters, [music]/[applause])
const gluedSample = `Chapter 1: Morning bus
0:0505 secondsThe bus is late again. [music]
Chapter 2: At the stop
1:021 minute, 2 secondsShall we walk? (applause) It is not far.`;
const gluedClient = parseSrtOrVtt(gluedSample, 'lvl-glued');
const gluedServer = parseSrtOrVttServer(gluedSample, 'lvl-glued');
assert.equal(gluedClient.length, 2, `Expected 2 glued client lines, got ${gluedClient.length}`);
assert.equal(gluedServer.length, 2, `Expected 2 glued server lines, got ${gluedServer.length}`);
assert.equal(gluedClient[0].startSec, 5);
assert.equal(gluedClient[0].text, 'The bus is late again.');
assert.equal(gluedClient[1].startSec, 62);
assert.equal(gluedClient[1].text, 'Shall we walk? It is not far.');
assert.equal(gluedServer[0].text, 'The bus is late again.');
assert.equal(gluedServer[1].text, 'Shall we walk? It is not far.');

// 12. v4: Deterministic Easy (~40%) and Expert (~80%) blanks, identical on replay, >=1 blank/line
const sampleLineText = 'We should leave early before the evening traffic gets heavy today';
const easyA = computeDeterministicBlanks(sampleLineText, 0, 'easy');
const easyB = computeDeterministicBlanks(sampleLineText, 0, 'easy');
const expertA = computeDeterministicBlanks(sampleLineText, 0, 'expert');
const expertServer = computeDeterministicBlanksServer(sampleLineText, 0, 'expert');
assert.deepEqual(easyA, easyB, 'Easy blanks must be identical across replays');
assert.deepEqual(expertA, expertServer, 'Client and server deterministic expert blanks must match');
assert.ok(easyA.length >= 1 && expertA.length > easyA.length, 'Expert must hide more words than Easy');
assert.ok(computeDeterministicBlanks('Hello', 0, 'easy').length === 1, 'Short line must still have >=1 blank');

// 13. v4: Auto segment picker stays inside 50-120s on whole sentences
const longLines = Array.from({ length: 25 }, (_, i) => ({
  id: `al_${i}`,
  levelId: 'auto',
  lineIndex: i,
  startSec: i * 6,
  endSec: i * 6 + 5.5,
  speaker: 'A',
  text: `Sentence number ${i + 1} ends cleanly.`,
  translations: {},
}));
const seg = pickAutoSegmentServer(longLines);
const segDur = seg.clipEnd - seg.clipStart;
assert.ok(segDur >= 50 && segDur <= 120, `Expected segment 50-120s, got ${segDur}s`);
assert.ok(seg.lines.length > 0);

// 14. v4: Bulk filename matching across all 12 movie slugs
const sampleFileNames = [
  'toy_story.srt',
  'kung-fu-panda.vtt',
  'lion_king.txt',
  'home_alone.srt',
  'forrest_gump.srt',
  'harry_potter.srt',
  'dead_poets_society.srt',
  'pursuit_of_happyness.srt',
  'dark_knight.srt',
  'no_country_for_old_men.srt',
  'sixth_sense.srt',
  'conjuring.srt',
];
for (const fname of sampleFileNames) {
  assert.ok(matchSceneByFileName(fname, SERVER_SEED_SCENE_LEVELS), `Failed to match filename ${fname}`);
}
assert.equal(matchSceneByFileName('random_unrelated_notes.txt', SERVER_SEED_SCENE_LEVELS), null);

// 15. v4: Active-typing WPM, clock format, and 2/2/3 progress card
assert.equal(computeWpm(25, 30_000), 10);
assert.equal(computeWpm(0, 60_000), 0);
assert.equal(formatClockSec(65), '1:05');
assert.equal(card.compliments?.length, 2, 'Expected exactly 2 compliments');
assert.equal(card.weaknesses?.length, 2, 'Expected exactly 2 weaknesses');
assert.equal(card.tips?.length, 3, 'Expected exactly 3 tips');

// 16. v4: Resume helpers use only filled resume data, zero fake praise, zero phone/address/DOB
const sampleResume = {
  firstName: 'Aarav',
  classOrGoal: 'Class 7',
  strengthOne: 'Patience',
  strengthTwo: 'Teamwork',
  hobby: 'Drawing',
  proudMoment: 'Helped build the school garden',
  dream: 'Architect',
};
const rSum = buildResumeSummary(sampleResume);
const rQs = buildResumeQuestions(sampleResume);
const rGreet = buildResumeOpeningGreeting(sampleResume, 'Aarav', 10);
assert.ok(rGreet.startsWith('Good morning, Aarav.'));
assert.ok(rSum.includes('Class 7') && !/phone|address|birth/i.test(rSum));
assert.ok(rQs.length >= 4 && rQs.some((q) => q.includes('Patience')));
assert.ok(!buildResumeOpeningGreeting(null, 'Maya', 19).includes('Amazing'));

console.log(
  '[PASS] scene-typing-and-interview.test.ts — 12 seeded scenes, glued YouTube parser, deterministic Easy/Expert blanks, auto-segment, 12-file matching, WPM, 2/2/3 card, 4 interviewers, resume helpers, and honest classifier verified.'
);
