export interface GrammarBubbleWord {
  word: string;
  meaning: string;
  tamil: string;
}

export interface GrammarSpeechBubble {
  speaker: string;
  text: string;
  /** Words/phrases inside `text` that should be tappable highlights */
  highlights: GrammarBubbleWord[];
  /** Approximate placement on the 4:3 panel (percent) */
  positionClass: string;
}

export interface GrammarMapQuestion {
  id: string;
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
  tamilHint: string;
}

export interface GrammarMapSection {
  id: string;
  order: number;
  slug: string;
  title: string;
  shortLabel: string;
  subtitle: string;
  /** Relative path under /public, or null if not yet generated (hidden slot). */
  panelSrc: string | null;
  panelAlt: string;
  /** Short description for missing-art reporting */
  artSpec: string;
  bubbles: GrammarSpeechBubble[];
  ruleTitle: string;
  ruleSummary: string;
  tamilRule: string;
  examples: Array<{ en: string; focus: string; ta: string }>;
  questions: GrammarMapQuestion[];
}

export const GRAMMAR_MAP_SECTIONS: GrammarMapSection[] = [
  {
    id: '01-noun',
    order: 1,
    slug: 'noun',
    title: 'Nouns',
    shortLabel: '01 Noun',
    subtitle: 'Naming people, places, animals, and things',
    panelSrc: '/manga/noun.webp',
    panelAlt: 'An otter explorer opening a wooden treasure chest filled with a map, key, and compass inside a ship cabin.',
    artSpec: 'Treasure adventure, ink & watercolour; young otter explorer opens chest with map, key & compass',
    bubbles: [
      {
        speaker: 'Otter',
        text: 'A map, a key, and a brass compass!',
        highlights: [
          { word: 'map', meaning: 'A noun that names a thing you read to find places.', tamil: 'வரைபடம் (பெயர்ச்சொல்)' },
          { word: 'key', meaning: 'A noun that names a tool to open a lock.', tamil: 'சாவி (பெயர்ச்சொல்)' },
          { word: 'compass', meaning: 'A noun that names an object showing direction.', tamil: 'திசைகாட்டி (பெயர்ச்சொல்)' },
        ],
        positionClass: 'top-3 right-3 sm:top-5 sm:right-5 max-w-[230px]',
      },
      {
        speaker: 'Note',
        text: 'Every treasure chest hides useful things.',
        highlights: [
          { word: 'chest', meaning: 'A common noun for a large storage box.', tamil: 'பெட்டி' },
          { word: 'things', meaning: 'Nouns name people, places, animals, or things.', tamil: 'பொருட்கள்' },
        ],
        positionClass: 'bottom-3 left-3 sm:bottom-5 sm:left-5 max-w-[240px]',
      },
    ],
    ruleTitle: 'What is a noun?',
    ruleSummary: 'A noun names a person, place, animal, thing, or idea. Special names like Chennai or Aarav always start with a capital letter.',
    tamilRule: 'Noun என்பது பெயர்ச்சொல். மனிதர், இடம், விலங்கு, பொருள் அல்லது கருத்து ஆகியவற்றின் பெயரை குறிக்கிறது.',
    examples: [
      { en: 'The otter opened the old chest.', focus: 'otter, chest', ta: 'நீர்நாய் பழைய பெட்டியைத் திறந்தது.' },
      { en: 'We sailed from Chennai to an island.', focus: 'Chennai, island', ta: 'நாங்கள் சென்னையிலிருந்து ஒரு தீவுக்கு பயணம் செய்தோம்.' },
      { en: 'Bravery helped the young explorer.', focus: 'Bravery, explorer', ta: 'தைரியம் இளம் ஆய்வாளருக்கு உதவியது.' },
    ],
    questions: [
      {
        id: 'n1',
        prompt: 'Which word is a noun in: "The small otter held a shiny key."?',
        options: ['small', 'held', 'key', 'shiny'],
        answer: 'key',
        explanation: 'A key is a physical object (thing), so it is a noun.',
        tamilHint: 'பொருளின் பெயரைக் குறிக்கும் சொல்லைத் தேர்ந்தெடுக்கவும்.',
      },
      {
        id: 'n2',
        prompt: 'Which sentence capitalizes the proper noun correctly?',
        options: [
          'My uncle works in madurai.',
          'My uncle works in Madurai.',
          'My Uncle works In madurai.',
          'my uncle works in madurai.',
        ],
        answer: 'My uncle works in Madurai.',
        explanation: 'Specific city names like Madurai are proper nouns and start with a capital letter.',
        tamilHint: 'ஊர் பெயர் (Proper Noun) பெரிய எழுத்தில் தொடங்க வேண்டும்.',
      },
      {
        id: 'n3',
        prompt: 'Choose the idea (abstract) noun:',
        options: ['table', 'honesty', 'run', 'bright'],
        answer: 'honesty',
        explanation: 'Honesty names a quality/idea you cannot touch.',
        tamilHint: 'கண்ணால் பார்க்க முடியாத பண்புப்பெயர்.',
      },
      {
        id: 'n4',
        prompt: 'Pick the noun that names a place:',
        options: ['library', 'quickly', 'jump', 'purple'],
        answer: 'library',
        explanation: 'A library is a place where books are kept.',
        tamilHint: 'ஒரு இடத்தைக் குறிக்கும் சொல்.',
      },
    ],
  },
  {
    id: '02-pronoun',
    order: 2,
    slug: 'pronoun',
    title: 'Pronouns',
    shortLabel: '02 Pronoun',
    subtitle: 'Using I, you, he, she, it, we, and they instead of repeating names',
    panelSrc: '/manga/pronoun.webp',
    panelAlt: 'A panda student pointing to herself in a sunlit classroom while a duck classmate and squirrel classmate laugh happily.',
    artSpec: 'School comedy, clean bright slice-of-life; panda girl points to herself while two classmates laugh',
    bubbles: [
      {
        speaker: 'Panda',
        text: 'I brought the chalk! You two forgot?',
        highlights: [
          { word: 'I', meaning: 'Pronoun used when talking about yourself.', tamil: 'நான்' },
          { word: 'You', meaning: 'Pronoun used for the person or people you speak to.', tamil: 'நீ / நீங்கள்' },
        ],
        positionClass: 'top-3 left-1/2 -translate-x-1/2 max-w-[260px]',
      },
      {
        speaker: 'Duck',
        text: 'They always joke, but she is right!',
        highlights: [
          { word: 'They', meaning: 'Pronoun for more than one person or thing.', tamil: 'அவர்கள்' },
          { word: 'she', meaning: 'Pronoun replacing a girl’s or woman’s name.', tamil: 'அவள்' },
        ],
        positionClass: 'bottom-3 right-3 sm:bottom-5 sm:right-5 max-w-[240px]',
      },
    ],
    ruleTitle: 'Replacing repeated nouns',
    ruleSummary: 'Pronouns take the place of nouns so your sentences sound smooth and natural instead of repeating the same name.',
    tamilRule: 'ஒரே பெயரை மீண்டும் மீண்டும் சொல்லாமல், அதற்கு பதிலாக I, you, he, she, it, we, they போன்ற பிரதிப்பெயர்களை பயன்படுத்துகிறோம்.',
    examples: [
      { en: 'Meena smiled. She solved the puzzle.', focus: 'She', ta: 'மீனா சிரித்தாள். அவள் புதிரை தீர்த்தாள்.' },
      { en: 'Ravi and I study together. We love English.', focus: 'We', ta: 'ரவியும் நானும் சேர்ந்து படிக்கிறோம். எங்களுக்கு ஆங்கிலம் பிடிக்கும்.' },
      { en: 'Look at the desks. They are very clean.', focus: 'They', ta: 'மேசைகளைப் பார். அவை மிகவும் சுத்தமாக உள்ளன.' },
    ],
    questions: [
      {
        id: 'p1',
        prompt: 'Replace the underlined words: "Arun and Kavya are ready for class."',
        options: ['He', 'She', 'They', 'It'],
        answer: 'They',
        explanation: 'Use "They" for two or more other people.',
        tamilHint: 'இருவர் அல்லது அதற்கு மேற்பட்டவர்களைக் குறிக்க எதைப் பயன்படுத்தலாம்?',
      },
      {
        id: 'p2',
        prompt: 'Choose the best pronoun: "___ finished my homework early today."',
        options: ['I', 'Me', 'Him', 'Her'],
        answer: 'I',
        explanation: 'Use subject pronoun "I" before the verb finished.',
        tamilHint: 'செயலைச் செய்பவர் இடத்தில் (subject) எந்தச் சொல் வரும்?',
      },
      {
        id: 'p3',
        prompt: 'Which pronoun replaces "the new bag"?',
        options: ['He', 'She', 'It', 'We'],
        answer: 'It',
        explanation: 'Use "it" for a single object or non-human thing.',
        tamilHint: 'ஒரு பொருளைக் குறிக்கப் பயன்படும் சொல்.',
      },
      {
        id: 'p4',
        prompt: 'Pick the sentence with the right pronoun:',
        options: [
          'Her goes to the park.',
          'She goes to the park.',
          'Them go to the park.',
          'Us are leaving now.',
        ],
        answer: 'She goes to the park.',
        explanation: '"She" is the correct subject pronoun.',
        tamilHint: 'சரியான subject pronoun உள்ள வாக்கியத்தைத் தேர்ந்தெடுக்கவும்.',
      },
    ],
  },
  {
    id: '03-verb',
    order: 3,
    slug: 'verb',
    title: 'Verbs',
    shortLabel: '03 Verb',
    subtitle: 'Action words that drive every sentence forward',
    panelSrc: '/manga/verb.webp',
    panelAlt: 'A cheetah soccer player leaping mid-air with speed lines to kick a soccer ball on a stadium field.',
    artSpec: 'Sports, sharp motion lines/high contrast; cheetah boy jumps to kick a ball',
    bubbles: [
      {
        speaker: 'Cheetah',
        text: 'Watch me leap and kick the ball!',
        highlights: [
          { word: 'leap', meaning: 'Action verb meaning to jump high and far.', tamil: 'தாவிக்குதி' },
          { word: 'kick', meaning: 'Action verb meaning to strike with your foot.', tamil: 'உதை' },
        ],
        positionClass: 'top-3 left-3 sm:top-5 sm:left-5 max-w-[235px]',
      },
    ],
    ruleTitle: 'Verbs show action or state',
    ruleSummary: 'Every complete sentence needs a verb. Action verbs tell what someone does (run, jump, write), while linking verbs tell what something is (am, is, are).',
    tamilRule: 'Verb என்பது வினைச்சொல். ஒரு நபர் அல்லது பொருள் என்ன செய்கிறது என்பதைக் குறிக்கும் (kick, jump, read).',
    examples: [
      { en: 'The cheetah sprints down the field.', focus: 'sprints', ta: 'சிறுத்தை மைதானத்தில் வேகமாக ஓடுகிறது.' },
      { en: 'I write five English lines daily.', focus: 'write', ta: 'நான் தினமும் ஐந்து ஆங்கில வரிகள் எழுதுகிறேன்.' },
      { en: 'They are ready for the match.', focus: 'are', ta: 'அவர்கள் போட்டிக்கு தயாராக இருக்கிறார்கள்.' },
    ],
    questions: [
      {
        id: 'v1',
        prompt: 'Find the action verb: "The player jumped over the line."',
        options: ['player', 'jumped', 'over', 'line'],
        answer: 'jumped',
        explanation: '"Jumped" tells what action the player performed.',
        tamilHint: 'என்ன செயல் நடந்தது என்பதைக் காட்டும் சொல்.',
      },
      {
        id: 'v2',
        prompt: 'Pick the sentence with a linking verb:',
        options: [
          'Kiran runs fast.',
          'The sky is clear.',
          'Maya paints birds.',
          'We clap loudly.',
        ],
        answer: 'The sky is clear.',
        explanation: '"Is" connects the subject (sky) to its description (clear).',
        tamilHint: 'இருக்கிறது/உள்ளது என்பதை இணைக்கும் verb (am/is/are).',
      },
      {
        id: 'v3',
        prompt: 'Choose the right verb: "She ___ football every evening."',
        options: ['play', 'plays', 'playing', 'played to'],
        answer: 'plays',
        explanation: 'With "she" in present simple, add -s to the verb.',
        tamilHint: 'He/She/It உடன் சாதாரண நிகழ்காலத்தில் verb உடன் -s சேர்க்க வேண்டும்.',
      },
      {
        id: 'v4',
        prompt: 'Which word is NOT a verb?',
        options: ['kick', 'think', 'smile', 'wooden'],
        answer: 'wooden',
        explanation: '"Wooden" is an adjective describing a material, not an action.',
        tamilHint: 'செயல் அல்லாத சொல்லைத் தேர்ந்தெடுக்கவும்.',
      },
    ],
  },
  {
    id: '04-adjective',
    order: 4,
    slug: 'adjective',
    title: 'Adjectives',
    shortLabel: '04 Adjective',
    subtitle: 'Describing colour, size, taste, and feelings clearly',
    panelSrc: '/manga/adjective.webp',
    panelAlt: 'A smiling brown bear chef in a white apron holding a large platter of steaming golden noodles.',
    artSpec: 'Cooking, soft glossy warm food art; bear chef presents huge steaming dish',
    bubbles: [
      {
        speaker: 'Bear Chef',
        text: 'One huge platter of hot, savory noodles!',
        highlights: [
          { word: 'huge', meaning: 'Adjective describing a very large size.', tamil: 'மிகப்பெரிய' },
          { word: 'hot', meaning: 'Adjective describing temperature.', tamil: 'சூடான' },
          { word: 'savory', meaning: 'Adjective describing rich, tasty flavour.', tamil: 'சுவையான' },
        ],
        positionClass: 'top-3 left-3 sm:top-5 sm:left-5 max-w-[250px]',
      },
    ],
    ruleTitle: 'Paint pictures with describing words',
    ruleSummary: 'An adjective describes a noun or pronoun. It tells what kind, how big, what colour, or how many. Place it right before the noun or after is/are.',
    tamilRule: 'Adjective என்பது பெயரடை. ஒரு பெயர்ச்சொல்லின் அளவு, நிறம், சுவை அல்லது தன்மையை விவரிக்க உதவுகிறது.',
    examples: [
      { en: 'The bear baked sweet bread.', focus: 'sweet', ta: 'கரடி இனிப்பான ரொட்டி சுட்டது.' },
      { en: 'This soup smells fresh and spicy.', focus: 'fresh, spicy', ta: 'இந்த சூப் புத்துணர்வாகவும் காரமாகவும் மணக்கிறது.' },
      { en: 'Three wooden bowls sit on the counter.', focus: 'Three, wooden', ta: 'மேசை மீது மூன்று மரக் கிண்ணங்கள் உள்ளன.' },
    ],
    questions: [
      {
        id: 'adj1',
        prompt: 'Which word is the adjective in: "The chef served crispy snacks."?',
        options: ['chef', 'served', 'crispy', 'snacks'],
        answer: 'crispy',
        explanation: '"Crispy" describes the texture of the snacks.',
        tamilHint: 'பொருளின் தன்மையைக் கூறும் சொல்.',
      },
      {
        id: 'adj2',
        prompt: 'Choose the best adjective to complete: "The ___ lemon made me blink."',
        options: ['sour', 'sing', 'slowly', 'above'],
        answer: 'sour',
        explanation: '"Sour" is a taste adjective describing the lemon.',
        tamilHint: 'எலுமிச்சையின் சுவையை விவரிக்கும் சொல்.',
      },
      {
        id: 'adj3',
        prompt: 'How many adjectives are in "A tall, friendly teacher smiled."?',
        options: ['0', '1', '2', '3'],
        answer: '2',
        explanation: '"Tall" and "friendly" both describe the teacher.',
        tamilHint: 'ஆசிரியரை விவரிக்கும் சொற்களை எண்ணுங்கள்.',
      },
      {
        id: 'adj4',
        prompt: 'Which word describes colour?',
        options: ['quietly', 'emerald', 'arrive', 'because'],
        answer: 'emerald',
        explanation: '"Emerald" describes a bright green colour.',
        tamilHint: 'நிறத்தைக் குறிக்கும் சொல்.',
      },
    ],
  },
  {
    id: '05-adverb',
    order: 5,
    slug: 'adverb',
    title: 'Adverbs',
    shortLabel: '05 Adverb',
    subtitle: 'Showing how, when, or where an action happens',
    panelSrc: '/manga/adverb.webp',
    panelAlt: 'A black and white cat ninja leaping silently across moonlit rooftops with a teal scarf.',
    artSpec: 'Ninja action, black brush strokes + 1 accent colour; cat ninja moves silently across rooftop at night',
    bubbles: [
      {
        speaker: 'Cat',
        text: 'Step quietly and leap swiftly across the tiles.',
        highlights: [
          { word: 'quietly', meaning: 'Adverb showing how to step — without making noise.', tamil: 'அமைதியாக' },
          { word: 'swiftly', meaning: 'Adverb showing how to leap — fast and smoothly.', tamil: 'விரைவாக' },
        ],
        positionClass: 'top-3 left-3 sm:top-5 sm:left-5 max-w-[255px]',
      },
    ],
    ruleTitle: 'Describe the action',
    ruleSummary: 'An adverb modifies a verb, telling how, when, or where it happens. Many "how" adverbs end in -ly (carefully, quietly, quickly).',
    tamilRule: 'Adverb என்பது வினையடை. ஒரு செயல் எப்படி, எப்போது, எங்கு நடந்தது என்பதைக் கூறுகிறது. பல சொற்கள் -ly இல் முடியும்.',
    examples: [
      { en: 'The cat landed softly on the roof.', focus: 'softly', ta: 'பூனை கூரையில் மென்மையாக இறங்கியது.' },
      { en: 'Please listen carefully during class.', focus: 'carefully', ta: 'வகுப்பில் தயவுசெய்து கவனமாக கேளுங்கள்.' },
      { en: 'She finished her test early.', focus: 'early', ta: 'அவள் தேர்வை சீக்கிரமாக முடித்தாள்.' },
    ],
    questions: [
      {
        id: 'adv1',
        prompt: 'Which word is an adverb in: "The ninja moved silently past the gate."?',
        options: ['ninja', 'moved', 'silently', 'gate'],
        answer: 'silently',
        explanation: '"Silently" tells how the ninja moved.',
        tamilHint: 'எப்படி நகர்ந்தான் என்பதைச் சொல்லும் சொல்.',
      },
      {
        id: 'adv2',
        prompt: 'Choose the right adverb: "Carry the glass bowl ___."',
        options: ['careful', 'carefully', 'care', 'caring'],
        answer: 'carefully',
        explanation: 'Use the adverb "carefully" to describe the verb "carry".',
        tamilHint: 'செயலை (carry) விவரிக்க -ly வடிவத்தைத் தேர்ந்தெடுக்கவும்.',
      },
      {
        id: 'adv3',
        prompt: 'Which adverb tells WHEN something happened?',
        options: ['loudly', 'yesterday', 'inside', 'neatly'],
        answer: 'yesterday',
        explanation: '"Yesterday" tells the time (when).',
        tamilHint: 'நேரத்தைக் (எப்போது) குறிக்கும் சொல்.',
      },
      {
        id: 'adv4',
        prompt: 'Turn the adjective "quick" into an adverb:',
        options: ['quicker', 'quickest', 'quickly', 'quickness'],
        answer: 'quickly',
        explanation: 'Add -ly to make the adverb "quickly".',
        tamilHint: 'வேகமாக என்பதை ஆங்கிலத்தில் எப்படிச் சொல்வது?',
      },
    ],
  },
  {
    id: '06-preposition',
    order: 6,
    slug: 'preposition',
    title: 'Prepositions',
    shortLabel: '06 Preposition',
    subtitle: 'Exact place and time words like in, on, under, and behind',
    panelSrc: '/manga/preposition.webp',
    panelAlt: 'A red fox detective inspecting a dim study room with a wooden box under a table and a mouse peeking from behind a curtain.',
    artSpec: 'Mystery, noir heavy shadows; fox detective, box under table, mouse behind curtain',
    bubbles: [
      {
        speaker: 'Fox Detective',
        text: 'One box under the table... and someone behind the curtain!',
        highlights: [
          { word: 'under', meaning: 'Preposition showing a position lower than something else.', tamil: 'கீழே' },
          { word: 'behind', meaning: 'Preposition showing a position at the back of something.', tamil: 'பின்னால்' },
        ],
        positionClass: 'top-3 right-3 sm:top-5 sm:right-5 max-w-[265px]',
      },
    ],
    ruleTitle: 'Show where and when',
    ruleSummary: 'Prepositions connect nouns to other words to show exact position (in, on, under, behind, beside) or time (at 7 PM, on Monday, in June).',
    tamilRule: 'Preposition என்பது இடம் அல்லது நேரத்தின் தொடர்பைக் காட்டும் சொல் (in = உள்ளே, on = மேலே, under = கீழே, behind = பின்னால்).',
    examples: [
      { en: 'The lamp is on the wooden desk.', focus: 'on', ta: 'விளக்கு மர மேசையின் மேல் உள்ளது.' },
      { en: 'The box sits under the table.', focus: 'under', ta: 'பெட்டி மேசையின் கீழே இருக்கிறது.' },
      { en: 'A tiny mouse hid behind the curtain.', focus: 'behind', ta: 'சிறிய எலி திரைக்குப் பின்னால் ஒளிந்தது.' },
    ],
    questions: [
      {
        id: 'pr1',
        prompt: 'Look at the scene: where is the wooden box?',
        options: ['on the table', 'under the table', 'above the lamp', 'in the sky'],
        answer: 'under the table',
        explanation: '"Under" means below or beneath the table.',
        tamilHint: 'மேசைக்கு கீழே இருப்பதை எப்படிச் சொல்வது?',
      },
      {
        id: 'pr2',
        prompt: 'Choose the right preposition: "The mouse is hiding ___ the curtain."',
        options: ['behind', 'between', 'since', 'until'],
        answer: 'behind',
        explanation: '"Behind" means at the back side of the curtain.',
        tamilHint: 'திரைக்குப் பின்னால் என்பதைக் குறிக்கும் சொல்.',
      },
      {
        id: 'pr3',
        prompt: 'Pick the correct time preposition: "School starts ___ 8:30 AM."',
        options: ['in', 'on', 'at', 'under'],
        answer: 'at',
        explanation: 'Use "at" for exact clock times.',
        tamilHint: 'சரியான நேரத்தைக் (clock time) குறிக்க எதைப் பயன்படுத்துவது?',
      },
      {
        id: 'pr4',
        prompt: 'Pick the right preposition: "The pens are ___ the drawer."',
        options: ['in', 'at', 'over', 'after'],
        answer: 'in',
        explanation: 'Use "in" when something is enclosed inside a space.',
        tamilHint: 'டிராயருக்கு உள்ளே இருப்பதைக் குறிக்கும் சொல்.',
      },
    ],
  },
  {
    id: '07-conjunction',
    order: 7,
    slug: 'conjunction',
    title: 'Conjunctions',
    shortLabel: '07 Conjunction',
    subtitle: 'Joining ideas smoothly with and, but, because, and so',
    panelSrc: null,
    panelAlt: 'A rabbit and a tortoise sharing one umbrella together in gentle rain.',
    artSpec: 'Friendship drama, gentle pastel shading; rabbit & tortoise share one umbrella in rain',
    bubbles: [
      {
        speaker: 'Rabbit',
        text: 'It is raining, so stay close and share this umbrella!',
        highlights: [
          { word: 'so', meaning: 'Shows a result or effect.', tamil: 'அதனால்' },
          { word: 'and', meaning: 'Joins two similar ideas together.', tamil: 'மற்றும்' },
        ],
        positionClass: 'top-3 left-3',
      },
    ],
    ruleTitle: 'Build longer, smoother sentences',
    ruleSummary: 'Conjunctions link words or clauses: "and" adds ideas, "but" shows contrast, "because" gives a reason, and "so" shows the result.',
    tamilRule: 'Conjunction என்பது இணைப்புச் சொல். இரண்டு வாக்கியங்களை இணைக்க and, but, because, so ஆகியவற்றை பயன்படுத்துகிறோம்.',
    examples: [
      { en: 'It started raining, so we opened the umbrella.', focus: 'so', ta: 'மழை பெய்ய ஆரம்பித்தது, அதனால் நாங்கள் குடையை திறந்தோம்.' },
      { en: 'The tortoise was slow, but he kept walking.', focus: 'but', ta: 'ஆமை மெதுவாக இருந்தது, ஆனால் தொடர்ந்து நடந்தது.' },
      { en: 'We smiled because we helped each other.', focus: 'because', ta: 'நாங்கள் ஒருவருக்கொருவர் உதவியதால் சிரித்தோம்.' },
    ],
    questions: [
      {
        id: 'c1',
        prompt: 'Choose the right word: "I was tired, ___ I finished my reading."',
        options: ['and', 'but', 'because', 'or'],
        answer: 'but',
        explanation: 'Use "but" to connect two contrasting ideas.',
        tamilHint: 'எதிர்பாராத மாறுபாட்டைக் காட்டும் இணைப்புச் சொல்.',
      },
      {
        id: 'c2',
        prompt: 'Join with the right reason word: "She brought a coat ___ it was cold."',
        options: ['so', 'but', 'because', 'and'],
        answer: 'because',
        explanation: '"Because" introduces the reason why she brought a coat.',
        tamilHint: 'காரணத்தைக் கூறும் சொல்.',
      },
      {
        id: 'c3',
        prompt: 'Choose the result word: "He studied well, ___ he passed easily."',
        options: ['so', 'because', 'but', 'yet'],
        answer: 'so',
        explanation: '"So" introduces the result of studying well.',
        tamilHint: 'விளைவைக் (result) குறிக்கும் சொல்.',
      },
      {
        id: 'c4',
        prompt: 'Fill in the blank: "Would you like tea ___ water?"',
        options: ['because', 'or', 'so', 'but'],
        answer: 'or',
        explanation: 'Use "or" when offering a choice between options.',
        tamilHint: 'இரண்டில் ஒன்றைத் தேர்ந்தெடுக்கக் கேட்கும் சொல்.',
      },
    ],
  },
  {
    id: '08-interjection',
    order: 8,
    slug: 'interjection',
    title: 'Interjections',
    shortLabel: '08 Interjection',
    subtitle: 'Short expressive words like Wow, Oh, Oops, and Hurray',
    panelSrc: null,
    panelAlt: 'A surprised frog reacting in gag-comedy style as a giant cake tips over.',
    artSpec: 'Gag comedy, thick outlines/exaggerated faces; frog shocked as giant cake falls',
    bubbles: [
      {
        speaker: 'Frog',
        text: 'Oops! Oh no, the giant cake is slipping!',
        highlights: [
          { word: 'Oops!', meaning: 'Used when a small accident or mistake happens.', tamil: 'அடடா! (தவறு)' },
          { word: 'Oh no', meaning: 'Shows sudden worry or surprise.', tamil: 'ஐயோ!' },
        ],
        positionClass: 'top-3 left-3',
      },
    ],
    ruleTitle: 'Show sudden feeling',
    ruleSummary: 'An interjection is a short word or sound that expresses sudden joy, surprise, relief, or a mistake. Strong interjections often take an exclamation mark (!).',
    tamilRule: 'Interjection என்பது திடீர் உணர்ச்சிகளை (ஆச்சரியம், மகிழ்ச்சி, வருத்தம்) வெளிப்படுத்தும் சொல்: Wow!, Oops!, Hurray!.',
    examples: [
      { en: 'Wow! That painting looks amazing.', focus: 'Wow!', ta: 'ஆஹா! அந்த ஓவியம் அற்புதமாக இருக்கிறது.' },
      { en: 'Oops! I dropped my pencil.', focus: 'Oops!', ta: 'அடடா! என் பென்சிலைக் கீழே போட்டுவிட்டேன்.' },
      { en: 'Hurray! Our team won the match.', focus: 'Hurray!', ta: 'ஹுர்ரே! எங்கள் அணி போட்டியில் வென்றது.' },
    ],
    questions: [
      {
        id: 'int1',
        prompt: 'What do you say when you spill water by mistake?',
        options: ['Hurray!', 'Oops!', 'Bravo!', 'Hush!'],
        answer: 'Oops!',
        explanation: '"Oops!" expresses a small, sudden mistake.',
        tamilHint: 'தவறுதலாக ஏதேனும் நடந்தால் சொல்வது.',
      },
      {
        id: 'int2',
        prompt: 'Pick the word that shows excitement after winning:',
        options: ['Ouch!', 'Hurray!', 'Alas!', 'Oops!'],
        answer: 'Hurray!',
        explanation: '"Hurray!" celebrates a win or good news.',
        tamilHint: 'வெற்றியைக் கொண்டாடப் பயன்படும் சொல்.',
      },
      {
        id: 'int3',
        prompt: 'Which word expresses amazement at something impressive?',
        options: ['Wow!', 'Shh!', 'Oops!', 'Hmm'],
        answer: 'Wow!',
        explanation: '"Wow!" shows wonder and admiration.',
        tamilHint: 'வியப்பைக் காட்டும் சொல்.',
      },
      {
        id: 'int4',
        prompt: 'What punctuation mark often follows a strong interjection?',
        options: ['Comma (,)', 'Exclamation mark (!)', 'Semicolon (;)', 'Hyphen (-)'],
        answer: 'Exclamation mark (!)',
        explanation: 'Strong feelings are marked with "!".',
        tamilHint: 'உணர்ச்சிக் குறியைத் தேர்ந்தெடுக்கவும்.',
      },
    ],
  },
  {
    id: '09-articles',
    order: 9,
    slug: 'articles',
    title: 'Articles',
    shortLabel: '09 Articles',
    subtitle: 'Choosing cleanly between a, an, and the',
    panelSrc: null,
    panelAlt: 'An owl wizard holding an apple beside a glowing egg in storybook engraving style.',
    artSpec: 'Fantasy, storybook engraving; owl wizard holds an apple beside a glowing egg',
    bubbles: [
      {
        speaker: 'Owl',
        text: 'Place an apple beside the glowing egg.',
        highlights: [
          { word: 'an', meaning: 'Used before a singular noun starting with a vowel sound.', tamil: 'ஒரு (உயிரொலி முன்)' },
          { word: 'the', meaning: 'Used for a specific, already-known thing.', tamil: 'அந்த (குறிப்பிட்ட)' },
        ],
        positionClass: 'top-3 left-3',
      },
    ],
    ruleTitle: 'A, an, or the?',
    ruleSummary: 'Use "a" before consonant sounds (a book, a university), "an" before vowel sounds (an apple, an hour), and "the" when pointing to a specific or unique thing (the sun, the egg we saw).',
    tamilRule: 'உயிரொலி முன் "an", மெய்யொலி முன் "a", குறிப்பிட்ட அல்லது ஒன்றே ஒன்றான பொருள் முன் "the" பயன்படுத்த வேண்டும்.',
    examples: [
      { en: 'I saw an owl in a tall tree.', focus: 'an, a', ta: 'உயரமான மரத்தில் ஒரு ஆந்தையைப் பார்த்தேன்.' },
      { en: 'Please pass me an honest answer.', focus: 'an', ta: 'தயவுசெய்து நேர்மையான பதிலைத் தாருங்கள்.' },
      { en: 'The moon glows brightly tonight.', focus: 'The', ta: 'இன்று இரவு நிலா பிரகாசமாக ஒளிர்கிறது.' },
    ],
    questions: [
      {
        id: 'art1',
        prompt: 'Fill in: "She waited for ___ hour outside the hall."',
        options: ['a', 'an', 'the', 'no article'],
        answer: 'an',
        explanation: 'The "h" in hour is silent, so it starts with a vowel sound ("our").',
        tamilHint: 'hour என்பதில் h உச்சரிக்கப்படாது (உயிரொலி).',
      },
      {
        id: 'art2',
        prompt: 'Fill in: "He packed ___ apple and a bottle of water."',
        options: ['a', 'an', 'the', 'many'],
        answer: 'an',
        explanation: '"Apple" begins with the vowel sound /a/.',
        tamilHint: 'Apple உயிரொலியில் தொடங்குகிறது.',
      },
      {
        id: 'art3',
        prompt: 'Which article fits a unique thing: "___ sun rises in the east."?',
        options: ['A', 'An', 'The', 'Some'],
        answer: 'The',
        explanation: 'There is only one sun, so use "The".',
        tamilHint: 'ஒன்றே ஒன்றான பொருளுக்கு எதைப் பயன்படுத்தலாம்?',
      },
      {
        id: 'art4',
        prompt: 'Choose the right phrase:',
        options: ['a university', 'an university', 'an book', 'a egg'],
        answer: 'a university',
        explanation: '"University" starts with the consonant sound /yoo/, so use "a".',
        tamilHint: 'University என்பது "யூ" என்ற மெய்யொலியில் தொடங்குகிறது.',
      },
    ],
  },
  {
    id: '10-present-tense',
    order: 10,
    slug: 'present-tense',
    title: 'Present Tense',
    shortLabel: '10 Present',
    subtitle: 'Talking about daily habits, facts, and routines',
    panelSrc: null,
    panelAlt: 'An elephant farmer watering green village plants in the bright morning.',
    artSpec: 'Village life, bright hand-painted; elephant farmer waters plants at morning',
    bubbles: [
      {
        speaker: 'Elephant',
        text: 'I water these plants every morning.',
        highlights: [
          { word: 'water', meaning: 'Present simple verb showing a daily habit.', tamil: 'தண்ணீர் ஊற்றுகிறேன்' },
          { word: 'every morning', meaning: 'Time signal for repeated routines.', tamil: 'தினமும் காலையில்' },
        ],
        positionClass: 'top-3 left-3',
      },
    ],
    ruleTitle: 'Daily habits and general truths',
    ruleSummary: 'Use the base verb with I/you/we/they (I walk), and add -s/-es with he/she/it (She waters the plants). For actions happening right now, use is/am/are + -ing.',
    tamilRule: 'தினசரி பழக்கங்களுக்கு Present Simple பயன்படுத்தவும். He/She/It வந்தால் வினைச்சொல்லில் -s/-es சேர்க்கவும்.',
    examples: [
      { en: 'He wakes up at six every day.', focus: 'wakes up', ta: 'அவன் தினமும் ஆறு மணிக்கு எழுந்திருக்கிறான்.' },
      { en: 'They grow fresh vegetables.', focus: 'grow', ta: 'அவர்கள் புதிய காய்கறிகளை வளர்க்கிறார்கள்.' },
      { en: 'Water boils at 100 degrees.', focus: 'boils', ta: 'தண்ணீர் 100 டிகிரியில் கொதிக்கிறது.' },
    ],
    questions: [
      {
        id: 'pt1',
        prompt: 'Complete: "My mother ___ tea every morning."',
        options: ['make', 'makes', 'making', 'made'],
        answer: 'makes',
        explanation: 'Use "makes" (verb + s) for singular third-person "My mother".',
        tamilHint: 'My mother (she) உடன் verb + s வர வேண்டும்.',
      },
      {
        id: 'pt2',
        prompt: 'Complete: "They ___ cricket after school."',
        options: ['plays', 'play', 'is playing', 'played'],
        answer: 'play',
        explanation: 'Use the base verb "play" with "They".',
        tamilHint: 'They உடன் அடிப்படை வினைச்சொல் வரும்.',
      },
      {
        id: 'pt3',
        prompt: 'Which sentence talks about a general truth?',
        options: [
          'The Earth moves around the sun.',
          'I watched a film yesterday.',
          'She will call tomorrow.',
          'He ate two mangoes.',
        ],
        answer: 'The Earth moves around the sun.',
        explanation: 'Always-true scientific facts use present simple.',
        tamilHint: 'என்றும் மாறாத உண்மை.',
      },
      {
        id: 'pt4',
        prompt: 'Fix the verb: "Ravi go to work by bus."',
        options: ['Ravi goes to work by bus.', 'Ravi going to work by bus.', 'Ravi gone to work by bus.', 'Ravi go to working by bus.'],
        answer: 'Ravi goes to work by bus.',
        explanation: 'Add -es to "go" for he/she/it → "goes".',
        tamilHint: 'Ravi (he) உடன் goes வரும்.',
      },
    ],
  },
  {
    id: '11-past-tense',
    order: 11,
    slug: 'past-tense',
    title: 'Past Tense',
    shortLabel: '11 Past',
    subtitle: 'Describing actions that already happened and finished',
    panelSrc: null,
    panelAlt: 'A deer storyteller remembering an old stone fort in aged paper ink-wash style.',
    artSpec: 'Historical, aged paper & ink wash; deer storyteller remembers an old fort',
    bubbles: [
      {
        speaker: 'Deer',
        text: 'Long ago, travellers rested inside that old fort.',
        highlights: [
          { word: 'rested', meaning: 'Past tense verb showing a finished action.', tamil: 'ஓய்வெடுத்தனர்' },
          { word: 'Long ago', meaning: 'Past time marker pointing to history.', tamil: 'நீண்ட காலத்திற்கு முன்பு' },
        ],
        positionClass: 'top-3 left-3',
      },
    ],
    ruleTitle: 'Actions finished before now',
    ruleSummary: 'For regular verbs, add -ed (walk → walked). Irregular verbs change form (go → went, see → saw, write → wrote). With "did", keep the main verb in base form.',
    tamilRule: 'முடிந்துபோன செயல்களுக்கு Past Tense பயன்படுத்தவும். சாதாரண சொற்களுக்கு -ed சேர்க்கவும்; irregular சொற்கள் மாறும் (went, saw).',
    examples: [
      { en: 'We visited the ancient fort last Sunday.', focus: 'visited', ta: 'கடந்த ஞாயிறு பழமையான கோட்டையைப் பார்த்தோம்.' },
      { en: 'She wrote a short poem yesterday.', focus: 'wrote', ta: 'அவள் நேற்று ஒரு சிறிய கவிதை எழுதினாள்.' },
      { en: 'Did you hear that story?', focus: 'Did ... hear', ta: 'அந்தக் கதையை நீ கேட்டாயா?' },
    ],
    questions: [
      {
        id: 'pa1',
        prompt: 'Choose the past tense of "go":',
        options: ['goed', 'went', 'goes', 'gone'],
        answer: 'went',
        explanation: '"Go" is irregular; its simple past form is "went".',
        tamilHint: '"go" இன் இறந்தகால வடிவம்.',
      },
      {
        id: 'pa2',
        prompt: 'Which sentence is grammatically correct?',
        options: [
          'Did you went home?',
          'Did you go home?',
          'Did you goes home?',
          'Did you going home?',
        ],
        answer: 'Did you go home?',
        explanation: 'After "did", always use the base verb ("go").',
        tamilHint: 'Did வந்தால் main verb base form இல் இருக்க வேண்டும்.',
      },
      {
        id: 'pa3',
        prompt: 'Fill in: "Last night, I ___ a helpful book."',
        options: ['readed', 'read', 'reading', 'reads'],
        answer: 'read',
        explanation: 'The past tense of "read" is spelled the same (read) and pronounced like "red".',
        tamilHint: 'read இன் past வடிவமும் read என்றே எழுதப்படும்.',
      },
      {
        id: 'pa4',
        prompt: 'Which time phrase signals past tense?',
        options: ['tomorrow', 'every day', 'two days ago', 'right now'],
        answer: 'two days ago',
        explanation: '"Ago" points to a finished time in the past.',
        tamilHint: 'முடிந்துபோன நேரத்தைக் காட்டும் சொற்றொடர்.',
      },
    ],
  },
  {
    id: '12-future-tense',
    order: 12,
    slug: 'future-tense',
    title: 'Future Tense',
    shortLabel: '12 Future',
    subtitle: 'Making promises and plans with will and going to',
    panelSrc: null,
    panelAlt: 'A penguin pilot looking up at a sleek rocket ready to launch in sci-fi cel shading.',
    artSpec: 'Sci-fi, sleek futuristic cel shading; penguin pilot looks at rocket ready to launch',
    bubbles: [
      {
        speaker: 'Penguin',
        text: 'We are going to launch soon—I will check the map!',
        highlights: [
          { word: 'going to launch', meaning: 'Used for a plan that is already decided.', tamil: 'ஏவப் போகிறோம்' },
          { word: 'will check', meaning: 'Used for a quick promise or decision made now.', tamil: 'சரிபார்ப்பேன்' },
        ],
        positionClass: 'top-3 left-3',
      },
    ],
    ruleTitle: 'Will vs. going to',
    ruleSummary: 'Use "will + base verb" for promises, offers, and instant decisions. Use "am/is/are going to + base verb" for plans you already decided before speaking.',
    tamilRule: 'உடனடி முடிவு அல்லது வாக்குறுதிக்கு "will", முன்பே திட்டமிட்ட செயல்களுக்கு "going to" பயன்படுத்தவும்.',
    examples: [
      { en: 'I will call you after dinner.', focus: 'will call', ta: 'இரவு உணவுக்குப் பிறகு நான் உன்னை அழைப்பேன்.' },
      { en: 'She is going to study medicine.', focus: 'is going to study', ta: 'அவள் மருத்துவம் படிக்கப் போகிறாள்.' },
      { en: 'They will not forget your help.', focus: 'will not forget', ta: 'அவர்கள் உங்கள் உதவியை மறக்க மாட்டார்கள்.' },
    ],
    questions: [
      {
        id: 'ft1',
        prompt: 'The phone is ringing! You say: "I ___ answer it."',
        options: ['will', 'am going', 'went', 'answering'],
        answer: 'will',
        explanation: 'Use "will" for a sudden decision made right at that moment.',
        tamilHint: 'அந்த நொடியில் எடுக்கும் முடிவு.',
      },
      {
        id: 'ft2',
        prompt: 'Choose the right form: "We ___ visit our cousins next weekend (already planned)."',
        options: ['are going to', 'will to', 'visited', 'go to'],
        answer: 'are going to',
        explanation: 'Use "are going to" for pre-arranged plans.',
        tamilHint: 'முன்பே திட்டமிட்ட பயணம்.',
      },
      {
        id: 'ft3',
        prompt: 'What comes after "will"?',
        options: ['base verb', 'verb + ed', 'verb + ing', 'verb + s'],
        answer: 'base verb',
        explanation: 'Always use the base verb after "will" (will go, will study).',
        tamilHint: 'Will க்கு பிறகு வினைச்சொல்லின் அடிப்படை வடிவம் வர வேண்டும்.',
      },
      {
        id: 'ft4',
        prompt: 'Pick the negative form of "will win":',
        options: ['will not win', 'not will win', 'did not win', 'do not win'],
        answer: 'will not win',
        explanation: 'Add "not" after "will" (or use won’t).',
        tamilHint: 'எதிர்கால எதிர்மறை வாக்கியம்.',
      },
    ],
  },
  {
    id: '13-modals',
    order: 13,
    slug: 'modals',
    title: 'Modals',
    shortLabel: '13 Modals',
    subtitle: 'Using can, must, and should for ability, rules, and advice',
    panelSrc: null,
    panelAlt: 'A brave buffalo hero holding up a falling street sign in bold halftone comic style.',
    artSpec: 'Superhero, bold halftone comic; buffalo hero holds up falling sign to protect others',
    bubbles: [
      {
        speaker: 'Buffalo',
        text: 'I can hold this—everyone must step back safely!',
        highlights: [
          { word: 'can', meaning: 'Shows ability — being able to do something.', tamil: 'முடியும்' },
          { word: 'must', meaning: 'Shows a strong necessity or safety rule.', tamil: 'கட்டாயம் வேண்டும்' },
        ],
        positionClass: 'top-3 left-3',
      },
    ],
    ruleTitle: 'Helper verbs that show attitude',
    ruleSummary: 'Modals never change form for he/she/it and are followed by the base verb: "can" (ability/permission), "should" (good advice), "must" (strong rule/duty).',
    tamilRule: 'Modal verb க்குப் பிறகு எப்போதும் base verb வரும்: can = முடியும், should = நல்ல அறிவுரை, must = கட்டாயம்.',
    examples: [
      { en: 'You can speak English with practice.', focus: 'can speak', ta: 'பயிற்சியுடன் உங்களால் ஆங்கிலம் பேச முடியும்.' },
      { en: 'We should drink plenty of water.', focus: 'should drink', ta: 'நாம் நிறைய தண்ணீர் குடிக்க வேண்டும் (அறிவுரை).' },
      { en: 'Drivers must wear seatbelts.', focus: 'must wear', ta: 'ஓட்டுநர்கள் சீட்பெல்ட் அணியக் கட்டாயம் வேண்டும்.' },
    ],
    questions: [
      {
        id: 'm1',
        prompt: 'Which modal fits friendly advice: "You look tired. You ___ rest."?',
        options: ['must not', 'should', 'cannot', 'did'],
        answer: 'should',
        explanation: 'Use "should" for kind suggestions and advice.',
        tamilHint: 'நல்ல அறிவுரை சொல்ல எந்த சொல்?',
      },
      {
        id: 'm2',
        prompt: 'Pick the sentence with correct modal grammar:',
        options: [
          'She can swims well.',
          'She can swim well.',
          'She cans swim well.',
          'She can to swim well.',
        ],
        answer: 'She can swim well.',
        explanation: 'Never add -s or "to" after a modal verb.',
        tamilHint: 'Modal verb உடன் -s அல்லது to சேர்க்கக் கூடாது.',
      },
      {
        id: 'm3',
        prompt: 'Which modal expresses a strict safety rule?',
        options: ['must', 'might', 'could', 'would'],
        answer: 'must',
        explanation: '"Must" shows strong obligation or safety rules.',
        tamilHint: 'கட்டாயமான பாதுகாப்பு விதி.',
      },
      {
        id: 'm4',
        prompt: 'Fill in: "___ I borrow your notebook, please?"',
        options: ['Can', 'Must', 'Should not', 'Did'],
        answer: 'Can',
        explanation: 'Use "Can" (or "Could") to ask permission politely.',
        tamilHint: 'அனுமதி கேட்கப் பயன்படும் சொல்.',
      },
    ],
  },
  {
    id: '14-conditionals',
    order: 14,
    slug: 'conditionals',
    title: 'Conditionals',
    shortLabel: '14 Conditionals',
    subtitle: 'Connecting cause and result with "if this, then that"',
    panelSrc: null,
    panelAlt: 'A curious squirrel standing before two glowing puzzle doors holding one key.',
    artSpec: 'Magical puzzle, fine line art with jewel colours; squirrel before two doors holding one key',
    bubbles: [
      {
        speaker: 'Squirrel',
        text: 'If this key fits the left door, we will find the clue.',
        highlights: [
          { word: 'If', meaning: 'Starts the condition — what might happen.', tamil: 'ஆனால் / என்றால்' },
          { word: 'will find', meaning: 'Shows the likely result if the condition happens.', tamil: 'கண்டுபிடிப்போம்' },
        ],
        positionClass: 'top-3 left-3',
      },
    ],
    ruleTitle: 'If + present, will + base verb',
    ruleSummary: 'The first conditional describes real future possibilities: put present simple in the "if" part, and "will + base verb" in the result part.',
    tamilRule: 'If + நிகழ்காலம் (present), will + அடிப்படை வினைச்சொல் (future result). "இது நடந்தால், அது நடக்கும்."',
    examples: [
      { en: 'If you practice daily, you will improve fast.', focus: 'If you practice ... will improve', ta: 'நீங்கள் தினமும் பயிற்சி செய்தால், வேகமாக முன்னேறுவீர்கள்.' },
      { en: 'If it rains, we will stay inside.', focus: 'If it rains ... will stay', ta: 'மழை பெய்தால், நாங்கள் உள்ளே இருப்போம்.' },
      { en: 'You will miss the bus if you leave late.', focus: 'will miss ... if you leave', ta: 'தாமதமாக கிளம்பினால் பேருந்தை தவறவிடுவீர்கள்.' },
    ],
    questions: [
      {
        id: 'con1',
        prompt: 'Complete: "If she studies hard, she ___ pass the exam."',
        options: ['will', 'passed', 'would to', 'passing'],
        answer: 'will',
        explanation: 'First conditional pairs "if + present" with "will + base verb".',
        tamilHint: 'எதிர்கால விளைவுக்கு will பயன்படுத்தவும்.',
      },
      {
        id: 'con2',
        prompt: 'Choose the right verb inside the if-clause: "If it ___, we will carry umbrellas."',
        options: ['will rain', 'rains', 'rained', 'raining'],
        answer: 'rains',
        explanation: 'Keep the "if" clause in present simple, not "will".',
        tamilHint: 'If இருக்கும் பகுதியில் will வராது — present simple வர வேண்டும்.',
      },
      {
        id: 'con3',
        prompt: 'Pick the correct conditional sentence:',
        options: [
          'If you hurry, you will catch the train.',
          'If you will hurry, you catch the train.',
          'If you hurried, you will catch the train.',
          'If you hurry, you caught the train.',
        ],
        answer: 'If you hurry, you will catch the train.',
        explanation: 'Condition = present ("hurry"), result = "will catch".',
        tamilHint: 'If + present, will + verb அமைப்பைக் கவனிக்கவும்.',
      },
      {
        id: 'con4',
        prompt: 'Complete: "We will leave early ___ the road is clear."',
        options: ['if', 'because to', 'but', 'must'],
        answer: 'if',
        explanation: '"If" introduces the condition for leaving early.',
        tamilHint: 'நிபந்தனையைக் காட்டும் சொல்.',
      },
    ],
  },
];

export const MISSING_MANGA_PANELS = GRAMMAR_MAP_SECTIONS.filter((s) => !s.panelSrc).map((s) => ({
  file: `public/manga/${s.slug}.webp`,
  title: `${String(s.order).padStart(2, '0')} ${s.title}`,
  description: s.artSpec,
}));
