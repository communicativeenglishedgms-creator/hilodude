import type { AnimalId } from './animalCast';

interface KeywordFollowUpCluster {
  keywords: ReadonlyArray<string>;
  followUps: ReadonlyArray<string>;
}

/**
 * Large prepared bank of keyword-matched follow-ups used whenever Gemini hits
 * its daily cap, times out, or is offline — keeping conversations relevant and
 * grounded in what the learner actually said with zero blocking errors.
 */
const KEYWORD_CLUSTERS: ReadonlyArray<KeywordFollowUpCluster> = [
  {
    keywords: ['team', 'teammate', 'colleague', 'group', 'together', 'partner', 'coworker'],
    followUps: [
      'You mentioned working with others — what role did you naturally take in that group?',
      'How did you make sure quieter voices in the team were heard too?',
      'What is one thing that group did really well that you would copy next time?',
    ],
  },
  {
    keywords: ['deadline', 'rush', 'urgent', 'pressure', 'late', 'delay', 'schedule', 'time'],
    followUps: [
      'When time gets tight like that, how do you decide which task goes first?',
      'Looking back, what early sign could have saved you some stress on the schedule?',
      'How did you keep everyone informed while working against the clock?',
    ],
  },
  {
    keywords: ['manager', 'boss', 'leader', 'lead', 'mentor', 'senior', 'supervisor'],
    followUps: [
      'What one habit from that person did you admire — or promise never to copy?',
      'How did you prepare before bringing that update to leadership?',
      'If you stepped into their shoes tomorrow, what would you do first?',
    ],
  },
  {
    keywords: ['client', 'customer', 'user', 'stakeholder', 'audience', 'guest'],
    followUps: [
      'How could you tell that the person on the other side truly felt heard?',
      'What follow-up message would you send right after that conversation?',
      'What surprised you most about what they actually cared about?',
    ],
  },
  {
    keywords: ['mistake', 'error', 'wrong', 'fail', 'problem', 'issue', 'bug', 'setback'],
    followUps: [
      'What was the very first step you took once you spotted the problem?',
      'How did you rebuild trust or momentum after things went sideways?',
      'What rule of thumb do you follow now to avoid repeating that?',
    ],
  },
  {
    keywords: ['project', 'build', 'built', 'create', 'design', 'launch', 'app', 'product'],
    followUps: [
      'Which single moment in that project made you feel proudest?',
      'If you had one extra week on it, what one detail would you polish?',
      'How would you explain the result of that work in just one clear sentence?',
    ],
  },
  {
    keywords: ['learn', 'learned', 'study', 'course', 'exam', 'class', 'school', 'college', 'degree', 'university'],
    followUps: [
      'Which study trick helped that topic finally click for you?',
      'How have you used what you learned outside the classroom?',
      'What is the next small question in that subject you are curious about?',
    ],
  },
  {
    keywords: ['book', 'read', 'reading', 'story', 'novel', 'article', 'film', 'movie', 'podcast'],
    followUps: [
      'Who would you recommend that to first, and why?',
      'Which single scene or line stayed in your head afterwards?',
      'Did it nudge you to change a small habit in real life?',
    ],
  },
  {
    keywords: ['family', 'parents', 'mother', 'father', 'sister', 'brother', 'home', 'friend', 'friends'],
    followUps: [
      'What makes your time with them feel genuinely restorative?',
      'How do they usually react when you share big news or a tricky decision?',
      'Is there a small tradition together that you hope never fades?',
    ],
  },
  {
    keywords: ['morning', 'evening', 'weekend', 'routine', 'habit', 'walk', 'gym', 'run', 'sleep', 'exercise'],
    followUps: [
      'How do you protect that routine on weeks when everything feels hectic?',
      'Did it feel awkward at first before it became natural?',
      'What mood change do you notice on days you skip it?',
    ],
  },
  {
    keywords: ['food', 'cook', 'cooking', 'meal', 'dinner', 'coffee', 'tea', 'recipe', 'restaurant'],
    followUps: [
      'What memory or person comes to mind right away with that dish?',
      'Is there a secret small ingredient or step that makes it yours?',
      'Would you rather cook calmly for others or discover somewhere new?',
    ],
  },
  {
    keywords: ['travel', 'city', 'town', 'trip', 'visit', 'beach', 'mountain', 'place', 'country'],
    followUps: [
      'What tiny detail about that place do guidebooks usually miss?',
      'What time of day shows that spot at its very best?',
      'How did visiting there shift the way you see your own neighbourhood?',
    ],
  },
  {
    keywords: ['music', 'song', 'guitar', 'piano', 'art', 'draw', 'paint', 'photo', 'game', 'hobby', 'cricket', 'football'],
    followUps: [
      'How did you first stumble into that interest?',
      'What keeps it fun instead of turning into another chore?',
      'Have you met any surprising people through that hobby?',
    ],
  },
  {
    keywords: ['stress', 'calm', 'nervous', 'anxious', 'confidence', 'confident', 'fear', 'shy', 'breath', 'pause'],
    followUps: [
      'What physical cue tells you first that you need to slow down?',
      'Which quick sentence helps steady your nerves right before speaking?',
      'Can you recall a moment when pushing past that nervousness paid off?',
    ],
  },
  {
    keywords: ['money', 'salary', 'budget', 'save', 'finance', 'cost', 'price', 'business'],
    followUps: [
      'How do you weigh short-term comfort against long-term value?',
      'What practical lesson about money do you wish you had learned earlier?',
      'How would you explain that trade-off simply to a younger friend?',
    ],
  },
  {
    keywords: ['technology', 'phone', 'internet', 'computer', 'coding', 'code', 'software', 'data', 'online', 'remote'],
    followUps: [
      'Where do you think technology genuinely saves humanity time — and where does it distract us?',
      'How do you keep a healthy boundary between screen hours and real conversation?',
      'What makes a technical explanation feel human and easy to follow?',
    ],
  },
  {
    keywords: ['feedback', 'review', 'criticism', 'advice', 'improve', 'better', 'practice', 'skill'],
    followUps: [
      'How do you tell the difference between useful feedback and mere opinion?',
      'What small drill or check lets you see real progress week by week?',
      'Who do you trust most to tell you the honest truth kindly?',
    ],
  },
  {
    keywords: ['plan', 'goal', 'future', 'career', 'dream', 'hope', 'promote', 'growth', 'grow', 'switch'],
    followUps: [
      'What is one tiny move you could make this very week toward that goal?',
      'What would tell you a year from now that you are on the right track?',
      'Which part of that future excites you more than anything else?',
    ],
  },
  {
    keywords: ['meeting', 'presentation', 'slide', 'speak', 'public', 'pitch', 'talk', 'explain'],
    followUps: [
      'If listeners remembered only one sentence from that talk, which should it be?',
      'How do you read the room and adjust when attention starts drifting?',
      'What helps you wrap up strongly instead of trailing off?',
    ],
  },
  {
    keywords: ['conflict', 'disagree', 'argument', 'interrupt', 'polite', 'respect', 'listen', 'listening'],
    followUps: [
      'What opening phrase helps lower the temperature when people disagree?',
      'How do you protect respect even when you stand firm on your view?',
      'When is pausing better than answering straight away?',
    ],
  },
];

