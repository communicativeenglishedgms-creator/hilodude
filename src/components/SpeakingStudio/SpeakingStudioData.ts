/**
 * Age-friendly curated content for all 15 Speaking & Learning Studio activities.
 * Simple wording readable by a 6-year-old, helpful up through adult learners and Tamil speakers.
 */

export const SHADOWING_LINES = [
  { id: 'sh1', line: 'Good morning! My name is Aarav, and I love learning new words.', level: 'Easy' },
  { id: 'sh2', line: 'Excuse me, could you please speak a little slower?', level: 'Easy' },
  { id: 'sh3', line: 'I practice English every day so I can speak clearly.', level: 'Medium' },
  { id: 'sh4', line: 'Thank you for waiting! I am ready to answer your question.', level: 'Medium' },
  { id: 'sh5', line: 'That is a great idea. Let us try it step by step together.', level: 'Medium' },
];

export const SOUND_COACH_GUIDES = [
  {
    id: 'v_w',
    title: 'V vs W sounds',
    pair: 'van / water',
    tip: 'For V, gently touch your top teeth to your bottom lip and buzz. For W, make a round circle with both lips.',
    examples: [
      { word: 'van', cue: 'top teeth on bottom lip' },
      { word: 'west', cue: 'round lips like kissing' },
      { word: 'very well', cue: 'teeth first, then round lips' },
    ],
  },
  {
    id: 's_sh',
    title: 'S vs SH sounds',
    pair: 'sip / ship',
    tip: 'For S, keep a thin smile and hiss like a small snake. For SH, push your lips forward like saying "quiet!"',
    examples: [
      { word: 'see', cue: 'thin smile hiss' },
      { word: 'she', cue: 'pushed-forward lips' },
      { word: 'sea shell', cue: 'smile first, then push lips' },
    ],
  },
  {
    id: 'th_t',
    title: 'TH vs T sounds',
    pair: 'thank / tank',
    tip: 'For soft TH, let the tip of your tongue peek gently between your teeth and blow air softly.',
    examples: [
      { word: 'thank', cue: 'tongue tip peeks out' },
      { word: 'three', cue: 'soft air through teeth' },
      { word: 'this day', cue: 'gentle buzz on "this"' },
    ],
  },
  {
    id: 'l_r',
    title: 'L vs R sounds',
    pair: 'light / right',
    tip: 'For L, touch the tip of your tongue behind your top front teeth. For R, curl the tongue back slightly without touching.',
    examples: [
      { word: 'light', cue: 'tongue touches top teeth' },
      { word: 'right', cue: 'tongue stays curled back' },
      { word: 'red lamp', cue: 'curl first, then touch' },
    ],
  },
];

export const MINIMAL_PAIRS = [
  { id: 'mp1', wordA: 'ship', wordB: 'sheep', hint: 'Short "i" vs long "ee"' },
  { id: 'mp2', wordA: 'fan', wordB: 'van', hint: 'Quiet air "f" vs buzzy "v"' },
  { id: 'mp3', wordA: 'bit', wordB: 'beat', hint: 'Quick "i" vs stretched "ee"' },
  { id: 'mp4', wordA: 'light', wordB: 'right', hint: 'Tongue tap "l" vs curled "r"' },
  { id: 'mp5', wordA: 'sip', wordB: 'ship', hint: 'Sharp "s" vs soft "sh"' },
  { id: 'mp6', wordA: 'pin', wordB: 'pen', hint: 'High "i" vs open "e"' },
];

export const SENTENCE_PUZZLES = [
  { id: 'sp1', target: 'I like to read books every morning.', tamil: 'நான் தினமும் காலையில் புத்தகங்கள் படிக்க விரும்புகிறேன்.', words: ['morning.', 'read', 'I', 'books', 'every', 'like', 'to'] },
  { id: 'sp2', target: 'Could you please help me find the bus?', tamil: 'பேருந்தைக் கண்டுபிடிக்க எனக்கு உதவ முடியுமா?', words: ['bus?', 'please', 'you', 'Could', 'find', 'me', 'the', 'help'] },
  { id: 'sp3', target: 'She speaks English with a warm smile.', tamil: 'அவள் இனிய புன்னகையுடன் ஆங்கிலம் பேசுகிறாள்.', words: ['smile.', 'warm', 'She', 'a', 'English', 'speaks', 'with'] },
  { id: 'sp4', target: 'Let us play a word game today.', tamil: 'இன்று நாம் ஒரு சொல் விளையாட்டு விளையாடுவோம்.', words: ['today.', 'word', 'play', 'Let', 'game', 'a', 'us'] },
];

