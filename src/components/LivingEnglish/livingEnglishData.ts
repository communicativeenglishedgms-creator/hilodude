/**
 * Rule-based, prepared data for Living English interactive sentence studio.
 * Zero AI calls, zero quizzes. All English and Tamil strings verified for plain clarity.
 */

export type TimeTense = 'past' | 'now' | 'future';
export type PrepositionKey = 'in' | 'on' | 'under' | 'behind';
export type PolitenessLevel = 0 | 1 | 2 | 3;

export interface TimeScenario {
  id: string;
  label: string;
  subject: string;
  states: Record<
    TimeTense,
    {
      timeLabel: string;
      verb: string;
      sentenceBefore: string;
      sentenceAfter: string;
      cueWord: string;
      reason: string;
      tamil: string;
    }
  >;
}

export const TIME_SCENARIOS: TimeScenario[] = [
  {
    id: 'walk-park',
    label: 'Walk in the park',
    subject: 'Asha',
    states: {
      past: {
        timeLabel: 'Past',
        verb: 'walked',
        sentenceBefore: 'Yesterday, Asha ',
        sentenceAfter: ' to the park.',
        cueWord: 'Yesterday',
        reason: 'Add -ed when the action finished before now.',
        tamil: 'கடந்த காலத்தில் முடிந்த செயல். "Yesterday" போன்ற சொற்களுடன் இறந்தகால வினைச்சொல்லைப் பயன்படுத்துங்கள்.',
      },
      now: {
        timeLabel: 'Now',
        verb: 'is walking',
        sentenceBefore: 'Right now, Asha ',
        sentenceAfter: ' to the park.',
        cueWord: 'Right now',
        reason: 'Use is + -ing for an action happening at this moment.',
        tamil: 'இப்போது நடந்து கொண்டிருக்கும் செயல். "is + verb-ing" வடிவத்தைப் பயன்படுத்துங்கள்.',
      },
      future: {
        timeLabel: 'Future',
        verb: 'will walk',
        sentenceBefore: 'Tomorrow, Asha ',
        sentenceAfter: ' to the park.',
        cueWord: 'Tomorrow',
        reason: 'Use will + base verb for an action planned ahead.',
        tamil: 'இனி நடக்கப் போகும் செயல். "Tomorrow" போன்ற சொற்களுடன் "will + verb" பயன்படுத்துங்கள்.',
      },
    },
  },
  {
    id: 'catch-bus',
    label: 'Take the bus',
    subject: 'Karthik',
    states: {
      past: {
        timeLabel: 'Past',
        verb: 'took',
        sentenceBefore: 'This morning, Karthik ',
        sentenceAfter: ' the early bus.',
        cueWord: 'This morning',
        reason: 'Take is irregular: its past form is took, not taked.',
        tamil: '"Take" என்பது ஒழுங்கற்ற வினைச்சொல்; அதன் கடந்த கால வடிவம் "took".',
      },
      now: {
        timeLabel: 'Now',
        verb: 'is taking',
        sentenceBefore: 'Right now, Karthik ',
        sentenceAfter: ' the city bus.',
        cueWord: 'Right now',
        reason: 'Drop the final e in take before adding -ing.',
        tamil: '"take" உடன் "-ing" சேர்க்கும்போது இறுதி "e" நீங்கி "taking" என மாறும்.',
      },
      future: {
        timeLabel: 'Future',
        verb: 'will take',
        sentenceBefore: 'Next Monday, Karthik ',
        sentenceAfter: ' the express bus.',
        cueWord: 'Next Monday',
        reason: 'Will keeps the verb in its simple base form.',
        tamil: '"will" உடன் எப்போதும் அடிப்படை வினைச்சொல்லையே ("take") பயன்படுத்துங்கள்.',
      },
    },
  },
];

export interface PlaceOption {
  key: PrepositionKey;
  label: string;
  sentence: string;
  reason: string;
  tamil: string;
}

export const PLACE_OPTIONS: PlaceOption[] = [
  {
    key: 'in',
    label: 'in',
    sentence: 'The cat is in the box.',
    reason: 'Use "in" when something is inside four walls or boundaries.',
    tamil: 'பெட்டிக்கு உள்ளே இருக்கிறது என்பதைச் சொல்ல "in" பயன்படுத்துங்கள்.',
  },
  {
    key: 'on',
    label: 'on',
    sentence: 'The cat is on the box.',
    reason: 'Use "on" when something rests on top of a surface.',
    tamil: 'பெட்டியின் மேலே தொட்டுக் கொண்டிருக்கிறது என்பதைச் சொல்ல "on" பயன்படுத்துங்கள்.',
  },
  {
    key: 'under',
    label: 'under',
    sentence: 'The cat is under the box.',
    reason: 'Use "under" when something is directly below another object.',
    tamil: 'பெட்டிக்குக் கீழே இருக்கிறது என்பதைச் சொல்ல "under" பயன்படுத்துங்கள்.',
  },
  {
    key: 'behind',
    label: 'behind',
    sentence: 'The cat is behind the box.',
    reason: 'Use "behind" when something is at the back, partly hidden.',
    tamil: 'பெட்டிக்குப் பின்னால் மறைந்திருக்கிறது என்பதைச் சொல்ல "behind" பயன்படுத்துங்கள்.',
  },
];

