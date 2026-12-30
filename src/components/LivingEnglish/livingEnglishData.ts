/**
 * Validated, rule-based educational data for Living English.
 * Zero AI calls. Every English sentence, grammar explanation, and Tamil gloss
 * is matched exactly to its active interactive state.
 */

export type TimeTense = 'past' | 'now' | 'future';
export type PrepositionKey = 'in' | 'on' | 'under' | 'behind';
export type PolitenessLevel = 0 | 1 | 2 | 3;
export type ExperimentId = 'time' | 'place' | 'who' | 'politeness' | 'fix';

export interface ExperimentMeta {
  id: ExperimentId;
  number: string;
  label: string;
  title: string;
  objective: string;
}

export const EXPERIMENTS: ExperimentMeta[] = [
  {
    id: 'time',
    number: '01',
    label: 'Time Slider',
    title: 'Time changes the sentence.',
    objective: 'Move through time. Watch how the verb and action change together.',
  },
  {
    id: 'place',
    number: '02',
    label: 'Place It',
    title: 'One small word. A different position.',
    objective: 'Move the cat and see what each preposition means in space.',
  },
  {
    id: 'who',
    number: '03',
    label: 'Who Did What',
    title: 'Change the order. Change the meaning.',
    objective: 'Swap subject and recipient to see how English word order drives meaning.',
  },
  {
    id: 'politeness',
    number: '04',
    label: 'Politeness Dial',
    title: 'Same request. Different tone.',
    objective: 'Adjust the phrasing and see how context shapes the listener response.',
  },
  {
    id: 'fix',
    number: '05',
    label: 'Break and Fix',
    title: 'Find the word that makes it right.',
    objective: 'Repair common grammar mistakes and read the exact reason each fix works.',
  },
];

/* -------------------- 01. TIME SLIDER -------------------- */
export interface TimeScenario {
  id: 'walk-park' | 'catch-bus' | 'read-book';
  label: string;
  subject: string;
  states: Record<
    TimeTense,
    {
      timeLabel: string;
      verb: string;
      formLabel: string;
      sentenceBefore: string;
      sentenceAfter: string;
      reason: string;
      whenToUse: string;
      tamil: string;
    }
  >;
}

