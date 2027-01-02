export type RescueTrigger = 'too_fast' | 'hard_word' | 'interrupted';

export interface RescueSituation {
  id: string;
  title: string;
  trigger: RescueTrigger;
  speaker: string;
  line: string;
  ttsRate: number;
  hardWord?: string;
  choices: string[];
  bestIndex: number;
  keywords: string[];
  whyEn: string;
  whyTa: string;
}

/**
 * 12 real-world situations for staying calm when speech goes too fast,
 * uses an unfamiliar word, or interrupts you.
 */
export const RESCUE_SITUATIONS: RescueSituation[] = [
  {
    id: 'rs-1',
    title: 'Bus counter announcement',
    trigger: 'too_fast',
    speaker: 'Counter Clerk',
    line: 'Platform four bus departs at seven thirty sharp; change bay after signal.',
    ttsRate: 1.48,
    choices: [
      'Sorry, could you say that a bit slower, please?',
      'What is your problem?',
      'Okay fine bye.',
    ],
    bestIndex: 0,
    keywords: ['slow', 'slower', 'again', 'repeat', 'pardon', 'sorry'],
    whyEn: 'Polite and specific: you ask the clerk to slow down without feeling shy.',
    whyTa: 'வேகமாகப் பேசினால் தயங்காமல் "கொஞ்சம் மெதுவாகச் சொல்ல முடியுமா?" என்று கேட்கலாம்.',
  },
  {
    id: 'rs-2',
    title: 'Manager uses a tough word',
    trigger: 'hard_word',
    speaker: 'Team Lead',
    line: 'Please send me a concise summary before lunch.',
    ttsRate: 1.0,
    hardWord: 'concise',
    choices: [
      'Sorry, what does "concise" mean here?',
      'Yes I know everything.',
      'No thank you.',
    ],
    bestIndex: 0,
    keywords: ['mean', 'meaning', 'concise', 'explain', 'simple'],
    whyEn: 'Asking what one word means keeps you accurate and saves mistakes.',
    whyTa: 'ஒரு வார்த்தை புரியாவிட்டால் அதன் அர்த்தத்தைக் கேட்பது தவறுகளைத் தவிர்க்கும்.',
  },
  {
    id: 'rs-3',
    title: 'Cut off during an interview',
    trigger: 'interrupted',
    speaker: 'Panel Member',
    line: 'Hold on, hold on — skip that and talk about your next role.',
    ttsRate: 1.15,
    choices: [
      'May I finish this point in one quick sentence?',
      'Stop talking to me!',
      'I give up.',
    ],
    bestIndex: 0,
    keywords: ['finish', 'one sentence', 'second', 'moment', 'allow', 'may i'],
    whyEn: 'Calmly asking for one quick sentence shows poise under pressure.',
    whyTa: 'அமைதியாக "ஒரு நிமிடம் இதை முடிக்கலாமா?" என்பது தன்னம்பிக்கையைக் காட்டும்.',
  },
  {
    id: 'rs-4',
    title: 'Phone call at noisy tea stall',
    trigger: 'too_fast',
    speaker: 'Courier Caller',
    line: 'I’m waiting near the blue tank — turn left past the bank in 2 minutes.',
    ttsRate: 1.45,
    choices: [
      'It is noisy here. Could you repeat the landmark slowly?',
      'I cannot hear, bye.',
      'Speak loudly!',
    ],
    bestIndex: 0,
    keywords: ['repeat', 'again', 'noisy', 'slow', 'landmark', 'sorry'],
    whyEn: 'Naming the noise gives the caller a clear reason to repeat calmly.',
    whyTa: 'சத்தமாக உள்ளது என்று கூறி மீண்டும் கேட்பது இயல்பான அணுகுமுறை.',
  },
  {
    id: 'rs-5',
    title: 'Hospital desk word',
    trigger: 'hard_word',
    speaker: 'Receptionist',
    line: 'Bring your reimbursement receipt tomorrow morning.',
    ttsRate: 1.0,
    hardWord: 'reimbursement',
    choices: [
      'Could you explain what "reimbursement" means in simple words?',
      'Sure, I will bring a bicycle.',
      'Nothing else.',
    ],
    bestIndex: 0,
    keywords: ['mean', 'explain', 'simple', 'reimbursement', 'what is'],
    whyEn: 'Health and bill paperwork matter — always confirm hard terms.',
    whyTa: 'மருத்துவமனை அல்லது பில் வார்த்தைகள் புரியாவிட்டால் எளிய வார்த்தையில் கேட்கவும்.',
  },
  {
    id: 'rs-6',
    title: 'Interrupted in a college meeting',
    trigger: 'interrupted',
    speaker: 'Classmate',
    line: 'No, wait, I already have a better plan for Friday.',
    ttsRate: 1.15,
    choices: [
      'Let me finish my idea, and then I would love to hear yours.',
      'You are rude.',
      'Whatever you say.',
    ],
    bestIndex: 0,
    keywords: ['finish', 'then', 'hear yours', 'one moment', 'please'],
    whyEn: 'You protect your turn while showing respect for the other person.',
    whyTa: 'உங்கள் கருத்தை முடித்துவிட்டு மற்றவர் கருத்தையும் கேட்கத் தயாராக இருப்பதைக் காட்டும்.',
  },
  {
    id: 'rs-7',
    title: 'Fast railway announcement',
    trigger: 'too_fast',
    speaker: 'Station Guide',
    line: 'The express from Egmore has been rescheduled to platform six, not three.',
    ttsRate: 1.5,
    choices: [
      'Excuse me, did you say platform six?',
      'Why is everything so confusing?',
      'Okay thanks.',
    ],
    bestIndex: 0,
    keywords: ['did you say', 'confirm', 'platform', 'repeat', 'again', 'slow'],
    whyEn: 'Repeating back the key number confirms you heard the right platform.',
    whyTa: 'முக்கிய எண்ணைத் திரும்பச் சொல்லி உறுதிப்படுத்திக் கொள்ளுங்கள்.',
  },
  {
    id: 'rs-8',
    title: 'HR mentions probation',
    trigger: 'hard_word',
    speaker: 'HR Officer',
    line: 'There is a three-month probation period for this role.',
    ttsRate: 1.0,
    hardWord: 'probation',
    choices: [
      'Could you tell me what "probation period" includes here?',
      'I hate tests.',
      'No problem, bye.',
    ],
    bestIndex: 0,
    keywords: ['mean', 'include', 'probation', 'explain', 'tell me'],
    whyEn: 'Asking what it includes sounds thoughtful and mature, not weak.',
    whyTa: '"probation" காலத்தில் என்ன நடக்கும் என்று கேட்பது அறிவார்ந்த செயல்.',
  },
  {
    id: 'rs-9',
    title: 'Bank clerk talks over you',
    trigger: 'interrupted',
    speaker: 'Bank Staff',
    line: 'Just sign at the bottom, next person please.',
    ttsRate: 1.2,
    choices: [
      'One quick second, I still have one question about the fee.',
      'I will shout then.',
      'Okay I will sign blindly.',
    ],
    bestIndex: 0,
    keywords: ['second', 'moment', 'question', 'wait', 'finish'],
    whyEn: 'Before signing anything, calmly ask for one moment to check.',
    whyTa: 'கையெழுத்துப் போடும் முன் ஒரு கேள்வி கேட்கத் தயங்க வேண்டாம்.',
  },
  {
    id: 'rs-10',
    title: 'Teacher gives fast homework list',
    trigger: 'too_fast',
    speaker: 'Lecturer',
    line: 'Read chapter four, do set B, and email the PDF by five pm sharp.',
    ttsRate: 1.48,
    choices: [
      'Sorry sir, could you repeat the deadline once more?',
      'I did not listen.',
      'Too much work.',
    ],
    bestIndex: 0,
    keywords: ['repeat', 'deadline', 'again', 'once more', 'slow', 'sorry'],
    whyEn: 'Asking specifically for the deadline shows you are paying attention.',
    whyTa: 'கடைசி நேரத்தை மட்டும் மீண்டும் கேட்டால் நீங்கள் கவனித்தது தெரியும்.',
  },
  {
    id: 'rs-11',
    title: 'Software word at office',
    trigger: 'hard_word',
    speaker: 'Colleague',
    line: 'We can iterate on the draft after tomorrow’s call.',
    ttsRate: 1.0,
    hardWord: 'iterate',
    choices: [
      'Just to be sure, does "iterate" mean improve it step by step?',
      'I already finished everything.',
      'Leave it.',
    ],
    bestIndex: 0,
    keywords: ['mean', 'improve', 'iterate', 'sure', 'step by step'],
    whyEn: 'Guessing briefly and checking ("does X mean Y?") is a fluent speaker habit.',
    whyTa: 'புரிந்ததை வைத்து "இதன் அர்த்தம் இதுதானா?" என்று கேட்பது நல்ல பழக்கம்.',
  },
  {
    id: 'rs-12',
    title: 'Friend jumps in mid-story',
    trigger: 'interrupted',
    speaker: 'Friend',
    line: 'Oh I know that cafe, I went there last week!',
    ttsRate: 1.12,
    choices: [
      'Hold on, let me finish the funny part first!',
      'Never talk to me again.',
      'Okay forget it.',
    ],
    bestIndex: 0,
    keywords: ['hold on', 'finish', 'first', 'wait', 'let me'],
    whyEn: 'Warm and playful — keeps the conversation friendly and brings it back to you.',
    whyTa: 'நட்பாக "நான் அந்தத் தமாஷ் பகுதியை முடித்துவிடுகிறேன்" என்று சொல்லலாம்.',
  },
];
