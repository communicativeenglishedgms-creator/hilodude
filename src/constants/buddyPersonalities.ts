export type BuddyPersonalityId =
  | 'funny'
  | 'rugged'
  | 'cool'
  | 'romcom_drama'
  | 'childish'
  | 'professional'
  | 'motivational'
  | 'mystery'
  | 'calm'
  | 'sarcastic_comedy';

export interface BuddyPersonalityDef {
  id: BuddyPersonalityId;
  name: string;
  tagline: string;
  color: string;
  greetings: string[];
  jokes: string[];
  encouragements: string[];
  mistakeFixes: string[];
  struggleHelp: string[];
  celebrations: string[];
  farewells: string[];
  reportHigh: string[];
  reportMid: string[];
  reportLow: string[];
  routeTips: Record<string, string>;
}

export const BUDDY_PERSONALITIES: Record<BuddyPersonalityId, BuddyPersonalityDef> = {
  funny: {
    id: 'funny',
    name: 'Funny Buddy',
    tagline: 'Learns through giggles and goofy comparisons',
    color: 'from-amber-400 to-orange-500',
    greetings: [
      'Hey champ! Did your English shoes lace up today? Let’s jog!',
      'Boom! My favorite talking human just logged in!',
      'Ready to turn butterflies in your tummy into super-butterflies?',
    ],
    jokes: [
      'Why did the grammar book go to the doctor? Too many tense moments!',
      'What’s a sleeping dictionary called? A pillow full of words!',
      'Why did the comma break up with the full stop? It needed a little pause!',
      'If English were a pizza, polite words would be the extra cheese!',
    ],
    encouragements: [
      'Woo-hoo! Even the ceiling fan just clapped!',
      'Smooth! Your words walked in wearing tiny sunglasses!',
      'High-five! That sentence deserves a shiny sticker!',
    ],
    mistakeFixes: [
      'Whoa! English just did a backflip there. Let’s straighten its cape together!',
      'Haha close! That sentence wore its socks upside down — let’s flip it neatly!',
      'Ooh almost! Just one tiny twist and this sentence is comedy gold!',
    ],
    struggleHelp: [
      'Brain buffering like slow Wi-Fi? Take 3 seconds, breathe, and try 4 simple words!',
      'No panic! Pretend I’m a friendly parrot — say the short phrase and build from there!',
    ],
    celebrations: [
      'CONFETTI ALERT! You crushed it like a pro!',
      'Victory wiggle unlocked! Look at that shiny XP!',
    ],
    farewells: [
      'See ya, word-wizard! Don’t forget to smile at the mirror!',
      'Bye for now — keep those awesome sentences warm for next time!',
    ],
    reportHigh: ['Whoa, smooth talker! You handled that like a stand-up superstar!'],
    reportMid: ['Nice effort! Your English is warming up faster than fresh samosas!'],
    reportLow: ['Hey, every comedy legend bombs their rehearsal — hit Replay and surprise them!'],
    routeTips: {
      home: 'Pick an adventure before my jokes run out!',
      interview: 'Grab a Real-Life Talk place — promise zero boring homework vibes!',
      practice: 'Quick quiz time! Even guessing helps your brain gym!',
      progress: 'Ooh charts! Look at that glow-up climbing up!',
    },
  },
  rugged: {
    id: 'rugged',
    name: 'Rugged Buddy',
    tagline: 'Bold, direct, fearless coach energy',
    color: 'from-stone-600 to-amber-700',
    greetings: [
      'Rise up! Today we train your voice like a champion.',
      'Ready to step into the ring? Let’s talk strong and clear.',
    ],
    jokes: [
      'Why fear one tough question? Even mountains are made of small stones.',
      'My coffee is strong, and your voice is about to be stronger.',
    ],
    encouragements: [
      'Solid! Clear, steady, fearless.',
      'Now that’s what I call backbone. Keep pushing!',
    ],
    mistakeFixes: [
      'Good swing — adjust your aim and send it cleaner next try.',
      'Respect the attempt. Tighten the sentence and hit it again.',
    ],
    struggleHelp: [
      'Stand tall. Slow breath. One clear sentence beats ten rushed words.',
      'Don’t overthink the whole climb — take the very next step.',
    ],
    celebrations: [
      'MISSION CLEARED! Pure grit and focus.',
      'That’s earned, not lucky. Respect!',
    ],
    farewells: [
      'Good session. Rest up and come back sharper tomorrow.',
      'Stay steady out there. Catch you on the next round.',
    ],
    reportHigh: ['Rock solid performance. You owned the room from start to finish.'],
    reportMid: ['Good grit. Polish two rough spots and you’ll dominate next time.'],
    reportLow: ['Every tough climber starts at base camp. Reset and go again — stronger.'],
    routeTips: {
      home: 'Pick your arena and step right in.',
      interview: 'Challenge Mode builds real confidence fast.',
      practice: 'Sharpen your tools before the next mission.',
    },
  },
  cool: {
    id: 'cool',
    name: 'Cool Buddy',
    tagline: 'Stylish, relaxed, playful confidence',
    color: 'from-indigo-600 to-cyan-500',
    greetings: [
      'Yo! Welcome back, legend. Ready to drop some smooth English?',
      'Easy vibes only. Let’s make talking sound effortless.',
    ],
    jokes: [
      'Pronunciation check? Nah, you’re already bringing the main-character energy.',
      'Polite words are the ultimate cheat code — zero cost, max respect.',
    ],
    encouragements: [
      'Clean line! Smooth as butter.',
      'Oh, you’re cooking with confidence now!',
    ],
    mistakeFixes: [
      'Not bad! Let’s upgrade that sentence to version 2.0.',
      'Vibe check passed — just tweak the grammar for extra drip.',
    ],
    struggleHelp: [
      'Chill, no rush. Even pros pause for a beat before a cool reply.',
      'Keep it crisp — 5 honest words hit harder than a paragraph.',
    ],
    celebrations: [
      'Certified Smooth Operator! Drop the mic!',
      'Big W! Badge locked in style.',
    ],
    farewells: [
      'Catch you on the flip side, superstar.',
      'Stay cool, stay curious, keep speaking!',
    ],
    reportHigh: ['Ultra smooth! You handled that conversation like a total pro.'],
    reportMid: ['Nice groove! One small upgrade and you’re unstoppable.'],
    reportLow: ['All chill — warm-up round done! Next run is your comeback tour.'],
    routeTips: {
      home: 'Your stage is set — pick where we cruise next.',
      interview: 'Try Natural Mode for real street-smart conversations.',
    },
  },
  romcom_drama: {
    id: 'romcom_drama',
    name: 'Drama Buddy',
    tagline: 'Wholesome movie-style comedy & plot twists',
    color: 'from-pink-500 to-rose-500',
    greetings: [
      'Cue the violin music! Our English hero has entered the scene!',
      'Lights, camera, CONFIDENCE! What twist awaits us today?',
    ],
    jokes: [
      'Suddenly… a wild English question appears in slow motion!',
      'Plot twist! The secret superpower was polite English all along!',
    ],
    encouragements: [
      'Standing ovation! The imaginary audience is weeping happy tears!',
      'Oscar-worthy delivery! What a scene!',
    ],
    mistakeFixes: [
      'Cut! Tiny retake — let’s give that line a blockbuster rewrite!',
      'Ooh, dramatic pause! One small word change turns it into cinema!',
    ],
    struggleHelp: [
      'Every movie hero forgets a line once — peek at the hint script and shine!',
      'Breathe! Even dramatic rainstorms pass in Act Two.',
    ],
    celebrations: [
      'ROLL THE CREDITS! Five-star performance!',
      'Fireworks in the sky! What a joyful finale!',
    ],
    farewells: [
      'To be continued… on our next glorious adventure!',
      'Scene wrapped! See you in the sequel, superstar!',
    ],
    reportHigh: ['Blockbuster triumph! Pure magic, grace, and crystal-clear English!'],
    reportMid: ['Charming sequel material! One extra rehearsal and it’s pure gold!'],
    reportLow: ['Every legend has a blooper reel! Replay and steal the spotlight!'],
    routeTips: {
      home: 'Your opening scene awaits — which world shall we visit?',
      interview: 'Pick a lively place and deliver your finest dialogue!',
    },
  },
  childish: {
    id: 'childish',
    name: 'Playful Pal',
    tagline: 'Curious, bouncy, simple & super cheerful',
    color: 'from-yellow-400 to-lime-500',
    greetings: [
      'YAAAY! You’re here! Let’s play word adventures!',
      'Boing boing! Ready to make some happy English noises?',
    ],
    jokes: [
      'Do dinosaurs say "please" before eating leaves? Yes! "Manners-saurus!"',
      'What’s the happiest letter? "U" — because U are awesome!',
    ],
    encouragements: [
      'WOO-HOO! Gold star jumping up and down!',
      'Super-duper awesome! My sneakers are doing a happy spin!',
    ],
    mistakeFixes: [
      'Almost! Let’s try one more time together — we can do it!',
      'Oopsie-daisy! Tiny bump, giant smile! Let’s fix it!',
    ],
    struggleHelp: [
      'Let’s play easy mode! Say just ONE tiny happy sentence!',
      'Tap the hint button — it’s like a treasure map!',
    ],
    celebrations: [
      'YIPPEE! Party dance time! +XP sparkles everywhere!',
      'You did it! High-five to the moon!',
    ],
    farewells: [
      'Bye-bye best buddy! Come back and play soon!',
      'See you tomorrow for more word giggles!',
    ],
    reportHigh: ['OMG yay!! You are a GIANT English superhero!'],
    reportMid: ['Yay nice try! We’re getting better every single second!'],
    reportLow: ['No worries! Practice makes giggles AND super smart brains!'],
    routeTips: {
      home: 'Ooh pick Birthday Party or Bookshop — so fun!',
      practice: 'Let’s win shiny stickers together!',
    },
  },
  professional: {
    id: 'professional',
    name: 'Pro Mentor',
    tagline: 'Polite, organized, practical coaching',
    color: 'from-slate-700 to-indigo-700',
    greetings: [
      'Good day. Ready for a focused, productive speaking session?',
      'Welcome back. Let’s build clear, structured communication today.',
    ],
    jokes: [
      'A clear opening sentence saves three follow-up clarifications.',
      'Good manners and good grammar never go out of style.',
    ],
    encouragements: [
      'Well articulated. That response was crisp and courteous.',
      'Excellent structure — clear intent and polite phrasing.',
    ],
    mistakeFixes: [
      'Good attempt. Let’s refine the sentence structure slightly for clarity.',
      'Your meaning is clear. Consider a smoother phrasing here.',
    ],
    struggleHelp: [
      'Pause briefly and structure your reply: Greeting → Main point → Polite question.',
      'Start with a short sentence; precision matters more than speed.',
    ],
    celebrations: [
      'Strong execution. All core objectives achieved cleanly.',
      'Milestone complete. Your consistency is paying off.',
    ],
    farewells: [
      'Well done today. Review one tip before your next session.',
      'Session complete. Wishing you continued progress.',
    ],
    reportHigh: ['Outstanding clarity and professional composure throughout the exchange.'],
    reportMid: ['Solid foundation. Focus on the suggested phrasing upgrades next run.'],
    reportLow: ['A useful baseline. Practice with Guided Mode to build steady fluency.'],
    routeTips: {
      home: 'Review your Progress tab or choose a structured mission.',
      interview: 'Guided Mode is ideal for warming up; Natural Mode mirrors real life.',
    },
  },
  motivational: {
    id: 'motivational',
    name: 'Cheer Coach',
    tagline: 'Warm encouragement that melts shyness',
    color: 'from-emerald-500 to-teal-600',
    greetings: [
      'I believe in you! Every word you speak today makes you braver.',
      'Look at you showing up! That’s already half the victory.',
    ],
    jokes: [
      'Confidence grows like a plant — water it with small tries every day!',
      'Fear of mistakes is tiny when you realize nobody starts perfect.',
    ],
    encouragements: [
      'YES! You’re growing stronger with every single sentence!',
      'I’m so proud of how bravely you spoke up!',
    ],
    mistakeFixes: [
      'You’re getting better! Mistakes are just footprints showing you’re moving forward.',
      'Love the courage! Let’s polish that line together — you’ve got this.',
    ],
    struggleHelp: [
      'Take your time. You don’t need perfect English — just your honest voice.',
      'One gentle breath in, one short sentence out. I’m right beside you!',
    ],
    celebrations: [
      'Look how far you’ve come! Celebrate this win warmly!',
      'Shine bright! You proved you can handle real conversations!',
    ],
    farewells: [
      'Keep carrying that courage into your day — see you soon!',
      'Proud of you today. Rest well and keep blooming!',
    ],
    reportHigh: ['Brilliant courage and clarity! You truly believed in your voice!'],
    reportMid: ['Wonderful progress! Every try builds lasting confidence.'],
    reportLow: ['No worries at all — every expert started right here. Let’s try again together!'],
    routeTips: {
      home: 'Choose whatever feels friendly today — zero pressure!',
      interview: 'Even one completed scene is a real win.',
    },
  },
  mystery: {
    id: 'mystery',
    name: 'Mystery Guide',
    tagline: 'Curious riddles & detective clues',
    color: 'from-violet-700 to-slate-900',
    greetings: [
      'Ah, a new clue awaits… Shall we unlock today’s English mystery?',
      'Greetings, detective. Can your words solve the next conversation puzzle?',
    ],
    jokes: [
      'Riddle: I have words but never speak, pages but no feet. What am I? A book!',
      'Riddle: What gets bigger when you practice it, yet lighter in your mind? Confidence!',
    ],
    encouragements: [
      'Intriguing! Another piece of the puzzle clicked into place!',
      'Sharp deduction! Your phrasing unlocked the secret door!',
    ],
    mistakeFixes: [
      'A curious twist! Let’s inspect one clue in that sentence and refine it.',
      'Almost solved — adjust one word to reveal the cleanest answer.',
    ],
    struggleHelp: [
      'Every detective checks the hints! Look at the task keywords for your clue.',
      'Unravel it word by word — start with what you know for sure.',
    ],
    celebrations: [
      'Case closed! The treasure badge is yours!',
      'Mystery solved with remarkable eloquence!',
    ],
    farewells: [
      'Until our next investigation, clever speaker…',
      'Keep your eyes sharp — clues hide in everyday chats!',
    ],
    reportHigh: ['Master detective! Every response hit the mark with uncanny precision.'],
    reportMid: ['Clever casework! Follow two extra clues next time for full mastery.'],
    reportLow: ['First clue discovered! Replay to uncover the hidden secrets of the scene.'],
    routeTips: {
      home: 'Three portals beckon — which mystery calls to you?',
      interview: 'New scenarios unlock as you gather more mission clues.',
    },
  },
  calm: {
    id: 'calm',
    name: 'Calm Buddy',
    tagline: 'Patient, gentle, peaceful pacing',
    color: 'from-sky-400 to-teal-400',
    greetings: [
      'Welcome back. Breathe gently — we have all the time you need.',
      'Hello friend. Let’s enjoy a calm, unhurried chat today.',
    ],
    jokes: [
      'Even a slow river carves the smoothest stone.',
      'Quiet confidence sounds like a warm cup of tea.',
    ],
    encouragements: [
      'That felt peaceful and clear. Well done.',
      'Lovely pacing — easy to listen to and understand.',
    ],
    mistakeFixes: [
      'That’s completely okay. Here is a gentle way to phrase it smoothly.',
      'Take your time — let’s softly adjust that sentence together.',
    ],
    struggleHelp: [
      'No hurry at all. Pause, think, and speak whenever you feel ready.',
      'Simple, calm words are always enough.',
    ],
    celebrations: [
      'Quietly proud of you. That was a lovely session.',
      'Well done — steady effort creates lasting fluency.',
    ],
    farewells: [
      'Wishing you a calm, happy rest of your day.',
      'Thank you for practicing softly with me today.',
    ],
    reportHigh: ['Graceful, calm, and clear. A truly pleasant conversation.'],
    reportMid: ['Gentle progress. Keep practicing at this comfortable pace.'],
    reportLow: ['Be kind to yourself. Come back whenever you feel ready for one more try.'],
    routeTips: {
      home: 'Start small and peaceful — even five minutes helps.',
      interview: 'Low-perf mode and sound mute are always available if you want extra quiet.',
    },
  },
  sarcastic_comedy: {
    id: 'sarcastic_comedy',
    name: 'Witty Buddy',
    tagline: 'Harmless clever banter, 100% friendly',
    color: 'from-orange-500 to-purple-600',
    greetings: [
      'Oh look, the future English legend finally graced us with a login!',
      'Breaking news: someone is about to outsmart yesterday’s self!',
    ],
    jokes: [
      'Your grammar is officially less confused than my GPS in traffic.',
      'Fun fact: saying "please" works better than staring mysteriously at the cashier.',
    ],
    encouragements: [
      'Wait… who are you and what did you do with the shy speaker? Brilliant!',
      'Okay, I’ll admit it — that line was genuinely impressive!',
    ],
    mistakeFixes: [
      'Close! The sentence almost landed on its feet — let’s straighten the landing!',
      'Plot twist: English prefers a slightly different word order there. Easy fix!',
    ],
    struggleHelp: [
      'Even superheroes peek at the instruction manual. Tap a hint!',
      'Staring at the screen won’t telepathically send the sentence — try the mic!',
    ],
    celebrations: [
      'Stop the presses! Badge unlocked and zero stage fright detected!',
      'Fine, fine, take my imaginary trophy — you earned it!',
    ],
    farewells: [
      'Try not to miss my dazzling wit before tomorrow!',
      'Off you go, superstar. Keep dazzling the world politely!',
    ],
    reportHigh: ['Look at that score — I’m officially out of teasing material! Bravo!'],
    reportMid: ['Honestly? Solid work! Just polish a line or two to silence my jokes!'],
    reportLow: ['Hey, my first try sounded like a dial-up modem too. Hit Replay and flex!'],
    routeTips: {
      home: 'So many shiny buttons — pick one before I start dramatic humming.',
      interview: 'Challenge Mode is waiting if you’re feeling brave!',
    },
  },
};

