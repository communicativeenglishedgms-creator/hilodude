import type {
  AppSettings,
  CameraObservation,
  CustomInterviewQuestion,
  GrammarProgress,
  InterviewTurnRecord,
  LearnedWordRecord,
  MedalRecord,
  Quiz,
  QuizAttempt,
  Report,
  ResumableInterview,
  SafetyReportItem,
  SavedWordRecord,
  TeacherNote,
  TopicType,
  User,
  XpBreakdownItem,
} from '@/src/types';

export interface ServerCapabilities {
  ai: { enabled: boolean; provider: string; mode: 'provider' | 'scripted' };
  tts: { enabled: boolean; provider: string; mode: 'neural' | 'browser_backup' };
  stt: { enabled: boolean; provider: string; mode: 'server' | 'browser_backup' };
}

export interface UserPrefsRecord {
  buddyAccessory?: string;
  profileBg?: string;
  ambienceMuted?: boolean;
  [key: string]: unknown;
}

export interface MeResponse {
  authenticated: boolean;
  role?: 'student' | 'admin';
  user?: User;
  reports?: Report[];
  attempts?: QuizAttempt[];
  resumableInterview?: ResumableInterview | null;
  grammar?: GrammarProgress[];
  notes?: TeacherNote[];
  assignedQuizzes?: Quiz[];
  settings?: AppSettings;
  learnedWords?: LearnedWordRecord[];
  savedWords?: SavedWordRecord[];
  wordStreak?: number;
  prefs?: UserPrefsRecord;
  medals?: MedalRecord[];
}

export interface HealthResponse {
  ok: boolean;
  platform?: 'vercel' | 'cloudflare' | 'local';
  dbConfigured?: boolean;
  dbBound?: boolean;
  dbReachable: boolean;
  tables: string[];
  secrets: {
    AI_API_KEY?: boolean;
    TTS_API_KEY?: boolean;
    STT_API_KEY?: boolean;
    AUTH_SECRET: boolean;
    ADMIN_PASSCODE: boolean;
    TURSO_DATABASE_URL?: boolean;
    TURSO_AUTH_TOKEN?: boolean;
  };
  capabilities?: ServerCapabilities;
  version: string;
  apiMissing?: boolean;
}

export interface AuthContinueResponse {
  ok: boolean;
  token: string;
  isNewUser: boolean;
  profileComplete: boolean;
  user: User;
  stage?: string;
  error?: string;
  message?: string;
}

export interface UsageTodaySummary {
  dateKey: string;
  geminiCallsToday: number;
  fishCallsToday: number;
  fishCacheHitsToday: number;
  aiInterviewsToday: number;
}

export interface LastAiTurnStatus {
  source: 'gemini' | 'scripted';
  reason: string;
  model: string;
  elapsedMs: number;
  at: string;
}

export interface AdminOverviewResponse {
  users: User[];
  reports: Report[];
  attempts: QuizAttempt[];
  quizzes: Quiz[];
  customQuestions: CustomInterviewQuestion[];
  settings: AppSettings;
  missingVoiceVars?: string[];
  usageToday?: UsageTodaySummary;
  lastAiTurn?: LastAiTurnStatus | null;
}

type SceneLevelsPayload = {
  levels: import('@/src/types/sceneTyping').SceneLevel[];
  genres?: string[];
  version?: string;
};
type SceneProgressPayload = {
  progress: import('@/src/types/sceneTyping').SceneProgressRecord[];
  attempts: import('@/src/types/sceneTyping').SceneAttemptRecord[];
};

const SCENE_CACHE_TTL_MS = 5 * 60 * 1000;
let sceneLevelsCache: { data: SceneLevelsPayload; at: number; tokenKey: string } | null = null;
let sceneProgressCache: { data: SceneProgressPayload; at: number; tokenKey: string } | null = null;
let sceneLevelsInFlight: Promise<SceneLevelsPayload> | null = null;
let sceneProgressInFlight: Promise<SceneProgressPayload> | null = null;

function currentCacheTokenKey(): string {
  return getAuthToken() || 'cookie';
}

