import type { BuddyId, BuddyMeta, InstituteGoal, JudgeId, JudgeMeta, StudentLevel } from '@/src/types';

// Note: Secrets (GEMINI_API_KEY, AUTH_SECRET, ADMIN_PASSCODE) are NEVER stored in client code.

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
    tagline: 'Warm Jungle Bear',
    personality: 'Calm, huggable encourager who turns nerves into slow breaths and smiles.',
    catchphrase: 'Take a deep breath — you have got this!',
    primaryColor: '#8B5E3C',
    secondaryColor: '#D4A373',
    accentColor: '#F59E0B',
    voicePitch: 0.95,
  },
  web_wing: {
    id: 'web_wing',
    name: 'Web Wing',
    tagline: 'Zippy Sky Acrobat',
    personality: 'Bouncy, quick-witted cheerleader who loves crisp short answers.',
    catchphrase: 'Quick mind, calm voice. Swing right in!',
    primaryColor: '#DC2626',
    secondaryColor: '#1D4ED8',
    accentColor: '#F8FAFC',
    voicePitch: 1.12,
  },
  shadow_kid: {
    id: 'shadow_kid',
    name: 'Shadow Kid',
    tagline: 'Quiet Focus Ninja',
    personality: 'Cool, thoughtful strategist who teaches the power of a calm pause.',
    catchphrase: 'Stay sharp, pause quietly, speak with power.',
    primaryColor: '#312E81',
    secondaryColor: '#1E293B',
    accentColor: '#38BDF8',
    voicePitch: 1.0,
  },
  captain_shield: {
    id: 'captain_shield',
    name: 'Captain Shield',
    tagline: 'Brave Team Captain',
    personality: 'Loyal, steady leader who cheers your posture and proud voice.',
    catchphrase: 'Stand tall and lead with every sentence!',
    primaryColor: '#1E40AF',
    secondaryColor: '#DC2626',
    accentColor: '#E2E8F0',
    voicePitch: 0.92,
  },
  iron_spark: {
    id: 'iron_spark',
    name: 'Iron Spark',
    tagline: 'Bright Tinkerer',
    personality: 'Curious gadget-builder who treats every grammar fix like an upgrade.',
    catchphrase: 'Let us upgrade your English one tip at a time.',
    primaryColor: '#B91C1C',
    secondaryColor: '#F59E0B',
    accentColor: '#38BDF8',
    voicePitch: 1.02,
  },
  sorcerer_mia: {
    id: 'sorcerer_mia',
    name: 'Sorcerer Mia',
    tagline: 'Starlit Word Weaver',
    personality: 'Playful book lover who collects sparkling new words with you.',
    catchphrase: 'Great words are real magic. Let us cast a spell!',
    primaryColor: '#7C3AED',
    secondaryColor: '#EC4899',
    accentColor: '#FDE047',
    voicePitch: 1.16,
  },
  robo_buddy: {
    id: 'robo_buddy',
    name: 'Robo-Buddy',
    tagline: 'Kind Pocket Bot',
    personality: 'Sweet, logical helper who celebrates every streak and tidy sentence.',
    catchphrase: 'Systems green! Ready to celebrate your progress.',
    primaryColor: '#0D9488',
    secondaryColor: '#334155',
    accentColor: '#2DD4BF',
    voicePitch: 1.08,
  },
  dino_dash: {
    id: 'dino_dash',
    name: 'Dino Dash',
    tagline: 'Peppy Green Dino',
    personality: 'High-energy optimist who roars proudly whenever you try again.',
    catchphrase: 'Roar! Let us smash those grammar questions!',
    primaryColor: '#15803D',
    secondaryColor: '#86EFAC',
    accentColor: '#FACC15',
    voicePitch: 1.18,
  },
};

export const BUDDY_LIST: BuddyMeta[] = Object.values(BUDDIES);

// 3 auto-rotating formal judges — NOT user-selectable
export const JUDGES: Record<JudgeId, JudgeMeta> = {
  judge_male: {
    id: 'judge_male',
    name: 'Dr. Arvind Mehta',
    title: 'Chair of Admissions Panel',
    department: 'English Communication Board',
    voicePitch: 0.9,
    voiceRate: 0.96,
  },
  judge_female: {
    id: 'judge_female',
    name: 'Prof. Kavitha Rao',
    title: 'Senior Interviewer',
    department: 'Language & Expression Committee',
    voicePitch: 1.08,
    voiceRate: 0.98,
  },
  judge_prof: {
    id: 'judge_prof',
    name: 'Mr. Daniel Fernandes',
    title: 'Dean of Student Communication',
    department: 'Honours Interview Panel',
    voicePitch: 0.86,
    voiceRate: 0.93,
  },
};

export const JUDGE_ROTATION: JudgeId[] = ['judge_male', 'judge_female', 'judge_prof'];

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
