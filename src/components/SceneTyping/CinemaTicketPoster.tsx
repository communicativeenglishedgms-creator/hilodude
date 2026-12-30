import { useMemo } from 'react';

export type CinemaMode = 'fill_blanks' | 'full_hints' | 'listen_type';

export const CINEMA_MODE_OPTIONS: Array<{
  id: CinemaMode;
  label: string;
  shortDesc: string;
  multiplier: 1 | 1.5 | 2;
  apiMode: 'fill_blanks' | 'full_hints' | 'listen_type';
}> = [
  { id: 'fill_blanks', label: 'Fill the Blanks', shortDesc: 'Missing words only · XP ×1', multiplier: 1, apiMode: 'fill_blanks' },
  { id: 'full_hints', label: 'Full Line with Hints', shortDesc: 'First letter & length · XP ×1.5', multiplier: 1.5, apiMode: 'full_hints' },
  { id: 'listen_type', label: 'Listen and Type', shortDesc: 'Audio only · XP ×2', multiplier: 2, apiMode: 'listen_type' },
];

export function normalizeCinemaMode(raw?: string | null): CinemaMode {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'listen_type' || val === 'listen' || val === 'challenge' || val === 'expert') return 'listen_type';
  if (val === 'full_hints' || val === 'hints' || val === 'full_line') return 'full_hints';
  return 'fill_blanks';
}

export function cinemaModeToApiMode(m: CinemaMode): 'fill_blanks' | 'full_hints' | 'listen_type' {
  return m;
}

const SAVED_WORDS_KEY = 'hilodude_saved_cinema_words_v1';

export interface SavedCinemaWord {
  word: string;
  meaning: string;
  tamil: string;
  sceneTitle: string;
  savedAt: string;
}

