export type OwlState =
  | 'idle'
  | 'greeting'
  | 'speaking'
  | 'listening'
  | 'thinking'
  | 'encouraging'
  | 'goodbye';

export type BeakShape = 'closed' | 'slight' | 'mid' | 'open' | 'wide';

export const OWL_STATES: ReadonlyArray<{ id: OwlState; label: string; description: string }> = [
  { id: 'idle', label: 'Idle', description: 'Calm breathing, natural blinks, eye glances, ear-tuft twitch' },
  { id: 'greeting', label: 'Greeting', description: 'Warm wing wave, raised brows, welcoming nod' },
  { id: 'speaking', label: 'Speaking', description: '5 audio-driven beak shapes, head rhythm, gentle wing gestures' },
  { id: 'listening', label: 'Listening', description: 'Leans in, tilted head, soft nods, jotting notes on desk' },
  { id: 'thinking', label: 'Thinking', description: 'Thoughtful head tilt, furrowed brows, glancing upward' },
  { id: 'encouraging', label: 'Encouraging', description: 'Happy squinted eyes, bright brows, approving nods' },
  { id: 'goodbye', label: 'Goodbye', description: 'Slow warm wing wave, soft closing nod' },
] as const;

export const PROFESSOR_OWL_CONFIG = {
  id: 'professor_owl' as const,
  name: 'Professor Owl',
  title: 'Academic Interviewer',
  department: 'Clear Speaking & Interviews',
  kokoroModelId: 'onnx-community/Kokoro-82M-v1.0-ONNX',
  kokoroVoice: 'bm_george',
  kokoroDtype: 'q8' as const,
  kokoroEstimatedMb: 85,
  browserVoiceLang: 'en-GB',
  browserPitch: 0.96,
  browserRate: 0.96,
} as const;

export interface OwlTopicDef {
  id: string;
  label: string;
  shortDesc: string;
  questions: Array<{
    question: string;
    followUp: string;
  }>;
}

export const OWL_QUESTION_COUNTS: ReadonlyArray<3 | 5 | 8 | 12> = [3, 5, 8, 12];

