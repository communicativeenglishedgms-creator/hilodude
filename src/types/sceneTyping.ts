export type SceneVideoProvider = 'youtube' | 'html5' | 'speech';

export type SceneLevelStatus = 'ready' | 'needs_source' | 'draft';

export type SceneDifficulty = 'easy' | 'medium' | 'hard';

export type SceneAgeRating = 'all' | '13+' | '16+';

export type SceneEmbedStatus = 'ok' | 'failed' | 'unchecked';

export type SceneBlankDensity = 'easy' | 'normal' | 'hard';
export type CinemaModeId = 'fill_blanks' | 'full_hints' | 'listen_type';
export type ScenePlayMode = 'easy' | 'expert' | CinemaModeId;

export const DEFAULT_SCENE_GENRES = [
  'Animation',
  'Family',
  'Students',
  'Crime thriller',
  'Horror',
] as const;

export interface SceneTranslationMap {
  ta?: string;
  hi?: string;
  es?: string;
  fr?: string;
  [lang: string]: string | undefined;
}

export interface SceneLine {
  id: string;
  levelId: string;
  lineIndex: number;
  startSec: number;
  endSec: number;
  speaker: string;
  text: string;
  /** Ratio 0.25 to 1.0 overriding level default if set */
  blankRatio?: number;
  /** Optional explicit word indices to blank (Easy mode) */
  blankWordIndices?: number[];
  /** Optional explicit word indices to blank (Expert mode) */
  expertBlankWordIndices?: number[];
  translations: SceneTranslationMap;
  hint?: string;
}

export interface SceneLevel {
  id: string;
  orderIndex: number;
  slug: string;
  title: string;
  sourceFilm: string;
  description: string;
  difficulty: SceneDifficulty;
  /** Percentage of words blanked: 25 to 100 */
  blankPercent: number;
  /** Primary genre used for filtering & per-genre unlocking */
  genre: string;
  /** Optional additional genre tags shown as filters */
  genres: string[];
  ageRating: SceneAgeRating;
  contentNote?: string;
  /** Segment boundaries in seconds (must span 50–120s for published movie scenes) */
  clipStart: number;
  clipEnd: number;
  /** Admin global timing offset in seconds (-2.0 to +2.0) to nudge sync */
  timingOffsetSec?: number;
  /** Optional editable peak applause timestamp in seconds (null/undefined = unset) */
  peakTimeSec?: number | null;
  provider: SceneVideoProvider;
  /** Real YouTube 11-char ID ONLY — empty string until admin adds one */
  youtubeVideoId: string;
  /** Self-hosted / direct MP4 or WebM URL (optional) */
  videoUrl: string;
  embedStatus: SceneEmbedStatus;
  embedNote?: string;
  status: SceneLevelStatus;
  /** Only published + valid levels are ever returned to students */
  published: boolean;
  /** True only for Hilo's own original practice lines (never movie dialogue) */
  isOriginalPractice: boolean;
  /** Minimum accuracy % (70) to unlock next level in the same genre */
  unlockThreshold: number;
  durationSec: number;
  tags: string[];
  lines: SceneLine[];
  updatedAt?: string;
}

export interface SceneProgressRecord {
  levelId: string;
  unlocked: boolean;
  bestAccuracy: number;
  bestScore: number;
  stars: 0 | 1 | 2 | 3;
  expertBestAccuracy?: number;
  expertBestScore?: number;
  expertStars?: 0 | 1 | 2 | 3;
  attemptsCount: number;
  lastLineIndex: number;
  resumeDraftJson: string;
  completedAt: string;
  updatedAt: string;
}

export interface SceneAttemptRecord {
  id: string;
  levelId: string;
  levelTitle: string;
  mode?: ScenePlayMode;
  accuracy: number;
  wpm?: number;
  score: number;
  xpEarned: number;
  maxCombo: number;
  hintsUsed: number;
  skippedCount: number;
  totalChars: number;
  wrongChars: number;
  stars: 0 | 1 | 2 | 3;
  missedWords: string[];
  durationSec: number;
  completedAt: string;
}

export interface SceneHealthIssue {
  levelId: string;
  title: string;
  ok: boolean;
  status: SceneLevelStatus;
  published?: boolean;
  embedStatus?: SceneEmbedStatus;
  lineCount: number;
  issues: string[];
}

export interface SceneProgressCardSummary {
  headline: string;
  compliment: string;
  compliments?: string[];
  weakness: string;
  weaknesses?: string[];
  tip: string;
  tips?: string[];
  source: 'provider' | 'rule-based';
}

export interface SceneTranscriptUploadResult {
  fileName: string;
  matchedLevelId?: string;
  matchedTitle?: string;
  status: 'published' | 'draft' | 'unmatched' | 'error';
  lineCount: number;
  clipStart: number;
  clipEnd: number;
  reasons: string[];
}

export interface SceneEmbedCheckResult {
  ok: boolean;
  videoId: string;
  status: SceneEmbedStatus;
  httpStatus?: number;
  title?: string;
  authorName?: string;
  thumbnailUrl?: string;
  note: string;
}
