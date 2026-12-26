export type FunDifficulty = 'easy' | 'medium' | 'hard';
export type FunActivityId =
  | 'cafe'
  | 'detective'
  | 'story_builder'
  | 'echo'
  | 'treasure'
  | 'room_stickers';

export interface CafeOrderScenario {
  id: string;
  difficulty: FunDifficulty;
  customerLine: string;
  prompt: string;
  menuItems: Array<{ id: string; label: string; price: string }>;
  options: [string, string, string];
  correctIndex: number;
  politeTip: string;
  replyAfterCorrect: string;
}

export interface DetectiveMystery {
  id: string;
  difficulty: FunDifficulty;
  title: string;
  clues: string[];
  questionPrompt: string;
  options: [string, string, string];
  correctIndex: number;
  suspectOptions: [string, string, string];
  correctSuspectIndex: number;
  explanation: string;
}

export interface StoryPrompt {
  id: string;
  difficulty: FunDifficulty;
  title: string;
  setting: string;
  starter: string;
  wordSparks: string[];
  sampleEnding: string;
}

export interface EchoPhrase {
  id: string;
  difficulty: FunDifficulty;
  phrase: string;
  focusTip: string;
}

export interface TreasureClue {
  id: string;
  difficulty: FunDifficulty;
  spotLabel: string;
  riddle: string;
  answer: string;
  hint: string;
  options: [string, string, string];
}

export interface RoomFurnitureItem {
  id: string;
  name: string;
  slot: 'wall' | 'left' | 'right' | 'floor' | 'desk';
  unlockRule: string;
  color: string;
  accent: string;
  kind: 'plant' | 'lamp' | 'books' | 'poster' | 'rug' | 'trophy' | 'globe' | 'window_star';
  unlockCheck: (stats: FunStatsSnapshot) => boolean;
}

export interface StickerItem {
  id: string;
  title: string;
  note: string;
  color: string;
  shape: 'star' | 'cup' | 'magnifier' | 'book' | 'wave' | 'compass' | 'heart' | 'crown';
  unlockRule: string;
  unlockCheck: (stats: FunStatsSnapshot) => boolean;
}

export interface FunStatsSnapshot {
  cafeDone: number;
  detectiveDone: number;
  storiesSaved: number;
  echoDone: number;
  treasureDone: number;
}