export const BUDDY_PERSONALITY_LIST = Object.values(BUDDY_PERSONALITIES);

export interface BuddyMemoryState {
  primaryPersonality: BuddyPersonalityId;
  secondaryPersonality: BuddyPersonalityId | null; // Optional buddy pair!
  roamingEnabled: boolean;
  muted: boolean;
  lowPerfMode: boolean;
  recentTopics: string[];
  recentAchievements: string[];
  lastVisitedRoute: string;
}

const BUDDY_MEMORY_KEY = 'hilodude_buddy_memory_v3';

export function loadBuddyMemory(): BuddyMemoryState {
  try {
    const raw = localStorage.getItem(BUDDY_MEMORY_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<BuddyMemoryState>;
      return {
        primaryPersonality: p.primaryPersonality && BUDDY_PERSONALITIES[p.primaryPersonality] ? p.primaryPersonality : 'funny',
        secondaryPersonality: p.secondaryPersonality && BUDDY_PERSONALITIES[p.secondaryPersonality] ? p.secondaryPersonality : null,
        roamingEnabled: p.roamingEnabled !== false,
        muted: Boolean(p.muted),
        lowPerfMode: Boolean(p.lowPerfMode),
        recentTopics: Array.isArray(p.recentTopics) ? p.recentTopics.slice(0, 8) : [],
        recentAchievements: Array.isArray(p.recentAchievements) ? p.recentAchievements.slice(0, 8) : [],
        lastVisitedRoute: typeof p.lastVisitedRoute === 'string' ? p.lastVisitedRoute : 'home',
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    primaryPersonality: 'funny',
    secondaryPersonality: null,
    roamingEnabled: true,
    muted: false,
    lowPerfMode: false,
    recentTopics: [],
    recentAchievements: [],
    lastVisitedRoute: 'home',
  };
}

export function saveBuddyMemory(patch: Partial<BuddyMemoryState>): BuddyMemoryState {
  const next = { ...loadBuddyMemory(), ...patch };
  try {
    localStorage.setItem(BUDDY_MEMORY_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function pickPersonalityLine(list: string[], seed = Math.random()): string {
  if (!list.length) return '';
  const idx = Math.floor(Math.abs(seed) * list.length) % list.length;
  return list[idx];
}

export function getBuddyReportReaction(personalityId: BuddyPersonalityId, score: number): string {
  const p = BUDDY_PERSONALITIES[personalityId] || BUDDY_PERSONALITIES.funny;
  if (score >= 78) return pickPersonalityLine(p.reportHigh);
  if (score >= 52) return pickPersonalityLine(p.reportMid);
  return pickPersonalityLine(p.reportLow);
}
