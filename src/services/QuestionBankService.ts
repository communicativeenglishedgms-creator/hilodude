import type { ManagedQuestion, QuestionProvenance } from '@/src/types';

const BANK_KEY = 'hilodude_question_bank_v1';

/**
 * Honest Question Bank Service.
 * STRICT POLICY: Never fabricate official previous-year exam questions!
 * Built-in starter items are explicitly labelled 'ai_practice' or 'admin_created'.
 * Only genuine admin-imported or verified papers are tagged 'verified_pyq'.
 */
const STARTER_BANK: ManagedQuestion[] = [
  {
    id: 'ai-001',
    prompt: 'Select the grammatically correct sentence.',
    options: [
      'One of my friends live in Madurai.',
      'One of my friends lives in Madurai.',
      'One of my friend lives in Madurai.',
      'One of my friends living in Madurai.',
    ],
    correctIndex: 1,
    explanation: '"One" is the true singular subject, so the verb takes -s ("lives").',
    subject: 'English',
    topic: 'subject-verb',
    grammarConcept: 'Subject-Verb Agreement',
    exam: 'Practice Drill',
    year: null,
    source: 'Generated Grammar Drill',
    difficulty: 'medium',
    repeated: true,
    provenance: 'ai_practice',
    status: 'approved',
    createdAt: '2026-01-10T00:00:00.000Z',
  },
  {
    id: 'ai-002',
    prompt: 'Choose the right article: "She waited for ____ hour near the bus stop."',
    options: ['a', 'an', 'the', 'no article'],
    correctIndex: 1,
    explanation: '"Hour" starts with a silent h and a vowel sound, so use "an".',
    subject: 'English',
    topic: 'articles',
    grammarConcept: 'Articles (sound rule)',
    exam: 'Practice Drill',
    year: null,
    source: 'Generated Grammar Drill',
    difficulty: 'easy',
    repeated: true,
    provenance: 'ai_practice',
    status: 'approved',
    createdAt: '2026-01-10T00:00:00.000Z',
  },
  {
    id: 'ai-003',
    prompt: 'Fill in the blank: "Our project review is scheduled ____ Friday morning."',
    options: ['in', 'at', 'on', 'by from'],
    correctIndex: 2,
    explanation: 'Specific days of the week take "on".',
    subject: 'English',
    topic: 'prepositions',
    grammarConcept: 'Prepositions of Time',
    exam: 'Practice Drill',
    year: null,
    source: 'Generated Grammar Drill',
    difficulty: 'easy',
    repeated: true,
    provenance: 'ai_practice',
    status: 'approved',
    createdAt: '2026-01-10T00:00:00.000Z',
  },
  {
    id: 'ai-004',
    prompt: 'Pick the sentence without a double past error.',
    options: [
      "He didn't went to the seminar.",
      "He didn't go to the seminar.",
      "He didn't gone to the seminar.",
      "He didn't going to the seminar.",
    ],
    correctIndex: 1,
    explanation: 'After "did" or "didn\'t", always use the base form of the verb.',
    subject: 'English',
    topic: 'tenses',
    grammarConcept: 'Simple Past with did',
    exam: 'Practice Drill',
    year: null,
    source: 'Generated Grammar Drill',
    difficulty: 'easy',
    repeated: true,
    provenance: 'ai_practice',
    status: 'approved',
    createdAt: '2026-01-10T00:00:00.000Z',
  },
  {
    id: 'ai-005',
    prompt: 'Identify the correct passive voice for "The team finished the design."',
    options: [
      'The design was finished by the team.',
      'The design is finish by the team.',
      'The design finished by the team.',
      'The design were finished by the team.',
    ],
    correctIndex: 0,
    explanation: 'Simple past passive uses "was/were" + V3 ("finished").',
    subject: 'English',
    topic: 'structure',
    grammarConcept: 'Active and Passive Voice',
    exam: 'Practice Drill',
    year: null,
    source: 'Generated Grammar Drill',
    difficulty: 'medium',
    repeated: false,
    provenance: 'ai_practice',
    status: 'approved',
    createdAt: '2026-01-10T00:00:00.000Z',
  },
  {
    id: 'adm-001',
    prompt: 'Choose the most polite interview phrase.',
    options: [
      'Revert back fast.',
      'Could you please share the next steps?',
      'Tell me now if I passed.',
      'Give me feedback right away.',
    ],
    correctIndex: 1,
    explanation: 'Polite modals ("Could you please") sound confident and professional.',
    subject: 'English',
    topic: 'modals',
    grammarConcept: 'Polite Modals',
    exam: 'Mentor Set',
    year: null,
    source: 'Mentor Practice Set',
    difficulty: 'medium',
    repeated: true,
    provenance: 'admin_created',
    status: 'approved',
    createdAt: '2026-01-11T00:00:00.000Z',
  },
  {
    id: 'adm-002',
    prompt: 'Pick the sentence with zero word mix-ups.',
    options: [
      "There happy with they're scores.",
      "They're happy with their scores.",
      'Their happy with there scores.',
      "They're happy with there scores.",
    ],
    correctIndex: 1,
    explanation: '"They\'re" = they are; "their" = belonging to them.',
    subject: 'English',
    topic: 'word choice',
    grammarConcept: 'Confused Words',
    exam: 'Mentor Set',
    year: null,
    source: 'Mentor Practice Set',
    difficulty: 'hard',
    repeated: true,
    provenance: 'admin_created',
    status: 'approved',
    createdAt: '2026-01-11T00:00:00.000Z',
  },
  {
    id: 'ai-006',
    prompt: 'Select the clean conjunction sentence.',
    options: [
      'Although it rained, but we reached early.',
      'Although it rained, we reached early.',
      'Because it rained, but we reached early.',
      'It rained although, but we reached early.',
    ],
    correctIndex: 1,
    explanation: 'Never use "although" and "but" together in one sentence.',
    subject: 'English',
    topic: 'conjunctions',
    grammarConcept: 'Conjunction Pairing',
    exam: 'Practice Drill',
    year: null,
    source: 'Generated Grammar Drill',
    difficulty: 'medium',
    repeated: true,
    provenance: 'ai_practice',
    status: 'approved',
    createdAt: '2026-01-12T00:00:00.000Z',
  },
];