export const PICTURE_SCENES = [
  {
    id: 'pic_park',
    title: 'Sunny Park Morning',
    prompt: 'Describe 2 or 3 things you see in the park. Who is there? What is the weather like?',
    keywords: ['park', 'sun', 'tree', 'bird', 'bench', 'grass', 'cloud', 'happy', 'walk'],
    sample: 'I see a bright sun in the sky and two green trees. A little bird is flying near a wooden bench.',
  },
  {
    id: 'pic_market',
    title: 'Colourful Fruit Stall',
    prompt: 'Look at the fruit stall. What fruits do you see? What would you ask the seller?',
    keywords: ['fruit', 'apple', 'mango', 'banana', 'stall', 'basket', 'buy', 'fresh', 'price'],
    sample: 'The fruit stall has red apples, yellow bananas, and mangoes. I would ask how much one kilo costs.',
  },
  {
    id: 'pic_study',
    title: 'Cosy Study Desk',
    prompt: 'Tell what is on the desk and what time of day it looks like.',
    keywords: ['desk', 'lamp', 'book', 'cup', 'notebook', 'pen', 'window', 'read', 'study'],
    sample: 'There is a warm lamp, an open notebook, and a blue cup on the desk next to the sunny window.',
  },
];

export const STORY_CHAIN_STARTERS = [
  {
    id: 'st1',
    buddyLines: [
      'One sunny morning, a tiny green frog found a shiny yellow key.',
      'The frog hopped straight to a tall wooden door inside the mango tree!',
      'Behind the door was a cheerful library full of talking birds.',
    ],
    prompt: 'Add one fun sentence to keep our story going!',
  },
  {
    id: 'st2',
    buddyLines: [
      'Maya packed her lunchbox and noticed a smiling paper boat in her bag.',
      'When she opened the window, a gentle breeze lifted the boat into the sky.',
      'The boat waved and asked Maya where she wanted to travel first.',
    ],
    prompt: 'What happens next in our adventure?',
  },
];

export const LISTEN_RETELL_STORIES = [
  {
    id: 'lr1',
    title: 'The Helpful Squirrel',
    story: 'A little squirrel found a lost notebook under a neem tree. She asked the crow who dropped it. Together, they returned it to a happy student waiting near the school gate.',
    keyPoints: ['squirrel', 'notebook', 'tree', 'crow', 'student', 'gate'],
    sample: 'A squirrel found a lost notebook, asked a crow for help, and gave it back to a student at the gate.',
  },
  {
    id: 'lr2',
    title: 'Rainy Day Tea',
    story: 'On Saturday afternoon, dark clouds brought cool rain to Chennai. Ravi helped his grandmother boil ginger tea and read a funny comic book aloud while they listened to the rain.',
    keyPoints: ['rain', 'ravi', 'grandmother', 'tea', 'comic', 'book'],
    sample: 'When it rained on Saturday, Ravi helped his grandmother make ginger tea and read a comic book.',
  },
];

export const SIXTY_SEC_TOPICS = [
  'My favourite food and why I enjoy it',
  'One happy day with my family or friends',
  'A place in Tamil Nadu I love visiting',
  'My dream hobby or sport to learn next',
  'Why speaking English helps me every day',
];

export const FILLER_WORDS_LIST = ['um', 'uh', 'er', 'like', 'actually', 'basically', 'you know'];

export const SAY_IT_BETTER_PAIRS = [
  { id: 'sb1', basic: 'Give me water.', better: 'Could I please have a glass of water?', tip: 'Use "Could I please..." to sound warm and polite.' },
  { id: 'sb2', basic: 'I don’t know.', better: 'I am not sure yet, let me think for a second.', tip: 'Sounds calm and confident instead of stopping cold.' },
  { id: 'sb3', basic: 'Say again.', better: 'Sorry, could you please repeat that slowly?', tip: 'Politely asks the speaker to help you understand.' },
  { id: 'sb4', basic: 'It is very good.', better: 'It is really helpful and easy to understand.', tip: 'Replace "very good" with clear describing words.' },
  { id: 'sb5', basic: 'I want to tell something.', better: 'May I share one quick idea with everyone?', tip: 'Great for school classes and team meetings.' },
];

