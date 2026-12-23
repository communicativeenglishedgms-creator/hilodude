import type { GrammarVisualKind } from '@/src/components/Learn/GrammarSceneArt';

export type CourseId =
  | 'parts-of-speech'
  | 'sentence-basics'
  | 'tenses'
  | 'tricky'
  | 'speaking'
  | 'mistakes';

export type WordRole =
  | 'noun'
  | 'pronoun'
  | 'verb'
  | 'adj'
  | 'article'
  | 'prep'
  | 'conj'
  | 'modal'
  | 'wrong'
  | 'right'
  | 'neutral';

export interface WordTile {
  word: string;
  role: WordRole;
  label?: string;
}

export type LessonScene =
  | {
      kind: 'tiles';
      title: string;
      caption: string;
      tiles: WordTile[];
    }
  | {
      kind: 'timeline';
      title: string;
      caption: string;
      active: 'past' | 'now' | 'future' | 'continuous';
      past: string;
      now: string;
      future: string;
    }
  | {
      kind: 'fix';
      title: string;
      caption: string;
      wrong: string;
      right: string;
      changedFrom: string;
      changedTo: string;
      why: string;
    };

export type QuizFormat =
  | 'mcq'
  | 'fill_blank'
  | 'correct_sentence'
  | 'arrange_words'
  | 'spot_mistake';

export interface LessonQuestion {
  id: string;
  format: QuizFormat;
  prompt: string;
  /** Sentence displayed above the options (for spot_mistake / fill_blank / correct_sentence) */
  context?: string;
  /** Options for mcq, fill_blank, correct_sentence, spot_mistake */
  options?: string[];
  /** Word pool for arrange_words */
  words?: string[];
  /** Exact correct answer string (for arrange_words: space-joined sentence) */
  answer: string;
  explanation: string;
}

export interface GrammarLesson {
  id: string;
  courseId: CourseId;
  order: number;
  title: string;
  subtitle: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  durationMin: number;
  visual: GrammarVisualKind;
  topicKey: string;
  intro: string;
  ruleSummary: string;
  scenes: LessonScene[];
  examples: Array<{ en: string; context: string; focus: string }>;
  narrationEn: string;
  tamilExplanation: string;
  tamilExample: string;
  highlights: string[];
  wordBuilder: {
    prompt: string;
    words: string[];
    answer: string;
    tip: string;
  };
  check: LessonQuestion[];
}

export interface GrammarCourse {
  id: CourseId;
  title: string;
  tagline: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  accent: string;
  gradient: string;
  icon: 'blocks' | 'layout' | 'clock' | 'sparkles' | 'mic' | 'wrench';
}

export const GRAMMAR_COURSES: GrammarCourse[] = [
  {
    id: 'parts-of-speech',
    title: 'Parts of Speech',
    tagline: 'Master nouns, pronouns, verbs, and adjectives with visual tiles.',
    level: 'Beginner',
    accent: 'text-blue-600 dark:text-blue-300',
    gradient: 'from-blue-600 via-indigo-600 to-sky-500',
    icon: 'blocks',
  },
  {
    id: 'sentence-basics',
    title: 'Sentence Basics',
    tagline: 'Build crisp, complete sentences using structure and articles.',
    level: 'Beginner',
    accent: 'text-indigo-600 dark:text-indigo-300',
    gradient: 'from-indigo-700 via-blue-600 to-cyan-500',
    icon: 'layout',
  },
  {
    id: 'tenses',
    title: 'Tenses Timeline',
    tagline: 'Travel across Past, Present, Future, and Perfect tenses smoothly.',
    level: 'Intermediate',
    accent: 'text-teal-600 dark:text-teal-300',
    gradient: 'from-teal-600 via-cyan-600 to-blue-600',
    icon: 'clock',
  },
  {
    id: 'tricky',
    title: 'Tricky Grammar',
    tagline: 'Conquer prepositions, conjunctions, modals, and voice.',
    level: 'Intermediate',
    accent: 'text-violet-600 dark:text-violet-300',
    gradient: 'from-violet-700 via-indigo-600 to-blue-600',
    icon: 'sparkles',
  },
  {
    id: 'speaking',
    title: 'Speaking Skills',
    tagline: 'Sound confident in daily chats, questions, intros, and interviews.',
    level: 'Intermediate',
    accent: 'text-sky-600 dark:text-sky-300',
    gradient: 'from-sky-600 via-blue-700 to-indigo-800',
    icon: 'mic',
  },
  {
    id: 'mistakes',
    title: 'Common Mistakes',
    tagline: 'Spot and fix the exact errors students make most often.',
    level: 'Advanced',
    accent: 'text-rose-600 dark:text-rose-300',
    gradient: 'from-rose-600 via-indigo-700 to-slate-900',
    icon: 'wrench',
  },
];

