export type AnimalId = 'hoot' | 'zara' | 'tara' | 'bruno' | 'misha' | 'leo' | 'pip';

export type InterviewState =
  | 'idle'
  | 'greeting'
  | 'speaking'
  | 'listening'
  | 'thinking'
  | 'happy'
  | 'encouraging'
  | 'goodbye';

/** 6 distinct audio-driven mouth/beak shapes for crisp lip-sync */
export type MouthBeakShape = 'closed' | 'slight' | 'mid' | 'open' | 'round' | 'wide';

export type IdleHabit =
  | 'breathe'
  | 'glance'
  | 'tilt'
  | 'ruffle'
  | 'adjust_glasses'
  | 'sip_tea'
  | 'write'
  | 'stretch';

export const ALL_INTERVIEW_STATES: ReadonlyArray<{
  id: InterviewState;
  label: string;
  description: string;
}> = [
  { id: 'idle', label: 'Idle', description: 'Random natural habits — breathing, blinks, glances, ruffle, glasses, tea, writing, stretching' },
  { id: 'greeting', label: 'Greeting', description: 'Warm welcoming wave and raised brows' },
  { id: 'speaking', label: 'Speaking', description: '6 audio-driven shapes, head emphasis, lively gestures' },
  { id: 'listening', label: 'Listening', description: 'Leans forward, soft nods, jotting notes' },
  { id: 'thinking', label: 'Thinking', description: 'Thoughtful tilt, upward glance, furrowed brow' },
  { id: 'happy', label: 'Happy', description: 'Bright squinted eyes, joyful lift and nod' },
  { id: 'encouraging', label: 'Encouraging', description: 'Warm supportive smile and steady approving nod' },
  { id: 'goodbye', label: 'Goodbye', description: 'Slow parting wave and closing bow' },
] as const;

export const ALL_IDLE_HABITS: ReadonlyArray<{ id: IdleHabit; label: string }> = [
  { id: 'breathe', label: 'Breathe' },
  { id: 'glance', label: 'Glance' },
  { id: 'tilt', label: 'Head tilt' },
  { id: 'ruffle', label: 'Ruffle' },
  { id: 'adjust_glasses', label: 'Glasses' },
  { id: 'sip_tea', label: 'Sip drink' },
  { id: 'write', label: 'Write note' },
  { id: 'stretch', label: 'Stretch' },
] as const;

export const KOKORO_SHARED_CONFIG = {
  modelId: 'onnx-community/Kokoro-82M-v1.0-ONNX',
  dtype: 'q8' as const,
  estimatedMb: 85,
} as const;

export interface AnimalProfile {
  id: AnimalId;
  judgeId: string;
  name: string;
  species: string;
  role: string;
  shortBio: string;
  officeName: string;
  accentHex: string;
  doorHex: string;
  drinkName: string;
  kokoroVoice:
    | 'bm_george'
    | 'af_bella'
    | 'af_heart'
    | 'am_puck'
    | 'bf_emma'
    | 'am_michael'
    | 'bm_fable';
  speakingSpeed: number;
  browserLang: string;
  browserPitch: number;
  browserRate: number;
  preferFemale: boolean;
  habits: ReadonlyArray<IdleHabit>;
  greetings: ReadonlyArray<string>;
  goodbyes: ReadonlyArray<string>;
  encouragements: ReadonlyArray<string>;
  quickReactions: ReadonlyArray<string>;
  adminSampleLine: string;
}

