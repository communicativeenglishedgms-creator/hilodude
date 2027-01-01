export type AnimalId = 'hoot' | 'zara' | 'tara' | 'bruno' | 'misha' | 'leo' | 'pip';

export type InterviewState =
  | 'idle'
  | 'greeting'
  | 'speaking'
  | 'listening'
  | 'thinking'
  | 'happy'
  | 'surprised'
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
  { id: 'surprised', label: 'Surprised', description: 'Wide bright eyes, raised brows, perked ears' },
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
];

/** Preserved purely so older saved reports for Misha and Pip still open cleanly. */
export const LEGACY_ANIMALS: ReadonlyArray<AnimalProfile> = [
  {
    id: 'misha',
    judgeId: 'animal_misha',
    name: 'Misha',
    species: 'Sharp Cat',
    role: 'Editorial & Clarity Editor',
    shortBio: 'Archived interviewer profile for older reports.',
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
    greetings: ['Good day. I am Misha.'],
    goodbyes: ['A neat, focused session.'],
    encouragements: ['Noted.'],
    quickReactions: ['Fair distinction.'],
    adminSampleLine: 'Good day. I am Misha.',
  },
  {
    id: 'pip',
    judgeId: 'animal_pip',
    name: 'Pip',
    species: 'Friendly Panda',
    role: 'Calm Storytelling Mentor',
    shortBio: 'Archived interviewer profile for older reports.',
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
    greetings: ['Hello! I am Pip.'],
    goodbyes: ['Your report is ready.'],
    encouragements: ['Noted.'],
    quickReactions: ['I understand.'],
    adminSampleLine: 'Hello! I am Pip.',
  },
];

export function getAnimalById(id?: string | null): AnimalProfile {
  if (!id) return ANIMAL_CAST[0];
  const byId = ANIMAL_CAST.find((a) => a.id === id || a.judgeId === id);
  if (byId) return byId;
  const legacy = LEGACY_ANIMALS.find((a) => a.id === id || a.judgeId === id);
  return legacy || ANIMAL_CAST[0];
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
  hr: 'Be honest, name one real habit or moment, and keep it concise.',
  academic: 'Connect your interest to a specific subject, project, or future goal.',
  college: 'Connect your interest to a specific subject, project, or future goal.',
  job: 'Use Situation → Action → Result in 2 or 3 clear sentences.',
  teamwork: 'Explain your role, how you listened to others, and the shared outcome.',
  opinions: 'State your view clearly, give one reason, and mention one balanced point.',
  debate: 'State your view clearly, give one reason, and mention one balanced point.',
  everyday: 'Start with a simple personal detail, then share why it matters to you.',
};