export const GRAMMAR_LESSONS: GrammarLesson[] = [
  /* ===================== 1. PARTS OF SPEECH ===================== */
  {
    id: 'pos-nouns',
    courseId: 'parts-of-speech',
    order: 1,
    title: 'Nouns',
    subtitle: 'Naming people, places, animals, and things',
    level: 'Beginner',
    durationMin: 4,
    visual: 'nouns',
    topicKey: 'nouns',
    intro: 'Every story starts with names. Nouns name who or what is in your sentence!',
    ruleSummary: 'A noun is a naming word for a person, place, animal, thing, or idea.',
    scenes: [
      {
        kind: 'tiles',
        title: 'Spot the naming words',
        caption: 'Look at the blue NOUN tiles in this sentence.',
        tiles: [
          { word: 'The', role: 'article', label: 'Article' },
          { word: 'dog', role: 'noun', label: 'Animal' },
          { word: 'sleeps', role: 'verb', label: 'Verb' },
          { word: 'in', role: 'prep', label: 'Prep' },
          { word: 'the', role: 'article', label: 'Article' },
          { word: 'house', role: 'noun', label: 'Place' },
        ],
      },
      {
        kind: 'tiles',
        title: 'Proper vs Common Nouns',
        caption: 'Capitalize special names like Chennai and Priya.',
        tiles: [
          { word: 'Priya', role: 'noun', label: 'Proper Noun' },
          { word: 'visited', role: 'verb', label: 'Verb' },
          { word: 'Chennai', role: 'noun', label: 'Proper Noun' },
          { word: 'by', role: 'prep', label: 'Prep' },
          { word: 'train', role: 'noun', label: 'Common Noun' },
        ],
      },
      {
        kind: 'fix',
        title: 'Fix the missing capital',
        caption: 'Special names always start with a capital letter.',
        wrong: 'i bought a book in madurai.',
        right: 'I bought a book in Madurai.',
        changedFrom: 'madurai',
        changedTo: 'Madurai',
        why: 'Madurai is a proper noun (a specific city), so start it with M.',
      },
    ],
    examples: [
      { en: 'My teacher carried a heavy bag.', context: 'Classroom', focus: 'teacher, bag' },
      { en: 'Kavya plays chess in the library.', context: 'Hobby', focus: 'Kavya, chess, library' },
      { en: 'Honesty builds trust everywhere.', context: 'Idea noun', focus: 'Honesty, trust' },
    ],
    narrationEn:
      'Welcome to Nouns! A noun is simply a naming word. It can name a person like Priya, an animal like a dog, a place like Chennai, or a thing like a bag. Remember, proper nouns like specific cities and names always start with a capital letter.',
    tamilExplanation:
      'Noun என்பது பெயர்ச்சொல். மனிதர் (Priya), விலங்கு (dog), இடம் (Chennai), பொருள் (book) அல்லது கருத்து (honesty) ஆகியவற்றின் பெயரை குறிக்கும் சொல் Noun ஆகும். குறிப்பிட்ட பெயர்களுக்கு (Proper Noun) எப்போதும் முதல் எழுத்து Capital ஆக இருக்க வேண்டும்.',
    tamilExample: 'The dog sleeps in the house. -> நாய் வீட்டில் தூங்குகிறது. (இதில் dog, house இரண்டும் Nouns.)',
    highlights: ['noun', 'person', 'place', 'proper noun'],
    wordBuilder: {
      prompt: 'Build a sentence with two nouns:',
      words: ['school.', 'Arun', 'to', 'walks'],
      answer: 'Arun walks to school.',
      tip: 'Put the person noun first, then the action, then the place noun.',
    },
    check: [
      {
        id: 'pn-1',
        format: 'mcq',
        prompt: 'Which word is a NOUN in "The red bus stopped early"?',
        options: ['red', 'bus', 'stopped', 'early'],
        answer: 'bus',
        explanation: 'A bus is a thing, so "bus" is the noun.',
      },
      {
        id: 'pn-2',
        format: 'fill_blank',
        context: 'We read quiet stories in the ____.',
        prompt: 'Choose the best place noun:',
        options: ['library', 'run', 'bright', 'quickly'],
        answer: 'library',
        explanation: 'A library is a place noun where people read books.',
      },
      {
        id: 'pn-3',
        format: 'spot_mistake',
        context: 'My brother moved to coimbatore last month.',
        prompt: 'Which word needs fixing?',
        options: ['brother', 'moved', 'coimbatore', 'month'],
        answer: 'coimbatore',
        explanation: 'City names are proper nouns, so write "Coimbatore".',
      },
      {
        id: 'pn-4',
        format: 'arrange_words',
        prompt: 'Arrange the words to make a clear sentence:',
        words: ['bag.', 'a', 'carries', 'Meena'],
        answer: 'Meena carries a bag.',
        explanation: 'Start with the proper noun "Meena", then verb, then object noun.',
      },
      {
        id: 'pn-5',
        format: 'correct_sentence',
        context: 'Fix the noun capitalization:',
        prompt: 'Pick the correct sentence:',
        options: [
          'rahul met his friend in salem.',
          'Rahul met his friend in Salem.',
          'Rahul met his Friend in salem.',
          'rahul Met his friend in Salem.',
        ],
        answer: 'Rahul met his friend in Salem.',
        explanation: 'Both "Rahul" and "Salem" are proper nouns and must be capitalized.',
      },
    ],
  },
  {
    id: 'pos-pronouns',
    courseId: 'parts-of-speech',
    order: 2,
    title: 'Pronouns',
    subtitle: 'Smart replacements: He, She, It, We, They',
    level: 'Beginner',
    durationMin: 4,
    visual: 'pronouns',
    topicKey: 'pronouns',
    intro: 'Repeating the same name five times sounds robotic. Pronouns rescue your sentences!',
    ruleSummary: 'Use He, She, It, We, You, or They instead of repeating a noun.',
    scenes: [
      {
        kind: 'tiles',
        title: 'Replace the name with a pronoun',
        caption: 'Swap "Ravi" with "He" so the sentence flows smoothly.',
        tiles: [
          { word: 'Ravi', role: 'noun', label: 'Noun' },
          { word: '-> He', role: 'pronoun', label: 'Pronoun' },
          { word: 'plays', role: 'verb', label: 'Verb' },
          { word: 'cricket', role: 'noun', label: 'Noun' },
        ],
      },
      {
        kind: 'tiles',
        title: 'Match the right group pronoun',
        caption: 'Two or more people always take "They" or "We".',
        tiles: [
          { word: 'Anu', role: 'noun', label: 'Person 1' },
          { word: 'and', role: 'conj', label: 'Join' },
          { word: 'Karthik', role: 'noun', label: 'Person 2' },
          { word: '-> They', role: 'pronoun', label: 'Group' },
        ],
      },
      {
        kind: 'fix',
        title: 'Fix the pronoun choice',
        caption: 'Use "it" for one object or animal when gender is unknown.',
        wrong: 'My phone is new. He works fast.',
        right: 'My phone is new. It works fast.',
        changedFrom: 'He',
        changedTo: 'It',
        why: 'A phone is a thing, not a person, so use "It".',
      },
    ],
    examples: [
      { en: 'Divya smiled. She won the quiz.', context: 'Girl / woman', focus: 'She' },
      { en: 'The boys practised well. They won.', context: 'More than one', focus: 'They' },
      { en: 'I love this song. It sounds joyful.', context: 'Thing', focus: 'It' },
    ],
    narrationEn:
      'Pronouns replace nouns so we do not repeat names again and again. Use He for a boy or man, She for a girl or woman, It for a thing or place, We for you and others together, and They for two or more people or things.',
    tamilExplanation:
      'Pronoun என்பது பிரதிப்பெயர்ச்சொல். ஒரே பெயரை மீண்டும் மீண்டும் சொல்லாமல் இருக்க He (அவன்), She (அவள்), It (அது), We (நாம்), They (அவர்கள்) போன்ற சொற்களை பயன்படுத்துகிறோம்.',
    tamilExample: 'My phone is new. It works fast. -> என் போன் புதியது. அது வேகமாக வேலை செய்கிறது.',
    highlights: ['He', 'She', 'It', 'They'],
    wordBuilder: {
      prompt: 'Build a smooth sentence using "They":',
      words: ['soccer.', 'after', 'They', 'play', 'class'],
      answer: 'They play soccer after class.',
      tip: 'Notice "They" comes right at the start before the verb "play".',
    },
    check: [
      {
        id: 'pp-1',
        format: 'mcq',
        prompt: 'Which pronoun replaces "Karthik and Mani"?',
        options: ['He', 'She', 'It', 'They'],
        answer: 'They',
        explanation: 'Use "They" for more than one person when you are not in the group.',
      },
      {
        id: 'pp-2',
        format: 'fill_blank',
        context: 'Sita opened the laptop. ____ started her homework.',
        prompt: 'Pick the matching pronoun:',
        options: ['He', 'She', 'It', 'They'],
        answer: 'She',
        explanation: 'Sita is one female person, so use "She".',
      },
      {
        id: 'pp-3',
        format: 'spot_mistake',
        context: 'I lost my notebook, and he was under my desk.',
        prompt: 'Find the wrong pronoun:',
        options: ['I', 'my', 'he', 'under'],
        answer: 'he',
        explanation: 'A notebook is a thing, so replace "he" with "it".',
      },
      {
        id: 'pp-4',
        format: 'arrange_words',
        prompt: 'Put these words in order:',
        words: ['help', 'We', 'friends.', 'our'],
        answer: 'We help our friends.',
        explanation: 'Subject pronoun "We" + verb "help" + object "our friends".',
      },
      {
        id: 'pp-5',
        format: 'correct_sentence',
        context: 'Choose the most natural sentence:',
        prompt: 'Pick the right pronoun sentence:',
        options: [
          'The mango is sweet. He is yellow.',
          'The mango is sweet. She is yellow.',
          'The mango is sweet. It is yellow.',
          'The mango is sweet. They is yellow.',
        ],
        answer: 'The mango is sweet. It is yellow.',
        explanation: 'Use "It" for a singular fruit or object.',
      },
    ],
  },
  {
    id: 'pos-verbs',
    courseId: 'parts-of-speech',
    order: 3,
    title: 'Verbs',
    subtitle: 'Action and state words that power every sentence',
    level: 'Beginner',
    durationMin: 4,
    visual: 'verbs',
    topicKey: 'verbs',
    intro: 'Without a verb, a sentence cannot move! Verbs show action or being.',
    ruleSummary: 'Action verbs tell what someone does (run, write). Linking verbs tell who someone is (am, is, are).',
    scenes: [
      {
        kind: 'tiles',
        title: 'Action brings the sentence alive',
        caption: 'The bright orange VERB shows the action.',
        tiles: [
          { word: 'The', role: 'article', label: 'Article' },
          { word: 'boy', role: 'noun', label: 'Noun' },
          { word: 'plays', role: 'verb', label: 'Action Verb' },
          { word: 'football', role: 'noun', label: 'Object' },
        ],
      },
      {
        kind: 'tiles',
        title: 'Being verbs (am, is, are)',
        caption: 'Even quiet sentences need a linking verb.',
        tiles: [
          { word: 'She', role: 'pronoun', label: 'Pronoun' },
          { word: 'is', role: 'verb', label: 'Linking Verb' },
          { word: 'ready', role: 'adj', label: 'Adjective' },
          { word: 'today', role: 'neutral', label: 'Time' },
        ],
      },
      {
        kind: 'fix',
        title: 'Never drop the helping verb',
        caption: 'Say "She is happy", not "She happy".',
        wrong: 'My sister very happy today.',
        right: 'My sister is very happy today.',
        changedFrom: 'sister very',
        changedTo: 'sister is very',
        why: 'Every English sentence needs a verb; add "is" for a singular subject.',
      },
    ],
    examples: [
      { en: 'Birds sing every morning.', context: 'Action', focus: 'sing' },
      { en: 'I am proud of my progress.', context: 'State of being', focus: 'am' },
      { en: 'They built a paper bridge.', context: 'Past action', focus: 'built' },
    ],
    narrationEn:
      'Verbs are the engines of English sentences! Action verbs like run, play, and sing tell what someone does. State verbs like am, is, and are connect the subject to how they feel or who they are. Every complete sentence needs a verb.',
    tamilExplanation:
      'Verb என்பது வினைச்சொல் (செயலை குறிக்கும் சொல்). play, run, write போன்றவை செயல் வினைகள் (Action Verbs). am, is, are போன்றவை நிலை வினைகள் (Linking Verbs). ஒரு முழு வாக்கியத்தில் கண்டிப்பாக Verb இருக்க வேண்டும்.',
    tamilExample: 'My sister is very happy today. -> என் சகோதரி இன்று மிகவும் மகிழ்ச்சியாக இருக்கிறாள்.',
    highlights: ['action verb', 'plays', 'am', 'is', 'are'],
    wordBuilder: {
      prompt: 'Put the action verb in the right spot:',
      words: ['every', 'reads', 'Bala', 'evening.', 'books'],
      answer: 'Bala reads books every evening.',
      tip: 'Who (Bala) + Action (reads) + What (books) + When (every evening).',
    },
    check: [
      {
        id: 'pv-1',
        format: 'mcq',
        prompt: 'Identify the VERB in "Rani draws colorful maps."',
        options: ['Rani', 'draws', 'colorful', 'maps'],
        answer: 'draws',
        explanation: '"Draws" tells what action Rani performs.',
      },
      {
        id: 'pv-2',
        format: 'fill_blank',
        context: 'We ____ excited for the science fair.',
        prompt: 'Pick the correct linking verb:',
        options: ['am', 'is', 'are', 'be'],
        answer: 'are',
        explanation: 'Use "are" with plural subjects like "We" and "They".',
      },
      {
        id: 'pv-3',
        format: 'spot_mistake',
        context: 'The players ready for the final match.',
        prompt: 'What is missing or wrong here?',
        options: ['The', 'players ready', 'for the', 'final match'],
        answer: 'players ready',
        explanation: 'Add the linking verb "are": "The players are ready."',
      },
      {
        id: 'pv-4',
        format: 'arrange_words',
        prompt: 'Arrange to form a sentence with an action verb:',
        words: ['fast.', 'river', 'The', 'flows'],
        answer: 'The river flows fast.',
        explanation: 'Subject "The river" + verb "flows" + adverb "fast".',
      },
      {
        id: 'pv-5',
        format: 'correct_sentence',
        context: 'Which sentence has a correct verb?',
        prompt: 'Select the right sentence:',
        options: [
          'I is ready to speak.',
          'I are ready to speak.',
          'I am ready to speak.',
          'I ready to speak.',
        ],
        answer: 'I am ready to speak.',
        explanation: 'Always pair "I" with "am".',
      },
    ],
  },
  {
    id: 'pos-adjectives',
    courseId: 'parts-of-speech',
    order: 4,
    title: 'Adjectives',
    subtitle: 'Paint nouns with color, size, mood, and detail',
    level: 'Beginner',
    durationMin: 4,
    visual: 'adjectives',
    topicKey: 'adjectives',
    intro: 'Adjectives turn plain sentences into vivid pictures!',
    ruleSummary: 'An adjective describes a noun and usually sits right before it.',
    scenes: [
      {
        kind: 'tiles',
        title: 'Describe the noun',
        caption: 'Purple ADJECTIVE tiles describe what kind of noun it is.',
        tiles: [
          { word: 'A', role: 'article', label: 'Article' },
          { word: 'brave', role: 'adj', label: 'Adjective' },
          { word: 'little', role: 'adj', label: 'Size' },
          { word: 'girl', role: 'noun', label: 'Noun' },
          { word: 'helped', role: 'verb', label: 'Verb' },
        ],
      },
      {
        kind: 'tiles',
        title: 'Adjective after a linking verb',
        caption: 'You can also place adjectives after is / are / feels.',
        tiles: [
          { word: 'The', role: 'article', label: 'Article' },
          { word: 'mango', role: 'noun', label: 'Noun' },
          { word: 'tastes', role: 'verb', label: 'Verb' },
          { word: 'sweet', role: 'adj', label: 'Adjective' },
        ],
      },
      {
        kind: 'fix',
        title: 'Put the adjective BEFORE the noun',
        caption: 'In English we say "tall tree", not "tree tall".',
        wrong: 'I saw a car red on the road.',
        right: 'I saw a red car on the road.',
        changedFrom: 'car red',
        changedTo: 'red car',
        why: 'Descriptive adjectives usually stand directly before the noun.',
      },
    ],
    examples: [
      { en: 'Cold water feels refreshing.', context: 'Weather', focus: 'Cold, refreshing' },
      { en: 'She gave a clear explanation.', context: 'Classroom', focus: 'clear' },
      { en: 'Three tiny kittens slept together.', context: 'Number + size', focus: 'Three, tiny' },
    ],
    narrationEn:
      'Adjectives describe nouns. They tell us size, color, feelings, or quality, such as brave, sweet, red, or clear. In English, place the adjective right before the noun, like a red car, or after linking verbs like feels sweet.',
    tamilExplanation:
      'Adjective என்பது பெயரடை (பெயர்ச்சொல்லை விவரிக்கும் சொல்). நிறம் (red), அளவு (big), சுவை (sweet), குணம் (brave) போன்றவற்றை காட்டும். ஆங்கிலத்தில் பொதுவாக Noun-க்கு முன்பே Adjective வரும் (red car).',
    tamilExample: 'I saw a red car on the road. -> சாலையில் ஒரு சிவப்பு காரை பார்த்தேன்.',
    highlights: ['adjective', 'before', 'brave', 'sweet'],
    wordBuilder: {
      prompt: 'Place the describing word right before the noun:',
      words: ['sky.', 'blue', 'a', 'watched', 'We'],
      answer: 'We watched a blue sky.',
      tip: 'Color adjective "blue" goes straight before "sky".',
    },
    check: [
      {
        id: 'pa-1',
        format: 'mcq',
        prompt: 'Which word is the ADJECTIVE in "The loud bell rang twice"?',
        options: ['The', 'loud', 'bell', 'rang'],
        answer: 'loud',
        explanation: '"Loud" describes the noun "bell".',
      },
      {
        id: 'pa-2',
        format: 'fill_blank',
        context: 'After walking in the sun, I drank ____ water.',
        prompt: 'Choose a fitting adjective:',
        options: ['cold', 'quickly', 'jump', 'table'],
        answer: 'cold',
        explanation: '"Cold" describes the noun "water".',
      },
      {
        id: 'pa-3',
        format: 'spot_mistake',
        context: 'She carried a umbrella yellow in the rain.',
        prompt: 'What needs reordering?',
        options: ['She carried', 'a umbrella yellow', 'in the', 'rain'],
        answer: 'a umbrella yellow',
        explanation: 'Put the adjective before the noun and use "an": "a yellow umbrella".',
      },
      {
        id: 'pa-4',
        format: 'arrange_words',
        prompt: 'Build the sentence cleanly:',
        words: ['dog.', 'friendly', 'is', 'That', 'a'],
        answer: 'That is a friendly dog.',
        explanation: '"Friendly" sits directly before "dog".',
      },
      {
        id: 'pa-5',
        format: 'correct_sentence',
        context: 'Pick the sentence with proper adjective order:',
        prompt: 'Choose the right sentence:',
        options: [
          'He bought shoes new yesterday.',
          'He bought new shoes yesterday.',
          'He new bought shoes yesterday.',
          'He bought shoes yesterday new.',
        ],
        answer: 'He bought new shoes yesterday.',
        explanation: 'Place "new" right before the noun "shoes".',
      },
    ],
  },

  /* ===================== 2. SENTENCE BASICS ===================== */
  {
    id: 'sb-structure',
    courseId: 'sentence-basics',
    order: 1,
    title: 'Sentence Structure',
    subtitle: 'Master the golden Subject + Verb + Object pattern',
    level: 'Beginner',
    durationMin: 4,
    visual: 'svo',
    topicKey: 'structure',
    intro: 'English loves order! Master Subject + Verb + Object and 80% of sentences click into place.',
    ruleSummary: 'Follow the order: Subject (who) + Verb (action) + Object (what/whom).',
    scenes: [
      {
        kind: 'tiles',
        title: 'The Golden SVO Formula',
        caption: 'Say WHO first, ACTION second, WHAT third.',
        tiles: [
          { word: 'Kiran', role: 'noun', label: 'Subject' },
          { word: 'kicked', role: 'verb', label: 'Verb' },
          { word: 'the ball', role: 'noun', label: 'Object' },
        ],
      },
      {
        kind: 'tiles',
        title: 'Add Place & Time at the end',
        caption: 'Keep Place before Time for smooth natural rhythm.',
        tiles: [
          { word: 'We', role: 'pronoun', label: 'Subject' },
          { word: 'study', role: 'verb', label: 'Verb' },
          { word: 'English', role: 'noun', label: 'Object' },
          { word: 'at home', role: 'prep', label: 'Place' },
          { word: 'every day', role: 'neutral', label: 'Time' },
        ],
      },
      {
        kind: 'fix',
        title: 'Fix scrambled word order',
        caption: 'Do not push the verb to the end of the sentence.',
        wrong: 'I cricket yesterday played.',
        right: 'I played cricket yesterday.',
        changedFrom: 'cricket yesterday played',
        changedTo: 'played cricket yesterday',
        why: 'In English, the verb goes right after the subject: Subject -> Verb -> Object -> Time.',
      },
    ],
    examples: [
      { en: 'My mom cooks delicious idlis.', context: 'Home', focus: 'S + V + O' },
      { en: 'Students ask smart questions.', context: 'Class', focus: 'S + V + O' },
      { en: 'We met our coach at the park yesterday.', context: 'Place + Time', focus: 'Place before Time' },
    ],
    narrationEn:
      'English follows Subject, Verb, Object order! That means who does the action comes first, the action verb comes second, and what receives the action comes third. For example, I played cricket yesterday. Keep place before time at the end.',
    tamilExplanation:
      'தமிழில் வினைச்சொல் கடைசியில் வரும் ("நான் கிரிக்கெட் விளையாடினேன்"). ஆனால் ஆங்கிலத்தில் Subject (யார்) + Verb (செயல்) + Object (எதை) என்ற வரிசையில் வரும்: "I played cricket."',
    tamilExample: 'I played cricket yesterday. -> நான் நேற்று கிரிக்கெட் விளையாடினேன்.',
    highlights: ['Subject', 'Verb', 'Object', 'SVO'],
    wordBuilder: {
      prompt: 'Put these into clean S + V + O + Time order:',
      words: ['every', 'drinks', 'morning.', 'He', 'milk'],
      answer: 'He drinks milk every morning.',
      tip: 'Who (He) + Verb (drinks) + What (milk) + When (every morning).',
    },
    check: [
      {
        id: 'ss-1',
        format: 'mcq',
        prompt: 'What is the OBJECT in "Neha wrote a letter"?',
        options: ['Neha', 'wrote', 'a letter', 'none'],
        answer: 'a letter',
        explanation: 'Neha is the subject, wrote is the verb, and "a letter" receives the action.',
      },
      {
        id: 'ss-2',
        format: 'fill_blank',
        context: 'My father ____ coffee before work.',
        prompt: 'Add the verb in the right SVO slot:',
        options: ['drinks', 'kitchen', 'hot', 'morning'],
        answer: 'drinks',
        explanation: 'The verb comes directly after the subject "My father".',
      },
      {
        id: 'ss-3',
        format: 'spot_mistake',
        context: 'They football in the ground play.',
        prompt: 'Which part breaks English SVO order?',
        options: ['They', 'football', 'in the ground', 'play'],
        answer: 'play',
        explanation: 'Move "play" right after "They": "They play football in the ground."',
      },
      {
        id: 'ss-4',
        format: 'arrange_words',
        prompt: 'Arrange in proper English SVO order:',
        words: ['emails.', 'answered', 'manager', 'The'],
        answer: 'The manager answered emails.',
        explanation: 'Subject "The manager" + verb "answered" + object "emails".',
      },
      {
        id: 'ss-5',
        format: 'correct_sentence',
        context: 'Choose the natural English word order:',
        prompt: 'Pick the correct sentence:',
        options: [
          'I yesterday a movie watched.',
          'I watched a movie yesterday.',
          'Yesterday a movie I watched.',
          'A movie I yesterday watched.',
        ],
        answer: 'I watched a movie yesterday.',
        explanation: 'Keep S + V + O together and place "yesterday" at the end.',
      },
    ],
  },
  {
    id: 'sb-subject-predicate',
    courseId: 'sentence-basics',
    order: 2,
    title: 'Subject and Predicate',
    subtitle: 'Spot who the sentence is about and what they do',
    level: 'Beginner',
    durationMin: 4,
    visual: 'subject-predicate',
    topicKey: 'structure',
    intro: 'Every complete sentence splits cleanly into two halves: Subject and Predicate.',
    ruleSummary: 'The Subject names who/what. The Predicate tells what the subject does or is.',
    scenes: [
      {
        kind: 'tiles',
        title: 'Two halves make a whole thought',
        caption: 'Draw a line right before the main verb.',
        tiles: [
          { word: 'The happy puppy', role: 'noun', label: 'SUBJECT' },
          { word: '|', role: 'neutral', label: '' },
          { word: 'chased the butterfly', role: 'verb', label: 'PREDICATE' },
        ],
      },
      {
        kind: 'tiles',
        title: 'Spot a fragment',
        caption: 'Missing either half creates an incomplete fragment.',
        tiles: [
          { word: 'My best friend', role: 'noun', label: 'Subject only' },
          { word: '+ ran home fast', role: 'right', label: 'Add Predicate!' },
        ],
      },
      {
        kind: 'fix',
        title: 'Turn a fragment into a sentence',
        caption: 'Always include both a subject and a predicate.',
        wrong: 'Went to the bus stop.',
        right: 'Anitha went to the bus stop.',
        changedFrom: 'Went',
        changedTo: 'Anitha went',
        why: 'The original sentence was missing its subject (who went?).',
      },
    ],
    examples: [
      { en: 'The tall tree / gives cool shade.', context: 'Nature', focus: 'Subject / Predicate' },
      { en: 'Our team / practised for two hours.', context: 'Sports', focus: 'Subject / Predicate' },
      { en: 'Fresh fruit / keeps you healthy.', context: 'Health', focus: 'Subject / Predicate' },
    ],
    narrationEn:
      'Every complete sentence has two teamwork parts: the subject and the predicate. The subject tells who or what the sentence is about. The predicate starts with the verb and tells what the subject does or is. Without both halves, you only have a fragment.',
    tamilExplanation:
      'ஒரு முழு வாக்கியத்தில் 2 பகுதிகள் உள்ளன: Subject (யார்/எது பற்றி பேசுகிறோம்) மற்றும் Predicate (அவர்கள் என்ன செய்கிறார்கள்/எப்படி இருக்கிறார்கள்). இரண்டுமே இருந்தால் தான் அது முழு வாக்கியம்.',
    tamilExample: 'Anitha | went to the bus stop. (Anitha = Subject, went to the bus stop = Predicate)',
    highlights: ['Subject', 'Predicate', 'fragment'],
    wordBuilder: {
      prompt: 'Join subject and predicate neatly:',
      words: ['every', 'rises', 'sun', 'The', 'morning.'],
      answer: 'The sun rises every morning.',
      tip: '"The sun" is the subject; "rises every morning" is the predicate.',
    },
    check: [
      {
        id: 'sp-1',
        format: 'mcq',
        prompt: 'What is the SUBJECT in "The busy chef cooked dinner"?',
        options: ['The busy chef', 'cooked', 'dinner', 'cooked dinner'],
        answer: 'The busy chef',
        explanation: 'The full subject names who did the action: "The busy chef".',
      },
      {
        id: 'sp-2',
        format: 'fill_blank',
        context: '____ won the spelling contest.',
        prompt: 'Add a clear subject:',
        options: ['Deepa', 'Quickly', 'Happy', 'Under'],
        answer: 'Deepa',
        explanation: 'A noun or pronoun like "Deepa" fills the subject slot.',
      },
      {
        id: 'sp-3',
        format: 'spot_mistake',
        context: 'Which one is an incomplete fragment?',
        prompt: 'Spot the fragment:',
        options: [
          'The train arrived on time.',
          'Running across the field.',
          'I enjoy painting landscapes.',
          'Cats sleep during the afternoon.',
        ],
        answer: 'Running across the field.',
        explanation: 'It lacks a clear subject and a main helping verb.',
      },
      {
        id: 'sp-4',
        format: 'arrange_words',
        prompt: 'Combine subject + predicate:',
        words: ['bright.', 'stars', 'The', 'shine'],
        answer: 'The stars shine bright.',
        explanation: 'Subject "The stars" + predicate "shine bright".',
      },
      {
        id: 'sp-5',
        format: 'correct_sentence',
        context: 'Complete the missing subject:',
        prompt: 'Which is a complete sentence?',
        options: [
          'Likes chocolate ice cream.',
          'Very sunny and warm today.',
          'Surya likes chocolate ice cream.',
          'Because the bus was late.',
        ],
        answer: 'Surya likes chocolate ice cream.',
        explanation: 'It has both a subject (Surya) and a predicate (likes chocolate ice cream).',
      },
    ],
  },
  {
    id: 'sb-sentence-types',
    courseId: 'sentence-basics',
    order: 3,
    title: 'Types of Sentences',
    subtitle: 'Statements, questions, commands, and exclamations',
    level: 'Beginner',
    durationMin: 4,
    visual: 'sentence-types',
    topicKey: 'structure',
    intro: 'Your punctuation changes the voice and feeling of your sentence!',
    ruleSummary: 'Use . for statements/commands, ? for questions, and ! for strong feelings.',
    scenes: [
      {
        kind: 'tiles',
        title: 'Four sentence moods',
        caption: 'Match the end mark to your message.',
        tiles: [
          { word: 'Statement (.)', role: 'noun', label: 'Fact' },
          { word: 'Question (?)', role: 'modal', label: 'Ask' },
          { word: 'Command (.)', role: 'verb', label: 'Order' },
          { word: 'Exclamation (!)', role: 'adj', label: 'Wow!' },
        ],
      },
      {
        kind: 'tiles',
        title: 'Tone check',
        caption: 'The same topic changes mark based on mood.',
        tiles: [
          { word: 'It is sunny.', role: 'neutral', label: 'Info' },
          { word: 'Is it sunny?', role: 'modal', label: 'Question' },
          { word: 'What a sunny day!', role: 'right', label: 'Exclaim' },
        ],
      },
      {
        kind: 'fix',
        title: 'Match the question mark',
        caption: 'Direct questions always finish with a question mark.',
        wrong: 'Where did you buy that notebook.',
        right: 'Where did you buy that notebook?',
        changedFrom: 'notebook.',
        changedTo: 'notebook?',
        why: '"Where" asks a direct question, so end it with ?.',
      },
    ],
    examples: [
      { en: 'Please close the door gently.', context: 'Command', focus: 'Request / order' },
      { en: 'Are you coming to practice?', context: 'Question', focus: 'Ends with ?' },
      { en: 'What an amazing shot!', context: 'Exclamation', focus: 'Strong feeling' },
    ],
    narrationEn:
      'There are four types of sentences. Statements share information and end with a full stop. Questions ask something and end with a question mark. Commands give directions or polite requests. Exclamations show strong excitement and end with an exclamation mark!',
    tamilExplanation:
      'வாக்கியங்கள் 4 வகைப்படும்: Statement (செய்தி - .), Question (கேள்வி - ?), Command (கட்டளை/வேண்டுகோள் - .), Exclamation (ஆச்சரியம்/மகிழ்ச்சி - !).',
    tamilExample: 'What an amazing shot! -> என்ன ஒரு அருமையான அடி! (Exclamation)',
    highlights: ['Statement', 'Question', 'Command', 'Exclamation'],
    wordBuilder: {
      prompt: 'Build a polite command sentence:',
      words: ['seat.', 'your', 'take', 'Please'],
      answer: 'Please take your seat.',
      tip: 'Start polite requests with "Please" followed by the base verb.',
    },
    check: [
      {
        id: 'st-1',
        format: 'mcq',
        prompt: 'What type of sentence is "Open your notebook to page five."?',
        options: ['Statement', 'Question', 'Command', 'Exclamation'],
        answer: 'Command',
        explanation: 'It tells the listener to take an action.',
      },
      {
        id: 'st-2',
        format: 'fill_blank',
        context: 'How far is the railway station____',
        prompt: 'Pick the correct end mark:',
        options: ['.', '?', '!', ','],
        answer: '?',
        explanation: 'It asks for information, so use a question mark.',
      },
      {
        id: 'st-3',
        format: 'spot_mistake',
        context: 'What a brilliant idea.',
        prompt: 'What punctuation fits better?',
        options: ['Add a ?', 'Add a !', 'Remove What', 'No change'],
        answer: 'Add a !',
        explanation: 'Exclamations starting with "What a..." take an exclamation mark (!).',
      },
      {
        id: 'st-4',
        format: 'arrange_words',
        prompt: 'Build a clear question:',
        words: ['name?', 'your', 'is', 'What'],
        answer: 'What is your name?',
        explanation: 'Question word + verb + subject.',
      },
      {
        id: 'st-5',
        format: 'correct_sentence',
        context: 'Select the properly punctuated sentence:',
        prompt: 'Pick the correct option:',
        options: [
          'Do you like swimming.',
          'Do you like swimming?',
          'Do you like swimming,',
          'do you like swimming!',
        ],
        answer: 'Do you like swimming?',
        explanation: 'Yes/No questions start with a capital letter and end with ?.',
      },
    ],
  },
  {
    id: 'sb-articles',
    courseId: 'sentence-basics',
    order: 4,
    title: 'Articles',
    subtitle: 'Pick a, an, or the by SOUND, not just spelling',
    level: 'Beginner',
    durationMin: 4,
    visual: 'articles',
    topicKey: 'articles',
    intro: 'Secret trick: articles listen to the first SOUND of the next word, not the letter!',
    ruleSummary: 'Use "a" before consonant sounds, "an" before vowel sounds (a, e, i, o, u), and "the" for specific things.',
    scenes: [
      {
        kind: 'tiles',
        title: 'Listen to the sound!',
        caption: '"Hour" starts with a silent h, so it sounds like "our".',
        tiles: [
          { word: 'an', role: 'article', label: 'Vowel sound' },
          { word: 'hour', role: 'noun', label: 'Sounds: our' },
          { word: 'a', role: 'article', label: 'Consonant sound' },
          { word: 'university', role: 'noun', label: 'Sounds: yoo' },
        ],
      },
      {
        kind: 'tiles',
        title: 'First mention vs Specific',
        caption: 'First time use "a". Next time both people know which one -> "the".',
        tiles: [
          { word: 'I saw', role: 'neutral', label: '' },
          { word: 'a', role: 'article', label: 'Any cat' },
          { word: 'cat.', role: 'noun', label: '' },
          { word: 'The', role: 'article', label: 'Same cat' },
          { word: 'cat waved!', role: 'right', label: '' },
        ],
      },
      {
        kind: 'fix',
        title: 'Fix "a honest"',
        caption: '"Honest" begins with the vowel sound /o/.',
        wrong: 'He is a honest friend.',
        right: 'He is an honest friend.',
        changedFrom: 'a honest',
        changedTo: 'an honest',
        why: 'The "h" in honest is silent, so say "an honest".',
      },
    ],
    examples: [
      { en: 'She ate an apple after lunch.', context: 'Vowel sound', focus: 'an apple' },
      { en: 'Look at the moon tonight.', context: 'Only one', focus: 'the moon' },
      { en: 'He wants to buy a uniform.', context: 'Y-sound start', focus: 'a uniform' },
    ],
    narrationEn:
      'Articles are small words with a big job. Use a before a consonant sound, like a university, because it sounds like yoo. Use an before a vowel sound, like an hour or an apple. Use the when talking about one specific thing everyone knows, like the sun or the red bag.',
    tamilExplanation:
      'எழுத்தை பார்க்காதீர்கள், ஒலியை (Sound) கேளுங்கள்! உயிர் ஒலி (a, e, i, o, u sound) வந்தால் "an" (an apple, an honest man). மெய் ஒலி வந்தால் "a" (a book, a university). குறிப்பிட்ட ஒரே பொருளுக்கு "the" (the sun).',
    tamilExample: 'He is an honest friend. -> அவர் ஒரு நேர்மையான நண்பர்.',
    highlights: ['a', 'an', 'the', 'sound'],
    wordBuilder: {
      prompt: 'Choose the right order with "the":',
      words: ['sun', 'warmly.', 'The', 'shines'],
      answer: 'The sun shines warmly.',
      tip: 'There is only one sun, so always say "The sun".',
    },
    check: [
      {
        id: 'ar-1',
        format: 'mcq',
        prompt: 'Which article fits "____ orange juice"? (singular fruit: ____ orange)',
        options: ['a', 'an', 'the', 'no article'],
        answer: 'an',
        explanation: '"Orange" begins with a vowel sound, so use "an".',
      },
      {
        id: 'ar-2',
        format: 'fill_blank',
        context: 'We waited for ____ hour at the station.',
        prompt: 'Pick the article that matches the sound:',
        options: ['a', 'an', 'the', 'two'],
        answer: 'an',
        explanation: 'The "h" in "hour" is silent -> vowel sound -> "an".',
      },
      {
        id: 'ar-3',
        format: 'spot_mistake',
        context: 'My cousin studies at an university in London.',
        prompt: 'Find the article error:',
        options: ['My cousin', 'studies', 'an university', 'in London'],
        answer: 'an university',
        explanation: '"University" starts with a "yoo" consonant sound, so use "a university".',
      },
      {
        id: 'ar-4',
        format: 'arrange_words',
        prompt: 'Build the sentence:',
        words: ['umbrella.', 'an', 'carries', 'She'],
        answer: 'She carries an umbrella.',
        explanation: '"Umbrella" starts with the vowel sound /uh/, so use "an".',
      },
      {
        id: 'ar-5',
        format: 'correct_sentence',
        context: 'Talking about a unique object in the sky:',
        prompt: 'Pick the best sentence:',
        options: [
          'A moon looks bright tonight.',
          'An moon looks bright tonight.',
          'The moon looks bright tonight.',
          'Moon looks bright tonight.',
        ],
        answer: 'The moon looks bright tonight.',
        explanation: 'Use "the" for unique things like the moon, the sun, and the earth.',
      },
    ],
  },

  /* ===================== 3. TENSES TIMELINE ===================== */
  {
    id: 'ten-present',
    courseId: 'tenses',
    order: 1,
    title: 'Present Tense',
    subtitle: 'Habits, daily routines, and timeless facts',
    level: 'Intermediate',
    durationMin: 4,
    visual: 'tenses',
    topicKey: 'tenses',
    intro: 'Use Simple Present for routines you repeat and facts that stay true!',
    ruleSummary: 'I / You / We / They + base verb. He / She / It + verb + s/es.',
    scenes: [
      {
        kind: 'timeline',
        title: 'Where Present lives on the Timeline',
        caption: 'Habits happen again and again around NOW.',
        active: 'now',
        past: 'Yesterday',
        now: 'Every day: She reads',
        future: 'Tomorrow',
      },
      {
        kind: 'tiles',
        title: 'The "He / She / It" S-rule',
        caption: 'One person (third person) loves an -s on the verb!',
        tiles: [
          { word: 'He', role: 'pronoun', label: 'Singular' },
          { word: 'plays', role: 'verb', label: 'verb + s' },
          { word: 'They', role: 'pronoun', label: 'Plural' },
          { word: 'play', role: 'verb', label: 'base verb' },
        ],
      },
      {
        kind: 'fix',
        title: 'Remember the -s ending',
        caption: 'With "She", add -es to "go".',
        wrong: 'She go to school by bus.',
        right: 'She goes to school by bus.',
        changedFrom: 'go',
        changedTo: 'goes',
        why: 'He/She/It requires -s or -es in the simple present tense.',
      },
    ],
    examples: [
      { en: 'Water boils at 100 degrees.', context: 'Fact', focus: 'boils' },
      { en: 'We practise speaking every morning.', context: 'Routine', focus: 'practise' },
      { en: 'My father reads the newspaper daily.', context: 'Habit', focus: 'reads' },
    ],
    narrationEn:
      'Simple Present tense talks about daily habits and general truths. For I, you, we, and they, use the base verb: they play. For he, she, and it, add s or es: she goes to school, he reads every night.',
    tamilExplanation:
      'தினமும் நடக்கும் பழக்கங்கள் மற்றும் பொதுவான உண்மைகளுக்கு Simple Present Tense பயன்படுத்துகிறோம். He, She, It வந்தால் Verb-உடன் -s அல்லது -es சேர்க்க வேண்டும் (She goes, He plays).',
    tamilExample: 'She goes to school by bus. -> அவள் பஸ்ஸில் பள்ளிக்கு செல்கிறாள்.',
    highlights: ['Present', 'habits', 'goes', 'reads'],
    wordBuilder: {
      prompt: 'Build a daily habit sentence:',
      words: ['tea', 'drinks', 'daily.', 'My', 'uncle'],
      answer: 'My uncle drinks tea daily.',
      tip: '"My uncle" equals "He", so the verb takes -s: "drinks".',
    },
    check: [
      {
        id: 'tp-1',
        format: 'mcq',
        prompt: 'Choose the right form: "Arjun ____ to music every evening."',
        options: ['listen', 'listens', 'listening', 'listened'],
        answer: 'listens',
        explanation: 'Singular third-person subject "Arjun" takes verb + s.',
      },
      {
        id: 'tp-2',
        format: 'fill_blank',
        context: 'The sun ____ in the east.',
        prompt: 'Select the right verb:',
        options: ['rise', 'rises', 'rose', 'rising'],
        answer: 'rises',
        explanation: 'Universal facts use simple present; "the sun" takes "rises".',
      },
      {
        id: 'tp-3',
        format: 'spot_mistake',
        context: 'She walk to the park every morning.',
        prompt: 'Spot the tense error:',
        options: ['She', 'walk', 'to the park', 'every morning'],
        answer: 'walk',
        explanation: 'Change "walk" to "walks" for the subject "She".',
      },
      {
        id: 'tp-4',
        format: 'arrange_words',
        prompt: 'Arrange this daily routine:',
        words: ['week.', 'every', 'meet', 'We'],
        answer: 'We meet every week.',
        explanation: 'With "We", use the base verb "meet" (no -s).',
      },
      {
        id: 'tp-5',
        format: 'correct_sentence',
        context: 'Fix the simple present verb:',
        prompt: 'Pick the correct sentence:',
        options: [
          'They plays cricket on Sundays.',
          'They play cricket on Sundays.',
          'They playing cricket on Sundays.',
          'They does play cricket on Sundays.',
        ],
        answer: 'They play cricket on Sundays.',
        explanation: 'Plural subject "They" uses the base verb "play".',
      },
    ],
  },
  {
    id: 'ten-past',
    courseId: 'tenses',
    order: 2,
    title: 'Past Tense',
    subtitle: 'Talk clearly about finished events and stories',
    level: 'Intermediate',
    durationMin: 4,
    visual: 'tenses',
    topicKey: 'tenses',
    intro: 'Yesterday is over! Step left on the timeline to tell stories in Past Tense.',
    ruleSummary: 'Use verb + ed (walked) or irregular past forms (went, ate, saw) for finished past actions.',
    scenes: [
      {
        kind: 'timeline',
        title: 'Slide left to PAST',
        caption: 'Finished actions belong to yesterday, last week, or 2022.',
        active: 'past',
        past: 'Yesterday: I went',
        now: 'Today',
        future: 'Tomorrow',
      },
      {
        kind: 'tiles',
        title: 'Watch out for "did"!',
        caption: 'When you add "did" or "didn\'t", the main verb returns to base form.',
        tiles: [
          { word: 'She', role: 'pronoun', label: 'Subject' },
          { word: "didn't", role: 'modal', label: 'Past helper' },
          { word: 'go', role: 'verb', label: 'Base verb!' },
          { word: 'yesterday', role: 'neutral', label: 'Time' },
        ],
      },
      {
        kind: 'fix',
        title: 'Never use double past!',
        caption: 'Avoid "didn\'t went" — keep only one past marker.',
        wrong: "He didn't went to college yesterday.",
        right: "He didn't go to college yesterday.",
        changedFrom: "didn't went",
        changedTo: "didn't go",
        why: '"didn\'t" already marks the past tense, so use the base verb "go".',
      },
    ],
    examples: [
      { en: 'We visited the museum last Sunday.', context: 'Regular -ed', focus: 'visited' },
      { en: 'I bought new shoes yesterday.', context: 'Irregular', focus: 'bought' },
      { en: 'Did you finish the project?', context: 'Past question', focus: 'Did + finish' },
    ],
    narrationEn:
      'Use Simple Past for actions that already finished, like yesterday or last week. Many verbs add ed, such as visited, while irregular verbs change completely, like go becomes went. And remember: after did or didn\'t, always use the base verb!',
    tamilExplanation:
      'முடிந்து போன செயல்களுக்கு (yesterday, last week) Simple Past Tense பயன்படுத்துகிறோம். முக்கிய விதி: did அல்லது didn\'t வந்தால், அதற்குப் பின் verb-ன் முதல் வடிவம் (go, eat, see) தான் வர வேண்டும்.',
    tamilExample: "He didn't go to college yesterday. -> அவன் நேற்று கல்லூரிக்கு செல்லவில்லை.",
    highlights: ['Past', 'yesterday', "didn't go", 'went'],
    wordBuilder: {
      prompt: 'Build a clean past question:',
      words: ['you', 'enjoy', 'the', 'Did', 'match?'],
      answer: 'Did you enjoy the match?',
      tip: 'Use "Did" + subject + base verb ("enjoy").',
    },
    check: [
      {
        id: 'pa-t1',
        format: 'mcq',
        prompt: 'What is the past form of "buy"?',
        options: ['buyed', 'bought', 'buying', 'buys'],
        answer: 'bought',
        explanation: '"Buy" is irregular; its past form is "bought".',
      },
      {
        id: 'pa-t2',
        format: 'fill_blank',
        context: 'Last night we ____ a funny movie.',
        prompt: 'Fill with the past tense:',
        options: ['watch', 'watches', 'watched', 'watching'],
        answer: 'watched',
        explanation: '"Last night" signals finished past time.',
      },
      {
        id: 'pa-t3',
        format: 'spot_mistake',
        context: "I didn't ate breakfast this morning.",
        prompt: 'Spot the double-past mistake:',
        options: ['I', "didn't ate", 'breakfast', 'this morning'],
        answer: "didn't ate",
        explanation: 'After "didn\'t", use the base verb: "didn\'t eat".',
      },
      {
        id: 'pa-t4',
        format: 'arrange_words',
        prompt: 'Build the past sentence:',
        words: ['yesterday.', 'letter', 'a', 'wrote', 'She'],
        answer: 'She wrote a letter yesterday.',
        explanation: '"Wrote" is the simple past of "write".',
      },
      {
        id: 'pa-t5',
        format: 'correct_sentence',
        context: 'Pick the correct past question:',
        prompt: 'Choose the right sentence:',
        options: [
          'Did you saw the rainbow?',
          'Did you see the rainbow?',
          'Do you saw the rainbow?',
          'Did you seeing the rainbow?',
        ],
        answer: 'Did you see the rainbow?',
        explanation: '"Did" + base verb "see" is the right structure.',
      },
    ],
  },
  {
    id: 'ten-future',
    courseId: 'tenses',
    order: 3,
    title: 'Future Tense',
    subtitle: 'Plan tomorrow clearly with will and going to',
    level: 'Intermediate',
    durationMin: 4,
    visual: 'tenses',
    topicKey: 'tenses',
    intro: 'Zoom right on the timeline! Share your plans, promises, and dreams confidently.',
    ruleSummary: 'Use "will + base verb" for quick decisions/promises, and "going to + base verb" for plans.',
    scenes: [
      {
        kind: 'timeline',
        title: 'Zoom ahead to FUTURE',
        caption: 'Tomorrow, next week, and soon live on the right.',
        active: 'future',
        past: 'Yesterday',
        now: 'Now',
        future: 'Tomorrow: I will speak',
      },
      {
        kind: 'tiles',
        title: 'Keep the base verb after "will"',
        caption: 'Never add -s, -ed, or -ing directly after "will".',
        tiles: [
          { word: 'She', role: 'pronoun', label: 'Subject' },
          { word: 'will', role: 'modal', label: 'Future' },
          { word: 'join', role: 'verb', label: 'Base verb' },
          { word: 'tomorrow', role: 'neutral', label: 'Time' },
        ],
      },
      {
        kind: 'fix',
        title: 'Fix "will goes"',
        caption: 'After "will", always drop the -s.',
        wrong: 'He will calls you tonight.',
        right: 'He will call you tonight.',
        changedFrom: 'will calls',
        changedTo: 'will call',
        why: 'Helping verb "will" is always followed by the base verb.',
      },
    ],
    examples: [
      { en: 'I will help you carry those books.', context: 'Quick offer', focus: 'will help' },
      { en: 'We are going to visit Ooty next week.', context: 'Planned trip', focus: 'going to visit' },
      { en: 'Will you join the call at five?', context: 'Question', focus: 'Will + join' },
    ],
    narrationEn:
      'Step into the future with will and going to! Use will for promises and quick decisions, like I will help you. Use going to for plans you already decided, like we are going to visit Ooty. Always use the base verb right after will.',
    tamilExplanation:
      'எதிர்கால செயல்களுக்கு "will" அல்லது "going to" பயன்படுத்துகிறோம். உடனடி முடிவு மற்றும் வாக்குறுதிகளுக்கு "will" (I will call you). முன்பே திட்டமிட்ட விஷயங்களுக்கு "going to". will-க்கு பின் எப்போதும் base verb தான் வர வேண்டும்.',
    tamilExample: 'He will call you tonight. -> அவர் இன்று இரவு உங்களை அழைப்பார்.',
    highlights: ['will', 'going to', 'base verb', 'tomorrow'],
    wordBuilder: {
      prompt: 'Build a confident future sentence:',
      words: ['start', 'soon.', 'will', 'The', 'program'],
      answer: 'The program will start soon.',
      tip: 'Subject + "will" + base verb ("start") + time.',
    },
    check: [
      {
        id: 'tf-1',
        format: 'mcq',
        prompt: 'Complete: "I promise I ____ hard for the test."',
        options: ['will study', 'will studied', 'will studying', 'will studies'],
        answer: 'will study',
        explanation: 'Always use "will" + base verb.',
      },
      {
        id: 'tf-2',
        format: 'fill_blank',
        context: 'We ____ going to celebrate Diwali together.',
        prompt: 'Pick the missing helper:',
        options: ['am', 'is', 'are', 'will'],
        answer: 'are',
        explanation: 'Use "are going to" with the plural subject "We".',
      },
      {
        id: 'tf-3',
        format: 'spot_mistake',
        context: 'Tomorrow my cousin will arrives by morning train.',
        prompt: 'Spot the error after "will":',
        options: ['Tomorrow', 'my cousin', 'will arrives', 'by morning train'],
        answer: 'will arrives',
        explanation: 'Drop the -s: write "will arrive".',
      },
      {
        id: 'tf-4',
        format: 'arrange_words',
        prompt: 'Put this future plan in order:',
        words: ['soon.', 'to', 'going', 'I', 'am', 'leave'],
        answer: 'I am going to leave soon.',
        explanation: 'Subject + am going to + base verb.',
      },
      {
        id: 'tf-5',
        format: 'correct_sentence',
        context: 'Choose the right future tense sentence:',
        prompt: 'Pick the correct option:',
        options: [
          'They will finishes the game early.',
          'They will finish the game early.',
          'They going finish the game early.',
          'They will finished the game early.',
        ],
        answer: 'They will finish the game early.',
        explanation: '"Will" + base verb "finish" is correct.',
      },
    ],
  },
  {
    id: 'ten-perfect-continuous',
    courseId: 'tenses',
    order: 4,
    title: 'Perfect and Continuous',
    subtitle: 'Show actions happening now or finished with a link to now',
    level: 'Intermediate',
    durationMin: 5,
    visual: 'tenses',
    topicKey: 'tenses',
    intro: 'Want to sound extra fluent? Continuous shows ongoing action; Perfect links past to now!',
    ruleSummary: 'Continuous: am/is/are + verb-ing. Perfect: have/has + past participle (done, seen, finished).',
    scenes: [
      {
        kind: 'timeline',
        title: 'Ongoing vs Completed-to-Now',
        caption: 'Continuous stretches across NOW; Perfect connects past result to NOW.',
        active: 'continuous',
        past: 'Have finished',
        now: 'Am learning right now',
        future: 'Soon',
      },
      {
        kind: 'tiles',
        title: 'Present Perfect Formula',
        caption: 'Pair have/has with the 3rd form of the verb.',
        tiles: [
          { word: 'I', role: 'pronoun', label: 'Subject' },
          { word: 'have', role: 'modal', label: 'Helper' },
          { word: 'finished', role: 'verb', label: 'V3 form' },
          { word: 'my work', role: 'noun', label: 'Result' },
        ],
      },
      {
        kind: 'fix',
        title: 'Use "for" with duration',
        caption: 'Use "for" for length of time, "since" for the starting point.',
        wrong: 'I have lived here since five years.',
        right: 'I have lived here for five years.',
        changedFrom: 'since five years',
        changedTo: 'for five years',
        why: 'Five years is a duration (how long), so use "for".',
      },
    ],
    examples: [
      { en: 'She is reading right now.', context: 'Right now', focus: 'is reading' },
      { en: 'They have won three matches.', context: 'Result so far', focus: 'have won' },
      { en: 'I have studied English since 2022.', context: 'Start point', focus: 'since 2022' },
    ],
    narrationEn:
      'Use Present Continuous with am, is, or are plus i-n-g for actions happening right now, like she is reading. Use Present Perfect with have or has plus the third verb form for finished actions connected to now, like I have finished my work. Remember: for takes a duration, and since takes a starting point!',
    tamilExplanation:
      'இப்போது நடந்து கொண்டிருக்கும் செயலுக்கு am/is/are + verb-ing (She is reading). முடிந்து இப்போதைய விளைவுடன் தொடர்புடைய செயலுக்கு have/has + V3 (I have finished). கால அளவிற்கு "for" (for 5 years), ஆரம்ப நேரத்திற்கு "since" (since 2022).',
    tamilExample: 'I have lived here for five years. -> நான் ஐந்து ஆண்டுகளாக இங்கே வசிக்கிறேன்.',
    highlights: ['is reading', 'have finished', 'for', 'since'],
    wordBuilder: {
      prompt: 'Build a Present Continuous sentence:',
      words: ['preparing', 'is', 'her', 'Anu', 'speech.'],
      answer: 'Anu is preparing her speech.',
      tip: 'Use "is" + verb-ing ("preparing") for an action happening now.',
    },
    check: [
      {
        id: 'tpc-1',
        format: 'mcq',
        prompt: 'Which shows an action happening RIGHT NOW?',
        options: [
          'He writes notes.',
          'He wrote notes.',
          'He is writing notes.',
          'He will write notes.',
        ],
        answer: 'He is writing notes.',
        explanation: 'is + verb-ing shows ongoing present action.',
      },
      {
        id: 'tpc-2',
        format: 'fill_blank',
        context: 'I have known him ____ 2020.',
        prompt: 'Pick "for" or "since":',
        options: ['for', 'since', 'from', 'at'],
        answer: 'since',
        explanation: '2020 is a starting point in time, so use "since".',
      },
      {
        id: 'tpc-3',
        format: 'spot_mistake',
        context: 'She has went to the office already.',
        prompt: 'Which verb form is wrong?',
        options: ['She', 'has went', 'to the office', 'already'],
        answer: 'has went',
        explanation: 'Use the past participle (V3) after "has": "has gone".',
      },
      {
        id: 'tpc-4',
        format: 'arrange_words',
        prompt: 'Build a Present Perfect sentence:',
        words: ['lunch.', 'eaten', 'have', 'We'],
        answer: 'We have eaten lunch.',
        explanation: '"We" + "have" + V3 ("eaten").',
      },
      {
        id: 'tpc-5',
        format: 'correct_sentence',
        context: 'Talking about a 3-hour duration:',
        prompt: 'Choose the right sentence:',
        options: [
          'It has rained since three hours.',
          'It has rained for three hours.',
          'It have rained for three hours.',
          'It is rained for three hours.',
        ],
        answer: 'It has rained for three hours.',
        explanation: 'Singular "It" takes "has", and duration "three hours" takes "for".',
      },
    ],
  },

  /* ===================== 4. TRICKY GRAMMAR ===================== */
  {
    id: 'tri-prepositions',
    courseId: 'tricky',
    order: 1,
    title: 'Prepositions',
    subtitle: 'Nail in, on, at, under, and between effortlessly',
    level: 'Intermediate',
    durationMin: 4,
    visual: 'prepositions',
    topicKey: 'prepositions',
    intro: 'Small words like in, on, and at tell us exact time and place!',
    ruleSummary: 'Time pyramid: IN (months/years) -> ON (days/dates) -> AT (exact clock time).',
    scenes: [
      {
        kind: 'tiles',
        title: 'The IN / ON / AT Time Trick',
        caption: 'Big time = IN, medium = ON, exact clock time = AT.',
        tiles: [
          { word: 'IN July', role: 'prep', label: 'Month / Year' },
          { word: 'ON Monday', role: 'prep', label: 'Day / Date' },
          { word: 'AT 7 AM', role: 'prep', label: 'Exact Time' },
        ],
      },
      {
        kind: 'tiles',
        title: 'Place clues',
        caption: 'IN inside a box, ON a surface, AT a specific point.',
        tiles: [
          { word: 'The cat is', role: 'neutral', label: '' },
          { word: 'under', role: 'prep', label: 'Below' },
          { word: 'the table', role: 'noun', label: 'Place' },
        ],
      },
      {
        kind: 'fix',
        title: 'Fix time preposition',
        caption: 'Days of the week always take "on".',
        wrong: 'Our exam is in Friday.',
        right: 'Our exam is on Friday.',
        changedFrom: 'in Friday',
        changedTo: 'on Friday',
        why: 'Use "on" with specific days and dates.',
      },
    ],
    examples: [
      { en: 'The meeting starts at 9:30 AM.', context: 'Clock time', focus: 'at' },
      { en: 'My birthday is in October.', context: 'Month', focus: 'in' },
      { en: 'The keys are on the desk.', context: 'Surface', focus: 'on' },
    ],
    narrationEn:
      'Think of in, on, and at like a triangle! In is for big periods like months and years: in October. On is for specific days and dates: on Monday. At is for exact clock times: at seven A.M. For places, in means inside, on means on top of a surface, and at means a specific point.',
    tamilExplanation:
      'IN (மாதம், வருடம் - in October), ON (நாள், தேதி - on Friday), AT (சரியான நேரம் - at 7 AM). இடத்தைப் பொறுத்தவரை IN (உள்ளே), ON (மேலே), AT (குறிப்பிட்ட இடம்).',
    tamilExample: 'Our exam is on Friday. -> எங்கள் தேர்வு வெள்ளிக்கிழமை நடக்கிறது.',
    highlights: ['in', 'on', 'at', 'under'],
    wordBuilder: {
      prompt: 'Place the preposition correctly:',
      words: ['morning.', 'meet', 'We', 'the', 'in', 'will'],
      answer: 'We will meet in the morning.',
      tip: 'Say "in the morning", "in the afternoon", and "at night".',
    },
    check: [
      {
        id: 'pr-1',
        format: 'mcq',
        prompt: 'Which preposition fits: "The bus arrives ____ 6:15 PM"?',
        options: ['in', 'on', 'at', 'by from'],
        answer: 'at',
        explanation: 'Exact clock times always use "at".',
      },
      {
        id: 'pr-2',
        format: 'fill_blank',
        context: 'We visited Ooty ____ May.',
        prompt: 'Choose the month preposition:',
        options: ['at', 'on', 'in', 'to'],
        answer: 'in',
        explanation: 'Months and years take "in".',
      },
      {
        id: 'pr-3',
        format: 'spot_mistake',
        context: 'I have a dentist visit in Monday morning.',
        prompt: 'Find the wrong preposition:',
        options: ['I have', 'a dentist visit', 'in Monday', 'morning'],
        answer: 'in Monday',
        explanation: 'Specific days take "on": "on Monday morning".',
      },
      {
        id: 'pr-4',
        format: 'arrange_words',
        prompt: 'Build this place sentence:',
        words: ['desk.', 'is', 'on', 'pen', 'the', 'The'],
        answer: 'The pen is on the desk.',
        explanation: 'Use "on" when something rests on a surface.',
      },
      {
        id: 'pr-5',
        format: 'correct_sentence',
        context: 'Pick the sentence with exact time prepositions:',
        prompt: 'Choose the right option:',
        options: [
          'School begins in 8 AM on Monday.',
          'School begins at 8 AM on Monday.',
          'School begins on 8 AM at Monday.',
          'School begins at 8 AM in Monday.',
        ],
        answer: 'School begins at 8 AM on Monday.',
        explanation: '"at" for clock time (8 AM), "on" for day (Monday).',
      },
    ],
  },
  {
    id: 'tri-conjunctions',
    courseId: 'tricky',
    order: 2,
    title: 'Conjunctions',
    subtitle: 'Glue ideas with and, but, because, so, although',
    level: 'Intermediate',
    durationMin: 4,
    visual: 'conjunctions',
    topicKey: 'conjunctions',
    intro: 'Conjunctions are bridges! They join short sentences into smooth fluent thoughts.',
    ruleSummary: 'and = add, but = contrast, because = reason, so = result.',
    scenes: [
      {
        kind: 'tiles',
        title: 'Choose the right bridge word',
        caption: 'Different relationships need different joining words.',
        tiles: [
          { word: 'and (add)', role: 'conj', label: '+' },
          { word: 'but (contrast)', role: 'conj', label: '↔' },
          { word: 'because (why)', role: 'conj', label: '←' },
          { word: 'so (result)', role: 'conj', label: '→' },
        ],
      },
      {
        kind: 'tiles',
        title: 'Cause and Effect',
        caption: 'Notice "because" gives the reason; "so" gives the outcome.',
        tiles: [
          { word: 'It rained', role: 'neutral', label: 'Cause' },
          { word: 'so', role: 'conj', label: 'Bridge' },
          { word: 'we stayed inside', role: 'right', label: 'Result' },
        ],
      },
      {
        kind: 'fix',
        title: 'Never double up "Although ... but"',
        caption: 'Use EITHER "Although" OR "but" — never both together!',
        wrong: 'Although it was late, but he finished the work.',
        right: 'Although it was late, he finished the work.',
        changedFrom: ', but he',
        changedTo: ', he',
        why: '"Although" already shows contrast, so remove "but".',
      },
    ],
    examples: [
      { en: 'I like tea and coffee.', context: 'Adding', focus: 'and' },
      { en: 'She was tired, but she smiled.', context: 'Contrast', focus: 'but' },
      { en: 'He ran fast because he was late.', context: 'Reason', focus: 'because' },
    ],
    narrationEn:
      'Conjunctions act like bridges between ideas. Use and to add information, but to show a surprise or contrast, because to give a reason, and so to show the result. And remember this big tip: never use although and but in the same sentence!',
    tamilExplanation:
      'Conjunctions இரு வாக்கியங்களை இணைக்கும் பாலம் போன்றவை: and (மற்றும்), but (ஆனால்), because (ஏனென்றால்), so (அதனால்). முக்கிய குறிப்பு: Although வந்தால் அதே வாக்கியத்தில் but வரக்கூடாது.',
    tamilExample: 'Although it was late, he finished the work. -> தாமதமானாலும் அவர் வேலையை முடித்தார்.',
    highlights: ['and', 'but', 'because', 'so'],
    wordBuilder: {
      prompt: 'Join cause and result clearly:',
      words: ['studied,', 'so', 'I', 'passed.', 'I'],
      answer: 'I studied, so I passed.',
      tip: 'Put the cause first, then ", so", then the result.',
    },
    check: [
      {
        id: 'cj-1',
        format: 'mcq',
        prompt: 'Complete: "She carried an umbrella ____ it was raining."',
        options: ['and', 'but', 'because', 'so'],
        answer: 'because',
        explanation: 'The second part gives the reason why.',
      },
      {
        id: 'cj-2',
        format: 'fill_blank',
        context: 'I wanted to play, ____ it started raining.',
        prompt: 'Pick the contrast bridge:',
        options: ['and', 'but', 'because', 'so'],
        answer: 'but',
        explanation: 'Use "but" to connect two contrasting ideas.',
      },
      {
        id: 'cj-3',
        format: 'spot_mistake',
        context: 'Although she was nervous, but she spoke clearly.',
        prompt: 'What should be removed?',
        options: ['Although', 'was', 'but', 'clearly'],
        answer: 'but',
        explanation: 'Never pair "Although" and "but" in the same sentence.',
      },
      {
        id: 'cj-4',
        format: 'arrange_words',
        prompt: 'Join these ideas:',
        words: ['tired', 'so', 'rested.', 'was', 'He', 'he'],
        answer: 'He was tired so he rested.',
        explanation: '"So" links the cause (tired) to the result (rested).',
      },
      {
        id: 'cj-5',
        format: 'correct_sentence',
        context: 'Pick the clean contrast sentence:',
        prompt: 'Choose the right option:',
        options: [
          'Although it rained, but we played.',
          'Although it rained, we played.',
          'It rained although, but we played.',
          'Because it rained, but we played.',
        ],
        answer: 'Although it rained, we played.',
        explanation: 'One contrast word ("Although") is enough.',
      },
    ],
  },
  {
    id: 'tri-modals',
    courseId: 'tricky',
    order: 3,
    title: 'Modals',
    subtitle: 'Can, Could, Should, Must, and May for polite clarity',
    level: 'Intermediate',
    durationMin: 4,
    visual: 'modals',
    topicKey: 'modals',
    intro: 'Modal verbs add politeness, advice, ability, and rules to your speech!',
    ruleSummary: 'Use modal + base verb (never add "to", -s, or -ed right after a modal).',
    scenes: [
      {
        kind: 'tiles',
        title: 'Pick the right attitude',
        caption: 'Different modals send different tones.',
        tiles: [
          { word: 'can (ability)', role: 'modal', label: 'Skill' },
          { word: 'could (polite)', role: 'modal', label: 'Request' },
          { word: 'should (advice)', role: 'modal', label: 'Tip' },
          { word: 'must (rule)', role: 'modal', label: 'Duty' },
        ],
      },
      {
        kind: 'tiles',
        title: 'Always base verb after a modal',
        caption: 'No "to" and no "-s" after can/should/must.',
        tiles: [
          { word: 'You', role: 'pronoun', label: 'Subject' },
          { word: 'should', role: 'modal', label: 'Modal' },
          { word: 'practise', role: 'verb', label: 'Base verb' },
          { word: 'daily', role: 'neutral', label: '' },
        ],
      },
      {
        kind: 'fix',
        title: 'Drop the extra "to"',
        caption: 'Say "You must follow", not "You must to follow".',
        wrong: 'Students must to wear ID cards.',
        right: 'Students must wear ID cards.',
        changedFrom: 'must to wear',
        changedTo: 'must wear',
        why: 'Modals connect directly to the base verb with no "to".',
      },
    ],
    examples: [
      { en: 'I can swim well.', context: 'Ability', focus: 'can swim' },
      { en: 'Could you repeat that slowly?', context: 'Polite request', focus: 'Could you' },
      { en: 'You should sleep eight hours.', context: 'Friendly advice', focus: 'should sleep' },
    ],
    narrationEn:
      'Modals help you sound polite and natural. Use can for ability, could for polite requests, should for helpful advice, and must for strong rules. Always put the base verb straight after a modal — never add to, s, or e-d.',
    tamilExplanation:
      'Can (திறமை), Could (மரியாதையாக கேட்பது), Should (அறிவுரை), Must (கட்டாயம்). Modal-க்குப் பிறகு "to" அல்லது "-s" போடாமல் நேரடியாக base verb பயன்படுத்த வேண்டும்.',
    tamilExample: 'Could you repeat that slowly? -> தயவுசெய்து அதை மெதுவாக மீண்டும் சொல்ல முடியுமா?',
    highlights: ['can', 'could', 'should', 'must'],
    wordBuilder: {
      prompt: 'Build a polite request with "Could":',
      words: ['me?', 'Could', 'help', 'you'],
      answer: 'Could you help me?',
      tip: '"Could you..." is the friendliest polite request starter.',
    },
    check: [
      {
        id: 'md-1',
        format: 'mcq',
        prompt: 'Which sentence gives friendly advice?',
        options: [
          'You should drink more water.',
          'You can jump high.',
          'May I sit here?',
          'It might rain.',
        ],
        answer: 'You should drink more water.',
        explanation: '"Should" is used for advice and helpful suggestions.',
      },
      {
        id: 'md-2',
        format: 'fill_blank',
        context: '____ you please open the window?',
        prompt: 'Pick the politest modal:',
        options: ['Must', 'Could', 'Should', 'Did'],
        answer: 'Could',
        explanation: '"Could you please..." is polite and respectful.',
      },
      {
        id: 'md-3',
        format: 'spot_mistake',
        context: 'She can to speak three languages fluently.',
        prompt: 'Remove the extra word:',
        options: ['She', 'can to', 'speak', 'fluently'],
        answer: 'can to',
        explanation: 'Never put "to" after a modal: say "can speak".',
      },
      {
        id: 'md-4',
        format: 'arrange_words',
        prompt: 'Make a safety rule:',
        words: ['helmets.', 'must', 'wear', 'Riders'],
        answer: 'Riders must wear helmets.',
        explanation: 'Subject + modal "must" + base verb "wear".',
      },
      {
        id: 'md-5',
        format: 'correct_sentence',
        context: 'Choose the right modal form:',
        prompt: 'Pick the correct sentence:',
        options: [
          'He should studies tonight.',
          'He should to study tonight.',
          'He should study tonight.',
          'He should studying tonight.',
        ],
        answer: 'He should study tonight.',
        explanation: 'Always follow a modal with the base verb.',
      },
    ],
  },
  {
    id: 'tri-active-passive',
    courseId: 'tricky',
    order: 4,
    title: 'Active and Passive Voice',
    subtitle: 'Flip the spotlight between the doer and the receiver',
    level: 'Advanced',
    durationMin: 5,
    visual: 'active-passive',
    topicKey: 'structure',
    intro: 'Active highlights who did it. Passive highlights what happened to the thing!',
    ruleSummary: 'Passive = Object + be (is/are/was/were) + past participle (V3) + (by doer).',
    scenes: [
      {
        kind: 'tiles',
        title: 'Active Voice (Doer leads)',
        caption: 'Use Active for clear, energetic everyday speaking.',
        tiles: [
          { word: 'The chef', role: 'noun', label: 'Doer' },
          { word: 'cooked', role: 'verb', label: 'Action' },
          { word: 'the meal', role: 'noun', label: 'Receiver' },
        ],
      },
      {
        kind: 'tiles',
        title: 'Passive Voice (Receiver leads)',
        caption: 'Flip the object to the front and add was/is + V3.',
        tiles: [
          { word: 'The meal', role: 'noun', label: 'Receiver' },
          { word: 'was cooked', role: 'verb', label: 'be + V3' },
          { word: 'by the chef', role: 'prep', label: 'Optional doer' },
        ],
      },
      {
        kind: 'fix',
        title: 'Use the V3 verb form in Passive',
        caption: 'Passive always needs the past participle (written, built, made).',
        wrong: 'The song was sing by Priya.',
        right: 'The song was sung by Priya.',
        changedFrom: 'was sing',
        changedTo: 'was sung',
        why: 'Passive voice requires be + V3 ("sung"), not the base verb.',
      },
    ],
    examples: [
      { en: 'The letter was delivered today.', context: 'Result focus', focus: 'was delivered' },
      { en: 'English is spoken worldwide.', context: 'General fact', focus: 'is spoken' },
      { en: 'Our team won the trophy.', context: 'Strong active', focus: 'won' },
    ],
    narrationEn:
      'In active voice, the doer leads the sentence: the chef cooked the meal. In passive voice, the receiver moves to the front: the meal was cooked by the chef. Notice the formula: be verb plus the third form of the verb, like was sung or is spoken.',
    tamilExplanation:
      'Active Voice-ல் செயலை செய்தவர் முதலில் வருவார் (The chef cooked the meal). Passive Voice-ல் செயல் பட்ட பொருள் முதலில் வரும் (The meal was cooked by the chef). Passive-ல் எப்போதும் is/was + V3 வர வேண்டும்.',
    tamilExample: 'The song was sung by Priya. -> அந்தப் பாடல் பிரியாவால் பாடப்பட்டது.',
    highlights: ['Active', 'Passive', 'was cooked', 'V3'],
    wordBuilder: {
      prompt: 'Build a clean Passive Voice sentence:',
      words: ['cleaned', 'The', 'was', 'daily.', 'room'],
      answer: 'The room was cleaned daily.',
      tip: 'Object ("The room") + "was" + V3 ("cleaned").',
    },
    check: [
      {
        id: 'ap-1',
        format: 'mcq',
        prompt: 'Which sentence is in PASSIVE voice?',
        options: [
          'Ravi kicked the ball.',
          'The ball was kicked by Ravi.',
          'Ravi is kicking fast.',
          'Ravi kicks every day.',
        ],
        answer: 'The ball was kicked by Ravi.',
        explanation: 'The receiver ("The ball") is the subject, with "was kicked".',
      },
      {
        id: 'ap-2',
        format: 'fill_blank',
        context: 'These toys are ____ in Chennai.',
        prompt: 'Pick the V3 form:',
        options: ['make', 'makes', 'making', 'made'],
        answer: 'made',
        explanation: 'Passive needs "are" + V3 ("made").',
      },
      {
        id: 'ap-3',
        format: 'spot_mistake',
        context: 'The window was broke by the storm.',
        prompt: 'Fix the V3 error:',
        options: ['The window', 'was broke', 'by the', 'storm'],
        answer: 'was broke',
        explanation: 'Use the V3 form "broken": "was broken".',
      },
      {
        id: 'ap-4',
        format: 'arrange_words',
        prompt: 'Arrange this passive sentence:',
        words: ['by', 'written', 'was', 'book', 'The', 'her.'],
        answer: 'The book was written by her.',
        explanation: 'Receiver + was + V3 ("written") + by her.',
      },
      {
        id: 'ap-5',
        format: 'correct_sentence',
        context: 'Turn "Students read these books" into Passive:',
        prompt: 'Choose the right passive sentence:',
        options: [
          'These books is read by students.',
          'These books are read by students.',
          'These books was read by students.',
          'These books reading by students.',
        ],
        answer: 'These books are read by students.',
        explanation: 'Plural "These books" takes "are" + V3 ("read").',
      },
    ],
  },

  /* ===================== 5. SPEAKING SKILLS ===================== */
  {
    id: 'spk-everyday',
    courseId: 'speaking',
    order: 1,
    title: 'Everyday Conversations',
    subtitle: 'Natural greetings, small talk, and polite responses',
    level: 'Intermediate',
    durationMin: 4,
    visual: 'conversation',
    topicKey: 'word choice',
    intro: 'Real English feels warm and simple — skip stiff textbook lines!',
    ruleSummary: 'Keep greetings warm, add one follow-up detail, and end politely.',
    scenes: [
      {
        kind: 'tiles',
        title: 'Build a friendly reply',
        caption: 'Greeting + Quick Feeling + Ask Back = Great Conversation!',
        tiles: [
          { word: "I'm doing great,", role: 'right', label: 'Feeling' },
          { word: 'thanks!', role: 'noun', label: 'Polite' },
          { word: 'How about you?', role: 'modal', label: 'Ask back' },
        ],
      },
      {
        kind: 'tiles',
        title: 'Polite magic words',
        caption: 'Swap blunt commands for warm everyday lines.',
        tiles: [
          { word: 'Excuse me,', role: 'article', label: 'Start' },
          { word: 'could you help me?', role: 'right', label: 'Polite' },
        ],
      },
      {
        kind: 'fix',
        title: 'Sound natural, not robotic',
        caption: 'Use clear, polite phrasing when thanking someone.',
        wrong: 'You send me notes now.',
        right: 'Could you please send me the notes?',
        changedFrom: 'You send me',
        changedTo: 'Could you please send me',
        why: 'Adding "Could you please" keeps requests warm and respectful.',
      },
    ],
    examples: [
      { en: 'Long time no see! How have you been?', context: 'Friend', focus: 'Warm opener' },
      { en: 'That sounds great. Count me in!', context: 'Agreeing', focus: 'Natural reply' },
      { en: 'No worries, take your time.', context: 'Reassuring', focus: 'Kind tone' },
    ],
    narrationEn:
      'Everyday English is warm and friendly. When someone asks how you are, do not just stop at fine. Say I am doing great, thanks! How about you? Asking a question back keeps the conversation flowing smoothly.',
    tamilExplanation:
      'தினசரி ஆங்கில உரையாடலில் வெறும் "Fine" என்று நிறுத்தாமல் "I am doing great, thanks! How about you?" என்று திரும்ப கேள்வி கேட்டால் பேச்சு இயல்பாக தொடரும்.',
    tamilExample: 'No worries, take your time. -> பரவாயில்லை, நிதானமாக செய்யுங்கள்.',
    highlights: ['How about you?', 'Excuse me', 'No worries'],
    wordBuilder: {
      prompt: 'Build a warm reply to "How are you?":',
      words: ['How', 'great!', 'about', "I'm", 'doing', 'you?'],
      answer: "I'm doing great! How about you?",
      tip: 'Share how you feel, then pass the turn back.',
    },
    check: [
      {
        id: 'se-1',
        format: 'mcq',
        prompt: 'Best natural reply to "Thank you so much for helping!"?',
        options: ['Go away.', "You're welcome! Happy to help.", 'Okay bye.', 'Yes I did.'],
        answer: "You're welcome! Happy to help.",
        explanation: 'Warm, appreciative closing keeps conversations friendly.',
      },
      {
        id: 'se-2',
        format: 'fill_blank',
        context: '____ me, could you tell me where the library is?',
        prompt: 'Choose the polite opener:',
        options: ['Listen', 'Hey you', 'Excuse', 'Stop'],
        answer: 'Excuse',
        explanation: '"Excuse me" is the standard polite way to get attention.',
      },
      {
        id: 'se-3',
        format: 'spot_mistake',
        context: 'Give me water fast.',
        prompt: 'How do you make this polite?',
        options: [
          'Water now please.',
          'Could I please have some water?',
          'Bring water to me.',
          'You give water.',
        ],
        answer: 'Could I please have some water?',
        explanation: '"Could I please..." turns a blunt order into a polite request.',
      },
      {
        id: 'se-4',
        format: 'arrange_words',
        prompt: 'Build a reassuring phrase:',
        words: ['time.', 'your', 'take', 'worries,', 'No'],
        answer: 'No worries, take your time.',
        explanation: 'A kind, natural phrase used daily.',
      },
      {
        id: 'se-5',
        format: 'correct_sentence',
        context: 'Pick the best way to join a conversation:',
        prompt: 'Select the natural line:',
        options: [
          'I am fine. Stop.',
          "I'm doing well, thanks! How is your day going?",
          'Fine only.',
          'Day is okay nothing.',
        ],
        answer: "I'm doing well, thanks! How is your day going?",
        explanation: 'Adding a follow-up question keeps the chat alive.',
      },
    ],
  },
  {
    id: 'spk-questions',
    courseId: 'speaking',
    order: 2,
    title: 'Asking Questions',
    subtitle: 'Flip helper + subject to ask crisp questions',
    level: 'Intermediate',
    durationMin: 4,
    visual: 'questions',
    topicKey: 'structure',
    intro: 'One flip turns any statement into a crystal-clear English question!',
    ruleSummary: 'WH-word + helper (do/does/did/is/are/will) + Subject + main verb.',
    scenes: [
      {
        kind: 'tiles',
        title: 'The Magic Question Flip',
        caption: 'Place the helper verb right before the subject.',
        tiles: [
          { word: 'Where', role: 'modal', label: 'WH' },
          { word: 'do', role: 'verb', label: 'Helper' },
          { word: 'you', role: 'pronoun', label: 'Subject' },
          { word: 'live?', role: 'verb', label: 'Base verb' },
        ],
      },
      {
        kind: 'tiles',
        title: 'Do vs Does',
        caption: 'I/You/We/They -> do. He/She/It -> does (no -s on main verb!).',
        tiles: [
          { word: 'Does', role: 'modal', label: 'Singular' },
          { word: 'she', role: 'pronoun', label: 'Subject' },
          { word: 'like', role: 'verb', label: 'No -s!' },
          { word: 'music?', role: 'noun', label: '' },
        ],
      },
      {
        kind: 'fix',
        title: 'Put the helper before the subject',
        caption: 'Say "Where are you going?", not "Where you are going?".',
        wrong: 'Where you are going now?',
        right: 'Where are you going now?',
        changedFrom: 'you are',
        changedTo: 'are you',
        why: 'Direct questions flip the helping verb ("are") ahead of the subject ("you").',
      },
    ],
    examples: [
      { en: 'What time does the bus leave?', context: 'Schedule', focus: 'does + leave' },
      { en: 'Are you ready for the presentation?', context: 'Yes/No', focus: 'Are you' },
      { en: 'Why did you choose this course?', context: 'Reason', focus: 'did + choose' },
    ],
    narrationEn:
      'To ask sharp questions in English, put the helper verb before the subject! Say where are you going, not where you are going. And remember: use do with I, you, we, and they, and use does with he, she, and it.',
    tamilExplanation:
      'நேரடி கேள்வி கேட்கும் போது helper verb (do, does, did, is, are) முதலில், Subject அடுத்து வர வேண்டும். "Where you are going?" தவறு -> "Where are you going?" சரி!',
    tamilExample: 'Where are you going now? -> நீங்கள் இப்போது எங்கே செல்கிறீர்கள்?',
    highlights: ['do', 'does', 'are you', 'helper'],
    wordBuilder: {
      prompt: 'Flip these into a natural question:',
      words: ['live?', 'does', 'he', 'Where'],
      answer: 'Where does he live?',
      tip: 'WH-word + helper ("does") + subject ("he") + base verb ("live").',
    },
    check: [
      {
        id: 'sq-1',
        format: 'mcq',
        prompt: 'Pick the correct question:',
        options: [
          'What you are doing?',
          'What are you doing?',
          'What doing you are?',
          'Are what you doing?',
        ],
        answer: 'What are you doing?',
        explanation: 'Place "are" before "you" in direct questions.',
      },
      {
        id: 'sq-2',
        format: 'fill_blank',
        context: '____ your brother play badminton?',
        prompt: 'Pick the right helper:',
        options: ['Do', 'Does', 'Is', 'Are'],
        answer: 'Does',
        explanation: '"Your brother" is singular (he), so use "Does".',
      },
      {
        id: 'sq-3',
        format: 'spot_mistake',
        context: 'Does she likes reading novels?',
        prompt: 'Find the extra letter:',
        options: ['Does', 'she', 'likes', 'novels'],
        answer: 'likes',
        explanation: 'After "Does", drop the -s: write "like".',
      },
      {
        id: 'sq-4',
        format: 'arrange_words',
        prompt: 'Build this polite question:',
        words: ['start?', 'the', 'does', 'When', 'class'],
        answer: 'When does the class start?',
        explanation: 'WH + does + subject + base verb.',
      },
      {
        id: 'sq-5',
        format: 'correct_sentence',
        context: 'Fix the word order:',
        prompt: 'Select the right question:',
        options: [
          'Where did you went yesterday?',
          'Where you went yesterday?',
          'Where did you go yesterday?',
          'Where went you yesterday?',
        ],
        answer: 'Where did you go yesterday?',
        explanation: 'Use "did" + subject + base verb ("go").',
      },
    ],
  },
  {
    id: 'spk-intro',
    courseId: 'speaking',
    order: 3,
    title: 'Introducing Yourself',
    subtitle: 'Say who you are clearly in 3 confident sentences',
    level: 'Intermediate',
    durationMin: 4,
    visual: 'intro',
    topicKey: 'word choice',
    intro: 'First impressions shine with a simple 3-step self-introduction!',
    ruleSummary: 'Use "I am" / "My name is" (never "Myself..."). Share name -> background -> goal.',
    scenes: [
      {
        kind: 'tiles',
        title: 'The 3-Step Intro Formula',
        caption: 'Short, warm, and memorable beats long speeches.',
        tiles: [
          { word: '1. Name', role: 'noun', label: 'I am...' },
          { word: '2. Role / Hobby', role: 'verb', label: 'I study / love...' },
          { word: '3. Goal', role: 'right', label: 'I aim to...' },
        ],
      },
      {
        kind: 'tiles',
        title: 'Say "I am from..."',
        caption: 'Follow with your city or state cleanly.',
        tiles: [
          { word: 'I', role: 'pronoun', label: '' },
          { word: 'am', role: 'verb', label: '' },
          { word: 'from', role: 'prep', label: '' },
          { word: 'Madurai.', role: 'noun', label: 'City' },
        ],
      },
      {
        kind: 'fix',
        title: 'Never start with "Myself"!',
        caption: '"Myself" is a reflexive pronoun, not a greeting starter.',
        wrong: 'Myself Karthik from Trichy.',
        right: 'I am Karthik from Trichy.',
        changedFrom: 'Myself Karthik',
        changedTo: 'I am Karthik',
        why: 'Always introduce yourself with "I am..." or "My name is...".',
      },
    ],
    examples: [
      { en: 'Hi, I am Deepika from Chennai.', context: 'Name + place', focus: 'I am' },
      { en: 'I am a final-year computer science student.', context: 'Background', focus: 'Clear role' },
      { en: 'I enjoy solving puzzles and helping friends.', context: 'Strength', focus: 'Natural hobby' },
    ],
    narrationEn:
      'A great self-introduction takes just three clear sentences: your name, what you study or do, and one strength or goal. Avoid saying myself followed by your name. Instead, smile and say, I am Karthik, or my name is Karthik.',
    tamilExplanation:
      'தன்னை அறிமுகப்படுத்தும்போது எப்போதும் "Myself Ravi" என்று சொல்லக்கூடாது. "I am Ravi" அல்லது "My name is Ravi" என்றே தொடங்க வேண்டும். 3 படிகள்: பெயர் -> படிப்பு/வேலை -> விருப்பம்/இலக்கு.',
    tamilExample: 'I am Karthik from Trichy. -> நான் திருச்சியைச் சேர்ந்த கார்த்திக்.',
    highlights: ['I am', 'My name is', 'Myself'],
    wordBuilder: {
      prompt: 'Build a confident opening sentence:',
      words: ['from', 'name', 'My', 'is', 'Vellore.', 'Anu'],
      answer: 'My name is Anu from Vellore.',
      tip: 'Always start with "My name is..." or "I am...".',
    },
    check: [
      {
        id: 'si-1',
        format: 'mcq',
        prompt: 'Which is the BEST way to introduce yourself?',
        options: [
          'Myself Vijay.',
          'Me Vijay here.',
          'Hello, I am Vijay.',
          'Myself name is Vijay.',
        ],
        answer: 'Hello, I am Vijay.',
        explanation: 'Never start an introduction with "Myself".',
      },
      {
        id: 'si-2',
        format: 'fill_blank',
        context: 'I ____ interested in learning English communication.',
        prompt: 'Choose the right linking verb:',
        options: ['is', 'are', 'am', 'be'],
        answer: 'am',
        explanation: 'Always pair "I" with "am".',
      },
      {
        id: 'si-3',
        format: 'spot_mistake',
        context: 'Myself Priya, I am coming from Salem.',
        prompt: 'Find the classic intro error:',
        options: ['Myself Priya', 'Salem', 'from', 'I'],
        answer: 'Myself Priya',
        explanation: 'Replace with "My name is Priya" and say "I am from Salem".',
      },
      {
        id: 'si-4',
        format: 'arrange_words',
        prompt: 'Build a clear goal line:',
        words: ['engineer.', 'software', 'a', 'become', 'to', 'aim', 'I'],
        answer: 'I aim to become a software engineer.',
        explanation: 'Short, confident goal statements impress listeners.',
      },
      {
        id: 'si-5',
        format: 'correct_sentence',
        context: 'Pick the neatest background line:',
        prompt: 'Choose the right sentence:',
        options: [
          'I am come from Coimbatore.',
          'I am from Coimbatore.',
          'Myself from Coimbatore.',
          'Me coming Coimbatore.',
        ],
        answer: 'I am from Coimbatore.',
        explanation: '"I am from + city" is natural and grammatically clean.',
      },
    ],
  },
  {
    id: 'spk-interview',
    courseId: 'speaking',
    order: 4,
    title: 'Interview Communication',
    subtitle: 'Answer clearly with structure, pause, and confidence',
    level: 'Advanced',
    durationMin: 5,
    visual: 'interview',
    topicKey: 'filler',
    intro: 'Pause for one calm breath instead of saying "um" or "actually like"!',
    ruleSummary: 'Use the P-R-E pattern: Point (answer first) -> Reason -> Example.',
    scenes: [
      {
        kind: 'tiles',
        title: 'Answer like a pro (P-R-E)',
        caption: 'Interviewers love short, structured answers.',
        tiles: [
          { word: 'POINT', role: 'noun', label: 'Direct answer' },
          { word: 'REASON', role: 'modal', label: 'Why it matters' },
          { word: 'EXAMPLE', role: 'right', label: 'Real proof' },
        ],
      },
      {
        kind: 'tiles',
        title: 'Swap fillers for silence',
        caption: 'A 1-second pause sounds 10x more confident than "um".',
        tiles: [
          { word: 'um / uh / like', role: 'wrong', label: 'Cut fillers' },
          { word: '1 calm breath', role: 'right', label: 'Sound sharp!' },
        ],
      },
      {
        kind: 'fix',
        title: 'Remove redundant interview habits',
        caption: 'Say "reply" instead of "revert back".',
        wrong: 'Please revert back to me once you decide.',
        right: 'Please reply to me once you decide.',
        changedFrom: 'revert back',
        changedTo: 'reply',
        why: '"Revert" already means return; adding "back" is redundant.',
      },
    ],
    examples: [
      { en: 'My key strength is teamwork, shown during our college fest.', context: 'Strengths', focus: 'Point + Example' },
      { en: 'I stay calm under pressure and finish tasks step by step.', context: 'Pressure', focus: 'Clear action' },
      { en: 'Thank you for this opportunity. I am happy to ask one question.', context: 'Closing', focus: 'Polite finish' },
    ],
    narrationEn:
      'In an interview, clarity beats speed! Answer directly using Point, Reason, Example. First state your main point, then explain why, and share one short real-life example. When you need time to think, take one calm breath instead of saying um or like.',
    tamilExplanation:
      'நேர்முகத்தேர்வில் (Interview) தெளிவாக பேச P-R-E முறையை பயன்படுத்துங்கள்: Point (நேரடி பதில்), Reason (காரணம்), Example (உதாரணம்). யோசிக்கும்போது "um", "like" சொல்வதற்கு பதிலாக 1 வினாடி அமைதியாக மூச்சு விடுங்கள்.',
    tamilExample: 'Please reply to me once you decide. -> நீங்கள் முடிவு செய்ததும் எனக்கு பதில் சொல்லுங்கள்.',
    highlights: ['Point', 'Reason', 'Example', 'reply'],
    wordBuilder: {
      prompt: 'Build a polite interview closing:',
      words: ['opportunity.', 'Thank', 'this', 'for', 'you'],
      answer: 'Thank you for this opportunity.',
      tip: 'Always thank the interviewer calmly at the end.',
    },
    check: [
      {
        id: 'iv-1',
        format: 'mcq',
        prompt: 'What does P-R-E stand for in interview answers?',
        options: [
          'Pause, Read, Exit',
          'Point, Reason, Example',
          'Plan, Repeat, End',
          'Pick, Run, Explain',
        ],
        answer: 'Point, Reason, Example',
        explanation: 'Start with your point, back it with a reason, and add an example.',
      },
      {
        id: 'iv-2',
        format: 'fill_blank',
        context: 'Instead of saying "um", take a calm ____ to think.',
        prompt: 'Pick the smart habit:',
        options: ['shout', 'pause', 'cough', 'filler'],
        answer: 'pause',
        explanation: 'A brief quiet pause shows poise and confidence.',
      },
      {
        id: 'iv-3',
        format: 'spot_mistake',
        context: 'Please revert back to my email by Friday.',
        prompt: 'Which phrase is redundant?',
        options: ['Please', 'revert back', 'my email', 'by Friday'],
        answer: 'revert back',
        explanation: 'Use "reply" or "respond" instead of "revert back".',
      },
      {
        id: 'iv-4',
        format: 'arrange_words',
        prompt: 'Build a polished answer opener:',
        words: ['teamwork.', 'is', 'strength', 'My', 'main'],
        answer: 'My main strength is teamwork.',
        explanation: 'Direct first sentences keep interviewers engaged.',
      },
      {
        id: 'iv-5',
        format: 'correct_sentence',
        context: 'Pick the strongest interview sentence:',
        prompt: 'Choose the best response:',
        options: [
          'I, um, like maybe know Python okay.',
          'I am confident with Python and built two projects.',
          'I know something little only.',
          'Maybe I will revert back about Python.',
        ],
        answer: 'I am confident with Python and built two projects.',
        explanation: 'Clear, filler-free, and backed by concrete proof.',
      },
    ],
  },

  /* ===================== 6. COMMON MISTAKES ===================== */
  {
    id: 'mis-confused',
    courseId: 'mistakes',
    order: 1,
    title: 'Frequently Confused Words',
    subtitle: 'Beat their/there, your/you\'re, its/it\'s, and affect/effect',
    level: 'Advanced',
    durationMin: 4,
    visual: 'confused',
    topicKey: 'word choice',
    intro: 'Sound-alike words fool everyone! Learn quick memory tricks to never mix them up.',
    ruleSummary: 'its = belongs to it | it\'s = it is. their = belongs to them | there = place.',
    scenes: [
      {
        kind: 'tiles',
        title: 'Quick Memory Tricks',
        caption: 'Apostrophes often mean a hidden word (it\'s = it is).',
        tiles: [
          { word: "it's = it is", role: 'right', label: 'Short form' },
          { word: 'its = owner', role: 'noun', label: 'Belongs' },
          { word: "you're = you are", role: 'right', label: 'Short form' },
          { word: 'your = owner', role: 'noun', label: 'Belongs' },
        ],
      },
      {
        kind: 'tiles',
        title: 'Location vs Owner',
        caption: 'Spot "here" inside "t-here" for places!',
        tiles: [
          { word: 'THERE (here)', role: 'prep', label: 'Place' },
          { word: 'THEIR (heir)', role: 'pronoun', label: 'Belongs' },
          { word: "THEY'RE", role: 'modal', label: 'They are' },
        ],
      },
      {
        kind: 'fix',
        title: 'Fix "your" vs "you\'re"',
        caption: 'If you can say "you are", use the apostrophe!',
        wrong: 'Your going to do great today!',
        right: "You're going to do great today!",
        changedFrom: 'Your',
        changedTo: "You're",
        why: 'Test: "You are going to do great" makes sense -> write "You\'re".',
      },
    ],
    examples: [
      { en: 'The dog wagged its tail.', context: 'Belongs to dog', focus: 'its' },
      { en: "It's raining outside.", context: 'It is raining', focus: "It's" },
      { en: 'They parked their car over there.', context: 'Owner + place', focus: 'their / there' },
    ],
    narrationEn:
      'Sound-alike words are easy to crack with one tiny test! Always expand the apostrophe. It\'s means it is, you\'re means you are, and they\'re means they are. Without the apostrophe, its, your, and their show ownership. And remember: t-here has the word here inside it, so it always points to a place!',
    tamilExplanation:
      'குழப்பமான வார்த்தைகளுக்கு எளிய வழி: Apostrophe (\') இருந்தால் இரண்டு சொற்களின் சுருக்கம்: it\'s = it is, you\'re = you are, they\'re = they are. Apostrophe இல்லையென்றால் உரிமை (its, your, their). There என்பது இடத்தைக் குறிக்கும்.',
    tamilExample: "You're going to do great today! -> நீங்கள் இன்று சிறப்பாக செய்யப்போகிறீர்கள்!",
    highlights: ["it's", 'its', "you're", 'their', 'there'],
    wordBuilder: {
      prompt: 'Put "their" and "there" in the right spots:',
      words: ['over', 'left', 'there.', 'bags', 'their', 'They'],
      answer: 'They left their bags over there.',
      tip: '"their" belongs to them; "there" points to the place.',
    },
    check: [
      {
        id: 'mc-1',
        format: 'mcq',
        prompt: 'Which fits: "____ going to win the quiz!"',
        options: ['Your', "You're", 'Yore', 'Yours'],
        answer: "You're",
        explanation: 'It expands to "You are going to win".',
      },
      {
        id: 'mc-2',
        format: 'fill_blank',
        context: 'The kitten licked ____ paw carefully.',
        prompt: 'Choose the owner word:',
        options: ["it's", 'its', 'it', 'its\''],
        answer: 'its',
        explanation: 'Possessive "its" has NO apostrophe.',
      },
      {
        id: 'mc-3',
        format: 'spot_mistake',
        context: 'Please leave your shoes over their.',
        prompt: 'Spot the mixed-up word:',
        options: ['Please leave', 'your shoes', 'over', 'their'],
        answer: 'their',
        explanation: 'For a location, write "there" (contains "here").',
      },
      {
        id: 'mc-4',
        format: 'arrange_words',
        prompt: 'Arrange cleanly:',
        words: ['sunny', 'today.', "It's", 'very'],
        answer: "It's very sunny today.",
        explanation: '"It\'s" = "It is".',
      },
      {
        id: 'mc-5',
        format: 'correct_sentence',
        context: 'Pick the sentence with zero word mix-ups:',
        prompt: 'Choose the right option:',
        options: [
          "There happy with they're team.",
          "They're happy with their team.",
          'Their happy with there team.',
          "They're happy with there team.",
        ],
        answer: "They're happy with their team.",
        explanation: '"They\'re" = They are; "their" = belonging to them.',
      },
    ],
  },
  {
    id: 'mis-sva',
    courseId: 'mistakes',
    order: 2,
    title: 'Subject-Verb Agreement',
    subtitle: 'Make singular and plural subjects always match their verb',
    level: 'Advanced',
    durationMin: 4,
    visual: 'sva',
    topicKey: 'subject-verb',
    intro: 'Ignore the distracting words in the middle — match the verb to the TRUE subject!',
    ruleSummary: 'One of my friends -> IS / LIVES. Everyone / Everybody -> IS / HAS.',
    scenes: [
      {
        kind: 'tiles',
        title: 'Find the TRUE subject',
        caption: '"One" is singular even though "friends" looks plural.',
        tiles: [
          { word: 'One', role: 'noun', label: 'TRUE subject' },
          { word: '(of my friends)', role: 'neutral', label: 'Ignore extra' },
          { word: 'lives', role: 'verb', label: 'Singular!' },
          { word: 'nearby', role: 'prep', label: '' },
        ],
      },
      {
        kind: 'tiles',
        title: 'Everyone = Singular',
        caption: 'Everyone, everybody, and each always take singular verbs.',
        tiles: [
          { word: 'Everyone', role: 'pronoun', label: '1 each' },
          { word: 'is', role: 'verb', label: 'Singular' },
          { word: 'ready', role: 'adj', label: '' },
        ],
      },
      {
        kind: 'fix',
        title: 'Fix "One of my friends live"',
        caption: 'Match the verb to "One", not "friends".',
        wrong: 'One of my friends live near the station.',
        right: 'One of my friends lives near the station.',
        changedFrom: 'live',
        changedTo: 'lives',
        why: '"One" is singular, so add -s to the verb ("lives").',
      },
    ],
    examples: [
      { en: 'Each student has a workbook.', context: 'Singular each', focus: 'has' },
      { en: 'Everyone loves a good story.', context: 'Singular everyone', focus: 'loves' },
      { en: 'Neither Ravi nor his friends are late.', context: 'Closest subject', focus: 'are' },
    ],
    narrationEn:
      'Subject-verb agreement means singular subjects take singular verbs, and plural subjects take plural verbs. Watch out for tricky phrases like one of my friends. The true subject is one, so say lives, not live. Also remember that everyone, everybody, and each always take singular verbs!',
    tamilExplanation:
      'Subject ஒருமை (singular) என்றால் Verb-உம் ஒருமையாக இருக்க வேண்டும். "One of my friends" என்பதில் உண்மையான Subject "One" தான், "friends" இல்லை! எனவே "lives" தான் சரி. அதேபோல் Everyone, Everybody எப்போதும் ஒருமை.',
    tamilExample: 'One of my friends lives near the station. -> என் நண்பர்களில் ஒருவர் ஸ்டேஷன் அருகே வசிக்கிறார்.',
    highlights: ['One', 'lives', 'Everyone', 'Each'],
    wordBuilder: {
      prompt: 'Match "Everyone" with the singular verb:',
      words: ['ready', 'is', 'Everyone', 'begin.', 'to'],
      answer: 'Everyone is ready to begin.',
      tip: '"Everyone" always pairs with "is", never "are".',
    },
    check: [
      {
        id: 'sv-1',
        format: 'mcq',
        prompt: 'Complete: "One of the players ____ injured yesterday."',
        options: ['were', 'was', 'are', 'have'],
        answer: 'was',
        explanation: 'The true subject is "One" (singular) -> "was".',
      },
      {
        id: 'sv-2',
        format: 'fill_blank',
        context: 'Everybody ____ a dream for the future.',
        prompt: 'Pick the matching verb:',
        options: ['have', 'has', 'are', 'were'],
        answer: 'has',
        explanation: '"Everybody" takes a singular verb: "has".',
      },
      {
        id: 'sv-3',
        format: 'spot_mistake',
        context: 'Each of the rooms have a bright window.',
        prompt: 'Spot the verb mismatch:',
        options: ['Each', 'of the rooms', 'have', 'window'],
        answer: 'have',
        explanation: '"Each" is singular, so change "have" to "has".',
      },
      {
        id: 'sv-4',
        format: 'arrange_words',
        prompt: 'Arrange cleanly:',
        words: ['here.', 'lives', 'friends', 'my', 'of', 'One'],
        answer: 'One of my friends lives here.',
        explanation: 'Match "lives" to the singular subject "One".',
      },
      {
        id: 'sv-5',
        format: 'correct_sentence',
        context: 'Pick the right agreement:',
        prompt: 'Select the correct sentence:',
        options: [
          'The quality of these apples are great.',
          'The quality of these apples is great.',
          'The quality of these apples were great.',
          'The quality of these apples be great.',
        ],
        answer: 'The quality of these apples is great.',
        explanation: 'Match the verb to "The quality" (singular), not "apples".',
      },
    ],
  },
  {
    id: 'mis-structures',
    courseId: 'mistakes',
    order: 3,
    title: 'Incorrect Sentence Structures',
    subtitle: 'Fix missing words, run-ons, and repeated subjects',
    level: 'Advanced',
    durationMin: 4,
    visual: 'fix',
    topicKey: 'structure',
    intro: 'Spot hidden run-on sentences and doubled words before they slip out!',
    ruleSummary: 'Keep one main subject per clause and separate two complete thoughts with a period or bridge.',
    scenes: [
      {
        kind: 'tiles',
        title: 'Never repeat the subject twice',
        caption: 'Skip the extra pronoun directly after the noun.',
        tiles: [
          { word: 'My brother', role: 'noun', label: 'Subject' },
          { word: 'he', role: 'wrong', label: 'Delete!' },
          { word: 'works in IT', role: 'right', label: 'Predicate' },
        ],
      },
      {
        kind: 'tiles',
        title: 'Break long run-on sentences',
        caption: 'Two complete thoughts need a full stop or a bridge.',
        tiles: [
          { word: 'I woke up early.', role: 'right', label: 'Sentence 1' },
          { word: 'I caught the bus.', role: 'right', label: 'Sentence 2' },
        ],
      },
      {
        kind: 'fix',
        title: 'Trim the repeated word',
        caption: 'Do not say "return back" or "repeat again".',
        wrong: 'Please repeat that question again.',
        right: 'Please repeat that question.',
        changedFrom: 'question again',
        changedTo: 'question',
        why: '"Repeat" already means say again; drop the extra "again".',
      },
    ],
    examples: [
      { en: 'My teacher explains concepts clearly.', context: 'No double subject', focus: 'Clean S + V' },
      { en: 'Please return the book tomorrow.', context: 'No extra "back"', focus: 'return' },
      { en: 'He was tired, so he went to bed.', context: 'Fixed run-on', focus: ', so' },
    ],
    narrationEn:
      'Clean sentences are simple and direct! Avoid repeating the subject twice, like my brother he works. Also cut redundant word pairs like repeat again, return back, and discuss about. Finally, split long run-on sentences with a full stop or a conjunction.',
    tamilExplanation:
      'ஒரே வாக்கியத்தில் subject-ஐ இருமுறை சொல்லக்கூடாது ("My brother he..." தவறு). "Repeat again", "Return back", "Discuss about" போன்ற இரட்டை அர்த்த சொற்களை தவிருங்கள்.',
    tamilExample: 'Please repeat that question. -> அந்த கேள்வியை மீண்டும் சொல்லுங்கள்.',
    highlights: ['repeat', 'return', 'discuss', 'run-on'],
    wordBuilder: {
      prompt: 'Fix the wordy request into a crisp sentence:',
      words: ['about?', 'book', 'returned', 'the', 'She'],
      answer: 'She returned the book.',
      tip: 'Notice we do NOT need "back" after "returned"!',
    },
    check: [
      {
        id: 'ms-1',
        format: 'mcq',
        prompt: 'Which sentence has NO redundant word?',
        options: [
          'Let us discuss about the plan.',
          'Let us discuss the plan.',
          'Let us discuss on about the plan.',
          'Please repeat again it.',
        ],
        answer: 'Let us discuss the plan.',
        explanation: '"Discuss" already means talk about — no "about" needed.',
      },
      {
        id: 'ms-2',
        format: 'fill_blank',
        context: 'My sister ____ in Bangalore.',
        prompt: 'Skip the double subject:',
        options: ['she lives', 'lives', 'her live', 'she living'],
        answer: 'lives',
        explanation: 'Never write "My sister she lives".',
      },
      {
        id: 'ms-3',
        format: 'spot_mistake',
        context: 'He returned back from Dubai yesterday.',
        prompt: 'Spot the extra word:',
        options: ['He', 'back', 'Dubai', 'yesterday'],
        answer: 'back',
        explanation: '"Returned" already means came back.',
      },
      {
        id: 'ms-4',
        format: 'arrange_words',
        prompt: 'Build a clean sentence without extras:',
        words: ['topic.', 'the', 'discussed', 'We'],
        answer: 'We discussed the topic.',
        explanation: 'Subject + "discussed" + object (no "about"!).',
      },
      {
        id: 'ms-5',
        format: 'correct_sentence',
        context: 'Fix the run-on sentence:',
        prompt: 'Choose the cleanest option:',
        options: [
          'I finished dinner I watched news.',
          'I finished dinner, and I watched the news.',
          'I finished dinner watched news.',
          'Finished dinner I then news.',
        ],
        answer: 'I finished dinner, and I watched the news.',
        explanation: 'Use ", and" or a full stop to separate complete thoughts.',
      },
    ],
  },
  {
    id: 'mis-spoken',
    courseId: 'mistakes',
    order: 4,
    title: 'Common Spoken English Mistakes',
    subtitle: 'Upgrade everyday Indian-English slips to global clarity',
    level: 'Advanced',
    durationMin: 4,
    visual: 'fix',
    topicKey: 'word choice',
    intro: 'Tiny everyday swaps instantly make your spoken English sound polished worldwide!',
    ruleSummary: 'Swap "out of station" -> "out of town", "more better" -> "much better", "I am having" -> "I have".',
    scenes: [
      {
        kind: 'tiles',
        title: 'Popular Everyday Upgrades',
        caption: 'Say what global listeners understand right away.',
        tiles: [
          { word: 'more better', role: 'wrong', label: 'Double!' },
          { word: 'much better', role: 'right', label: 'Upgrade' },
          { word: 'years back', role: 'wrong', label: 'Informal' },
          { word: 'years ago', role: 'right', label: 'Clean' },
        ],
      },
      {
        kind: 'tiles',
        title: 'Ownership verbs skip -ing',
        caption: 'Say "I have a doubt / question", not "I am having".',
        tiles: [
          { word: 'I', role: 'pronoun', label: '' },
          { word: 'have', role: 'verb', label: 'State verb' },
          { word: 'a question', role: 'noun', label: '' },
        ],
      },
      {
        kind: 'fix',
        title: 'Drop the double comparison',
        caption: 'Never mix "more" with an "-er" adjective.',
        wrong: 'Your English is more better now!',
        right: 'Your English is much better now!',
        changedFrom: 'more better',
        changedTo: 'much better',
        why: '"Better" is already comparative — pair it with "much", not "more".',
      },
    ],
    examples: [
      { en: 'My uncle is out of town this week.', context: 'Travel', focus: 'out of town' },
      { en: 'I have a quick question about this task.', context: 'Class / work', focus: 'I have' },
      { en: 'She passed her exam three years ago.', context: 'Past time', focus: 'years ago' },
    ],
    narrationEn:
      'Let us polish four super common spoken slips! Say much better instead of more better. Say I have a question instead of I am having a doubt. Say out of town instead of out of station. And say three years ago instead of three years back. Small tweaks create huge confidence!',
    tamilExplanation:
      'அடிக்கடி நிகழும் 4 பேச்சுத் தவறுகள்: "more better" ❌ -> "much better" ✅, "I am having a doubt" ❌ -> "I have a question" ✅, "out of station" ❌ -> "out of town" ✅, "years back" ❌ -> "years ago" ✅.',
    tamilExample: 'Your English is much better now! -> உங்கள் ஆங்கிலம் இப்போது மிகவும் நன்றாக உள்ளது!',
    highlights: ['much better', 'I have', 'out of town', 'years ago'],
    wordBuilder: {
      prompt: 'Build the upgraded spoken sentence:',
      words: ['much', 'sounds', 'That', 'better!'],
      answer: 'That sounds much better!',
      tip: 'Always pair "better" with "much", never "more".',
    },
    check: [
      {
        id: 'ms-p1',
        format: 'mcq',
        prompt: 'Which phrase sounds globally natural?',
        options: [
          'He is out of station.',
          'He is out of town.',
          'He is station outside.',
          'He went out station.',
        ],
        answer: 'He is out of town.',
        explanation: '"Out of town" is understood everywhere.',
      },
      {
        id: 'ms-p2',
        format: 'fill_blank',
        context: 'Your pronunciation is ____ better today!',
        prompt: 'Pick the right word before "better":',
        options: ['more', 'most', 'much', 'very'],
        answer: 'much',
        explanation: 'Never say "more better"; say "much better".',
      },
      {
        id: 'ms-p3',
        format: 'spot_mistake',
        context: 'I am having two brothers and one sister.',
        prompt: 'Fix the unnatural verb:',
        options: ['I', 'am having', 'two brothers', 'one sister'],
        answer: 'am having',
        explanation: 'Use simple present "have" for family and possession.',
      },
      {
        id: 'ms-p4',
        format: 'arrange_words',
        prompt: 'Upgrade this polite classroom question:',
        words: ['question.', 'a', 'quick', 'have', 'I'],
        answer: 'I have a quick question.',
        explanation: 'Clear, polite, and globally natural.',
      },
      {
        id: 'ms-p5',
        format: 'correct_sentence',
        context: 'Pick the cleanest spoken English line:',
        prompt: 'Choose the right option:',
        options: [
          'I finished school five years back only.',
          'I finished school five years ago.',
          'I am finishing school five years ago.',
          'I did finished school five years ago.',
        ],
        answer: 'I finished school five years ago.',
        explanation: 'Pair simple past "finished" with "five years ago".',
      },
    ],
  },
];

export function getLessonsForCourse(courseId: CourseId): GrammarLesson[] {
  return GRAMMAR_LESSONS.filter((l) => l.courseId === courseId).sort((a, b) => a.order - b.order);
}

export function getLessonById(id: string): GrammarLesson | undefined {
  return GRAMMAR_LESSONS.find((l) => l.id === id);
}

export function getCourseById(id: CourseId): GrammarCourse | undefined {
  return GRAMMAR_COURSES.find((c) => c.id === id);
}

export function getRecommendedLessons(weakTopics: string[], completedIds: string[], limit = 3): GrammarLesson[] {
  const remaining = GRAMMAR_LESSONS.filter((l) => !completedIds.includes(l.id));
  const pool = remaining.length > 0 ? remaining : GRAMMAR_LESSONS;
  const prioritized = [...pool].sort((a, b) => {
    const aWeak = weakTopics.includes(a.topicKey) ? 0 : 1;
    const bWeak = weakTopics.includes(b.topicKey) ? 0 : 1;
    return aWeak - bWeak;
  });
  return prioritized.slice(0, limit);
}
