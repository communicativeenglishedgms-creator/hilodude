export type Role = 'student' | 'admin';

export interface SafetyReportItem {
  id: string;
  userId: string | null;
  context: string;
  messageText: string;
  reason: string;
  createdAt: string;
}

export type StudentLevel = 'junior' | 'school' | 'college';

export type InstituteGoal =
  | 'IIT'
  | 'IIM'
  | 'NIT'
  | 'ISB'
  | 'Medical'
  | 'Top School'
  | 'Study Abroad'
  | 'General';

export type BuddyId =
  | 'balu'
  | 'luna_fox'
  | 'pixel_panda'
  | 'robo_buddy'
  | 'baby_dragon'
  | 'hoot_owl'
  | 'star_kid';

export type JudgeId =
  | 'professor_owl'
  | 'animal_zara'
  | 'animal_tara'
  | 'animal_bruno'
  | 'animal_misha'
  | 'animal_leo'
  | 'animal_pip'
  | 'judge_male'
  | 'judge_female'
  | 'judge_prof'
  | 'judge_karthik'
  | 'judge_meera'
  | 'judge_imran'
  | 'judge_priya'
  | 'judge_harpreet'
  | 'judge_lakshmi';

// New interviews always save 'english'. Old saved DB rows stay typed cleanly as string for read compatibility.
export type TopicType = 'english' | (string & {});

export type QuestionLimit = 3 | 5 | 6 | 8 | 9 | 12 | null; // null = Unlimited

export type AvatarEmotion =
  | 'neutral'
  | 'interested'
  | 'pleased'
  | 'thoughtful'
  | 'encouraging'
  | 'concerned'
  | 'surprised'
  | 'happy';

export type AvatarActivity =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'writing'
  | 'sipping';

export type HandGesture =
  | 'none'
  | 'open_palm'
  | 'count_one'
  | 'count_two'
  | 'count_three'
  | 'point'
  | 'shrug'
  | 'thumbs_up'
  | 'clap'
  | 'wave'
  | 'go_on_roll'
  | 'steepled'
  | 'chin_touch'
  | 'write_note'
  | 'raise_pause'
  | 'adjust_cuff'
  | 'turn_page';

export type Viseme = 'closed' | 'rest' | 'closed-smile' | 'aa' | 'ee' | 'oo' | 'uu' | 'fv' | 'mbp' | 'th';

export type GrammarTopic =
  | 'tenses'
  | 'articles'
  | 'prepositions'
  | 'subject-verb'
  | 'word choice'
  | 'filler'
  | 'grammar';

export type MistakeType =
  | 'tenses'
  | 'articles'
  | 'prepositions'
  | 'subject-verb'
  | 'word choice'
  | 'filler'
  | 'too short'
  | 'unclear'
  | 'off-topic'
  | 'grammar';

export interface CustomBuddyAsset {
  buddyId: BuddyId;
  imageUrl: string;
  label?: string;
}

export interface BuddyMeta {
  id: BuddyId;
  name: string;
  tagline: string;
  personality: string;
  catchphrase: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  voicePitch: number;
}

export interface JudgeMeta {
  id: JudgeId;
  name: string;
  title: string;
  department: string;
  voicePitch: number;
  voiceRate: number;
  personality?: string;
  pace?: 'relaxed' | 'steady' | 'brisk';
  strictness?: 'gentle' | 'balanced' | 'firm';
  voiceEnvKey?: string;
}

export type InterviewAnswerCategory =
  | 'strong'
  | 'partial'
  | 'vague'
  | 'off-topic'
  | 'dont_know'
  | 'clarification'
  | 'silence'
  | 'rude';

export type InterviewVisualMode = '2d' | '3d';

export interface ClassifiedTurnResult {
  category: InterviewAnswerCategory;
  evidence_from_answer: string;
  score: number;
  next_action: 'followup' | 'clarify' | 'redirect' | 'next' | 'close';
  reply: string;
  emotion: AvatarEmotion;
  summaryUpdate?: string;
  source: 'provider' | 'rule-based';
  needsRetry?: boolean;
  errorMessage?: string;
}

export interface User {
  id: string;
  usernameKey: string;
  displayName: string;
  role: Role;
  level: StudentLevel;
  goal: InstituteGoal;
  buddyId: BuddyId;
  weeklyGoal: number;
  xp: number;
  levelNumber: number;
  streak: number;
  streakFreeze: boolean;
  lastActiveDate: string;
  activeDates: string[];
  lastPracticeAt: string;
  onboardingDone: boolean;
  hasSeenTutorial: boolean;
  isChildAccount?: boolean;
  parentConsentAt?: string;
  disabled?: boolean;
  badges: string[];
  createdAt: string;
}

