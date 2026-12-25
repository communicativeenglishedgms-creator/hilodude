/**
 * Large checked static interview banks for School, College, Job, and Daily Life tracks,
 * plus dedicated Warm-up, Picture, Role-play, and "Ask the Interviewer" rounds.
 * Zero runtime AI calls required. First names only — no surnames or caste names.
 */

import type { InterviewTrack } from '@/src/types';

export type InterviewRoundKind =
  | 'warmup'
  | 'core'
  | 'picture'
  | 'roleplay'
  | 'ask_interviewer';

export type PictureSceneId =
  | 'classroom_help'
  | 'bus_stop'
  | 'market_stall'
  | 'library_study'
  | 'rainy_walk'
  | 'science_fair';

export interface TrackInterviewQuestion {
  id: string;
  track: InterviewTrack | 'all';
  round: InterviewRoundKind;
  difficulty: 1 | 2 | 3 | 4 | 5;
  topicTag: string;
  question: string;
  pictureScene?: PictureSceneId;
  roleplayBrief?: string;
  tips?: string;
}

export const INTERVIEW_TRACK_META: Record<
  InterviewTrack,
  { id: InterviewTrack; label: string; shortDesc: string }
> = {
  school: {
    id: 'school',
    label: 'School',
    shortDesc: 'Classes, friends, projects & school life',
  },
  college: {
    id: 'college',
    label: 'College',
    shortDesc: 'Courses, labs, clubs & internships',
  },
  job: {
    id: 'job',
    label: 'Job',
    shortDesc: 'Experience, teamwork & problem-solving',
  },
  daily_life: {
    id: 'daily_life',
    label: 'Daily Life',
    shortDesc: 'Routine, travel, hobbies & real talk',
  },
};

export const WARMUP_BANK: TrackInterviewQuestion[] = [
  { id: 'wu-01', track: 'all', round: 'warmup', difficulty: 1, topicTag: 'greeting', question: 'Hi there! Take a relaxed breath. How has your day been going so far?' },
  { id: 'wu-02', track: 'all', round: 'warmup', difficulty: 1, topicTag: 'greeting', question: 'Welcome in! What is one small good thing that happened to you today?' },
  { id: 'wu-03', track: 'all', round: 'warmup', difficulty: 1, topicTag: 'greeting', question: 'Glad to meet you today. Did you get a chance to relax before starting?' },
  { id: 'wu-04', track: 'all', round: 'warmup', difficulty: 1, topicTag: 'greeting', question: 'Hello! What is something simple that always makes you smile?' },
  { id: 'wu-05', track: 'all', round: 'warmup', difficulty: 1, topicTag: 'greeting', question: 'Nice to see you! Tell me your favorite time of day and why you like it.' },
  { id: 'wu-06', track: 'all', round: 'warmup', difficulty: 1, topicTag: 'greeting', question: 'Welcome! If you could pick any snack right now, what would you choose?' },
  { id: 'wu-07', track: 'all', round: 'warmup', difficulty: 1, topicTag: 'greeting', question: 'Good to have you here. How did you spend your last weekend?' },
  { id: 'wu-08', track: 'all', round: 'warmup', difficulty: 1, topicTag: 'greeting', question: 'Hello and welcome! What weather do you enjoy most, and what do you do on that day?' },
];