export const TIME_SCENARIOS: TimeScenario[] = [
  {
    id: 'walk-park',
    label: 'Park walk',
    subject: 'Asha',
    states: {
      past: {
        timeLabel: 'Past',
        verb: 'walked',
        formLabel: 'Simple past (verb + -ed)',
        sentenceBefore: 'Asha ',
        sentenceAfter: ' to the park.',
        reason: 'The action happened before now. Regular verbs add -ed for the past.',
        whenToUse: 'Use for finished events like yesterday, last week, or this morning.',
        tamil: 'இந்தச் செயல் முன்பே முடிந்துவிட்டது. சாதாரண வினைச்சொற்களுடன் கடந்த காலத்தில் "-ed" சேர்க்கிறோம் (walk → walked).',
      },
      now: {
        timeLabel: 'Now',
        verb: 'is walking',
        formLabel: 'Present continuous (is + verb-ing)',
        sentenceBefore: 'Asha ',
        sentenceAfter: ' to the park.',
        reason: 'Use am, is, or are + verb-ing for an action happening at this moment.',
        whenToUse: 'Use when describing what someone is doing right now as you speak.',
        tamil: 'இப்போது இந்த நொடியில் நடந்து கொண்டிருக்கும் செயலுக்கு "is + verb-ing" (is walking) பயன்படுத்துங்கள்.',
      },
      future: {
        timeLabel: 'Future',
        verb: 'will walk',
        formLabel: 'Future simple (will + base verb)',
        sentenceBefore: 'Asha ',
        sentenceAfter: ' to the park.',
        reason: 'Use will + base verb to talk about a future action.',
        whenToUse: 'Use for plans, decisions, or actions expected after now.',
        tamil: 'இனிமேல் நடக்கப் போகும் செயலுக்கு "will" + அடிப்படை வினைச்சொல்லை (will walk) பயன்படுத்துங்கள்.',
      },
    },
  },
  {
    id: 'catch-bus',
    label: 'City bus',
    subject: 'Karthik',
    states: {
      past: {
        timeLabel: 'Past',
        verb: 'took',
        formLabel: 'Irregular past (take → took)',
        sentenceBefore: 'Karthik ',
        sentenceAfter: ' the early bus.',
        reason: 'The action happened before now. "Take" is irregular, so the past form is "took".',
        whenToUse: 'Use irregular past forms for completed actions without adding -ed.',
        tamil: '"Take" என்பது ஒழுங்கற்ற வினைச்சொல்; கடந்த காலத்தில் "taked" அல்ல, "took" என்று பயன்படுத்த வேண்டும்.',
      },
      now: {
        timeLabel: 'Now',
        verb: 'is taking',
        formLabel: 'Present continuous (is + verb-ing)',
        sentenceBefore: 'Karthik ',
        sentenceAfter: ' the city bus.',
        reason: 'Use am, is, or are + verb-ing for an action happening right now. Drop the final "e" in "take".',
        whenToUse: 'Use when the journey is already in progress right now.',
        tamil: '"take" உடன் "-ing" சேர்க்கும்போது இறுதி "e" நீங்கி "is taking" என மாறும்.',
      },
      future: {
        timeLabel: 'Future',
        verb: 'will take',
        formLabel: 'Future simple (will + base verb)',
        sentenceBefore: 'Karthik ',
        sentenceAfter: ' the express bus.',
        reason: 'Use will + base verb to talk about a future action. Keep "take" in its base form.',
        whenToUse: 'Use when sharing a trip that has not started yet.',
        tamil: '"will" உடன் எப்போதும் அடிப்படை வினைச்சொல்லையே ("take") பயன்படுத்துங்கள்.',
      },
    },
  },
  {
    id: 'read-book',
    label: 'Evening reading',
    subject: 'Meena',
    states: {
      past: {
        timeLabel: 'Past',
        verb: 'finished',
        formLabel: 'Simple past (verb + -ed)',
        sentenceBefore: 'Meena ',
        sentenceAfter: ' the story.',
        reason: 'The action happened before now. Adding -ed shows the story is already complete.',
        whenToUse: 'Use when talking about something you already completed earlier.',
        tamil: 'கதை ஏற்கனவே வாசித்து முடிந்துவிட்டது என்பதை "-ed" ("finished") காட்டுகிறது.',
      },
      now: {
        timeLabel: 'Now',
        verb: 'is reading',
        formLabel: 'Present continuous (is + verb-ing)',
        sentenceBefore: 'Meena ',
        sentenceAfter: ' the story.',
        reason: 'Use am, is, or are + verb-ing for an action happening at this moment.',
        whenToUse: 'Use when she is holding the book and reading right now.',
        tamil: 'மீனா இப்போது கதை வாசித்துக் கொண்டிருக்கிறார் என்பதை "is reading" தெளிவாக்குகிறது.',
      },
      future: {
        timeLabel: 'Future',
        verb: 'will read',
        formLabel: 'Future simple (will + base verb)',
        sentenceBefore: 'Meena ',
        sentenceAfter: ' the story.',
        reason: 'Use will + base verb to talk about a future action.',
        whenToUse: 'Use when she plans to open the book later.',
        tamil: 'பிறகு வாசிக்கப் போகிறார் என்பதைச் சொல்ல "will read" பயன்படுத்துங்கள்.',
      },
    },
  },
];

/* -------------------- 02. PLACE IT -------------------- */
export interface PlaceOption {
  key: PrepositionKey;
  label: string;
  sentence: string;
  reason: string;
  extraExample: string;
  tamil: string;
}