export interface CameraObservation {
  timestamp: string;
  eyeContact: 'good' | 'fair' | 'away';
  posture: 'upright' | 'slouching' | 'leaning';
  smile: 'warm' | 'neutral' | 'tense';
  notes: string;
}

export interface TurnEval {
  score: number;
  mistakes: Array<{
    original: string;
    corrected: string;
    explanation: string;
    type: string;
  }>;
  note: string;
  modelAnswer: string;
}

export interface InterviewTurnRecord {
  id: string;
  turnIndex: number;
  questionText: string;
  studentAnswer: string;
  isFollowUp: boolean;
  usedHint: boolean;
  typedFallback: boolean;
  skipped: boolean;
  durationSec: number;
  wpm: number;
  pauseCount: number;
  fillerCounts: Record<string, number>;
  evalJson: TurnEval | null;
}

export interface ResumableInterview {
  id: string;
  topicType: TopicType;
  subject: string;
  judgeId: JudgeId;
  outfitId?: string;
  questionLimit: QuestionLimit;
  currentIndex: number;
  summary: string;
  cameraNotes: CameraObservation[];
  durationSec: number;
  startedAt: string;
  turns: InterviewTurnRecord[];
}

export type InterviewTrack = 'school' | 'college' | 'job' | 'daily_life';

export interface InterviewSetupConfig {
  topicType: TopicType;
  topicId?: string;
  animalId?: string;
  difficulty?: 'easy' | 'normal' | 'hard';
  weakQuestions?: string[];
  interviewTrack?: InterviewTrack;
  subject?: string;
  questionLimit: QuestionLimit;
  cameraEnabled: boolean;
  audioOnly: boolean;
  typedMode: boolean;
  judgeId: JudgeId;
  outfitId?: string;
  visualMode?: InterviewVisualMode;
  resumeInterview?: ResumableInterview | null;
}

export interface Mistake {
  original: string;
  corrected: string;
  explanation: string;
  type: MistakeType;
  questionIndex?: number;
}

export interface SkillScores {
  grammar: number | null;
  vocabulary: number | null;
  fluency: number | null;
  clarity: number | null;
  confidence: number | null;
  relevance: number | null;
  bodyLanguage: number | null;
  timeManagement: number | null;
  depth: number | null;
}

export interface ReportTip {
  title: string;
  detail: string;
  exercise: string;
}

export interface ModelAnswer {
  question: string;
  answer: string;
}

export interface GroundedSource {
  url: string;
  title?: string;
}

export interface Report {
  id: string;
  interviewId: string;
  userId: string;
  userName: string;
  level: StudentLevel;
  goal: InstituteGoal;
  topicType: TopicType;
  subject: string;
  overallScore: number;
  scores: SkillScores;
  mistakes: Mistake[];
  fillerWords: Record<string, number>;
  wpm: number;
  pauses: number;
  avgAnswerWords: number;
  vocabVariety: number;
  strengths: string[];
  weaknesses: string[];
  tips: ReportTip[];
  modelAnswers: ModelAnswer[];
  coachSummary: string;
  webCoachAdvice?: string;
  webCoachSources?: GroundedSource[];
  nextPractice: string[];
  sharedWithTeacher: boolean;
  previousScore?: number;
  createdAt: string;
  isPartial?: boolean;
  pendingAiReview?: boolean;
  answerFeedback?: Array<{
    turnIndex: number;
    question: string;
    quote: string;
    whatWorked: string;
    whatToFix: string;
    betterVersion: string;
    microTip: string;
    relevanceScore: number;
    depthScore: number;
  }>;
  verdict?: {
    compositeScore: number;
    band: 'selected' | 'shortlisted' | 'not_selected_close' | 'not_selected_training' | 'too_short';
    verdictLabel: string;
    trainingStatus: 'trained' | 'almost_trained' | 'needs_training';
    trainingLabel: string;
    gateApplied?: string;
    likedWithQuotes: string[];
    concernsWithQuotes: string[];
    threeExactFixes: string[];
    sevenDayPlan: Array<{ day: number; focus: string; task: string; route: 'grammar-fix' | 'practice' | 'interview' }>;
    spokenSummary: string;
    disclaimer: string;
  };
}

export type QuizFormat =
  | 'mcq'
  | 'error_spotting'
  | 'sentence_improvement'
  | 'one_word'
  | 'idiom'
  | 'synonym'
  | 'antonym'
  | 'spelling'
  | 'fill_blank'
  | 'para_jumble'
  | 'cloze'
  | 'passage'
  | 'gk'
  | 'reorder_words'
  | 'listen_choose'
  | 'speak_answer';

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string] | string[];
  correctIndex: number;
  explanation: string;
  topic: string;
  format?: QuizFormat;
  level?: StudentLevel;
  passage?: string;
  words?: string[];
  answer?: string;
  listenText?: string;
  acceptKeywords?: string[];
  age?: StudentLevel;
  difficulty?: 'easy' | 'medium' | 'hard';
}

