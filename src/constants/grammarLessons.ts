import type { StudentLevel } from '@/src/types';

export type CourseId =
  | 'parts-of-speech'
  | 'basics'
  | 'tenses'
  | 'tricky'
  | 'speaking'
  | 'indian-english';

export type TileKind =
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'adverb'
  | 'pronoun'
  | 'preposition'
  | 'conjunction'
  | 'article'
  | 'object'
  | 'connector';

export interface WordTile {
  text: string;
  kind: TileKind;
  label?: string;
  note?: string;
}

export interface LessonScene {
  id: string;
  heading: string;
  mode: 'tiles' | 'timeline' | 'fix' | 'morph';
  narrationEn: string;
  durationSec: number;
  tiles?: WordTile[];
  timeline?: {
    position: 'past' | 'now' | 'future' | 'past-to-now' | 'continuous';
    label: string;
    example: string;
    markerText: string;
  };
  fix?: {
    wrong: string;
    right: string;
    whyEn: string;
  };
  morph?: {
    from: string;
    to: string;
    rule: string;
    example: string;
  };
}

export interface LessonQuizQuestion {
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface GrammarLesson {
  id: string;
  courseId: CourseId;
  title: string;
  summary: string;
  level: StudentLevel;
  minutes: number;
  interviewTag: string;
  scenes: LessonScene[];
  check: LessonQuizQuestion[];
}

export interface GrammarCourse {
  id: CourseId;
  title: string;
  description: string;
  accent: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
}

export const TILE_STYLES: Record<TileKind, { bg: string; border: string; text: string; badge: string }> = {
  noun: { bg: '#DBEAFE', border: '#2563EB', text: '#1E3A8A', badge: 'Noun' },
  verb: { bg: '#DCFCE7', border: '#16A34A', text: '#14532D', badge: 'Verb' },
  adjective: { bg: '#FEF3C7', border: '#D97706', text: '#78350F', badge: 'Adj' },
  adverb: { bg: '#FCE7F3', border: '#DB2777', text: '#831843', badge: 'Adv' },
  pronoun: { bg: '#EDE9FE', border: '#7C3AED', text: '#4C1D95', badge: 'Pronoun' },
  preposition: { bg: '#CCFBF1', border: '#0D9488', text: '#134E4A', badge: 'Prep' },
  conjunction: { bg: '#FFEDD5', border: '#EA580C', text: '#7C2D12', badge: 'Join' },
  article: { bg: '#E0E7FF', border: '#4F46E5', text: '#312E81', badge: 'Article' },
  object: { bg: '#F1F5F9', border: '#475569', text: '#0F172A', badge: 'Object' },
  connector: { bg: '#FEF9C3', border: '#CA8A04', text: '#713F12', badge: 'Link' },
};

export const GRAMMAR_COURSES: GrammarCourse[] = [
  {
    id: 'parts-of-speech',
    title: 'Parts of Speech',
    description: 'Color-coded building blocks of every clear English sentence.',
    accent: '#2563EB',
    bgClass: 'bg-blue-50 dark:bg-blue-950/35',
    borderClass: 'border-blue-200 dark:border-blue-800/70',
    textClass: 'text-blue-700 dark:text-blue-300',
  },
  {
    id: 'basics',
    title: 'Sentence Basics',
    description: 'Word order, be-verbs, articles, and clean questions.',
    accent: '#0D9488',
    bgClass: 'bg-teal-50 dark:bg-teal-950/35',
    borderClass: 'border-teal-200 dark:border-teal-800/70',
    textClass: 'text-teal-700 dark:text-teal-300',
  },
  {
    id: 'tenses',
    title: 'Tenses Timeline',
    description: 'See past, present, and future move visually on a timeline.',
    accent: '#7C3AED',
    bgClass: 'bg-violet-50 dark:bg-violet-950/35',
    borderClass: 'border-violet-200 dark:border-violet-800/70',
    textClass: 'text-violet-700 dark:text-violet-300',
  },
  {
    id: 'tricky',
    title: 'Tricky Grammar',
    description: 'Subject–verb agreement, at/in/on, since vs for, much vs many.',
    accent: '#D97706',
    bgClass: 'bg-amber-50 dark:bg-amber-950/35',
    borderClass: 'border-amber-200 dark:border-amber-800/70',
    textClass: 'text-amber-700 dark:text-amber-300',
  },
  {
    id: 'speaking',
    title: 'Speaking Skills',
    description: 'Confident self-intros, polite requests, and smooth linking.',
    accent: '#DB2777',
    bgClass: 'bg-pink-50 dark:bg-pink-950/35',
    borderClass: 'border-pink-200 dark:border-pink-800/70',
    textClass: 'text-pink-700 dark:text-pink-300',
  },
  {
    id: 'indian-english',
    title: 'Common Mistakes',
    description: 'Quick fixes for everyday Indian English expressions.',
    accent: '#059669',
    bgClass: 'bg-emerald-50 dark:bg-emerald-950/35',
    borderClass: 'border-emerald-200 dark:border-emerald-800/70',
    textClass: 'text-emerald-700 dark:text-emerald-300',
  },
];

export const LESSON_PROGRESS_KEY = 'hilodude_lesson_progress_v4';

export interface LessonProgressEntry {
  completed: boolean;
  bestScore: number;
  totalQuestions: number;
  lastSceneIndex: number;
  updatedAt: string;
}

export type LessonProgressMap = Record<string, LessonProgressEntry>;

export function loadLessonProgress(): LessonProgressMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LESSON_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as LessonProgressMap) : {};
  } catch {
    return {};
  }
}

export function saveLessonProgress(lessonId: string, entry: LessonProgressEntry): LessonProgressMap {
  const map = loadLessonProgress();
  map[lessonId] = entry;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LESSON_PROGRESS_KEY, JSON.stringify(map));
    } catch {
      // ignore storage quota errors
    }
  }
  return map;
}