export const PLACE_OPTIONS: PlaceOption[] = [
  {
    key: 'in',
    label: 'in',
    sentence: 'The cat is in the box.',
    reason: 'Use in when something is inside a space or boundary.',
    extraExample: 'My keys are in the bag.',
    tamil: 'ஒரு பொருள் மூடப்பட்ட இடத்திற்கு உள்ளே இருக்கிறது என்பதைச் சொல்ல "in" பயன்படுத்துங்கள்.',
  },
  {
    key: 'on',
    label: 'on',
    sentence: 'The cat is on the box.',
    reason: 'Use on when something is touching a surface.',
    extraExample: 'The cup is on the table.',
    tamil: 'ஒரு பொருள் மேற்பரப்பில் தொட்டுக் கொண்டிருக்கிறது என்பதைச் சொல்ல "on" பயன்படுத்துங்கள்.',
  },
  {
    key: 'under',
    label: 'under',
    sentence: 'The cat is under the box.',
    reason: 'Use under when something is below another object.',
    extraExample: 'The shoes are under the chair.',
    tamil: 'ஒரு பொருள் மற்றொன்றிற்குக் கீழே இருக்கிறது என்பதைச் சொல்ல "under" பயன்படுத்துங்கள்.',
  },
  {
    key: 'behind',
    label: 'behind',
    sentence: 'The cat is behind the box.',
    reason: 'Use behind when something is at the back of another object.',
    extraExample: 'The bicycle is behind the gate.',
    tamil: 'ஒரு பொருள் மற்றொன்றிற்குப் பின்னால் மறைந்திருக்கிறது என்பதைச் சொல்ல "behind" பயன்படுத்துங்கள்.',
  },
];

export interface PlaceChallenge {
  id: string;
  prompt: string;
  target: PrepositionKey;
  hint: string;
}

export const PLACE_CHALLENGES: PlaceChallenge[] = [
  {
    id: 'ch-surface',
    prompt: 'Put the cat touching the top surface of the box.',
    target: 'on',
    hint: 'Touching a top surface uses "on".',
  },
  {
    id: 'ch-inside',
    prompt: 'Put the cat inside the walls of the box.',
    target: 'in',
    hint: 'Inside a boundary uses "in".',
  },
  {
    id: 'ch-below',
    prompt: 'Put the cat directly below the box.',
    target: 'under',
    hint: 'Directly below another object uses "under".',
  },
  {
    id: 'ch-back',
    prompt: 'Put the cat at the back, partly hidden by the box.',
    target: 'behind',
    hint: 'At the back of an object uses "behind".',
  },
];

/* -------------------- 03. WHO DID WHAT -------------------- */
export interface WhoDidWhatPair {
  id: 'maya-ravi' | 'dog-cat' | 'chef-guest';
  label: string;
  actorA: { id: string; name: string; subjectPhrase: string; objectPhrase: string };
  actorB: { id: string; name: string; subjectPhrase: string; objectPhrase: string };
  verb: string;
  actionProp: 'letter' | 'chase' | 'plate';
  objectNoun?: string;
  reasonNormal: string;
  reasonFlipped: string;
  normalSentence: string;
  flippedSentence: string;
  tamilNormal: string;
  tamilFlipped: string;
}