export const PICTURE_BANK: TrackInterviewQuestion[] = [
  {
    id: 'pic-01',
    track: 'all',
    round: 'picture',
    difficulty: 2,
    topicTag: 'observation',
    pictureScene: 'classroom_help',
    question: 'Look at this picture of two students in a classroom. Tell me what is happening, how they might feel, and what happens next.',
  },
  {
    id: 'pic-02',
    track: 'all',
    round: 'picture',
    difficulty: 2,
    topicTag: 'observation',
    pictureScene: 'bus_stop',
    question: 'Describe what you see at this busy bus stop. What advice would you give to the person waiting in a hurry?',
  },
  {
    id: 'pic-03',
    track: 'all',
    round: 'picture',
    difficulty: 2,
    topicTag: 'observation',
    pictureScene: 'market_stall',
    question: 'Look at this fruit and vegetable stall. Describe the scene and imagine a short conversation between the buyer and seller.',
  },
  {
    id: 'pic-04',
    track: 'all',
    round: 'picture',
    difficulty: 2,
    topicTag: 'observation',
    pictureScene: 'library_study',
    question: 'Describe this quiet library scene. Do you prefer studying alone or in a group like this, and why?',
  },
  {
    id: 'pic-05',
    track: 'all',
    round: 'picture',
    difficulty: 2,
    topicTag: 'observation',
    pictureScene: 'rainy_walk',
    question: 'Look at this rainy evening street scene. What do you notice first, and what story could you tell about it?',
  },
  {
    id: 'pic-06',
    track: 'all',
    round: 'picture',
    difficulty: 2,
    topicTag: 'observation',
    pictureScene: 'science_fair',
    question: 'Describe what is happening at this science fair table. What question would you ask the student presenting the model?',
  },
];

export const ROLEPLAY_BANK: TrackInterviewQuestion[] = [
  {
    id: 'rp-01',
    track: 'school',
    round: 'roleplay',
    difficulty: 2,
    topicTag: 'communication',
    roleplayBrief: 'Role-play: You are speaking to your class teacher.',
    question: 'You could not finish your homework because you were unwell yesterday. Politely speak to me as your teacher and ask for one extra day.',
  },
  {
    id: 'rp-02',
    track: 'school',
    round: 'roleplay',
    difficulty: 2,
    topicTag: 'communication',
    roleplayBrief: 'Role-play: A new student just joined your class.',
    question: 'Pretend I am a new student who feels shy on my first day. Welcome me and help me feel comfortable at school.',
  },
  {
    id: 'rp-03',
    track: 'college',
    round: 'roleplay',
    difficulty: 3,
    topicTag: 'teamwork',
    roleplayBrief: 'Role-play: You are leading a college project team.',
    question: 'One teammate missed two meetings before the deadline. Speak to me calmly as that teammate and agree on a clear plan.',
  },
  {
    id: 'rp-04',
    track: 'college',
    round: 'roleplay',
    difficulty: 3,
    topicTag: 'communication',
    roleplayBrief: 'Role-play: You are introducing your club at a stall.',
    question: 'Convince me, a first-year student walking past your stall, to join your favorite college club or activity.',
  },
  {
    id: 'rp-05',
    track: 'job',
    round: 'roleplay',
    difficulty: 3,
    topicTag: 'customer',
    roleplayBrief: 'Role-play: An upset customer calls your office.',
    question: 'I am a customer whose order arrived two days late. Respond politely, apologize clearly, and explain how you will fix it.',
  },
  {
    id: 'rp-06',
    track: 'job',
    round: 'roleplay',
    difficulty: 4,
    topicTag: 'teamwork',
    roleplayBrief: 'Role-play: Updating your manager about a delay.',
    question: 'Your task will finish one day later than planned. Tell me as your manager honestly, clearly, and suggest a solution.',
  },
  {
    id: 'rp-07',
    track: 'daily_life',
    round: 'roleplay',
    difficulty: 2,
    topicTag: 'shopping',
    roleplayBrief: 'Role-play: At a local shop returning a damaged item.',
    question: 'You bought headphones that stopped working today. Pretend I am the shopkeeper and politely ask for a replacement.',
  },
  {
    id: 'rp-08',
    track: 'daily_life',
    round: 'roleplay',
    difficulty: 2,
    topicTag: 'health',
    roleplayBrief: 'Role-play: Calling a clinic to book an appointment.',
    question: 'Call the front desk (me) to book an evening doctor appointment and ask what documents or time slot to keep in mind.',
  },
];

export const ASK_INTERVIEWER_BANK: TrackInterviewQuestion[] = [
  {
    id: 'ask-01',
    track: 'all',
    round: 'ask_interviewer',
    difficulty: 2,
    topicTag: 'curiosity',
    question: 'Now it is your turn! Do you have any question you would like to ask me before we finish?',
    tips: 'Try asking about English tips, daily habits, what makes a strong answer, or what to practice next.',
  },
  {
    id: 'ask-02',
    track: 'all',
    round: 'ask_interviewer',
    difficulty: 2,
    topicTag: 'curiosity',
    question: 'Before we wrap up, feel free to ask me one question about communication, learning, or interviews.',
    tips: 'Good questions show curiosity — keep it short, clear, and polite.',
  },
];