export const CAFE_SCENARIOS: CafeOrderScenario[] = [
  {
    id: 'cafe-e1',
    difficulty: 'easy',
    customerLine: 'Hello! Welcome to Buddy Café. What would you like to drink?',
    prompt: 'Pick the kindest way to ask for warm milk.',
    menuItems: [
      { id: 'milk', label: 'Warm Milk', price: '₹30' },
      { id: 'mango', label: 'Mango Juice', price: '₹40' },
      { id: 'cookie', label: 'Oat Cookie', price: '₹25' },
    ],
    options: [
      'Give me milk now.',
      'May I have warm milk, please?',
      'Milk for me fast.',
    ],
    correctIndex: 1,
    politeTip: 'Using "May I have... please?" sounds warm and friendly.',
    replyAfterCorrect: 'Of course! One cup of warm milk coming right up.',
  },
  {
    id: 'cafe-e2',
    difficulty: 'easy',
    customerLine: 'Your oat cookie and juice are ready on the tray!',
    prompt: 'How do you reply politely?',
    menuItems: [
      { id: 'juice', label: 'Orange Juice', price: '₹35' },
      { id: 'cookie', label: 'Oat Cookie', price: '₹25' },
      { id: 'bun', label: 'Honey Bun', price: '₹30' },
    ],
    options: [
      'Thank you very much!',
      'Okay, leave it there.',
      'I know it is ready.',
    ],
    correctIndex: 0,
    politeTip: 'A bright "Thank you very much!" always makes helpers smile.',
    replyAfterCorrect: 'You are most welcome! Enjoy your snack.',
  },
  {
    id: 'cafe-e3',
    difficulty: 'easy',
    customerLine: 'Would you like a napkin or a spoon with your soup?',
    prompt: 'Pick the clearest polite answer.',
    menuItems: [
      { id: 'soup', label: 'Tomato Soup', price: '₹50' },
      { id: 'toast', label: 'Garlic Toast', price: '₹35' },
      { id: 'tea', label: 'Lemon Tea', price: '₹25' },
    ],
    options: [
      'I want spoon.',
      'Both, if possible. Thank you!',
      'Give all things.',
    ],
    correctIndex: 1,
    politeTip: 'Adding "if possible" and "Thank you!" sounds clear and respectful.',
    replyAfterCorrect: 'Sure thing! Here are both a spoon and a napkin.',
  },
  {
    id: 'cafe-m1',
    difficulty: 'medium',
    customerLine: 'Hi! Are you ordering for here or to take away today?',
    prompt: 'Choose the best reply to eat inside with less sugar.',
    menuItems: [
      { id: 'lassi', label: 'Sweet Lassi', price: '₹45' },
      { id: 'sandwich', label: 'Veg Sandwich', price: '₹65' },
      { id: 'samosa', label: 'Baked Samosa', price: '₹30' },
    ],
    options: [
      'For here, please. Could I have the lassi with less sugar?',
      'Inside only. No sugar lassi give.',
      'I eat here and I do not like sweet.',
    ],
    correctIndex: 0,
    politeTip: '"Could I have..." lets you ask for small changes politely.',
    replyAfterCorrect: 'Absolutely! One light-sugar lassi for here.',
  },
  {
    id: 'cafe-m2',
    difficulty: 'medium',
    customerLine: 'Oops, I brought you cold tea instead of hot ginger tea.',
    prompt: 'How do you kindly ask for the right drink?',
    menuItems: [
      { id: 'ginger', label: 'Ginger Tea', price: '₹30' },
      { id: 'idli', label: 'Mini Idli', price: '₹55' },
      { id: 'cake', label: 'Banana Cake', price: '₹40' },
    ],
    options: [
      'This is completely wrong! Change it now.',
      'Excuse me, I ordered hot ginger tea. Could we swap this, please?',
      'You forgot my real drink.',
    ],
    correctIndex: 1,
    politeTip: 'Starting with "Excuse me" solves mistakes calmly without blaming.',
    replyAfterCorrect: 'So sorry about that! I will bring hot ginger tea right away.',
  },
  {
    id: 'cafe-m3',
    difficulty: 'medium',
    customerLine: 'Would you like to try our chef’s fresh fruit bowl?',
    prompt: 'You want to know what fruits are inside before deciding.',
    menuItems: [
      { id: 'fruit', label: 'Fruit Bowl', price: '₹60' },
      { id: 'poha', label: 'Lemon Poha', price: '₹45' },
      { id: 'milkshake', label: 'Choco Shake', price: '₹55' },
    ],
    options: [
      'Tell me everything inside.',
      'Could you tell me which fruits are in it today?',
      'What fruit you put?',
    ],
    correctIndex: 1,
    politeTip: '"Could you tell me which..." is natural and easy to understand.',
    replyAfterCorrect: 'Today it has mango, apple, papaya, and a sprinkle of mint!',
  },
  {
    id: 'cafe-h1',
    difficulty: 'hard',
    customerLine: 'Welcome! Do you have any food allergies we should note for your table?',
    prompt: 'Pick the clearest and safest response.',
    menuItems: [
      { id: 'pasta', label: 'Herb Pasta', price: '₹110' },
      { id: 'wrap', label: 'Paneer Wrap', price: '₹95' },
      { id: 'salad', label: 'Crunch Salad', price: '₹80' },
    ],
    options: [
      'Yes, I cannot eat peanuts. Could you double-check the wrap dressing, please?',
      'Maybe nuts are bad for me so do not use anything risky.',
      'I think no nuts, just make normal food.',
    ],
    correctIndex: 0,
    politeTip: 'Name the exact ingredient clearly and ask politely to double-check.',
    replyAfterCorrect: 'Thank you for telling us. We will keep your order completely peanut-free.',
  },
  {
    id: 'cafe-h2',
    difficulty: 'hard',
    customerLine: 'Here is your bill for ₹185. Would you like to split it with your friend?',
    prompt: 'Choose the most natural, clear answer.',
    menuItems: [
      { id: 'dosa', label: 'Crispy Dosa', price: '₹90' },
      { id: 'coffee', label: 'Filter Coffee', price: '₹40' },
      { id: 'cutlet', label: 'Veg Cutlet', price: '₹55' },
    ],
    options: [
      'Cut the bill in two halves for us.',
      'Yes, please—could we split it into two separate bills?',
      'Give one for me and one for him fast.',
    ],
    correctIndex: 1,
    politeTip: '"Split it into two separate bills" is the exact everyday café phrase.',
    replyAfterCorrect: 'Certainly! I will print two separate receipts for you both.',
  },
  {
    id: 'cafe-h3',
    difficulty: 'hard',
    customerLine: 'Our kitchen is busy, so the dosa might take fifteen extra minutes. Is that okay?',
    prompt: 'Pick the calm, polite reply when you are in a small hurry.',
    menuItems: [
      { id: 'dosa', label: 'Crispy Dosa', price: '₹90' },
      { id: 'upma', label: 'Rava Upma', price: '₹50' },
      { id: 'bun', label: 'Butter Bun', price: '₹30' },
    ],
    options: [
      'No, that is too slow for everyone.',
      'Thank you for letting me know. Is there anything ready sooner?',
      'Fifteen minutes is bad service.',
    ],
    correctIndex: 1,
    politeTip: 'Thanking them for the heads-up keeps the conversation friendly and quick.',
    replyAfterCorrect: 'Appreciate your patience! Our warm Rava Upma is ready in three minutes.',
  },
];

