import type { StudentLevel } from '@/src/types';
import { ENGLISH_INTERVIEW_BANKS } from './englishInterviewBank';

export type InterviewStage =
  | 'settling'
  | 'intro'
  | 'background'
  | 'motivation'
  | 'situational'
  | 'opinion'
  | 'language_probe'
  | 'candidate_questions';

export type InterviewerStyle = 'warm' | 'neutral' | 'probing' | 'rapid_fire';

export interface StructuredQuestion {
  id: string;
  stage: InterviewStage;
  topicTag: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  level: StudentLevel;
  question: string;
  paraphrases: [string, string, string];
  followUp: string;
}

const TOPIC_KEYWORDS: Array<[string, string[]]> = [
  ['family', ['family', 'parent', 'mother', 'father', 'brother', 'sister', 'home', 'dinner', 'chore']],
  ['friends', ['friend', 'classmate', 'partner', 'new student', 'shy', 'left out', 'disagreement']],
  ['hobbies', ['hobby', 'after school', 'weekend', 'free time', 'drawing', 'singing', 'dancing', 'music', 'game', 'rainy']],
  ['sports', ['sport', 'team', 'cricket', 'football', 'playground', 'outdoor', 'match', 'captain']],
  ['reading', ['book', 'story', 'storybook', 'cartoon', 'reading', 'library', 'film', 'speech', 'character']],
  ['school', ['school', 'college', 'class', 'classroom', 'teacher', 'subject', 'homework', 'club', 'bag', 'morning routine']],
  ['food', ['food', 'fruit', 'snack', 'ice cream', 'vegetable', 'sweet', 'eat']],
  ['nature', ['animal', 'pet', 'puppy', 'zoo', 'park', 'beach', 'season', 'weather', 'clean', 'nature', 'moon', 'cloud']],
  ['values', ['please', 'thank you', 'kind', 'kindness', 'help', 'share', 'sharing', 'respect', 'listener', 'values', 'manners', 'role model']],
  ['teamwork', ['team', 'teamwork', 'group', 'divide', 'cooperate', 'together']],
  ['failure', ['fail', 'failed', 'mistake', 'dropped', 'angry', 'upset', 'lower than', 'nervous', 'tricky', 'weakness', 'setback', 'pressure']],
  ['leadership', ['lead', 'leader', 'leadership', 'captain', 'club', 'start one', 'organize']],
  ['goals', ['grow up', 'goal', 'future', 'dream', 'month', 'strength', 'proud', 'achievement', 'why do you want', 'programme', 'institute']],
  ['places', ['place', 'city', 'visitor', 'house', 'market', 'railway', 'trip', 'travel', 'way to school', 'festival', 'birthday']],
  ['storytelling', ['short story', 'begins with', 'magic', 'toy could talk', 'imagine', 'suppose', 'if you']],
  ['communication', ['english', 'speaker', 'stage', 'presented', 'explain', 'describe', 'word', 'smartphones', 'opinion', 'balanced', 'question for us']],
];

function inferTopicTag(text: string): string {
  const lower = text.toLowerCase();
  for (const [tag, words] of TOPIC_KEYWORDS) {
    if (words.some((w) => lower.includes(w))) return tag;
  }
  return 'general';
}

function inferStage(text: string, idx: number): InterviewStage {
  const lower = text.toLowerCase();
  if (lower.includes('introduce yourself') || lower.includes('tell me your name')) return 'intro';
  if (lower.includes('question for us') || lower.includes('ask the panel')) return 'candidate_questions';
  if (lower.includes('why do you want') || lower.includes('this school') || lower.includes('this institute') || lower.includes('grow up') || lower.includes('your goal')) {
    return 'motivation';
  }
  if (
    lower.includes('team') ||
    lower.includes('mistake') ||
    lower.includes('failed') ||
    lower.includes('disagreement') ||
    lower.includes('suppose ') ||
    lower.includes('what would you do') ||
    lower.includes('left out') ||
    lower.includes('pressure') ||
    lower.includes('lost puppy') ||
    lower.includes('forgot your') ||
    lower.includes('time you helped')
  ) {
    return 'situational';
  }
  if (
    lower.includes('do you think') ||
    lower.includes('should ') ||
    lower.includes('opinion') ||
    lower.includes('better') ||
    lower.includes('more useful')
  ) {
    return 'opinion';
  }
  if (
    lower.includes('describe') ||
    lower.includes('short story') ||
    lower.includes('explain') ||
    lower.includes('three things') ||
    lower.includes('magic') ||
    lower.includes('begins with')
  ) {
    return 'language_probe';
  }
  if (idx % 9 === 0) return 'settling';
  return 'background';
}

function makeParaphrases(q: string, level: StudentLevel): [string, string, string] {
  const clean = q.trim();
  const leadA =
    level === 'junior' ? 'I would love to hear: ' : level === 'school' ? 'Could you share: ' : 'Walk me through this: ';
  const leadB =
    level === 'junior' ? 'Tell me nicely, ' : level === 'school' ? 'In your own words, ' : 'From your experience, ';
  const lowerStart = clean.charAt(0).toLowerCase() + clean.slice(1);
  return [clean, `${leadA}${lowerStart}`, `${leadB}${lowerStart}`];
}