export const TRACK_CORE_BANKS: Record<InterviewTrack, TrackInterviewQuestion[]> = {
  school: [
    { id: 'sch-01', track: 'school', round: 'core', difficulty: 1, topicTag: 'intro', question: 'Please introduce yourself and tell me which class and school you study in.' },
    { id: 'sch-02', track: 'school', round: 'core', difficulty: 1, topicTag: 'subjects', question: 'Which subject do you enjoy the most at school, and what makes it fun for you?' },
    { id: 'sch-03', track: 'school', round: 'core', difficulty: 2, topicTag: 'subjects', question: 'Which school subject feels a little difficult right now, and how do you practice it?' },
    { id: 'sch-04', track: 'school', round: 'core', difficulty: 1, topicTag: 'teacher', question: 'Tell me about a teacher who inspired or helped you this year.' },
    { id: 'sch-05', track: 'school', round: 'core', difficulty: 2, topicTag: 'project', question: 'Describe a school project, chart, or experiment you made and were proud of.' },
    { id: 'sch-06', track: 'school', round: 'core', difficulty: 1, topicTag: 'friends', question: 'Tell me about your best friend at school and what you enjoy doing together.' },
    { id: 'sch-07', track: 'school', round: 'core', difficulty: 2, topicTag: 'sports', question: 'What game or sport do you like playing during lunch break or after school?' },
    { id: 'sch-08', track: 'school', round: 'core', difficulty: 2, topicTag: 'reading', question: 'What is the last story or book you read that you would tell a friend to try?' },
    { id: 'sch-09', track: 'school', round: 'core', difficulty: 2, topicTag: 'routine', question: 'Walk me through your usual morning routine before you reach school.' },
    { id: 'sch-10', track: 'school', round: 'core', difficulty: 2, topicTag: 'goals', question: 'What new skill would you like to learn before the next school year ends?' },
    { id: 'sch-11', track: 'school', round: 'core', difficulty: 2, topicTag: 'teamwork', question: 'Tell me about a time you worked with classmates in a group activity.' },
    { id: 'sch-12', track: 'school', round: 'core', difficulty: 2, topicTag: 'values', question: 'What do you do when you see a classmate who forgot their pen or lunch?' },
    { id: 'sch-13', track: 'school', round: 'core', difficulty: 3, topicTag: 'opinion', question: 'Should students get more outdoor playtime every day? Explain your view.' },
    { id: 'sch-14', track: 'school', round: 'core', difficulty: 2, topicTag: 'hobbies', question: 'How do you spend your free time on Sundays when there is no homework?' },
    { id: 'sch-15', track: 'school', round: 'core', difficulty: 3, topicTag: 'problem', question: 'Tell me about a small mistake you made at school and what you learned from it.' },
    { id: 'sch-16', track: 'school', round: 'core', difficulty: 2, topicTag: 'event', question: 'Describe your favorite school celebration, annual day, or sports day memory.' },
    { id: 'sch-17', track: 'school', round: 'core', difficulty: 3, topicTag: 'leadership', question: 'If you became class monitor for one week, what two fair rules would you set?' },
    { id: 'sch-18', track: 'school', round: 'core', difficulty: 2, topicTag: 'family', question: 'How does someone in your family help you when you prepare for exams?' },
    { id: 'sch-19', track: 'school', round: 'core', difficulty: 3, topicTag: 'technology', question: 'Do tablets and computers help students learn better than printed books? Why?' },
    { id: 'sch-20', track: 'school', round: 'core', difficulty: 2, topicTag: 'places', question: 'Which place inside your school campus do you like visiting the most, and why?' },
    { id: 'sch-21', track: 'school', round: 'core', difficulty: 2, topicTag: 'confidence', question: 'How do you feel when you have to speak on stage or read aloud in class?' },
    { id: 'sch-22', track: 'school', round: 'core', difficulty: 3, topicTag: 'time', question: 'How do you balance homework, playtime, and sleep on a busy school evening?' },
    { id: 'sch-23', track: 'school', round: 'core', difficulty: 2, topicTag: 'future', question: 'What kind of job or work sounds exciting to you when you grow up?' },
    { id: 'sch-24', track: 'school', round: 'core', difficulty: 2, topicTag: 'english', question: 'Why is speaking English confidently important to you right now?' },
  ],
  college: [
    { id: 'col-01', track: 'college', round: 'core', difficulty: 2, topicTag: 'intro', question: 'Introduce yourself, your degree program, and one interest outside your syllabus.' },
    { id: 'col-02', track: 'college', round: 'core', difficulty: 2, topicTag: 'major', question: 'What made you choose your current department or major?' },
    { id: 'col-03', track: 'college', round: 'core', difficulty: 3, topicTag: 'project', question: 'Describe a college project, lab assignment, or presentation that challenged you.' },
    { id: 'col-04', track: 'college', round: 'core', difficulty: 3, topicTag: 'teamwork', question: 'Tell me about a group assignment where people had different ideas. How did you handle it?' },
    { id: 'col-05', track: 'college', round: 'core', difficulty: 2, topicTag: 'clubs', question: 'Which club, event, or campus activity has taught you the most so far?' },
    { id: 'col-06', track: 'college', round: 'core', difficulty: 3, topicTag: 'time', question: 'How do you manage exams, assignments, and personal rest during a busy semester?' },
    { id: 'col-07', track: 'college', round: 'core', difficulty: 3, topicTag: 'skills', question: 'What practical skill are you actively building right now outside classroom lectures?' },
    { id: 'col-08', track: 'college', round: 'core', difficulty: 2, topicTag: 'mentor', question: 'Tell me about a professor, senior, or classmate who changed how you think.' },
    { id: 'col-09', track: 'college', round: 'core', difficulty: 3, topicTag: 'internship', question: 'What kind of internship or real-world experience would you like to try next?' },
    { id: 'col-10', track: 'college', round: 'core', difficulty: 3, topicTag: 'failure', question: 'Share a time a test, event, or plan did not go your way and how you bounced back.' },
    { id: 'col-11', track: 'college', round: 'core', difficulty: 3, topicTag: 'opinion', question: 'Should college courses focus more on hands-on practice than written exams? Why?' },
    { id: 'col-12', track: 'college', round: 'core', difficulty: 3, topicTag: 'technology', question: 'How do you use online tools or videos to learn hard topics without getting distracted?' },
    { id: 'col-13', track: 'college', round: 'core', difficulty: 2, topicTag: 'strength', question: 'What is one personal strength your friends or teammates rely on you for?' },
    { id: 'col-14', track: 'college', round: 'core', difficulty: 3, topicTag: 'weakness', question: 'What is one habit you are currently working to improve in your college life?' },
    { id: 'col-15', track: 'college', round: 'core', difficulty: 3, topicTag: 'leadership', question: 'Describe a moment when you stepped up to organize something or guide a peer.' },
    { id: 'col-16', track: 'college', round: 'core', difficulty: 2, topicTag: 'reading', question: 'Tell me about an article, podcast, or book you read recently that made you think.' },
    { id: 'col-17', track: 'college', round: 'core', difficulty: 3, topicTag: 'goals', question: 'Where would you like to see yourself two years after graduating?' },
    { id: 'col-18', track: 'college', round: 'core', difficulty: 2, topicTag: 'communication', question: 'How do you explain a technical or complex subject in simple words to someone new?' },
    { id: 'col-19', track: 'college', round: 'core', difficulty: 3, topicTag: 'ethics', question: 'If you noticed a teammate copying work before submission, what would you do?' },
    { id: 'col-20', track: 'college', round: 'core', difficulty: 2, topicTag: 'event', question: 'Describe a symposium, hackathon, or cultural fest you enjoyed taking part in.' },
    { id: 'col-21', track: 'college', round: 'core', difficulty: 3, topicTag: 'decision', question: 'Tell me about an important choice you made recently and how you weighed the options.' },
    { id: 'col-22', track: 'college', round: 'core', difficulty: 2, topicTag: 'adapt', question: 'What was the biggest change you experienced moving from school to college?' },
    { id: 'col-23', track: 'college', round: 'core', difficulty: 3, topicTag: 'society', question: 'What real problem in your city or campus would you love to help solve?' },
    { id: 'col-24', track: 'college', round: 'core', difficulty: 2, topicTag: 'english', question: 'How do you practice speaking English clearly with classmates or on your own?' },
  ],
  job: [
    { id: 'job-01', track: 'job', round: 'core', difficulty: 2, topicTag: 'intro', question: 'Please walk me through your background and what brings you to this role today.' },
    { id: 'job-02', track: 'job', round: 'core', difficulty: 3, topicTag: 'strength', question: 'What two strengths make you a reliable teammate in a fast-moving workplace?' },
    { id: 'job-03', track: 'job', round: 'core', difficulty: 3, topicTag: 'weakness', question: 'Tell me about one work habit you are improving and the steps you take each week.' },
    { id: 'job-04', track: 'job', round: 'core', difficulty: 3, topicTag: 'project', question: 'Describe a project or task where your effort made a measurable difference.' },
    { id: 'job-05', track: 'job', round: 'core', difficulty: 4, topicTag: 'conflict', question: 'Tell me about a time you disagreed with a colleague or teammate. How did you solve it?' },
    { id: 'job-06', track: 'job', round: 'core', difficulty: 3, topicTag: 'deadline', question: 'How do you prioritize tasks when two urgent deadlines land on the same day?' },
    { id: 'job-07', track: 'job', round: 'core', difficulty: 3, topicTag: 'mistake', question: 'Share a mistake you made at work or in a project and how you fixed it.' },
    { id: 'job-08', track: 'job', round: 'core', difficulty: 3, topicTag: 'feedback', question: 'Describe a piece of tough feedback you received and how it helped you grow.' },
    { id: 'job-09', track: 'job', round: 'core', difficulty: 3, topicTag: 'learning', question: 'Tell me about a new tool or skill you learned quickly on your own.' },
    { id: 'job-10', track: 'job', round: 'core', difficulty: 3, topicTag: 'motivation', question: 'What kind of team environment helps you do your very best work?' },
    { id: 'job-11', track: 'job', round: 'core', difficulty: 4, topicTag: 'ambiguity', question: 'What do you do when you are given a goal without clear step-by-step instructions?' },
    { id: 'job-12', track: 'job', round: 'core', difficulty: 3, topicTag: 'leadership', question: 'Give an example of when you took ownership of a problem even if it was not your task.' },
    { id: 'job-13', track: 'job', round: 'core', difficulty: 3, topicTag: 'communication', question: 'How do you keep your manager or client updated when a task is taking longer than expected?' },
    { id: 'job-14', track: 'job', round: 'core', difficulty: 3, topicTag: 'customer', question: 'Describe how you would handle an unhappy customer who wants an immediate answer.' },
    { id: 'job-15', track: 'job', round: 'core', difficulty: 4, topicTag: 'values', question: 'If you had to choose between shipping fast with small flaws or delaying slightly for quality, how do you decide?' },
    { id: 'job-16', track: 'job', round: 'core', difficulty: 3, topicTag: 'goals', question: 'What skills do you want to master during your first 90 days in a new role?' },
    { id: 'job-17', track: 'job', round: 'core', difficulty: 3, topicTag: 'adapt', question: 'Tell me about a sudden change in plans and how you adjusted smoothly.' },
    { id: 'job-18', track: 'job', round: 'core', difficulty: 3, topicTag: 'teamwork', question: 'How do you support a teammate who is falling behind on a shared target?' },
    { id: 'job-19', track: 'job', round: 'core', difficulty: 3, topicTag: 'pressure', question: 'How do you stay calm and focused during high-pressure days or exams?' },
    { id: 'job-20', track: 'job', round: 'core', difficulty: 3, topicTag: 'pride', question: 'What is one achievement from the past two years that you are genuinely proud of?' },
    { id: 'job-21', track: 'job', round: 'core', difficulty: 4, topicTag: 'opinion', question: 'What is more important in a workplace: strong individual skill or clear team communication?' },
    { id: 'job-22', track: 'job', round: 'core', difficulty: 3, topicTag: 'hire', question: 'Why should a team trust you with an important responsibility right from day one?' },
    { id: 'job-23', track: 'job', round: 'core', difficulty: 3, topicTag: 'worklife', question: 'How do you recharge after a busy week so you stay energetic and sharp?' },
    { id: 'job-24', track: 'job', round: 'core', difficulty: 3, topicTag: 'career', question: 'What kind of impact do you hope your work will make over the next three years?' },
  ],
  daily_life: [
    { id: 'day-01', track: 'daily_life', round: 'core', difficulty: 1, topicTag: 'routine', question: 'Tell me about a typical weekday for you from morning until bedtime.' },
    { id: 'day-02', track: 'daily_life', round: 'core', difficulty: 1, topicTag: 'food', question: 'What is your favorite home-cooked meal, and do you know how to make it?' },
    { id: 'day-03', track: 'daily_life', round: 'core', difficulty: 1, topicTag: 'places', question: 'Describe your hometown or neighborhood to someone visiting for the first time.' },
    { id: 'day-04', track: 'daily_life', round: 'core', difficulty: 1, topicTag: 'travel', question: 'Tell me about a memorable trip or short outing you took recently.' },
    { id: 'day-05', track: 'daily_life', round: 'core', difficulty: 1, topicTag: 'hobbies', question: 'What hobby helps you relax most after a long day?' },
    { id: 'day-06', track: 'daily_life', round: 'core', difficulty: 2, topicTag: 'shopping', question: 'Do you prefer buying things at local shops or ordering online? Explain why.' },
    { id: 'day-07', track: 'daily_life', round: 'core', difficulty: 2, topicTag: 'transport', question: 'What is the easiest and best way to travel around your city or town?' },
    { id: 'day-08', track: 'daily_life', round: 'core', difficulty: 2, topicTag: 'family', question: 'Describe a festival or family gathering that always brings everyone together.' },
    { id: 'day-09', track: 'daily_life', round: 'core', difficulty: 2, topicTag: 'health', question: 'What small daily habit keeps you feeling healthy and active?' },
    { id: 'day-10', track: 'daily_life', round: 'core', difficulty: 2, topicTag: 'friends', question: 'What makes someone a really good friend in your eyes?' },
    { id: 'day-11', track: 'daily_life', round: 'core', difficulty: 2, topicTag: 'movies', question: 'Tell me about a movie, show, or song you enjoyed lately and why.' },
    { id: 'day-12', track: 'daily_life', round: 'core', difficulty: 2, topicTag: 'morning', question: 'Are you a morning person or a night person? Tell me what works best for you.' },
    { id: 'day-13', track: 'daily_life', round: 'core', difficulty: 2, topicTag: 'phones', question: 'How do you manage screen time on your phone during the week?' },
    { id: 'day-14', track: 'daily_life', round: 'core', difficulty: 2, topicTag: 'weather', question: 'Describe what changes in your daily plans when it rains heavily.' },
    { id: 'day-15', track: 'daily_life', round: 'core', difficulty: 2, topicTag: 'kindness', question: 'Tell me about a small kind act a stranger or neighbor did for you.' },
    { id: 'day-16', track: 'daily_life', round: 'core', difficulty: 2, topicTag: 'cooking', question: 'If you hosted three friends for dinner, what simple menu would you plan?' },
    { id: 'day-17', track: 'daily_life', round: 'core', difficulty: 2, topicTag: 'savings', question: 'What is one smart tip for saving money every month in daily life?' },
    { id: 'day-18', track: 'daily_life', round: 'core', difficulty: 2, topicTag: 'nature', question: 'Tell me about a park, beach, or quiet spot near you that you love visiting.' },
    { id: 'day-19', track: 'daily_life', round: 'core', difficulty: 2, topicTag: 'learning', question: 'What everyday skill — like cooking, driving, or budgeting — do you want to get better at?' },
    { id: 'day-20', track: 'daily_life', round: 'core', difficulty: 2, topicTag: 'weekend', question: 'Describe your idea of a perfect, stress-free Sunday.' },
    { id: 'day-21', track: 'daily_life', round: 'core', difficulty: 2, topicTag: 'manners', question: 'Why are simple words like please, sorry, and thank you so powerful in daily life?' },
    { id: 'day-22', track: 'daily_life', round: 'core', difficulty: 2, topicTag: 'directions', question: 'Imagine a tourist asks for the nearest railway station. How would you guide them politely?' },
    { id: 'day-23', track: 'daily_life', round: 'core', difficulty: 2, topicTag: 'change', question: 'What is one small change in your routine that improved your mood?' },
    { id: 'day-24', track: 'daily_life', round: 'core', difficulty: 2, topicTag: 'future', question: 'What is one personal goal you want to enjoy completing this year?' },
  ],
};