export const DETECTIVE_MYSTERIES: DetectiveMystery[] = [
  {
    id: 'det-e1',
    difficulty: 'easy',
    title: 'The Missing Lunchbox',
    clues: [
      'A blue lunchbox disappeared from the shelf.',
      'Tiny cracker crumbs lead straight to the garden bench.',
      'Maya says she stayed inside the library the whole time.',
    ],
    questionPrompt: 'Which question helps Detective Buddy solve it first?',
    options: [
      'Who sat on the garden bench eating crackers?',
      'What color is the sky today?',
      'Do you like math homework?',
    ],
    correctIndex: 0,
    suspectOptions: [
      'Arjun, who sat on the garden bench',
      'Maya, who stayed in the library',
      'The librarian',
    ],
    correctSuspectIndex: 0,
    explanation: 'The cracker crumbs lead to the garden bench, so asking who sat there connects the best clue!',
  },
  {
    id: 'det-e2',
    difficulty: 'easy',
    title: 'The Wet Footprints',
    clues: [
      'Muddy paw prints stop beside the red flower pot.',
      'The watering can is tipped on its side.',
      'Riya’s raincoat is still dry in her bag.',
    ],
    questionPrompt: 'Which detective question fits the clues best?',
    options: [
      'Which pet played near the watering can?',
      'How many pencils are on the desk?',
      'Is tomorrow a holiday?',
    ],
    correctIndex: 0,
    suspectOptions: [
      'Toby the puppy who loves splashing',
      'Riya with the dry raincoat',
      'A quiet goldfish in a bowl',
    ],
    correctSuspectIndex: 0,
    explanation: 'Paw prints plus a spilled watering can point straight to a playful puppy!',
  },
  {
    id: 'det-m1',
    difficulty: 'medium',
    title: 'The Whispering Clock',
    clues: [
      'The classroom clock stopped at exactly 2:15 PM.',
      'Everyone left for sports ground at 2:00 PM except one monitor.',
      'A fresh yellow chalk mark sits right below the clock.',
    ],
    questionPrompt: 'Pick the sharpest follow-up question.',
    options: [
      'Who stayed behind with yellow chalk around 2:15 PM?',
      'Why is the clock hanging on a nail?',
      'Who won the football match?',
    ],
    correctIndex: 0,
    suspectOptions: [
      'Dev, the board monitor holding yellow chalk',
      'Tara, who was running on the field at 2:05 PM',
      'The bus driver waiting outside',
    ],
    correctSuspectIndex: 0,
    explanation: 'Combining time (2:15 PM) and object (yellow chalk) narrows it directly to Dev.',
  },
  {
    id: 'det-m2',
    difficulty: 'medium',
    title: 'The Switched Umbrella',
    clues: [
      'Kavya picked up a green umbrella with a bamboo handle.',
      'Sam’s green umbrella has a plastic hook handle.',
      'By the door, only one green umbrella remains—with a plastic hook.',
    ],
    questionPrompt: 'Which question checks the mistake clearly?',
    options: [
      'Does anyone else have a green umbrella with a bamboo handle?',
      'When did it start raining last week?',
      'Who likes buying umbrellas?',
    ],
    correctIndex: 0,
    suspectOptions: [
      'Kavya and Sam accidentally swapped umbrellas',
      'Someone painted the door green',
      'There were no umbrellas today',
    ],
    correctSuspectIndex: 0,
    explanation: 'Notice the handle detail: bamboo vs. plastic proves the two umbrellas were mixed up.',
  },
  {
    id: 'det-h1',
    difficulty: 'hard',
    title: 'The Quiet Science Fair',
    clues: [
      'The volcano model erupted early at 10:10 AM.',
      'The vinegar bottle was half empty and smelled sharp.',
      'Priya’s team label had baking soda dust, while Neil’s table stayed spotless.',
    ],
    questionPrompt: 'Which question tests the evidence without guessing?',
    options: [
      'Who had access to the vinegar bottle just before 10:10 AM?',
      'Why do real volcanoes exist in nature?',
      'Which poster had the brightest colors?',
    ],
    correctIndex: 0,
    suspectOptions: [
      'Priya’s team tested it early by accident',
      'Neil, whose table remained spotless',
      'The judge who arrived at 10:30 AM',
    ],
    correctSuspectIndex: 0,
    explanation: 'Strong detectives ask about timing and access rather than jumping straight to blame.',
  },
  {
    id: 'det-h2',
    difficulty: 'hard',
    title: 'The Secret Library Note',
    clues: [
      'A bookmark with the word "NORTH" was tucked inside an atlas.',
      'The librarian remembers someone reading maps near the sunny window.',
      'On the north wall sits a locked box displaying a compass sticker.',
    ],
    questionPrompt: 'Which question connects all three clues?',
    options: [
      'Does the atlas bookmark point to the compass box on the north wall?',
      'How heavy is the biggest atlas?',
      'Why are curtains blue in the hall?',
    ],
    correctIndex: 0,
    suspectOptions: [
      'A treasure clue pointing to the north-wall box',
      'A forgotten grocery shopping list',
      'A music sheet left on a piano',
    ],
    correctSuspectIndex: 0,
    explanation: 'Every clue links geography and direction: atlas → NORTH → compass box.',
  },
];