export interface WhoDidWhatPair {
  id: 'dog-cat' | 'maya-ravi' | 'chef-guest';
  label: string;
  actorA: { id: string; name: string; articleName: string; role: string };
  actorB: { id: string; name: string; articleName: string; role: string };
  verb: string;
  actionProp: 'chase' | 'letter' | 'plate';
  reasonNormal: string;
  reasonFlipped: string;
  tamil: string;
}

export const WHO_DID_WHAT_PAIRS: WhoDidWhatPair[] = [
  {
    id: 'dog-cat',
    label: 'Dog and cat',
    actorA: { id: 'dog', name: 'Dog', articleName: 'The dog', role: 'doer' },
    actorB: { id: 'cat', name: 'Cat', articleName: 'the cat', role: 'receiver' },
    verb: 'chases',
    actionProp: 'chase',
    reasonNormal: 'Word order decides who acts: the dog comes first, so the dog is chasing.',
    reasonFlipped: 'Same verb, reversed order: now the cat acts first and chases the dog.',
    tamil: 'முதலில் வருபவரே செயலைச் செய்கிறார் (Subject). பின்னால் வருபவரே அதைப் பெறுகிறார் (Object). இடத்தை மாற்றினால் அர்த்தமே மாறிவிடும்.',
  },
  {
    id: 'maya-ravi',
    label: 'Maya and Ravi',
    actorA: { id: 'maya', name: 'Maya', articleName: 'Maya', role: 'doer' },
    actorB: { id: 'ravi', name: 'Ravi', articleName: 'Ravi', role: 'receiver' },
    verb: 'hands a note to',
    actionProp: 'letter',
    reasonNormal: 'Maya is before the verb, so she gives the note to Ravi.',
    reasonFlipped: 'Swapping names flips the giver and receiver completely.',
    tamil: 'மாயா கடிதத்தைக் கொடுத்தார் என்றால் முதலில் மாயா இருக்கிறார். இடத்தை மாற்றினால் செயலைச் செய்பவர் ரவி ஆகிவிடுவார்.',
  },
  {
    id: 'chef-guest',
    label: 'Chef and guest',
    actorA: { id: 'chef', name: 'Chef', articleName: 'The chef', role: 'doer' },
    actorB: { id: 'guest', name: 'Guest', articleName: 'the guest', role: 'receiver' },
    verb: 'serves lunch to',
    actionProp: 'plate',
    reasonNormal: 'The chef is the subject, carrying lunch toward the guest.',
    reasonFlipped: 'Now the guest is the subject, serving lunch to the chef.',
    tamil: 'சமையல்காரர் விருந்தினருக்கு உணவு பரிமாறினார். இடத்தை மாற்றினால் விருந்தினரே சமையல்காரருக்குப் பரிமாறினார் என்று அர்த்தம் மாறும்.',
  },
];

export interface PolitenessStep {
  level: PolitenessLevel;
  toneLabel: string;
  sentence: string;
  context: string;
  reactionTitle: string;
  reactionNote: string;
  tamil: string;
}

export const POLITENESS_STEPS: PolitenessStep[] = [
  {
    level: 0,
    toneLabel: 'Blunt command',
    sentence: 'Give me water.',
    context: 'Sounds demanding to strangers, teachers, or coworkers.',
    reactionTitle: 'Listener feels rushed',
    reactionNote: 'No softening word or please makes it sound like an order.',
    tamil: 'நேரடியாகக் கட்டளையிடும் தொனி. நெருங்கிய நண்பர்கள் தவிர மற்றவர்களிடம் இது கடுமையாகத் தோன்றும்.',
  },
  {
    level: 1,
    toneLabel: 'Casual ask',
    sentence: 'Can I have water?',
    context: 'Fine at home or with close friends.',
    reactionTitle: 'Listener listens',
    reactionNote: 'Turning it into a question softens the tone immediately.',
    tamil: 'சாதாரணமான கேள்வி. வீடு அல்லது நண்பர்களிடம் பயன்படுத்தலாம்.',
  },
  {
    level: 2,
    toneLabel: 'Polite request',
    sentence: 'Could I have some water, please?',
    context: 'Natural and respectful in cafes, classrooms, and offices.',
    reactionTitle: 'Listener gladly helps',
    reactionNote: '"Could" and "please" signal respect and invite a warm reply.',
    tamil: 'மரியாதையான வேண்டுகோள். "Could" மற்றும் "please" சேர்ப்பதால் கேட்பவர்களுக்கு நல்ல உணர்வு கிடைக்கும்.',
  },
  {
    level: 3,
    toneLabel: 'Formal request',
    sentence: 'Would you mind bringing me a glass of water, please?',
    context: 'Best for formal meetings, hosts, or hospitality settings.',
    reactionTitle: 'Listener smiles warmly',
    reactionNote: '"Would you mind + -ing" shows extra care for the other person’s time.',
    tamil: 'மிகவும் மரியாதையான அலுவலக அல்லது விருந்தினர் உரையாடல் வடிவம்.',
  },
];

