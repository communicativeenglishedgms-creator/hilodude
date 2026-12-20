import type { BankQuestion, StudentLevel } from '@/src/types';
import { ENGLISH_INTERVIEW_BANKS, pickEnglishInterviewQuestions } from '@/src/constants/englishInterviewBank';

export const ENGLISH_QUESTIONS: Record<StudentLevel, BankQuestion[]> = ENGLISH_INTERVIEW_BANKS;

export function pickBankQuestions(level: StudentLevel): BankQuestion[] {
  return pickEnglishInterviewQuestions(level);
}
