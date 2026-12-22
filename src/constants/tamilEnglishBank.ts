export type TamilCategoryId =
  | 'greetings'
  | 'daily_life'
  | 'school_college'
  | 'interviews'
  | 'shopping_travel'
  | 'feelings_polite';

export interface TamilCategoryMeta {
  id: TamilCategoryId;
  labelEn: string;
  labelTa: string;
  color: string;
  accent: string;
}

export interface TamilEnglishEntry {
  id: string;
  category: TamilCategoryId;
  tamil: string;
  tanglish: string;
  english: string;
  literalNote: string;
  tip: string;
  example?: string;
}

export const TAMIL_CATEGORIES: TamilCategoryMeta[] = [
  { id: 'greetings', labelEn: 'Greetings', labelTa: 'வணக்கம் & நட்பு', color: 'from-amber-400 to-orange-500', accent: '#EA580C' },
  { id: 'daily_life', labelEn: 'Daily Talk', labelTa: 'அன்றாட பேச்சு', color: 'from-sky-400 to-indigo-500', accent: '#2563EB' },
  { id: 'school_college', labelEn: 'School & College', labelTa: 'பள்ளி & கல்லூரி', color: 'from-emerald-400 to-teal-500', accent: '#0D9488' },
  { id: 'interviews', labelEn: 'Interview Prep', labelTa: 'நேர்காணல்', color: 'from-violet-400 to-purple-600', accent: '#7C3AED' },
  { id: 'shopping_travel', labelEn: 'Shop & Travel', labelTa: 'கடை & பயணம்', color: 'from-rose-400 to-pink-500', accent: '#E11D48' },
  { id: 'feelings_polite', labelEn: 'Feelings & Polite', labelTa: 'பணிவு & உணர்வுகள்', color: 'from-lime-400 to-emerald-500', accent: '#16A34A' },
];