export const STORY_PROMPTS: StoryPrompt[] = [
  {
    id: 'st-e1',
    difficulty: 'easy',
    title: 'The Paper Boat Express',
    setting: 'A sunny puddle outside school',
    starter: 'After the rain stopped, I folded a bright yellow paper boat and placed it gently on the water. Suddenly...',
    wordSparks: ['bridge', 'giggle', 'splash', 'turtle', 'friend'],
    sampleEnding: 'A tiny green turtle swam beside it like a captain until it reached a leaf bridge.',
  },
  {
    id: 'st-e2',
    difficulty: 'easy',
    title: 'The Singing Backpack',
    setting: 'Walking home with a friend',
    starter: 'Every time I zipped my school bag, a soft musical whistle came from inside. When we opened the pocket...',
    wordSparks: ['feather', 'magic', 'smile', 'bell', 'secret'],
    sampleEnding: 'We found a shiny silver bell attached to my pencil box by my little brother.',
  },
  {
    id: 'st-m1',
    difficulty: 'medium',
    title: 'The Train to Cloud Town',
    setting: 'A quiet railway station at dusk',
    starter: 'The station announcement said, "Platform nine goes straight past the rainbow." Stepping onto the train...',
    wordSparks: ['lantern', 'ticket', 'clouds', 'gentle', 'journey'],
    sampleEnding: 'Warm lanterns floated outside every window as passengers traded stories about brave wishes.',
  },
  {
    id: 'st-m2',
    difficulty: 'medium',
    title: 'The Helpful Robot Chef',
    setting: 'A bustling neighborhood bakery',
    starter: 'On Saturday morning, our tiny robot chef mixed flour, mangoes, and a pinch of cinnamon—then accidentally...',
    wordSparks: ['pancake', 'laugh', 'neighbor', 'aroma', 'teamwork'],
    sampleEnding: 'It flipped a giant smiling pancake that we happily shared with every neighbor on the street.',
  },
  {
    id: 'st-h1',
    difficulty: 'hard',
    title: 'The Map Behind the Bookshelf',
    setting: 'An old family study room',
    starter: 'While dusting the highest shelf, a folded parchment slipped out with a neat compass drawn in ink. Below the north star was written...',
    wordSparks: ['courtyard', 'patience', 'echo', 'lantern', 'discovery'],
    sampleEnding: '"Real treasure waits where kindness builds a bridge." Behind the courtyard bench stood a box of old family letters.',
  },
  {
    id: 'st-h2',
    difficulty: 'hard',
    title: 'One Minute Without Screens',
    setting: 'A busy evening in the city',
    starter: 'When the lights flickered off across the whole street, everyone stepped onto their balconies at once. Instead of complaining...',
    wordSparks: ['firefly', 'melody', 'laughter', 'stars', 'connect'],
    sampleEnding: 'Someone began humming a folk tune, and within minutes the quiet street turned into a glowing neighborhood concert.',
  },
];