const GENERAL_BRIDGES: ReadonlyArray<string> = [
  'Could you add one short real-life example to bring that point to life?',
  'What made you choose that approach over another option?',
  'If you had to share that advice in just one sentence, how would you phrase it?',
  'What surprised you most when you experienced that?',
];

const PERSONA_PREFIX: Record<AnimalId, ReadonlyArray<string>> = {
  hoot: ['Quite thoughtful.', 'I follow your reasoning.', 'Well put.'],
  zara: ['Nice take!', 'Love how direct that was.', 'Got it!'],
  tara: ['Thank you for sharing that.', 'That sounds genuinely meaningful.', 'I appreciate your honesty.'],
  bruno: ['Awesome!', 'Sounds really real.', 'Cool answer!'],
  misha: ['Clear enough.', 'Fair point.', 'Neatly phrased.'],
  leo: ['Solid perspective.', 'Clear conviction.', 'Well reasoned.'],
  pip: ['What a lovely detail!', 'That paints a warm picture.', 'Oh, nice!'],
};

/**
 * Selects a grounded follow-up question from the prepared bank based on
 * keywords in the learner's answer, avoiding any question already asked.
 */
export function pickKeywordFollowUp(params: {
  animalId: AnimalId;
  answer: string;
  askedQuestions: ReadonlyArray<string>;
  seed: number;
}): { matchedKeyword: string | null; reaction: string; question: string } | null {
  const clean = params.answer.toLowerCase();
  if (!clean.trim() || clean.trim().split(/\s+/).length < 3) return null;

  const askedSet = new Set(params.askedQuestions.map((q) => q.toLowerCase().trim()));
  const prefixes = PERSONA_PREFIX[params.animalId] || PERSONA_PREFIX.hoot;
  const reaction = prefixes[Math.abs(params.seed) % prefixes.length];

  for (const cluster of KEYWORD_CLUSTERS) {
    const hit = cluster.keywords.find((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(clean));
    if (hit) {
      const available = cluster.followUps.filter((q) => !askedSet.has(q.toLowerCase().trim()));
      if (available.length > 0) {
        const question = available[Math.abs(params.seed) % available.length];
        return { matchedKeyword: hit, reaction, question };
      }
    }
  }

  const unusedGeneral = GENERAL_BRIDGES.filter((q) => !askedSet.has(q.toLowerCase().trim()));
  if (unusedGeneral.length > 0) {
    return {
      matchedKeyword: null,
      reaction,
      question: unusedGeneral[Math.abs(params.seed) % unusedGeneral.length],
    };
  }
  return null;
}

export function getKeywordClusterCount(): number {
  return KEYWORD_CLUSTERS.length;
}