export const PROVENANCE_META: Record<
  QuestionProvenance,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  verified_pyq: {
    label: 'Verified Previous-Year',
    shortLabel: 'Verified PYQ',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-400 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-700',
  },
  ai_practice: {
    label: 'AI-Generated Practice',
    shortLabel: 'AI Practice',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-400 dark:bg-sky-950/70 dark:text-sky-200 dark:border-sky-700',
  },
  admin_created: {
    label: 'Administrator-Created',
    shortLabel: 'Admin Created',
    badgeClass: 'bg-violet-100 text-violet-900 border-violet-400 dark:bg-violet-950/70 dark:text-violet-200 dark:border-violet-700',
  },
};

function normalizeStem(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
}

function toFourOptions(raw: string[]): [string, string, string, string] {
  const clean = raw.map((s) => String(s || '').trim());
  while (clean.length < 4) clean.push('None of the above');
  return [clean[0], clean[1], clean[2], clean[3]];
}

export function loadQuestionBank(): ManagedQuestion[] {
  try {
    const raw = localStorage.getItem(BANK_KEY);
    if (!raw) return STARTER_BANK;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return STARTER_BANK;
    return parsed as ManagedQuestion[];
  } catch {
    return STARTER_BANK;
  }
}

export function saveQuestionBank(list: ManagedQuestion[]): void {
  try {
    localStorage.setItem(BANK_KEY, JSON.stringify(list));
  } catch {
    // ignore quota errors
  }
}

export function isDuplicatePrompt(prompt: string, existing: ManagedQuestion[], ignoreId?: string): boolean {
  const norm = normalizeStem(prompt);
  if (!norm) return false;
  return existing.some((q) => q.id !== ignoreId && normalizeStem(q.prompt) === norm);
}

export function upsertQuestion(item: ManagedQuestion): { list: ManagedQuestion[]; duplicate: boolean } {
  const list = loadQuestionBank();
  const duplicate = isDuplicatePrompt(item.prompt, list, item.id);
  const idx = list.findIndex((q) => q.id === item.id);
  const next = idx >= 0 ? list.map((q) => (q.id === item.id ? item : q)) : [item, ...list];
  saveQuestionBank(next);
  return { list: next, duplicate };
}

export function deleteQuestionById(id: string): ManagedQuestion[] {
  const next = loadQuestionBank().filter((q) => q.id !== id);
  saveQuestionBank(next);
  return next;
}

export function approveQuestionById(id: string): ManagedQuestion[] {
  const next = loadQuestionBank().map((q) =>
    q.id === id ? { ...q, status: 'approved' as const } : q,
  );
  saveQuestionBank(next);
  return next;
}

interface RawImportRow {
  prompt?: string;
  options?: string[];
  answer?: string;
  correctIndex?: number;
  explanation?: string;
  topic?: string;
  grammarConcept?: string;
  exam?: string;
  year?: number | null;
  source?: string;
  difficulty?: string;
  repeated?: boolean;
}

/**
 * Parse JSON, CSV, or structured plain-text imports into candidate ManagedQuestions.
 */
