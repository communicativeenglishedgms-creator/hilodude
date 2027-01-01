import { create } from 'zustand';
import type {
  AppRoute,
  AppSettings,
  Badge,
  GrammarProgress,
  InterviewSetupConfig,
  LearnedWordRecord,
  MedalRecord,
  Quiz,
  QuizAttempt,
  Report,
  ResumableInterview,
  SavedWordRecord,
  TeacherNote,
  User,
  XpBreakdownItem,
} from '@/src/types';
import {
  clearAuthToken,
  DataService,
  getAuthToken,
  setAuthToken,
  type HealthResponse,
  type ServerCapabilities,
  type UserPrefsRecord,
} from '@/src/services/DataService';
import { BADGES } from '@/src/constants/badges';
import { uid } from '@/src/utils/helpers';
import { ANIMAL_CAST } from '@/src/constants/animalCast';

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

export interface LevelUpInfo {
  oldLevel: number;
  newLevel: number;
}

export interface XpToastInfo {
  id: string;
  total: number;
  breakdown: XpBreakdownItem[];
}

const RECENT_QUIZ_IDS_KEY = 'hilodude_recent_quiz_ids';
const ACTIVE_SETUP_KEY = 'hilodude_active_setup_v1';
const OLD_LITE_KEY = 'hilodude_lite_mode_v1';
export const SELECTED_ANIMAL_KEY = 'hilodude_selected_animal_v1';

// Ensure users who had an older Lite Mode flag see the normal site
try {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(OLD_LITE_KEY);
  }
} catch {
  // ignore
}

