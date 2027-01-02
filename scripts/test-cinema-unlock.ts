import assert from 'node:assert/strict';
import {
  computeCinemaStars,
  evaluateLevelLockInChain,
  evaluateUnlockFromPrevious,
  findNextUpLevelId,
  formatCinemaLevelNumber,
  mergeBestProgress,
  type CinemaChainLevel,
  type CinemaChainProgress,
} from '../shared/cinemaUnlock.js';

const chain: CinemaChainLevel[] = [
  { id: 'lvl-1', title: 'Level One', orderIndex: 1 },
  { id: 'lvl-2', title: 'Level Two', orderIndex: 2 },
  { id: 'lvl-3', title: 'Level Three', orderIndex: 3 },
];

// 1. Complete 0/1/2/3 stars x attempts 1/2/3 matrix
for (const attempts of [0, 1, 2, 3, 4]) {
  const zero = evaluateUnlockFromPrevious({ prevTitle: 'Level One', prevStars: 0, prevAttemptsCount: attempts });
  assert.equal(zero.unlocked, false, `0 stars with ${attempts} attempts must stay locked`);
}

assert.equal(evaluateUnlockFromPrevious({ prevTitle: 'Level One', prevStars: 1, prevAttemptsCount: 1 }).unlocked, false, '1 star, 1 attempt must stay locked');
assert.equal(evaluateUnlockFromPrevious({ prevTitle: 'Level One', prevStars: 1, prevAttemptsCount: 1 }).remainingTries, 2);

assert.equal(evaluateUnlockFromPrevious({ prevTitle: 'Level One', prevStars: 1, prevAttemptsCount: 2 }).unlocked, false, '1 star, 2 attempts must stay locked');
assert.equal(evaluateUnlockFromPrevious({ prevTitle: 'Level One', prevStars: 1, prevAttemptsCount: 2 }).remainingTries, 1);

assert.equal(evaluateUnlockFromPrevious({ prevTitle: 'Level One', prevStars: 1, prevAttemptsCount: 3 }).unlocked, true, '1 star, 3 attempts must unlock');
assert.equal(evaluateUnlockFromPrevious({ prevTitle: 'Level One', prevStars: 1, prevAttemptsCount: 4 }).unlocked, true, '1 star, 4 attempts must stay unlocked');

for (const attempts of [1, 2, 3]) {
  assert.equal(evaluateUnlockFromPrevious({ prevTitle: 'Level One', prevStars: 2, prevAttemptsCount: attempts }).unlocked, true, `2 stars, ${attempts} attempt(s) must unlock`);
  assert.equal(evaluateUnlockFromPrevious({ prevTitle: 'Level One', prevStars: 3, prevAttemptsCount: attempts }).unlocked, true, `3 stars, ${attempts} attempt(s) must unlock`);
}

// 2. Monotonic unlock: already unlocked never re-locks even if earlier level has 0 stars
assert.equal(
  evaluateUnlockFromPrevious({ prevTitle: 'Level One', prevStars: 0, prevAttemptsCount: 0, alreadyUnlocked: true }).unlocked,
  true
);

// 3. Lower score never replaces better score/stars
const firstHigh = mergeBestProgress(undefined, { accuracy: 92, score: 500, stars: 3, isHarderMode: false });
const secondLow = mergeBestProgress(firstHigh, { accuracy: 45, score: 120, stars: 0, isHarderMode: false });
assert.equal(secondLow.bestAccuracy, 92, 'Lower accuracy must not overwrite bestAccuracy');
assert.equal(secondLow.bestScore, 500, 'Lower score must not overwrite bestScore');
assert.equal(secondLow.stars, 3, 'Lower stars must not overwrite best stars');
assert.equal(secondLow.attemptsCount, 2, 'Attempts count must increment on completed attempt');

// 4. Chain check: level 1 always open; level 3 cannot open while level 2 is locked (unless earned)
const emptyProg = new Map<string, CinemaChainProgress>();
assert.equal(
  evaluateLevelLockInChain({ levelId: 'lvl-1', orderedLevels: chain, getProgress: (id) => emptyProg.get(id) }).unlocked,
  true
);
assert.equal(
  evaluateLevelLockInChain({ levelId: 'lvl-2', orderedLevels: chain, getProgress: (id) => emptyProg.get(id) }).unlocked,
  false
);
assert.equal(
  evaluateLevelLockInChain({ levelId: 'lvl-3', orderedLevels: chain, getProgress: (id) => emptyProg.get(id) }).unlocked,
  false
);

// Earned later level stays open
const earnedLater = new Map<string, CinemaChainProgress>([['lvl-3', { unlocked: true, stars: 2 }]]);
assert.equal(
  evaluateLevelLockInChain({ levelId: 'lvl-3', orderedLevels: chain, getProgress: (id) => earnedLater.get(id) }).unlocked,
  true
);

// 5. Numbering & UP NEXT checks
assert.equal(formatCinemaLevelNumber(0), '01');
assert.equal(formatCinemaLevelNumber(1), '02');
assert.equal(computeCinemaStars(95), 3);
assert.equal(computeCinemaStars(85), 2);
assert.equal(computeCinemaStars(72), 1);
assert.equal(computeCinemaStars(69), 0);
assert.equal(computeCinemaStars(90), 2);

const masteredAll = new Map<string, CinemaChainProgress>([
  ['lvl-1', { stars: 3, attemptsCount: 1 }],
  ['lvl-2', { stars: 2, attemptsCount: 1, unlocked: true }],
  ['lvl-3', { stars: 2, attemptsCount: 1, unlocked: true }],
]);
assert.equal(
  findNextUpLevelId({ orderedLevels: chain, getProgress: (id) => masteredAll.get(id) }),
  null,
  'UP NEXT should be null when all levels have 2+ stars'
);

console.log('ALL CINEMA UNLOCK TESTS PASSED');