export const ECHO_PHRASES: EchoPhrase[] = [
  { id: 'ec-e1', difficulty: 'easy', phrase: 'Good morning, how are you today?', focusTip: 'Pause gently after "morning".' },
  { id: 'ec-e2', difficulty: 'easy', phrase: 'May I borrow your blue pencil, please?', focusTip: 'Say "please" clearly at the end.' },
  { id: 'ec-e3', difficulty: 'easy', phrase: 'The little puppy ran across the park.', focusTip: 'Keep an even, steady speed.' },
  { id: 'ec-m1', difficulty: 'medium', phrase: 'Could you repeat that a little more slowly?', focusTip: 'Stretch the word "slowly" slightly.' },
  { id: 'ec-m2', difficulty: 'medium', phrase: 'I enjoy reading stories before going to sleep.', focusTip: 'Group "before going to sleep" smoothly.' },
  { id: 'ec-m3', difficulty: 'medium', phrase: 'Thank you for waiting patiently at the gate.', focusTip: 'Pronounce the "t" clearly in "patiently".' },
  { id: 'ec-h1', difficulty: 'hard', phrase: 'Speaking calmly makes even complex ideas easy to follow.', focusTip: 'Give a tiny breath after "calmly".' },
  { id: 'ec-h2', difficulty: 'hard', phrase: 'We decided to reschedule the science meeting for Friday afternoon.', focusTip: 'Break "re-sched-ule" smoothly.' },
  { id: 'ec-h3', difficulty: 'hard', phrase: 'Listening carefully helps you respond with confidence and clarity.', focusTip: 'Stress "carefully", "confidence", and "clarity".' },
];