// Hand-crafted core stage anchors so every stage always has abundant variety per level
const STAGE_EXTRAS: Record<StudentLevel, Array<[InterviewStage, string, 1 | 2 | 3 | 4 | 5, string, string]>> = {
  junior: [
    ['settling', 'mood', 1, 'How are you feeling today before our fun chat?', 'What made you smile this morning?'],
    ['settling', 'journey', 1, 'How was your morning before coming here?', 'Did you eat a yummy breakfast?'],
    ['settling', 'weather', 1, 'Did you notice the weather outside today?', 'Do you like sunny days or cloudy days?'],
    ['settling', 'energy', 1, 'Are you excited to speak English with me today?', 'What is your favourite part of speaking aloud?'],
    ['settling', 'comfort', 1, 'Is this room comfortable and easy to hear me in?', 'Take one happy breath and tell me when you are ready!'],
    ['settling', 'weekend', 1, 'Did you do something fun last weekend?', 'Who did you play with?'],
    ['intro', 'identity', 1, 'Tell me about yourself — your name, class, and what makes you smile.', 'Which hobby do you love most?'],
    ['intro', 'identity', 1, 'Please introduce yourself like you are meeting a friendly new teacher.', 'What is one fun fact about you?'],
    ['intro', 'identity', 2, 'If your best friend introduced you in three sentences, what would they say?', 'Would they mention your smile or your games?'],
    ['motivation', 'learning', 1, 'Why do you want to become super confident in speaking English?', 'Who do you want to chat with in English?'],
    ['motivation', 'goals', 1, 'What new thing do you hope to learn this school year?', 'Who will help you practice it?'],
    ['motivation', 'goals', 2, 'Which club or school activity would you love to join next?', 'Why does that activity sound exciting?'],
    ['motivation', 'curiosity', 1, 'Why do you like coming to school or learning new stories?', 'What is the coolest fact you learned recently?'],
    ['opinion', 'reading', 2, 'Do you think storybooks with pictures are better than cartoons? Why?', 'Which story do you like best?'],
    ['opinion', 'play', 2, 'Is it more fun to play inside with puzzles or outside in a park?', 'Who usually plays with you?'],
    ['opinion', 'animals', 2, 'Do you think every home should have a pet or a garden?', 'How would you take care of it?'],
    ['opinion', 'manners', 1, 'Why is it good to listen quietly when someone else is talking?', 'How do you feel when friends listen to you?'],
    ['opinion', 'morning', 2, 'Is morning better for learning, or afternoon? Tell me why.', 'What do you enjoy doing in the morning?'],
    ['language_probe', 'place', 2, 'Describe your favourite shop or park so I can picture it in my head.', 'What colours or smells are there?'],
    ['language_probe', 'story', 2, 'Tell me a tiny story about a cheerful squirrel and a shiny key.', 'Where did the key open?'],
    ['language_probe', 'explain', 2, 'Can you explain how to make a simple sandwich in three easy steps?', 'What is your favourite filling?'],
    ['language_probe', 'picture', 2, 'Imagine a picture of a rainy street with yellow umbrellas. Describe it!', 'What sound do the raindrops make?'],
    ['language_probe', 'object', 1, 'Pick something on your desk and describe it using four words.', 'Why is it useful to you?'],
    ['candidate_questions', 'curiosity', 1, 'Do you have any fun question for me before we finish?', 'Anything you wondered about our chat today?'],
    ['candidate_questions', 'curiosity', 1, 'Is there anything you would like to ask me about speaking English?', 'What topic should we try next time?'],
    ['candidate_questions', 'curiosity', 1, 'Before we say goodbye, what one question would you ask your teacher?', 'That is a thoughtful question!'],
    ['background', 'pets', 1, 'Tell me about a bird or animal you see near your home.', 'What does it do in the morning?'],
    ['background', 'music', 1, 'What kind of songs or rhymes make you tap your feet?', 'When do you like humming them?'],
    ['background', 'art', 1, 'If you draw a rainbow house, which colour goes on the door?', 'Who lives inside with you?'],
    ['background', 'numbers', 1, 'What is your favourite game to play on a family trip?', 'Who usually wins that game?'],
    ['background', 'reading', 2, 'If you could jump inside one storybook, which one would you choose?', 'What would you tell the main hero?'],
    ['background', 'seasons', 1, 'What special drink or snack do you love in summer?', 'Do you share it with someone?'],
    ['background', 'celebration', 1, 'What clothes do you enjoy wearing on a happy festival day?', 'Which song or sweet comes first?'],
    ['situational', 'kindness', 2, 'What would you do if your friend dropped all their crayons on the floor?', 'What kind words would you say?'],
    ['situational', 'sharing', 2, 'If there is only one cookie left, how would you solve it fairly?', 'Why is sharing a smart choice?'],
    ['situational', 'safety', 2, 'What would you do if you lost your way in a crowded market?', 'Who is a safe helper to ask?'],
    ['situational', 'teamwork', 2, 'What would you do if a teammate wanted to quit a game?', 'How would you cheer them up?'],
    ['situational', 'honesty', 2, 'What should you say if you accidentally spill water on a friend’s notebook?', 'How would you help fix it?'],
    ['situational', 'patience', 2, 'Suppose the line for the swing is very long. What do you do while waiting?', 'What game keeps waiting fun?'],
    ['background', 'hobbies', 1, 'Do you prefer building blocks, drawing, or cycling? Why?', 'Who taught you how to do it?'],
    ['background', 'friends', 1, 'What makes you laugh the loudest with your classmates?', 'Tell me about that funny moment.'],
    ['background', 'school', 1, 'What is the nicest corner in your school library or classroom?', 'Why do you like sitting there?'],
    ['background', 'family', 1, 'Who tells the best bedtime or dinner stories in your family?', 'What is your favourite story from them?'],
    ['background', 'food', 1, 'What meal do you think tastes best when it is raining outside?', 'Who prepares it at home?'],
    ['motivation', 'confidence', 2, 'What helps you feel brave when speaking in front of your class?', 'Who cheers for you?'],
    ['motivation', 'habits', 1, 'What one small English habit can you do every evening?', 'Will you try it for five minutes?'],
    ['language_probe', 'story', 2, 'Make up a short story about a friendly robot who loves mango juice.', 'What happens at the end?'],
    ['language_probe', 'description', 1, 'Tell me three things you hear right after waking up.', 'Which sound is your favourite?'],
    ['opinion', 'school', 2, 'Should every school have a pet turtle or a flower garden? Why?', 'How would students help care for it?'],
    ['opinion', 'games', 2, 'Which teaches better manners — board games or outdoor races?', 'Give me one quick reason.'],
    ['situational', 'help', 1, 'If a younger kid cannot tie their shoelace, what would you do?', 'How would you speak to them?'],
    ['situational', 'listening', 2, 'Two friends talk to you at the exact same time. What do you say politely?', 'Why does taking turns help?'],
    ['background', 'nature', 1, 'What is the prettiest tree or flower near your street?', 'What colour are its leaves or petals?'],
    ['background', 'travel', 2, 'Tell me about a fun bus, train, or car ride you remember.', 'What did you watch out the window?'],
    ['background', 'celebration', 1, 'If you could plan your dream birthday theme, what would it be?', 'What cake flavour would you pick?'],
    ['motivation', 'reading', 1, 'Why do you think reading one page a day makes us clever speakers?', 'Which book is waiting on your shelf?'],
    ['language_probe', 'explain', 2, 'Explain how to brush your teeth properly to a silly alien visitor.', 'Which step is easiest to forget?'],
    ['opinion', 'helpers', 1, 'Who is a helper in your neighbourhood you would like to thank?', 'Why is their work important?'],
    ['candidate_questions', 'panel', 1, 'If you could ask me one silly or smart question, what would it be?', 'I love curious questions!'],
    ['background', 'dreams', 2, 'If you invented a helpful toy, what would it do?', 'Who would enjoy using it first?'],
    ['background', 'routine', 1, 'What is the first thing you tell your parents when you get home?', 'Why do you like sharing your day?'],
    ['situational', 'mistake', 2, 'Suppose you forgot your homework book on the kitchen table. What happens next?', 'What helps you remember tomorrow?'],
    ['opinion', 'music', 1, 'Do happy songs make chores go faster? Tell me what you think.', 'Which song helps you clean up?'],
    ['language_probe', 'compare', 2, 'How are a bicycle and a bus different? Tell me two things.', 'Which one do you like riding more?'],
    ['background', 'weekends', 1, 'Do you wake up early or sleep late on Sundays?', 'What is the best Sunday activity?'],
    ['background', 'school', 2, 'If you were the teacher for one hour, what fun lesson would you teach?', 'How would you keep everyone smiling?'],
    ['motivation', 'kindness', 1, 'What kind goal do you want to reach before your next birthday?', 'How will you practice it?'],
    ['settling', 'comfort', 1, 'Take a deep breath — what is one nice thing that happened yesterday?', 'Sounds like a good day!'],
    ['settling', 'fun', 1, 'Ready for a friendly chat? What colour shirt or dress do you like wearing?', 'Nice choice!'],
    ['settling', 'morning', 1, 'Good to see you today! Did anything funny happen this week?', 'Tell me in one short sentence.'],
    ['background', 'sports', 1, 'Do you enjoy running fast, jumping high, or throwing a ball?', 'Which playground game uses that?'],
    ['background', 'hobbies', 2, 'Tell me about a craft, drawing, or model you built with your hands.', 'Where did you keep it?'],
    ['situational', 'fairness', 2, 'If your team loses a friendly game, what polite thing do you say to the winners?', 'Why is shaking hands important?'],
    ['opinion', 'weather', 1, 'Is a sunny picnic better than a rainy movie afternoon?', 'Tell me why you picked that one.'],
    ['language_probe', 'place', 2, 'Describe your favourite room at school in three clear sentences.', 'What hangs on the walls?'],
    ['language_probe', 'sequence', 2, 'Tell me how you pack your school bag at night in order.', 'Do you check your timetable?'],
    ['background', 'animals', 1, 'If birds could send text messages, what would they say to us?', 'Would they ask for seeds?'],
    ['background', 'friends', 1, 'What nice nickname or greeting do you use with your friends?', 'When did you first meet them?'],
    ['motivation', 'dream', 1, 'What is something grown-ups do that you cannot wait to learn?', 'Who will teach you first?'],
    ['candidate_questions', 'feedback', 1, 'Would you like to ask me which skill to practice first?', 'Happy to share a tip!'],
    ['background', 'seasons', 2, 'Tell me why winter mornings or summer evenings feel special to you.', 'What do you wear then?'],
    ['background', 'food', 1, 'If you ran a tiny snack stall, what two items would you sell?', 'Why would kids love them?'],
    ['situational', 'kindness', 2, 'If a friend looks sad during recess, what could you do to help?', 'Sometimes listening is the best gift.'],
    ['opinion', 'sharing', 1, 'Is it better to read a story alone or read it out loud with family?', 'Tell me which feels warmer.'],
    ['language_probe', 'story', 2, 'Finish this line: "When I opened my lunchbox today, a tiny star winked at me..."', 'What did you say to the star?'],
    ['background', 'hobbies', 1, 'What is a song, poem, or tongue twister you can say fast?', 'Give me a clue about it!'],
    ['background', 'family', 1, 'Which family helper job are you secretly very good at?', 'Does everyone praise you for it?'],
    ['motivation', 'school', 2, 'What makes a student a great communicator in class?', 'How do you practice that?'],
    ['candidate_questions', 'closing', 1, 'Do you have one last question for our panel before we wrap up?', 'Thank you for asking!'],
    ['background', 'morning', 1, 'What is the funniest thing your pet, bird, or little brother did?', 'That sounds cheerful!'],
    ['background', 'colors', 1, 'If you painted your bedroom wall a brand-new colour, which one wins?', 'What picture would hang there?'],
    ['background', 'games', 1, 'Tell me the rules of tag or hide-and-seek in two short sentences.', 'Where is the smartest hiding spot?'],
    ['background', 'nature', 1, 'Have you ever watched ants carrying crumbs? What did you notice?', 'They work together like a tiny team!'],
    ['background', 'toys', 1, 'Which old toy or storybook would you gift to a younger cousin?', 'Why would they love it?'],
    ['background', 'trips', 2, 'If you took a tiny suitcase for a picnic, what three items fit inside?', 'Would you bring a hat?'],
    ['motivation', 'english', 1, 'Which English cartoon word or phrase did you learn recently?', 'Try using it in a tiny sentence!'],
    ['motivation', 'pride', 1, 'What polite habit are you getting better at every week?', 'Who noticed your improvement?'],
    ['motivation', 'curiosity', 1, 'If you could visit a library or a space museum tomorrow, which wins?', 'What is the first thing you would see?'],
    ['situational', 'noise', 2, 'If the classroom gets very noisy while your friend is reading, what helps?', 'A gentle gesture works well.'],
    ['situational', 'turn', 2, 'You and a cousin both want the window seat. How do you decide nicely?', 'Sharing turns keeps trips happy.'],
    ['situational', 'lost', 2, 'You find a shiny pencil box on the school bench. What should you do?', 'Good honesty makes school safe.'],
    ['opinion', 'pets', 1, 'Is a playful puppy or a quiet goldfish easier to look after?', 'Tell me one reason why.'],
    ['opinion', 'drawing', 1, 'Is colouring inside the lines or inventing wild doodles more fun?', 'What do you like drawing most?'],
    ['opinion', 'seasons', 2, 'Do you prefer wearing cozy sweaters or splashing in rain puddles?', 'Why does that season feel nice?'],
    ['language_probe', 'smell', 1, 'Name two smells from the kitchen that instantly make you smile.', 'Which dish has that smell?'],
    ['language_probe', 'robot', 2, 'Describe a helpful classroom robot in three happy sentences.', 'What button sits on its tummy?'],
    ['language_probe', 'guess', 2, 'Give me three clues about your favourite fruit without saying its name.', 'Ooh, nice crisp clues!'],
    ['settling', 'voice', 1, 'Say hello in your clearest cheerful voice — are you comfy?', 'Wonderful, let us begin!'],
    ['candidate_questions', 'games', 1, 'Want to ask me which fun speaking game we should play next?', 'Great curiosity!'],
  ],
  school: [
    ['settling', 'comfort', 1, 'How are you feeling today before our English interview?', 'Did anything interesting happen at school this week?'],
    ['settling', 'journey', 1, 'How was your day leading up to this session?', 'Are you ready for a relaxed conversation?'],
    ['settling', 'focus', 1, 'Before we begin, what usually helps you stay calm in interviews?', 'Taking a slow breath really helps.'],
    ['settling', 'routine', 1, 'Tell me one small highlight from your week so far.', 'Why did that moment stand out?'],
    ['settling', 'energy', 1, 'How do you feel about speaking English without memorizing lines?', 'Natural speech always sounds better.'],
    ['settling', 'weather', 1, 'Is the weather pleasant today where you are?', 'Does weather change your study mood?'],
    ['intro', 'identity', 2, 'Tell me about yourself in about sixty seconds — school, interests, and one goal.', 'What part are you most proud of?'],
    ['intro', 'identity', 2, 'Introduce yourself as if you are joining a new school debate club.', 'What would you contribute to the club?'],
    ['intro', 'identity', 3, 'How would your teachers and closest friends describe you differently?', 'Which description feels closest to you?'],
    ['motivation', 'institute', 2, 'What specific strength do you hope to sharpen by joining our English programme?', 'Which strength will you bring here?'],
    ['motivation', 'goals', 2, 'Where do you see your English speaking skills six months from now?', 'What daily habit gets you there?'],
    ['motivation', 'growth', 3, 'What motivates you to improve even when a topic feels challenging?', 'Give me one quick example.'],
    ['motivation', 'learning', 2, 'Which school club or leadership role interests you most, and why?', 'What first idea would you try?'],
    ['motivation', 'purpose', 3, 'Why is clear communication important for your future plans?', 'How do you practice listening too?'],
    ['opinion', 'technology', 3, 'Do you think online classes help students become more independent?', 'What is one downside?'],
    ['opinion', 'books', 2, 'Are printed books still better than reading on a screen? Share both sides.', 'Which do you prefer personally?'],
    ['opinion', 'groupwork', 3, 'Is it better to study alone or in a small group? Defend your view.', 'When do you switch approaches?'],
    ['opinion', 'competition', 3, 'Does healthy competition bring out the best in students, or add too much stress?', 'Where is the right balance?'],
    ['opinion', 'uniforms', 2, 'Do school uniforms build unity, or limit self-expression?', 'Give two practical reasons.'],
    ['opinion', 'travel', 3, 'If you could visit one historical city or natural wonder, which teaches more?', 'What would you want to observe there?'],
    ['language_probe', 'place', 2, 'Describe a noisy evening railway platform in vivid, organized words.', 'Which sound captures it best?'],
    ['language_probe', 'explain', 3, 'Explain how a bicycle stays balanced to a younger child in simple English.', 'What everyday word makes it clear?'],
    ['language_probe', 'story', 3, 'Tell a 45-second story with a clear beginning, challenge, and lesson learned.', 'What is the one-line moral?'],
    ['language_probe', 'compare', 2, 'Compare listening carefully to just waiting for your turn to speak.', 'Which habit builds trust faster?'],
    ['language_probe', 'picture', 3, 'Imagine a busy morning street after rain. Describe three sights and two sounds.', 'What mood does the scene create?'],
    ['language_probe', 'teach', 3, 'Teach me one simple skill you know well in four clear steps.', 'What common mistake should beginners avoid?'],
    ['candidate_questions', 'panel', 2, 'Do you have any questions for the panel about the programme?', 'Anything about feedback or expectations?'],
    ['candidate_questions', 'growth', 2, 'What is one thing you would like to ask an interviewer at the end of a real interview?', 'Asking thoughtful questions shows curiosity.'],
    ['candidate_questions', 'clarity', 2, 'Before we close, is there anything about your strengths you wish we had asked?', 'Good self-awareness!'],
    ['situational', 'pressure', 3, 'Describe a time you had two deadlines at the same time. How did you handle it?', 'What did you finish first?'],
    ['situational', 'feedback', 3, 'Tell me about a time a teacher gave you tough feedback. How did you respond?', 'Did it improve your next attempt?'],
    ['situational', 'conflict', 3, 'Suppose two friends in your project group strongly disagree. How do you calm things down?', 'What question helps both feel heard?'],
    ['situational', 'integrity', 3, 'If you found a wallet near the school gate before an exam, what would you do?', 'How would you handle the rush?'],
    ['situational', 'inclusion', 2, 'Tell me how you welcome a shy teammate who barely speaks in meetings.', 'What makes speaking feel safe?'],
    ['situational', 'recovery', 3, 'Describe a moment you forgot your lines during a presentation. How did you recover?', 'What did you learn for next time?'],
    ['situational', 'initiative', 3, 'Tell me about a problem at school that nobody fixed until you stepped up.', 'How did you start?'],
    ['situational', 'delegation', 3, 'If a group member is not finishing their part before a deadline, what would you say?', 'How do you stay firm yet respectful?'],
    ['background', 'reading', 2, 'What book, article, or podcast stayed on your mind this year?', 'What single idea would you quote from it?'],
    ['background', 'hobbies', 2, 'How has one of your non-academic hobbies shaped your personality?', 'Give me a specific moment.'],
    ['background', 'mentors', 2, 'Who outside your family has positively influenced how you communicate?', 'What habit of theirs do you admire?'],
    ['background', 'routines', 2, 'Walk me through a weekday evening that went unusually well.', 'What made it productive?'],
    ['background', 'city', 2, 'What is one thing visitors often misunderstand about your hometown?', 'How would you describe it warmly?'],
    ['background', 'teamwork', 2, 'Do you prefer leading a team, coordinating tasks, or supporting quietly?', 'Give a real example.'],
    ['background', 'growth', 2, 'What skill did you find intimidating a year ago that feels natural now?', 'How did practice change it?'],
    ['background', 'culture', 2, 'Describe a family tradition or celebration you hope to keep alive.', 'Why does it matter to you?'],
    ['background', 'media', 2, 'Which educational video or speaker makes complex ideas feel effortless to you?', 'What speaking habit do they use?'],
    ['background', 'friends', 2, 'What quality makes someone a dependable friend during tough exam weeks?', 'How do you show the same loyalty?'],
    ['background', 'school', 2, 'What change would make classroom discussions livelier for quiet students?', 'How would you test it?'],
    ['background', 'sports', 2, 'What lesson from playing sports or chess applies directly to speaking English?', 'Explain the connection simply.'],
    ['background', 'failures', 3, 'What small mistake taught you the biggest lesson this past year?', 'How do you prevent repeating it?'],
    ['motivation', 'english', 2, 'Why do you think fluency is about clarity rather than big fancy words?', 'Give an example of clear phrasing.'],
    ['motivation', 'community', 2, 'How would you contribute to a positive peer culture at your next school?', 'What small habit sets the tone?'],
    ['motivation', 'goals', 3, 'If you had one extra free hour every evening, how would you invest it?', 'Why does that matter long term?'],
    ['opinion', 'ai', 3, 'How should students use technology wisely without losing their own thinking?', 'Where do you draw your line?'],
    ['opinion', 'failure', 3, 'Should schools celebrate brave mistakes as well as high scores?', 'How would classrooms change?'],
    ['opinion', 'extracurriculars', 2, 'Should sports and arts carry the same respect as exam scores?', 'Share one real benefit.'],
    ['opinion', 'social', 3, 'Is it easier to make real friends online or face-to-face? Explain your view.', 'What matters most in friendship?'],
    ['opinion', 'languages', 3, 'Why is speaking clearly in your mother tongue and English both valuable?', 'When does switching help?'],
    ['language_probe', 'metaphor', 3, 'Describe confidence as if it were a type of weather or landscape.', 'Why does that image fit?'],
    ['language_probe', 'persuade', 3, 'Convince me in three sentences to try your favourite hobby this weekend.', 'What makes it enjoyable for beginners?'],
    ['language_probe', 'summarize', 3, 'Summarize your favourite movie plot in under four sentences without spoilers.', 'Why do people love it?'],
    ['language_probe', 'object', 2, 'Pick an everyday object like a wristwatch and explain its value beyond telling time.', 'What memory connects to it?'],
    ['situational', 'adaptability', 3, 'Tell me about a plan that changed suddenly at the last minute.', 'How did you adapt calmly?'],
    ['situational', 'integrity', 3, 'Imagine a close friend asks you to bend a club rule so they can win. What do you say?', 'How do you protect both fairness and friendship?'],
    ['situational', 'listening', 2, 'Recall a group discussion where asking a calm question stopped a silly argument.', 'What question lowered the volume?'],
    ['background', 'writing', 2, 'Do you find it easier to express ideas by writing or speaking aloud?', 'How do you bridge the two?'],
    ['background', 'curiosity', 2, 'What question about the world have you been curious about lately?', 'How did you start exploring it?'],
    ['background', 'achievements', 2, 'Describe a small win nobody clapped for, yet you felt deeply proud of.', 'Why did it mean so much?'],
    ['background', 'rest', 2, 'How do you recharge after a tiring school week without using your phone?', 'Does it improve your focus?'],
    ['background', 'volunteering', 2, 'Have you ever helped younger students or neighbours with something tricky?', 'How did you keep it simple?'],
    ['motivation', 'preparation', 2, 'What makes you feel genuinely prepared walking into an interview room?', 'What do you avoid doing right before?'],
    ['candidate_questions', 'culture', 2, 'What question would you ask seniors to learn what this school truly feels like?', 'That helps you prepare well.'],
    ['candidate_questions', 'improvement', 2, 'Would you like to ask what the panel values most in a student answer?', 'Clarity, honesty, and structure!'],
    ['settling', 'warmup', 1, 'Welcome in! What is one topic you always enjoy talking about?', 'We might touch on that soon.'],
    ['settling', 'ease', 1, 'Take your time with every reply — pauses are totally natural. Ready?', 'Let us start smoothly.'],
    ['opinion', 'kindness', 2, 'Is being honest always better than being polite, or can both work together?', 'Give a short everyday example.'],
    ['language_probe', 'clarity', 3, 'Explain to a tourist how to reach the nearest bus stop politely and clearly.', 'How would you check they understood?'],
    ['situational', 'time', 3, 'How do you decide what to say no to when your week feels overloaded?', 'Who do you tell first?'],
    ['background', 'values', 2, 'What household rule felt annoying as a kid but makes sense to you now?', 'Why did your view shift?'],
    ['background', 'inspiration', 2, 'What everyday worker in your town deserves more appreciation?', 'Why does their effort matter?'],
    ['motivation', 'vision', 3, 'Describe one concrete improvement you hope to bring to your next team or class.', 'How would you measure success?'],
    ['opinion', 'travel', 2, 'Do you learn more from one long conversation or reading ten quick facts?', 'Why does that work for you?'],
    ['language_probe', 'sequence', 3, 'Describe the best way to prepare for a big stage speech in chronological order.', 'Which step calms nerves fastest?'],
    ['situational', 'ownership', 3, 'Tell me about a time you missed a promise and had to apologize sincerely.', 'What rebuilt trust?'],
    ['background', 'skills', 2, 'What practical life skill should every student learn before finishing school?', 'Why is it overlooked?'],
    ['background', 'balance', 2, 'How do you handle days when you feel unmotivated to practice?', 'What tiny restart trick works?'],
    ['candidate_questions', 'next', 2, 'Do you have any question about how to improve after today’s practice?', 'We will give you a detailed plan.'],
    ['intro', 'hook', 3, 'Give me a two-sentence introduction that makes an interviewer remember you kindly.', 'What detail sticks out most?'],
    ['background', 'curiosity', 2, 'What new skill have you tried teaching yourself from curiosity alone?', 'How far did you get?'],
    ['background', 'memory', 2, 'Describe a school assembly or event day you will remember for years.', 'What happened backstage?'],
    ['background', 'focus', 2, 'Where in your home do you think most clearly when preparing a talk?', 'What distractions do you move away?'],
    ['background', 'reading', 2, 'If you could interview one author or inventor over tea, who would it be?', 'What would your opening question be?'],
    ['background', 'humour', 2, 'Tell me about a harmless funny misunderstanding that made your whole class laugh.', 'How did everyone sort it out?'],
    ['background', 'habits', 2, 'Which tiny morning habit makes your entire school day feel smoother?', 'How long did it take to stick?'],
    ['motivation', 'stage', 2, 'Why do confident speakers pause for a second before answering hard questions?', 'Have you tried that pause yourself?'],
    ['motivation', 'impact', 2, 'If your juniors remembered one helpful thing about you, what should it be?', 'How do you act on that today?'],
    ['motivation', 'learning', 2, 'What makes a teacher’s explanation click instantly for you?', 'Do you use examples when you explain?'],
    ['situational', 'news', 3, 'Suppose your school fest is suddenly rained out one hour before opening. What is your plan?', 'Who needs an update first?'],
    ['situational', 'newcomer', 2, 'A transfer student looks overwhelmed finding classrooms on day one. What do you do?', 'What quick reassurance helps most?'],
    ['situational', 'disagreement', 3, 'Your partner wants flashy slides while you want simple points. How do you compromise?', 'What outcome serves the audience?'],
    ['opinion', 'homework', 2, 'Are short daily speaking tasks more effective than one long weekend essay?', 'Explain your reasoning briefly.'],
    ['opinion', 'punctuality', 2, 'Does arriving five minutes early genuinely change your interview mindset?', 'How do you spend those five minutes?'],
    ['opinion', 'curiosity', 3, 'Is it smarter to ask a basic question right away or stay silent to look smart?', 'Why does honesty win?'],
    ['language_probe', 'analogy', 3, 'Explain teamwork using a kitchen or an orchestra as your comparison.', 'Which role keeps rhythm steady?'],
    ['language_probe', 'headline', 2, 'Summarize your favourite school club in a punchy ten-word newspaper headline.', 'What subtitle goes underneath?'],
    ['language_probe', 'contrast', 3, 'Compare speaking loudly with speaking clearly in a crowded hall.', 'Which one holds attention longer?'],
    ['settling', 'calm', 1, 'Before our next question, notice your shoulders — relaxed and ready?', 'Great, keep that calm energy.'],
    ['candidate_questions', 'wrap', 2, 'What curiosity about English interviews can I answer for you right now?', 'Always smart to ask!'],
  ],
  college: [
    ['settling', 'comfort', 1, 'Good to have you here. How has your week been so far?', 'Ready for a candid, thoughtful conversation?'],
    ['settling', 'warm', 1, 'Before we dive in, what kind of conversation energizes you most?', 'Keep that same clarity today.'],
    ['settling', 'ease', 1, 'Are you comfortable with a mix of background and situational questions today?', 'Let us begin smoothly.'],
    ['settling', 'check', 1, 'How do you typically reset your focus in the five minutes before an interview?', 'Solid habit.'],
    ['settling', 'journey', 1, 'What headline would summarize your semester or month so far?', 'Interesting framing!'],
    ['settling', 'pace', 1, 'Take a breath whenever you need structure — concise beats rushed. Shall we start?', 'Great, let us begin.'],
    ['intro', 'pitch', 2, 'Walk me through your background, strengths, and why you are sitting in this room today.', 'What thread ties those chapters together?'],
    ['intro', 'narrative', 3, 'Introduce yourself in under ninety seconds without simply reciting a CV list.', 'What shaped that turning point?'],
    ['intro', 'differentiator', 3, 'What perspective do you bring to a team that others often overlook?', 'Give one brief proof point.'],
    ['motivation', 'institute', 3, 'Why this institution or role specifically, rather than three similar options?', 'What did you research beforehand?'],
    ['motivation', 'trajectory', 3, 'Where do you want to be professionally in three years, and what gap must you close first?', 'How are you closing it now?'],
    ['motivation', 'purpose', 3, 'What kind of problems make you genuinely excited to wake up and solve them?', 'Give a real example.'],
    ['motivation', 'ownership', 4, 'Why should a panel trust you with ambiguity and minimal hand-holding?', 'Share when you earned that trust.'],
    ['motivation', 'values', 3, 'What non-negotiable workplace or campus culture trait matters most to you?', 'How do you model it yourself?'],
    ['situational', 'conflict', 4, 'Tell me about a time you disagreed with a senior or peer and how you handled it.', 'What outcome did you reach?'],
    ['situational', 'ambiguity', 4, 'Describe a project where the goal changed mid-way. How did you realign everyone?', 'What would you repeat?'],
    ['situational', 'failure', 4, 'Share a meaningful setback where you were genuinely at fault. What changed permanently afterward?', 'How does that show up today?'],
    ['situational', 'pressure', 4, 'Walk me through a high-stakes deadline where quality and speed collided.', 'What trade-off did you make?'],
    ['situational', 'influence', 4, 'Describe persuading a skeptical teammate without having formal authority over them.', 'Which argument finally worked?'],
    ['situational', 'stakeholder', 3, 'How do you explain bad news or a delayed delivery to a disappointed stakeholder?', 'What do you put in the first sentence?'],
    ['situational', 'ethics', 4, 'Tell me about a time taking the shortcut was tempting, yet you chose the harder right path.', 'What was the cost or payoff?'],
    ['situational', 'feedback', 3, 'Recall the most constructive criticism you have received. How did you operationalize it?', 'Did anyone notice the shift?'],
    ['situational', 'leadership', 4, 'Tell me about stepping back so someone else on your team could shine and grow.', 'How did that affect the team?'],
    ['situational', 'burnout', 3, 'How do you spot early signs that you or a teammate are stretched too thin?', 'What concrete reset helps?'],
    ['opinion', 'communication', 3, 'Is concise speaking always stronger than detailed speaking? Where is the exception?', 'Share an example from college.'],
    ['opinion', 'ai', 4, 'As automated tools handle routine writing, what human communication skill becomes priceless?', 'How are you sharpening it?'],
    ['opinion', 'hybrid', 3, 'Do remote collaborations strengthen flexibility or weaken mentorship for newcomers?', 'Which trade-off matters more?'],
    ['opinion', 'specialization', 4, 'Should early-career graduates go deep in one skill or stay broad across three?', 'Which fits your goals better?'],
    ['opinion', 'leadership', 4, 'What separates a loud manager from a genuinely respected leader?', 'Name one observable behaviour.'],
    ['opinion', 'feedback', 3, 'Should teams give blunt instant feedback or soften it carefully?', 'How do you adapt to the person?'],
    ['language_probe', 'clarity', 4, 'Explain a complex idea from your field to a curious twelve-year-old in three clear sentences.', 'Which jargon did you remove?'],
    ['language_probe', 'framework', 4, 'Answer this cleanly using Situation, Action, Result: a time you improved a slow process.', 'Which metric or change proved it worked?'],
    ['language_probe', 'story', 3, 'Tell a concise 60-second story about an unexpected conversation that changed your perspective.', 'What stayed with you afterward?'],
    ['language_probe', 'persuade', 4, 'Pitch one campus or community initiative in four crisp sentences with a clear ask.', 'What objection would you anticipate?'],
    ['language_probe', 'compare', 3, 'Contrast confidence with arrogance in everyday professional speech.', 'Give one phrasing difference.'],
    ['language_probe', 'describe', 3, 'Paint a vivid picture of a workspace where people think clearly and collaborate well.', 'What details matter most?'],
    ['candidate_questions', 'strategic', 2, 'What thoughtful questions do you have for us about the panel, culture, or next steps?', 'Strong questions show readiness.'],
    ['candidate_questions', 'growth', 3, 'If you could ask the hiring manager one question about what separates top performers here, how would you phrase it?', 'That shows ownership.'],
    ['candidate_questions', 'clarity', 2, 'Is there any strength, project, or context we have not explored yet that matters to your story?', 'Go ahead and share it concisely.'],
    ['background', 'team', 3, 'Which team dynamic brings out your sharpest thinking, and which drains you?', 'How do you adapt?'],
    ['background', 'reading', 3, 'What recent book, essay, or talk reshaped one assumption you previously held?', 'What changed in your habits?'],
    ['background', 'mentors', 3, 'Describe a mentor whose coaching style challenged you rather than just praising you.', 'What did they make you confront?'],
    ['background', 'habits', 2, 'Which daily routine gives you the highest return on your energy and clarity?', 'How do you protect it?'],
    ['background', 'decisions', 4, 'Walk me through a tough choice you made with incomplete information.', 'Would you decide differently now?'],
    ['background', 'curiosity', 3, 'What topic outside your syllabus have you gone down a deep rabbit hole exploring?', 'Why did it capture you?'],
    ['background', 'strengths', 3, 'Which strength do people rely on you for in crunch moments?', 'When can that strength become a blind spot?'],
    ['background', 'growth', 3, 'What is one communication habit — filler words, speed, rambling — you actively audit?', 'How do you track progress?'],
    ['background', 'community', 3, 'Tell me about contributing to a club, volunteer group, or college fest beyond your own tasks.', 'What made it sustainable?'],
    ['background', 'adapt', 3, 'Describe moving into an unfamiliar environment where you had to build trust quickly.', 'What was your first week strategy?'],
    ['background', 'pride', 2, 'Which achievement required patience long before anyone noticed results?', 'What kept you consistent?'],
    ['motivation', 'feedback', 3, 'How do you distinguish useful critique from noise when several people advise you?', 'Share a quick filter you use.'],
    ['motivation', 'english', 3, 'What does executive presence sound like to you in plain spoken English?', 'Which element are you practicing now?'],
    ['motivation', 'resilience', 3, 'What helps you stay composed when an interview question catches you off guard?', 'Walk me through your pause.'],
    ['motivation', 'impact', 4, 'If you look back one year from joining, what tangible result would make you proud?', 'What early milestone signals progress?'],
    ['situational', 'priorities', 4, 'Imagine three urgent tasks arrive at 4 PM on Friday. How do you triage and communicate?', 'What do you defer transparently?'],
    ['situational', 'ownership', 4, 'Tell me about fixing a bottleneck that technically belonged to another teammate.', 'How did you keep harmony?'],
    ['situational', 'listening', 3, 'Describe a meeting where staying quiet and asking one sharp question changed the outcome.', 'What question did you ask?'],
    ['situational', 'mentor', 3, 'Have you coached a junior student who felt overwhelmed? What phrasing calmed them?', 'How did they respond?'],
    ['situational', 'mistakes', 4, 'How do you deliver a quick, accountable update when you spot your own error early?', 'Why avoid over-explaining?'],
    ['opinion', 'metrics', 4, 'Can everything valuable in teamwork be measured, or do intangible habits matter equally?', 'Defend your stance concisely.'],
    ['opinion', 'speed', 4, 'When is "done on time" smarter than waiting for perfection?', 'When is the reverse true?'],
    ['opinion', 'clarity', 3, 'Why do smart people sometimes struggle to speak simply, and how can they fix it?', 'Give one editing rule.'],
    ['opinion', 'culture', 3, 'Does psychological safety lower standards, or actually raise them?', 'Explain the mechanism briefly.'],
    ['opinion', 'writing', 3, 'If a problem takes ten emails back and forth, what should happen next?', 'How do you structure that call?'],
    ['language_probe', 'debate', 4, 'Argue the opposite side of your favourite study or productivity habit for thirty seconds.', 'What valid point did you notice?'],
    ['language_probe', 'briefing', 4, 'Give me a crisp thirty-second briefing on a project you enjoyed, ending with the key takeaway.', 'What was the single hardest step?'],
    ['language_probe', 'empathy', 3, 'Rephrase "You did this totally wrong" into respectful, constructive spoken feedback.', 'Why does tone change receptivity?'],
    ['language_probe', 'synthesis', 4, 'What three words best describe your working style, and what concrete moment proves each?', 'Which word took longest to earn?'],
    ['background', 'city', 2, 'How has your hometown or college environment influenced the way you think?', 'What contrast surprised you most?'],
    ['background', 'balance', 3, 'How do you defend deep thinking time in an era of constant notifications?', 'What rule works best?'],
    ['background', 'network', 3, 'Tell me about a cold email, introduction, or conversation that opened an unexpected door.', 'How did you follow up?'],
    ['background', 'learning', 3, 'When you need to master an unfamiliar topic in one weekend, what is your playbook?', 'How do you verify understanding?'],
    ['background', 'failure_lesson', 3, 'What advice would you give your first-year self about speaking up in rooms?', 'Why did it take time to learn?'],
    ['motivation', 'team', 3, 'What kind of colleague would you nominate as your dream collaborator, and why?', 'Do you bring those traits yourself?'],
    ['motivation', 'learning_curve', 4, 'Tell me about a time you willingly picked the harder option just to grow faster.', 'Was it worth it?'],
    ['situational', 'recovery', 3, 'Suppose your demo or slides freeze two minutes into a live presentation. Walk me through your next line.', 'How do you hold room confidence?'],
    ['situational', 'boundaries', 4, 'How do you politely decline an extra commitment when saying yes would hurt your quality?', 'Share the exact sentence.'],
    ['situational', 'alignment', 4, 'Describe bringing two vocal teammates toward one shared decision.', 'What criteria helped break the tie?'],
    ['opinion', 'trust', 4, 'Is trust built faster through big heroic moments or small reliable promises?', 'Give a brief example.'],
    ['opinion', 'mentorship', 3, 'Should everyone find one famous role model or three accessible peers to learn from?', 'Why?'],
    ['language_probe', 'risk', 4, 'Explain the difference between a thoughtful risk and a reckless guess in plain English.', 'Give one real example.'],
    ['language_probe', 'gratitude', 3, 'Give a brief, heartfelt thirty-second thank-you speech for someone who helped you prepare.', 'Tone felt genuine!'],
    ['candidate_questions', 'closing', 2, 'What final question helps you decide whether an environment is right for you?', 'Great closing instinct.'],
    ['candidate_questions', 'feedback', 2, 'Before we conclude, what aspect of your communication are you most eager for us to evaluate?', 'We will focus right on that!'],
    ['intro', 'headline', 3, 'If your college journey were a three-chapter book, what are the chapter titles?', 'Which chapter are you writing now?'],
    ['background', 'perspective', 3, 'What seemingly small mistake taught you the most about preparation?', 'What checklist did you add?'],
    ['situational', 'pivot', 4, 'Describe realizing mid-conversation that your listener was confused. How did you adapt?', 'What cue tipped you off?'],
    ['opinion', 'generalist', 3, 'Is it better to ask ten basic questions early or stay quiet and figure things out alone?', 'Where is the smart middle ground?'],
    ['language_probe', 'clarity_test', 4, 'State one complex belief you hold in twelve words or fewer.', 'Now add one example.'],
    ['background', 'tradeoff', 3, 'Share a semester choice where saying no to something good made room for something better.', 'How did you evaluate the trade-off?'],
    ['background', 'community', 3, 'What unglamorous behind-the-scenes role taught you the most about execution?', 'Why do people underestimate it?'],
    ['background', 'perspective', 3, 'Tell me about changing cities, hostels, or peer circles and what shifted in your worldview.', 'What stayed constant?'],
    ['background', 'feedback', 3, 'Recall praise that felt nice briefly versus advice that actually leveled you up.', 'How do you seek the second kind?'],
    ['background', 'energy', 2, 'Which kind of problem makes you lose track of time in the best way?', 'Where does that curiosity come from?'],
    ['background', 'writing', 3, 'How does putting messy thoughts onto paper improve how you speak in rooms?', 'Do you outline or draft full prose?'],
    ['motivation', 'craft', 3, 'What separates a polished answer that feels robotic from one that feels authentic?', 'How do you avoid over-rehearsing?'],
    ['motivation', 'horizon', 3, 'Which soft skill will compound the most over the next decade of your career?', 'What weekly rep builds it?'],
    ['motivation', 'bar', 4, 'How do you keep raising your personal bar when nobody else is checking?', 'Give one honest example.'],
    ['situational', 'silence', 4, 'Describe a tense group call where nobody volunteered to take ownership. What did you do?', 'How did you avoid resentment?'],
    ['situational', 'scope', 4, 'Tell me about pushing back gracefully when an added request threatened the core deadline.', 'What phrasing preserved goodwill?'],
    ['situational', 'onboarding', 3, 'How would you bring a newly joined teammate up to speed in their first forty-eight hours?', 'What pitfall would you help them skip?'],
    ['opinion', 'titles', 3, 'Does formal authority change how well people listen, or does clarity earn the room?', 'Share a real observation.'],
    ['opinion', 'meetings', 3, 'When should a weekly status meeting be replaced with a crisp written note?', 'What meetings must stay live?'],
    ['opinion', 'conflict', 4, 'Is polite harmony ever more harmful to a team than respectful open disagreement?', 'Where is the healthy boundary?'],
    ['language_probe', 'executive', 4, 'Deliver a thirty-second recommendation using conclusion first, then two supporting reasons.', 'Why does top-down structure work?'],
    ['language_probe', 'reframe', 3, 'Turn the blunt phrase "You missed the point" into calm, collaborative spoken language.', 'Notice how the tension drops!'],
    ['language_probe', 'precision', 4, 'Replace the vague word "good" with a richer sentence describing a reliable teammate.', 'What behaviour makes that concrete?'],
    ['settling', 'tone', 1, 'Take a quick breath — we value thoughtful, plain-English answers over buzzwords. Ready?', 'Let us dive right in.'],
    ['candidate_questions', 'panel', 2, 'What one question about team rhythm or expectations matters most to you before joining?', 'Sharp closing question.'],
  ],
};