export const WHO_DID_WHAT_PAIRS: WhoDidWhatPair[] = [
  {
    id: 'maya-ravi',
    label: 'Maya and Ravi',
    actorA: { id: 'ravi', name: 'Ravi', subjectPhrase: 'Ravi', objectPhrase: 'Ravi' },
    actorB: { id: 'maya', name: 'Maya', subjectPhrase: 'Maya', objectPhrase: 'Maya' },
    verb: 'hands',
    actionProp: 'letter',
    objectNoun: 'a note to',
    normalSentence: 'Ravi hands a note to Maya.',
    flippedSentence: 'Maya hands a note to Ravi.',
    reasonNormal: 'Ravi comes before the verb, so Ravi performs the action and Maya receives the note.',
    reasonFlipped: 'Maya now comes first, so the giver and receiver switch completely.',
    tamilNormal: 'வினைச்சொல்லுக்கு முன் ரவி வருவதால், ரவியே கடிதத்தைக் கொடுக்கிறார்; மாயா அதைப் பெறுகிறார்.',
    tamilFlipped: 'இப்போது மாயா முதலில் வருவதால், மாயாவே ரவிக்குக் கடிதத்தைக் கொடுக்கிறார்.',
  },
  {
    id: 'dog-cat',
    label: 'Dog and cat',
    actorA: { id: 'dog', name: 'Dog', subjectPhrase: 'The dog', objectPhrase: 'the dog' },
    actorB: { id: 'cat', name: 'Cat', subjectPhrase: 'The cat', objectPhrase: 'the cat' },
    verb: 'chases',
    actionProp: 'chase',
    normalSentence: 'The dog chases the cat.',
    flippedSentence: 'The cat chases the dog.',
    reasonNormal: '"The dog" is in the subject slot, so the dog is the one running after the cat.',
    reasonFlipped: 'Moving "The cat" to the front flips the meaning while keeping capitalization and articles correct.',
    tamilNormal: '"The dog" முதலில் வருவதால், நாயே பூனையைத் துரத்துகிறது.',
    tamilFlipped: 'இப்போது "The cat" முதலில் வருவதால், பூனையே நாயைத் துரத்துகிறது.',
  },
  {
    id: 'chef-guest',
    label: 'Chef and guest',
    actorA: { id: 'chef', name: 'Chef', subjectPhrase: 'The chef', objectPhrase: 'the chef' },
    actorB: { id: 'guest', name: 'Guest', subjectPhrase: 'The guest', objectPhrase: 'the guest' },
    verb: 'serves',
    actionProp: 'plate',
    objectNoun: 'lunch to',
    normalSentence: 'The chef serves lunch to the guest.',
    flippedSentence: 'The guest serves lunch to the chef.',
    reasonNormal: '"The chef" leads the sentence, so the chef brings the plate to the guest.',
    reasonFlipped: 'Putting "The guest" in the subject slot makes the guest the one serving lunch.',
    tamilNormal: '"The chef" முதலில் வருவதால், சமையல்காரரே விருந்தினருக்கு உணவு பரிமாறுகிறார்.',
    tamilFlipped: 'இப்போது "The guest" முதலில் வருவதால், விருந்தினரே சமையல்காரருக்கு உணவு பரிமாறுகிறார்.',
  },
];

/* -------------------- 04. POLITENESS DIAL -------------------- */
export interface PolitenessStep {
  level: PolitenessLevel;
  toneLabel: string;
  sentence: string;
  context: string;
  bestWith: string;
  reactionTitle: string;
  listenerReply: string;
  reactionNote: string;
  tamil: string;
}

