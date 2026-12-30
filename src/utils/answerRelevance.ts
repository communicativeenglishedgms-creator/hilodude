/**
 * Deterministic answer relevance classifier for HILO DUDE interviews.
 *
 * Strictly enforces:
 * - Six clear categories: relevant | partly_relevant | off_topic | too_short | unclear | rude
 * - Praise ONLY for `relevant` answers, naming the exact detail praised (`praisedDetail`).
 * - NEVER returns generic praise ("amazing input", "great answer", "awesome", etc.).
 * - `off_topic`: politely says it is off-topic and asks again.
 * - `too_short`: asks for a concrete example.
 * - `unclear`: politely asks the learner to rephrase clearly.
 * - `rude`: calm boundary and redirect (score 0).
 * - After 2 tries on the same question (`attemptCount >= 2`), moves on and scores low (0–2).
 * - Without Gemini, replies are neutral keyword-based responses — never praise.
 */

export type AnswerRelevanceCategory =
  | 'relevant'
  | 'partly_relevant'
  | 'off_topic'
  | 'too_short'
  | 'unclear'
  | 'rude';

export type LegacyInterviewCategory =
  | 'strong'
  | 'partial'
  | 'vague'
  | 'off-topic'
  | 'dont_know'
  | 'clarification'
  | 'silence'
  | 'rude';

export interface RelevanceClassification {
  category: AnswerRelevanceCategory;
  legacyCategory: LegacyInterviewCategory;
  /** 0–10 score strictly matching relevance quality */
  score: number;
  /** Specific detail quoted/named from the answer ONLY when `category === 'relevant'` */
  praisedDetail: string;
  /** Short, natural spoken reply (never generic praise; neutral when non-Gemini) */
  reply: string;
  /** True if interviewer should stay on the same question (attempt 1 of 2) */
  retrySameQuestion: boolean;
  /** True if 2 tries were reached and we are moving on with a low score */
  movedOnAfterMaxTries: boolean;
  /** Matched meaningful keywords between question/topic and answer */
  matchedKeywords: string[];
  /** Number of content words in the answer */
  contentWordCount: number;
}

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'else', 'when', 'at', 'by', 'for', 'with',
  'about', 'against', 'between', 'into', 'through', 'during', 'before', 'after', 'above', 'below',
  'to', 'from', 'up', 'down', 'in', 'out', 'on', 'off', 'over', 'under', 'again', 'further', 'once',
  'here', 'there', 'where', 'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more', 'most',
  'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very',
  'can', 'will', 'just', 'don', 'should', 'now', 'is', 'am', 'are', 'was', 'were', 'be', 'been',
  'being', 'have', 'has', 'had', 'do', 'does', 'did', 'would', 'could', 'shall', 'might', 'must',
  'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'you', 'your', 'yours', 'he', 'him', 'his',
  'she', 'her', 'hers', 'it', 'its', 'they', 'them', 'their', 'what', 'which', 'who', 'whom',
  'this', 'that', 'these', 'those', 'tell', 'say', 'said', 'one', 'two', 'get', 'got', 'like',
  'really', 'actually', 'well', 'also', 'yes', 'yeah', 'yep', 'no', 'nope', 'ok', 'okay', 'um',
  'uh', 'hmm', 'maybe', 'probably', 'think', 'know', 'want', 'make', 'give', 'take', 'go', 'going',
  'something', 'anything', 'everything', 'nothing', 'thing', 'things', 'time', 'way', 'day',
  'good', 'bad', 'nice', 'fine', 'great', 'best', 'better', 'feel', 'felt', 'always', 'never',
  'often', 'sometimes', 'please', 'question', 'answer', 'example', 'describe', 'explain', 'share',
  'talk', 'speak', 'recently', 'ever', 'most', 'favorite', 'favourite', 'preferred', 'prefer',
]);