function readActiveSetup(): InterviewSetupConfig | null {
  try {
    const raw = sessionStorage.getItem(ACTIVE_SETUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as InterviewSetupConfig;
    if (!parsed || typeof parsed !== 'object') return null;
    // Validate animalId / judgeId if present
    if (parsed.animalId && !ANIMAL_CAST.some((a) => a.id === parsed.animalId)) {
      delete parsed.animalId;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveActiveSetup(setup: InterviewSetupConfig | null): void {
  try {
    if (setup) {
      sessionStorage.setItem(ACTIVE_SETUP_KEY, JSON.stringify(setup));
    } else {
      sessionStorage.removeItem(ACTIVE_SETUP_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function readRecentQuizIds(): string[][] {
  try {
    const raw = localStorage.getItem(RECENT_QUIZ_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(-3) : [];
  } catch {
    return [];
  }
}

function saveRecentQuizIds(history: string[][]): void {
  try {
    localStorage.setItem(RECENT_QUIZ_IDS_KEY, JSON.stringify(history.slice(-3)));
  } catch {
    // ignore storage limits
  }
}

const isDev = Boolean(import.meta.env?.DEV);
function debugLog(event: string, detail?: unknown) {
  if (isDev) {
    // eslint-disable-next-line no-console
    console.debug(`[HILODUDE Auth] ${event}`, detail ?? '');
  }
}

interface AppState {
  authReady: boolean;
  loading: boolean;
  postLoginTransition: boolean;
  postLoginProgress: number;
  authError: string | null;
  serverSetupIssue: HealthResponse | null;
  token: string | null;
  route: AppRoute;
  role: 'student' | 'admin' | null;
  user: User | null;
  capabilities: ServerCapabilities | null;
  reports: Report[];
  attempts: QuizAttempt[];
  resumableInterview: ResumableInterview | null;
  grammarProgress: GrammarProgress[];
  notes: TeacherNote[];
  assignedQuizzes: Quiz[];
  settings: AppSettings;
  learnedWords: LearnedWordRecord[];
  savedWords: SavedWordRecord[];
  wordStreak: number;
  prefs: UserPrefsRecord;
  medals: MedalRecord[];
  recentQuizIdHistory: string[][];

  activeSetup: InterviewSetupConfig | null;
  activeReport: Report | null;
  activeQuiz: Quiz | null;
  grammarFixTopic: string | null;

  theme: 'light' | 'dark';
  worldMode: 'talk' | 'interview' | 'vocab' | 'tamil';
  reducedMotion: boolean;
  inScenario: boolean;
  scenePlayerOpen: boolean;
  interviewStartPhase: 'setup' | 'reallife';
  tourActive: boolean;
  toasts: ToastMessage[];
  celebrateBadge: Badge | null;
  levelUpInfo: LevelUpInfo | null;
  xpToast: XpToastInfo | null;

  boot: () => Promise<void>;
  checkServerHealth: () => Promise<boolean>;
  hydrateMe: (opts?: { preserveCurrentViewOnFail?: boolean }) => Promise<void>;
  applyLoginSuccess: (payload: {
    token: string;
    user: User;
    isNewUser: boolean;
    profileComplete: boolean;
  }) => void;
  applyAdminLoginSuccess: (token: string) => void;
  clearAuthError: () => void;

  setRoute: (route: AppRoute) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  setWorldMode: (mode: 'talk' | 'interview' | 'vocab' | 'tamil') => void;
  setReducedMotion: (v: boolean) => void;
  setInScenario: (v: boolean) => void;
  setScenePlayerOpen: (v: boolean) => void;
  setInterviewStartPhase: (phase: 'setup' | 'reallife') => void;
  startTour: () => void;
  closeTour: () => void;
  pushToast: (message: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  dismissBadge: () => void;
  dismissLevelUp: () => void;
  dismissXpToast: () => void;
  applyXpResult: (res: {
    xpGain?: number;
    oldLevel?: number;
    newLevel?: number;
    newBadges?: string[];
    breakdown?: XpBreakdownItem[];
    user?: User;
  }) => void;

  setUser: (u: User | null) => void;
  setActiveSetup: (s: InterviewSetupConfig | null) => void;
  setActiveReport: (r: Report | null) => void;
  setActiveQuiz: (q: Quiz | null) => void;
  setGrammarFixTopic: (t: string | null) => void;
  setResumableInterview: (r: ResumableInterview | null) => void;
  setSettings: (s: AppSettings) => void;
  setLearnedWords: (w: LearnedWordRecord[]) => void;
  setSavedWords: (w: SavedWordRecord[]) => void;
  setWordStreak: (s: number) => void;
  setPrefs: (p: UserPrefsRecord) => void;
  setMedals: (m: MedalRecord[]) => void;
  recordQuizAttemptIds: (ids: string[]) => void;

  addReport: (r: Report, updatedUser?: User) => void;
  addAttempt: (a: QuizAttempt, updatedUser?: User) => void;
  upsertGrammarProgress: (gp: GrammarProgress) => void;
  markNoteReadLocal: (id: string) => void;
  logout: () => Promise<void>;
}

const DEFAULT_SETTINGS: AppSettings = {
  enableCamera: true,
  defaultQuestionCount: 5,
  textModel: 'provider-neutral',
  fastModel: 'provider-neutral',
  customBuddies: [],
  hiddenWordIds: [],
};

function readTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem('hilodude_theme_v2');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

function applyThemeDom(theme: 'light' | 'dark'): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  try {
    localStorage.setItem('hilodude_theme_v2', theme);
  } catch {
    // ignore
  }
}

function readWorldMode(): 'talk' | 'interview' | 'vocab' | 'tamil' {
  try {
    const saved = localStorage.getItem('hilodude_world_mode_v1');
    if (saved === 'talk' || saved === 'interview' || saved === 'vocab' || saved === 'tamil') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'talk';
}

export const useAppStore = create<AppState>((set, get) => ({
  authReady: false,
  loading: false,
  postLoginTransition: false,
  postLoginProgress: 0,
  authError: null,
  serverSetupIssue: null,
  token: getAuthToken(),
  route: 'login',
  role: null,
  user: null,
  capabilities: null,
  reports: [],
  attempts: [],
  resumableInterview: null,
  grammarProgress: [],
  notes: [],
  assignedQuizzes: [],
  settings: DEFAULT_SETTINGS,
  learnedWords: [],
  savedWords: [],
  wordStreak: 0,
  prefs: {},
  medals: [],
  recentQuizIdHistory: readRecentQuizIds(),

  activeSetup: readActiveSetup(),
  activeReport: null,
  activeQuiz: null,
  grammarFixTopic: null,

  theme: readTheme(),
  worldMode: readWorldMode(),
  reducedMotion: false,
  inScenario: false,
  scenePlayerOpen: false,
  interviewStartPhase: 'setup',
  tourActive: false,
  toasts: [],
  celebrateBadge: null,
  levelUpInfo: null,
  xpToast: null,

  async checkServerHealth() {
    try {
      const h = await DataService.health();
      const isVercel = h.platform === 'vercel';
      const hasDbIssue = h.dbConfigured === false || h.dbBound === false || h.dbReachable === false;
      const hasCoreSecretIssue =
        h.secrets && (!h.secrets.AUTH_SECRET || !h.secrets.ADMIN_PASSCODE);
      const hasTursoIssue =
        isVercel &&
        h.secrets &&
        (!h.secrets.TURSO_DATABASE_URL || !h.secrets.TURSO_AUTH_TOKEN);
      if (h.capabilities) {
        set({ capabilities: h.capabilities });
      }
      if (hasDbIssue || hasCoreSecretIssue || hasTursoIssue) {
        set({ serverSetupIssue: h });
        return false;
      }
      set({ serverSetupIssue: null });
      return true;
    } catch (err) {
      const status = (err as { status?: number })?.status;
      if (status === 404) {
        set({
          serverSetupIssue: {
            ok: false,
            platform: 'vercel',
            dbConfigured: false,
            dbBound: false,
            dbReachable: false,
            tables: [],
            apiMissing: true,
            secrets: {
              AUTH_SECRET: false,
              ADMIN_PASSCODE: false,
              TURSO_DATABASE_URL: false,
              TURSO_AUTH_TOKEN: false,
            },
            version: '2.0.0',
          },
        });
        return false;
      }
      // Transient network error — don't falsely lock into setup helper
      return true;
    }
  },

  async boot() {
    applyThemeDom(get().theme);
    const storedToken = getAuthToken();
    debugLog('boot start', { hasStoredToken: Boolean(storedToken) });
    const healthy = await get().checkServerHealth();
    if (!healthy) {
      set({ authReady: true });
      return;
    }
    await get().hydrateMe({ preserveCurrentViewOnFail: false });
    set({ authReady: true });
    debugLog('boot done', { authReady: true, route: get().route, hasUser: Boolean(get().user) });
  },

  async hydrateMe(opts) {
    const preserve = Boolean(opts?.preserveCurrentViewOnFail);
    const trackingTransition = get().postLoginTransition;
    set({
      loading: true,
      ...(trackingTransition ? { postLoginProgress: Math.max(get().postLoginProgress, 55) } : {}),
    });
    try {
      const me = await DataService.getMe();
      debugLog('/api/me result', { authenticated: me.authenticated, role: me.role, userId: me.user?.id });

      if (!me.authenticated) {
        if (!preserve) {
          clearAuthToken();
          set({
            token: null,
            role: null,
            user: null,
            route: 'login',
            loading: false,
            postLoginTransition: false,
            postLoginProgress: 0,
          });
        } else {
          set({
            loading: false,
            postLoginTransition: false,
            postLoginProgress: 100,
            authError: 'Could not sync your latest saved progress right now — continuing with your active session.',
          });
        }
        return;
      }

      if (me.role === 'admin') {
        set({
          role: 'admin',
          user: null,
          settings: { ...DEFAULT_SETTINGS, ...(me.settings || {}) },
          route: 'admin',
          authError: null,
          loading: false,
          postLoginTransition: false,
          postLoginProgress: 0,
        });
        return;
      }

      const prevBadges = new Set(get().user?.badges || []);
      const nextUser = me.user || null;
      const newBadgeId = nextUser?.badges.find((b) => prevBadges.size > 0 && !prevBadges.has(b));
      const newBadge = newBadgeId ? BADGES.find((b) => b.id === newBadgeId) || null : null;
      const requestedScene =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('scene')
          : null;
      const currentRoute = get().route;
      const nextRoute: AppRoute =
        nextUser && !nextUser.onboardingDone
          ? 'onboarding'
          : requestedScene
            ? 'scene-typing'
            : currentRoute === 'login' || currentRoute === 'onboarding'
              ? 'home'
              : currentRoute;

      set({
        role: 'student',
        user: nextUser,
        reports: me.reports || [],
        attempts: me.attempts || [],
        resumableInterview: me.resumableInterview || null,
        grammarProgress: me.grammar || [],
        notes: me.notes || [],
        assignedQuizzes: me.assignedQuizzes || [],
        settings: { ...DEFAULT_SETTINGS, ...(me.settings || {}) },
        learnedWords: me.learnedWords || [],
        savedWords: me.savedWords || [],
        wordStreak: me.wordStreak ?? 0,
        prefs: me.prefs || {},
        medals: me.medals || [],
        celebrateBadge: newBadge || get().celebrateBadge,
        route: nextRoute,
        authError: null,
        loading: false,
        postLoginTransition: false,
        postLoginProgress: 100,
      });
      debugLog('store hydrated from /api/me', { nextRoute });
    } catch (err) {
      const status = (err as { status?: number })?.status;
      debugLog('/api/me failed', { status, message: (err as Error)?.message });

      if (status === 401) {
        if (preserve) {
          set({
            loading: false,
            postLoginTransition: false,
            postLoginProgress: 100,
            authError: 'Session verification returned 401 — please refresh or sign in again if saving fails.',
          });
        } else {
          clearAuthToken();
          let pubSettings = DEFAULT_SETTINGS;
          try {
            pubSettings = await DataService.getPublicSettings();
          } catch {
            // ignore
          }
          set({
            token: null,
            role: null,
            user: null,
            reports: [],
            attempts: [],
            resumableInterview: null,
            grammarProgress: [],
            notes: [],
            assignedQuizzes: [],
            settings: { ...DEFAULT_SETTINGS, ...pubSettings },
            route: 'login',
            loading: false,
            postLoginTransition: false,
            postLoginProgress: 0,
          });
        }
        return;
      }

      set({
        loading: false,
        postLoginTransition: false,
        postLoginProgress: 100,
        authError: preserve
          ? 'Could not finish loading your history — retrying in the background.'
          : null,
      });
      if (!preserve) {
        get().pushToast("Can't reach the server, retrying...", 'warning');
      }
    }
  },

  applyLoginSuccess({ token, user, isNewUser, profileComplete }) {
    // 1. Persist hybrid token immediately (memory + localStorage try/catch)
    setAuthToken(token);
    const requestedScene =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('scene')
        : null;
    const goOnboarding = isNewUser || profileComplete === false || !user.onboardingDone;
    const nextRoute: AppRoute = goOnboarding
      ? 'onboarding'
      : requestedScene
        ? 'scene-typing'
        : 'home';

    // 2. Update store immediately WITHOUT waiting for a second /api/me call
    const showLoreLoader = nextRoute === 'home';
    set({
      token,
      role: 'student',
      user,
      authReady: true,
      loading: false,
      postLoginTransition: showLoreLoader,
      postLoginProgress: showLoreLoader ? 35 : 0,
      authError: null,
      route: nextRoute,
    });
    debugLog('store updated from login response', { userId: user.id, isNewUser, profileComplete, nextRoute });

    if (typeof window !== 'undefined') window.scrollTo(0, 0);

    if (goOnboarding) {
      get().pushToast(`Welcome, ${user.displayName}!`, 'success');
    } else {
      get().pushToast(`Welcome back, ${user.displayName}! Continue where you left off`, 'success');
    }

    // 3. Hydrate reports, quizzes, grammar progress, and resumable interviews asynchronously
    //    (NEVER reverts to login if this follow-up call fails inside a restricted iframe)
    void get().hydrateMe({ preserveCurrentViewOnFail: true });
  },

  applyAdminLoginSuccess(token) {
    setAuthToken(token);
    set({
      token,
      role: 'admin',
      user: null,
      authReady: true,
      loading: false,
      authError: null,
      route: 'admin',
    });
    debugLog('route changed to admin');
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  },

  clearAuthError: () => set({ authError: null }),

  setRoute: (route) => {
    debugLog('route changed', { route });
    set({ route });
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  },

  setTheme: (theme) => {
    applyThemeDom(theme);
    set({ theme });
  },

  toggleTheme: () => {
    const next = get().theme === 'light' ? 'dark' : 'light';
    applyThemeDom(next);
    set({ theme: next });
  },

  setWorldMode: (worldMode) => {
    try {
      localStorage.setItem('hilodude_world_mode_v1', worldMode);
    } catch {
      // ignore
    }
    set({ worldMode });
  },

  setReducedMotion: (v) => set({ reducedMotion: v }),
  setInScenario: (v) => set({ inScenario: v }),
  setScenePlayerOpen: (v) => set({ scenePlayerOpen: v }),
  setInterviewStartPhase: (interviewStartPhase) => set({ interviewStartPhase }),
  startTour: () => set({ tourActive: true }),
  closeTour: () => set({ tourActive: false }),

  pushToast: (message, tone = 'info') => {
    const trimmed = String(message || '').trim();
    if (!trimmed) return;
    if (get().toasts.some((t) => t.message === trimmed && t.tone === tone)) return;
    const id = uid('tst');
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, message: trimmed, tone }] }));
    window.setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3800);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  dismissBadge: () => set({ celebrateBadge: null }),
  dismissLevelUp: () => set({ levelUpInfo: null }),
  dismissXpToast: () => set({ xpToast: null }),

  applyXpResult: (res) => {
    const prevBadges = new Set(get().user?.badges || []);
    const earnedId =
      res.newBadges?.find((b) => !prevBadges.has(b)) ||
      res.user?.badges.find((b) => !prevBadges.has(b));
    const badgeObj = earnedId ? BADGES.find((b) => b.id === earnedId) || null : null;
    const leveledUp =
      typeof res.oldLevel === 'number' &&
      typeof res.newLevel === 'number' &&
      res.newLevel > res.oldLevel;

    const toastId = res.xpGain && res.xpGain > 0 ? uid('xpt') : null;
    set((s) => ({
      user: res.user || s.user,
      celebrateBadge: badgeObj || s.celebrateBadge,
      levelUpInfo: leveledUp ? { oldLevel: res.oldLevel!, newLevel: res.newLevel! } : s.levelUpInfo,
      xpToast:
        toastId && res.breakdown && res.breakdown.length > 0
          ? { id: toastId, total: res.xpGain || 0, breakdown: res.breakdown }
          : s.xpToast,
    }));
    if (toastId) {
      window.setTimeout(() => {
        set((s) => (s.xpToast?.id === toastId ? { xpToast: null } : {}));
      }, 4800);
    }
  },

  setUser: (user) => set({ user }),
  setActiveSetup: (activeSetup) => {
    saveActiveSetup(activeSetup);
    set({ activeSetup });
  },
  setActiveReport: (activeReport) => set({ activeReport }),
  setActiveQuiz: (activeQuiz) => set({ activeQuiz }),
  setGrammarFixTopic: (grammarFixTopic) => set({ grammarFixTopic }),
  setResumableInterview: (resumableInterview) => set({ resumableInterview }),
  setSettings: (settings) => set({ settings }),
  setLearnedWords: (learnedWords) => set({ learnedWords }),
  setSavedWords: (savedWords) => set({ savedWords }),
  setWordStreak: (wordStreak) => set({ wordStreak }),
  setPrefs: (prefs) => set({ prefs }),
  setMedals: (medals) => set({ medals }),
  recordQuizAttemptIds: (ids) =>
    set((s) => {
      const next = [...s.recentQuizIdHistory, ids].slice(-3);
      saveRecentQuizIds(next);
      return { recentQuizIdHistory: next };
    }),

  addReport: (r, updatedUser) => {
    const prevBadges = new Set(get().user?.badges || []);
    const earned = updatedUser?.badges.find((b) => !prevBadges.has(b));
    const badgeObj = earned ? BADGES.find((b) => b.id === earned) || null : null;
    set((s) => ({
      reports: [r, ...s.reports.filter((x) => x.id !== r.id)],
      activeReport: r,
      resumableInterview: null,
      user: updatedUser || s.user,
      celebrateBadge: badgeObj || s.celebrateBadge,
    }));
  },

  addAttempt: (a, updatedUser) => {
    const prevBadges = new Set(get().user?.badges || []);
    const earned = updatedUser?.badges.find((b) => !prevBadges.has(b));
    const badgeObj = earned ? BADGES.find((b) => b.id === earned) || null : null;
    set((s) => ({
      attempts: [a, ...s.attempts],
      user: updatedUser || s.user,
      celebrateBadge: badgeObj || s.celebrateBadge,
    }));
  },

  upsertGrammarProgress: (gp) =>
    set((s) => {
      const rest = s.grammarProgress.filter((g) => g.topic !== gp.topic);
      return { grammarProgress: [...rest, gp] };
    }),

  markNoteReadLocal: (id) =>
    set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),

  async logout() {
    try {
      await DataService.logout();
    } catch {
      clearAuthToken();
    }
    set({
      token: null,
      role: null,
      user: null,
      authError: null,
      reports: [],
      attempts: [],
      resumableInterview: null,
      grammarProgress: [],
      notes: [],
      assignedQuizzes: [],
      learnedWords: [],
      savedWords: [],
      wordStreak: 0,
      prefs: {},
      medals: [],
      levelUpInfo: null,
      xpToast: null,
      activeReport: null,
      activeSetup: (() => {
        saveActiveSetup(null);
        return null;
      })(),
      activeQuiz: null,
      postLoginTransition: false,
      postLoginProgress: 0,
      route: 'login',
    });
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  },
}));