export const TAMIL_ENGLISH_ENTRIES: TamilEnglishEntry[] = [
  // 1. Greetings (10)
  { id: 'gr1', category: 'greetings', tamil: 'நீங்கள் எப்படி இருக்கிறீர்கள்?', tanglish: 'Neengal eppadi irukkireergal?', english: 'How are you doing?', literalNote: 'Instead of "How you are?" put "are" before "you".', tip: 'Say it with a smile like you just spotted free ice cream!' },
  { id: 'gr2', category: 'greetings', tamil: 'நான் நன்றாக இருக்கிறேன், நன்றி.', tanglish: 'Naan nandraaga irukkiren, nandri.', english: 'I am doing well, thank you.', literalNote: 'Use "well" for how you feel, then add a polite "thank you".', tip: 'Bonus power-up: ask "And you?" right after!' },
  { id: 'gr3', category: 'greetings', tamil: 'உங்களைச் சந்தித்ததில் மகிழ்ச்சி.', tanglish: 'Ungalai sandhithadhil magizhchi.', english: 'Nice to meet you.', literalNote: 'Short and natural — no need to translate every word.', tip: 'Pairs perfectly with a friendly wave or handshake.' },
  { id: 'gr4', category: 'greetings', tamil: 'உங்கள் பெயர் என்ன?', tanglish: 'Ungal peyar enna?', english: 'May I know your name?', literalNote: 'Softer and politer than "What is your name?"', tip: 'Polite magic word: "May I" opens doors like a secret key!' },
  { id: 'gr5', category: 'greetings', tamil: 'நீண்ட நாட்கள் கழித்து பார்க்கிறோம்!', tanglish: 'Neenda naatkal kazhithu paarkkirom!', english: 'Long time no see!', literalNote: 'A fun everyday idiom used by friends everywhere.', tip: 'Shout it happily when your school buddy shows up!' },
  { id: 'gr6', category: 'greetings', tamil: 'காலை வணக்கம்!', tanglish: 'Kaalai vanakkam!', english: 'Good morning!', literalNote: 'Used from sunrise until 12:00 noon.', tip: 'Energy hack: stretch the "Good" slightly to sound cheerful.' },
  { id: 'gr7', category: 'greetings', tamil: 'வீட்டில் எல்லோரும் நலமா?', tanglish: 'Veettil ellorum nalamaa?', english: 'How is everyone at home?', literalNote: 'Natural English phrase for asking about family.', tip: 'Sounds super warm when talking to elders or teachers.' },
  { id: 'gr8', category: 'greetings', tamil: 'மீண்டும் சந்திப்போம்.', tanglish: 'Meendum sandhippom.', english: 'See you again soon!', literalNote: 'Friendly goodbye instead of a stiff "Bye".', tip: 'Give a tiny thumbs-up when saying it!' },
  { id: 'gr9', category: 'greetings', tamil: 'உங்கள் நாள் இனிதாக அமையட்டும்.', tanglish: 'Ungal naal inidhaaga amaiyattum.', english: 'Have a wonderful day!', literalNote: 'Great way to end chats with shopkeepers or teachers.', tip: 'Makes people smile 99.9% of the time.' },
  { id: 'gr10', category: 'greetings', tamil: 'வாருங்கள், உள்ளே வாருங்கள்.', tanglish: 'Vaarungal, ulle vaarungal.', english: 'Please come in and have a seat.', literalNote: 'Always add "please" to sound welcoming.', tip: 'Say "have a seat" instead of "sit here"!' },

  // 2. Daily Life (10)
  { id: 'dl1', category: 'daily_life', tamil: 'எனக்கு கொஞ்சம் தண்ணீர் வேண்டும்.', tanglish: 'Enakku konjam thanneer vendum.', english: 'Could I have some water, please?', literalNote: '"Could I have..." beats "Give me water" every time.', tip: 'Even thirsty dragons ask nicely!' },
  { id: 'dl2', category: 'daily_life', tamil: 'மணி இப்போது என்ன?', tanglish: 'Mani ippodhu enna?', english: 'What time is it now?', literalNote: 'In English we say "time", not "what is hour".', tip: 'Quick check before missing your favorite cartoon!' },
  { id: 'dl3', category: 'daily_life', tamil: 'நான் இப்போது கிளம்புகிறேன்.', tanglish: 'Naan ippodhu kilambugiren.', english: 'I am heading out now.', literalNote: 'Natural spoken English for leaving home.', tip: 'Sounds cooler than "I am going outside".' },
  { id: 'dl4', category: 'daily_life', tamil: 'கொஞ்சம் மெதுவாகச் சொல்லுங்கள்.', tanglish: 'Konjam medhuvaaga sollungal.', english: 'Could you speak a little slowly?', literalNote: 'A superpower sentence for every learner!', tip: 'Never be shy to use this — even pros ask people to repeat.' },
  { id: 'dl5', category: 'daily_life', tamil: 'எனக்குப் புரியவில்லை, மீண்டும் சொல்லுங்கள்.', tanglish: 'Enakku puriyavillai, meendum sollungal.', english: 'I did not catch that. Could you repeat it?', literalNote: '"Did not catch that" is friendly and natural.', tip: 'Imagine catching words like a cricket ball!' },
  { id: 'dl6', category: 'daily_life', tamil: 'நான் தாமதமாகிவிட்டேன், மன்னிக்கவும்.', tanglish: 'Naan thaamadhamaagivitten, mannikkavum.', english: 'Sorry I am running late.', literalNote: 'Simple, honest, and natural.', tip: 'Say this faster than your excuse about traffic!' },
  { id: 'dl7', category: 'daily_life', tamil: 'உங்கள் சாப்பாடு முடிந்ததா?', tanglish: 'Ungal saappaadu mudindhadhaa?', english: 'Have you had your meal?', literalNote: 'Use "had your meal" instead of "completed eating".', tip: 'Classic caring friend question — instant brownie points!' },
  { id: 'dl8', category: 'daily_life', tamil: 'நாம் இன்று விளையாடலாமா?', tanglish: 'Naam indru vilaiyaadalaamaa?', english: 'Shall we play together today?', literalNote: '"Shall we...?" is a cheerful way to suggest plans.', tip: 'Works for cricket, chess, or word games!' },
  { id: 'dl9', category: 'daily_life', tamil: 'எனக்கு மிகவும் பசிக்கிறது.', tanglish: 'Enakku migavum pasikkiradhu.', english: 'I am really hungry.', literalNote: 'Say "I am hungry" — NOT "I have hungry".', tip: 'Remember: "hungry" is a feeling, not a bag you carry!' },
  { id: 'dl10', category: 'daily_life', tamil: 'அதை நான் சரி செய்துவிடுகிறேன்.', tanglish: 'Adhai naan sari seydhuvidugiren.', english: 'I will take care of it.', literalNote: 'Short confident phrase for helping out.', tip: 'Sounds super responsible at home and school!' },

  // 3. School & College (10)
  { id: 'sc1', category: 'school_college', tamil: 'நான் உள்ளே வரலாமா?', tanglish: 'Naan ulle varalaamaa?', english: 'May I come in, please?', literalNote: 'Use "May I" for polite classroom permission.', tip: 'Classic golden ticket at the classroom door!' },
  { id: 'sc2', category: 'school_college', tamil: 'எனக்கு ஒரு சந்தேகம் உள்ளது.', tanglish: 'Enakku oru sandhegam ulladhu.', english: 'I have a quick question.', literalNote: 'In global English, say "question" instead of "doubt".', tip: 'Teachers LOVE curious students who ask questions.' },
  { id: 'sc3', category: 'school_college', tamil: 'நான் என் குறிப்பை எடுத்துக்கொள்கிறேன்.', tanglish: 'Naan en kurippai eduthukkolgiren.', english: 'Let me write that down in my notes.', literalNote: '"Write down" means note carefully.', tip: 'Your brain says thank you when you take notes!' },
  { id: 'sc4', category: 'school_college', tamil: 'நீங்கள் கரும்பலகையில் எழுதுவீர்களா?', tanglish: 'Neengal karumpalagaiyil ezhudhuveergalaa?', english: 'Could you write that word on the board?', literalNote: 'Great way to check spelling in class.', tip: 'No guessing spellings anymore!' },
  { id: 'sc5', category: 'school_college', tamil: 'நான் என் வீட்டுப்பாடத்தை முடித்துவிட்டேன்.', tanglish: 'Naan en veettuppaadathai mudithuvitten.', english: 'I have finished my homework.', literalNote: 'Use "have finished" for something just completed.', tip: 'Say it proudly like a superhero!' },
  { id: 'sc6', category: 'school_college', tamil: 'உங்கள் பேனாவை ஒரு நிமிடம் வாங்கலாமா?', tanglish: 'Ungal penaavai oru nimidam vaangalaamaa?', english: 'Could I borrow your pen for a minute?', literalNote: 'You "borrow" from someone; they "lend" to you.', tip: 'And definitely give it back — pen thieves are legendary!' },
  { id: 'sc7', category: 'school_college', tamil: 'இதன் அர்த்தம் என்ன?', tanglish: 'Idhan artham enna?', english: 'What does this word mean?', literalNote: 'Put "does" in the question — no "is" needed.', tip: 'Ask this whenever a new word pops up!' },
  { id: 'sc8', category: 'school_college', tamil: 'நாம் சேர்ந்து படிக்கலாமா?', tanglish: 'Naam serndhu padikkalaamaa?', english: 'Would you like to study together?', literalNote: 'Warm and friendly teamwork invite.', tip: 'Two brains beat one — especially before exams!' },
  { id: 'sc9', category: 'school_college', tamil: 'தேர்வு எப்போது தொடங்குகிறது?', tanglish: 'Thervu eppodhu thodangugiradhu?', english: 'When does the exam start?', literalNote: 'Use "When does..." for schedules and dates.', tip: 'Always better to know early than the night before!' },
  { id: 'sc10', category: 'school_college', tamil: 'இன்று நான் புதிய விஷயங்களைக் கற்றுக்கொண்டேன்.', tanglish: 'Indru naan pudhiya vishayangalai katrukkonden.', english: 'I learned something new today.', literalNote: 'Simple past tense: "learned".', tip: 'Tiny daily wins build giant confidence!' },

  // 4. Interviews (10)
  { id: 'in1', category: 'interviews', tamil: 'என்னைப் பற்றிச் சுருக்கமாகச் சொல்கிறேன்.', tanglish: 'Ennaip pattri surukkamaaga solgiren.', english: 'Let me briefly introduce myself.', literalNote: 'Beats the stiff "Myself Raju..." opening!', tip: 'Never say "Myself" + name — say "I am..." or "My name is..."!' },
  { id: 'in2', category: 'interviews', tamil: 'என் பலம் குழுவாகச் செயல்படுவது.', tanglish: 'En balam kuzhuvaaga seyalpaduvadhu.', english: 'My strength is working well in a team.', literalNote: 'Clear noun + "-ing" action phrase.', tip: 'Add one short real example to shine bright!' },
  { id: 'in3', category: 'interviews', tamil: 'எனக்குப் புதிய திறன்களைக் கற்கப் பிடிக்கும்.', tanglish: 'Enakku pudhiya thirangalai karka pidikkum.', english: 'I enjoy learning new skills.', literalNote: 'After "enjoy", always use verb + "-ing".', tip: 'Shows you are curious and eager to grow!' },
  { id: 'in4', category: 'interviews', tamil: 'அந்தக் கேள்விக்கு நன்றி, யோசித்துச் சொல்கிறேன்.', tanglish: 'Andha kelvikku nandri, yosithu solgiren.', english: 'Thank you for that question. Let me think for a moment.', literalNote: 'Buys you 3 calm seconds to form a great sentence.', tip: 'Way better than saying "ummm..." like a microwave!' },
  { id: 'in5', category: 'interviews', tamil: 'நான் தவறுகளிலிருந்து கற்றுக்கொள்கிறேன்.', tanglish: 'Naan thavarugalilirundhu katrukkolgiren.', english: 'I always try to learn from my mistakes.', literalNote: 'Honest and growth-focused wording.', tip: 'Everyone makes mistakes — pros upgrade from them!' },
  { id: 'in6', category: 'interviews', tamil: 'என் இலக்கு தன்னம்பிக்கையுடன் பேசுவது.', tanglish: 'En ilakku thannambikkaiyudan pesuvadhu.', english: 'My goal is to speak with confidence.', literalNote: 'Clean infinitive phrase: "to speak with...".', tip: 'Look up, breathe deep, and let your voice flow.' },
  { id: 'in7', category: 'interviews', tamil: 'நான் நேரத்தைச் சரியாகப் பின்பற்றுவேன்.', tanglish: 'Naan nerathai sariyaaga pinpattruven.', english: 'I always try to be punctual.', literalNote: '"Punctual" is one sharp word for "always on time".', tip: 'One shiny vocabulary word makes interviewers smile!' },
  { id: 'in8', category: 'interviews', tamil: 'இந்த வாய்ப்புக்கு மிகவும் நன்றி.', tanglish: 'Indha vaaippukku migavum nandri.', english: 'Thank you very much for this opportunity.', literalNote: 'Classic polite closing line for any interview.', tip: 'End with a calm smile — leave a great memory!' },
  { id: 'in9', category: 'interviews', tamil: 'நான் அதை இன்னும் எளிமையாக விளக்குகிறேன்.', tanglish: 'Naan adhai innum elimaiyaaga vilakkugiren.', english: 'Let me explain that more simply.', literalNote: 'Use "simply" to show you are adjusting for clarity.', tip: 'Super helpful if the interviewer looks puzzled.' },
  { id: 'in10', category: 'interviews', tamil: 'நான் சவால்களைத் தைரியமாக எதிர்கொள்வேன்.', tanglish: 'Naan savaalgalai dhairiyamaaga edhirkolven.', english: 'I face challenges with a positive attitude.', literalNote: 'Positive wording turns problems into stories.', tip: 'Imagine wearing an invisible cape!' },

  // 5. Shop & Travel (10)
  { id: 'st1', category: 'shopping_travel', tamil: 'இதன் விலை எவ்வளவு?', tanglish: 'Idhan vilai evvalavu?', english: 'How much does this cost?', literalNote: 'Use "does" + "cost" for any single item.', tip: 'Works at grocery stalls, bookshops, and fairs!' },
  { id: 'st2', category: 'shopping_travel', tamil: 'இந்தப் பேருந்து மார்க்கெட்டுக்குப் போகுமா?', tanglish: 'Indha perundhu market-ukku pogumaa?', english: 'Does this bus go to the market?', literalNote: 'Start with "Does this..." for yes/no questions.', tip: 'Double-check so you don’t go on a surprise adventure!' },
  { id: 'st3', category: 'shopping_travel', tamil: 'எனக்கு ஒரு துணிப் பை கிடைக்குமா?', tanglish: 'Enakku oru thuni pai kidaikkumaa?', english: 'Could I have a cloth bag, please?', literalNote: 'Polite request that also helps the planet!', tip: 'Earth gives you a virtual high-five!' },
  { id: 'st4', category: 'shopping_travel', tamil: 'மொத்தத் தொகை எவ்வளவு?', tanglish: 'Motha thogai evvalavu?', english: 'What is the total amount?', literalNote: 'Clear phrase at any billing counter.', tip: 'Ready your change or UPI like a pro!' },
  { id: 'st5', category: 'shopping_travel', tamil: 'ரயில் நிலையம் எங்கே இருக்கிறது?', tanglish: 'Rayil nilaiyam enge irukkiradhu?', english: 'Where is the railway station?', literalNote: 'Put "Where is" right at the front.', tip: 'Add "Excuse me," first to stop someone politely!' },
  { id: 'st6', category: 'shopping_travel', tamil: 'கொஞ்சம் கம்மி செய்ய முடியுமா?', tanglish: 'Konjam kammi seyya mudiyumaa?', english: 'Could you give me a small discount?', literalNote: 'Polite way to bargain without sounding rude.', tip: 'A big friendly smile gets the best discount!' },
  { id: 'st7', category: 'shopping_travel', tamil: 'இந்த இடம் காலியாக உள்ளதா?', tanglish: 'Indha idam kaaliyaaga ulladhaa?', english: 'Is this seat taken?', literalNote: 'Natural English phrase in buses, trains, or cafes.', tip: 'If they say "No, go ahead!" — it is yours!' },
  { id: 'st8', category: 'shopping_travel', tamil: 'எனக்கு ஒரு ஜன்னல் சீட் வேண்டும்.', tanglish: 'Enakku oru jannal seat vendum.', english: 'I would prefer a window seat, please.', literalNote: '"I would prefer" sounds super polite and mature.', tip: 'Best spot for cool breeze and daydreaming!' },
  { id: 'st9', category: 'shopping_travel', tamil: 'என் நிறுத்தம் வரும்போது சொல்லுங்கள்.', tanglish: 'En nirutham varumbodhu sollungal.', english: 'Please let me know when my stop arrives.', literalNote: '"Let me know" is super handy everyday English.', tip: 'Saves you from riding two towns past home!' },
  { id: 'st10', category: 'shopping_travel', tamil: 'மீதிச் சில்லறை சரியாக இருக்கிறது, நன்றி.', tanglish: 'Meedhi sillarai sariyaaga irukkiradhu, nandri.', english: 'The change is correct, thank you.', literalNote: 'Short and courteous checkout line.', tip: 'Counting politely shows smart confidence!' },

  // 6. Feelings & Polite (10)
  { id: 'fp1', category: 'feelings_polite', tamil: 'மன்னிக்கவும், எனக்குப் பாதை தெரியவில்லை.', tanglish: 'Mannikkavum, enakku paadhai theriyavillai.', english: 'Excuse me, I am a little lost.', literalNote: 'Use "Excuse me" to get attention politely.', tip: 'People love helping polite travelers!' },
  { id: 'fp2', category: 'feelings_polite', tamil: 'உங்கள் உதவிக்கு மிகவும் நன்றி.', tanglish: 'Ungal udhavikku migavum nandri.', english: 'Thank you so much for your help.', literalNote: 'Shows genuine gratitude.', tip: 'Stronger than a quick "tx" or nod!' },
  { id: 'fp3', category: 'feelings_polite', tamil: 'பரவாயில்லை, சின்னத் தவறுதான்.', tanglish: 'Paravaayillai, sinna thavarudhaan.', english: 'No worries, it happens to everyone.', literalNote: 'Warm, calming reply when a friend slips up.', tip: 'Kindness is the best accent in the world!' },
  { id: 'fp4', category: 'feelings_polite', tamil: 'இன்று நான் மிகவும் மகிழ்ச்சியாக இருக்கிறேன்.', tanglish: 'Indru naan migavum magizhchiyaaga irukkiren.', english: 'I am feeling really happy today.', literalNote: 'Express moods clearly with "I am feeling..."', tip: 'Spread that happy energy around like confetti!' },
  { id: 'fp5', category: 'feelings_polite', tamil: 'நான் கொஞ்சம் பதட்டமாக இருக்கிறேன்.', tanglish: 'Naan konjam padhattamaaga irukkiren.', english: 'I am feeling a bit nervous.', literalNote: '"A bit" softens the feeling nicely.', tip: 'Saying it aloud shrinks nervousness in half!' },
  { id: 'fp6', category: 'feelings_polite', tamil: 'நீங்கள் மிக நன்றாகச் செய்தீர்கள்!', tanglish: 'Neengal miga nandraaga seydheergal!', english: 'You did a fantastic job!', literalNote: 'Cheerful compliment for friends or classmates.', tip: 'Try shouting it after a buddy finishes speaking!' },
  { id: 'fp7', category: 'feelings_polite', tamil: 'கொஞ்சம் வழி விட முடியுமா?', tanglish: 'Konjam vazhi vida mudiyumaa?', english: 'Excuse me, may I get past?', literalNote: 'Super polite way to move through a crowd.', tip: 'Better than squeezing past silently like a ninja!' },
  { id: 'fp8', category: 'feelings_polite', tamil: 'நான் தயாராக இருக்கிறேன்.', tanglish: 'Naan thayaaraaga irukkiren.', english: 'I am ready to begin.', literalNote: 'Short, bright, confident phrase.', tip: 'Say it before every interview or game!' },
  { id: 'fp9', category: 'feelings_polite', tamil: 'உங்களால் முடியும், முயற்சி செய்யுங்கள்!', tanglish: 'Ungalaal mudiyum, muyarchi seyyungal!', english: 'You can do it — give it a try!', literalNote: 'Encouraging phrase for friends and yourself.', tip: 'Look in the mirror and say it once a day!' },
  { id: 'fp10', category: 'feelings_polite', tamil: 'பொறுமையாகக் கேட்டதற்கு நன்றி.', tanglish: 'Porumaiyaaga kettadharku nandri.', english: 'Thank you for listening patiently.', literalNote: 'Polite phrase for teachers, elders, and interviewers.', tip: 'Instant gold star for awesome manners!' },
];

export interface TamilQuizQuestion {
  entry: TamilEnglishEntry;
  options: string[];
}

export function buildTamilQuiz(category: TamilCategoryId | 'all' = 'all', count = 5): TamilQuizQuestion[] {
  const pool =
    category === 'all'
      ? TAMIL_ENGLISH_ENTRIES
      : TAMIL_ENGLISH_ENTRIES.filter((e) => e.category === category);
  const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(count, pool.length));
  return shuffled.map((entry) => {
    const distractors = TAMIL_ENGLISH_ENTRIES.filter((e) => e.id !== entry.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((e) => e.english);
    const options = [entry.english, ...distractors].sort(() => Math.random() - 0.5);
    return { entry, options };
  });
}

export function scoreSpokenMatch(targetEnglish: string, spoken: string): number {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 1);
  const targetWords = clean(targetEnglish);
  const spokenSet = new Set(clean(spoken));
  if (targetWords.length === 0) return 0;
  let hits = 0;
  for (const w of targetWords) {
    if (spokenSet.has(w)) hits++;
  }
  return Math.round((hits / targetWords.length) * 100);
}