const FOLLOWUP_STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'am',
  'i', 'me', 'my', 'mine', 'we', 'our', 'us', 'you', 'your', 'they', 'their',
  'them', 'he', 'him', 'his', 'she', 'her', 'it', 'its', 'this', 'that', 'these',
  'those', 'and', 'or', 'but', 'if', 'so', 'because', 'when', 'where', 'while',
  'what', 'which', 'who', 'whom', 'how', 'why', 'to', 'of', 'in', 'on', 'at',
  'for', 'with', 'from', 'by', 'about', 'into', 'over', 'after', 'before', 'very',
  'really', 'just', 'like', 'also', 'too', 'much', 'many', 'more', 'most', 'some',
  'any', 'all', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'can',
  'could', 'should', 'may', 'might', 'get', 'got', 'make', 'made', 'going', 'went',
  'good', 'nice', 'well', 'thing', 'things', 'time', 'day', 'days', 'always', 'every',
  'lot', 'lots', 'usually', 'think', 'feel', 'know', 'want', 'wanted', 'need', 'needed',
  'sometimes', 'there', 'here', 'then', 'than', 'only', 'even', 'not', 'dont', 'didnt',
  'yes', 'no', 'okay', 'sure', 'hello', 'thank', 'thanks', 'please', 'sir', 'mam',
]);

