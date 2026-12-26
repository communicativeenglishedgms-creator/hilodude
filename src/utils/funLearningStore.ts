import type { FunStatsSnapshot } from '@/src/constants/funLearningBanks';

export interface SavedStoryEntry {
  id: string;
  title: string;
  ending: string;
  createdAt: string;
}

export interface FunLearningState extends FunStatsSnapshot {
  completedIds: string[];
  placedRoomIds: string[];
  stories: SavedStoryEntry[];
  wallTheme: 'sunny' | 'mint' | 'lavender' | 'twilight';
}

const DEFAULT_STATE: FunLearningState = {
  cafeDone: 0,
  detectiveDone: 0,
  storiesSaved: 0,
  echoDone: 0,
  treasureDone: 0,
  completedIds: [],
  placedRoomIds: ['furn-plant', 'furn-rug'],
  stories: [],
  wallTheme: 'sunny',
};

function keyForUser(userId?: string | null): string {
  return `hilodude_fun_learning_v1_${String(userId || 'guest').replace(/[^a-zA-Z0-9_-]/g, '')}`;
}

export function loadFunLearningState(userId?: string | null): FunLearningState {
  if (typeof window === 'undefined') return { ...DEFAULT_STATE };
  try {
    const raw = window.localStorage.getItem(keyForUser(userId));
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<FunLearningState>;
    return {
      cafeDone: Number(parsed.cafeDone || 0),
      detectiveDone: Number(parsed.detectiveDone || 0),
      storiesSaved: Number(parsed.storiesSaved || 0),
      echoDone: Number(parsed.echoDone || 0),
      treasureDone: Number(parsed.treasureDone || 0),
      completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds.slice(-200) : [],
      placedRoomIds: Array.isArray(parsed.placedRoomIds)
        ? parsed.placedRoomIds
        : [...DEFAULT_STATE.placedRoomIds],
      stories: Array.isArray(parsed.stories) ? parsed.stories.slice(0, 20) : [],
      wallTheme:
        parsed.wallTheme === 'mint' ||
        parsed.wallTheme === 'lavender' ||
        parsed.wallTheme === 'twilight'
          ? parsed.wallTheme
          : 'sunny',
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveFunLearningState(userId: string | null | undefined, state: FunLearningState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(keyForUser(userId), JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function recordFunActivityCompletion(
  userId: string | null | undefined,
  kind: 'cafe' | 'detective' | 'echo' | 'treasure',
  itemId: string
): FunLearningState {
  const prev = loadFunLearningState(userId);
  const completedIds = prev.completedIds.includes(itemId)
    ? prev.completedIds
    : [...prev.completedIds, itemId];
  const next: FunLearningState = {
    ...prev,
    completedIds,
    cafeDone: kind === 'cafe' ? prev.cafeDone + 1 : prev.cafeDone,
    detectiveDone: kind === 'detective' ? prev.detectiveDone + 1 : prev.detectiveDone,
    echoDone: kind === 'echo' ? prev.echoDone + 1 : prev.echoDone,
    treasureDone: kind === 'treasure' ? prev.treasureDone + 1 : prev.treasureDone,
  };
  saveFunLearningState(userId, next);
  return next;
}

export function saveFunStory(
  userId: string | null | undefined,
  title: string,
  ending: string
): FunLearningState {
  const prev = loadFunLearningState(userId);
  const entry: SavedStoryEntry = {
    id: `story_${Date.now()}`,
    title,
    ending: ending.trim(),
    createdAt: new Date().toISOString(),
  };
  const next: FunLearningState = {
    ...prev,
    storiesSaved: prev.storiesSaved + 1,
    stories: [entry, ...prev.stories].slice(0, 20),
  };
  saveFunLearningState(userId, next);
  return next;
}
