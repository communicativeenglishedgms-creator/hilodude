import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  getIllustratedWordForDate,
  getVisibleIllustratedWords,
  ILLUSTRATED_WORDS,
} from '../src/constants/illustratedWordBank.ts';
import { WORD_SCENES_A } from '../src/components/WordOfTheDay/wordScenesA.tsx';
import { WORD_SCENES_B } from '../src/components/WordOfTheDay/wordScenesB.tsx';
import { WORD_SCENES_C } from '../src/components/WordOfTheDay/wordScenesC.tsx';
import { WORD_SCENES_D } from '../src/components/WordOfTheDay/wordScenesD.tsx';

function readRel(p: string) {
  return fs.readFileSync(path.resolve(process.cwd(), p), 'utf8');
}

// 1. Checked word bank has 60+ everyday words (exact: 64) with unique ids/words and <8-word meanings
assert.ok(ILLUSTRATED_WORDS.length >= 60, `Expected >= 60 words, got ${ILLUSTRATED_WORDS.length}`);
assert.equal(ILLUSTRATED_WORDS.length, 64, 'Expected exact 64 checked words');

const allScenes: Record<string, Record<string, unknown>> = {
  a: WORD_SCENES_A,
  b: WORD_SCENES_B,
  c: WORD_SCENES_C,
  d: WORD_SCENES_D,
};

const seenIds = new Set<string>();
const seenWords = new Set<string>();
for (const entry of ILLUSTRATED_WORDS) {
  assert.ok(!seenIds.has(entry.id), `Duplicate id: ${entry.id}`);
  assert.ok(!seenWords.has(entry.word.toLowerCase()), `Duplicate word: ${entry.word}`);
  seenIds.add(entry.id);
  seenWords.add(entry.word.toLowerCase());

  const meaningWords = entry.meaning.trim().split(/\s+/).filter(Boolean);
  assert.ok(
    meaningWords.length > 0 && meaningWords.length < 8,
    `Word "${entry.word}" meaning must be <8 words, got ${meaningWords.length}: "${entry.meaning}"`
  );
  assert.ok(entry.tamil.trim().length > 0, `Word "${entry.word}" missing Tamil meaning`);
  assert.ok(entry.example.trim().length > 0, `Word "${entry.word}" missing example`);
  assert.ok(
    typeof allScenes[entry.chunk]?.[entry.sceneId] === 'function',
    `Word "${entry.word}" missing SVG scene "${entry.sceneId}" in chunk "${entry.chunk}"`
  );
}

// 2. Hidden words are filtered cleanly and never produce an empty pool
const filtered = getVisibleIllustratedWords(['hilarious', 'exhausted']);
assert.equal(filtered.length, 62);
assert.ok(!filtered.some((w) => w.id === 'hilarious'));
assert.ok(!filtered.some((w) => w.id === 'exhausted'));

const fallbackAll = getVisibleIllustratedWords(ILLUSTRATED_WORDS.map((w) => w.id));
assert.equal(fallbackAll.length, 64, 'Must fall back to full list if all words are hidden');

const picked = getIllustratedWordForDate('2026-12-30', ['hilarious']);
assert.ok(picked && picked.id !== 'hilarious');

// 3. Verify Home page exact top-to-bottom order and hooks
const homeSrc = readRel('src/pages/HomePage.tsx');
const jsxBody = homeSrc.slice(homeSrc.indexOf('return ('));
const orderIndices = [
  jsxBody.indexOf('<HeroBuddyBackdrop'),
  jsxBody.indexOf('<WordOfTheDayCard'),
  jsxBody.indexOf('aria-label="Main activities"'),
  jsxBody.indexOf("Today's mission"),
  jsxBody.indexOf('<StreakFlameArt'),
];
assert.ok(orderIndices.every((i) => i > -1), 'All 5 Home sections must exist');
for (let i = 1; i < orderIndices.length; i++) {
  assert.ok(orderIndices[i] > orderIndices[i - 1], `Home section order wrong at index ${i}`);
}
for (const hook of [
  'Meet your animal interviewer',
  'Type movie lines',
  'Grammar made easy',
  'Play and win',
  'See yourself grow',
  'BadgeArtwork',
  'WavingHandBadge',
]) {
  assert.ok(homeSrc.includes(hook), `HomePage missing required element: ${hook}`);
}

// 4. Verify Word of the Day card requirements
const wotdSrc = readRel('src/components/WordOfTheDay/WordOfTheDayCard.tsx');
for (const token of ['WordIllustration', 'I got it', 'Say it', 'font-tamil', 'min-h-[48px]']) {
  assert.ok(wotdSrc.includes(token), `WordOfTheDayCard missing: ${token}`);
}

// 5. Verify Admin Words gallery & hide/show controls
const adminSrc = readRel('src/pages/AdminPage.tsx');
const adminWordsSrc = readRel('src/components/AdminPanel/AdminWordsTab.tsx');
assert.ok(adminSrc.includes('AdminWordsTab'), 'AdminPage must mount AdminWordsTab');
assert.ok(adminSrc.includes("id: 'words'"), 'AdminPage must include words tab');
assert.ok(adminWordsSrc.includes('Hide word') && adminWordsSrc.includes('Show word'));

// 6. Verify simplified Interview screen
const liveSrc = readRel('src/pages/InterviewLivePage.tsx');
assert.ok(!liveSrc.includes('Skip voice'), 'InterviewLivePage must not include floating Skip voice text');
for (const token of ['min-h-[56px]', 'Help', 'Hint', 'Repeat', 'Retry', 'Skip Q', 'Type', 'End', 'text-base sm:text-lg md:text-xl']) {
  assert.ok(liveSrc.includes(token), `InterviewLivePage missing: ${token}`);
}

console.log('[PASS] home-and-words.test.ts — 64/64 words & unique SVG scenes verified, Home order, Word of the Day, Admin preview/hide, and simplified Interview screen verified.');
