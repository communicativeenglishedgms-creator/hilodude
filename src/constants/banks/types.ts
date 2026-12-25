export type QuestionAge = 'junior' | 'school' | 'college';
export type QuestionDifficulty = 'easy' | 'medium' | 'hard';
export type BankQuestionType =
  | 'mcq'
  | 'fill_blank'
  | 'reorder_words'
  | 'listen_choose'
  | 'speak_answer';

export interface CheckedBankQuestion {
  id: string;
  bankId: string;
  type: BankQuestionType;
  age: QuestionAge;
  difficulty: QuestionDifficulty;
  prompt: string;
  options?: [string, string, string, string];
  correctIndex?: number;
  answer: string;
  words?: string[];
  listenText?: string;
  acceptKeywords?: string[];
  explanation: string;
  topic: string;
}

/**
 * Compact tuple formats used inside static bank files so every question stays
 * human-readable, checked, and zero-AI at runtime.
 */
export type McqRow = [
  prompt: string,
  options: [string, string, string, string],
  correctIndex: 0 | 1 | 2 | 3,
  explanation: string,
  age: QuestionAge,
  difficulty: QuestionDifficulty,
];

export type ReorderRow = [
  prompt: string,
  sentence: string,
  explanation: string,
  age: QuestionAge,
  difficulty: QuestionDifficulty,
];

export type ListenRow = [
  prompt: string,
  listenText: string,
  options: [string, string, string, string],
  correctIndex: 0 | 1 | 2 | 3,
  explanation: string,
  age: QuestionAge,
  difficulty: QuestionDifficulty,
];

export type SpeakRow = [
  prompt: string,
  sampleAnswer: string,
  acceptKeywords: string[],
  explanation: string,
  age: QuestionAge,
  difficulty: QuestionDifficulty,
];

/**
 * Rotates a 4-option tuple deterministically so static `correctIndex` values are
 * evenly balanced across positions 0, 1, 2, and 3 (25% each).
 */
function rotateToPosition(
  options: [string, string, string, string],
  currentIdx: number,
  targetIdx: number
): [string, string, string, string] {
  const shift = (targetIdx - currentIdx + 4) % 4;
  if (shift === 0) return [...options] as [string, string, string, string];
  const out = new Array<string>(4);
  for (let i = 0; i < 4; i++) {
    out[(i + shift) % 4] = options[i];
  }
  return out as [string, string, string, string];
}

export function buildLessonBank(params: {
  bankId: string;
  topic: string;
  mcq: McqRow[];
  fillBlank: McqRow[];
  reorder: ReorderRow[];
  listen: ListenRow[];
  speak: SpeakRow[];
}): CheckedBankQuestion[] {
  const out: CheckedBankQuestion[] = [];
  const startOffset =
    Array.from(params.bankId).reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 4;
  let choiceCounter = startOffset;
  let seq = 1;

  const pushChoice = (
    type: 'mcq' | 'fill_blank' | 'listen_choose',
    row: McqRow,
    listenText?: string
  ) => {
    const [prompt, options, origIdx, explanation, age, difficulty] = row;
    const targetIdx = (choiceCounter % 4) as 0 | 1 | 2 | 3;
    choiceCounter += 1;
    const balancedOpts = rotateToPosition(options, origIdx, targetIdx);
    out.push({
      id: `${params.bankId}_${seq++}`,
      bankId: params.bankId,
      type,
      age,
      difficulty,
      prompt,
      options: balancedOpts,
      correctIndex: targetIdx,
      answer: balancedOpts[targetIdx],
      ...(listenText ? { listenText } : {}),
      explanation,
      topic: params.topic,
    });
  };

  for (const row of params.mcq) {
    pushChoice('mcq', row);
  }
  for (const row of params.fillBlank) {
    pushChoice('fill_blank', row);
  }
  for (const row of params.reorder) {
    const [prompt, sentence, explanation, age, difficulty] = row;
    const words = sentence.split(/\s+/).filter(Boolean);
    out.push({
      id: `${params.bankId}_${seq++}`,
      bankId: params.bankId,
      type: 'reorder_words',
      age,
      difficulty,
      prompt,
      words,
      answer: sentence,
      explanation,
      topic: params.topic,
    });
  }
  for (const row of params.listen) {
    const [prompt, listenText, options, origIdx, explanation, age, difficulty] = row;
    pushChoice('listen_choose', [prompt, options, origIdx, explanation, age, difficulty], listenText);
  }
  for (const row of params.speak) {
    const [prompt, sampleAnswer, acceptKeywords, explanation, age, difficulty] = row;
    out.push({
      id: `${params.bankId}_${seq++}`,
      bankId: params.bankId,
      type: 'speak_answer',
      age,
      difficulty,
      prompt,
      answer: sampleAnswer,
      acceptKeywords,
      explanation,
      topic: params.topic,
    });
  }

  return out;
}