export function loadSavedCinemaWords(): SavedCinemaWord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_WORDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCinemaWord(entry: SavedCinemaWord): SavedCinemaWord[] {
  const existing = loadSavedCinemaWords();
  const key = entry.word.trim().toLowerCase();
  if (!key) return existing;
  const next = [entry, ...existing.filter((w) => w.word.toLowerCase() !== key)].slice(0, 120);
  try {
    window.localStorage.setItem(SAVED_WORDS_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

/** Compact built-in everyday vocabulary help (zero AI calls). */
const COMMON_WORD_HELP: Record<string, { meaning: string; ta: string }> = {
  hello: { meaning: 'A friendly greeting.', ta: 'வணக்கம்' },
  friend: { meaning: 'Someone you like and trust.', ta: 'நண்பர்' },
  friends: { meaning: 'People you like and trust.', ta: 'நண்பர்கள்' },
  sorry: { meaning: 'Said to apologize or show care.', ta: 'மன்னிக்கவும்' },
  please: { meaning: 'Used to ask politely.', ta: 'தயவுசெய்து' },
  thank: { meaning: 'Show gratitude to someone.', ta: 'நன்றி சொல்' },
  thanks: { meaning: 'Kind words for gratitude.', ta: 'நன்றி' },
  always: { meaning: 'At all times; forever.', ta: 'எப்போதும்' },
  never: { meaning: 'At no time; not ever.', ta: 'ஒருபோதும் இல்லை' },
  brave: { meaning: 'Not afraid to face hard things.', ta: 'தைரியமான' },
  believe: { meaning: 'Feel sure something is true.', ta: 'நம்பு' },
  dream: { meaning: 'A hope or goal for the future.', ta: 'கனவு' },
  home: { meaning: 'The place where you live safely.', ta: 'வீடு' },
  family: { meaning: 'The people who love and raise you.', ta: 'குடும்பம்' },
  promise: { meaning: 'Saying you will truly do something.', ta: 'வாக்குறுதி' },
  remember: { meaning: 'Keep something in your mind.', ta: 'நினைவில் கொள்' },
  forget: { meaning: 'Stop remembering something.', ta: 'மறந்துவிடு' },
  listen: { meaning: 'Pay attention with your ears.', ta: 'கவனித்து கேள்' },
  look: { meaning: 'Turn your eyes to see something.', ta: 'பார்' },
  wait: { meaning: 'Stay until something happens.', ta: 'காத்திரு' },
  come: { meaning: 'Move closer to this place.', ta: 'வா' },
  leave: { meaning: 'Go away from a place.', ta: 'புறப்படு' },
  stay: { meaning: 'Remain in the same place.', ta: 'தங்கு' },
  help: { meaning: 'Make something easier for someone.', ta: 'உதவி' },
  together: { meaning: 'With each other; as a team.', ta: 'சேர்ந்து' },
  alone: { meaning: 'Without anyone else nearby.', ta: 'தனியாக' },
  afraid: { meaning: 'Feeling fear or worry.', ta: 'பயமாக' },
  scared: { meaning: 'Feeling sudden fear.', ta: 'பயந்த' },
  happy: { meaning: 'Feeling joy and gladness.', ta: 'மகிழ்ச்சி' },
  proud: { meaning: 'Feeling good about something done well.', ta: 'பெருமை' },
  strong: { meaning: 'Having great power or courage.', ta: 'வலிமையான' },
  ready: { meaning: 'Prepared to start now.', ta: 'தயார்' },
  secret: { meaning: 'Something kept hidden from others.', ta: 'ரகசியம்' },
  truth: { meaning: 'What really happened; real facts.', ta: 'உண்மை' },
  world: { meaning: 'The Earth and everyone in it.', ta: 'உலகம்' },
  story: { meaning: 'An account of events or adventure.', ta: 'கதை' },
  magic: { meaning: 'Wonderful power beyond normal life.', ta: 'மாயாஜாலம்' },
  smile: { meaning: 'A happy curve on your face.', ta: 'புன்னகை' },
  voice: { meaning: 'The sound when you speak or sing.', ta: 'குரல்' },
  heart: { meaning: 'The center of feelings and love.', ta: 'இதயம்' },
  time: { meaning: 'Moments, hours, and days passing.', ta: 'நேரம்' },
  today: { meaning: 'This present day.', ta: 'இன்று' },
  tomorrow: { meaning: 'The day after today.', ta: 'நாளை' },
  morning: { meaning: 'Early part of the day.', ta: 'காலை' },
  night: { meaning: 'Dark time after sunset.', ta: 'இரவு' },
  school: { meaning: 'A place where students learn.', ta: 'பள்ளி' },
  teacher: { meaning: 'A person who helps you learn.', ta: 'ஆசிரியர்' },
  student: { meaning: 'A person who is studying.', ta: 'மாணவர்' },
  question: { meaning: 'Something you ask to know more.', ta: 'கேள்வி' },
  answer: { meaning: 'A reply to a question.', ta: 'பதில்' },
  chance: { meaning: 'An opportunity to try.', ta: 'வாய்ப்பு' },
  plan: { meaning: 'A clear idea of what to do.', ta: 'திட்டம்' },
  careful: { meaning: 'Paying close attention to stay safe.', ta: 'கவனமாக' },
  quiet: { meaning: 'Making very little sound.', ta: 'அமைதியான' },
  quick: { meaning: 'Moving or happening fast.', ta: 'வேகமான' },
  fast: { meaning: 'With great speed.', ta: 'வேகம்' },
  slow: { meaning: 'Taking more time; not fast.', ta: 'மெதுவாக' },
  find: { meaning: 'Discover something that was lost.', ta: 'கண்டுபிடி' },
  know: { meaning: 'Have information in your mind.', ta: 'தெரியும்' },
  think: { meaning: 'Use your mind to form ideas.', ta: 'யோசி' },
  want: { meaning: 'Wish to have or do something.', ta: 'வேண்டும்' },
  need: { meaning: 'Must have because it is important.', ta: 'தேவை' },
  love: { meaning: 'Deep warmth and care for someone.', ta: 'அன்பு' },
  like: { meaning: 'Enjoy or feel happy about.', ta: 'பிடிக்கும்' },
  change: { meaning: 'Become or make different.', ta: 'மாற்றம்' },
  start: { meaning: 'Begin doing something.', ta: 'தொடங்கு' },
  finish: { meaning: 'Reach the end of something.', ta: 'முடி' },
  open: { meaning: 'Not closed; allow inside.', ta: 'திற' },
  close: { meaning: 'Shut something or come near.', ta: 'மூடு' },
  walk: { meaning: 'Move forward step by step.', ta: 'நட' },
  stop: { meaning: 'End moving or speaking.', ta: 'நிறுத்து' },
  watch: { meaning: 'Look closely at something moving.', ta: 'பார்' },
  play: { meaning: 'Have fun or act in a game/scene.', ta: 'விளையாடு' },
  work: { meaning: 'Do a job or put in effort.', ta: 'வேலை' },
  learn: { meaning: 'Gain new skill or knowledge.', ta: 'கற்றுக்கொள்' },
  speak: { meaning: 'Say words with your voice.', ta: 'பேசு' },
  write: { meaning: 'Put words onto paper or screen.', ta: 'எழுது' },
  read: { meaning: 'Look at words and understand them.', ta: 'படி' },
  destiny: { meaning: 'What is meant to happen in life.', ta: 'விதி' },
  master: { meaning: 'A very skilled teacher or expert.', ta: 'குரு / வல்லுநர்' },
  warrior: { meaning: 'A brave fighter or hero.', ta: 'வீரன்' },
  peace: { meaning: 'Calm with no fighting or worry.', ta: 'அமைதி' },
  power: { meaning: 'Great strength or ability.', ta: 'சக்தி' },
  choice: { meaning: 'Picking one option from others.', ta: 'தேர்வு' },
  believe_in: { meaning: 'Trust someone’s ability.', ta: 'நம்பிக்கை வை' },
  try: { meaning: 'Make an effort to do something.', ta: 'முயற்சி செய்' },
  tried: { meaning: 'Made an effort in the past.', ta: 'முயற்சி செய்தேன்' },
  trying: { meaning: 'Working hard to do something now.', ta: 'முயற்சிக்கிறேன்' },
  fail: { meaning: 'Not succeed this time.', ta: 'தோல்வியடை' },
  win: { meaning: 'Come first or succeed.', ta: 'வெற்றி பெறு' },
  hero: { meaning: 'A brave person who helps others.', ta: 'கதாநாயகன் / வீரன்' },
  legend: { meaning: 'A famous old story or hero.', ta: 'புராணம் / சாதனையாளர்' },
  real: { meaning: 'True and not pretend.', ta: 'உண்மையான' },
  true: { meaning: 'Right and based on fact.', ta: 'சரி / உண்மை' },
  wrong: { meaning: 'Not right; a mistake.', ta: 'தவறு' },
  right: { meaning: 'Correct or fair.', ta: 'சரி' },
  maybe: { meaning: 'Perhaps; possibly.', ta: 'இருக்கலாம்' },
  probably: { meaning: 'Very likely to happen.', ta: 'அநேகமாக' },
  really: { meaning: 'Truly or very much.', ta: 'உண்மையாக / மிகவும்' },
  actually: { meaning: 'In fact; truly.', ta: 'உண்மையில்' },
  course: { meaning: 'Of course means certainly.', ta: 'நிச்சயமாக' },
  already: { meaning: 'Happened before now.', ta: 'ஏற்கனவே' },
  almost: { meaning: 'Very close to happening.', ta: 'கிட்டத்தட்ட' },
  enough: { meaning: 'As much as you need.', ta: 'போதும்' },
  still: { meaning: 'Continuing even now.', ta: 'இன்னும்' },
  just: { meaning: 'Only, or a moment ago.', ta: 'வெறும் / இப்போதுதான்' },
  because: { meaning: 'For the reason that.', ta: 'ஏனென்றால்' },
  though: { meaning: 'Even if; however.', ta: 'இருந்தாலும்' },
  through: { meaning: 'In one side and out the other.', ta: 'வழியாக' },
  before: { meaning: 'Earlier than a time.', ta: 'முன்பு' },
  after: { meaning: 'Later than a time.', ta: 'பிறகு' },
  again: { meaning: 'One more time.', ta: 'மீண்டும்' },
  away: { meaning: 'To another place; far.', ta: 'தூரமாக' },
  back: { meaning: 'Return to the same place.', ta: 'திரும்பு' },
  down: { meaning: 'Toward the ground or lower.', ta: 'கீழே' },
  around: { meaning: 'All sides or nearby.', ta: 'சுற்றி' },
  everything: { meaning: 'All things.', ta: 'எல்லாம்' },
  everyone: { meaning: 'All people.', ta: 'எல்லோரும்' },
  everybody: { meaning: 'Every single person.', ta: 'அனைவரும்' },
  someone: { meaning: 'An unknown or unnamed person.', ta: 'யாரோ' },
  something: { meaning: 'A thing not named yet.', ta: 'ஏதோ ஒன்று' },
  nothing: { meaning: 'Not any thing at all.', ta: 'ஒன்றுமில்லை' },
  anything: { meaning: 'Any single thing.', ta: 'எதுவும்' },
  place: { meaning: 'A spot, room, or area.', ta: 'இடம்' },
  thing: { meaning: 'An object, act, or idea.', ta: 'விஷயம் / பொருள்' },
  things: { meaning: 'Items or situations.', ta: 'விஷயங்கள்' },
  way: { meaning: 'A path or method.', ta: 'வழி' },
  life: { meaning: 'Time alive and experiences.', ta: 'வாழ்க்கை' },
  mind: { meaning: 'Your thoughts and memory.', ta: 'மனம்' },
  feel: { meaning: 'Sense an emotion or touch.', ta: 'உணர்' },
  feeling: { meaning: 'An emotion like joy or sadness.', ta: 'உணர்வு' },
  excuse: { meaning: 'A polite word or reason.', ta: 'மன்னிக்கவும் / காரணம்' },
  trust: { meaning: 'Believe someone is honest and safe.', ta: 'நம்பிக்கை' },
  protect: { meaning: 'Keep someone safe from harm.', ta: 'பாதுகா' },
  save: { meaning: 'Rescue or keep safe for later.', ta: 'காப்பாற்று / சேமி' },
  danger: { meaning: 'Chance of harm or trouble.', ta: 'ஆபத்து' },
  trouble: { meaning: 'A problem or hard situation.', ta: 'பிரச்சனை' },
  mistake: { meaning: 'Something done wrong by accident.', ta: 'தவறு' },
  reason: { meaning: 'Why something happens.', ta: 'காரணம்' },
  special: { meaning: 'Better or different from usual.', ta: 'சிறப்பு' },
  perfect: { meaning: 'With no mistakes at all.', ta: 'சரியான / மிகச்சிறந்த' },
  amazing: { meaning: 'Wonderful and surprising.', ta: 'அற்புதம்' },
  awesome: { meaning: 'Really great and impressive.', ta: 'அருமை' },
  wonderful: { meaning: 'Very good and joyful.', ta: 'அற்புதமான' },
  beautiful: { meaning: 'Very nice to look at or hear.', ta: 'அழகான' },
  crazy: { meaning: 'Wild, silly, or surprising.', ta: 'பைத்தியக்காரத்தனம் / ஆச்சரியம்' },
  funny: { meaning: 'Makes you laugh or smile.', ta: 'நகைச்சுவை' },
  strange: { meaning: 'Unusual or hard to explain.', ta: 'விசித்திரமான' },
  different: { meaning: 'Not the same.', ta: 'வேறுபட்ட' },
  same: { meaning: 'Exactly alike.', ta: 'அதே' },
  better: { meaning: 'More good than before.', ta: 'சிறந்தது' },
  best: { meaning: 'The very highest quality.', ta: 'மிகச்சிறந்தது' },
  first: { meaning: 'Before all others.', ta: 'முதல்' },
  last: { meaning: 'At the very end.', ta: 'கடைசி' },
  next: { meaning: 'Coming right after.', ta: 'அடுத்து' },
  only: { meaning: 'Just one; nothing else.', ta: 'மட்டும்' },
  every: { meaning: 'Each one without skipping.', ta: 'ஒவ்வொரு' },
  little: { meaning: 'Small in size or amount.', ta: 'சிறிய / கொஞ்சம்' },
  great: { meaning: 'Very good or very big.', ta: 'சிறப்பான / பெரிய' },
  important: { meaning: 'Matters a great deal.', ta: 'முக்கியமான' },
  possible: { meaning: 'Can happen or be done.', ta: 'சாத்தியம்' },
  impossible: { meaning: 'Cannot happen at all.', ta: 'சாத்தியமில்லை' },
  understand: { meaning: 'Know what something means.', ta: 'புரிந்துகொள்' },
  explain: { meaning: 'Make something clear to others.', ta: 'விளக்கு' },
  show: { meaning: 'Let someone see something.', ta: 'காட்டு' },
  tell: { meaning: 'Share information with words.', ta: 'சொல்' },
  told: { meaning: 'Shared information earlier.', ta: 'சொன்னேன்' },
  said: { meaning: 'Spoke in the past.', ta: 'சொன்னார் / சொன்னேன்' },
  mean: { meaning: 'Have a meaning; or be unkind.', ta: 'அர்த்தம்' },
  meant: { meaning: 'Intended or had a meaning.', ta: 'அர்த்தப்படுத்தினேன்' },
  call: { meaning: 'Phone someone or shout a name.', ta: 'அழை' },
  called: { meaning: 'Named or phoned earlier.', ta: 'அழைத்தேன்' },
  ask: { meaning: 'Request an answer or favor.', ta: 'கேள்' },
  asked: { meaning: 'Requested earlier.', ta: 'கேட்டேன்' },
  talk: { meaning: 'Speak with someone.', ta: 'பேசு' },
  talking: { meaning: 'Speaking right now.', ta: 'பேசிக்கொண்டிருக்கிறேன்' },
  give: { meaning: 'Hand something to someone.', ta: 'கொடு' },
  take: { meaning: 'Pick up or carry with you.', ta: 'எடு' },
  make: { meaning: 'Build or create something.', ta: 'செய் / உருவாக்கு' },
  made: { meaning: 'Created in the past.', ta: 'உருவாக்கினேன்' },
  keep: { meaning: 'Hold onto; continue doing.', ta: 'வைத்திரு' },
  hold: { meaning: 'Carry firmly in your hands.', ta: 'பிடி' },
  bring: { meaning: 'Carry something here.', ta: 'கொண்டு வா' },
  move: { meaning: 'Change place or position.', ta: 'நகர்' },
  run: { meaning: 'Move fast on your feet.', ta: 'ஓடு' },
  turn: { meaning: 'Change direction or rotate.', ta: 'திருப்பு' },
  fall: { meaning: 'Drop down to the ground.', ta: 'விழு' },
  stand: { meaning: 'Stay upright on your feet.', ta: 'நில்' },
  sit: { meaning: 'Rest on a chair or floor.', ta: 'உட்கார்' },
  sleep: { meaning: 'Rest with closed eyes at night.', ta: 'தூங்கு' },
  eat: { meaning: 'Put food in your mouth.', ta: 'சாப்பிடு' },
  drink: { meaning: 'Swallow water or juice.', ta: 'குடி' },
  live: { meaning: 'Be alive; stay in a home.', ta: 'வாழ்' },
  happen: { meaning: 'Take place or occur.', ta: 'நடக்கும்' },
  happened: { meaning: 'Took place earlier.', ta: 'நடந்தது' },
  guess: { meaning: 'Think of an answer without being sure.', ta: 'ஊகி' },
  worry: { meaning: 'Feel uneasy about a problem.', ta: 'கவலைப்படு' },
  hope: { meaning: 'Wish warmly for something good.', ta: 'நம்பிக்கை' },
  wish: { meaning: 'Want something strongly.', ta: 'ஆசை' },
  miss: { meaning: 'Feel sad someone is away; fail to catch.', ta: 'தவறவிடு / ஏக்கம்' },
  meet: { meaning: 'Come together with someone.', ta: 'சந்தி' },
  hear: { meaning: 'Notice sound with your ears.', ta: 'கேள்' },
  heard: { meaning: 'Noticed a sound earlier.', ta: 'கேட்டேன்' },
  see: { meaning: 'Notice with your eyes.', ta: 'பார்' },
  saw: { meaning: 'Saw something earlier.', ta: 'பார்த்தேன்' },
  seen: { meaning: 'Already looked at before.', ta: 'பார்த்தது' },
  done: { meaning: 'Finished completely.', ta: 'முடிந்தது' },
  gone: { meaning: 'Left already; no longer here.', ta: 'போய்விட்டது' },
  found: { meaning: 'Discovered earlier.', ta: 'கண்டுபிடித்தேன்' },
  lost: { meaning: 'Cannot find the way or item.', ta: 'தொலைந்தது' },
  toy: { meaning: 'An object children play with.', ta: 'பொம்மை' },
  toys: { meaning: 'Objects children play with.', ta: 'பொம்மைகள்' },
  buddy: { meaning: 'A close friend.', ta: 'நண்பன்' },
  partner: { meaning: 'Someone who works with you.', ta: 'கூட்டாளி' },
  sheriff: { meaning: 'A town law officer in Westerns.', ta: 'காவல் அதிகாரி' },
  stranger: { meaning: 'A person you have never met.', ta: 'அந்நியன்' },
  name: { meaning: 'What a person or thing is called.', ta: 'பெயர்' },
  water: { meaning: 'Clear liquid we drink.', ta: 'தண்ணீர்' },
  town: { meaning: 'A small city or village.', ta: 'நகரம்' },
  road: { meaning: 'A path for cars and walking.', ta: 'சாலை' },
  door: { meaning: 'What opens to enter a room.', ta: 'கதவு' },
  room: { meaning: 'A space inside a building.', ta: 'அறை' },
  hand: { meaning: 'End of your arm with fingers.', ta: 'கை' },
  hands: { meaning: 'Both ends of your arms.', ta: 'கைகள்' },
  eyes: { meaning: 'Organs you use to see.', ta: 'கண்கள்' },
  head: { meaning: 'Top part of your body.', ta: 'தலை' },
  face: { meaning: 'Front of your head.', ta: 'முகம்' },
  word: { meaning: 'A spoken or written unit of language.', ta: 'சொல்' },
  words: { meaning: 'Spoken or written language.', ta: 'சொற்கள்' },
  idea: { meaning: 'A thought or plan in your mind.', ta: 'யோசனை' },
  luck: { meaning: 'Good chance helping you.', ta: 'அதிர்ஷ்டம்' },
  kind: { meaning: 'Friendly and caring; or a type.', ta: 'அன்பான / வகை' },
  cool: { meaning: 'Calm, good, or slightly cold.', ta: 'அருமை / குளிர்ச்சி' },
  welcome: { meaning: 'A warm greeting when arriving.', ta: 'வரவேற்கிறோம்' },
  goodbye: { meaning: 'Words when parting.', ta: 'பிரியாவிடை' },
  bye: { meaning: 'Short friendly goodbye.', ta: 'போய் வருகிறேன்' },
};

export function lookupCinemaWord(
  rawWord: string,
  lineTamil?: string
): { word: string; meaning: string; tamil: string } {
  const clean = rawWord.replace(/[^a-zA-Z0-9'-]/g, '').trim();
  const key = clean.toLowerCase().replace(/^'+|'+$/g, '');
  const found = COMMON_WORD_HELP[key];
  if (found) {
    return { word: clean, meaning: found.meaning, tamil: found.ta };
  }
  const fallbackMeaning =
    clean.length <= 3
      ? 'A short linking word used in this line.'
      : 'Listen to how the actor says this word in the sentence.';
  return {
    word: clean,
    meaning: fallbackMeaning,
    tamil: lineTamil ? `வரி: ${lineTamil}` : 'அந்த வரியைக் கேட்டுப் புரிந்து கொள்ளுங்கள்',
  };
}

function getWorldKeyFromGenre(genre: string): string {
  const g = String(genre || '').trim().toLowerCase();
  if (g.includes('horror')) return 'horror';
  if (g.includes('crime') || g.includes('thriller') || g.includes('mystery')) return 'crime thriller';
  if (g.includes('student') || g.includes('inspir')) return 'students';
  if (g.includes('family')) return 'family';
  return 'animation';
}

interface CinemaTicketPosterProps {
  title: string;
  genre: string;
  seed?: number;
  className?: string;
}

/** Pure layered-SVG movie ticket poster — zero external artwork files required. */
export function CinemaTicketPoster({ title, genre, seed = 1, className = '' }: CinemaTicketPosterProps) {
  const worldKey = useMemo(() => getWorldKeyFromGenre(genre), [genre]);
  const gradId = useMemo(
    () => `poster-grad-${worldKey.replace(/\s+/g, '-')}-${Math.abs(seed)}`,
    [worldKey, seed]
  );

  const initials = useMemo(
    () =>
      title
        .replace(/[^a-zA-Z0-9 ]/g, ' ')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join(''),
    [title]
  );

  if (worldKey === 'animation') {
    return (
      <svg viewBox="0 0 240 150" className={className} role="img" aria-label={`${title} poster`}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="65%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#FDE68A" />
          </linearGradient>
        </defs>
        <rect width="240" height="150" fill={`url(#${gradId})`} />
        <circle cx="188" cy="40" r="24" fill="#FEF08A" opacity="0.92" />
        <ellipse cx="64" cy="42" rx="34" ry="12" fill="#FFFFFF" opacity="0.9" />
        <ellipse cx="86" cy="36" rx="20" ry="13" fill="#FFFFFF" opacity="0.92" />
        <ellipse cx="144" cy="60" rx="28" ry="10" fill="#FFFFFF" opacity="0.7" />
        <path d="M0 120 Q60 88 122 114 Q182 90 240 116 L240 150 L0 150 Z" fill="#0284C7" />
        <path d="M0 132 Q76 112 152 134 Q202 122 240 132 L240 150 L0 150 Z" fill="#0369A1" />
        <polygon points="48,118 60,92 72,118" fill="#F59E0B" />
        <polygon points="168,116 178,94 188,116" fill="#2DD4BF" />
        <text x="16" y="138" fontSize="14" fontWeight="800" fill="#F8FAFC" opacity="0.9" fontFamily="system-ui, sans-serif">
          {initials}
        </text>
      </svg>
    );
  }

  if (worldKey === 'family') {
    return (
      <svg viewBox="0 0 240 150" className={className} role="img" aria-label={`${title} poster`}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FB923C" />
            <stop offset="55%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#FEF3C7" />
          </linearGradient>
        </defs>
        <rect width="240" height="150" fill={`url(#${gradId})`} />
        <circle cx="176" cy="50" r="30" fill="#FFF7ED" opacity="0.72" />
        <path d="M0 120 Q90 96 168 118 Q210 112 240 122 L240 150 L0 150 Z" fill="#B45309" />
        <path d="M78 106 L120 74 L162 106 Z" fill="#9A3412" />
        <rect x="92" y="104" width="56" height="36" rx="4" fill="#FED7AA" />
        <rect x="112" y="116" width="16" height="24" rx="2" fill="#7C2D12" />
        <rect x="98" y="112" width="10" height="10" rx="1" fill="#FEF08A" />
        <rect x="132" y="112" width="10" height="10" rx="1" fill="#FEF08A" />
        <circle cx="48" cy="108" r="18" fill="#65A30D" />
        <rect x="44" y="122" width="8" height="20" rx="2" fill="#78350F" />
        <text x="16" y="30" fontSize="14" fontWeight="800" fill="#7C2D12" opacity="0.75" fontFamily="system-ui, sans-serif">
          {initials}
        </text>
      </svg>
    );
  }

  if (worldKey === 'students') {
    return (
      <svg viewBox="0 0 240 150" className={className} role="img" aria-label={`${title} poster`}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0D9488" />
            <stop offset="55%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#D9F99D" />
          </linearGradient>
        </defs>
        <rect width="240" height="150" fill={`url(#${gradId})`} />
        <circle cx="190" cy="36" r="22" fill="#FEF9C3" opacity="0.8" />
        <rect x="28" y="96" width="66" height="14" rx="3" fill="#065F46" transform="rotate(-7 28 96)" />
        <rect x="34" y="110" width="66" height="14" rx="3" fill="#047857" transform="rotate(3 34 110)" />
        <rect x="140" y="64" width="68" height="58" rx="6" fill="#064E3B" opacity="0.88" />
        <line x1="152" y1="80" x2="196" y2="80" stroke="#A7F3D0" strokeWidth="3" strokeLinecap="round" />
        <line x1="152" y1="94" x2="188" y2="94" stroke="#6EE7B7" strokeWidth="3" strokeLinecap="round" />
        <line x1="152" y1="108" x2="178" y2="108" stroke="#FDE68A" strokeWidth="3" strokeLinecap="round" />
        <text x="16" y="30" fontSize="14" fontWeight="800" fill="#ECFDF5" opacity="0.9" fontFamily="system-ui, sans-serif">
          {initials}
        </text>
      </svg>
    );
  }

  if (worldKey === 'crime thriller') {
    return (
      <svg viewBox="0 0 240 150" className={className} role="img" aria-label={`${title} poster`}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E1B4B" />
            <stop offset="60%" stopColor="#312E81" />
            <stop offset="100%" stopColor="#4338CA" />
          </linearGradient>
        </defs>
        <rect width="240" height="150" fill={`url(#${gradId})`} />
        <polygon points="185,0 240,0 165,150 96,150" fill="#6366F1" opacity="0.18" />
        <rect x="18" y="62" width="32" height="88" fill="#0F172A" />
        <rect x="54" y="42" width="28" height="108" fill="#1E293B" />
        <rect x="158" y="48" width="36" height="102" fill="#0F172A" />
        <rect x="198" y="72" width="30" height="78" fill="#1E293B" />
        <rect x="62" y="56" width="5" height="6" fill="#FDE047" />
        <rect x="72" y="72" width="5" height="6" fill="#FDE047" />
        <rect x="168" y="66" width="6" height="6" fill="#FDE047" />
        <rect x="180" y="90" width="6" height="6" fill="#FDE047" />
        <circle cx="116" cy="64" r="18" fill="none" stroke="#A5B4FC" strokeWidth="3.5" opacity="0.7" />
        <text x="16" y="30" fontSize="14" fontWeight="800" fill="#E0E7FF" opacity="0.85" fontFamily="system-ui, sans-serif">
          {initials}
        </text>
      </svg>
    );
  }

  // Horror
  return (
    <svg viewBox="0 0 240 150" className={className} role="img" aria-label={`${title} poster`}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1F1230" />
          <stop offset="60%" stopColor="#4C0519" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
      </defs>
      <rect width="240" height="150" fill={`url(#${gradId})`} />
      <circle cx="176" cy="46" r="24" fill="#FECDD3" opacity="0.85" />
      <circle cx="186" cy="40" r="22" fill="#320922" />
      <path d="M16 150 L36 86 L56 150 Z" fill="#180714" />
      <path d="M46 150 L74 68 L102 150 Z" fill="#0F040C" />
      <path d="M162 150 L188 84 L214 150 Z" fill="#180714" />
      <ellipse cx="120" cy="138" rx="130" ry="20" fill="#FDA4AF" opacity="0.16" />
      <text x="16" y="30" fontSize="14" fontWeight="800" fill="#FFE4E6" opacity="0.85" fontFamily="system-ui, sans-serif">
        {initials}
      </text>
    </svg>
  );
}
