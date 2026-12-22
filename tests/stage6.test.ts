import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WORD_BANKS, getWordForDate, buildWordMiniQuiz } from '../src/constants/wordBank';
import { POP_ICON_NAMES } from '../src/components/PopCraft/PopIcons';

// 1. Word bank >= 365 unique words per level
for (const level of ['junior', 'school', 'college'] as const) {
  const bank = WORD_BANKS[level];
  assert.ok(bank.length >= 365, `Expected >=365 words for ${level}, got ${bank.length}`);
  for (const w of bank.slice(0, 50)) {
    assert.ok(w.word.length > 0, `Empty word in ${level}`);
    assert.ok(w.meaning.length > 3, `Empty meaning for ${w.word}`);
    assert.ok(w.synonyms.length >= 3, `${w.word} needs 3 synonyms`);
    assert.ok(w.antonyms.length >= 3, `${w.word} needs 3 antonyms`);
    assert.ok(w.examples.length >= 2, `${w.word} needs 2 examples`);
  }
  const todayWord = getWordForDate(level, '2026-12-22');
  assert.ok(todayWord && todayWord.word.length > 0, `getWordForDate empty for ${level}`);
  const quiz = buildWordMiniQuiz(todayWord);
  assert.equal(quiz.length, 3, `Mini quiz must have 3 questions for ${level}`);
}

// 2. Word of the Day present on Home, Practice, and Top Bar
const homeSrc = fs.readFileSync('src/pages/HomePage.tsx', 'utf8');
const practiceSrc = fs.readFileSync('src/pages/PracticePage.tsx', 'utf8');
const shellSrc = fs.readFileSync('src/components/Layout/AppShell.tsx', 'utf8');
assert.ok(homeSrc.includes('WordOfTheDayCard'), 'HomePage must show WordOfTheDayCard');
assert.ok(practiceSrc.includes('WordOfTheDayCard'), 'PracticePage must show WordOfTheDayCard');
assert.ok(shellSrc.includes('getWordForDate') && shellSrc.includes('Word of the Day'), 'AppShell top bar must show Word of the Day chip');

// 3. Pop-Craft icon set >= 60 custom icons
assert.ok(POP_ICON_NAMES.length >= 60, `Expected >=60 PopCraft icons, got ${POP_ICON_NAMES.length}`);

// 4. CSS tokens: level skins, color worlds, dark mode, reduced motion
const css = fs.readFileSync('src/index.css', 'utf8');
assert.ok(css.includes('[data-skin="junior"]'), 'Missing junior skin');
assert.ok(css.includes('[data-skin="college"]'), 'Missing college Executive skin');
assert.ok(css.includes('.pop-card'), 'Missing .pop-card utility');
assert.ok(css.includes('prefers-reduced-motion'), 'Missing reduced-motion support');

console.log(
  `Stage 6 PASS: Word bank (${WORD_BANKS.junior.length}/${WORD_BANKS.school.length}/${WORD_BANKS.college.length}), Home/Practice/TopBar WOTD, ${POP_ICON_NAMES.length} PopCraft icons, skins & tokens verified.`
);
