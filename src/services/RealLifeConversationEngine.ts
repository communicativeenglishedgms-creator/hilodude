import { getScenarioDetails, type ScenarioDef } from '@/src/constants/scenarios';

export type ConversationMode = 'guided' | 'natural' | 'challenge';

export type LearnerIntent =
  | 'greeting'
  | 'price_inquiry'
  | 'time_inquiry'
  | 'location_inquiry'
  | 'polite_request'
  | 'question'
  | 'complaint_problem'
  | 'detail_answer'
  | 'thanks_closing'
  | 'off_topic'
  | 'short_unclear';

export interface ConversationMemory {
  mentionedPlaces: string[];
  mentionedItems: string[];
  mentionedPreferences: string[];
  learnerName: string | null;
  usedReplies: string[];
  completedTaskIds: string[];
  askedFollowUpTopics: string[];
  turnCount: number;
  twistInjected: boolean;
}

export interface EngineTurnResult {
  reply: string;
  intent: LearnerIntent;
  relevant: boolean;
  usedPolite: boolean;
  askedQuestion: boolean;
  newlyDoneIds: string[];
  extractedEntities: string[];
  microFeedback: string;
  suggestedCorrection: string | null;
  nextHint: string | null;
  memory: ConversationMemory;
  usedFallbackNotice: boolean;
}

export function createConversationMemory(): ConversationMemory {
  return {
    mentionedPlaces: [],
    mentionedItems: [],
    mentionedPreferences: [],
    learnerName: null,
    usedReplies: [],
    completedTaskIds: [],
    askedFollowUpTopics: [],
    turnCount: 0,
    twistInjected: false,
  };
}

const KNOWN_PLACES = [
  'japan', 'delhi', 'mumbai', 'chennai', 'madurai', 'pune', 'bangalore', 'bengaluru',
  'hyderabad', 'kolkata', 'london', 'paris', 'market', 'park', 'library', 'museum',
  'beach', 'temple', 'station', 'school', 'college', 'hospital', 'bakery', 'mall', 'lake',
];

const KNOWN_ITEMS = [
  'tomato', 'tomatoes', 'onion', 'onions', 'potato', 'potatoes', 'banana', 'bananas',
  'dosa', 'idli', 'rice', 'pulao', 'paneer', 'pasta', 'soup', 'cake', 'pizza', 'juice',
  'book', 'storybook', 'comic', 'dictionary', 'parcel', 'letter', 'stamp', 'gift',
  'bag', 'backpack', 'wallet', 'phone', 'bicycle', 'ticket', 'shirt', 'shoes', 'jacket',
];

const OFF_TOPIC_WORDS = [
  'movie', 'anime', 'cartoon', 'youtube', 'instagram', 'cricket match', 'video game',
  'superhero', 'alien', 'dinosaur', 'sleepy', 'bored', 'funny video', 'yesterday i watched',
  'tv show', 'netflix', 'minecraft', 'pubg', 'free fire',
];

const POLITE_REGEX = /\b(please|thank|thanks|excuse me|sorry|could you|may i|would like|would you|good morning|good afternoon|good evening|namaste|vanakkam|pardon)\b/i;