export const TREASURE_CLUES: TreasureClue[] = [
  {
    id: 'tr-e1',
    difficulty: 'easy',
    spotLabel: 'Sunny Garden',
    riddle: 'I have soft petals, bees love my sweet juice, and I bloom in spring.',
    answer: 'Flower',
    hint: 'Starts with F and grows on a plant.',
    options: ['Flower', 'Hammer', 'Pillow'],
  },
  {
    id: 'tr-e2',
    difficulty: 'easy',
    spotLabel: 'Cozy Desk',
    riddle: 'I have pages full of stories, a cover to protect me, and no voice until you read.',
    answer: 'Book',
    hint: 'Starts with B and lives on a shelf.',
    options: ['Spoon', 'Book', 'Cloud'],
  },
  {
    id: 'tr-e3',
    difficulty: 'easy',
    spotLabel: 'Rainy Street',
    riddle: 'Open me above your head when raindrops fall so your shirt stays dry.',
    answer: 'Umbrella',
    hint: 'Starts with U and folds shut.',
    options: ['Bicycle', 'Basket', 'Umbrella'],
  },
  {
    id: 'tr-m1',
    difficulty: 'medium',
    spotLabel: 'Harbor Lookout',
    riddle: 'My tiny needle always swings to point North so travelers never lose their way.',
    answer: 'Compass',
    hint: 'Starts with C and loves maps.',
    options: ['Compass', 'Whistle', 'Mirror'],
  },
  {
    id: 'tr-m2',
    difficulty: 'medium',
    spotLabel: 'Night Camp',
    riddle: 'I glow gently in the dark without making loud noise, guiding steps on a path.',
    answer: 'Lantern',
    hint: 'Starts with L and hangs by a handle.',
    options: ['Lantern', 'Anchor', 'Carpet'],
  },
  {
    id: 'tr-m3',
    difficulty: 'medium',
    spotLabel: 'Town Square',
    riddle: 'If you shout my name across a canyon, I wait a moment and answer right back.',
    answer: 'Echo',
    hint: 'Starts with E and repeats sounds.',
    options: ['Shadow', 'Echo', 'Breeze'],
  },
  {
    id: 'tr-h1',
    difficulty: 'hard',
    spotLabel: 'Mountain Trail',
    riddle: 'I mean staying calm and hopeful even when a difficult task takes many tries.',
    answer: 'Patience',
    hint: 'Starts with P and beats rushing.',
    options: ['Hurry', 'Patience', 'Noise'],
  },
  {
    id: 'tr-h2',
    difficulty: 'hard',
    spotLabel: 'Storyteller Bridge',
    riddle: 'This word means exploring somewhere unfamiliar with curiosity and bravery.',
    answer: 'Adventure',
    hint: 'Starts with A and starts great stories.',
    options: ['Adventure', 'Routine', 'Mistake'],
  },
  {
    id: 'tr-h3',
    difficulty: 'hard',
    spotLabel: 'Observatory Dome',
    riddle: 'I describe a person who always tells the truth and keeps promises.',
    answer: 'Honest',
    hint: 'Starts with H and builds trust.',
    options: ['Careless', 'Honest', 'Boastful'],
  },
];