export const GRAMMAR_LESSONS: GrammarLesson[] = [
  // ── 1. PARTS OF SPEECH (4 lessons) ─────────────────────────────────────────
  {
    id: 'pos-nouns',
    courseId: 'parts-of-speech',
    title: 'Nouns: Naming Words',
    summary: 'Spot people, places, things, and ideas instantly in any sentence.',
    level: 'junior',
    minutes: 3,
    interviewTag: 'Self-intro clarity',
    scenes: [
      {
        id: 'n1',
        heading: 'Every name is a Noun',
        mode: 'tiles',
        durationSec: 6,
        narrationEn: 'A noun names a person, place, thing, or idea. Think of Madurai, teacher, phone, or courage.',
        tiles: [
          { text: 'Arun', kind: 'noun', label: 'Person' },
          { text: 'Madurai', kind: 'noun', label: 'Place' },
          { text: 'Notebook', kind: 'noun', label: 'Thing' },
          { text: 'Confidence', kind: 'noun', label: 'Idea' },
        ],
      },
      {
        id: 'n2',
        heading: 'Find nouns inside a real sentence',
        mode: 'tiles',
        durationSec: 6,
        narrationEn: 'In the sentence Priya reads a book in the library, the nouns are Priya, book, and library.',
        tiles: [
          { text: 'Priya', kind: 'noun', label: 'Person' },
          { text: 'reads', kind: 'verb', label: 'Action' },
          { text: 'a', kind: 'article' },
          { text: 'book', kind: 'noun', label: 'Thing' },
          { text: 'in the', kind: 'preposition' },
          { text: 'library', kind: 'noun', label: 'Place' },
        ],
      },
      {
        id: 'n3',
        heading: 'Capitalize proper nouns',
        mode: 'fix',
        durationSec: 6,
        narrationEn: 'Always start specific names like Chennai and Monday with a capital letter.',
        fix: {
          wrong: 'i live in chennai and study tamil.',
          right: 'I live in Chennai and study Tamil.',
          whyEn: 'Proper nouns (Chennai, Tamil) and "I" are always capitalized.',
        },
      },
    ],
    check: [
      { prompt: 'Which word is a noun?', options: ['Run', 'Happy', 'School', 'Quickly'], correctIndex: 2, explanation: 'School names a place, so it is a noun.' },
      { prompt: 'Find the proper noun:', options: ['city', 'river', 'Coimbatore', 'student'], correctIndex: 2, explanation: 'Coimbatore is the specific name of a city.' },
      { prompt: 'Which noun is an idea?', options: ['Chair', 'Honesty', 'Bus', 'Apple'], correctIndex: 1, explanation: 'Honesty is a feeling/value you cannot touch—an abstract noun.' },
      { prompt: 'Pick the sentence with correct capitals:', options: ['We met ravi on sunday.', 'We met Ravi on Sunday.', 'we met Ravi on sunday.', 'We met ravi on Sunday.'], correctIndex: 1, explanation: 'Both Ravi and Sunday are proper nouns.' },
      { prompt: 'How many nouns are in "The dog chased the ball"?', options: ['1', '2', '3', '4'], correctIndex: 1, explanation: 'The two nouns are dog and ball.' },
    ],
  },
  {
    id: 'pos-verbs',
    courseId: 'parts-of-speech',
    title: 'Verbs: Action & Being Words',
    summary: 'Every strong sentence runs on a clear verb.',
    level: 'junior',
    minutes: 3,
    interviewTag: 'Active answers',
    scenes: [
      {
        id: 'v1',
        heading: 'Action verbs show what happens',
        mode: 'tiles',
        durationSec: 6,
        narrationEn: 'Verbs are the engine of a sentence. Words like speak, build, listen, and learn show action.',
        tiles: [
          { text: 'I', kind: 'pronoun' },
          { text: 'build', kind: 'verb', label: 'Action' },
          { text: 'small', kind: 'adjective' },
          { text: 'robots', kind: 'noun' },
        ],
      },
      {
        id: 'v2',
        heading: 'Being verbs link ideas',
        mode: 'morph',
        durationSec: 6,
        narrationEn: 'Even quiet words like is, am, and are are verbs. They connect who you are to your quality.',
        morph: { from: 'She happy', to: 'She is happy', rule: 'Add a linking verb (is / am / are)', example: 'I am ready. They are excited.' },
      },
      {
        id: 'v3',
        heading: 'Choose stronger interview verbs',
        mode: 'fix',
        durationSec: 6,
        narrationEn: 'Swap weak verbs like did or got for clear action verbs like led, solved, or organized.',
        fix: {
          wrong: 'I did a college event with my friends.',
          right: 'I organized a college event with my team.',
          whyEn: 'Specific verbs instantly make your answer sound confident.',
        },
      },
    ],
    check: [
      { prompt: 'Which word is a verb?', options: ['Bridge', 'Blue', 'Jump', 'Silent'], correctIndex: 2, explanation: 'Jump shows an action.' },
      { prompt: 'Complete: "My sister ___ a doctor."', options: ['are', 'is', 'am', 'be'], correctIndex: 1, explanation: 'Singular subject "sister" takes "is".' },
      { prompt: 'Which sentence is complete?', options: ['The fast train.', 'Very bright morning.', 'The train arrived.', 'On the bus stop.'], correctIndex: 2, explanation: 'A complete sentence needs a verb ("arrived").' },
      { prompt: 'Stronger verb for "I did a poster"?', options: ['I had a poster', 'I designed a poster', 'I got a poster', 'I made thing'], correctIndex: 1, explanation: '"Designed" is clear and specific.' },
      { prompt: 'Find the verb: "Students listen carefully."', options: ['Students', 'listen', 'carefully', 'None'], correctIndex: 1, explanation: 'Listen is the action the students perform.' },
    ],
  },
  {
    id: 'pos-adjectives',
    courseId: 'parts-of-speech',
    title: 'Adjectives: Describing Words',
    summary: 'Paint vivid pictures without over-talking.',
    level: 'school',
    minutes: 3,
    interviewTag: 'Describe strengths',
    scenes: [
      {
        id: 'a1',
        heading: 'Adjectives color your nouns',
        mode: 'tiles',
        durationSec: 6,
        narrationEn: 'Adjectives describe size, feeling, color, or quality. Place them right before the noun.',
        tiles: [
          { text: 'a', kind: 'article' },
          { text: 'calm,', kind: 'adjective', label: 'Tone' },
          { text: 'confident', kind: 'adjective', label: 'Trait' },
          { text: 'speaker', kind: 'noun' },
        ],
      },
      {
        id: 'a2',
        heading: 'Upgrade "good" and "nice"',
        mode: 'morph',
        durationSec: 6,
        narrationEn: 'Instead of repeating very good, try clear, helpful, reliable, or impressive.',
        morph: { from: 'very good idea', to: 'practical idea', rule: 'One exact adjective beats "very + basic word"', example: 'very big -> huge, very tired -> exhausted' },
      },
      {
        id: 'a3',
        heading: 'Never say "more better"',
        mode: 'fix',
        durationSec: 6,
        narrationEn: 'Better is already comparative. Just say better, never more better.',
        fix: {
          wrong: 'My speaking is more better now.',
          right: 'My speaking is much better now.',
          whyEn: 'Use "much better" — never double comparatives.',
        },
      },
    ],
    check: [
      { prompt: 'Which word describes a noun?', options: ['Slowly', 'Bright', 'Under', 'Because'], correctIndex: 1, explanation: 'Bright is an adjective.' },
      { prompt: 'Better word for "very big"?', options: ['Huge', 'More big', 'Bigly', 'Soft'], correctIndex: 0, explanation: 'Huge replaces "very big" cleanly.' },
      { prompt: 'Pick the correct phrase:', options: ['more easier', 'much easier', 'most easier', 'very easier'], correctIndex: 1, explanation: 'Use "much" before comparative adjectives.' },
      { prompt: 'Find the adjective: "We shared a helpful tip."', options: ['We', 'shared', 'helpful', 'tip'], correctIndex: 2, explanation: 'Helpful describes "tip".' },
      { prompt: 'Which adjective fits an interview strength?', options: ['Lazy', 'Reliable', 'Noisy', 'Late'], correctIndex: 1, explanation: 'Reliable describes a dependable worker.' },
    ],
  },
  {
    id: 'pos-pronouns',
    courseId: 'parts-of-speech',
    title: 'Pronouns: Smooth Replacements',
    summary: 'Stop repeating names awkwardly using he, she, they, and we.',
    level: 'junior',
    minutes: 3,
    interviewTag: 'Natural flow',
    scenes: [
      {
        id: 'p1',
        heading: 'Replace repeated nouns cleanly',
        mode: 'tiles',
        durationSec: 6,
        narrationEn: 'Pronouns like he, she, it, we, and they keep your sentences smooth and natural.',
        tiles: [
          { text: 'Karthik', kind: 'noun' },
          { text: 'joined early.', kind: 'verb' },
          { text: 'He', kind: 'pronoun', label: 'replaces Karthik' },
          { text: 'helped everyone.', kind: 'verb' },
        ],
      },
      {
        id: 'p2',
        heading: 'Use "I" for actions, "me" for receiving',
        mode: 'fix',
        durationSec: 6,
        narrationEn: 'Say Ravi and I went to the seminar, not Me and Ravi went.',
        fix: {
          wrong: 'Me and Ravi went to the quiz.',
          right: 'Ravi and I went to the quiz.',
          whyEn: 'Remove the other name to test: "I went" sounds right.',
        },
      },
    ],
    check: [
      { prompt: 'Replace "Kavya and Divya":', options: ['She', 'They', 'We', 'It'], correctIndex: 1, explanation: 'Two other people = they.' },
      { prompt: 'Complete: "My mentor praised ___."', options: ['I', 'me', 'my', 'mine'], correctIndex: 1, explanation: 'Object of the verb "praised" takes "me".' },
      { prompt: 'Pick the correct sentence:', options: ['Me and Bala are ready.', 'Bala and I are ready.', 'Bala and me are ready.', 'I and Bala is ready.'], correctIndex: 1, explanation: '"Bala and I" is the subject.' },
      { prompt: 'Pronoun for a laptop:', options: ['he', 'she', 'it', 'they'], correctIndex: 2, explanation: 'Objects take "it".' },
      { prompt: 'Possessive pronoun: "This notebook is ___."', options: ['my', 'mine', 'me', 'I'], correctIndex: 1, explanation: 'Use "mine" when no noun follows.' },
    ],
  },

  // ── 2. SENTENCE BASICS (4 lessons) ─────────────────────────────────────────
  {
    id: 'bas-svo',
    courseId: 'basics',
    title: 'Word Order: Subject–Verb–Object',
    summary: 'Flip Tamil SOV habits into crisp English SVO sentences.',
    level: 'junior',
    minutes: 4,
    interviewTag: 'Zero confusion',
    scenes: [
      {
        id: 'svo1',
        heading: 'Tamil ends with verb — English puts it second',
        mode: 'tiles',
        durationSec: 7,
        narrationEn: 'In Tamil we say I football play. In English, put the action verb right after the person: I play football.',
        tiles: [
          { text: 'I', kind: 'pronoun', label: 'Subject' },
          { text: 'play', kind: 'verb', label: 'Verb (2nd!)' },
          { text: 'football', kind: 'object', label: 'Object' },
        ],
      },
      {
        id: 'svo2',
        heading: 'Reorder the tiles in your head',
        mode: 'fix',
        durationSec: 6,
        narrationEn: 'Always check: Who? Then What action? Then What thing?',
        fix: {
          wrong: 'Yesterday I to Chennai went.',
          right: 'Yesterday I went to Chennai.',
          whyEn: 'Keep Subject (I) + Verb (went) together before the place.',
        },
      },
    ],
    check: [
      { prompt: 'Pick the correct English order:', options: ['She coffee drinks.', 'Drinks she coffee.', 'She drinks coffee.', 'Coffee she drinks.'], correctIndex: 2, explanation: 'Subject (She) + Verb (drinks) + Object (coffee).' },
      { prompt: 'In "We love music", what is the verb?', options: ['We', 'love', 'music', 'None'], correctIndex: 1, explanation: 'Love is the action/feeling verb.' },
      { prompt: 'Fix: "He the exam passed."', options: ['Passed he the exam.', 'He passed the exam.', 'The exam he passed.', 'He exam passed the.'], correctIndex: 1, explanation: 'Keep "He passed" right together.' },
      { prompt: 'Where does "at home" usually go?', options: ['Before the subject', 'Between subject and verb', 'After the object', 'Split in half'], correctIndex: 2, explanation: 'Place phrases sit naturally at the end.' },
      { prompt: 'Choose the cleanest sentence:', options: ['My brother Tamil movies watches.', 'My brother watches Tamil movies.', 'Watches my brother Tamil movies.', 'Tamil movies watches my brother.'], correctIndex: 1, explanation: 'S–V–O order sounds effortless.' },
    ],
  },
  {
    id: 'bas-beverbs',
    courseId: 'basics',
    title: 'Is / Am / Are / Was / Were',
    summary: 'Never mix up singular and plural linking verbs again.',
    level: 'junior',
    minutes: 3,
    interviewTag: 'Clean grammar',
    scenes: [
      {
        id: 'be1',
        heading: 'Match the helper to the person',
        mode: 'tiles',
        durationSec: 6,
        narrationEn: 'I takes am. He, she, and it take is. You, we, and they always take are.',
        tiles: [
          { text: 'I → am', kind: 'verb', label: 'Present' },
          { text: 'He / She → is', kind: 'verb', label: 'Singular' },
          { text: 'We / They → are', kind: 'verb', label: 'Plural' },
        ],
      },
      {
        id: 'be2',
        heading: 'Shift to the past smoothly',
        mode: 'morph',
        durationSec: 6,
        narrationEn: 'For yesterday, am and is turn into was. Are turns into were.',
        morph: { from: 'They are late', to: 'They were late', rule: 'Today: are → Yesterday: were', example: 'I am happy → I was happy yesterday.' },
      },
    ],
    check: [
      { prompt: 'Complete: "You ___ very kind."', options: ['is', 'am', 'are', 'was'], correctIndex: 2, explanation: '"You" always takes "are" in the present.' },
      { prompt: 'Yesterday: "We ___ at the library."', options: ['was', 'were', 'is', 'am'], correctIndex: 1, explanation: 'Plural "We" takes "were" in the past.' },
      { prompt: 'Complete: "I ___ excited to learn."', options: ['is', 'are', 'am', 'were'], correctIndex: 2, explanation: '"I" always pairs with "am".' },
      { prompt: 'Pick the correct sentence:', options: ['She were smiling.', 'She was smiling.', 'She are smiling.', 'She am smiling.'], correctIndex: 1, explanation: 'Singular "She" uses "was".' },
      { prompt: 'Complete: "The questions ___ easy today."', options: ['is', 'am', 'are', 'was'], correctIndex: 2, explanation: 'Plural "questions" uses "are".' },
    ],
  },
  {
    id: 'bas-articles',
    courseId: 'basics',
    title: 'Articles: a, an, the',
    summary: 'Listen to the opening sound—not just the first letter.',
    level: 'school',
    minutes: 3,
    interviewTag: 'Polished intro',
    scenes: [
      {
        id: 'art1',
        heading: 'Sound decides "a" vs "an"',
        mode: 'tiles',
        durationSec: 6,
        narrationEn: 'Use an before a vowel sound like an hour or an apple. Use a before a consonant sound like a university.',
        tiles: [
          { text: 'an hour', kind: 'article', label: 'Silent h → vowel sound' },
          { text: 'a university', kind: 'article', label: 'Starts with "yoo"' },
          { text: 'the sun', kind: 'article', label: 'Only one in world' },
        ],
      },
      {
        id: 'art2',
        heading: 'First mention vs specific mention',
        mode: 'fix',
        durationSec: 6,
        narrationEn: 'When talking about a job title or a single countable item, do not drop a or an.',
        fix: {
          wrong: 'My father is engineer at a honest firm.',
          right: 'My father is an engineer at an honest firm.',
          whyEn: 'Both "engineer" and "honest" start with vowel sounds.',
        },
      },
    ],
    check: [
      { prompt: 'Pick the right article: "___ umbrella"', options: ['a', 'an', 'the', 'no article'], correctIndex: 1, explanation: 'Umbrella begins with an "uh" vowel sound.' },
      { prompt: 'Pick the right article: "___ uniform"', options: ['a', 'an', 'the', 'none'], correctIndex: 0, explanation: 'Uniform sounds like "yoo-ni-form" (consonant sound).' },
      { prompt: 'Complete: "She waited for ___ hour."', options: ['a', 'an', 'the', 'some'], correctIndex: 1, explanation: 'The "h" in hour is silent.' },
      { prompt: 'Which is unique and takes "the"?', options: ['a moon', 'the moon', 'an moon', 'moon'], correctIndex: 1, explanation: 'There is one moon orbiting Earth.' },
      { prompt: 'Fix: "He is teacher."', options: ['He is the teacher.', 'He is a teacher.', 'He is an teacher.', 'He teacher.'], correctIndex: 1, explanation: 'Singular jobs take "a" or "an".' },
    ],
  },
  {
    id: 'bas-questions',
    courseId: 'basics',
    title: 'Asking Clean Questions',
    summary: 'Use Do / Does / Did cleanly when asking anyone a question.',
    level: 'school',
    minutes: 3,
    interviewTag: 'End-of-interview Qs',
    scenes: [
      {
        id: 'q1',
        heading: 'Helper verb jumps to the front',
        mode: 'tiles',
        durationSec: 6,
        narrationEn: 'To ask a question in simple present or past, start with Do, Does, or Did, and keep the main verb in base form.',
        tiles: [
          { text: 'Do', kind: 'verb', label: 'Helper' },
          { text: 'you', kind: 'pronoun' },
          { text: 'like', kind: 'verb', label: 'Base verb' },
          { text: 'reading?', kind: 'object' },
        ],
      },
      {
        id: 'q2',
        heading: 'No "-ed" after Did!',
        mode: 'fix',
        durationSec: 6,
        narrationEn: 'Did already shows the past. Say Did you go, never Did you went.',
        fix: {
          wrong: 'Where you went yesterday?',
          right: 'Where did you go yesterday?',
          whyEn: 'Add "did" and keep "go" in base form.',
        },
      },
    ],
    check: [
      { prompt: 'Pick the correct question:', options: ['Where you live?', 'Where do you live?', 'Where does you live?', 'Where living you?'], correctIndex: 1, explanation: 'Use "do" with "you".' },
      { prompt: 'Complete: "___ she speak Tamil?"', options: ['Do', 'Does', 'Is', 'Are'], correctIndex: 1, explanation: 'He/She/It uses "Does".' },
      { prompt: 'Fix: "Did you saw the mail?"', options: ['Did you see the mail?', 'Do you saw the mail?', 'Did you seen the mail?', 'You did saw the mail?'], correctIndex: 0, explanation: 'After "did", always use the base verb "see".' },
      { prompt: 'Polite interview question:', options: ['When you tell result?', 'When will the results be shared?', 'Result when?', 'You give result now?'], correctIndex: 1, explanation: 'Clear helper verb order sounds polite and professional.' },
      { prompt: 'Complete: "___ they come yesterday?"', options: ['Do', 'Does', 'Did', 'Are'], correctIndex: 2, explanation: 'Yesterday signals past tense: Did.' },
    ],
  },

  // ── 3. TENSES TIMELINE (4 lessons) ─────────────────────────────────────────
  {
    id: 'ten-simple-present',
    courseId: 'tenses',
    title: 'Simple Present: Daily Habits',
    summary: 'Talk about routines, facts, and hobbies without extra -ing.',
    level: 'junior',
    minutes: 3,
    interviewTag: 'Hobbies & routine',
    scenes: [
      {
        id: 'sp1',
        heading: 'Habits repeat across the timeline',
        mode: 'timeline',
        durationSec: 6,
        narrationEn: 'Use simple present for habits that repeat every day, week, or year.',
        timeline: { position: 'now', label: 'Every day • Facts • Habits', markerText: 'NOW', example: 'I practice English every morning.' },
      },
      {
        id: 'sp2',
        heading: 'Add "-s" for He, She, and It',
        mode: 'morph',
        durationSec: 6,
        narrationEn: 'I walk to school, but She walks to school. Add -s only for singular third person.',
        morph: { from: 'He play chess', to: 'He plays chess', rule: 'He / She / It + verb + s', example: 'My sister reads every night.' },
      },
    ],
    check: [
      { prompt: 'Complete: "Arun ___ coffee every morning."', options: ['drink', 'drinks', 'drinking', 'drank'], correctIndex: 1, explanation: 'Singular habit takes verb + s.' },
      { prompt: 'Pick the natural habit sentence:', options: ['I am waking up at 6 daily.', 'I wake up at 6 daily.', 'I woke up at 6 daily.', 'I waking up at 6 daily.'], correctIndex: 1, explanation: 'Daily routines use Simple Present.' },
      { prompt: 'Complete: "The sun ___ in the east."', options: ['rise', 'rises', 'rising', 'rose'], correctIndex: 1, explanation: 'General facts take Simple Present.' },
      { prompt: 'Pick the negative form:', options: ['She don’t like tea.', 'She doesn’t like tea.', 'She not likes tea.', 'She didn’t likes tea.'], correctIndex: 1, explanation: 'He/She/It uses "doesn’t" + base verb.' },
      { prompt: 'Complete: "We ___ cricket on Sundays."', options: ['plays', 'play', 'playing', 'played'], correctIndex: 1, explanation: '"We" takes the base verb without -s.' },
    ],
  },
  {
    id: 'ten-present-cont',
    courseId: 'tenses',
    title: 'Present Continuous: Right Now',
    summary: 'Describe actions happening at this very moment.',
    level: 'school',
    minutes: 3,
    interviewTag: 'Current projects',
    scenes: [
      {
        id: 'pc1',
        heading: 'Action in progress right now',
        mode: 'timeline',
        durationSec: 6,
        narrationEn: 'When something is happening right now or around this week, use am, is, or are plus verb-ing.',
        timeline: { position: 'continuous', label: 'Happening right now', markerText: 'NOW ▸▸', example: 'I am preparing for my college interview.' },
      },
      {
        id: 'pc2',
        heading: 'Avoid "I am having" for possession',
        mode: 'fix',
        durationSec: 6,
        narrationEn: 'Say I have two brothers or I know the answer—not I am having or I am knowing.',
        fix: {
          wrong: 'I am having two doubts in this lesson.',
          right: 'I have two doubts in this lesson.',
          whyEn: 'State verbs (have, know, love, want) normally skip -ing.',
        },
      },
    ],
    check: [
      { prompt: 'Right now: "Listen! The baby ___."', options: ['laughs', 'is laughing', 'laughed', 'laugh'], correctIndex: 1, explanation: 'Happening right now = is + verb-ing.' },
      { prompt: 'Fix: "I am knowing your brother."', options: ['I know your brother.', 'I knows your brother.', 'I knewing your brother.', 'I am know your brother.'], correctIndex: 0, explanation: 'Know is a state verb.' },
      { prompt: 'Complete: "They ___ a science project this week."', options: ['is building', 'are building', 'am building', 'builds'], correctIndex: 1, explanation: 'Plural "They" takes "are building".' },
      { prompt: 'Which shows a permanent fact (NOT continuous)?', options: ['Water is boiling now.', 'Water boils at 100°C.', 'She is cooking now.', 'I am typing.'], correctIndex: 1, explanation: 'Scientific facts use Simple Present.' },
      { prompt: 'Pick the clean sentence:', options: ['I am having a laptop.', 'I have a laptop.', 'I has a laptop.', 'I having a laptop.'], correctIndex: 1, explanation: 'Ownership uses "have".' },
    ],
  },
  {
    id: 'ten-simple-past',
    courseId: 'tenses',
    title: 'Simple Past: Completed Stories',
    summary: 'Tell clear stories about yesterday, projects, and past wins.',
    level: 'school',
    minutes: 3,
    interviewTag: 'Past experience',
    scenes: [
      {
        id: 'pa1',
        heading: 'Finished in the past',
        mode: 'timeline',
        durationSec: 6,
        narrationEn: 'When you mention yesterday, last week, or 2024, use Simple Past like went, built, learned, or won.',
        timeline: { position: 'past', label: 'Finished & closed', markerText: 'PAST', example: 'Last year, our team won first prize.' },
      },
      {
        id: 'pa2',
        heading: 'Watch common irregular verbs',
        mode: 'tiles',
        durationSec: 6,
        narrationEn: 'Some verbs change form completely instead of adding -ed: go becomes went, speak becomes spoke, write becomes wrote.',
        tiles: [
          { text: 'go → went', kind: 'verb' },
          { text: 'speak → spoke', kind: 'verb' },
          { text: 'buy → bought', kind: 'verb' },
          { text: 'win → won', kind: 'verb' },
        ],
      },
    ],
    check: [
      { prompt: 'Complete: "Yesterday I ___ my cousin."', options: ['meet', 'met', 'meeting', 'meets'], correctIndex: 1, explanation: 'Past of meet is met.' },
      { prompt: 'Fix: "Last week we go to Ooty."', options: ['Last week we went to Ooty.', 'Last week we gone to Ooty.', 'Last week we going to Ooty.', 'Last week we goes to Ooty.'], correctIndex: 0, explanation: 'Simple past of go is went.' },
      { prompt: 'Past of "teach":', options: ['teached', 'taught', 'teach', 'teaching'], correctIndex: 1, explanation: 'Teach is irregular → taught.' },
      { prompt: 'Pick the right negative:', options: ['I didn’t went.', 'I didn’t go.', 'I not went.', 'I don’t went.'], correctIndex: 1, explanation: 'Use didn’t + base verb.' },
      { prompt: 'Complete: "She ___ the speech confidently."', options: ['spoke', 'speaked', 'spoken', 'speaking'], correctIndex: 0, explanation: 'Past of speak is spoke.' },
    ],
  },
  {
    id: 'ten-simple-future',
    courseId: 'tenses',
    title: 'Simple Future: Plans & Goals',
    summary: 'Share your goals and next-step plans with confidence.',
    level: 'college',
    minutes: 3,
    interviewTag: '5-year goals',
    scenes: [
      {
        id: 'fu1',
        heading: 'Look forward on the timeline',
        mode: 'timeline',
        durationSec: 6,
        narrationEn: 'Use will for promises and quick decisions. Use am going to for plans you already decided.',
        timeline: { position: 'future', label: 'Plans & Promises', markerText: 'FUTURE', example: 'I am going to practice speaking daily.' },
      },
      {
        id: 'fu2',
        heading: 'Keep the base verb after "will"',
        mode: 'fix',
        durationSec: 6,
        narrationEn: 'Never add -s or -ed after will. Say She will join, not She will joins.',
        fix: {
          wrong: 'She will joins our college tomorrow.',
          right: 'She will join our college tomorrow.',
          whyEn: 'Always follow modal verbs (will/can/should) with the base verb.',
        },
      },
    ],
    check: [
      { prompt: 'Quick promise: "Don’t worry, I ___ help you."', options: ['will', 'am', 'was', 'did'], correctIndex: 0, explanation: 'Use "will" for instant promises.' },
      { prompt: 'Fix: "He will finishes soon."', options: ['He will finish soon.', 'He will finished soon.', 'He will finishing soon.', 'He finishing soon.'], correctIndex: 0, explanation: 'Base verb after "will".' },
      { prompt: 'Already decided plan:', options: ['I am going to start a coding club.', 'I going start club.', 'I will starting club.', 'I went start club.'], correctIndex: 0, explanation: 'Use "am going to + base verb".' },
      { prompt: 'Complete: "Next year, we ___ graduate."', options: ['will', 'were', 'did', 'are'], correctIndex: 0, explanation: 'Next year refers to the future.' },
      { prompt: 'Negative of "will come":', options: ['won’t come', 'will not came', 'don’t will come', 'not will come'], correctIndex: 0, explanation: 'won’t = will not + base verb.' },
    ],
  },

  // ── 4. TRICKY GRAMMAR (4 lessons) ──────────────────────────────────────────
  {
    id: 'tri-sva',
    courseId: 'tricky',
    title: 'Subject–Verb Agreement',
    summary: 'Handle tricky words like everyone, each, and news like a pro.',
    level: 'college',
    minutes: 4,
    interviewTag: 'Zero silly slips',
    scenes: [
      {
        id: 'sva1',
        heading: '"Everyone" sounds plural — it is singular!',
        mode: 'tiles',
        durationSec: 6,
        narrationEn: 'Words like everyone, someone, each, and news always take a singular verb like is or has.',
        tiles: [
          { text: 'Everyone', kind: 'pronoun', label: 'Singular!' },
          { text: 'is', kind: 'verb' },
          { text: 'ready', kind: 'adjective' },
        ],
      },
      {
        id: 'sva2',
        heading: 'Ignore the distracting phrase in the middle',
        mode: 'fix',
        durationSec: 6,
        narrationEn: 'In One of my friends lives in Delhi, the real subject is One—so use lives.',
        fix: {
          wrong: 'One of my friends are coming today.',
          right: 'One of my friends is coming today.',
          whyEn: 'Match the verb to "One" (singular), not "friends".',
        },
      },
    ],
    check: [
      { prompt: 'Complete: "Everybody ___ excited."', options: ['are', 'is', 'were', 'have'], correctIndex: 1, explanation: 'Everybody is singular.' },
      { prompt: 'Complete: "The news ___ very encouraging."', options: ['are', 'were', 'is', 'have'], correctIndex: 2, explanation: 'News is uncountable and singular.' },
      { prompt: 'Complete: "One of the books ___ missing."', options: ['is', 'are', 'were', 'have'], correctIndex: 0, explanation: 'The subject is "One".' },
      { prompt: 'Complete: "Each student ___ a badge."', options: ['have', 'has', 'are', 'were'], correctIndex: 1, explanation: '"Each" always takes a singular verb.' },
      { prompt: 'Pick the correct sentence:', options: ['Neither of the pens work.', 'Neither of the pens works.', 'Neither pens working.', 'Neither of pens are work.'], correctIndex: 1, explanation: '"Neither of" takes a singular verb.' },
    ],
  },
  {
    id: 'tri-prepositions',
    courseId: 'tricky',
    title: 'Prepositions: at, on, in',
    summary: 'Remember the simple triangle: IN (big), ON (day), AT (exact).',
    level: 'school',
    minutes: 3,
    interviewTag: 'Time & place',
    scenes: [
      {
        id: 'pr1',
        heading: 'Zoom in: IN → ON → AT',
        mode: 'tiles',
        durationSec: 6,
        narrationEn: 'Use IN for months, years, and cities. Use ON for days and dates. Use AT for exact times and spots.',
        tiles: [
          { text: 'IN 2026 / Chennai', kind: 'preposition', label: 'Big' },
          { text: 'ON Monday / May 5', kind: 'preposition', label: 'Day' },
          { text: 'AT 9:30 AM / Gate', kind: 'preposition', label: 'Exact' },
        ],
      },
      {
        id: 'pr2',
        heading: 'Quick real-life fix',
        mode: 'fix',
        durationSec: 6,
        narrationEn: 'Always say on Monday morning and at 5 PM—never in Monday.',
        fix: {
          wrong: 'The interview is in Monday at morning.',
          right: 'The interview is on Monday in the morning.',
          whyEn: 'Day = on. Part of day = in the morning.',
        },
      },
    ],
    check: [
      { prompt: 'Complete: "My birthday is ___ July."', options: ['at', 'on', 'in', 'to'], correctIndex: 2, explanation: 'Months take "in".' },
      { prompt: 'Complete: "Let’s meet ___ 6 PM."', options: ['in', 'on', 'at', 'of'], correctIndex: 2, explanation: 'Clock times take "at".' },
      { prompt: 'Complete: "The exam is ___ Friday."', options: ['in', 'on', 'at', 'by'], correctIndex: 1, explanation: 'Days of the week take "on".' },
      { prompt: 'Complete: "I live ___ Madurai."', options: ['on', 'at', 'in', 'to'], correctIndex: 2, explanation: 'Cities take "in".' },
      { prompt: 'Pick the correct phrase:', options: ['in the night 10 PM', 'at 10 PM', 'on 10 PM', 'in 10 PM'], correctIndex: 1, explanation: 'Exact time always takes "at".' },
    ],
  },
  {
    id: 'tri-since-for',
    courseId: 'tricky',
    title: 'Since vs For',
    summary: 'Starting point takes SINCE; total duration takes FOR.',
    level: 'college',
    minutes: 3,
    interviewTag: 'Study / work duration',
    scenes: [
      {
        id: 'sf1',
        heading: 'Point in time vs Length of time',
        mode: 'timeline',
        durationSec: 6,
        narrationEn: 'Use since with a starting point like 2022 or Monday. Use for with a length of time like two years or ten minutes.',
        timeline: { position: 'past-to-now', label: 'Since 2022  •  For 4 years', markerText: '2022 → NOW', example: 'I have been learning Python since 2024.' },
      },
      {
        id: 'sf2',
        heading: 'Fix the classic slip',
        mode: 'fix',
        durationSec: 6,
        narrationEn: 'Never say since two years. Say for two years.',
        fix: {
          wrong: 'I am living here since three years.',
          right: 'I have been living here for three years.',
          whyEn: 'Three years is a duration (use "for"), and ongoing time uses "have been".',
        },
      },
    ],
    check: [
      { prompt: 'Complete: "She waited ___ 20 minutes."', options: ['since', 'for', 'from', 'at'], correctIndex: 1, explanation: '20 minutes is a duration.' },
      { prompt: 'Complete: "We have been friends ___ 2019."', options: ['since', 'for', 'in', 'by'], correctIndex: 0, explanation: '2019 is a starting point.' },
      { prompt: 'Complete: "I have lived in Salem ___ five years."', options: ['since', 'for', 'from', 'until'], correctIndex: 1, explanation: 'Five years is a length of time.' },
      { prompt: 'Pick the correct sentence:', options: ['He has worked here since morning.', 'He has worked here for morning.', 'He work here since morning.', 'He working since morning.'], correctIndex: 0, explanation: '"Morning" is a starting point.' },
      { prompt: 'Complete: "They studied ___ two hours."', options: ['since', 'for', 'on', 'at'], correctIndex: 1, explanation: 'Two hours is a duration.' },
    ],
  },
  {
    id: 'tri-much-many',
    courseId: 'tricky',
    title: 'Much vs Many',
    summary: 'Countable items take many; uncountable liquids and ideas take much.',
    level: 'school',
    minutes: 3,
    interviewTag: 'Accurate phrasing',
    scenes: [
      {
        id: 'mm1',
        heading: 'Can you count 1, 2, 3?',
        mode: 'tiles',
        durationSec: 6,
        narrationEn: 'If you can count it—like books, friends, or questions—use many. If you cannot count it—like water, time, or advice—use much.',
        tiles: [
          { text: 'many books', kind: 'noun', label: 'Countable' },
          { text: 'many friends', kind: 'noun', label: 'Countable' },
          { text: 'much water', kind: 'object', label: 'Uncountable' },
          { text: 'much advice', kind: 'object', label: 'Uncountable' },
        ],
      },
      {
        id: 'mm2',
        heading: '"Advice" and "Information" are never plural',
        mode: 'fix',
        durationSec: 6,
        narrationEn: 'Do not say informations or advices. Say useful information or helpful advice.',
        fix: {
          wrong: 'She gave me many useful advices.',
          right: 'She gave me much useful advice.',
          whyEn: 'Advice is uncountable — never add -s.',
        },
      },
    ],
    check: [
      { prompt: 'Complete: "How ___ books do you have?"', options: ['much', 'many', 'little', 'less'], correctIndex: 1, explanation: 'Books can be counted.' },
      { prompt: 'Complete: "How ___ time is left?"', options: ['many', 'much', 'few', 'several'], correctIndex: 1, explanation: 'Time (general) is uncountable.' },
      { prompt: 'Pick the correct phrase:', options: ['many informations', 'much information', 'an information', 'few informations'], correctIndex: 1, explanation: 'Information has no plural form.' },
      { prompt: 'Complete: "There aren’t ___ chairs here."', options: ['much', 'many', 'little', 'a'], correctIndex: 1, explanation: 'Chairs are countable.' },
      { prompt: 'Which noun is uncountable?', options: ['Bottle', 'Apple', 'Milk', 'Pencil'], correctIndex: 2, explanation: 'Milk cannot be counted directly.' },
    ],
  },

  // ── 5. SPEAKING SKILLS (4 lessons) ─────────────────────────────────────────
  {
    id: 'spk-intro',
    courseId: 'speaking',
    title: 'Confident 3-Step Self-Intro',
    summary: 'Name + Background + Goal in 20 calm seconds.',
    level: 'school',
    minutes: 3,
    interviewTag: 'First impression',
    scenes: [
      {
        id: 'si1',
        heading: 'The 3-Block Formula',
        mode: 'tiles',
        durationSec: 7,
        narrationEn: 'Start with your name and place, share what you study or love doing, and end with one clear goal.',
        tiles: [
          { text: '1. Who I am', kind: 'pronoun', label: 'Name + City' },
          { text: '2. What I do', kind: 'verb', label: 'Study + Skill' },
          { text: '3. My goal', kind: 'adjective', label: 'Where I’m headed' },
        ],
      },
      {
        id: 'si2',
        heading: 'Drop "Myself"',
        mode: 'fix',
        durationSec: 6,
        narrationEn: 'Start warmly with Good morning, I am Divya—never Myself Divya.',
        fix: {
          wrong: 'Myself Divya, I am coming from Trichy.',
          right: 'Good morning, I am Divya from Trichy.',
          whyEn: 'Short, warm, and natural English.',
        },
      },
    ],
    check: [
      { prompt: 'Best way to start an interview intro?', options: ['Myself Arun.', 'Good morning, I am Arun from Salem.', 'Hi bro, I Arun.', 'I am coming from Salem only.'], correctIndex: 1, explanation: 'Warm greeting + "I am" is polite and crisp.' },
      { prompt: 'What should come last in your intro?', options: ['Your goal or excitement', 'Your favorite food list', 'Long apology', 'Silence'], correctIndex: 0, explanation: 'Ending with a clear goal leaves energy.' },
      { prompt: 'Ideal length for a student self-intro?', options: ['2 seconds', '20–40 seconds', '5 minutes', '10 minutes'], correctIndex: 1, explanation: 'Short and focused holds attention.' },
      { prompt: 'Fix: "I am belong to Madurai."', options: ['I belong to Madurai.', 'I belonging Madurai.', 'I am from belonged Madurai.', 'I belongs Madurai.'], correctIndex: 0, explanation: 'Drop "am" before "belong".' },
      { prompt: 'Strong ending line:', options: ['That’s all nothing else.', 'I look forward to learning and contributing.', 'Finish madam.', 'No more.'], correctIndex: 1, explanation: 'Shows curiosity and positivity.' },
    ],
  },
  {
    id: 'spk-polite',
    courseId: 'speaking',
    title: 'Polite Requests: Could & Would',
    summary: 'Sound respectful with teachers, interviewers, and strangers.',
    level: 'school',
    minutes: 3,
    interviewTag: 'Polite tone',
    scenes: [
      {
        id: 'po1',
        heading: 'Upgrade commands into kind requests',
        mode: 'morph',
        durationSec: 6,
        narrationEn: 'Replace blunt commands like Repeat the question with Could you please repeat that?',
        morph: { from: 'Repeat the question.', to: 'Could you please repeat that?', rule: 'Could you / Would you + please', example: 'Could you speak a bit slower, please?' },
      },
      {
        id: 'po2',
        heading: 'Compare the tone',
        mode: 'fix',
        durationSec: 6,
        narrationEn: 'Adding could and please instantly builds warmth and respect.',
        fix: {
          wrong: 'Give me two minutes to think.',
          right: 'May I take a moment to organize my thoughts?',
          whyEn: 'Polite phrasing keeps you looking calm even when pausing.',
        },
      },
    ],
    check: [
      { prompt: 'Polite way to ask someone to repeat:', options: ['Say again!', 'What?', 'Could you please repeat that?', 'Tell once more.'], correctIndex: 2, explanation: '"Could you please" is universally polite.' },
      { prompt: 'Entering a room:', options: ['I come in.', 'May I come in?', 'Open door.', 'Coming inside.'], correctIndex: 1, explanation: '"May I" asks permission politely.' },
      { prompt: 'Asking for time to think:', options: ['Wait wait.', 'Hold on bro.', 'May I take a moment to think?', 'Stop talking.'], correctIndex: 2, explanation: 'Calm and respectful.' },
      { prompt: 'Soften "Send me the link":', options: ['Would you mind sending the link?', 'Link now.', 'Send fast.', 'You send link.'], correctIndex: 0, explanation: '"Would you mind + -ing" is very polite.' },
      { prompt: 'Replying to "Thank you":', options: ['Nothing.', 'You’re welcome!', 'Okay bye.', 'Yes.'], correctIndex: 1, explanation: '"You’re welcome" or "Happy to help!" sounds warm.' },
    ],
  },
  {
    id: 'spk-linkers',
    courseId: 'speaking',
    title: 'Linking Words for Smooth Flow',
    summary: 'Connect ideas effortlessly with because, however, and for example.',
    level: 'college',
    minutes: 3,
    interviewTag: 'Structured answers',
    scenes: [
      {
        id: 'lk1',
        heading: 'Bridge your sentences naturally',
        mode: 'tiles',
        durationSec: 6,
        narrationEn: 'Use because for reasons, for example for proof, and however for a contrast.',
        tiles: [
          { text: 'because', kind: 'conjunction', label: 'Reason' },
          { text: 'for example', kind: 'connector', label: 'Proof' },
          { text: 'however', kind: 'conjunction', label: 'Contrast' },
          { text: 'therefore', kind: 'connector', label: 'Result' },
        ],
      },
      {
        id: 'lk2',
        heading: 'Fix "Although ... but"',
        mode: 'fix',
        durationSec: 6,
        narrationEn: 'Use either although OR but—never both in the same sentence.',
        fix: {
          wrong: 'Although it rained, but we played well.',
          right: 'Although it rained, we played well.',
          whyEn: 'One contrast linker is enough.',
        },
      },
    ],
    check: [
      { prompt: 'Add a reason: "I chose this course ___ I love design."', options: ['but', 'because', 'however', 'or'], correctIndex: 1, explanation: 'Because introduces the reason.' },
      { prompt: 'Fix: "Although I was tired, but I finished."', options: ['Although I was tired, I finished.', 'Although tired but finished.', 'But I was tired although finished.', 'I tired, although but finished.'], correctIndex: 0, explanation: 'Drop "but" when using "although".' },
      { prompt: 'Give an example linker:', options: ['For example', 'Because', 'Unless', 'Or'], correctIndex: 0, explanation: '"For example" leads into proof.' },
      { prompt: 'Show contrast:', options: ['Also', 'However', 'And', 'Since'], correctIndex: 1, explanation: 'However signals an opposite point.' },
      { prompt: 'Show result:', options: ['Therefore', 'Wait', 'Before', 'Unless'], correctIndex: 0, explanation: 'Therefore introduces the outcome.' },
    ],
  },
  {
    id: 'spk-pauses',
    courseId: 'speaking',
    title: 'Replacing "Um / Uh / Like"',
    summary: 'Trade filler words for calm 1-second thinking pauses.',
    level: 'college',
    minutes: 3,
    interviewTag: 'Fluency boost',
    scenes: [
      {
        id: 'pz1',
        heading: 'Silence sounds smarter than "Umm"',
        mode: 'morph',
        durationSec: 6,
        narrationEn: 'When your brain needs a second, simply pause and breathe instead of filling the gap with um or actually.',
        morph: { from: 'Umm... actually like I think...', to: '(pause 1s) In my view...', rule: 'Pause → Breathe → Speak', example: 'That is a great question. (pause) I would start by listening.' },
      },
      {
        id: 'pz2',
        heading: 'Smart bridge phrases',
        mode: 'tiles',
        durationSec: 6,
        narrationEn: 'Keep two calm openers ready: In my experience, and From my perspective.',
        tiles: [
          { text: 'In my view,', kind: 'connector' },
          { text: 'For instance,', kind: 'connector' },
          { text: 'One key lesson was', kind: 'verb' },
        ],
      },
    ],
    check: [
      { prompt: 'What should you do when you need 1 second to think?', options: ['Say umm loudly', 'Pause silently and breathe', 'Look at the floor', 'Say sorry five times'], correctIndex: 1, explanation: 'A calm pause projects confidence.' },
      { prompt: 'Better than "actually like basically":', options: ['In my view,', 'Uh-uh-uh', 'You know like', 'Simply simply'], correctIndex: 0, explanation: 'Clear bridge phrases replace fillers.' },
      { prompt: 'Which is a filler habit to cut?', options: ['Clear breath', 'Ending sentences cleanly', 'Repeating "actually"', 'Smiling warmly'], correctIndex: 2, explanation: 'Overusing "actually" distracts listeners.' },
      { prompt: 'Best speaking speed for interviews?', options: ['As fast as possible', 'Calm and steady', 'Whispering', 'Shouting'], correctIndex: 1, explanation: 'Steady pacing makes every word clear.' },
      { prompt: 'Polite thinking phrase:', options: ['Wait dude', 'That’s a thoughtful question.', 'Don’t know', 'Pass'], correctIndex: 1, explanation: 'Buys thinking time naturally.' },
    ],
  },

  // ── 6. COMMON INDIAN ENGLISH MISTAKES (4 lessons) ──────────────────────────
  {
    id: 'ind-revert',
    courseId: 'indian-english',
    title: 'Revert Back & Discuss About',
    summary: 'Trim repeated extra words that sneak into emails and talks.',
    level: 'college',
    minutes: 3,
    interviewTag: 'Email & office polish',
    scenes: [
      {
        id: 'ir1',
        heading: 'Drop the extra "back" and "about"',
        mode: 'fix',
        durationSec: 6,
        narrationEn: 'Discuss already means talk about, and reply already means write back. Keep them crisp.',
        fix: {
          wrong: 'We will discuss about this and revert back.',
          right: 'We will discuss this and reply soon.',
          whyEn: 'Never pair discuss + about, repeat + again, or return + back.',
        },
      },
      {
        id: 'ir2',
        heading: '3 instant swaps to remember',
        mode: 'tiles',
        durationSec: 6,
        narrationEn: 'Say repeat, return, and order pizza—no extra back, again, or for.',
        tiles: [
          { text: 'discuss it', kind: 'verb', label: 'no "about"' },
          { text: 'reply soon', kind: 'verb', label: 'no "back"' },
          { text: 'repeat that', kind: 'verb', label: 'no "again"' },
          { text: 'order food', kind: 'verb', label: 'no "for"' },
        ],
      },
    ],
    check: [
      { prompt: 'Pick the cleanest sentence:', options: ['Let’s discuss about the plan.', 'Let’s discuss the plan.', 'Let’s discuss on the plan.', 'Let’s discuss for the plan.'], correctIndex: 1, explanation: 'Discuss needs no preposition.' },
      { prompt: 'Fix: "Please revert back soon."', options: ['Please reply soon.', 'Please reply back again.', 'Please revert again.', 'Back revert soon.'], correctIndex: 0, explanation: 'Reply is clear and natural.' },
      { prompt: 'Fix: "Please repeat again."', options: ['Please repeat that.', 'Please repeat once back.', 'Repeat again please.', 'Again repeat back.'], correctIndex: 0, explanation: 'Repeat already means say again.' },
      { prompt: 'Fix: "I returned back home."', options: ['I returned home.', 'I returned again home.', 'I back home.', 'I return back home.'], correctIndex: 0, explanation: 'Return already means go back.' },
      { prompt: 'Fix: "We ordered for dosas."', options: ['We ordered dosas.', 'We order for dosa.', 'We ordered about dosas.', 'For dosas we order.'], correctIndex: 0, explanation: 'Order takes the object directly.' },
    ],
  },
  {
    id: 'ind-passout',
    courseId: 'indian-english',
    title: 'Pass Out & Cousin Brother',
    summary: 'Avoid funny misunderstandings with global English listeners.',
    level: 'school',
    minutes: 3,
    interviewTag: 'Global English',
    scenes: [
      {
        id: 'ip1',
        heading: '"Pass out" means faint!',
        mode: 'fix',
        durationSec: 6,
        narrationEn: 'Globally, pass out means to faint. For finishing college or school, always say graduated or completed.',
        fix: {
          wrong: 'I passed out of college in 2025.',
          right: 'I graduated from college in 2025.',
          whyEn: 'Clear and understood everywhere in the world.',
        },
      },
      {
        id: 'ip2',
        heading: 'Just say "cousin" — not cousin brother',
        mode: 'morph',
        durationSec: 6,
        narrationEn: 'Say He is my cousin instead of He is my cousin brother. The word he already tells us the gender.',
        morph: { from: 'my cousin brother', to: 'my cousin', rule: 'Use "he/she" instead of brother/sister', example: 'My cousin lives in Bengaluru. He is an architect.' },
      },
    ],
    check: [
      { prompt: 'Say you finished college in 2024:', options: ['I passed out in 2024.', 'I graduated in 2024.', 'I out passed 2024.', 'I fainted college 2024.'], correctIndex: 1, explanation: 'Use "graduated" for finishing a degree.' },
      { prompt: 'Better phrase for "cousin sister":', options: ['my cousin', 'my sister cousin', 'my cousin lady', 'my brother-sister'], correctIndex: 0, explanation: '"Cousin" is complete on its own.' },
      { prompt: 'What does "pass out" mean globally?', options: ['Graduate', 'Faint / lose consciousness', 'Travel fast', 'Celebrate'], correctIndex: 1, explanation: 'In standard English it means faint.' },
      { prompt: 'Better than "What is your good name?":', options: ['May I know your name?', 'Your super name?', 'Tell good name.', 'Good name please?'], correctIndex: 0, explanation: '"May I know your name?" is polite and global.' },
      { prompt: 'Better than "I am having a doubt":', options: ['I have a question.', 'I am doubting you.', 'I got doubt.', 'Doubt coming.'], correctIndex: 0, explanation: '"I have a question" sounds confident and clear.' },
    ],
  },
  {
    id: 'ind-years',
    courseId: 'indian-english',
    title: 'Age, Time & "Today Morning"',
    summary: 'Three super common phrases you can polish in 60 seconds.',
    level: 'junior',
    minutes: 3,
    interviewTag: 'Everyday polish',
    scenes: [
      {
        id: 'iy1',
        heading: 'Say "this morning" — not "today morning"',
        mode: 'tiles',
        durationSec: 6,
        narrationEn: 'Always say this morning, this afternoon, and tonight—not today morning or today night.',
        tiles: [
          { text: 'this morning', kind: 'connector', label: 'not today morning' },
          { text: 'tonight', kind: 'connector', label: 'not today night' },
          { text: 'yesterday evening', kind: 'connector', label: 'not yesterday night?' },
        ],
      },
      {
        id: 'iy2',
        heading: 'Share your age cleanly',
        mode: 'fix',
        durationSec: 6,
        narrationEn: 'Say I am 18 years old or simply I am 18—never I am 18 years.',
        fix: {
          wrong: 'I am 18 years and met him today night.',
          right: 'I am 18 years old and will meet him tonight.',
          whyEn: 'Include "old" after "years", and use "tonight".',
        },
      },
    ],
    check: [
      { prompt: 'Natural phrase for "today night":', options: ['today evening', 'tonight', 'this night today', 'now night'], correctIndex: 1, explanation: 'Use "tonight".' },
      { prompt: 'Natural phrase for "today morning":', options: ['today dawn', 'this morning', 'day morning', 'morning today'], correctIndex: 1, explanation: 'Use "this morning".' },
      { prompt: 'Pick the right way to say your age:', options: ['I am 20 years.', 'I have 20 years.', 'I am 20 years old.', 'My age 20 years.'], correctIndex: 2, explanation: 'Use "am ... years old".' },
      { prompt: 'Complete: "I will see you ___."', options: ['today night', 'tonight', 'this today night', 'at tonight'], correctIndex: 1, explanation: 'No preposition is needed before tonight.' },
      { prompt: 'Better than "I am having 2 brothers":', options: ['I have two brothers.', 'I am have two brothers.', 'I got two brother.', 'Two brother I have.'], correctIndex: 0, explanation: 'Use "have" for family.' },
    ],
  },
  {
    id: 'ind-tense-slips',
    courseId: 'indian-english',
    title: 'Didn’t Went & Only',
    summary: 'Drop double pasts and extra "only" at the end of sentences.',
    level: 'school',
    minutes: 3,
    interviewTag: 'Natural fluency',
    scenes: [
      {
        id: 'it1',
        heading: 'One past marker is enough',
        mode: 'fix',
        durationSec: 6,
        narrationEn: 'Always say I didn’t go, I didn’t see, I didn’t eat—never didn’t went.',
        fix: {
          wrong: 'I didn’t went to class yesterday.',
          right: 'I didn’t go to class yesterday.',
          whyEn: 'Didn’t already marks past tense.',
        },
      },
      {
        id: 'it2',
        heading: 'Trim extra "only" at the end',
        mode: 'morph',
        durationSec: 6,
        narrationEn: 'Avoid adding an extra only at the end. In clear English, say I live here or I am from Erode.',
        morph: { from: 'I live in Erode only.', to: 'I live right here in Erode.', rule: 'Replace trailing "only" with clear emphasis', example: 'I did it myself (not "I only did").' },
      },
    ],
    check: [
      { prompt: 'Fix: "She didn’t saw the notice."', options: ['She didn’t see the notice.', 'She doesn’t saw.', 'She didn’t seen.', 'She not see.'], correctIndex: 0, explanation: 'Use base verb "see" after didn’t.' },
      { prompt: 'Fix: "I am staying in hostel only."', options: ['I stay in the hostel.', 'I am stay hostel only.', 'Hostel only I stay.', 'I stay only hostel only.'], correctIndex: 0, explanation: 'Clean and natural without trailing "only".' },
      { prompt: 'Pick the correct sentence:', options: ['He didn’t ate breakfast.', 'He didn’t eat breakfast.', 'He didn’t eaten breakfast.', 'He not ate breakfast.'], correctIndex: 1, explanation: 'Always "didn’t + eat".' },
      { prompt: 'Better than "I have completed my work just now only":', options: ['I just finished my work.', 'I finish just now only.', 'I completed work only.', 'Just now only finished.'], correctIndex: 0, explanation: 'Crisp and clear!' },
      { prompt: 'Fix: "Did you called him?"', options: ['Did you call him?', 'Did you calling him?', 'Do you called him?', 'You did called him?'], correctIndex: 0, explanation: 'Base verb "call" after Did.' },
    ],
  },
];

export function getCourseById(id: CourseId): GrammarCourse {
  return GRAMMAR_COURSES.find((c) => c.id === id) || GRAMMAR_COURSES[0];
}

export function getLessonById(id: string): GrammarLesson | undefined {
  return GRAMMAR_LESSONS.find((l) => l.id === id);
}

export function getLessonOfTheDay(): GrammarLesson {
  const dayIndex = Math.floor(Date.now() / 86400000);
  return GRAMMAR_LESSONS[Math.abs(dayIndex) % GRAMMAR_LESSONS.length];
}
