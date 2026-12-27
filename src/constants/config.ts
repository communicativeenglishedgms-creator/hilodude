import type { BuddyId, BuddyMeta, InstituteGoal, JudgeId, JudgeMeta, StudentLevel } from '@/src/types';

// Note: Secrets (AI_API_KEY, TTS_API_KEY, STT_API_KEY, AUTH_SECRET, ADMIN_PASSCODE) are NEVER stored in client code.

export const LEVEL_META: Record<
  StudentLevel,
  { label: string; shortLabel: string; ages: string; description: string; speechRate: number }
> = {
  junior: {
    label: 'Junior Explorer',
    shortLabel: 'Junior',
    ages: 'Ages 6–10',
    description: 'Big buttons, warm words, short fun answers.',
    speechRate: 0.9,
  },
  school: {
    label: 'School Star',
    shortLabel: 'School',
    ages: 'Ages 11–16',
    description: 'Clear speaking, grammar mastery, school interviews.',
    speechRate: 0.96,
  },
  college: {
    label: 'Premier Scholar',
    shortLabel: 'College',
    ages: 'Ages 17+',
    description: 'Formal IIT, IIM, NIT & global interview panels.',
    speechRate: 1.0,
  },
};

export const INSTITUTE_GOALS: Array<{ id: InstituteGoal; label: string; subtitle: string }> = [
  { id: 'IIT', label: 'IIT', subtitle: 'Engineering & STEM' },
  { id: 'IIM', label: 'IIM', subtitle: 'Management & Case' },
  { id: 'NIT', label: 'NIT', subtitle: 'National Tech' },
  { id: 'ISB', label: 'ISB', subtitle: 'Leadership & MBA' },
  { id: 'Medical', label: 'Medical', subtitle: 'AIIMS & NEET' },
  { id: 'Top School', label: 'Top School', subtitle: 'Admissions & Olympiad' },
  { id: 'Study Abroad', label: 'Study Abroad', subtitle: 'Global Universities' },
  { id: 'General', label: 'General', subtitle: 'Everyday English' },
];

export const BUDDIES: Record<BuddyId, BuddyMeta> = {
  balu: {
    id: 'balu',
    name: 'Balu',
    tagline: 'Warm Bear',
    personality: 'Calm, huggable encourager who turns nerves into slow breaths and smiles.',
    catchphrase: 'Take a deep breath — you have got this!',
    primaryColor: '#8B5E3C',
    secondaryColor: '#D4A373',
    accentColor: '#F59E0B',
    voicePitch: 0.95,
  },
  luna_fox: {
    id: 'luna_fox',
    name: 'Luna Fox',
    tagline: 'Clever Fox',
    personality: 'Bright, cozy fox who loves vivid words and creative endings.',
    catchphrase: 'Every great speaker carries a little spark of wonder!',
    primaryColor: '#D96B38',
    secondaryColor: '#FBE8D3',
    accentColor: '#6366F1',
    voicePitch: 1.12,
  },
  pixel_panda: {
    id: 'pixel_panda',
    name: 'Pixel Panda',
    tagline: 'Calm Panda',
    personality: 'Chill bamboo-loving buddy who keeps your pace calm and clear.',
    catchphrase: 'Slow breaths, crisp words — smooth like bamboo!',
    primaryColor: '#2B3340',
    secondaryColor: '#F4F1EA',
    accentColor: '#10B981',
    voicePitch: 0.98,
  },
  robo_buddy: {
    id: 'robo_buddy',
    name: 'Robo-Buddy',
    tagline: 'Round Robot',
    personality: 'Sweet, logical helper who celebrates every streak and tidy sentence.',
    catchphrase: 'Systems green! Ready to celebrate your progress.',
    primaryColor: '#4B8B94',
    secondaryColor: '#DCEBEE',
    accentColor: '#38BDF8',
    voicePitch: 1.06,
  },
  baby_dragon: {
    id: 'baby_dragon',
    name: 'Sprout',
    tagline: 'Baby Dragon',
    personality: 'Peppy little dragon who cheers proudly whenever you try again.',
    catchphrase: 'Tiny roar! Let us master these words together!',
    primaryColor: '#4F9E78',
    secondaryColor: '#E5F3DB',
    accentColor: '#F5B041',
    voicePitch: 1.15,
  },
  hoot_owl: {
    id: 'hoot_owl',
    name: 'Hoot',
    tagline: 'Wise Owl',
    personality: 'Gentle book-loving owl who collects sparkling new words with you.',
    catchphrase: 'Hoo-ray! Great words brighten every story.',
    primaryColor: '#6D6499',
    secondaryColor: '#EFEBF7',
    accentColor: '#E6A84C',
    voicePitch: 1.02,
  },
  star_kid: {
    id: 'star_kid',
    name: 'Star Kid',
    tagline: 'Star-Suit Hero',
    personality: 'Brave, original sky-watcher who cheers your posture and proud voice.',
    catchphrase: 'Stand tall and let your confident voice shine!',
    primaryColor: '#3B6CB7',
    secondaryColor: '#F6C956',
    accentColor: '#38BDF8',
    voicePitch: 1.08,
  },
};

export const BUDDY_LIST: BuddyMeta[] = Object.values(BUDDIES);

export const BUDDY_MIGRATION_MAP: Record<string, BuddyId> = {
  dino_dash: 'baby_dragon',
  web_wing: 'hoot_owl',
  sorcerer_mia: 'hoot_owl',
  captain_shield: 'star_kid',
  shadow_kid: 'star_kid',
  rocket_rani: 'star_kid',
  iron_spark: 'robo_buddy',
  turbo_tortoise: 'balu',
};