export const INTERVIEW_TOPICS: ReadonlyArray<TopicDef> = [
  {
    id: 'hr',
    label: 'HR Round',
    shortDesc: 'Strengths, goals, culture fit, feedback, and pressure handling.',
    questions: [
      { question: 'Tell me about yourself in under a minute, focusing on what motivates you.', followUp: 'Which part of that journey taught you the most about yourself?' },
      { question: 'What is one genuine strength that colleagues or classmates rely on you for?', followUp: 'Share a recent moment where that strength helped someone.' },
      { question: 'What is one weakness or habit you are actively working to improve?', followUp: 'What concrete step are you taking this month to fix it?' },
      { question: 'Why are you interested in this role and company environment right now?', followUp: 'What would make your first three months feel truly successful?' },
      { question: 'Where do you see your skills and career growing over the next three years?', followUp: 'Which skill gap feels most urgent to close first?' },
      { question: 'How do you handle sudden pressure when multiple deadlines land on the same day?', followUp: 'What is the very first thing you cut or reschedule?' },
      { question: 'Tell me about a time you received difficult feedback and how you reacted.', followUp: 'What changed in your work afterwards?' },
      { question: 'Describe a mistake you made and what you did immediately after noticing it.', followUp: 'How did you rebuild trust with the people affected?' },
      { question: 'What kind of manager or mentor helps you perform at your very best?', followUp: 'How do you adapt when a manager works very differently?' },
      { question: 'What keeps you steady and punctual during long or repetitive projects?', followUp: 'How do you avoid letting small details slip?' },
      { question: 'Tell me about a time you had to adapt quickly to an unexpected change.', followUp: 'What helped you stay calm while others felt stressed?' },
      { question: 'What personal value do you refuse to compromise at work or college?', followUp: 'Can you share a moment when that value was tested?' },
      { question: 'How do you balance high ambition with resting well and avoiding burnout?', followUp: 'What signal tells you it is time to step back briefly?' },
      { question: 'Tell me about an achievement you are genuinely proud of and why it matters.', followUp: 'Who supported you along the way?' },
      { question: 'If we ask your closest teammate to describe you in three words, what would they pick?', followUp: 'Which of those words is the hardest to earn?' },
      { question: 'What question would you ask an HR interviewer at the end of a real round?', followUp: 'Why is that specific answer important to you?' },
    ],
  },
  {
    id: 'academic',
    label: 'College Round',
    shortDesc: 'Admissions panels, subjects, research projects, and study habits.',
    questions: [
      { question: 'What sparked your interest in the subject or degree you want to study?', followUp: 'How has that curiosity changed over the past year?' },
      { question: 'Why is this the right time and place for your next academic step?', followUp: 'What do you hope to contribute to your classroom or cohort?' },
      { question: 'Tell me about an assignment or lab project you genuinely enjoyed digging into.', followUp: 'What surprising detail did you uncover along the way?' },
      { question: 'Describe a time you struggled with a tough subject and turned your grades around.', followUp: 'Which study habit made the biggest difference?' },
      { question: 'How do you organise long-term exams and essays without cramming the final night?', followUp: 'What do you do when two big deadlines share the same week?' },
      { question: 'Outside classes, what club, sport, or community matters deeply to you?', followUp: 'What real skill did you gain from participating?' },
      { question: 'Tell me about a teacher or classmate who challenged your thinking for the better.', followUp: 'How did you respond in that moment?' },
      { question: 'How do you expect to adapt to living or studying in a brand-new environment?', followUp: 'What past experience already proved you can adapt?' },
      { question: 'If your degree goes exactly as planned, what impact do you want to create afterwards?', followUp: 'Who benefits most from that work?' },
      { question: 'What question in your field fascinates you, even without an easy answer yet?', followUp: 'Why does solving that question matter right now?' },
      { question: 'What is one common misconception people hold about your chosen subject?', followUp: 'How would you explain the reality in two short sentences?' },
      { question: 'Tell me about a book, article, or lecture that changed how you study.', followUp: 'Which idea from it do you still use today?' },
      { question: 'How do you handle a seminar where everyone else seems more experienced than you?', followUp: 'What gives you confidence to ask your first question?' },
      { question: 'Describe a project where you had to learn a completely new tool by yourself.', followUp: 'Where did you turn when you got stuck?' },
      { question: 'How do you check whether an online source is trustworthy for a college paper?', followUp: 'What warning sign makes you reject a source right away?' },
      { question: 'What is one habit from school or home you want to carry into university life?', followUp: 'Why do you think it will still help you there?' },
    ],
  },
  {
    id: 'job',
    label: 'Job Round',
    shortDesc: 'Problem solving, ownership, deadlines, communication, and results.',
    questions: [
      { question: 'Walk me through your background and what prepared you for this type of job.', followUp: 'Which single project best proves you are ready?' },
      { question: 'Tell me about a practical problem you solved step by step from start to finish.', followUp: 'What would you simplify if you did it again today?' },
      { question: 'Describe a time you delivered high-quality work under a tight deadline.', followUp: 'How did you decide what to finish first?' },
      { question: 'Share an example where instructions were unclear and you still moved forward.', followUp: 'Which questions helped you remove the guesswork?' },
      { question: 'Tell me about a project that did not go as planned and what you learned.', followUp: 'How did you share the delay with people relying on you?' },
      { question: 'How do you explain a technical or complex idea to someone outside your field?', followUp: 'What everyday analogy makes it click quickly?' },
      { question: 'Describe a time you spotted a small flaw before anyone else noticed it.', followUp: 'How did you fix it without slowing down the team?' },
      { question: 'Why should an employer trust you with an important customer-facing task?', followUp: 'Give me one repeatable habit that protects quality.' },
      { question: 'Tell me about a decision where you balanced speed against perfection.', followUp: 'Looking back, did you make the right trade-off?' },
      { question: 'How do you stay productive when working remotely or without close supervision?', followUp: 'How do you signal clearly when you are blocked?' },
      { question: 'Share a moment you persuaded someone using clear facts rather than volume.', followUp: 'What objection did they raise first?' },
      { question: 'Describe a tool, workflow, or shortcut you created that saved time.', followUp: 'How much effort did it save across the week?' },
      { question: 'Imagine a client asks for a huge extra feature one day before launch. What do you say?', followUp: 'How do you stay polite while protecting the deadline?' },
      { question: 'Tell me about a time you prioritised a teammate’s urgent task over your own routine.', followUp: 'How did you communicate the schedule shift?' },
      { question: 'How do you measure whether your daily work actually creates real value?', followUp: 'Give me one metric or signal you watch closely.' },
      { question: 'If you joined a brand-new team on Monday, how would you learn the ropes in week one?', followUp: 'Who would you speak to first and why?' },
    ],
  },
  {
    id: 'teamwork',
    label: 'Teamwork Round',
    shortDesc: 'Collaboration, conflict resolution, active listening, and shared ownership.',
    questions: [
      { question: 'Tell me about a successful team project and the exact role you played in it.', followUp: 'What would have gone wrong without your contribution?' },
      { question: 'Describe a time two teammates disagreed strongly and how the conflict was resolved.', followUp: 'What did you say to lower the tension?' },
      { question: 'How do you handle a group project when one member is not doing their share?', followUp: 'What conversation helps reset fairness politely?' },
      { question: 'Share a moment when a teammate’s idea turned out better than your own.', followUp: 'How did you help move their idea forward?' },
      { question: 'How do you make quieter teammates feel comfortable sharing opinions in meetings?', followUp: 'Give me one simple phrase you actually use.' },
      { question: 'Tell me about a time you stepped up to coordinate a group without being named leader.', followUp: 'How did you avoid sounding bossy?' },
      { question: 'Describe a misunderstanding caused by poor communication in a team.', followUp: 'What habit prevents that mistake next time?' },
      { question: 'A teammate interrupts you twice on a call. How do you reclaim your turn calmly?', followUp: 'How do you keep the relationship warm afterwards?' },
      { question: 'How do you divide tasks fairly when everyone wants the most exciting piece?', followUp: 'What do you do with the boring tasks nobody picks?' },
      { question: 'Tell me about a time you gave honest critique to a teammate without hurting morale.', followUp: 'Which exact wording helped them accept it?' },
      { question: 'Imagine noticing an error in a colleague’s slides five minutes before a presentation.', followUp: 'How do you flag it quickly and respectfully?' },
      { question: 'How do you summarise a messy team discussion so everyone leaves aligned?', followUp: 'Why does naming owners and dates out loud help so much?' },
      { question: 'Tell me about helping a nervous newcomer feel welcome on their first day.', followUp: 'What two small actions mattered most to them?' },
      { question: 'Describe a time you had to support a team decision even though you disagreed with it.', followUp: 'How did you stay committed rather than sulking?' },
      { question: 'What makes a team trustworthy under tight pressure?', followUp: 'What single habit destroys trust the fastest?' },
      { question: 'Tell me about celebrating a win so every contributor felt genuinely seen.', followUp: 'How did that affect the team on the next task?' },
    ],
  },
  {
    id: 'opinions',
    label: 'Debate Round',
    shortDesc: 'Clear arguments, balanced perspectives, evidence, and calm disagreement.',
    questions: [
      { question: 'Does remote work help or hurt young professionals learning their craft?', followUp: 'What is the strongest argument for the opposite side?' },
      { question: 'Should schools teach practical finance and speaking before advanced calculus?', followUp: 'Where would you draw the balance in the timetable?' },
      { question: 'Does modern technology bring people closer together or make conversations shallower?', followUp: 'Give me one real example from daily life.' },
      { question: 'Is deep specialization better than being a broad generalist today?', followUp: 'In which situation would your answer flip?' },
      { question: 'Should cities prioritise public transport even if it reduces space for private cars?', followUp: 'How would you support commuters living far from stations?' },
      { question: 'Does failing publicly help someone grow faster, or does it mostly discourage people?', followUp: 'What separates healthy failure from harsh embarrassment?' },
      { question: 'Is reading full books still essential in an age of short videos and summaries?', followUp: 'What does a book train that a summary cannot?' },
      { question: 'Should employers value curiosity and attitude over formal university degrees?', followUp: 'Which professions must always keep a formal degree?' },
      { question: 'Is it better to ship something imperfect on time or polish it past the deadline?', followUp: 'Share a case where timing mattered more than polish.' },
      { question: 'Does competition drive excellence, or does cooperation achieve stronger results?', followUp: 'Where do the two work best side by side?' },
      { question: 'Should smartphones be banned completely inside college lecture halls?', followUp: 'How do you handle emergencies or digital notes?' },
      { question: 'Does social media give ordinary voices fair power or mostly reward outrage?', followUp: 'What one design change would improve public talk?' },
      { question: 'Should renewable energy targets outweigh lower electricity bills for low-income families?', followUp: 'How could a government soften the cost fairly?' },
      { question: 'Is it wiser to spend extra savings on travel experiences or long-term security?', followUp: 'Does your answer change at different ages?' },
      { question: 'Should artificial intelligence tools be allowed in graded homework assignments?', followUp: 'How would teachers still verify real understanding?' },
      { question: 'What is one rule of polite disagreement you wish everyone followed online?', followUp: 'How would everyday debate change if people kept it?' },
    ],
  },
  {
    id: 'everyday',
    label: 'Everyday Talk',
    shortDesc: 'Warm daily English, habits, stories, and clear phrasing.',
    questions: [
      { question: 'Could you tell me a little about yourself and how you usually spend your weekends?', followUp: 'What part of that routine helps you recharge the most?' },
      { question: 'Tell me about a book, film, or conversation that changed how you think.', followUp: 'What single idea stayed with you the longest?' },
      { question: 'Describe a place in your town that you would show a first-time visitor.', followUp: 'Why pick that spot over somewhere more famous?' },
      { question: 'What is a small habit you are proud of building over the past year?', followUp: 'How did you keep it going on busy days?' },
      { question: 'If you had one completely free afternoon tomorrow, how would you plan it?', followUp: 'Would you share it with someone or go solo?' },
      { question: 'Tell me about something challenging you learned recently and how you tackled it.', followUp: 'What first step would you teach a friend?' },
      { question: 'What makes someone a genuinely good listener in everyday life?', followUp: 'Share a moment when someone listened well to you.' },
      { question: 'Describe a meal or recipe that brings back a strong memory for you.', followUp: 'What makes that memory stand out even now?' },
      { question: 'How do you decide when two options both seem equally good?', followUp: 'Give me a quick example when that worked well.' },
      { question: 'What is one skill you want to feel more confident explaining this year?', followUp: 'What small weekly step builds that skill?' },
      { question: 'How do you stay calm when plans change at the very last minute?', followUp: 'What is the very first thing you do?' },
      { question: 'Tell me about a time an ordinary day surprised you in a good way.', followUp: 'Why do you still remember it?' },
    ],
  },
];

export function findTopicById(topicId?: string | null): TopicDef {
  const key = String(topicId || '').toLowerCase();
  const mapped =
    key === 'college' ? 'academic' :
    key === 'debate' ? 'opinions' :
    key === 'career' ? 'job' :
    key === 'workplace' ? 'teamwork' :
    key;
  return INTERVIEW_TOPICS.find((t) => t.id === mapped) || INTERVIEW_TOPICS[0];
}
