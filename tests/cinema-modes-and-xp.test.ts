import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CINEMA_XP_MULTIPLIERS,
  computeServerCinemaXp,
  getLevelLockInfo,
  normalizeCinemaModeKey,
  normalizeDictationText,
  UNLOCK_ACCURACY_THRESHOLD,
} from '../src/utils/sceneTypingLogic.ts';
import type { SceneLevel } from '../src/types/sceneTyping.ts';

function readRel(p: string) {
  return fs.readFileSync(path.resolve(process.cwd(), p), 'utf8');
}

// 1. Canonical mode normalization & XP multipliers
assert.equal(normalizeCinemaModeKey('fill_blanks'), 'fill_blanks');
assert.equal(normalizeCinemaModeKey('full_hints'), 'full_hints');
assert.equal(normalizeCinemaModeKey('listen_type'), 'listen_type');
assert.equal(normalizeCinemaModeKey('easy'), 'fill_blanks');
assert.equal(normalizeCinemaModeKey('expert'), 'listen_type');
assert.equal(normalizeCinemaModeKey('challenge'), 'listen_type');

assert.deepEqual(CINEMA_XP_MULTIPLIERS, {
  fill_blanks: 1,
  full_hints: 1.5,
  listen_type: 2,
});

// 2. Ignore capitals & punctuation
assert.equal(
  normalizeDictationText("Hello, World! It's   a GREAT day..."),
  "hello world it's a great day"
);
assert.equal(
  normalizeDictationText('“Don’t stop—keep going?”'),
  "\"don't stop keep going\"".replace(/"/g, '')
);

// 3. Server-side XP multipliers & anti-farming
const baseInput = {
  accuracy: 90,
  stars: 2,
  maxCombo: 10,
  totalChars: 80,
  unlockThreshold: 70,
  priorClearedForMode: false,
  priorBestAccuracyForMode: 0,
  priorAttemptsForMode: 0,
};

const xpFill = computeServerCinemaXp({ ...baseInput, mode: 'fill_blanks' });
const xpHints = computeServerCinemaXp({ ...baseInput, mode: 'full_hints' });
const xpListen = computeServerCinemaXp({ ...baseInput, mode: 'listen_type' });

assert.equal(xpFill.multiplier, 1);
assert.equal(xpHints.multiplier, 1.5);
assert.equal(xpListen.multiplier, 2);
assert.ok(xpFill.xpEarned > 0);
assert.equal(xpHints.xpEarned, Math.round(xpFill.xpEarned * 1.5));
assert.equal(xpListen.xpEarned, Math.round(xpFill.xpEarned * 2));
assert.equal(xpFill.xpAlreadyClaimed, false);

// Replay with same or lower accuracy MUST yield 0 XP
const replaySame = computeServerCinemaXp({
  ...baseInput,
  mode: 'fill_blanks',
  accuracy: 88,
  priorClearedForMode: true,
  priorBestAccuracyForMode: 90,
  priorAttemptsForMode: 1,
});
assert.equal(replaySame.xpEarned, 0);
assert.equal(replaySame.xpAlreadyClaimed, true);

// Replay beating personal best by >= 5% yields small capped improvement bonus
const replayImproved = computeServerCinemaXp({
  ...baseInput,
  mode: 'listen_type',
  accuracy: 96,
  priorClearedForMode: true,
  priorBestAccuracyForMode: 86,
  priorAttemptsForMode: 1,
});
assert.ok(replayImproved.xpEarned > 0 && replayImproved.xpEarned <= 18, `Expected small bonus 1..18, got ${replayImproved.xpEarned}`);
assert.equal(replayImproved.xpAlreadyClaimed, false);

// Empty/tampered payload yields 0 XP
const tampered = computeServerCinemaXp({ ...baseInput, mode: 'listen_type', totalChars: 1 });
assert.equal(tampered.xpEarned, 0);

// Below 70% only grants tiny 5 XP warm-up once (cannot be farmed)
const failFirst = computeServerCinemaXp({ ...baseInput, mode: 'fill_blanks', accuracy: 50, stars: 0, priorAttemptsForMode: 0 });
const failSecond = computeServerCinemaXp({ ...baseInput, mode: 'fill_blanks', accuracy: 50, stars: 0, priorAttemptsForMode: 1 });
assert.equal(failFirst.xpEarned, 5);
assert.equal(failSecond.xpEarned, 0);
assert.equal(failSecond.xpAlreadyClaimed, true);

// 4. Keep 70% unlock threshold
assert.equal(UNLOCK_ACCURACY_THRESHOLD, 70);
const lv1: SceneLevel = {
  id: 'lv1',
  slug: 'kung-fu-panda',
  title: 'Kung Fu Panda',
  sourceFilm: 'Kung Fu Panda',
  description: '',
  provider: 'youtube',
  youtubeVideoId: 'dQw4w9WgXcQ',
  videoUrl: '',
  clipStart: 0,
  clipEnd: 60,
  durationSec: 60,
  difficulty: 'easy',
  blankPercent: 40,
  genre: 'Animation',
  genres: ['Animation'],
  ageRating: 'all',
  unlockThreshold: 70,
  orderIndex: 1,
  published: true,
  isOriginalPractice: false,
  status: 'ready',
  embedStatus: 'ok',
  tags: [],
  lines: [],
};
const lv2: SceneLevel = { ...lv1, id: 'lv2', title: 'Toy Story', orderIndex: 2 };
assert.equal(getLevelLockInfo(lv2, [lv1, lv2], { lv1: { bestAccuracy: 69 } as never }).unlocked, false);
assert.equal(getLevelLockInfo(lv2, [lv1, lv2], { lv1: { bestAccuracy: 70 } as never }).unlocked, true);

// 5. Verify stage UI implements all 3 modes & server handler enforces anti-farming
const stageSrc = readRel('src/components/SceneTyping/SceneTypingStage.tsx');
for (const tok of ['fill_blanks', 'full_hints', 'listen_type', 'onCompositionStart', 'onCompositionEnd']) {
  assert.ok(stageSrc.includes(tok), `SceneTypingStage missing: ${tok}`);
}
const apiSrc = readRel('server/apiHandler.ts');
for (const tok of ['priorClearedForMode', 'xpMultiplier', 'xpAlreadyClaimed', 'XP already claimed for this mode']) {
  assert.ok(apiSrc.includes(tok), `Server API must enforce anti-farming check: ${tok}`);
}

console.log('[PASS] cinema-modes-and-xp.test.ts — 3 Cinema modes, ×1/×1.5/×2 multipliers, punctuation/case normalization, 70% lock, and server anti-farm XP verified.');