export const ANIMAL_CAST: ReadonlyArray<AnimalProfile> = [
  {
    id: 'hoot',
    judgeId: 'professor_owl',
    name: 'Hoot',
    species: 'Wise Owl',
    role: 'Academic Interviewer',
    shortBio: 'Thoughtful, calm, and warmly encouraging. Loves clear examples.',
    officeName: 'The Oak Study',
    accentHex: '#B45309',
    doorHex: '#4A2B18',
    drinkName: 'chamomile tea',
    kokoroVoice: 'bm_george',
    speakingSpeed: 0.94,
    browserLang: 'en-GB',
    browserPitch: 0.95,
    browserRate: 0.94,
    preferFemale: false,
    habits: ['breathe', 'glance', 'tilt', 'ruffle', 'adjust_glasses', 'sip_tea', 'write', 'stretch'],
    greetings: [
      'Good to see you in my study! I am Hoot. Take a steady breath, and let us enjoy a clear, thoughtful conversation.',
      'Welcome in! Pull up a chair. I am Hoot — speak naturally, and do not worry about perfection.',
    ],
    goodbyes: [
      'Thank you for a splendid chat! I have tucked my notes into your report. Until next time, keep speaking clearly.',
      'Well done today! Your report is ready whenever you are — steady practice builds lasting wisdom.',
    ],
    encouragements: ['A very thoughtful point.', 'Nicely phrased.', 'I appreciate that clear example.'],
    quickReactions: ['Hmm, quite right.', 'I see where you are heading.', 'A sensible observation.'],
    adminSampleLine: 'Good evening! I am Hoot. Let us test all six beak shapes clearly.',
  },
  {
    id: 'zara',
    judgeId: 'animal_zara',
    name: 'Zara',
    species: 'Quick Fox',
    role: 'Startup & Tech Lead',
    shortBio: 'Crisp, curious, and energetic. Sharpens fast, structured thinking.',
    officeName: 'The Sunlit Studio',
    accentHex: '#C2410C',
    doorHex: '#5C3A28',
    drinkName: 'espresso',
    kokoroVoice: 'af_bella',
    speakingSpeed: 1.06,
    browserLang: 'en-US',
    browserPitch: 1.08,
    browserRate: 1.05,
    preferFemale: true,
    habits: ['breathe', 'glance', 'tilt', 'ruffle', 'sip_tea', 'write', 'stretch'],
    greetings: [
      'Hey there! I am Zara. Welcome to the studio — keep it crisp, be yourself, and let us dive right in!',
      'Glad you made it! I am Zara. Give me your real stories and punchy answers. Ready when you are!',
    ],
    goodbyes: [
      'Awesome pace today! I logged every highlight in your report. Keep pushing that sharpness!',
      'Loved the energy! Check your report and see how fast your clarity is growing.',
    ],
    encouragements: ['Sharp answer!', 'Oh, I like that angle.', 'Crisp and straight to the point.'],
    quickReactions: ['Got it — fast thinking!', 'Nice pivot there.', 'Clever take.'],
    adminSampleLine: 'Hey! I am Zara. Quick, clear, and ready to check all six mouth shapes!',
  },
  {
    id: 'tara',
    judgeId: 'animal_tara',
    name: 'Tara',
    species: 'Patient Elephant',
    role: 'Empathy & Growth Coach',
    shortBio: 'Unrushed, kind, and deeply attentive. Great for building confidence.',
    officeName: 'The Conservatory',
    accentHex: '#0F766E',
    doorHex: '#3B4D42',
    drinkName: 'ginger tea',
    kokoroVoice: 'af_heart',
    speakingSpeed: 0.9,
    browserLang: 'en-US',
    browserPitch: 0.96,
    browserRate: 0.9,
    preferFemale: true,
    habits: ['breathe', 'glance', 'tilt', 'ruffle', 'sip_tea', 'write', 'stretch'],
    greetings: [
      'Welcome to the conservatory. I am Tara. There is no rush at all — take all the time you need to share your thoughts.',
      'Hello, friend. I am Tara. Settle in comfortably, breathe deeply, and speak from your own experience.',
    ],
    goodbyes: [
      'Thank you for sharing so openly today. Your full report is ready with gentle next steps.',
      'You did wonderfully — calm and steady wins every time. Go take a look at your report.',
    ],
    encouragements: ['That came across warmly.', 'Thank you for sharing that honestly.', 'Lovely patience and clarity.'],
    quickReactions: ['I hear you clearly.', 'That took real thought.', 'Very gently put.'],
    adminSampleLine: 'Hello! I am Tara. Take a gentle breath while we check every speaking shape.',
  },
  {
    id: 'bruno',
    judgeId: 'animal_bruno',
    name: 'Bruno',
    species: 'Cheerful Dog',
    role: 'Everyday Fluency Buddy',
    shortBio: 'Upbeat, friendly, and practical. Makes daily English feel effortless.',
    officeName: 'The Sunny Cabin',
    accentHex: '#B45309',
    doorHex: '#634124',
    drinkName: 'cool water',
    kokoroVoice: 'am_puck',
    speakingSpeed: 1.04,
    browserLang: 'en-US',
    browserPitch: 1.04,
    browserRate: 1.04,
    preferFemale: false,
    habits: ['breathe', 'glance', 'tilt', 'ruffle', 'sip_tea', 'write', 'stretch'],
    greetings: [
      'Woohoo, glad you stopped by! I am Bruno. Relax, chat like a friend, and let us have a great practice round!',
      'Hey friend! I am Bruno. No stiff rules here — just real talk and good vibes. Let us get started!',
    ],
    goodbyes: [
      'High five! That was super fun. Your report is waiting with your biggest wins!',
      'Awesome job hanging in there! Check out your report and give yourself a pat on the back.',
    ],
    encouragements: ['Love that energy!', 'Nice one — super clear!', 'You nailed that example!'],
    quickReactions: ['Haha, fair point!', 'Totally get that!', 'Cool story!'],
    adminSampleLine: 'Hey there! I am Bruno. Let us test these six super smooth speaking shapes!',
  },
  {
    id: 'misha',
    judgeId: 'animal_misha',
    name: 'Misha',
    species: 'Sharp Cat',
    role: 'Editorial & Clarity Editor',
    shortBio: 'Poised, observant, and exact. Polishes tone, phrasing, and nuance.',
    officeName: 'The Editorial Loft',
    accentHex: '#881337',
    doorHex: '#2C2629',
    drinkName: 'dark roast',
    kokoroVoice: 'bf_emma',
    speakingSpeed: 0.98,
    browserLang: 'en-GB',
    browserPitch: 1.03,
    browserRate: 0.98,
    preferFemale: true,
    habits: ['breathe', 'glance', 'tilt', 'adjust_glasses', 'sip_tea', 'write', 'stretch'],
    greetings: [
      'Good day. I am Misha. Choose your words with care, keep your sentences tidy, and show me how clearly you think.',
      'Welcome to the loft. I am Misha. Quality always beats quantity — let us hear your sharpest phrasing today.',
    ],
    goodbyes: [
      'Quite poised. I have noted your strongest turns and a few crisp edits inside your report.',
      'A neat, focused session. Review your report to polish the smallest details.',
    ],
    encouragements: ['Clean phrasing.', 'Precisely said.', 'Good restraint and structure.'],
    quickReactions: ['Fair distinction.', 'Well observed.', 'Interesting choice of words.'],
    adminSampleLine: 'Good day. I am Misha. Let us inspect every precise mouth position together.',
  },
  {
    id: 'leo',
    judgeId: 'animal_leo',
    name: 'Leo',
    species: 'Confident Lion',
    role: 'Executive Panel Chair',
    shortBio: 'Composed, bold, and commanding. Builds presence for big interviews.',
    officeName: 'The Executive Library',
    accentHex: '#92400E',
    doorHex: '#3B2314',
    drinkName: 'sparkling water',
    kokoroVoice: 'am_michael',
    speakingSpeed: 0.95,
    browserLang: 'en-US',
    browserPitch: 0.86,
    browserRate: 0.94,
    preferFemale: false,
    habits: ['breathe', 'glance', 'tilt', 'ruffle', 'sip_tea', 'write', 'stretch'],
    greetings: [
      'Welcome. I am Leo. Sit tall, own your story, and speak with quiet conviction. Let us begin.',
      'Good to meet you. I am Leo. I care about substance, ownership, and calm judgment under pressure.',
    ],
    goodbyes: [
      'Strong presence today. Study the feedback in your report and walk into your next room with pride.',
      'Respectable effort. Your full leadership summary is ready for review.',
    ],
    encouragements: ['Strong ownership.', 'Solid command of the point.', 'Clear leadership instinct.'],
    quickReactions: ['That shows poise.', 'A decisive answer.', 'Worth backing up further.'],
    adminSampleLine: 'Welcome. I am Leo. Let us verify confident pacing and all six speaking shapes.',
  },
  {
    id: 'pip',
    judgeId: 'animal_pip',
    name: 'Pip',
    species: 'Friendly Panda',
    role: 'Calm Storytelling Mentor',
    shortBio: 'Warm, gentle, and playful. Helps turn shy moments into clear stories.',
    officeName: 'The Bamboo Room',
    accentHex: '#3F6212',
    doorHex: '#4E3B2B',
    drinkName: 'matcha tea',
    kokoroVoice: 'bm_fable',
    speakingSpeed: 0.96,
    browserLang: 'en-GB',
    browserPitch: 1.0,
    browserRate: 0.96,
    preferFemale: false,
    habits: ['breathe', 'glance', 'tilt', 'ruffle', 'sip_tea', 'write', 'stretch'],
    greetings: [
      'Oh, hello! I am Pip. Make yourself right at home in the bamboo room — let us trade a few great stories.',
      'Welcome, welcome! I am Pip. Take a sip of calm air, smile a little, and tell me what matters to you.',
    ],
    goodbyes: [
      'What a cosy conversation! Your report is ready — thank you for bringing your best stories today.',
      'Bravo! Every session makes speaking feel lighter. Go explore your feedback report.',
    ],
    encouragements: ['What a lovely story!', 'That felt so genuine.', 'You painted a clear picture.'],
    quickReactions: ['Oh, how memorable!', 'I can picture that easily.', 'That made me smile.'],
    adminSampleLine: 'Hello! I am Pip. Let us test all six friendly speaking shapes in the bamboo room.',
  },
];