export function getCachedSceneData(): {
  levels: SceneLevelsPayload | null;
  progress: SceneProgressPayload | null;
} {
  const key = currentCacheTokenKey();
  const levels = sceneLevelsCache && sceneLevelsCache.tokenKey === key ? sceneLevelsCache.data : null;
  const progress = sceneProgressCache && sceneProgressCache.tokenKey === key ? sceneProgressCache.data : null;
  return { levels, progress };
}

export function clearSceneDataCache(): void {
  sceneLevelsCache = null;
  sceneProgressCache = null;
  sceneLevelsInFlight = null;
  sceneProgressInFlight = null;
}

const TOKEN_STORAGE_KEY = 'hilodude_token';
const OFFLINE_QUEUE_KEY = 'hilodude_offline_queue_v2';

// Hybrid session token: kept in memory AND persisted to localStorage (try/catch for restricted iframes)
let memoryToken: string | null = null;

export function getAuthToken(): string | null {
  if (memoryToken) return memoryToken;
  try {
    const stored = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (stored) {
      memoryToken = stored;
      return stored;
    }
  } catch {
    // localStorage may be blocked in restricted iframes — fall back to memoryToken
  }
  return null;
}

export function setAuthToken(token: string | null): void {
  memoryToken = token || null;
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage denial — memoryToken remains valid for this tab session
  }
}

export function clearAuthToken(): void {
  setAuthToken(null);
}

export function buildAuthHeaders(extra?: HeadersInit): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz) headers['x-timezone'] = tz;
  } catch {
    // ignore environments without Intl timezone support
  }
  if (extra) {
    if (extra instanceof Headers) {
      extra.forEach((v, k) => { headers[k] = v; });
    } else if (Array.isArray(extra)) {
      for (const [k, v] of extra) headers[k] = v;
    } else {
      Object.assign(headers, extra);
    }
  }
  const tok = getAuthToken();
  if (tok && !headers.Authorization && !headers.authorization) {
    headers.Authorization = `Bearer ${tok}`;
  }
  return headers;
}

interface QueuedRequest {
  id: string;
  path: string;
  method: string;
  body: unknown;
}

function loadQueue(): QueuedRequest[] {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    return raw ? (JSON.parse(raw) as QueuedRequest[]) : [];
  } catch {
    return [];
  }
}

function saveQueue(q: QueuedRequest[]): void {
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(q.slice(-40)));
  } catch {
    // ignore storage errors
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  queueIfOffline = false,
  timeoutMs = 12000
): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const externalSignal = options.signal;
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }
  const timer =
    timeoutMs > 0
      ? globalThis.setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, timeoutMs)
      : null;

  try {
    const res = await fetch(path, {
      ...options,
      signal: controller.signal,
      credentials: 'include',
      headers: buildAuthHeaders(options.headers),
    });
    const text = await res.text();
    let data: unknown = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = {};
    }
    if (!res.ok) {
      const errObj = data as { error?: string; message?: string; stage?: string };
      const errMsg = errObj.message || errObj.error || `Request failed (${res.status})`;
      const err = new Error(errMsg) as Error & { code?: string; status?: number; stage?: string };
      err.code = errObj.error;
      err.status = res.status;
      err.stage = errObj.stage;
      throw err;
    }
    return data as T;
  } catch (err) {
    if (timedOut) {
      const timeoutErr = new Error(
        'The server took too long to respond. Please check your connection and tap Retry.'
      ) as Error & { code?: string; status?: number };
      timeoutErr.code = 'REQUEST_TIMEOUT';
      timeoutErr.status = 408;
      throw timeoutErr;
    }
    const isNetwork =
      err instanceof TypeError || String((err as Error)?.message || '').includes('Failed to fetch');
    if (isNetwork && queueIfOffline && options.method && options.method !== 'GET') {
      const q = loadQueue();
      q.push({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        path,
        method: options.method,
        body: options.body ? JSON.parse(String(options.body)) : undefined,
      });
      saveQueue(q);
      throw new Error("Can't reach the server, retrying...");
    }
    throw err;
  } finally {
    if (timer !== null) globalThis.clearTimeout(timer);
    if (externalSignal) externalSignal.removeEventListener('abort', onExternalAbort);
  }
}