export const ROOM_FURNITURE: RoomFurnitureItem[] = [
  {
    id: 'furn-plant',
    name: 'Sunny Fern',
    slot: 'left',
    unlockRule: 'Starter gift in your room',
    color: '#16A34A',
    accent: '#C2410C',
    kind: 'plant',
    unlockCheck: () => true,
  },
  {
    id: 'furn-rug',
    name: 'Striped Rug',
    slot: 'floor',
    unlockRule: 'Starter gift in your room',
    color: '#3B82F6',
    accent: '#FDE047',
    kind: 'rug',
    unlockCheck: () => true,
  },
  {
    id: 'furn-lamp',
    name: 'Warm Desk Lamp',
    slot: 'desk',
    unlockRule: 'Complete 1 Café order',
    color: '#F59E0B',
    accent: '#FEF3C7',
    kind: 'lamp',
    unlockCheck: (s) => s.cafeDone >= 1,
  },
  {
    id: 'furn-books',
    name: 'Story Shelf',
    slot: 'right',
    unlockRule: 'Save 1 Story Builder tale',
    color: '#8B5CF6',
    accent: '#FDE68A',
    kind: 'books',
    unlockCheck: (s) => s.storiesSaved >= 1,
  },
  {
    id: 'furn-poster',
    name: 'Detective Map',
    slot: 'wall',
    unlockRule: 'Solve 1 Mystery case',
    color: '#0EA5E9',
    accent: '#E0F2FE',
    kind: 'poster',
    unlockCheck: (s) => s.detectiveDone >= 1,
  },
  {
    id: 'furn-globe',
    name: 'Echo Globe',
    slot: 'desk',
    unlockRule: 'Complete 2 Echo phrases',
    color: '#14B8A6',
    accent: '#CCFBF1',
    kind: 'globe',
    unlockCheck: (s) => s.echoDone >= 2,
  },
  {
    id: 'furn-trophy',
    name: 'Explorer Compass',
    slot: 'right',
    unlockRule: 'Find 2 Treasure words',
    color: '#D97706',
    accent: '#FEF08A',
    kind: 'trophy',
    unlockCheck: (s) => s.treasureDone >= 2,
  },
  {
    id: 'furn-stars',
    name: 'Starlight Garland',
    slot: 'wall',
    unlockRule: 'Try any 5 fun activities',
    color: '#FACC15',
    accent: '#EC4899',
    kind: 'window_star',
    unlockCheck: (s) => s.cafeDone + s.detectiveDone + s.storiesSaved + s.echoDone + s.treasureDone >= 5,
  },
];

export const STICKER_ALBUM: StickerItem[] = [
  {
    id: 'stk-welcome',
    title: 'Town Explorer',
    note: 'Joined English Town',
    color: '#4F46E5',
    shape: 'star',
    unlockRule: 'Starter sticker',
    unlockCheck: () => true,
  },
  {
    id: 'stk-cafe',
    title: 'Polite Orderer',
    note: 'Completed a Café chat',
    color: '#EA580C',
    shape: 'cup',
    unlockRule: 'Complete 1 Café order',
    unlockCheck: (s) => s.cafeDone >= 1,
  },
  {
    id: 'stk-detective',
    title: 'Sharp Clue Finder',
    note: 'Solved a Mystery',
    color: '#0284C7',
    shape: 'magnifier',
    unlockRule: 'Solve 1 Mystery',
    unlockCheck: (s) => s.detectiveDone >= 1,
  },
  {
    id: 'stk-story',
    title: 'Story Weaver',
    note: 'Saved your own ending',
    color: '#7C3AED',
    shape: 'book',
    unlockRule: 'Save 1 story',
    unlockCheck: (s) => s.storiesSaved >= 1,
  },
  {
    id: 'stk-echo',
    title: 'Clear Echo',
    note: 'Matched an Echo phrase',
    color: '#0D9488',
    shape: 'wave',
    unlockRule: 'Finish 1 Echo phrase',
    unlockCheck: (s) => s.echoDone >= 1,
  },
  {
    id: 'stk-treasure',
    title: 'Word Finder',
    note: 'Solved a Treasure riddle',
    color: '#CA8A04',
    shape: 'compass',
    unlockRule: 'Find 1 Treasure word',
    unlockCheck: (s) => s.treasureDone >= 1,
  },
  {
    id: 'stk-allround',
    title: 'Kind Speaker',
    note: 'Tried 4 town games',
    color: '#DB2777',
    shape: 'heart',
    unlockRule: 'Finish 4 total rounds',
    unlockCheck: (s) => s.cafeDone + s.detectiveDone + s.storiesSaved + s.echoDone + s.treasureDone >= 4,
  },
  {
    id: 'stk-master',
    title: 'English Town Star',
    note: 'Completed 10 fun rounds',
    color: '#059669',
    shape: 'crown',
    unlockRule: 'Finish 10 total rounds',
    unlockCheck: (s) => s.cafeDone + s.detectiveDone + s.storiesSaved + s.echoDone + s.treasureDone >= 10,
  },
];