export const POLITENESS_STEPS: PolitenessStep[] = [
  {
    level: 0,
    toneLabel: 'Direct',
    sentence: 'Give me some water.',
    context: 'Clear and short. Direct requests are not always rude — they fit urgent moments or close family.',
    bestWith: 'Close family or emergencies',
    reactionTitle: 'Brief, matter-of-fact reply',
    listenerReply: '“Okay, here it is.”',
    reactionNote: 'Works when speed matters, though it can feel abrupt with strangers or at work.',
    tamil: 'நேரடியான, சுருக்கமான வேண்டுகோள். நெருங்கிய குடும்பத்தினர் அல்லது அவசர நேரங்களில் சரி; புதியவர்களிடம் கடுமையாகத் தோன்றலாம்.',
  },
  {
    level: 1,
    toneLabel: 'Polite',
    sentence: 'Please give me some water.',
    context: 'Adding "please" softens a direct sentence right away without making it long.',
    bestWith: 'Friends, classmates, daily errands',
    reactionTitle: 'Attentive reply',
    listenerReply: '“Sure, one moment.”',
    reactionNote: 'Respect depends on tone of voice, relationship, and context — "please" helps in everyday speech.',
    tamil: '"Please" சேர்த்தால் அதே வாக்கியம் எளிமையாகவும் மரியாதையாகவும் மாறுகிறது.',
  },
  {
    level: 2,
    toneLabel: 'Considerate',
    sentence: 'Could you give me some water, please?',
    context: 'Using a question with "could" gives the listener space and feels natural in most public places.',
    bestWith: 'Cafes, offices, teachers, colleagues',
    reactionTitle: 'Warm, helpful reply',
    listenerReply: '“Of course! I’ll bring you a glass.”',
    reactionNote: 'Questions sound more considerate than commands when talking with people you do not know well.',
    tamil: '"Could you ... please?" என்பது அலுவலகம், உணவகம் மற்றும் ஆசிரியர்களிடம் பேசும்போது இயல்பான மரியாதையைத் தரும்.',
  },
  {
    level: 3,
    toneLabel: 'Formal',
    sentence: 'Would you mind bringing me some water, please?',
    context: 'Polite and composed for formal settings, hosts, interviews, or professional hospitality.',
    bestWith: 'Hosts, clients, formal meetings',
    reactionTitle: 'Gracious reply',
    listenerReply: '“Not at all. I’d be glad to bring some right away.”',
    reactionNote: '"Would you mind + -ing" shows extra thoughtfulness for the other person’s time and effort.',
    tamil: '"Would you mind + -ing" என்பது மிகவும் மரியாதையான அலுவலக அல்லது விருந்தினர் உரையாடல் வடிவம்.',
  },
];

/* -------------------- 05. BREAK AND FIX -------------------- */
export type FixCategory =
  | 'Subject-verb agreement'
  | 'Basic tense'
  | 'Articles'
  | 'Prepositions'
  | 'Duration'
  | 'Object pronouns';

export interface BreakAndFixItem {
  id: string;
  category: FixCategory;
  sceneKind: 'chairs' | 'clock' | 'article' | 'catbox' | 'calendar' | 'arrow';
  beforeWords: string[];
  wrongWord: string;
  correctWord: string;
  afterWords: string[];
  choices: [string, string, string];
  wrongFeedback: Record<string, string>;
  brokenLabel: string;
  fixedLabel: string;
  reason: string;
  tamil: string;
}