const RUDE_PATTERNS: RegExp[] = [
  /\b(fuck|shit|bitch|asshole|bastard|dick|idiot|stupid|dumb|shut\s+up|screw\s+you|hate\s+you|moron|loser|go\s+to\s+hell|wtf|stfu)\b/i,
];

const UNCLEAR_PATTERNS: RegExp[] = [
  /^(idk|i\s*don'?t\s*know|don'?t\s*know|not\s*sure|no\s*idea|pass|skip|next|whatever|nothing|none|dunno|hmm+|uh+|um+|\.\.\.+|\?+)$/i,
  /\b(repeat\s+that|say\s+that\s+again|what\s+do\s+you\s+mean|i\s+don'?t\s+understand|confused|sorry\s*\?)\b/i,
];

const TOPIC_SEMANTIC_CLUSTERS: Record<string, string[]> = {
  hr: [
    'strength', 'weakness', 'goal', 'career', 'company', 'role', 'culture', 'salary', 'motivated',
    'motivation', 'value', 'values', 'feedback', 'learn', 'learning', 'growth', 'grow', 'improve',
    'pressure', 'stress', 'deadline', 'balance', 'hire', 'workplace', 'manager', 'colleague',
    'punctual', 'reliable', 'honest', 'flexible', 'organized', 'planned', 'schedule', 'passion',
    'achievement', 'proud', 'challenge', 'mistake', 'resolved', 'conflict', 'adapt', 'communication',
  ],
  job: [
    'project', 'work', 'job', 'role', 'experience', 'skill', 'skills', 'task', 'built', 'created',
    'managed', 'solved', 'result', 'results', 'metric', 'deadline', 'client', 'customer', 'team',
    'code', 'design', 'report', 'plan', 'budget', 'quality', 'deliver', 'delivered', 'leadership',
    'problem', 'solution', 'process', 'tool', 'software', 'data', 'research', 'goal', 'priority',
    'stakeholder', 'review', 'improved', 'reduced', 'increased', 'shipped', 'tested', 'career',
  ],
  college: [
    'study', 'studies', 'student', 'college', 'university', 'campus', 'degree', 'major', 'course',
    'subject', 'class', 'professor', 'teacher', 'lecture', 'exam', 'grade', 'research', 'lab',
    'library', 'club', 'society', 'hostel', 'assignment', 'thesis', 'project', 'scholarship',
    'academic', 'semester', 'notes', 'reading', 'science', 'engineering', 'arts', 'maths', 'history',
    'biology', 'computer', 'coding', 'group', 'presentation', 'career', 'future', 'learn', 'learned',
  ],
  academic: [
    'study', 'studies', 'student', 'college', 'university', 'campus', 'degree', 'major', 'course',
    'subject', 'class', 'professor', 'teacher', 'lecture', 'exam', 'grade', 'research', 'lab',
    'library', 'club', 'assignment', 'project', 'academic', 'semester', 'notes', 'reading', 'science',
    'presentation', 'career', 'future', 'learn', 'learned', 'school', 'book', 'books',
  ],
  teamwork: [
    'team', 'teammate', 'teammates', 'group', 'partner', 'collaborate', 'collaboration', 'together',
    'conflict', 'disagree', 'disagreement', 'listen', 'listening', 'help', 'helped', 'support',
    'share', 'shared', 'role', 'responsibility', 'trust', 'communication', 'meeting', 'feedback',
    'compromise', 'decision', 'deadline', 'lead', 'leader', 'member', 'members', 'coordinate',
    'organize', 'split', 'divide', 'task', 'tasks', 'project', 'goal', 'respect', 'calm', 'fair',
  ],
  debate: [
    'agree', 'disagree', 'believe', 'opinion', 'view', 'argument', 'reason', 'reasons', 'evidence',
    'fact', 'facts', 'however', 'although', 'because', 'therefore', 'benefit', 'benefits', 'risk',
    'risks', 'society', 'technology', 'school', 'schools', 'work', 'people', 'law', 'policy',
    'freedom', 'privacy', 'education', 'environment', 'climate', 'money', 'fair', 'unfair',
    'balance', 'impact', 'change', 'future', 'perspective', 'side', 'issue', 'problem', 'solution',
    'advantage', 'disadvantage', 'pros', 'cons', 'should', 'must', 'compare', 'important',
  ],
  opinions: [
    'agree', 'disagree', 'believe', 'opinion', 'view', 'reason', 'reasons', 'evidence', 'because',
    'however', 'although', 'benefit', 'risk', 'society', 'technology', 'people', 'education',
    'environment', 'fair', 'balance', 'impact', 'future', 'side', 'important', 'change',
  ],
  everyday: [
    'morning', 'evening', 'weekend', 'family', 'friend', 'friends', 'food', 'cook', 'cooking',
    'hobby', 'hobbies', 'music', 'movie', 'movies', 'book', 'books', 'travel', 'city', 'town',
    'home', 'walk', 'sport', 'sports', 'read', 'watch', 'enjoy', 'routine', 'sleep', 'work',
  ],
};

// Also map common word stems/synonyms so "worked" matches "work", "teams" matches "team", etc.
const CONCEPT_GROUPS: string[][] = [
  ['team', 'group', 'teammate', 'partner', 'collaborate', 'together', 'coworker', 'colleague', 'crew'],
  ['problem', 'issue', 'challenge', 'difficulty', 'bug', 'obstacle', 'conflict', 'disagreement', 'trouble'],
  ['solve', 'solved', 'fix', 'fixed', 'resolve', 'resolved', 'solution', 'handle', 'handled', 'overcome'],
  ['learn', 'learned', 'study', 'studied', 'skill', 'skills', 'improve', 'improved', 'grow', 'growth', 'practice'],
  ['plan', 'planned', 'schedule', 'priority', 'prioritize', 'organize', 'organized', 'deadline', 'calendar', 'list'],
  ['lead', 'leader', 'leadership', 'guide', 'guided', 'mentor', 'manage', 'managed', 'delegate', 'coordinate'],
  ['help', 'helped', 'support', 'supported', 'assist', 'assisted', 'contribute', 'share', 'shared'],
  ['time', 'deadline', 'late', 'early', 'hours', 'week', 'month', 'schedule', 'punctual', 'manage'],
  ['job', 'work', 'role', 'position', 'career', 'company', 'office', 'intern', 'internship', 'workplace'],
  ['college', 'university', 'school', 'class', 'course', 'degree', 'major', 'subject', 'campus', 'exam', 'lecture'],
  ['mistake', 'error', 'wrong', 'failed', 'failure', 'oops', 'regret', 'lesson', 'fixed'],
  ['strength', 'strong', 'excel', 'proud', 'achievement', 'success', 'accomplish', 'accomplished', 'result'],
  ['weakness', 'struggle', 'hard', 'difficult', 'nervous', 'shy', 'impatient', 'improve', 'working'],
  ['goal', 'future', 'dream', 'aim', 'aspire', 'plan', 'career', 'target', 'years'],
  ['stress', 'pressure', 'calm', 'breathe', 'focus', 'break', 'balance', 'overwhelmed', 'busy'],
  ['communicate', 'communication', 'listen', 'listening', 'explain', 'explained', 'speak', 'talk', 'clear', 'feedback'],
  ['agree', 'disagree', 'opinion', 'believe', 'argument', 'reason', 'evidence', 'perspective', 'view', 'side'],
  ['technology', 'phone', 'phones', 'internet', 'computer', 'online', 'digital', 'social', 'media', 'app', 'screen', 'ai'],
  ['money', 'salary', 'cost', 'price', 'paid', 'pay', 'budget', 'affordable', 'free', 'income', 'economy'],
  ['environment', 'climate', 'plastic', 'waste', 'energy', 'green', 'pollution', 'nature', 'earth', 'recycle'],
  ['book', 'read', 'reading', 'novel', 'library', 'story', 'author', 'notes'],
  ['friend', 'friends', 'family', 'parents', 'brother', 'sister', 'people', 'community', 'neighbor'],
  ['hobby', 'music', 'sport', 'cricket', 'football', 'game', 'games', 'draw', 'paint', 'cook', 'movie', 'travel'],
  ['feedback', 'criticism', 'advice', 'review', 'suggestion', 'coach', 'mentor'],
  ['change', 'adapt', 'flexible', 'new', 'shifted', 'moved', 'unexpected'],
];

const REASON_MARKERS = /\b(because|since|so\s+that|for\s+example|for\s+instance|when\s+i|once\s+i|one\s+time|last\s+year|last\s+month|last\s+week|in\s+my|at\s+my|first|then|finally|after\s+that|result|learned|decided|helped|solved|agreed|disagreed|however|although|while|therefore)\b/i;

function stemSimple(word: string): string {
  const w = word.toLowerCase();
  if (w.length <= 4) return w;
  if (w.endsWith('ing') && w.length > 5) return w.slice(0, -3);
  if (w.endsWith('ies') && w.length > 5) return `${w.slice(0, -3)}y`;
  if (w.endsWith('ed') && w.length > 4) return w.slice(0, -2);
  if (w.endsWith('es') && w.length > 4) return w.slice(0, -2);
  if (w.endsWith('s') && w.length > 4 && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

export function extractContentWords(text: string): string[] {
  return String(text || '')
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^a-z0-9\s']/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^'+|'+$/g, ''))
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));
}

function expandWithConcepts(words: string[]): Set<string> {
  const expanded = new Set<string>();
  for (const raw of words) {
    const w = raw.toLowerCase();
    const stem = stemSimple(w);
    expanded.add(w);
    expanded.add(stem);
    for (const grp of CONCEPT_GROUPS) {
      if (grp.some((g) => g === w || stemSimple(g) === stem)) {
        for (const member of grp) {
          expanded.add(member);
          expanded.add(stemSimple(member));
        }
      }
    }
  }
  return expanded;
}

/** Detect random keyboard mashing, repeated letters, or consonant-only gibberish. */
export function isRandomOrGibberish(rawText: string): boolean {
  const clean = String(rawText || '').trim();
  if (!clean) return false;
  const tokens = clean
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return true; // punctuation/symbols only

  // Repeated identical single token like "bla bla bla" or "aaa aaa"
  if (tokens.length >= 2 && new Set(tokens).size === 1) {
    if (tokens[0].length <= 4) return true;
  }

  let gibberishTokens = 0;
  for (const tok of tokens) {
    if (/^\d+$/.test(tok)) continue;
    if (/(.)\1{3,}/.test(tok)) {
      gibberishTokens++;
      continue;
    }
    if (/^(asdf|qwer|zxcv|hjkl|yuio|bnmv|fghj|dfgh|jkl|lkjh|poiuy|mnbv|blah|blab|asdfg|qwerty)+$/i.test(tok)) {
      gibberishTokens++;
      continue;
    }
    // Very long token with almost no vowels
    if (tok.length >= 5) {
      const vowels = (tok.match(/[aeiouy]/g) || []).length;
      if (vowels === 0 || (tok.length >= 7 && vowels / tok.length < 0.17)) {
        gibberishTokens++;
        continue;
      }
    }
    // 5+ consecutive consonants
    if (/[bcdfghjklmnpqrstvwxz]{5,}/.test(tok)) {
      gibberishTokens++;
    }
  }

  return gibberishTokens / tokens.length >= 0.5;
}

/** Pick the most concrete, informative detail word/phrase from an answer to reference explicitly. */
function pickSpecificDetail(answerWords: string[], matchedKeywords: string[]): string {
  const preferred = matchedKeywords.filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
  if (preferred.length > 0) {
    preferred.sort((a, b) => b.length - a.length);
    return preferred[0];
  }
  const fallback = answerWords.filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
  if (fallback.length > 0) {
    fallback.sort((a, b) => b.length - a.length);
    return fallback[0];
  }
  return matchedKeywords[0] || '';
}

function mapLegacyCategory(cat: AnswerRelevanceCategory, isEmpty: boolean): LegacyInterviewCategory {
  if (isEmpty) return 'silence';
  switch (cat) {
    case 'relevant':
      return 'strong';
    case 'partly_relevant':
      return 'partial';
    case 'off_topic':
      return 'off-topic';
    case 'too_short':
      return 'vague';
    case 'unclear':
      return 'clarification';
    case 'rude':
      return 'rude';
  }
}

export interface ClassifyAnswerInput {
  question: string;
  answer: string;
  topicId?: string;
  /** 1-indexed attempt on THIS question (1 = first try, 2+ = second try -> move on & score low) */
  attemptCount?: number;
  /** Optional true when called in offline/non-Gemini fallback mode (enforces strictly neutral replies) */
  neutralOnly?: boolean;
}

export function classifyInterviewAnswer(input: ClassifyAnswerInput): RelevanceClassification {
  const rawAnswer = String(input.answer || '').trim();
  const question = String(input.question || '').trim();
  const topicKey = String(input.topicId || 'everyday').toLowerCase();
  const attemptCount = Math.max(1, Number(input.attemptCount || 1));
  const neutralOnly = Boolean(input.neutralOnly);

  const finalize = (
    category: AnswerRelevanceCategory,
    rawScore: number,
    praisedDetail: string,
    retryReply: string,
    moveOnReply: string,
    matchedKeywords: string[],
    contentWordCount: number,
    isEmpty = false
  ): RelevanceClassification => {
    const canRetry = category !== 'relevant' && category !== 'partly_relevant';
    const movedOnAfterMaxTries = canRetry && attemptCount >= 2;
    const retrySameQuestion = canRetry && attemptCount < 2;
    const finalScore = movedOnAfterMaxTries ? Math.min(rawScore, 2) : rawScore;
    const reply = movedOnAfterMaxTries ? moveOnReply : retryReply;

    return {
      category,
      legacyCategory: mapLegacyCategory(category, isEmpty),
      score: Math.max(0, Math.min(10, Math.round(finalScore))),
      praisedDetail: category === 'relevant' ? praisedDetail : '',
      reply,
      retrySameQuestion,
      movedOnAfterMaxTries,
      matchedKeywords,
      contentWordCount,
    };
  };

  // 1. Empty / silence
  if (!rawAnswer) {
    return finalize(
      'unclear',
      0,
      '',
      'I did not catch an answer there. Please share a brief response to this question.',
      'No problem, we will note this one as skipped and move to the next question.',
      [],
      0,
      true
    );
  }

  // 2. Rude / disrespectful language
  if (RUDE_PATTERNS.some((re) => re.test(rawAnswer))) {
    return finalize(
      'rude',
      0,
      '',
      'Let us keep this conversation respectful. Please answer the question professionally.',
      'Let us keep things respectful and move on to the next question.',
      [],
      0
    );
  }

  // 3. Random / gibberish / symbol mash
  if (isRandomOrGibberish(rawAnswer)) {
    return finalize(
      'unclear',
      0,
      '',
      'That did not come through clearly. Could you rephrase your answer in a clear sentence?',
      'That still was not clear, so let us move on to the next question.',
      [],
      0
    );
  }

  const allWords = rawAnswer.split(/\s+/).filter(Boolean);
  const contentWords = extractContentWords(rawAnswer);

  // 4. Explicit "I don't know" / unclear / repeat request
  if (UNCLEAR_PATTERNS.some((re) => re.test(rawAnswer))) {
    return finalize(
      'unclear',
      1,
      '',
      'That is okay. Could you try putting your thoughts into one simple sentence, or share your best guess?',
      'No worries, we will move on to the next question for now.',
      [],
      contentWords.length
    );
  }

  // 5. Compute semantic keyword overlap against question + topic
  const qContent = extractContentWords(question);
  const topicWords = TOPIC_SEMANTIC_CLUSTERS[topicKey] || TOPIC_SEMANTIC_CLUSTERS.everyday;
  const qExpanded = expandWithConcepts(qContent);
  const topicExpanded = new Set(topicWords.map((w) => stemSimple(w)));

  const matchedQuestion: string[] = [];
  const matchedTopic: string[] = [];
  for (const w of contentWords) {
    const s = stemSimple(w);
    if (qExpanded.has(w) || qExpanded.has(s)) {
      if (!matchedQuestion.includes(w)) matchedQuestion.push(w);
    } else if (topicExpanded.has(s) || topicWords.includes(w)) {
      if (!matchedTopic.includes(w)) matchedTopic.push(w);
    }
  }
  const allMatched = [...matchedQuestion, ...matchedTopic];

  // 6. Too short (under 5 real words or under 2 content words)
  if (allWords.length < 5 || contentWords.length < 2) {
    return finalize(
      'too_short',
      2,
      '',
      'That is a bit brief. Could you give one concrete example or explain why?',
      'That answer stayed very brief, so we will note it and move to the next question.',
      allMatched,
      contentWords.length
    );
  }

  // 7. Off-topic: reasonable length sentence, but ZERO meaningful overlap with question or topic
  const hasQuestionLink = matchedQuestion.length >= 1;
  const hasTopicLink = matchedTopic.length >= 2 || (matchedTopic.length >= 1 && qContent.length === 0);
  if (!hasQuestionLink && !hasTopicLink) {
    return finalize(
      'off_topic',
      1,
      '',
      'That sounds off-topic for this question. Please focus on what I asked and try once more.',
      'That still did not answer the question asked, so let us move on to the next one.',
      [],
      contentWords.length
    );
  }

  // 8. Partly relevant vs Relevant
  const hasReasonOrDetail = REASON_MARKERS.test(rawAnswer);
  const isWellDeveloped = allWords.length >= 9 && contentWords.length >= 4;
  const distinctMatched = new Set(allMatched.map((w) => stemSimple(w))).size;
  const isRelevant =
    (matchedQuestion.length >= 1 && isWellDeveloped && (hasReasonOrDetail || distinctMatched >= 3)) ||
    (matchedQuestion.length >= 2 && allWords.length >= 10 && contentWords.length >= 4) ||
    (matchedTopic.length >= 3 && isWellDeveloped && hasReasonOrDetail);

  if (isRelevant) {
    const detail = pickSpecificDetail(contentWords, matchedQuestion.length > 0 ? matchedQuestion : matchedTopic);
    const score = Math.min(10, 7 + (hasReasonOrDetail ? 1 : 0) + (allWords.length >= 18 ? 1 : 0) + (matchedQuestion.length >= 2 ? 1 : 0));
    const reply = neutralOnly
      ? detail
        ? `Noted — you mentioned ${detail}. Let us continue to the next question.`
        : 'Noted. Let us continue to the next question.'
      : detail
        ? `Good detail about ${detail} — that directly answers the question.`
        : 'Good point — that directly answers the question.';
    return finalize('relevant', score, detail, reply, reply, allMatched, contentWords.length);
  }

  // Partly relevant: touches the topic/question, needs a bit more depth or directness
  const partialScore = allWords.length >= 7 ? 5 : 4;
  const partialReply = neutralOnly
    ? 'That touches on the topic, though it could be more specific.'
    : 'That relates partly to the question, though adding a specific example would make it clearer.';
  return finalize('partly_relevant', partialScore, '', partialReply, partialReply, allMatched, contentWords.length);
}