/**
 * Extracts concrete keywords/details from the learner's reply and builds a natural,
 * answer-aware follow-up question that references what the learner ACTUALLY said.
 * Zero Gemini / LLM calls.
 */
export function generateAnswerAwareFollowUp(
  answer: string,
  _previousQuestion = '',
  track: InterviewTrack = 'daily_life'
): string | null {
  const clean = answer.trim();
  if (clean.split(/\s+/).filter(Boolean).length < 5) return null;

  const lower = clean.toLowerCase();
  const rawTokens = lower.replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(Boolean);
  const meaningful = rawTokens.filter(
    (w) => w.length >= 4 && !FOLLOWUP_STOP_WORDS.has(w) && !/^\d+$/.test(w)
  );

  // Pick a distinct concrete word (prefer nouns/actions slightly later or longer words)
  const uniqueMeaningful = Array.from(new Set(meaningful));
  const primary =
    uniqueMeaningful.find((w) => w.length >= 5) ||
    uniqueMeaningful[0] ||
    null;

  if (!primary) return null;

  // Detect helpful context clues for even smarter phrasing
  if (/\b(project|app|model|experiment|assignment|presentation|build|built|created)\b/i.test(lower)) {
    return `You mentioned ${primary}. What was the trickiest part while working on it, and how did you solve it?`;
  }
  if (/\b(friend|team|teamwork|group|classmate|colleague|manager|teacher|professor)\b/i.test(lower)) {
    return `That sounds interesting about ${primary}. What exact role did you play, and what did you learn from the others?`;
  }
  if (/\b(trip|travel|bus|train|beach|temple|park|city|town|village|chennai|madurai|coimbatore|visit)\b/i.test(lower)) {
    return `You brought up ${primary}. What moment from that experience do you remember most clearly?`;
  }
  if (/\b(habit|routine|morning|evening|practice|study|reading|exercise|sleep|cook|cooking)\b/i.test(lower)) {
    return `Since you mentioned ${primary}, how do you stay consistent with it on busy days?`;
  }
  if (/\b(mistake|failed|fail|difficult|hard|nervous|problem|challenge|late|missed)\b/i.test(lower)) {
    return `Thank you for sharing about ${primary}. If you faced that same situation tomorrow, what would you do differently?`;
  }

  const byTrack: Record<InterviewTrack, string[]> = {
    school: [
      `You talked about ${primary}. Can you give one fun example of that from school or home?`,
      `I liked hearing about ${primary}. What makes it special to you?`,
    ],
    college: [
      `You mentioned ${primary}. How has that shaped the way you study or work with others?`,
      `Tell me a little more about ${primary} — what is one practical lesson it taught you?`,
    ],
    job: [
      `You brought up ${primary}. Could you share a concrete result or example that shows that in action?`,
      `Focusing on ${primary}, how would you apply that strength in your next team?`,
    ],
    daily_life: [
      `You mentioned ${primary}. What do you enjoy most about it, and why?`,
      `Tell me one small story or memory connected to ${primary}.`,
    ],
  };

  const templates = byTrack[track] || byTrack.daily_life;
  return templates[primary.length % templates.length];
}