export const BREAK_AND_FIX_ITEMS: BreakAndFixItem[] = [
  {
    id: 'bf-agree',
    category: 'Subject-verb agreement',
    sceneKind: 'chairs',
    beforeWords: ['She'],
    wrongWord: 'go',
    correctWord: 'goes',
    afterWords: ['to', 'school', 'every', 'day.'],
    choices: ['go', 'goes', 'went'],
    wrongFeedback: {
      go: '"Go" is used with I, you, we, or they — not singular "she" in the present simple.',
      went: '"Went" is past tense, but "every day" describes a regular present habit.',
    },
    brokenLabel: 'Unbalanced — singular subject "She" needs -es',
    fixedLabel: 'Balanced — "She goes" matches the present habit',
    reason: 'With "he", "she", or "it" in the present simple for habits, add -s or -es ("goes").',
    tamil: '"She" ஒருமை என்பதால் வழக்கமான செயலுக்கு (every day) "go" அல்ல, "goes" பயன்படுத்த வேண்டும்.',
  },
  {
    id: 'bf-past',
    category: 'Basic tense',
    sceneKind: 'clock',
    beforeWords: ['Yesterday', 'I'],
    wrongWord: 'go',
    correctWord: 'went',
    afterWords: ['to', 'the', 'park.'],
    choices: ['go', 'goes', 'went'],
    wrongFeedback: {
      go: '"Go" is present tense, which clashes with "Yesterday".',
      goes: '"Goes" is present tense for he/she/it, not past tense for "I".',
    },
    brokenLabel: 'Clock split — tense clash with "Yesterday"',
    fixedLabel: 'Clock aligned — "went" matches yesterday',
    reason: '"Yesterday" places the event in the past, so the irregular past form "went" is needed.',
    tamil: '"Yesterday" கடந்த காலம் என்பதால் "go" அல்ல, "went" என்று சொல்ல வேண்டும்.',
  },
  {
    id: 'bf-article',
    category: 'Articles',
    sceneKind: 'article',
    beforeWords: ['I', 'saw'],
    wrongWord: 'a',
    correctWord: 'an',
    afterWords: ['elephant', 'at', 'the', 'zoo.'],
    choices: ['a', 'an', 'the'],
    wrongFeedback: {
      a: 'Use "a" before consonant sounds, not vowel sounds like "e" in elephant.',
      the: 'This introduces one elephant for the first time, so use an indefinite article ("an").',
    },
    brokenLabel: 'Vowel clash — "a" before vowel sound "e"',
    fixedLabel: 'Smooth sound — "an elephant" flows naturally',
    reason: 'Use "an" before words that start with a vowel sound ("elephant", "apple", "orange").',
    tamil: '"elephant" உயிரொலியில் தொடங்குவதால் அதற்கு முன் "a" அல்ல, "an" பயன்படுத்த வேண்டும்.',
  },
  {
    id: 'bf-prep',
    category: 'Prepositions',
    sceneKind: 'catbox',
    beforeWords: ['The', 'book', 'is'],
    wrongWord: 'in',
    correctWord: 'on',
    afterWords: ['the', 'table.'],
    choices: ['in', 'on', 'behind'],
    wrongFeedback: {
      in: 'A flat table has a top surface, not walls that hold the book inside.',
      behind: '"Behind" means hidden at the back of the table, not resting on top.',
    },
    brokenLabel: 'Position mismatch — a book rests on a surface',
    fixedLabel: 'Position aligned — "on the table"',
    reason: 'Use "on" when an object rests on a flat surface like a table or shelf.',
    tamil: 'மேசையின் மேலே புத்தகம் இருப்பதால் "in" அல்ல, "on" பயன்படுத்த வேண்டும்.',
  },
  {
    id: 'bf-duration',
    category: 'Duration',
    sceneKind: 'calendar',
    beforeWords: ['I', 'have', 'lived', 'here'],
    wrongWord: 'since',
    correctWord: 'for',
    afterWords: ['five', 'years.'],
    choices: ['since', 'for', 'from'],
    wrongFeedback: {
      since: '"Since" goes with a starting point (like "since 2021"), not a duration.',
      from: '"From" needs an end point (like "from 2020 to 2025") with the present perfect.',
    },
    brokenLabel: 'Timeline mismatch — starting-point word used for a length of time',
    fixedLabel: 'Timeline solid — "for" measures five years',
    reason: 'Use "for" with a duration ("five years"); use "since" with a start date ("2021").',
    tamil: 'கால அளவைச் (five years) சொல்ல "since" அல்ல, "for" பயன்படுத்த வேண்டும்.',
  },
  {
    id: 'bf-pronoun',
    category: 'Object pronouns',
    sceneKind: 'arrow',
    beforeWords: ['He', 'gave', 'the', 'book', 'to'],
    wrongWord: 'I',
    correctWord: 'me',
    afterWords: ['.'],
    choices: ['I', 'me', 'my'],
    wrongFeedback: {
      I: '"I" is a subject pronoun — it performs the action rather than receiving it.',
      my: '"My" shows ownership (like "my book") and cannot stand alone after "to".',
    },
    brokenLabel: 'Receiver mismatch — subject pronoun used after "to"',
    fixedLabel: 'Flow connected — "me" receives the book',
    reason: 'After a preposition like "to", use the object pronoun "me", not "I".',
    tamil: 'செயலைப் பெறுபவரைச் சொல்லும்போது "I" அல்ல, "me" பயன்படுத்த வேண்டும்.',
  },
];