export function normalizeBuddyId(raw: string | null | undefined): BuddyId {
  const key = String(raw || '').trim().toLowerCase();
  if (key in BUDDIES) return key as BuddyId;
  if (key in BUDDY_MIGRATION_MAP) return BUDDY_MIGRATION_MAP[key];
  return 'balu';
}

// 4 featured distinct interviewers (first names only, no surnames/caste names)
export const JUDGES: Record<JudgeId, JudgeMeta> = {
  judge_female: {
    id: 'judge_female',
    name: 'Ananya',
    title: 'Warm Teacher',
    department: 'Everyday English & Confidence',
    voicePitch: 1.06,
    voiceRate: 0.96,
    personality: 'Encouraging mentor who checks clarity gently and rewards concrete examples.',
    pace: 'relaxed',
    strictness: 'gentle',
    voiceEnvKey: 'FISH_VOICE_ANANYA',
  },
  judge_male: {
    id: 'judge_male',
    name: 'Rohan',
    title: 'Friendly Manager',
    department: 'Workplace & Campus Speaking',
    voicePitch: 0.94,
    voiceRate: 1.02,
    personality: 'Curious, conversational lead who probes vague claims with realistic follow-ups.',
    pace: 'steady',
    strictness: 'balanced',
    voiceEnvKey: 'FISH_VOICE_ROHAN',
  },
  judge_prof: {
    id: 'judge_prof',
    name: 'Nandhini',
    title: 'Calm Senior Chair',
    department: 'Formal Panel Interviews',
    voicePitch: 1.0,
    voiceRate: 0.94,
    personality: 'Composed academic chair who remembers earlier statements and tests depth.',
    pace: 'steady',
    strictness: 'balanced',
    voiceEnvKey: 'FISH_VOICE_NANDHINI',
  },
  judge_karthik: {
    id: 'judge_karthik',
    name: 'Karthik',
    title: 'Direct Hiring Lead',
    department: 'Jobs, Case & Pressure Rounds',
    voicePitch: 0.86,
    voiceRate: 1.08,
    personality: 'Brisk, fair hiring lead who spots off-topic answers immediately and asks for proof.',
    pace: 'brisk',
    strictness: 'firm',
    voiceEnvKey: 'FISH_VOICE_KARTHIK',
  },
  judge_meera: {
    id: 'judge_meera',
    name: 'Meera',
    title: 'Speaking Mentor',
    department: 'Humanities Interview Board',
    voicePitch: 1.05,
    voiceRate: 0.96,
    voiceEnvKey: 'FISH_VOICE_MEERA',
  },
  judge_imran: {
    id: 'judge_imran',
    name: 'Imran',
    title: 'Panel Lead & Mentor',
    department: 'Executive Speaking Forum',
    voicePitch: 0.86,
    voiceRate: 0.96,
    voiceEnvKey: 'FISH_VOICE_IMRAN',
  },
  judge_priya: {
    id: 'judge_priya',
    name: 'Priya',
    title: 'Career Coach',
    department: 'Career Readiness Panel',
    voicePitch: 1.08,
    voiceRate: 1.0,
    voiceEnvKey: 'FISH_VOICE_PRIYA',
  },
  judge_harpreet: {
    id: 'judge_harpreet',
    name: 'Harpreet',
    title: 'Public Speaking Chair',
    department: 'Oral Fluency Committee',
    voicePitch: 0.9,
    voiceRate: 0.96,
    voiceEnvKey: 'FISH_VOICE_HARPREET',
  },
  judge_lakshmi: {
    id: 'judge_lakshmi',
    name: 'Lakshmi',
    title: 'Senior Educator',
    department: 'Young Scholars Panel',
    voicePitch: 1.1,
    voiceRate: 0.98,
    voiceEnvKey: 'FISH_VOICE_LAKSHMI',
  },
};

export const JUDGE_ROTATION: JudgeId[] = [
  'judge_male',
  'judge_female',
  'judge_prof',
  'judge_meera',
  'judge_imran',
  'judge_priya',
  'judge_harpreet',
  'judge_lakshmi',
];

export const FILLER_WORDS = [
  'um',
  'uh',
  'er',
  'ah',
  'like',
  'you know',
  'actually',
  'basically',
  'sort of',
  'kind of',
  'mean',
  'well',
  'literally',
  'so yeah',
];

export const XP_VALUES = {
  INTERVIEW_COMPLETE: 60,
  HIGH_SCORE_BONUS: 25,
  DAILY_QUIZ: 40,
  ASSIGNED_QUIZ: 35,
  PERFECT_QUIZ_BONUS: 25,
  GRAMMAR_FIX_SESSION: 20,
  WORD_OF_DAY: 10,
};

export const GRAMMAR_TOPICS: Array<{ id: string; label: string; tip: string }> = [
  { id: 'tenses', label: 'Tenses', tip: 'Match verb tense to when the action happened (past, present, future).' },
  { id: 'articles', label: 'Articles (a/an/the)', tip: 'Use "an" before vowel sounds, "the" for specific things.' },
  { id: 'prepositions', label: 'Prepositions', tip: 'Watch "in", "on", "at", "for", "since", and "from".' },
  { id: 'subject-verb', label: 'Subject-Verb', tip: 'Singular subjects take singular verbs ("He goes", not "He go").' },
  { id: 'word choice', label: 'Word Choice', tip: 'Pick precise, formal words instead of vague or repeated phrases.' },
  { id: 'filler', label: 'Filler Words', tip: 'Pause silently for one second instead of saying "um" or "like".' },
];