function extractEntities(text: string): { places: string[]; items: string[]; name: string | null; prefs: string[] } {
  const lower = text.toLowerCase();
  const places = KNOWN_PLACES.filter((p) => new RegExp(`\\b${p}\\b`, 'i').test(lower));
  const items = KNOWN_ITEMS.filter((it) => new RegExp(`\\b${it}\\b`, 'i').test(lower));
  const nameMatch = text.match(/\b(?:my name is|i am|i'm|call me|myself)\s+([A-Z][a-z]{1,18})/i);
  const name =
    nameMatch && !['looking', 'going', 'feeling', 'trying', 'here', 'ready', 'happy', 'sorry', 'late', 'hungry', 'interested', 'fine', 'good', 'well', 'from', 'sending', 'buying', 'asking', 'calling', 'studying', 'applying', 'working'].includes(nameMatch[1].toLowerCase())
      ? nameMatch[1]
      : null;

  const prefs: string[] = [];
  if (/\bwindow seat|window\b/i.test(lower)) prefs.push('a window seat');
  if (/\baisle seat|aisle\b/i.test(lower)) prefs.push('an aisle seat');
  if (/\bmild|less spicy|not too spicy\b/i.test(lower)) prefs.push('mild spice');
  if (/\bmedium|large|small\b/i.test(lower)) {
    const sm = lower.match(/\b(small|medium|large)\b/);
    if (sm) prefs.push(`${sm[1]} size`);
  }
  if (/\bspeed post\b/i.test(lower)) prefs.push('Speed Post');
  if (/\bvegetarian|veg\b/i.test(lower)) prefs.push('vegetarian food');
  if (/\bquiet\b/i.test(lower)) prefs.push('a quiet spot');
  return { places, items, name, prefs };
}

function detectGrammarCorrection(text: string): { feedback: string; correction: string | null } {
  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();

  if (/\bmyself\s+[a-z]/i.test(lower)) {
    return {
      feedback: 'Tip: Instead of "Myself...", introduce yourself with "I am..." or "My name is...".',
      correction: trimmed.replace(/\bmyself\s+/i, 'I am '),
    };
  }
  if (/\bgive me\s+(water|ticket|bill|bag|book|menu)/i.test(lower) && !/please|could/i.test(lower)) {
    return {
      feedback: 'Polite upgrade! Add "Could I please have..." instead of "Give me...".',
      correction: trimmed.replace(/\bgive me\s+/i, 'Could I please have '),
    };
  }
  if (/\bi have\s+(hungry|fever|cold|cough|tired)\b/i.test(lower)) {
    const w = lower.match(/\bi have\s+(hungry|fever|cold|cough|tired)\b/i)?.[1] || '';
    if (w === 'hungry' || w === 'tired') {
      return {
        feedback: `Tiny grammar fix: say "I am ${w}", not "I have ${w}".`,
        correction: trimmed.replace(new RegExp(`i have ${w}`, 'i'), `I am ${w}`),
      };
    }
  }
  if (/\bi want\s+(to\s+)?(buy|order|book|open|send)/i.test(lower) && !/would like|please/i.test(lower)) {
    return {
      feedback: 'Smooth upgrade: "I would like to..." sounds warmer than "I want to...".',
      correction: trimmed.replace(/\bi want\b/i, 'I would like'),
    };
  }
  if (/\bwhat\s+is\s+the\s+price\s+of\b/i.test(lower) || /\bhow much\b/i.test(lower)) {
    return { feedback: 'Great, clear question! Very easy to understand.', correction: null };
  }
  if (trimmed.split(/\s+/).length >= 6 && POLITE_REGEX.test(lower)) {
    return { feedback: 'Polite, complete sentence — nice confidence!', correction: null };
  }
  if (trimmed.split(/\s+/).length < 3) {
    return {
      feedback: 'Try adding 2–3 more words to make a full polite sentence.',
      correction: null,
    };
  }
  return { feedback: 'Clear meaning! Keep building full sentences.', correction: null };
}

function classifyIntent(text: string, scene: ScenarioDef): { intent: LearnerIntent; relevant: boolean } {
  const lower = text.toLowerCase().trim();
  const words = lower.split(/\s+/).filter(Boolean);
  if (words.length < 2) return { intent: 'short_unclear', relevant: false };

  const taskHit = scene.tasks.some((t) => t.keywords.some((kw) => lower.includes(kw)));
  const offTopicHit = OFF_TOPIC_WORDS.some((p) => lower.includes(p)) && !taskHit && scene.id !== 'meeting_friends' && scene.id !== 'birthday_party';

  if (offTopicHit) return { intent: 'off_topic', relevant: false };
  if (/\b(thank|thanks|bye|goodbye|see you|have a nice day|all set|that is all)\b/i.test(lower) && words.length >= 2) {
    return { intent: 'thanks_closing', relevant: true };
  }
  if (/\b(how much|price|cost|rate|fare|discount|fee|charge|total|bill|rupee)\b/i.test(lower)) {
    return { intent: 'price_inquiry', relevant: true };
  }
  if (/\b(what time|when|how long|minutes|hours|open|close|late|delay|due date|deadline)\b/i.test(lower)) {
    return { intent: 'time_inquiry', relevant: true };
  }
  if (/\b(where|which floor|which platform|which gate|direction|left|right|straight|map|shelf|bay|counter)\b/i.test(lower)) {
    return { intent: 'location_inquiry', relevant: true };
  }
  if (/\b(broken|wrong|lost|missing|late|dirty|cold|problem|complaint|help|stuck)\b/i.test(lower)) {
    return { intent: 'complaint_problem', relevant: true };
  }
  if (/\b(hi|hello|hey|good morning|good afternoon|good evening|namaste|vanakkam|happy birthday)\b/i.test(lower) && words.length <= 5 && !taskHit) {
    return { intent: 'greeting', relevant: true };
  }
  if (text.includes('?') || /\b(can|could|may|do you|does|is there|are there|would you|what|which|how|why)\b/i.test(lower)) {
    return { intent: POLITE_REGEX.test(lower) ? 'polite_request' : 'question', relevant: taskHit || words.length >= 3 };
  }
  if (taskHit || words.length >= 4) {
    return { intent: POLITE_REGEX.test(lower) ? 'polite_request' : 'detail_answer', relevant: true };
  }
  return { intent: 'short_unclear', relevant: false };
}

function pickUnique(candidates: string[], used: string[], fallbackSuffix: string): string {
  for (const c of candidates) {
    if (!used.includes(c)) return c;
  }
  const base = candidates[used.length % Math.max(1, candidates.length)] || 'Tell me a little more about that!';
  return used.includes(base) ? `${base} ${fallbackSuffix}` : base;
}

/**
 * Intelligent context-aware offline conversation engine for all 20 Real-Life Talk scenarios.
 * Recognizes intent, extracts entities, remembers earlier turns, bridges off-topic answers
 * naturally without looping, and adapts to Guided / Natural / Challenge modes.
 */
export function runRealLifeTurn(
  scene: ScenarioDef,
  userText: string,
  prevMemory: ConversationMemory,
  mode: ConversationMode = 'natural'
): EngineTurnResult {
  const cleanText = userText.trim();
  const lower = cleanText.toLowerCase();
  const usedPolite = POLITE_REGEX.test(lower);
  const askedQuestion = cleanText.includes('?') || /\b(what|which|where|when|how|why|can|could|may|do you|does|is there|are there)\b/i.test(lower);

  const entities = extractEntities(cleanText);
  const { intent, relevant } = classifyIntent(cleanText, scene);
  const { feedback: microFeedback, correction: suggestedCorrection } = detectGrammarCorrection(cleanText);

  const newlyDoneIds: string[] = [];
  for (const task of scene.tasks) {
    if (!prevMemory.completedTaskIds.includes(task.id)) {
      if (task.keywords.some((kw) => lower.includes(kw))) {
        newlyDoneIds.push(task.id);
      }
    }
  }

  const nextCompleted = [...prevMemory.completedTaskIds, ...newlyDoneIds];
  const remainingTask = scene.tasks.find((t) => !nextCompleted.includes(t.id)) || null;
  const nextPlaces = Array.from(new Set([...prevMemory.mentionedPlaces, ...entities.places]));
  const nextItems = Array.from(new Set([...prevMemory.mentionedItems, ...entities.items]));
  const nextPrefs = Array.from(new Set([...prevMemory.mentionedPreferences, ...entities.prefs]));
  const nextName = entities.name || prevMemory.learnerName;
  const nextTurn = prevMemory.turnCount + 1;

  // Build natural, contextual, non-repeating reply
  const candidates: string[] = [];
  const nameTag = nextName ? `, ${nextName}` : '';
  const latestPlace = entities.places[0] || '';
  const latestItem = entities.items[0] || '';
  const latestPref = entities.prefs[0] || '';

  // 1. Natural off-topic bridging (NEVER simply repeat the old question verbatim!)
  if (intent === 'off_topic') {
    const topicAck =
      /anime|japan/i.test(lower)
        ? `Japan and anime sound awesome! That would be a really fun trip${nameTag}!`
        : /movie|show|netflix/i.test(lower)
        ? `Haha sounds like you had a really fun time watching that${nameTag}!`
        : /game|cricket|minecraft|pubg|free fire/i.test(lower)
        ? `Ooh nice, games are super fun to unwind with${nameTag}!`
        : `That’s an interesting thought${nameTag}! Thanks for sharing it with me.`;
    const bridge = remainingTask
      ? `Back here at the ${scene.title.toLowerCase()}, ${remainingTask.label.toLowerCase()} — what would you like to say?`
      : `Anyway, before we wrap up at the ${scene.title.toLowerCase()}, is there anything else I can help you with?`;
    candidates.push(`${topicAck} ${bridge}`);
  }

  // 2. Entity-aware personalised follow-ups (memory!)
  if (latestPlace && intent !== 'off_topic') {
    if (scene.id === 'railway' || scene.id === 'bus_stand' || scene.id === 'airport') {
      candidates.push(
        `${capitalize(latestPlace)}! Nice choice${nameTag}. Are you travelling alone or with family, and do you prefer ${latestPref || 'a window seat'}?`
      );
    } else if (scene.id === 'meeting_friends') {
      candidates.push(
        `${capitalize(latestPlace)} sounds fascinating${nameTag}! What would you like to see or do first there?`
      );
    } else {
      candidates.push(
        `Got it — ${capitalize(latestPlace)}! That helps a lot. ${remainingTask ? `Next, would you like to ${remainingTask.label.toLowerCase()}?` : 'Anything else you want to check?'}`
      );
    }
  }

  if (latestItem && intent !== 'off_topic') {
    const itemLine =
      latestItem === 'gift'
        ? `How thoughtful! A gift is always exciting — who is it for, and what do they enjoy most?`
        : latestItem === 'backpack' || latestItem === 'bag' || latestItem === 'wallet' || latestItem === 'phone'
        ? `I understand — losing a ${latestItem} feels stressful. What colour is it, and where did you last remember having it?`
        : `Great pick — ${latestItem}${latestPref ? ` (${latestPref})` : ''}! ${scene.offlineReplies.priceOrInfo[0]}`;
    candidates.push(itemLine);
  }

  // 3. Challenge Mode unexpected twist once mid-conversation
  let twistInjected = prevMemory.twistInjected;
  const challengeTwistText = getScenarioDetails(scene).unexpectedTwist;
  if (mode === 'challenge' && !twistInjected && nextTurn === 2 && challengeTwistText && intent !== 'thanks_closing') {
    twistInjected = true;
    candidates.unshift(`Quick twist! ${challengeTwistText}`);
  }

  // 4. Intent-specific scenario replies
  if (intent === 'thanks_closing') {
    candidates.push(...scene.offlineReplies.closing);
  } else if (intent === 'short_unclear') {
    candidates.push(
      mode === 'guided'
        ? `No worries${nameTag}! Could you say a full sentence? For example: “${remainingTask?.hintPhrase || scene.keyPhrases[0]}”`
        : scene.offlineReplies.clarify[nextTurn % scene.offlineReplies.clarify.length]
    );
  } else if (intent === 'greeting') {
    candidates.push(
      `Hello${nameTag}! Great to hear from you. ${remainingTask ? `How can I help? Try asking to ${remainingTask.label.toLowerCase()}.` : 'What can I assist you with today?'}`
    );
  } else if (intent === 'price_inquiry' || intent === 'time_inquiry' || intent === 'location_inquiry') {
    candidates.push(...scene.offlineReplies.priceOrInfo);
  } else if (usedPolite) {
    candidates.push(...scene.offlineReplies.polite);
  } else if (intent === 'complaint_problem') {
    candidates.push(
      `Thank you for telling me calmly${nameTag}. Let’s sort that out right away — could you share one extra detail so I can help faster?`
    );
  } else {
    candidates.push(...scene.offlineReplies.general);
  }

  // 5. Guided mode gentle nudge for next undone task (only if not closing & not repeating)
  let reply = pickUnique(candidates, prevMemory.usedReplies, 'What else would you like to mention?');
  if (mode === 'guided' && remainingTask && intent !== 'thanks_closing' && intent !== 'short_unclear' && !reply.toLowerCase().includes(remainingTask.keywords[0])) {
    reply += ` (Next goal: ${remainingTask.label}.)`;
  }

  const nextHint =
    mode === 'challenge'
      ? null
      : remainingTask
      ? remainingTask.hintPhrase
      : scene.usefulPhrases[nextTurn % scene.usefulPhrases.length] || null;

  const updatedMemory: ConversationMemory = {
    mentionedPlaces: nextPlaces,
    mentionedItems: nextItems,
    mentionedPreferences: nextPrefs,
    learnerName: nextName,
    usedReplies: [...prevMemory.usedReplies.slice(-12), reply],
    completedTaskIds: nextCompleted,
    askedFollowUpTopics: [...prevMemory.askedFollowUpTopics, intent],
    turnCount: nextTurn,
    twistInjected,
  };

  return {
    reply,
    intent,
    relevant,
    usedPolite,
    askedQuestion,
    newlyDoneIds,
    extractedEntities: [...entities.places, ...entities.items, ...entities.prefs, ...(entities.name ? [entities.name] : [])],
    microFeedback,
    suggestedCorrection,
    nextHint,
    memory: updatedMemory,
    usedFallbackNotice: false,
  };
}

function capitalize(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}
