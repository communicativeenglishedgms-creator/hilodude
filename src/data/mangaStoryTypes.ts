export type MangaGenreId =
  | 'adventure'
  | 'battle'
  | 'coming-of-age'
  | 'winter-journey'
  | 'satire'
  | 'slice-of-life'
  | 'mystery'
  | 'supernatural';

export interface MangaPalette {
  paper: string;
  panel: string;
  ink: string;
  muted: string;
  accent: string;
  accentText: string;
  rule: string;
}

export interface MangaPanelSlot {
  id: string;
  caption: string;
  /** Short plain-English visual cue for the teacher/user choosing their own image file */
  imageCue: string;
  /** Dynamic CSS clip-path shape name */
  shape: 'wide' | 'slant-left' | 'slant-right' | 'tall' | 'burst';
  /** Optional dialogue line shown inside a speech bubble over/beside the panel */
  speaker?: string;
  bubbleText?: string;
  /** Show crisp CSS speed lines inside this panel */
  speedLines?: boolean;
}

export interface MangaNoticeItem {
  id: string;
  sentence: string;
  /** Exact substring to highlight and make tappable */
  highlight: string;
  ruleTitle: string;
  explanation: string;
  example: string;
}

export interface MangaBubbleDrill {
  id: string;
  prompt: string;
  /** Full correct sentence assembled from the tiles */
  correctWords: string[];
  /** Extra distractor words mixed into the tray */
  distractors?: string[];
  hint: string;
  ruleNote: string;
}

export interface MangaChoiceDrill {
  id: string;
  sentenceBefore: string;
  sentenceAfter: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanation: string;
}

export interface MangaRetellPrompt {
  prompt: string;
  targetWords: string[];
  grammarCheck: string;
  modelAnswer: string;
}

export interface MangaLessonMeta {
  id: string;
  series: string;
  title: string;
  scene: string;
  skill: string;
  genre: MangaGenreId;
  genreLabel: string;
  palette: MangaPalette;
  panelCount: number;
  isCustom?: boolean;
  approved?: boolean;
}

export interface MangaLessonData extends MangaLessonMeta {
  intro: string;
  panels: MangaPanelSlot[];
  notice: MangaNoticeItem[];
  bubbleDrills: MangaBubbleDrill[];
  choiceDrills: MangaChoiceDrill[];
  retell: MangaRetellPrompt;
  /** Custom PDF lessons store approved vocabulary & pre-cropped WebP panel images */
  vocabulary?: Array<{ word: string; meaning: string; example: string }>;
  customPanelImages?: Record<string, string>;
}

export interface RecallItem {
  key: string;
  lessonId: string;
  lessonTitle: string;
  prompt: string;
  answer: string;
  explanation: string;
  /** Spaced repetition interval in days: 1 -> 3 -> 7 */
  intervalDays: 1 | 3 | 7;
  dueAt: number;
  missedCount: number;
  lastReviewedAt?: number;
}

export interface CustomPdfLesson extends MangaLessonData {
  isCustom: true;
  approved: boolean;
  createdAt: number;
  updatedAt: number;
  sourceFileName: string;
  permissionConfirmed: boolean;
}