export interface BreakAndFixItem {
  id: string;
  sceneKind: 'clock' | 'chairs' | 'arrow' | 'calendar' | 'catbox';
  beforeWords: string[];
  wrongWord: string;
  correctWord: string;
  afterWords: string[];
  distractorWord: string;
  brokenLabel: string;
  fixedLabel: string;
  reason: string;
  tamil: string;
}

export const BREAK_AND_FIX_ITEMS: BreakAndFixItem[] = [
  {
    id: 'bf-past',
    sceneKind: 'clock',
    beforeWords: ['Yesterday', 'I'],
    wrongWord: 'go',
    correctWord: 'went',
    afterWords: ['to', 'the', 'park.'],
    distractorWord: 'goes',
    brokenLabel: 'Clock split — tense clash',
    fixedLabel: 'Clock aligned — past tense matches yesterday',
    reason: '"Yesterday" places the event in the past, so "go" must become "went".',
    tamil: '"Yesterday" கடந்த காலம் என்பதால் "go" அல்ல, "went" என்று சொல்ல வேண்டும்.',
  },
  {
    id: 'bf-agree',
    sceneKind: 'chairs',
    beforeWords: ['She'],
    wrongWord: 'are',
    correctWord: 'is',
    afterWords: ['reading', 'a', 'book.'],
    distractorWord: 'were',
    brokenLabel: 'Balance broken — singular subject with plural verb',
    fixedLabel: 'Balanced — singular subject matches "is"',
    reason: '"She" is one person, so pair it with the singular verb "is".',
    tamil: '"She" ஒருமை என்பதால் "are" அல்ல, "is" பயன்படுத்த வேண்டும்.',
  },
  {
    id: 'bf-pronoun',
    sceneKind: 'arrow',
    beforeWords: ['He', 'gave', 'the', 'book', 'to'],
    wrongWord: 'I',
    correctWord: 'me',
    afterWords: ['.'],
    distractorWord: 'my',
    brokenLabel: 'Arrow bent backward — subject pronoun used as receiver',
    fixedLabel: 'Arrow connected — object pronoun receives the book',
    reason: 'After "to", use the object form "me", not the subject form "I".',
    tamil: 'செயலைப் பெறுபவரைச் சொல்லும்போது "I" அல்ல, "me" பயன்படுத்த வேண்டும்.',
  },
  {
    id: 'bf-duration',
    sceneKind: 'calendar',
    beforeWords: ['I', 'have', 'lived', 'here'],
    wrongWord: 'since',
    correctWord: 'for',
    afterWords: ['five', 'years.'],
    distractorWord: 'from',
    brokenLabel: 'Timeline cracked — starting-point word used with duration',
    fixedLabel: 'Timeline solid — "for" measures a length of time',
    reason: 'Use "for" with a length of time (five years); use "since" with a start date.',
    tamil: 'கால அளவைச் (five years) சொல்ல "since" அல்ல, "for" பயன்படுத்த வேண்டும்.',
  },
  {
    id: 'bf-third',
    sceneKind: 'catbox',
    beforeWords: ['The', 'cat'],
    wrongWord: 'sit',
    correctWord: 'sits',
    afterWords: ['on', 'the', 'box.'],
    distractorWord: 'sitting',
    brokenLabel: 'Platform tilted — missing -s on singular present verb',
    fixedLabel: 'Platform level — "sits" agrees with "the cat"',
    reason: 'In the present simple, add "-s" after one person, animal, or thing.',
    tamil: '"The cat" ஒருமை என்பதால் நிகழ்காலத்தில் "sit" உடன் "-s" சேர்த்து "sits" எனச் சொல்ல வேண்டும்.',
  },
];
