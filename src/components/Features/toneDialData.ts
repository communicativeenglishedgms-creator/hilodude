export type ToneStep = 'blunt' | 'polite' | 'formal';

export interface ToneVariant {
  text: string;
  reply: string;
  context: string;
}

export interface ToneDialItem {
  id: string;
  situation: string;
  tamilNote: string;
  blunt: ToneVariant;
  polite: ToneVariant;
  formal: ToneVariant;
}

/**
 * 15 everyday requests rewritten across Blunt -> Polite -> Formal registers.
 */
export const TONE_DIAL_ITEMS: ToneDialItem[] = [
  {
    id: 'td-1',
    situation: 'Asking for drinking water',
    tamilNote: 'சாதாரணமாக "Give me water" என்பதைவிட "Could I have..." என்பது மரியாதையாக இருக்கும்.',
    blunt: {
      text: 'Give me water.',
      reply: 'Here. Wait a second.',
      context: 'Sounds like an order. Only fine with close family in a rush.',
    },
    polite: {
      text: 'Could I have some water, please?',
      reply: 'Of course! Here is a fresh glass.',
      context: 'Natural and friendly for shops, friends, and colleagues.',
    },
    formal: {
      text: 'Would it be possible to have a glass of water, please?',
      reply: 'Certainly, I will bring one for you right away.',
      context: 'Best for formal interviews, guests, and offices.',
    },
  },
  {
    id: 'td-2',
    situation: 'Asking someone to repeat',
    tamilNote: '"Repeat!" என்பது கடுமையாக ஒலிக்கும்; "Could you repeat that?" சிறந்தது.',
    blunt: {
      text: 'Say it again.',
      reply: 'Okay... I already said it once.',
      context: 'Can sound impatient or annoyed.',
    },
    polite: {
      text: 'Sorry, could you say that again?',
      reply: 'No problem at all — let me repeat that clearly.',
      context: 'Warm and easy to use in any daily chat.',
    },
    formal: {
      text: 'I beg your pardon, would you mind repeating that point?',
      reply: 'Certainly, allow me to restate it briefly.',
      context: 'Polished choice for meetings and panels.',
    },
  },
  {
    id: 'td-3',
    situation: 'Requesting leave for one day',
    tamilNote: 'அலுவலகத்தில் விடுப்பு கேட்கும்போது தெளிவாகவும் மரியாதையாகவும் சொல்லுங்கள்.',
    blunt: {
      text: 'I am not coming tomorrow.',
      reply: 'Wait, you need to ask first.',
      context: 'Sounds sudden and skips permission.',
    },
    polite: {
      text: 'Could I please take a day off tomorrow?',
      reply: 'Sure, please finish your handover notes today.',
      context: 'Respectful and clear with a helpful manager.',
    },
    formal: {
      text: 'I would like to request one day of leave tomorrow due to a personal commitment.',
      reply: 'Thank you for letting me know in advance. Your leave is noted.',
      context: 'Ideal for email or formal HR conversation.',
    },
  },
  {
    id: 'td-4',
    situation: 'Asking for a bill at a cafe',
    tamilNote: '"Bill!" என்று மட்டும் சொல்லாமல் ஒரு சிறிய வாக்கியமாகக் கேட்கலாம்.',
    blunt: {
      text: 'Bring the bill.',
      reply: 'Sure, coming.',
      context: 'Abrupt to service staff.',
    },
    polite: {
      text: 'Excuse me, could we get the bill please?',
      reply: 'Right away! Would you like to pay by card or cash?',
      context: 'Respectful and everyday.',
    },
    formal: {
      text: 'Whenever you have a moment, may we settle the bill, please?',
      reply: 'Certainly, I will bring the folder to your table shortly.',
      context: 'Gracious choice for business dinners.',
    },
  },
  {
    id: 'td-5',
    situation: 'Disagreeing with a friend or teammate',
    tamilNote: 'நேரடியாக "You are wrong" என்பதைத் தவிர்த்து மென்மையாகச் சொல்லுங்கள்.',
    blunt: {
      text: 'That is wrong.',
      reply: 'Oh... why are you saying it like that?',
      context: 'Shuts down the conversation.',
    },
    polite: {
      text: 'I see your point, but I think we could try another way.',
      reply: 'Good thought — what are you thinking?',
      context: 'Keeps teamwork friendly and open.',
    },
    formal: {
      text: 'May I suggest an alternative perspective on that approach?',
      reply: 'Please go ahead, we welcome another viewpoint.',
      context: 'Strong, calm tone for office reviews.',
    },
  },
  {
    id: 'td-6',
    situation: 'Borrowing a pen or charger',
    tamilNote: 'மற்றவர் பொருளைக் கேட்கும்போது "May I" அல்லது "Could I" பயன்படுத்துங்கள்.',
    blunt: {
      text: 'Give me your pen.',
      reply: 'Take it and give it back.',
      context: 'Works only with a sibling or close buddy.',
    },
    polite: {
      text: 'Could I borrow your pen for a minute?',
      reply: 'Sure, here you go!',
      context: 'Polite for college, banks, and counters.',
    },
    formal: {
      text: 'Would you happen to have a spare pen I might borrow briefly?',
      reply: 'Yes, of course — feel free to use this one.',
      context: 'Very courteous with strangers or officials.',
    },
  },
  {
    id: 'td-7',
    situation: 'Asking someone to move aside',
    tamilNote: 'பேருந்திலோ கடையிலோ "Move!" என்றால் கோபம் வரலாம்.',
    blunt: {
      text: 'Move out of the way.',
      reply: 'Hey, watch your tone!',
      context: 'Can easily start an argument.',
    },
    polite: {
      text: 'Excuse me, could I get past please?',
      reply: 'Oh sorry! Please go ahead.',
      context: 'Instant cooperation on buses and queues.',
    },
    formal: {
      text: 'Pardon me, would you allow me to pass through?',
      reply: 'Of course, right after you.',
      context: 'Polished in quiet offices or events.',
    },
  },
  {
    id: 'td-8',
    situation: 'Checking a deadline',
    tamilNote: 'நேரத்தைக் கேட்கும்போது பதற்றம் இல்லாமல் தெளிவாகக் கேட்கலாம்.',
    blunt: {
      text: 'When do you want this?',
      reply: 'Tomorrow.',
      context: 'Short and slightly flat.',
    },
    polite: {
      text: 'Could you confirm when you need this finished?',
      reply: 'By Friday afternoon would be great.',
      context: 'Clear and easy to reply to.',
    },
    formal: {
      text: 'Could you kindly confirm the preferred deadline for this submission?',
      reply: 'Please submit it by 4 PM this Friday. Thank you.',
      context: 'Best for emails and managers.',
    },
  },
  {
    id: 'td-9',
    situation: 'Saying you are late',
    tamilNote: 'தாமதத்திற்கு முதலில் மன்னிப்பு கேட்டு, எப்போது வருவீர்கள் என்று சொல்லுங்கள்.',
    blunt: {
      text: 'I am late.',
      reply: 'Okay, how long?',
      context: 'Missing apology and arrival time.',
    },
    polite: {
      text: 'Sorry I am running late — I will be there in 10 minutes.',
      reply: 'Thanks for telling me! See you soon.',
      context: 'Honest and considerate.',
    },
    formal: {
      text: 'My apologies for the delay. I expect to arrive in approximately ten minutes.',
      reply: 'Thank you for the update. We will hold the start briefly.',
      context: 'Right tone for interviews and clients.',
    },
  },
  {
    id: 'td-10',
    situation: 'Turning down an invitation',
    tamilNote: 'நேரடியாக "No" சொல்வதற்குப் பதில் நன்றி கூறி மறுப்பது அழகு.',
    blunt: {
      text: 'No, I cannot come.',
      reply: 'Oh, okay.',
      context: 'Sounds cold.',
    },
    polite: {
      text: 'Thanks for inviting me! I am busy today, maybe next time.',
      reply: 'No worries, let us plan for next weekend!',
      context: 'Protects the friendship.',
    },
    formal: {
      text: 'Thank you kindly for the invitation. Unfortunately, I have a prior engagement.',
      reply: 'We understand completely and hope to see you next time.',
      context: 'Gracious for official events.',
    },
  },
  {
    id: 'td-11',
    situation: 'Asking for help carrying bags',
    tamilNote: 'உதவி கேட்கும்போது "Can you help me?" என்பதை மென்மையாக்கலாம்.',
    blunt: {
      text: 'Hold this bag.',
      reply: 'Fine, hold on.',
      context: 'Assumes the other person must help.',
    },
    polite: {
      text: 'Could you please help me hold this bag for a second?',
      reply: 'Sure, happy to help!',
      context: 'Friendly and respectful.',
    },
    formal: {
      text: 'Would you be kind enough to assist me with this bag for a moment?',
      reply: 'Certainly, let me take that for you.',
      context: 'Courteous with someone you just met.',
    },
  },
  {
    id: 'td-12',
    situation: 'Following up on a reply',
    tamilNote: 'நினைவூட்டும்போது குறை சொல்வது போல் அல்லாமல் பணிவாகக் கேட்கவும்.',
    blunt: {
      text: 'Why did you not reply?',
      reply: 'I was busy!',
      context: 'Sounds accusing.',
    },
    polite: {
      text: 'Hi, just checking if you had a chance to see my message.',
      reply: 'Sorry for the delay! I will check it today.',
      context: 'Warm nudge that gets quick answers.',
    },
    formal: {
      text: 'I am writing to gently follow up on my previous message regarding the application.',
      reply: 'Thank you for following up. We will update you by tomorrow.',
      context: 'Professional email standard.',
    },
  },
  {
    id: 'td-13',
    situation: 'Asking someone to lower volume',
    tamilNote: 'சத்தத்தைக் குறைக்கச் சொல்லும்போது சண்டை போடும் தொனி தேவையில்லை.',
    blunt: {
      text: 'Turn down that phone!',
      reply: 'Don’t shout at me.',
      context: 'Escalates tension fast.',
    },
    polite: {
      text: 'Excuse me, could you lower the volume a bit please?',
      reply: 'Oh sorry, I will put on earphones.',
      context: 'Calm and effective in public.',
    },
    formal: {
      text: 'Would you mind reducing the volume slightly so everyone can focus?',
      reply: 'Certainly, my apologies for the disturbance.',
      context: 'Ideal for libraries and shared halls.',
    },
  },
  {
    id: 'td-14',
    situation: 'Asking for the Wi-Fi password',
    tamilNote: 'கடையில் அல்லது அலுவலகத்தில் கடவுச்சொல் கேட்க எளிய முறை.',
    blunt: {
      text: 'Tell me the Wi-Fi password.',
      reply: 'It’s on the wall.',
      context: 'Too direct for a desk.',
    },
    polite: {
      text: 'Could you please share the Wi-Fi password?',
      reply: 'Sure, it is written right here on this card.',
      context: 'Simple and polite anywhere.',
    },
    formal: {
      text: 'May I request access to the guest Wi-Fi network, please?',
      reply: 'Of course, here is the guest login slip.',
      context: 'Great for corporate reception desks.',
    },
  },
  {
    id: 'td-15',
    situation: 'Asking for feedback on your work',
    tamilNote: 'கருத்து கேட்கும்போது கற்றுக்கொள்ளும் ஆர்வத்தைக் காட்டுங்கள்.',
    blunt: {
      text: 'Is this good or bad?',
      reply: 'It is okay I guess.',
      context: 'Invites only a vague answer.',
    },
    polite: {
      text: 'Could you share one thing I can improve here?',
      reply: 'Sure — the idea is clear, try shortening the intro.',
      context: 'Gets practical advice immediately.',
    },
    formal: {
      text: 'I would greatly appreciate your feedback on how I could strengthen this draft.',
      reply: 'I would be glad to review it and share detailed notes shortly.',
      context: 'Strong phrasing for mentors and bosses.',
    },
  },
];
