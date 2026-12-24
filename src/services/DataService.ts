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

export interface AdminOverviewResponse {
  users: User[];
  reports: Report[];
  attempts: QuizAttempt[];
  quizzes: Quiz[];
  customQuestions: CustomInterviewQuestion[];
  settings: AppSettings;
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
  queueIfOffline = false
): Promise<T> {
  try {
    const res = await fetch(path, {
      ...options,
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

  async continueAuth(
    username: string,
    pin: string,
    opts?: { isChild?: boolean; parentConsent?: boolean }
  ): Promise<AuthContinueResponse> {
    const res = await apiFetch<AuthContinueResponse>('/api/auth/continue', {
      method: 'POST',
      body: JSON.stringify({
        username,
        pin,
        ...(opts?.isChild !== undefined ? { isChild: opts.isChild } : {}),
        ...(opts?.parentConsent !== undefined ? { parentConsent: opts.parentConsent } : {}),
      }),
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

  // --- Admin Safety Reports ---
  async getAdminSafetyReports(): Promise<{ reports: SafetyReportItem[] }> {
    return apiFetch('/api/admin/safety-reports');
  },
};