export function parseImportedQuestions(
  rawText: string,
  meta: { provenance: QuestionProvenance; exam?: string; year?: number | null; source?: string; approved?: boolean },
): { imported: ManagedQuestion[]; skippedDuplicates: number; errors: string[] } {
  const existing = loadQuestionBank();
  const imported: ManagedQuestion[] = [];
  const errors: string[] = [];
  let skippedDuplicates = 0;

  const trimmed = rawText.trim();
  if (!trimmed) {
    return { imported: [], skippedDuplicates: 0, errors: ['Empty input content.'] };
  }

  const pushCandidate = (cand: RawImportRow, idx: number) => {
    const prompt = String(cand.prompt || '').trim();
    const rawOpts = Array.isArray(cand.options)
      ? cand.options.map((o) => String(o).trim()).filter(Boolean)
      : [];
    if (!prompt || rawOpts.length < 2) {
      errors.push(`Row ${idx + 1}: Needs a prompt and at least 2 options.`);
      return;
    }
    const options = toFourOptions(rawOpts);
    let correctIndex = typeof cand.correctIndex === 'number' ? cand.correctIndex : -1;
    if (correctIndex < 0 && cand.answer) {
      const target = String(cand.answer).trim().toLowerCase();
      correctIndex = options.findIndex((o) => o.toLowerCase() === target);
    }
    if (correctIndex < 0 || correctIndex > 3) {
      errors.push(`Row ${idx + 1}: Answer did not match one of the options.`);
      return;
    }
    if (isDuplicatePrompt(prompt, [...existing, ...imported])) {
      skippedDuplicates += 1;
      return;
    }
    imported.push({
      id: `imp_${Date.now()}_${idx}`,
      prompt,
      options,
      correctIndex,
      explanation: String(cand.explanation || 'Review the grammar rule for this question.').trim(),
      subject: 'English',
      topic: String(cand.topic || 'grammar').trim().toLowerCase(),
      grammarConcept: String(cand.grammarConcept || cand.topic || 'General Grammar').trim(),
      exam: String(cand.exam || meta.exam || 'Imported Set').trim(),
      year: typeof cand.year === 'number' ? cand.year : (meta.year ?? null),
      source: String(cand.source || meta.source || PROVENANCE_META[meta.provenance].label).trim(),
      difficulty:
        cand.difficulty === 'easy' || cand.difficulty === 'hard' ? cand.difficulty : 'medium',
      repeated: Boolean(cand.repeated),
      provenance: meta.provenance,
      status: meta.approved ? 'approved' : 'pending',
      createdAt: new Date().toISOString(),
    });
  };

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      arr.forEach((row, i) => pushCandidate(row as RawImportRow, i));
      return { imported, skippedDuplicates, errors };
    } catch {
      errors.push('Invalid JSON syntax.');
      return { imported, skippedDuplicates, errors };
    }
  }

  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const looksCsv = lines[0].includes(',') && lines[0].split(',').length >= 5;
  if (looksCsv) {
    lines.forEach((line, i) => {
      if (i === 0 && line.toLowerCase().startsWith('prompt,')) return;
      const cols = line.split(',').map((c) => c.replace(/^"|"$/g, '').trim());
      pushCandidate(
        {
          prompt: cols[0],
          options: cols.slice(1, 5).filter(Boolean),
          answer: cols[5],
          topic: cols[6] || 'grammar',
          explanation: cols[7] || '',
        },
        i,
      );
    });
    return { imported, skippedDuplicates, errors };
  }

  lines.forEach((line, i) => {
    const parts = line.split('|').map((p) => p.trim());
    if (parts.length >= 4) {
      pushCandidate(
        {
          prompt: parts[0].replace(/^Q:\s*/i, ''),
          options: parts.slice(1, -1).map((o) => o.replace(/^[A-D][).]\s*/i, '')),
          answer: parts[parts.length - 1].replace(/^Ans:\s*/i, ''),
        },
        i,
      );
    }
  });

  if (imported.length === 0 && errors.length === 0) {
    errors.push(
      'Could not detect questions. Use JSON, CSV (prompt,opt1,opt2,opt3,opt4,answer,topic,explanation), or pipe lines (Q: ... | opt1 | opt2 | opt3 | opt4 | Ans: ...).',
    );
  }
  return { imported, skippedDuplicates, errors };
}

export async function extractReadableTextFromFile(file: File): Promise<{ text: string; note?: string }> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.json') || lower.endsWith('.csv') || lower.endsWith('.txt')) {
    return { text: await file.text() };
  }
  if (lower.endsWith('.pdf')) {
    try {
      const buf = await file.arrayBuffer();
      const raw = new TextDecoder('latin1').decode(buf);
      const chunks: string[] = [];
      const regex = /\(([^()]{3,200})\)\s*Tj/g;
      let match: RegExpExecArray | null = regex.exec(raw);
      while (match) {
        chunks.push(match[1].replace(/\\([()\\])/g, '$1'));
        match = regex.exec(raw);
      }
      const joined = chunks.join('\n').trim();
      if (joined.length > 20) {
        return { text: joined, note: 'Extracted readable text from PDF. Please verify rows before approving.' };
      }
      return {
        text: '',
        note: 'This PDF appears scanned or compressed. Please convert or paste the question rows as JSON, CSV, or text.',
      };
    } catch {
      return { text: '', note: 'Could not read PDF file locally. Paste JSON/CSV instead.' };
    }
  }
  return { text: await file.text() };
}
