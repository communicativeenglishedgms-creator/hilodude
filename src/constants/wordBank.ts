import type { QuizQuestion, StudentLevel, WordEntry } from '@/src/types';
import { WORD_BANK_JUNIOR, type RawWord } from '@/src/constants/wordBankJunior';
import { WORD_BANK_SCHOOL } from '@/src/constants/wordBankSchool';
import { WORD_BANK_COLLEGE } from '@/src/constants/wordBankCollege';

function inflate(raw: RawWord, level: StudentLevel): WordEntry {
  return {
    word: raw[0],
    partOfSpeech: raw[1],
    meaning: raw[2],
    pronunciation: raw[3],
    synonyms: raw[4],
    antonyms: raw[5],
    examples: raw[6],
    interviewTip: raw[7],
    level,
  };
}

// Deduplicate per level while preserving deterministic order
function buildUniqueList(items: RawWord[], level: StudentLevel): WordEntry[] {
  const seen = new Set<string>();
  const out: WordEntry[] = [];
  for (const r of items) {
    const key = r[0].trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(inflate(r, level));
  }
  return out;
}

export const WORD_BANKS: Record<StudentLevel, WordEntry[]> = {
  junior: buildUniqueList(WORD_BANK_JUNIOR, 'junior'),
  school: buildUniqueList(WORD_BANK_SCHOOL, 'school'),
  college: buildUniqueList(WORD_BANK_COLLEGE, 'college'),
};

export function dayOfYearFromDateKey(dateKey: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!m) {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    return Math.floor((now.getTime() - start.getTime()) / 86400000);
  }
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo, d));
  const start = new Date(Date.UTC(y, 0, 0));
  return Math.floor((dt.getTime() - start.getTime()) / 86400000);
}

export function getWordForDate(level: StudentLevel, dateKey: string): WordEntry {
  const bank = WORD_BANKS[level] || WORD_BANKS.school;
  // Add small level offset so Junior/School/College show distinct words on the same day
  const offset = level === 'junior' ? 0 : level === 'school' ? 11 : 29;
  const day = dayOfYearFromDateKey(dateKey);
  const idx = Math.abs(day + offset) % bank.length;
  return bank[idx];
}

export function findWordEntry(level: StudentLevel, word: string): WordEntry | null {
  const target = word.trim().toLowerCase();
  const primary = WORD_BANKS[level].find((w) => w.word.toLowerCase() === target);
  if (primary) return primary;
  for (const lv of ['junior', 'school', 'college'] as StudentLevel[]) {
    const found = WORD_BANKS[lv].find((w) => w.word.toLowerCase() === target);
    if (found) return found;
  }
  return null;
}

export function getPast30DaysWords(level: StudentLevel): Array<{ dateKey: string; entry: WordEntry }> {
  const list: Array<{ dateKey: string; entry: WordEntry }> = [];
  const now = new Date();
  for (let i = 0; i < 30; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    list.push({ dateKey: key, entry: getWordForDate(level, key) });
  }
  return list;
}

export function buildWordMiniQuiz(entry: WordEntry): QuizQuestion[] {
  const pool = WORD_BANKS[entry.level] || WORD_BANKS.school;
  const others = pool.filter((w) => w.word.toLowerCase() !== entry.word.toLowerCase());
  const pickRand = (arr: string[], n: number) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, n);
  };
  const shuffleOpts = (correct: string, distractors: string[]) => {
    const opts = [correct, ...distractors.slice(0, 3)];
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    return { opts, correctIndex: opts.indexOf(correct) };
  };

  // Q1: Meaning
  const q1Dist = pickRand(others.map((o) => o.meaning), 3);
  const q1 = shuffleOpts(entry.meaning, q1Dist);

  // Q2: Synonym
  const syn = entry.synonyms[0];
  const synDist = pickRand(
    [...entry.antonyms, ...others.slice(0, 12).map((o) => o.antonyms[0])].filter((s) => s.toLowerCase() !== syn.toLowerCase()),
    3
  );
  const q2 = shuffleOpts(syn, synDist);

  // Q3: Antonym
  const ant = entry.antonyms[0];
  const antDist = pickRand(
    [...entry.synonyms, ...others.slice(12, 24).map((o) => o.synonyms[0])].filter((a) => a.toLowerCase() !== ant.toLowerCase()),
    3
  );
  const q3 = shuffleOpts(ant, antDist);

  return [
    {
      id: `wotd_q1_${entry.word}`,
      prompt: `What does "${entry.word}" mean?`,
      options: q1.opts,
      correctIndex: q1.correctIndex,
      explanation: `"${entry.word}" (${entry.partOfSpeech}) means: ${entry.meaning}`,
      topic: 'word choice',
      format: 'one_word',
      level: entry.level,
    },
    {
      id: `wotd_q2_${entry.word}`,
      prompt: `Which word is closest in meaning (synonym) to "${entry.word}"?`,
      options: q2.opts,
      correctIndex: q2.correctIndex,
      explanation: `Synonyms for "${entry.word}" include ${entry.synonyms.join(', ')}.`,
      topic: 'word choice',
      format: 'synonym',
      level: entry.level,
    },
    {
      id: `wotd_q3_${entry.word}`,
      prompt: `Which word is the opposite (antonym) of "${entry.word}"?`,
      options: q3.opts,
      correctIndex: q3.correctIndex,
      explanation: `Antonyms for "${entry.word}" include ${entry.antonyms.join(', ')}.`,
      topic: 'word choice',
      format: 'antonym',
      level: entry.level,
    },
  ];
}