export const OWL_TOPICS: ReadonlyArray<OwlTopicDef> = [
  {
    id: 'everyday',
    label: 'Everyday Conversation',
    shortDesc: 'Warm daily English, habits, stories, and clear phrasing.',
    questions: [
      {
        question: 'Good to meet you! Could you tell me a little about yourself and how you usually spend your weekends?',
        followUp: 'That sounds lovely — what part of that routine helps you recharge the most?',
      },
      {
        question: 'Tell me about a book, film, or conversation that changed how you think about something.',
        followUp: 'What single idea from it stayed with you the longest?',
      },
      {
        question: 'Describe a place in your town or city that you would happily show a first-time visitor.',
        followUp: 'Why would you pick that spot over somewhere more famous?',
      },
      {
        question: 'What is a small habit you are proud of building over the past year?',
        followUp: 'How did you keep it going on busy or low-energy days?',
      },
      {
        question: 'If you had one completely free afternoon tomorrow, how would you plan it?',
        followUp: 'Who would you share that afternoon with, or would you enjoy it solo?',
      },
      {
        question: 'Tell me about something challenging you learned recently and how you approached it.',
        followUp: 'If you taught that same skill to a friend, what first step would you give them?',
      },
      {
        question: 'What makes someone a genuinely good listener in everyday life?',
        followUp: 'Can you share a moment when someone listened well to you?',
      },
      {
        question: 'Describe a meal or recipe that brings back a strong memory for you.',
        followUp: 'What makes that memory stand out even now?',
      },
      {
        question: 'How do you usually make a decision when two options both seem equally good?',
        followUp: 'Can you give a quick example of when that worked well?',
      },
      {
        question: 'What is one skill you would like to feel more confident speaking about this year?',
        followUp: 'What small practice step could help you build that confidence?',
      },
      {
        question: 'Tell me about a time you laughed unexpectedly during an ordinary day.',
        followUp: 'What turned that ordinary moment into a memorable one?',
      },
      {
        question: 'How do you stay calm when plans change at the very last minute?',
        followUp: 'What is the very first thing you tell yourself or do?',
      },
    ],
  },
  {
    id: 'job',
    label: 'Job Interview',
    shortDesc: 'Core hiring questions with real examples and clear impact.',
    questions: [
      {
        question: 'Walk me through your background and what drew you to the role you are preparing for.',
        followUp: 'Which single achievement from that path best proves you are ready?',
      },
      {
        question: 'Tell me about a problem at work or university that you solved step by step.',
        followUp: 'What would you handle differently if you faced that same problem today?',
      },
      {
        question: 'Describe a time you had to meet a tight deadline while keeping quality high.',
        followUp: 'How did you decide what to finish first and what to simplify?',
      },
      {
        question: 'Share an example of receiving honest feedback that initially felt hard to hear.',
        followUp: 'What concrete change did you make after that conversation?',
      },
      {
        question: 'Tell me about a time you disagreed politely with a teammate or manager.',
        followUp: 'How did you make sure both viewpoints were respected before deciding?',
      },
      {
        question: 'What is one strength people reliably count on you for?',
        followUp: 'Can you recall a recent situation where that strength made a clear difference?',
      },
      {
        question: 'What area of your work are you actively improving right now?',
        followUp: 'How are you measuring whether you are getting better at it?',
      },
      {
        question: 'Describe a situation where instructions were unclear and you still moved forward.',
        followUp: 'What questions did you ask to reduce the guesswork?',
      },
      {
        question: 'Tell me about a project that did not go as planned and what you learned.',
        followUp: 'How did you communicate the setback to the people relying on you?',
      },
      {
        question: 'Why should a team feel comfortable trusting you with an important responsibility?',
        followUp: 'Give me one specific habit that builds that trust.',
      },
      {
        question: 'How do you explain a technical or complex idea to someone outside your field?',
        followUp: 'What analogy or structure helps you keep it simple?',
      },
      {
        question: 'What kind of team environment brings out your very best work?',
        followUp: 'What do you personally contribute to keep that environment healthy?',
      },
    ],
  },
  {
    id: 'career',
    label: 'Career & Leadership',
    shortDesc: 'Ownership, mentoring, tough choices, and clear judgment.',
    questions: [
      {
        question: 'Tell me about a moment you stepped up to lead without being asked.',
        followUp: 'How did you bring others along without sounding pushy?',
      },
      {
        question: 'Describe a time you helped a colleague or classmate grow in confidence.',
        followUp: 'How did you know your support actually worked?',
      },
      {
        question: 'Share a decision where you chose long-term quality over a quick win.',
        followUp: 'How did you explain that trade-off to others?',
      },
      {
        question: 'Where do you hope your skills take you over the next two or three years?',
        followUp: 'What gap between today and that goal matters most right now?',
      },
      {
        question: 'Tell me about a mistake you owned openly rather than covering up.',
        followUp: 'What reaction did you get, and what did that teach you?',
      },
      {
        question: 'How do you keep a group focused when everyone has competing priorities?',
        followUp: 'Give me an example where you reset expectations smoothly.',
      },
      {
        question: 'What does calm, fair leadership look like to you during stressful weeks?',
        followUp: 'Which leader or mentor shaped that view for you?',
      },
      {
        question: 'Describe a time you had to say no professionally to an extra request.',
        followUp: 'What alternative or clear boundary did you offer instead?',
      },
      {
        question: 'How do you stay curious and avoid falling into stale routines?',
        followUp: 'What have you studied or tested recently just to stay sharp?',
      },
      {
        question: 'Tell me about an unpopular idea you defended thoughtfully.',
        followUp: 'What evidence or story helped others listen carefully?',
      },
      {
        question: 'How do you balance giving honest critique with keeping morale high?',
        followUp: 'Can you share phrasing you find genuinely effective?',
      },
      {
        question: 'Looking back, which career lesson took you the longest to truly learn?',
        followUp: 'How does that lesson guide your choices today?',
      },
    ],
  },
  {
    id: 'academic',
    label: 'College & Study Abroad',
    shortDesc: 'Admissions panels, motivation, goals, and clear reasoning.',
    questions: [
      {
        question: 'What sparked your interest in the subject or programme you are pursuing?',
        followUp: 'How has that interest matured since you first discovered it?',
      },
      {
        question: 'Why is this the right moment for you to take this next academic step?',
        followUp: 'What do you hope to contribute to your future classroom or cohort?',
      },
      {
        question: 'Tell me about an assignment or research topic you genuinely enjoyed digging into.',
        followUp: 'What surprising detail did you uncover along the way?',
      },
      {
        question: 'How do you expect to adapt to living or studying in an unfamiliar environment?',
        followUp: 'What experience has already tested your adaptability?',
      },
      {
        question: 'Describe a time you struggled with a difficult subject and turned it around.',
        followUp: 'Which study habit made the biggest difference?',
      },
      {
        question: 'Outside classes, what activity or community matters deeply to you?',
        followUp: 'How has it shaped the way you work with other people?',
      },
      {
        question: 'If your degree goes exactly as planned, what impact do you want to make afterwards?',
        followUp: 'Who benefits most from that work?',
      },
      {
        question: 'Tell me about a teacher or peer who challenged your thinking for the better.',
        followUp: 'How did you respond in the moment?',
      },
      {
        question: 'How do you organise long-term deadlines without leaving everything to the final night?',
        followUp: 'What do you do when two exams or papers fall on the same week?',
      },
      {
        question: 'What question in your field currently fascinates you, even without a clear answer yet?',
        followUp: 'Why do you think that question matters right now?',
      },
      {
        question: 'How do you handle group projects when participation feels uneven?',
        followUp: 'What conversation helps reset fairness politely?',
      },
      {
        question: 'What is one misconception people often hold about your chosen field?',
        followUp: 'How would you explain the reality in two crisp sentences?',
      },
    ],
  },
  {
    id: 'opinions',
    label: 'Clear Opinions & Debate',
    shortDesc: 'Articulate a balanced viewpoint, structure reasons, stay calm.',
    questions: [
      {
        question: 'Do you think remote work helps or hurts young professionals learning their craft?',
        followUp: 'What is the strongest argument for the opposite side?',
      },
      {
        question: 'Should schools teach practical finance and communication before advanced calculus?',
        followUp: 'Where would you draw the balance if you designed the timetable?',
      },
      {
        question: 'Does modern technology bring people closer together or make conversations shallower?',
        followUp: 'Give me one real example from your own life that supports your view.',
      },
      {
        question: 'Is specialization better than being a broad generalist in today’s economy?',
        followUp: 'When might your answer flip?',
      },
      {
        question: 'Should cities prioritise public transport even if it reduces space for private cars?',
        followUp: 'How would you address commuters who live far from transit stops?',
      },
      {
        question: 'Does failing publicly help someone grow faster, or does it mostly discourage people?',
        followUp: 'What makes the difference between healthy failure and harsh embarrassment?',
      },
      {
        question: 'Is reading long books still essential in an age of short videos and summaries?',
        followUp: 'What does a full book give you that a five-minute summary cannot?',
      },
      {
        question: 'Should employers value attitude and curiosity more than formal degrees?',
        followUp: 'In which professions must a formal degree always stay mandatory?',
      },
      {
        question: 'Is it better to finish something imperfectly on time or polish it past the deadline?',
        followUp: 'Share a moment where choosing speed or perfection mattered most.',
      },
      {
        question: 'How should adults handle disagreements with close friends over sensitive topics?',
        followUp: 'When is it wiser to speak up, and when to let it rest?',
      },
      {
        question: 'Does competition bring out excellence, or does cooperation achieve more?',
        followUp: 'Where have you seen the two work best side by side?',
      },
      {
        question: 'What is one rule of polite conversation you wish more people followed online?',
        followUp: 'How would everyday dialogue change if everyone kept it?',
      },
    ],
  },
  {
    id: 'workplace',
    label: 'Workplace Scenarios',
    shortDesc: 'Tactful emails, presentations, conflict, and daily team talk.',
    questions: [
      {
        question: 'Imagine a client asks for a major extra feature right before launch. What would you say?',
        followUp: 'How would you keep the tone helpful while protecting the schedule?',
      },
      {
        question: 'Walk me through how you would kick off a meeting that has drifted off topic.',
        followUp: 'What polite phrase brings everyone back to the main goal?',
      },
      {
        question: 'Suppose you notice a small error in a colleague’s report five minutes before it goes out.',
        followUp: 'How would you raise it quickly without making them feel awkward?',
      },
      {
        question: 'Tell me how you prepare for a short presentation when you only have ten minutes.',
        followUp: 'What single message do you make sure listeners remember?',
      },
      {
        question: 'A teammate interrupts you twice during a call. How do you reclaim your turn calmly?',
        followUp: 'How do you keep the relationship warm afterwards?',
      },
      {
        question: 'How would you explain a delay in your task to a manager who expects it today?',
        followUp: 'What information do you always include alongside the apology?',
      },
      {
        question: 'Imagine welcoming a brand-new colleague on their nervous first morning.',
        followUp: 'What two things would help them feel settled quickly?',
      },
      {
        question: 'How do you ask a senior colleague for help without sounding unprepared?',
        followUp: 'What details do you gather before reaching out?',
      },
      {
        question: 'Tell me how you summarise a long discussion at the end of a team meeting.',
        followUp: 'Why is stating owners and dates out loud so useful?',
      },
      {
        question: 'If you forget a specific English word mid-sentence in a meeting, what do you do?',
        followUp: 'Show me how you might phrase your way around it smoothly.',
      },
      {
        question: 'How would you politely decline an invitation to a meeting you do not need to attend?',
        followUp: 'How do you make sure you still catch any important outcome?',
      },
      {
        question: 'What is your approach to giving praise that feels specific rather than generic?',
        followUp: 'Give me one sentence of praise you might share with a teammate.',
      },
    ],
  },
];

