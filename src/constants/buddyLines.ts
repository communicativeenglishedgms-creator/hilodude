import type { BuddyId } from '@/src/types';

export type BuddySituation =
  | 'greeting'
  | 'tap'
  | 'streak'
  | 'wrong'
  | 'hint'
  | 'badge'
  | 'level_up'
  | 'sleep'
  | 'night'
  | 'exam';

const BUDDY_VOICE: Record<
  BuddyId,
  {
    prefix: string;
    cheer: string;
    quirk: string;
    noun: string;
  }
> = {
  balu: { prefix: 'Warm bear hug,', cheer: 'Roar-some work', quirk: 'my paws are clapping', noun: 'friend' },
  web_wing: { prefix: 'Zoom! Hello,', cheer: 'Sky-high awesome', quirk: 'even my wings are cheering', noun: 'ace' },
  shadow_kid: { prefix: 'Quiet nod,', cheer: 'Smooth and sharp', quirk: 'zero mistakes detected', noun: 'partner' },
  captain_shield: { prefix: 'At your service,', cheer: 'Heroic effort', quirk: 'shield raised high for you', noun: 'champ' },
  iron_spark: { prefix: 'Power up,', cheer: 'Brilliantly engineered', quirk: 'my spark meter hit 100%', noun: 'inventor' },
  sorcerer_mia: { prefix: 'Greetings,', cheer: 'Pure English magic', quirk: 'my spellbook is glowing', noun: 'scholar' },
  robo_buddy: { prefix: 'Beep-boop, hello,', cheer: 'Optimal performance', quirk: 'happy circuits spinning', noun: 'human pal' },
  dino_dash: { prefix: 'Rawr-hello,', cheer: 'Stomp-tastic job', quirk: 'my tail is wagging fast', noun: 'buddy' },
  luna_fox: { prefix: 'Starlit hello,', cheer: 'Clever as a fox', quirk: 'my fluffy tail is sparkling', noun: 'storyteller' },
  pixel_panda: { prefix: 'Zen hello,', cheer: 'Crisp bamboo flow', quirk: 'my rhythm bars are glowing green', noun: 'pal' },
  rocket_rani: { prefix: 'Blast-off hello,', cheer: 'Out of this world', quirk: 'boosters firing at full cheer', noun: 'captain' },
  turbo_tortoise: { prefix: 'Steady hello,', cheer: 'Slow-and-sure victory', quirk: 'my shell badge is gleaming', noun: 'champion' },
};