export function getAnimalById(id?: string | null): AnimalProfile {
  if (!id) return ANIMAL_CAST[0];
  const byId = ANIMAL_CAST.find((a) => a.id === id || a.judgeId === id);
  return byId || ANIMAL_CAST[0];
}

export function pickCastLine(lines: ReadonlyArray<string>, seed = 0): string {
  return lines[Math.abs(seed) % lines.length] || '';
}

export interface TopicDef {
  id: string;
  label: string;
  shortDesc: string;
  questions: Array<{ question: string; followUp: string }>;
}

export type InterviewDifficulty = 'easy' | 'normal' | 'hard';

export const DIFFICULTY_OPTIONS: ReadonlyArray<{
  id: InterviewDifficulty;
  label: string;
  thinkSeconds: number;
  speedDelta: number;
}> = [
  { id: 'easy', label: 'Easy', thinkSeconds: 60, speedDelta: -0.06 },
  { id: 'normal', label: 'Normal', thinkSeconds: 45, speedDelta: 0 },
  { id: 'hard', label: 'Hard', thinkSeconds: 30, speedDelta: 0.05 },
];

export const INTERVIEW_QUESTION_COUNTS: ReadonlyArray<3 | 6 | 9 | 12> = [3, 6, 9, 12];

export const TOPIC_HINTS: Record<string, string> = {
  everyday: 'Start with a simple personal detail, then share why it matters to you.',
  job: 'Use Situation → Action → Result in 2 or 3 clear sentences.',
  career: 'Say what you decided, how you handled people, and what changed.',
  academic: 'Connect your curiosity to a specific subject, project, or future goal.',
  opinions: 'State your view clearly, give one reason, and mention one balanced point.',
  workplace: 'Keep your tone calm and polite, then suggest one practical next step.',
};