export const OWL_GREETING_LINES = [
  'Good evening, and welcome to my study! I am Professor Owl. Take a comfortable breath, and let us enjoy a thoughtful English conversation together.',
  'Splendid to have you here! I am Professor Owl. Speak naturally, take your time, and do not worry about perfection.',
  'Welcome in! Pull up a chair. I am Professor Owl, and I am looking forward to hearing your ideas today.',
];

export const OWL_GOODBYE_LINES = [
  'Thank you for a wonderful conversation! I have penned my observations in your report. Keep practising, and I shall look forward to our next chat.',
  'That was genuinely enjoyable. You spoke with real thoughtfulness today. Let us review your full report together now.',
  'Bravo for completing the session! Take a look at your feedback report whenever you are ready — steady practice builds lasting clarity.',
];

export const OWL_ENCOURAGE_SHORT = [
  'A very thoughtful point.',
  'Nicely expressed!',
  'I appreciate that clear example.',
  'Splendid — thank you for sharing that.',
];

export function pickOwlGreeting(seed = 0): string {
  return OWL_GREETING_LINES[Math.abs(seed) % OWL_GREETING_LINES.length];
}

export function pickOwlGoodbye(seed = 0): string {
  return OWL_GOODBYE_LINES[Math.abs(seed) % OWL_GOODBYE_LINES.length];
}

export function pickOwlEncouragement(seed = 0): string {
  return OWL_ENCOURAGE_SHORT[Math.abs(seed) % OWL_ENCOURAGE_SHORT.length];
}

export function findOwlTopic(topicId?: string | null): OwlTopicDef {
  return OWL_TOPICS.find((t) => t.id === topicId) || OWL_TOPICS[0];
}