function buildStructuredBank(level: StudentLevel): StructuredQuestion[] {
  const base = ENGLISH_INTERVIEW_BANKS[level].map((q, idx) => ({
    id: q.id,
    stage: inferStage(q.question, idx),
    topicTag: inferTopicTag(q.question),
    difficulty: q.difficulty,
    level,
    question: q.question,
    paraphrases: makeParaphrases(q.question, level),
    followUp: q.followUp,
  }));

  const extras = STAGE_EXTRAS[level].map(([stage, topicTag, difficulty, question, followUp], idx) => ({
    id: `${level}_v3_${idx + 1}`,
    stage,
    topicTag,
    difficulty,
    level,
    question,
    paraphrases: makeParaphrases(question, level),
    followUp,
  }));

  return [...base, ...extras];
}

export const STRUCTURED_QUESTION_BANKS: Record<StudentLevel, StructuredQuestion[]> = {
  junior: buildStructuredBank('junior'),
  school: buildStructuredBank('school'),
  college: buildStructuredBank('college'),
};

export function getAllStructuredQuestions(): StructuredQuestion[] {
  return [
    ...STRUCTURED_QUESTION_BANKS.junior,
    ...STRUCTURED_QUESTION_BANKS.school,
    ...STRUCTURED_QUESTION_BANKS.college,
  ];
}