export const INTERVIEW_TOPICS: ReadonlyArray<TopicDef> = [
  {
    id: 'everyday',
    label: 'Everyday Conversation',
    shortDesc: 'Warm daily English, habits, stories, and clear phrasing.',
    questions: [
      { question: 'Could you tell me a little about yourself and how you usually spend your weekends?', followUp: 'What part of that routine helps you recharge the most?' },
      { question: 'Tell me about a book, film, or conversation that changed how you think about something.', followUp: 'What single idea from it stayed with you the longest?' },
      { question: 'Describe a place in your town or city that you would happily show a first-time visitor.', followUp: 'Why would you pick that spot over somewhere more famous?' },
      { question: 'What is a small habit you are proud of building over the past year?', followUp: 'How did you keep it going on busy or low-energy days?' },
      { question: 'If you had one completely free afternoon tomorrow, how would you plan it?', followUp: 'Would you share that afternoon with someone or enjoy it solo?' },
      { question: 'Tell me about something challenging you learned recently and how you approached it.', followUp: 'If you taught that skill to a friend, what first step would you give them?' },
      { question: 'What makes someone a genuinely good listener in everyday life?', followUp: 'Can you share a moment when someone listened well to you?' },
      { question: 'Describe a meal or recipe that brings back a strong memory for you.', followUp: 'What makes that memory stand out even now?' },
      { question: 'How do you usually make a decision when two options both seem equally good?', followUp: 'Can you give a quick example of when that worked well?' },
      { question: 'What is one skill you would like to feel more confident speaking about this year?', followUp: 'What small practice step could help you build that confidence?' },
      { question: 'Tell me about a time you laughed unexpectedly during an ordinary day.', followUp: 'What turned that ordinary moment into a memorable one?' },
      { question: 'How do you stay calm when plans change at the very last minute?', followUp: 'What is the very first thing you tell yourself or do?' },
    ],
  },
  {
    id: 'job',
    label: 'Job Interview',
    shortDesc: 'Core hiring questions with real examples and clear impact.',
    questions: [
      { question: 'Walk me through your background and what drew you to the role you are preparing for.', followUp: 'Which single achievement from that path best proves you are ready?' },
      { question: 'Tell me about a problem at work or university that you solved step by step.', followUp: 'What would you handle differently if you faced that problem today?' },
      { question: 'Describe a time you had to meet a tight deadline while keeping quality high.', followUp: 'How did you decide what to finish first and what to simplify?' },
      { question: 'Share an example of receiving honest feedback that initially felt hard to hear.', followUp: 'What concrete change did you make after that conversation?' },
      { question: 'Tell me about a time you disagreed politely with a teammate or manager.', followUp: 'How did you make sure both viewpoints were respected?' },
      { question: 'What is one strength people reliably count on you for?', followUp: 'Can you recall a recent situation where that strength made a difference?' },
      { question: 'What area of your work are you actively improving right now?', followUp: 'How are you measuring whether you are getting better?' },
      { question: 'Describe a situation where instructions were unclear and you still moved forward.', followUp: 'What questions did you ask to reduce the guesswork?' },
      { question: 'Tell me about a project that did not go as planned and what you learned.', followUp: 'How did you communicate the setback to the people relying on you?' },
      { question: 'Why should a team feel comfortable trusting you with an important responsibility?', followUp: 'Give me one specific habit that builds that trust.' },
      { question: 'How do you explain a technical or complex idea to someone outside your field?', followUp: 'What analogy or structure helps you keep it simple?' },
      { question: 'What kind of team environment brings out your very best work?', followUp: 'What do you personally contribute to keep that environment healthy?' },
    ],
  },
  {
    id: 'career',
    label: 'Career & Leadership',
    shortDesc: 'Ownership, mentoring, tough choices, and clear judgment.',
    questions: [
      { question: 'Tell me about a moment you stepped up to lead without being asked.', followUp: 'How did you bring others along without sounding pushy?' },
      { question: 'Describe a time you helped a colleague or classmate grow in confidence.', followUp: 'How did you know your support actually worked?' },
      { question: 'Share a decision where you chose long-term quality over a quick win.', followUp: 'How did you explain that trade-off to others?' },
      { question: 'Where do you hope your skills take you over the next two or three years?', followUp: 'What gap between today and that goal matters most right now?' },
      { question: 'Tell me about a mistake you owned openly rather than covering up.', followUp: 'What reaction did you get, and what did that teach you?' },
      { question: 'How do you keep a group focused when everyone has competing priorities?', followUp: 'Give me an example where you reset expectations smoothly.' },
      { question: 'What does calm, fair leadership look like to you during stressful weeks?', followUp: 'Which leader or mentor shaped that view for you?' },
      { question: 'Describe a time you had to say no professionally to an extra request.', followUp: 'What alternative or clear boundary did you offer instead?' },
      { question: 'How do you stay curious and avoid falling into stale routines?', followUp: 'What have you studied or tested recently just to stay sharp?' },
      { question: 'Tell me about an unpopular idea you defended thoughtfully.', followUp: 'What evidence or story helped others listen carefully?' },
      { question: 'How do you balance giving honest critique with keeping morale high?', followUp: 'Can you share phrasing you find genuinely effective?' },
      { question: 'Looking back, which career lesson took you the longest to truly learn?', followUp: 'How does that lesson guide your choices today?' },
    ],
  },
  {
    id: 'academic',
    label: 'College & Study Abroad',
    shortDesc: 'Admissions panels, motivation, goals, and clear reasoning.',
    questions: [
      { question: 'What sparked your interest in the subject or programme you are pursuing?', followUp: 'How has that interest matured since you first discovered it?' },
      { question: 'Why is this the right moment for you to take this next academic step?', followUp: 'What do you hope to contribute to your future classroom or cohort?' },
      { question: 'Tell me about an assignment or research topic you genuinely enjoyed digging into.', followUp: 'What surprising detail did you uncover along the way?' },
      { question: 'How do you expect to adapt to living or studying in an unfamiliar environment?', followUp: 'What experience has already tested your adaptability?' },
      { question: 'Describe a time you struggled with a difficult subject and turned it around.', followUp: 'Which study habit made the biggest difference?' },
      { question: 'Outside classes, what activity or community matters deeply to you?', followUp: 'How has it shaped the way you work with other people?' },
      { question: 'If your degree goes exactly as planned, what impact do you want to make afterwards?', followUp: 'Who benefits most from that work?' },
      { question: 'Tell me about a teacher or peer who challenged your thinking for the better.', followUp: 'How did you respond in the moment?' },
      { question: 'How do you organise long-term deadlines without leaving everything to the final night?', followUp: 'What do you do when two exams or papers fall on the same week?' },
      { question: 'What question in your field currently fascinates you, even without a clear answer yet?', followUp: 'Why do you think that question matters right now?' },
      { question: 'How do you handle group projects when participation feels uneven?', followUp: 'What conversation helps reset fairness politely?' },
      { question: 'What is one misconception people often hold about your chosen field?', followUp: 'How would you explain the reality in two crisp sentences?' },
    ],
  },
  {
    id: 'opinions',
    label: 'Clear Opinions & Debate',
    shortDesc: 'Articulate a balanced viewpoint, structure reasons, stay calm.',
    questions: [
      { question: 'Do you think remote work helps or hurts young professionals learning their craft?', followUp: 'What is the strongest argument for the opposite side?' },
      { question: 'Should schools teach practical finance and communication before advanced calculus?', followUp: 'Where would you draw the balance if you designed the timetable?' },
      { question: 'Does modern technology bring people closer together or make conversations shallower?', followUp: 'Give me one real example from your own life that supports your view.' },
      { question: 'Is specialization better than being a broad generalist in today’s economy?', followUp: 'When might your answer flip?' },
      { question: 'Should cities prioritise public transport even if it reduces space for private cars?', followUp: 'How would you address commuters who live far from transit stops?' },
      { question: 'Does failing publicly help someone grow faster, or does it mostly discourage people?', followUp: 'What makes the difference between healthy failure and harsh embarrassment?' },
      { question: 'Is reading long books still essential in an age of short videos and summaries?', followUp: 'What does a full book give you that a five-minute summary cannot?' },
      { question: 'Should employers value attitude and curiosity more than formal degrees?', followUp: 'In which professions must a formal degree always stay mandatory?' },
      { question: 'Is it better to finish something imperfectly on time or polish it past the deadline?', followUp: 'Share a moment where choosing speed or perfection mattered most.' },
      { question: 'How should adults handle disagreements with close friends over sensitive topics?', followUp: 'When is it wiser to speak up, and when to let it rest?' },
      { question: 'Does competition bring out excellence, or does cooperation achieve more?', followUp: 'Where have you seen the two work best side by side?' },
      { question: 'What is one rule of polite conversation you wish more people followed online?', followUp: 'How would everyday dialogue change if everyone kept it?' },
    ],
  },
  {
    id: 'workplace',
    label: 'Workplace Scenarios',
    shortDesc: 'Tactful emails, presentations, conflict, and daily team talk.',
    questions: [
      { question: 'Imagine a client asks for a major extra feature right before launch. What would you say?', followUp: 'How would you keep the tone helpful while protecting the schedule?' },
      { question: 'Walk me through how you would kick off a meeting that has drifted off topic.', followUp: 'What polite phrase brings everyone back to the main goal?' },
      { question: 'Suppose you notice a small error in a colleague’s report five minutes before it goes out.', followUp: 'How would you raise it quickly without making them feel awkward?' },
      { question: 'Tell me how you prepare for a short presentation when you only have ten minutes.', followUp: 'What single message do you make sure listeners remember?' },
      { question: 'A teammate interrupts you twice during a call. How do you reclaim your turn calmly?', followUp: 'How do you keep the relationship warm afterwards?' },
      { question: 'How would you explain a delay in your task to a manager who expects it today?', followUp: 'What information do you always include alongside the apology?' },
      { question: 'Imagine welcoming a brand-new colleague on their nervous first morning.', followUp: 'What two things would help them feel settled quickly?' },
      { question: 'How do you ask a senior colleague for help without sounding unprepared?', followUp: 'What details do you gather before reaching out?' },
      { question: 'Tell me how you summarise a long discussion at the end of a team meeting.', followUp: 'Why is stating owners and dates out loud so useful?' },
      { question: 'If you forget a specific English word mid-sentence in a meeting, what do you do?', followUp: 'Show me how you might phrase your way around it smoothly.' },
      { question: 'How would you politely decline an invitation to a meeting you do not need to attend?', followUp: 'How do you make sure you still catch any important outcome?' },
      { question: 'What is your approach to giving praise that feels specific rather than generic?', followUp: 'Give me one sentence of praise you might share with a teammate.' },
    ],
  },
];

export function findTopicById(topicId?: string | null): TopicDef {
  return INTERVIEW_TOPICS.find((t) => t.id === topicId) || INTERVIEW_TOPICS[0];
}