export const TAMIL_BRIDGE_PHRASES = [
  { id: 'tb1', tamil: 'நீங்கள் எப்படி இருக்கிறீர்கள்?', translit: 'Neengal eppadi irukkireergal?', english: 'How are you doing today?' },
  { id: 'tb2', tamil: 'கொஞ்சம் மெதுவாகப் பேச முடியுமா?', translit: 'Konjam medhuvaga pesa mudiyuma?', english: 'Could you please speak a little slowly?' },
  { id: 'tb3', tamil: 'இதற்கு எவ்வளவு விலை?', translit: 'Idharku evvalavu vilai?', english: 'How much does this cost?' },
  { id: 'tb4', tamil: 'நான் இப்போது ஆங்கிலம் கற்றுக்கொண்டிருக்கிறேன்.', translit: 'Naan ippodhu aangilam katrukkondirukkiren.', english: 'I am practicing English right now.' },
  { id: 'tb5', tamil: 'உங்கள் உதவிக்கு மிகவும் நன்றி.', translit: 'Ungal udhavikku migavum nandri.', english: 'Thank you so much for your help!' },
  { id: 'tb6', tamil: 'பஸ் ஸ்டாப் எங்கே இருக்கிறது?', translit: 'Bus stop enge irukkiradhu?', english: 'Excuse me, where is the bus stop?' },
];

export const PHONE_CALL_SCRIPTS = [
  {
    id: 'ph1',
    title: 'Booking a Library Book',
    steps: [
      { speaker: 'Caller Line', text: 'Hello! Good morning. This is Sunny Library. How can I help you?', prompt: 'Greet politely and ask if the book is ready.' },
      { speaker: 'Caller Line', text: 'Sure! Let me check the shelf. Could you spell the title or tell me your name?', prompt: 'Answer clearly and thank them for checking.' },
      { speaker: 'Caller Line', text: 'Yes, we kept one copy at the front desk until 5 PM today.', prompt: 'Confirm the time and say a polite goodbye!' },
    ],
  },
  {
    id: 'ph2',
    title: 'Calling a Clinic for a Time Slot',
    steps: [
      { speaker: 'Caller Line', text: 'Good afternoon, Green Care Clinic. How may I assist you?', prompt: 'Greet warmly and ask for an evening slot.' },
      { speaker: 'Caller Line', text: 'We have a slot at 6:00 PM today. Would that work for you?', prompt: 'Say yes or ask for another clear time.' },
      { speaker: 'Caller Line', text: 'Great, you are all booked for 6:00 PM. See you then!', prompt: 'Thank the desk and end the call nicely.' },
    ],
  },
];

export const QUESTION_GAME_PROMPTS = [
  { id: 'qg1', statement: 'Riya goes to school by bus.', options: ['How does Riya go to school?', 'How Riya go school?', 'Does Riya going bus?'], correctIndex: 0 },
  { id: 'qg2', statement: 'The train arrives at six o’clock.', options: ['When train does come?', 'When does the train arrive?', 'At six train arrives?'], correctIndex: 1 },
  { id: 'qg3', statement: 'They play cricket on Sunday.', options: ['Where they play cricket?', 'What they do Sunday?', 'When do they play cricket?'], correctIndex: 2 },
  { id: 'qg4', statement: 'He bought two apples at the shop.', options: ['How many apples did he buy?', 'How much apples he buy?', 'Did he buys two apples?'], correctIndex: 0 },
];

export const WEEKLY_CHECK_PROMPTS = [
  { id: 'wc_intro', title: 'Tell me about yourself & one thing you love', guide: 'Speak for 3–5 clear sentences. Don’t worry about being perfect!' },
  { id: 'wc_day', title: 'Describe a happy moment from this week', guide: 'Say where you were, who was with you, and why it felt nice.' },
];