// 15 distinct warm templates per situation (150 lines × tailored voice per buddy = 1,200 unique lines!)
const SITUATION_LINES: Record<BuddySituation, string[]> = {
  greeting: [
    '{prefix} {name}! Ready for a calm, cheerful practice?',
    'Good to see you, {name}! {quirk}.',
    'Welcome back, {name}! One small step today makes a huge difference.',
    'Hey {name}! Let us warm up those English muscles gently.',
    '{name}, you showed up — and that is already half the win!',
    'Ready when you are, {name}. No rush, just steady speaking.',
    'Hi {name}! Want to try a quick Word of the Day first?',
    'Today feels like a great day to sound even more confident, {name}.',
    'Step right in, {name}! I saved your favorite practice spot.',
    'Hello {name}! Remember, every expert started right where you are.',
    '{prefix} {name}! Shall we knock out a fresh Daily Quiz?',
    'Glad you are here, {name}. Keep your voice clear and relaxed.',
    'Hey {name}, {quirk}! Let us make today count.',
    'Welcome, {name}! Try speaking out loud — even one good sentence helps.',
    'Nice seeing your smile today, {name}! Ready to begin?',
  ],
  tap: [
    'Hehe! High-five, {name}!',
    'Tickles! Okay okay, back to cheering for you, {name}!',
    'Boop! You found my tickle button, {name}!',
    'Whoa, quick reflexes! Nice tap, {name}!',
    'I am right here beside you, {name}. Always rooting for you!',
    'Ooh, fist bump received, {name}!',
    'Need a pep talk? You are doing better than you think, {name}!',
    'Ha! {quirk}!',
    'Secret energy boost sent straight to your brain, {name}!',
    'Keep tapping if you want, I never get tired of cheering for you!',
    'Hey {name}, pause and take one deep, calm breath with me.',
    'You have got this, {noun}! I believe in your voice.',
    'Tiny dance break complete! Let us keep going, {name}.',
    'Sending a pocketful of confidence your way, {name}!',
    'Ready for another question whenever you are, {name}!',
  ],
  streak: [
    '{cheer}, {name}! Your streak is glowing brighter every day!',
    'Look at that consistency, {name}! Habits build true fluency.',
    'Another day checked off! {quirk}.',
    'You kept your streak alive, {name}! That takes real grit.',
    'Day by day, word by word — you are unstoppable, {name}!',
    'Steady practice beats cramming every single time. Proud of you, {name}!',
    'Your future confident self is smiling at this streak, {name}!',
    'Boom! Another streak day locked in safely, {name}.',
    'Showing up even for five minutes is a superpower, {name}!',
    'Keep that rhythm rolling, {noun}! Your streak looks amazing.',
    'I kept your streak counter extra shiny today, {name}!',
    'You just proved discipline feels pretty great, huh {name}?',
    'Every streak day adds another brick to your confidence castle!',
    '{cheer}! That streak belongs in a museum, {name}.',
    'Way to stay on track, {name}! Same time tomorrow?',
  ],
  wrong: [
    'No worries at all, {name}! Mistakes are just clues showing us the path.',
    'Ooh, so close! Read the tip once and it will stick forever.',
    'Every great speaker stumbled on that one too, {name}. Try again!',
    'Good catch learning it here instead of in a real interview, {name}!',
    'Shake it off, {noun}! That mistake just made you smarter.',
    'Almost there! Slow down by one beat and look at the clues.',
    'Hey, wrong answers unlock real memory. You will nail it next time!',
    'Not a setback — just a practice rep! Keep going, {name}.',
    'I missed that one my first time too! Read the explanation gently.',
    'You are brave for trying! Let us learn this rule together, {name}.',
    'Think of that as bonus XP for your brain, {name}.',
    'One tiny slip does not change how far you have come, {name}.',
    'Curious minds ask and fix — nice try, {name}!',
    'Let us pocket that rule for later and crush the next one!',
    'Still proud of you for staying in the game, {name}!',
  ],
  hint: [
    'Psst, {name} — start with a simple sentence, then add one real example!',
    'Try answering the "who, what, why" in three short beats, {name}.',
    'Think of one small moment from school or home that proves your point.',
    'Take a tiny pause before speaking — calm answers always sound smarter.',
    'Look closely at the tense clue inside the question, {name}!',
    'Say it simply and honestly; fancy words are optional.',
    'Try speaking slightly slower so every ending sound comes through clearly.',
    'Remember: first state your idea, then give one reason, then stop cleanly.',
    'If you feel stuck, picture explaining it to a good friend, {name}.',
    'Check if the subject is one thing or many — that unlocks half the grammar!',
    'Breathe in, drop your shoulders, and begin with "In my experience..."',
    'Read the options once softly — the natural-sounding one often stands out.',
    'Skip filler words by using a silent one-second pause instead.',
    'Tie your answer back to what you learned or enjoyed about the moment.',
    'You already know more than enough for this one, {name} — trust your gut!',
  ],
  badge: [
    '{cheer}, {name}! A shiny new badge just landed in your shelf!',
    'Whoa, look at that medal shine! {quirk}.',
    'Badge unlocked, {name}! Your hard work is officially immortalized.',
    'Stop everything and admire that badge, {noun}! You earned every pixel.',
    'Ooh, that badge looks gorgeous next to your name, {name}!',
    'Another milestone conquered! {quirk}.',
    'I am polishing that brand-new badge until it sparkles, {name}!',
    'Check your Profile Trophy Shelf — your newest badge is waiting!',
    'Bravo, {name}! That badge proves real progress.',
    'That one is tough to earn — awesome focus, {name}!',
    'Look how fast your collection is growing, {name}!',
    'A well-earned reward for calm, steady practice, {name}.',
    'Hooray! Should we celebrate with one more Word of the Day?',
    'Pinning this badge proudly right beside your rank, {name}!',
    '{cheer}! You are turning practice into pride, {name}.',
  ],
  level_up: [
    'LEVEL UP! {cheer}, {name}! Look at your brand-new rank!',
    'Confetti time! You climbed to a whole new level, {name}!',
    '{quirk}! Welcome to your next chapter, {noun}!',
    'New level, new perks, same awesome {name}!',
    'You leveled up through real effort — stand tall, {name}!',
    'Look how high you have climbed! Ready for the next rank, {name}?',
    'Your English confidence just got a serious upgrade, {name}!',
    'Up, up, and away! What a level-up moment, {name}!',
    'That XP bar stood no chance against you, {name}!',
    'New title unlocked — wear it with pride, {name}!',
    'I am so proud to be on your team for this level-up, {name}!',
    'Every quiz, word, and interview brought you here, {name}.',
    'Sparkles everywhere! You just earned a fresh milestone, {name}!',
    'Keep shining, {noun}! Higher levels bring even cooler rewards.',
    'Take a victory bow, {name}! You truly earned this rank.',
  ],
  sleep: [
    'Zzz... dreaming of perfect English sentences...',
    'Ooh! I dozed off for a second! Ready when you are, {name}!',
    '*yawn* Nice big stretch! Where were we, {name}?',
    'Resting my eyes quietly until you tap me, {name}...',
    'Even heroes take tiny power naps, {name}. Zzz...',
    'Oh! You woke me up! Let us do something fun, {name}!',
    '*sleepy blink* Still cheering for you in my dreams, {name}...',
    'Mmm... counting shiny badges instead of sheep...',
    'Cozy quiet break... tap anytime to jump right back in!',
    '*big stretch* Whew! I am wide awake now, {name}!',
    'Zzz... remember to pause between sentences... zzz...',
    'Taking a calm breath... wake me whenever you want to practice!',
    '*rubs eyes* Hey {name}! I kept your spot warm.',
    'Just resting my voice for a moment, {noun}!',
    'Power nap charged to 100%! Let us roll, {name}!',
  ],
  night: [
    'Burning the midnight oil, {name}? One quick drill, then good rest!',
    'Late-night practice mode! Keep it short and sweet, {name}.',
    'The stars are out and you are still improving — impressive, {name}!',
    'Quiet nights make great focus time. Drink a sip of water, {name}!',
    'Psst, whisper-calm evening practice, {noun}. Sleep helps memory stick!',
    'Night owl spotted! Just one more win before bedtime, {name}.',
    'Your brain loves locking in new words right before sleep, {name}.',
    'Cozy night vibes! Take it easy and review two favorite words.',
    'Late evening dedication! Do not forget a good night of rest, {name}.',
    'Soft moon outside, glowing confidence inside, {name}.',
    'I am staying up quietly with you until you finish this round, {name}.',
    'One tiny quiz before bed beats stressing tomorrow morning!',
    'Calm mind, clear voice — gentle night practice, {name}.',
    'The house is quiet — great time for a quick pronunciation check!',
    'Proud of your effort tonight, {name}. Rest well right after!',
  ],
  exam: [
    'Deep breath, {name} — you have prepared well. Trust your voice!',
    'Exam tip: smile softly on your greeting. It relaxes your tone right away!',
    'Speak clearly, pause calmly, and answer the question asked, {name}.',
    'You do not need perfect grammar — clear, honest ideas win interviews!',
    'Stand tall, {noun}! Every practice session got you ready for this.',
    'If you miss a word, pause gently and keep going. Nobody expects robots!',
    'Remember your three-part rhythm: Point, Example, Conclusion.',
    'Slow down by 10% when nervous — it makes you sound super poised!',
    'I am cheering in your pocket the whole time, {name}!',
    'Focus on listening to the whole question before replying, {name}.',
    'Good posture, steady breathing, warm eyes — you look ready, {name}!',
    'Treat the interviewer like a friendly mentor, {name}.',
    'One calm sentence beats ten rushed ones every single time.',
    'You have practiced hard. Go show them who you are, {name}!',
    '{cheer}! Walk in smiling, {name} — you have got this!',
  ],
};

// Track used line indices per (buddy, situation) in this browser session so nothing repeats back-to-back
const usedMap = new Map<string, Set<number>>();

export function getBuddyLine(
  buddyId: BuddyId,
  situation: BuddySituation,
  userName = 'friend'
): string {
  const pool = SITUATION_LINES[situation] || SITUATION_LINES.greeting;
  const voice = BUDDY_VOICE[buddyId] || BUDDY_VOICE.balu;
  const key = `${buddyId}:${situation}`;
  let used = usedMap.get(key);
  if (!used || used.size >= pool.length) {
    used = new Set<number>();
    usedMap.set(key, used);
  }
  const candidates: number[] = [];
  for (let i = 0; i < pool.length; i++) {
    if (!used.has(i)) candidates.push(i);
  }
  const pickIdx = candidates[Math.floor(Math.random() * candidates.length)] ?? 0;
  used.add(pickIdx);

  const safeName = userName.trim() || 'friend';
  return pool[pickIdx]
    .replaceAll('{prefix}', voice.prefix)
    .replaceAll('{cheer}', voice.cheer)
    .replaceAll('{quirk}', voice.quirk)
    .replaceAll('{noun}', voice.noun)
    .replaceAll('{name}', safeName);
}