export interface Quiz {
  id: string;
  title: string;
  level: StudentLevel | 'all';
  topic: string;
  dueDate?: string;
  audienceType: 'all' | 'level' | 'selected';
  assignedStudentIds?: string[];
  questions: QuizQuestion[];
  status: 'draft' | 'published';
  isDaily?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  quizTitle: string;
  userId: string;
  userName: string;
  level: StudentLevel;
  isDaily: boolean;
  score: number;
  total: number;
  accuracy: number;
  answers: Array<{
    questionId: string;
    topic: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
  }>;
  completedAt: string;
}

export interface CustomInterviewQuestion {
  id: string;
  level: StudentLevel | 'all';
  topicType: TopicType;
  subject: string;
  question: string;
  followUp?: string;
  idealNote?: string;
  active: boolean;
  createdAt: string;
}

export interface GrammarProgress {
  topic: string;
  fixedCount: number;
  attemptCount: number;
  masteryPct: number;
  pendingMistakes: Mistake[];
  nextReviewDate: string;
}

export interface TeacherNote {
  id: string;
  toUserId: string;
  fromName: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'platinum';

export type BadgeCategory =
  | 'interview'
  | 'quiz'
  | 'words'
  | 'streak'
  | 'grammar'
  | 'level'
  | 'secret';

export interface Badge {
  id: string;
  name: string;
  description: string;
  kidsDescription: string;
  hint: string;
  category: BadgeCategory;
  tier: BadgeTier;
  color: string;
  accent: string;
  secret?: boolean;
  shape: 'shield' | 'hex' | 'star' | 'diamond' | 'medal' | 'ribbon' | 'crest' | 'octagon';
  icon:
    | 'mic'
    | 'flame'
    | 'book'
    | 'sparkles'
    | 'star'
    | 'trophy'
    | 'award'
    | 'trending'
    | 'zap'
    | 'clock'
    | 'heart'
    | 'crown'
    | 'target'
    | 'feather'
    | 'compass'
    | 'shield'
    | 'check'
    | 'gem'
    | 'moon'
    | 'sun'
    | 'bolt';
}

export interface WordEntry {
  word: string;
  partOfSpeech: string;
  meaning: string;
  pronunciation: string;
  synonyms: [string, string, string];
  antonyms: [string, string, string];
  examples: [string, string];
  interviewTip?: string;
  level: StudentLevel;
}

export interface SavedWordRecord {
  word: string;
  level: StudentLevel;
  savedAt: string;
}

export interface LearnedWordRecord {
  dateKey: string;
  word: string;
  level: StudentLevel;
  miniQuizDone: boolean;
  learnedAt: string;
}

export interface MedalRecord {
  id: string;
  title: string;
  period: string; // e.g. '2026-W51' or '2026-12'
  kind: 'weekly_top3' | 'most_improved' | 'monthly_champion' | 'word_leader';
  rank: number;
  awardedAt: string;
}

export interface XpBreakdownItem {
  label: string;
  xp: number;
}

export interface AppSettings {
  enableCamera: boolean;
  defaultQuestionCount: 5 | 8 | 12;
  textModel: string;
  fastModel: string;
  customBuddies: CustomBuddyAsset[];
  dailyAiInterviewLimit?: number;
  dailyFishSoftLimit?: number;
  hiddenWordIds?: string[];
}

export interface BankQuestion {
  id: string;
  question: string;
  followUp: string;
  modelOutline: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  frequencyTag: 'Frequently asked' | 'Common' | 'Occasional';
  level: StudentLevel | 'all';
}

export type QuestionProvenance = 'verified_pyq' | 'ai_practice' | 'admin_created';

export interface ManagedQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  tamilHint?: string;
  subject: string;
  topic: string;
  grammarConcept: string;
  exam: string;
  year: number | null;
  source: string;
  difficulty: 'easy' | 'medium' | 'hard';
  repeated?: boolean;
  provenance: QuestionProvenance;
  status: 'approved' | 'pending';
  createdAt: string;
}

export type AppRoute =
  | 'login'
  | 'onboarding'
  | 'home'
  | 'interview'
  | 'interview-live'
  | 'report'
  | 'learn'
  | 'practice'
  | 'scene-typing'
  | 'grammar-fix'
  | 'progress'
  | 'profile'
  | 'tamil-zone'
  | 'admin';

export type AdminTab =
  | 'overview'
  | 'users'
  | 'leaderboard'
  | 'weak-areas'
  | 'quizzes'
  | 'scene-levels'
  | 'words'
  | 'questions'
  | 'pyq'
  | 'inbox'
  | 'safety'
  | 'testing-lab'
  | 'settings';