export async function flushOfflineQueue(): Promise<number> {
  const q = loadQueue();
  if (!q.length) return 0;
  const remaining: QueuedRequest[] = [];
  let synced = 0;
  for (const item of q) {
    try {
      await fetch(item.path, {
        method: item.method,
        credentials: 'include',
        headers: buildAuthHeaders(),
        body: item.body !== undefined ? JSON.stringify(item.body) : undefined,
      });
      synced += 1;
    } catch {
      remaining.push(item);
    }
  }
  saveQueue(remaining);
  return synced;
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    void flushOfflineQueue();
  });
}

export const DataService = {
  async health(): Promise<HealthResponse> {
    return apiFetch<HealthResponse>('/api/health');
  },

  async getPublicSettings(): Promise<AppSettings> {
    return apiFetch<AppSettings>('/api/public-settings');
  },

  async continueAuth(username: string, pin: string): Promise<AuthContinueResponse> {
    const res = await apiFetch<AuthContinueResponse>('/api/auth/continue', {
      method: 'POST',
      body: JSON.stringify({ username, pin }),
    });
    if (res.token) setAuthToken(res.token);
    return res;
  },

  async adminLogin(passcode: string): Promise<{ ok: boolean; token: string; role: 'admin' }> {
    const res = await apiFetch<{ ok: boolean; token: string; role: 'admin' }>('/api/auth/admin', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    });
    if (res.token) setAuthToken(res.token);
    return res;
  },

  async logout(): Promise<void> {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      clearAuthToken();
      clearSceneDataCache();
    }
  },

  async getMe(): Promise<MeResponse> {
    await flushOfflineQueue();
    return apiFetch<MeResponse>('/api/me');
  },

  async updateProfile(
    patch: Partial<
      Pick<User, 'level' | 'goal' | 'buddyId' | 'weeklyGoal' | 'onboardingDone' | 'hasSeenTutorial'>
    >
  ): Promise<{ user: User }> {
    return apiFetch(
      '/api/profile',
      {
        method: 'PUT',
        body: JSON.stringify(patch),
      },
      true
    );
  },

  async createInterview(payload: {
    topicType: TopicType;
    subject?: string;
    judgeId: string;
    questionLimit: number | null;
  }): Promise<{ id: string; startedAt: string }> {
    return apiFetch('/api/interviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateInterview(
    id: string,
    payload: {
      currentIndex?: number;
      summary?: string;
      cameraNotes?: CameraObservation[];
      durationSec?: number;
      status?: 'in_progress' | 'completed';
    }
  ): Promise<void> {
    await apiFetch(
      `/api/interviews/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      true
    );
  },

  async saveTurn(
    interviewId: string,
    turn: InterviewTurnRecord & { totalElapsedSec?: number }
  ): Promise<{ id: string }> {
    return apiFetch(
      `/api/interviews/${interviewId}/turns`,
      {
        method: 'POST',
        body: JSON.stringify(turn),
      },
      true
    );
  },

  async saveTurnEval(turnId: string, evalJson: unknown): Promise<void> {
    await apiFetch(
      `/api/turns/${turnId}/eval`,
      {
        method: 'PUT',
        body: JSON.stringify({ evalJson }),
      },
      true
    );
  },

  async saveReport(report: Report): Promise<{
    report: Report;
    user: User;
    xpGain: number;
    oldLevel?: number;
    newLevel?: number;
    newBadges?: string[];
    breakdown?: XpBreakdownItem[];
  }> {
    return apiFetch(
      '/api/reports',
      {
        method: 'POST',
        body: JSON.stringify(report),
      },
      true
    );
  },

  async shareReportWithTeacher(reportId: string): Promise<{ ok?: boolean; newBadges?: string[]; user?: User }> {
    return apiFetch(`/api/reports/${reportId}/share`, { method: 'PUT' }, true);
  },

  async saveQuizAttempt(attempt: {
    quizId: string;
    quizTitle: string;
    isDaily: boolean;
    score: number;
    total: number;
    answers: QuizAttempt['answers'];
  }): Promise<{
    id: string;
    accuracy: number;
    xpGain: number;
    oldLevel?: number;
    newLevel?: number;
    newBadges?: string[];
    breakdown?: XpBreakdownItem[];
    user: User;
  }> {
    return apiFetch(
      '/api/quiz-attempts',
      {
        method: 'POST',
        body: JSON.stringify(attempt),
      },
      true
    );
  },

  async saveGrammarProgress(progress: GrammarProgress): Promise<{
    ok?: boolean;
    xpGain?: number;
    oldLevel?: number;
    newLevel?: number;
    newBadges?: string[];
    breakdown?: XpBreakdownItem[];
    user?: User;
  } | void> {
    return apiFetch(
      '/api/grammar-progress',
      {
        method: 'PUT',
        body: JSON.stringify(progress),
      },
      true
    );
  },

  async markNoteRead(noteId: string): Promise<void> {
    await apiFetch(`/api/notes/${noteId}/read`, { method: 'PUT' }, true);
  },

  async getCustomQuestions(): Promise<CustomInterviewQuestion[]> {
    return apiFetch<CustomInterviewQuestion[]>('/api/custom-questions');
  },

  // --- Progression, Words, Prefs & Medals ---
  async updatePrefs(prefs: UserPrefsRecord): Promise<{ ok: boolean; prefs: UserPrefsRecord }> {
    return apiFetch('/api/profile/prefs', {
      method: 'PUT',
      body: JSON.stringify(prefs),
    });
  },

  async getWords(): Promise<{
    learnedWords: LearnedWordRecord[];
    savedWords: SavedWordRecord[];
    wordStreak: number;
  }> {
    return apiFetch('/api/words');
  },

  async learnWord(payload: {
    word: string;
    dateKey: string;
    level: string;
    miniQuizDone?: boolean;
    miniQuizScore?: number;
  }): Promise<{
    ok: boolean;
    alreadyLearned: boolean;
    wordStreak: number;
    learnedWords?: LearnedWordRecord[];
    xpGain: number;
    oldLevel?: number;
    newLevel?: number;
    newBadges?: string[];
    breakdown?: XpBreakdownItem[];
    user?: User;
  }> {
    return apiFetch('/api/words/learn', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async saveWord(word: string, level: string): Promise<{ ok: boolean; savedWords: SavedWordRecord[] }> {
    return apiFetch('/api/words/save', {
      method: 'POST',
      body: JSON.stringify({ word, level }),
    });
  },

  async unsaveWord(word: string): Promise<{ ok: boolean; savedWords: SavedWordRecord[] }> {
    return apiFetch(`/api/words/save/${encodeURIComponent(word)}`, {
      method: 'DELETE',
    });
  },

  async getMedals(): Promise<{ medals: MedalRecord[] }> {
    return apiFetch('/api/medals');
  },

  async unlockSecretBadge(badgeId: string): Promise<{
    ok: boolean;
    unlocked: boolean;
    newBadges?: string[];
    user?: User;
  }> {
    return apiFetch('/api/badges/secret', {
      method: 'POST',
      body: JSON.stringify({ badgeId }),
    });
  },

  // --- Admin ---
  async getAdminOverview(): Promise<AdminOverviewResponse> {
    return apiFetch<AdminOverviewResponse>('/api/admin/overview');
  },

  async saveQuiz(quiz: Quiz): Promise<{ id: string }> {
    return apiFetch('/api/admin/quizzes', {
      method: 'POST',
      body: JSON.stringify(quiz),
    });
  },

  async deleteQuiz(id: string): Promise<void> {
    await apiFetch(`/api/admin/quizzes/${id}`, { method: 'DELETE' });
  },

  async saveCustomQuestion(q: CustomInterviewQuestion): Promise<{ id: string }> {
    return apiFetch('/api/admin/custom-questions', {
      method: 'POST',
      body: JSON.stringify(q),
    });
  },

  async deleteCustomQuestion(id: string): Promise<void> {
    await apiFetch(`/api/admin/custom-questions/${id}`, { method: 'DELETE' });
  },

  async sendTeacherNote(toUserId: string, message: string): Promise<{ id: string }> {
    return apiFetch('/api/admin/notes', {
      method: 'POST',
      body: JSON.stringify({ toUserId, message }),
    });
  },

  async saveSettings(settings: Partial<AppSettings>): Promise<{ settings: AppSettings }> {
    return apiFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  },

  async getCapabilities(): Promise<ServerCapabilities> {
    return apiFetch<ServerCapabilities>('/api/capabilities');
  },

  async submitSafetyReport(payload: { context: string; messageText: string; reason: string }): Promise<{ ok: boolean; id: string }> {
    return apiFetch('/api/safety/report', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // --- Seen Questions, Practice State & Interview History Sync ---
  async getSeenQuestions(bankId?: string): Promise<{
    records: Array<{
      bankId: string;
      questionId: string;
      seenCount: number;
      wrongCount: number;
      lastWasWrong: boolean;
      lastSeenAt: string;
    }>;
  }> {
    const qs = bankId ? `?bankId=${encodeURIComponent(bankId)}` : '';
    return apiFetch(`/api/seen-questions${qs}`);
  },

  async recordSeenQuestions(
    items: Array<{ bankId: string; questionId: string; isCorrect: boolean }>
  ): Promise<{ ok: boolean; saved: number }> {
    return apiFetch(
      '/api/seen-questions',
      {
        method: 'POST',
        body: JSON.stringify({ items }),
      },
      true
    );
  },

  async getPracticeState(): Promise<{ ok: boolean; state: Record<string, unknown> | null; updatedAt: string }> {
    return apiFetch('/api/practice-state');
  },

  async savePracticeState(state: unknown): Promise<{ ok: boolean; updatedAt: string }> {
    return apiFetch(
      '/api/practice-state',
      {
        method: 'PUT',
        body: JSON.stringify({ state }),
      },
      true
    );
  },

  async getInterviewSeen(track?: string): Promise<{
    items: Array<{
      track: string;
      questionId: string;
      questionText: string;
      sessionId: string;
      askedAt: string;
    }>;
  }> {
    const qs = track ? `?track=${encodeURIComponent(track)}` : '';
    return apiFetch(`/api/interview-seen${qs}`);
  },

  async recordInterviewSeen(payload: {
    track: string;
    sessionId: string;
    questions: Array<{ id: string; text: string }>;
  }): Promise<{ ok: boolean; saved: number }> {
    return apiFetch(
      '/api/interview-seen',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true
    );
  },

  // --- Admin Safety Reports ---
  async getAdminSafetyReports(): Promise<{ reports: SafetyReportItem[] }> {
    return apiFetch('/api/admin/safety-reports');
  },

  async testAdminVoice(characterId: string): Promise<{
    ok: boolean;
    configured: boolean;
    status: number;
    elapsedMs: number;
    bytes?: number;
    model: string;
    voiceVarName: string;
    error?: string;
  }> {
    return apiFetch('/api/admin/test-voice', {
      method: 'POST',
      body: JSON.stringify({ characterId }),
    });
  },

  async prewarmAdminVoices(characterIds?: string[]): Promise<{
    ok: boolean;
    generated: number;
    cached: number;
    failed: number;
    details: Array<{ characterId: string; line: string; status: string; elapsedMs: number; bytes: number }>;
  }> {
    return apiFetch('/api/admin/prewarm-voices', {
      method: 'POST',
      body: JSON.stringify({ characterIds }),
    });
  },

  // --- Scene Typing Game (student) ---
  async getSceneLevels(opts?: { force?: boolean; signal?: AbortSignal }): Promise<SceneLevelsPayload> {
    const key = currentCacheTokenKey();
    if (
      !opts?.force &&
      sceneLevelsCache &&
      sceneLevelsCache.tokenKey === key &&
      Date.now() - sceneLevelsCache.at < SCENE_CACHE_TTL_MS
    ) {
      return sceneLevelsCache.data;
    }
    if (!opts?.force && sceneLevelsInFlight) {
      return sceneLevelsInFlight;
    }
    const req = apiFetch<SceneLevelsPayload>('/api/scene-typing/levels', {
      signal: opts?.signal,
    })
      .then((data) => {
        sceneLevelsCache = { data, at: Date.now(), tokenKey: key };
        return data;
      })
      .finally(() => {
        if (sceneLevelsInFlight === req) sceneLevelsInFlight = null;
      });
    sceneLevelsInFlight = req;
    return req;
  },

  async getSceneProgress(opts?: { force?: boolean; signal?: AbortSignal }): Promise<SceneProgressPayload> {
    const key = currentCacheTokenKey();
    if (
      !opts?.force &&
      sceneProgressCache &&
      sceneProgressCache.tokenKey === key &&
      Date.now() - sceneProgressCache.at < SCENE_CACHE_TTL_MS
    ) {
      return sceneProgressCache.data;
    }
    if (!opts?.force && sceneProgressInFlight) {
      return sceneProgressInFlight;
    }
    const req = apiFetch<SceneProgressPayload>('/api/scene-typing/progress', {
      signal: opts?.signal,
    })
      .then((data) => {
        sceneProgressCache = { data, at: Date.now(), tokenKey: key };
        return data;
      })
      .finally(() => {
        if (sceneProgressInFlight === req) sceneProgressInFlight = null;
      });
    sceneProgressInFlight = req;
    return req;
  },

  async saveSceneResume(levelId: string, lastLineIndex: number, resumeDraftJson: string): Promise<{ ok: boolean }> {
    return apiFetch(
      `/api/scene-typing/progress/${encodeURIComponent(levelId)}`,
      { method: 'PUT', body: JSON.stringify({ lastLineIndex, resumeDraftJson }) },
      true
    );
  },

  async saveSceneAttempt(payload: {
    clientAttemptId?: string;
    levelId: string;
    mode?: import('@/src/types/sceneTyping').ScenePlayMode;
    accuracy: number;
    wpm?: number;
    score: number;
    maxCombo: number;
    hintsUsed: number;
    skippedCount: number;
    totalChars: number;
    wrongChars: number;
    missedWords: string[];
    durationSec: number;
  }): Promise<{
    ok: boolean;
    attempt: import('@/src/types/sceneTyping').SceneAttemptRecord;
    xpGain?: number;
    xpAlreadyClaimed?: boolean;
    xpNote?: string;
    xpMultiplier?: number;
    user?: User;
  }> {
    return apiFetch(
      '/api/scene-typing/attempt',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    );
  },

  async flagSceneLine(payload: {
    levelId: string;
    lineId: string;
    lineIndex: number;
    lineText: string;
    flaggedSec: number;
  }): Promise<{ ok: boolean }> {
    return apiFetch('/api/scene-typing/flag-line', { method: 'POST', body: JSON.stringify(payload) }, true);
  },

  // --- Scene Typing Level Editor (admin only) ---
  async getAdminSceneLevels(): Promise<{
    levels: import('@/src/types/sceneTyping').SceneLevel[];
    genres?: string[];
    version?: string;
  }> {
    return apiFetch('/api/admin/scene-levels');
  },

  async exportAdminSceneLevels(): Promise<{
    ok: boolean;
    exportedAt: string;
    storage: string;
    levels: import('@/src/types/sceneTyping').SceneLevel[];
    genres: string[];
    flags: Array<Record<string, unknown>>;
    backupsCount: number;
  }> {
    return apiFetch('/api/admin/scene-levels/export');
  },

  async unpublishFlaggedScenes(): Promise<{
    ok: boolean;
    unpublishedCount: number;
    unpublishedIds: string[];
  }> {
    return apiFetch('/api/admin/scene-levels/unpublish-flagged', { method: 'POST', body: '{}' }, true);
  },

  async getAdminSceneGenres(): Promise<{ genres: string[] }> {
    return apiFetch('/api/admin/scene-genres');
  },

  async addAdminSceneGenre(name: string): Promise<{ ok: boolean; genre: string; genres: string[] }> {
    return apiFetch('/api/admin/scene-genres', { method: 'POST', body: JSON.stringify({ name }) }, true);
  },

  async checkSceneEmbed(payload: {
    url?: string;
    videoId?: string;
    levelId?: string;
  }): Promise<import('@/src/types/sceneTyping').SceneEmbedCheckResult> {
    return apiFetch('/api/admin/scene-levels/check-embed', { method: 'POST', body: JSON.stringify(payload) }, true);
  },

  async reorderAdminSceneLevels(orderedIds: string[]): Promise<{ ok: boolean; count: number }> {
    return apiFetch('/api/admin/scene-levels/reorder', { method: 'POST', body: JSON.stringify({ orderedIds }) }, true);
  },

  async replaceSceneLink(
    levelId: string,
    url: string
  ): Promise<{
    ok: boolean;
    embed: import('@/src/types/sceneTyping').SceneEmbedCheckResult;
    level: import('@/src/types/sceneTyping').SceneLevel;
  }> {
    return apiFetch(
      `/api/admin/scene-levels/${encodeURIComponent(levelId)}/replace-link`,
      { method: 'POST', body: JSON.stringify({ url }) },
      true
    );
  },

  async saveScenePeakTime(
    levelId: string,
    peakTimeSec: number | null
  ): Promise<{
    ok: boolean;
    peakTimeSec: number | null;
    level: import('@/src/types/sceneTyping').SceneLevel;
  }> {
    return apiFetch(
      `/api/admin/scene-levels/${encodeURIComponent(levelId)}/peak-time`,
      { method: 'POST', body: JSON.stringify({ peakTimeSec }) },
      true
    );
  },

  async publishAdminSceneLevel(
    levelId: string,
    published: boolean
  ): Promise<{
    ok: boolean;
    level: import('@/src/types/sceneTyping').SceneLevel;
  }> {
    return apiFetch(
      `/api/admin/scene-levels/${encodeURIComponent(levelId)}/publish`,
      { method: 'POST', body: JSON.stringify({ published }) },
      true
    );
  },

  async saveAdminSceneLevel(level: Partial<import('@/src/types/sceneTyping').SceneLevel>): Promise<{
    ok: boolean;
    publishBlocked?: boolean;
    issues?: string[];
    level: import('@/src/types/sceneTyping').SceneLevel;
  }> {
    return apiFetch(
      '/api/admin/scene-levels',
      { method: 'POST', body: JSON.stringify(level) },
      true
    );
  },

  async deleteAdminSceneLevel(levelId: string): Promise<{ ok: boolean }> {
    return apiFetch(`/api/admin/scene-levels/${encodeURIComponent(levelId)}`, { method: 'DELETE' }, true);
  },

  async importSceneSubtitles(levelId: string, content: string): Promise<{
    ok: boolean;
    importedCount: number;
    level: import('@/src/types/sceneTyping').SceneLevel;
  }> {
    return apiFetch(
      `/api/admin/scene-levels/${encodeURIComponent(levelId)}/import-subtitles`,
      { method: 'POST', body: JSON.stringify({ content }) },
      true
    );
  },

  async testAllSceneLevels(): Promise<{
    ok: boolean;
    passing: number;
    total: number;
    results: import('@/src/types/sceneTyping').SceneHealthIssue[];
  }> {
    return apiFetch('/api/admin/scene-levels/test-all', { method: 'POST', body: JSON.stringify({}) }, true);
  },

  async uploadSceneTranscripts(files: Array<{ fileName: string; content: string }>): Promise<{
    ok: boolean;
    results: import('@/src/types/sceneTyping').SceneTranscriptUploadResult[];
  }> {
    return apiFetch(
      '/api/admin/scene-levels/upload-transcripts',
      { method: 'POST', body: JSON.stringify({ files }) },
      true
    );
  },

  async getAdminSceneFlags(): Promise<{
    flags: Array<{
      id: string;
      levelId: string;
      levelTitle: string;
      lineId: string;
      lineIndex: number;
      lineText: string;
      flaggedSec: number;
      userName: string;
      createdAt: string;
    }>;
  }> {
    return apiFetch('/api/admin/scene-levels/flags');
  },

  async resolveAdminSceneFlag(flagId: string): Promise<{ ok: boolean }> {
    return apiFetch(`/api/admin/scene-levels/flags/${encodeURIComponent(flagId)}/resolve`, { method: 'POST', body: '{}' }, true);
  },

  async getAdminStudentProgress(studentId: string): Promise<{
    student: User;
    reports: Array<{ id: string; topicType: string; overallScore: number; createdAt: string }>;
    quizAttempts: Array<{ id: string; quizTitle: string; accuracy: number; score: number; total: number; completedAt: string }>;
    sceneProgress: Array<{ levelId: string; bestAccuracy: number; stars: number; expertBestAccuracy: number; expertStars: number; attemptsCount: number }>;
  }> {
    return apiFetch(`/api/admin/students/${encodeURIComponent(studentId)}/progress`);
  },

  async resetAdminStudentPin(studentId: string, newPin: string): Promise<{ ok: boolean }> {
    return apiFetch(
      `/api/admin/students/${encodeURIComponent(studentId)}/reset-pin`,
      { method: 'POST', body: JSON.stringify({ newPin }) },
      true
    );
  },

  async setAdminStudentDisabled(studentId: string, disabled: boolean): Promise<{ ok: boolean; disabled: boolean }> {
    return apiFetch(
      `/api/admin/students/${encodeURIComponent(studentId)}/disable`,
      { method: 'POST', body: JSON.stringify({ disabled }) },
      true
    );
  },

  async deleteAdminStudent(studentId: string, confirmUsername: string): Promise<{ ok: boolean; deletedUserId: string }> {
    return apiFetch(
      `/api/admin/students/${encodeURIComponent(studentId)}`,
      { method: 'DELETE', body: JSON.stringify({ confirmUsername }) },
      true
    );
  },

  async getAdminAuditLog(): Promise<{
    logs: Array<{ id: string; adminId: string; action: string; targetUserId: string; targetUsername: string; createdAt: string }>;
  }> {
    return apiFetch('/api/admin/audit-log');
  },

  async getAdminFishLogs(): Promise<{
    logs: Array<{
      id: string;
      createdAt: string;
      characterId: string;
      voiceVarName: string;
      model: string;
      status: number;
      elapsedMs: number;
      bytes: number;
      cache: string;
      error: string;
    }>;
  }> {
    return apiFetch('/api/admin/fish-logs');
  },

  async testAdminAI(): Promise<{
    ok: boolean;
    configured: boolean;
    provider: string;
    model: string;
    baseUrlSet: boolean;
    hasKey: boolean;
    httpStatus?: number;
    latencyMs: number;
    reply?: string;
    error?: string;
  }> {
    return apiFetch('/api/admin/test-ai', { method: 'POST', body: JSON.stringify({}) }, true);
  },

  async getGrammarMapProgress(): Promise<{
    ok: boolean;
    progress: Array<{
      sectionId: string;
      completed: boolean;
      bestStars: number;
      bestAccuracy: number;
      attemptsCount: number;
      completedAt: string;
      updatedAt: string;
    }>;
  }> {
    return apiFetch('/api/grammar-map/progress');
  },

  async saveGrammarMapProgress(payload: {
    sectionId: string;
    accuracy: number;
    totalQuestions: number;
    answeredQuestions: number;
  }): Promise<{
    ok: boolean;
    progress: Array<{
      sectionId: string;
      completed: boolean;
      bestStars: number;
      bestAccuracy: number;
      attemptsCount: number;
      completedAt: string;
      updatedAt: string;
    }>;
  }> {
    return apiFetch('/api/grammar-map/progress', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
};