/**
 * Generates a warm, honest scripted reply when the learner asks the interviewer
 * a question during the "Ask the Interviewer" round.
 */
export function buildInterviewerReply(
  learnerQuestion: string,
  interviewerFirstName: string,
  track: InterviewTrack = 'daily_life'
): string {
  const q = learnerQuestion.toLowerCase();
  const name = interviewerFirstName || 'Ananya';

  if (/\b(tip|improve|better|practice|fluent|english|speak|confidence|nervous)\b/.test(q)) {
    return `Great question! I am ${name}, and my top tip is to speak five clear sentences out loud every single day without rushing. Short, calm sentences always sound stronger than fast, complicated ones.`;
  }
  if (/\b(mistake|grammar|wrong|tense|accent|pronunciation)\b/.test(q)) {
    return `Do not worry about small mistakes or having a perfect accent. Clear rhythm and simple words matter much more — listeners care about understanding your idea, not catching tiny grammar slips.`;
  }
  if (/\b(feedback|score|result|report|how did i do|perform)\b/.test(q)) {
    return `Right after we finish, you will get an honest report showing what worked well, your speaking speed, filler words, and a couple of clear next steps to practice.`;
  }
  if (/\b(job|role|company|team|work|day|culture|office)\b/.test(q)) {
    return `In most strong teams, clear updates, curiosity, and helping colleagues matter just as much as technical skill. Asking thoughtful questions like this is always a great sign!`;
  }
  if (/\b(hobby|like|favorite|you|yourself|name)\b/.test(q)) {
    return `Thank you for asking! I am ${name}, and I love helping learners find their natural voice in English — hearing real stories like yours is the best part of these sessions.`;
  }

  const trackLine: Record<InterviewTrack, string> = {
    school: 'Keep reading short stories aloud and sharing one new sentence with a friend every day.',
    college: 'Focus on explaining your projects in three simple parts: goal, action, and result.',
    job: 'Pause for two seconds before answering tough questions — calm structure always stands out.',
    daily_life: 'Use everyday moments — ordering food, asking directions, or chatting with friends — to build ease.',
  };

  return `That is a thoughtful question! ${trackLine[track]} Thank you for practicing with me today.`;
}

export function getInterviewBankCounts(): {
  school: number;
  college: number;
  job: number;
  daily_life: number;
  warmup: number;
  picture: number;
  roleplay: number;
  ask_interviewer: number;
  total: number;
} {
  const school = TRACK_CORE_BANKS.school.length;
  const college = TRACK_CORE_BANKS.college.length;
  const job = TRACK_CORE_BANKS.job.length;
  const daily_life = TRACK_CORE_BANKS.daily_life.length;
  const warmup = WARMUP_BANK.length;
  const picture = PICTURE_BANK.length;
  const roleplay = ROLEPLAY_BANK.length;
  const ask_interviewer = ASK_INTERVIEWER_BANK.length;
  return {
    school,
    college,
    job,
    daily_life,
    warmup,
    picture,
    roleplay,
    ask_interviewer,
    total: school + college + job + daily_life + warmup + picture + roleplay + ask_interviewer,
  };
}
