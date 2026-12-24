// Shared Web-standard API handler for HILODUDE
// Runs identically on:
//   - Vercel Serverless Functions (/api/[...path].ts + @libsql/client Turso)
//   - Cloudflare Pages Functions (/functions/api/[[path]].ts + D1)
//   - Local AI Studio Preview Server (/server.ts + file:./data/dev.db)
// Uses ONLY Web-standard APIs — ZERO node:*, express, ws, or node:sqlite imports.

import {
  buildClearCookie,
  buildSessionCookie,
  extractAuthToken,
  generateSalt,
  hashPin,
  isStrongPassword,
  normalizeUsername,
  randomToken,
  sha256Hex,
  signSessionToken,
  verifyPin,
  verifySessionToken,
} from './crypto.js';
import { APP_VERSION, ensureSchema, listTables, type ApiEnv, type DbClient } from './dbTypes.js';
import {
  callProviderAI,
  extractJsonObject,
  getCapabilities,
  sanitizeChildSafeReply,
  synthesizeSpeechWithFallback,
  transcribeAudio,
} from './aiAdapter.js';

export type ApiPlatform = 'vercel' | 'cloudflare' | 'local';

interface ReadyEnv extends ApiEnv {
  DB: DbClient;
  AUTH_SECRET: string;
  ADMIN_PASSCODE: string;
}

const rateHits = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxPerMin = 40): boolean {
  const now = Date.now();
  const cur = rateHits.get(key);
  if (!cur || cur.resetAt < now) {
    rateHits.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (cur.count >= maxPerMin) return false;
  cur.count += 1;
  return true;
}

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

function safeErrMsg(err: unknown): string {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : 'Unexpected error';
  const redacted = raw
    .replace(/libsql:\/\/[^\s'"]+/gi, 'libsql://[redacted]')
    .replace(/https?:\/\/[^\s'"]*turso[^\s'"]*/gi, 'https://[redacted-db]')
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [redacted]')
    .replace(/eyJ[A-Za-z0-9._-]{10,}/g, '[redacted-token]');
  return redacted.slice(0, 180) || 'Unexpected error';
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function safeParse<T>(s: unknown, fallback: T): T {
  if (typeof s !== 'string' || !s) return fallback;
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
}

function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

const PIN_WINDOW_MS = 15 * 60 * 1000;
const PIN_MAX_FAILS_USER = 5;
const PIN_MAX_FAILS_IP = 20;
const ADMIN_MAX_FAILS_IP = 5;
const pinMemoryHits = new Map<string, { failed: number; resetAt: number; lockedUntil: number }>();

function getClientIp(request: Request, fallbackIp?: string): string {
  const raw =
    fallbackIp ||
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0] ||
    request.headers.get('x-real-ip') ||
    'unknown';
  return raw.trim().slice(0, 64) || 'unknown';
}

async function checkPinLockout(
  db: DbClient,
  keys: Array<{ key: string; maxFails: number }>
): Promise<{ locked: boolean; retryAfterSec: number }> {
  const now = Date.now();
  let maxWaitMs = 0;
  for (const { key } of keys) {
    let lockedUntil = 0;
    try {
      const row = await db
        .prepare('SELECT locked_until, reset_at, failed_count FROM pin_attempts WHERE attempt_key = ?')
        .bind(key)
        .first<{ locked_until: number; reset_at: number; failed_count: number }>();
      if (row && Number(row.locked_until) > now) {
        lockedUntil = Number(row.locked_until);
      }
    } catch {
      // Fall back to in-memory limiter if table isn't ready yet
    }
    const mem = pinMemoryHits.get(key);
    if (mem && mem.lockedUntil > now) {
      lockedUntil = Math.max(lockedUntil, mem.lockedUntil);
    }
    if (lockedUntil > now) {
      maxWaitMs = Math.max(maxWaitMs, lockedUntil - now);
    }
  }
  return { locked: maxWaitMs > 0, retryAfterSec: Math.ceil(maxWaitMs / 1000) };
}

async function recordPinFailure(
  db: DbClient,
  keys: Array<{ key: string; maxFails: number }>
): Promise<{ lockedNow: boolean; retryAfterSec: number }> {
  const now = Date.now();
  let maxWaitMs = 0;
  for (const { key, maxFails } of keys) {
    const prevMem = pinMemoryHits.get(key);
    let nextFailed = prevMem && prevMem.resetAt > now ? prevMem.failed + 1 : 1;
    let nextReset = prevMem && prevMem.resetAt > now ? prevMem.resetAt : now + PIN_WINDOW_MS;
    try {
      const row = await db
        .prepare('SELECT failed_count, reset_at FROM pin_attempts WHERE attempt_key = ?')
        .bind(key)
        .first<{ failed_count: number; reset_at: number }>();
      if (row && Number(row.reset_at) > now) {
        nextFailed = Math.max(nextFailed, Number(row.failed_count) + 1);
        nextReset = Number(row.reset_at);
      }
      const nextLocked = nextFailed >= maxFails ? now + PIN_WINDOW_MS : 0;
      await db
        .prepare(
          `INSERT INTO pin_attempts (attempt_key, failed_count, reset_at, locked_until)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(attempt_key) DO UPDATE SET
             failed_count = excluded.failed_count,
             reset_at = excluded.reset_at,
             locked_until = excluded.locked_until`
        )
        .bind(key, nextFailed, nextReset, nextLocked)
        .run();
      pinMemoryHits.set(key, { failed: nextFailed, resetAt: nextReset, lockedUntil: nextLocked });
      if (nextLocked > now) maxWaitMs = Math.max(maxWaitMs, nextLocked - now);
    } catch {
      const nextLocked = nextFailed >= maxFails ? now + PIN_WINDOW_MS : 0;
      pinMemoryHits.set(key, { failed: nextFailed, resetAt: nextReset, lockedUntil: nextLocked });
      if (nextLocked > now) maxWaitMs = Math.max(maxWaitMs, nextLocked - now);
    }
  }
  return { lockedNow: maxWaitMs > 0, retryAfterSec: Math.ceil(maxWaitMs / 1000) };
}

async function clearPinFailures(db: DbClient, key: string): Promise<void> {
  pinMemoryHits.delete(key);
  try {
    await db.prepare('DELETE FROM pin_attempts WHERE attempt_key = ?').bind(key).run();
  } catch {
    // ignore cleanup errors
  }
}

export function normalizeTimezone(raw?: string | null): string {
  const candidate = String(raw || '').trim();
  if (!candidate || candidate.length > 64) return 'UTC';
  try {
    Intl.DateTimeFormat('en-US', { timeZone: candidate });
    return candidate;
  } catch {
    return 'UTC';
  }
}

function getRequestTimezone(request: Request): string {
  return normalizeTimezone(request.headers.get('x-timezone'));
}

export function formatDateKeyInZone(date: Date, timeZone = 'UTC'): string {
  const tz = normalizeTimezone(timeZone);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const y = parts.find((p) => p.type === 'year')?.value || String(date.getUTCFullYear());
  const m = parts.find((p) => p.type === 'month')?.value || String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = parts.find((p) => p.type === 'day')?.value || String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(dateKey: string, offsetDays: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return dateKey;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  dt.setUTCDate(dt.getUTCDate() + offsetDays);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function todayISO(offset = 0, timeZone = 'UTC', baseDate = new Date()): string {
  const todayKey = formatDateKeyInZone(baseDate, timeZone);
  return offset === 0 ? todayKey : shiftDateKey(todayKey, offset);
}

function getHourInZone(date: Date, timeZone = 'UTC'): number {
  const tz = normalizeTimezone(timeZone);
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const h = Number(parts.find((p) => p.type === 'hour')?.value ?? date.getUTCHours());
  const min = Number(parts.find((p) => p.type === 'minute')?.value ?? date.getUTCMinutes());
  return (h % 24) + min / 60;
}

export function computeConsecutiveStreak(
  dateKeys: string[],
  todayKey: string,
  allowOneFreeze = false
): { streak: number; freezeUsed: boolean } {
  const validKeys = new Set(dateKeys.filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)));
  if (validKeys.size === 0) return { streak: 0, freezeUsed: false };

  let cursor: string | null = null;
  let freezeUsed = false;
  if (validKeys.has(todayKey)) {
    cursor = todayKey;
  } else if (validKeys.has(shiftDateKey(todayKey, -1))) {
    cursor = shiftDateKey(todayKey, -1);
  } else if (allowOneFreeze && validKeys.has(shiftDateKey(todayKey, -2))) {
    cursor = shiftDateKey(todayKey, -2);
    freezeUsed = true;
  }
  if (!cursor) return { streak: 0, freezeUsed: false };

  let streak = 0;
  for (let i = 0; i < 400; i++) {
    if (validKeys.has(cursor)) {
      streak += 1;
      cursor = shiftDateKey(cursor, -1);
    } else if (allowOneFreeze && !freezeUsed && validKeys.has(shiftDateKey(cursor, -1))) {
      freezeUsed = true;
      cursor = shiftDateKey(cursor, -1);
    } else {
      break;
    }
  }
  return { streak, freezeUsed };
}

function stripFences(s: string): string {
  let c = s.trim();
  if (c.startsWith('```')) c = c.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  return c.trim();
}

function extractOutputText(interaction: Record<string, unknown>): string {
  if (typeof interaction.output_text === 'string') return interaction.output_text;
  const steps = (interaction.steps as Array<Record<string, unknown>>) || [];
  let text = '';
  for (const s of steps) {
    if (s.type === 'model_output') {
      for (const c of (s.content as Array<Record<string, unknown>>) || []) {
        if (c.type === 'text' && typeof c.text === 'string') text += c.text;
      }
    }
  }
  return text;
}

function extractSources(interaction: Record<string, unknown>): Array<{ url: string; title?: string }> {
  const sources: Array<{ url: string; title?: string }> = [];
  const steps = (interaction.steps as Array<Record<string, unknown>>) || [];
  for (const s of steps) {
    if (s.type === 'model_output') {
      for (const c of (s.content as Array<Record<string, unknown>>) || []) {
        if (c.type === 'text') {
          for (const ann of (c.annotations as Array<Record<string, unknown>>) || []) {
            if (ann.type === 'url_citation' && typeof ann.url === 'string' && !sources.some((x) => x.url === ann.url)) {
              sources.push({ url: ann.url, title: typeof ann.title === 'string' ? ann.title : undefined });
            }
          }
        }
      }
    }
  }
  return sources.slice(0, 4);
}

async function getSession(request: Request, env: ReadyEnv) {
  if (!env.AUTH_SECRET) return null;
  const raw = extractAuthToken(request.headers.get('Authorization'), request.headers.get('Cookie'));
  if (!raw) return null;
  const payload = await verifySessionToken(raw, env.AUTH_SECRET);
  if (!payload) return null;
  const tokenHash = await sha256Hex(raw);
  const row = await env.DB.prepare('SELECT user_id, role, expires_at FROM sessions_auth WHERE token_hash = ?')
    .bind(tokenHash)
    .first<{ user_id: string; role: string; expires_at: number }>();
  if (!row || Number(row.expires_at) < Date.now()) return null;
  const role: 'student' | 'admin' = row.role === 'admin' ? 'admin' : 'student';
  return { ...payload, role };
}

async function getSettingsMap(env: ReadyEnv): Promise<Record<string, unknown>> {
  const row = await env.DB.prepare('SELECT value_json FROM settings WHERE key = ?')
    .bind('app_settings')
    .first<{ value_json: string }>();
  return {
    enableCamera: true,
    defaultQuestionCount: 5,
    textModel: 'provider-neutral',
    fastModel: 'provider-neutral',
    customBuddies: [],
    ...safeParse<Record<string, unknown>>(row?.value_json, {}),
  };
}

async function mapUserRow(env: ReadyEnv, u: Record<string, unknown>) {
  const { results: badgeRows } = await env.DB.prepare('SELECT badge_id FROM badges WHERE user_id = ?')
    .bind(String(u.id))
    .all<{ badge_id: string }>();
  return {
    id: String(u.id),
    usernameKey: String(u.username_key),
    displayName: String(u.display_name),
    role: String(u.role) as 'student' | 'admin',
    level: String(u.level) as 'junior' | 'school' | 'college',
    goal: String(u.goal),
    buddyId: String(u.buddy_id),
    weeklyGoal: Number(u.weekly_goal) || 3,
    xp: Number(u.xp) || 0,
    levelNumber: Number(u.level_number) || 1,
    streak: Number(u.streak) || 0,
    streakFreeze: Boolean(u.streak_freeze),
    lastActiveDate: String(u.last_active_date || ''),
    activeDates: safeParse<string[]>(u.active_dates_json, []),
    lastPracticeAt: String(u.last_practice_at || ''),
    onboardingDone: Boolean(u.onboarding_done),
    hasSeenTutorial: u.has_seen_tutorial === undefined ? true : Boolean(u.has_seen_tutorial),
    isChildAccount: Boolean(u.is_child_account),
    parentConsentAt: String(u.parent_consent_at || ''),
    badges: badgeRows.map((b) => String(b.badge_id)),
    createdAt: String(u.created_at),
  };
}

function mapReportRow(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    interviewId: String(r.interview_id),
    userId: String(r.user_id),
    userName: String(r.user_name),
    level: String(r.level),
    goal: String(r.goal),
    topicType: String(r.topic_type),
    subject: String(r.subject || ''),
    overallScore: Number(r.overall_score) || 0,
    scores: safeParse(r.scores_json, {}),
    mistakes: safeParse(r.mistakes_json, []),
    fillerWords: safeParse(r.filler_words_json, {}),
    wpm: Number(r.wpm) || 0,
    pauses: Number(r.pauses) || 0,
    avgAnswerWords: Number(r.avg_answer_words) || 0,
    vocabVariety: Number(r.vocab_variety) || 0,
    strengths: safeParse(r.strengths_json, []),
    weaknesses: safeParse(r.weaknesses_json, []),
    tips: safeParse(r.tips_json, []),
    modelAnswers: safeParse(r.model_answers_json, []),
    coachSummary: String(r.coach_summary || ''),
    webCoachAdvice: String(r.web_coach_advice || ''),
    webCoachSources: safeParse(r.web_coach_sources_json, []),
    nextPractice: safeParse(r.next_practice_json, []),
    sharedWithTeacher: Boolean(r.shared_with_teacher),
    previousScore: r.previous_score === null || r.previous_score === undefined ? undefined : Number(r.previous_score),
    createdAt: String(r.created_at),
  };
}

function mapQuizRow(q: Record<string, unknown>) {
  return {
    id: String(q.id),
    title: String(q.title),
    level: String(q.level),
    topic: String(q.topic),
    dueDate: String(q.due_date || ''),
    audienceType: String(q.audience_type),
    assignedStudentIds: safeParse<string[]>(q.assigned_ids_json, []),
    questions: safeParse(q.questions_json, []),
    status: String(q.status),
    createdAt: String(q.created_at),
    updatedAt: String(q.updated_at),
  };
}

function mapAttemptRow(a: Record<string, unknown>) {
  return {
    id: String(a.id),
    quizId: String(a.quiz_id),
    quizTitle: String(a.quiz_title),
    userId: String(a.user_id),
    userName: String(a.user_name),
    level: String(a.level),
    isDaily: Boolean(a.is_daily),
    score: Number(a.score),
    total: Number(a.total),
    accuracy: Number(a.accuracy),
    answers: safeParse(a.answers_json, []),
    completedAt: String(a.completed_at),
  };
}

function mapCustomQuestionRow(q: Record<string, unknown>) {
  return {
    id: String(q.id),
    level: String(q.level),
    topicType: String(q.topic_type),
    subject: String(q.subject || 'General'),
    question: String(q.question),
    followUp: String(q.follow_up || ''),
    idealNote: String(q.ideal_note || ''),
    active: Boolean(q.active),
    createdAt: String(q.created_at),
  };
}

// Exact Level 1-60 XP curve matching src/constants/progression.ts
const SERVER_MAX_LEVEL = 60;
const SERVER_LEVEL_THRESHOLDS: number[] = (() => {
  const arr = [0, 0];
  let sum = 0;
  for (let lv = 1; lv < SERVER_MAX_LEVEL; lv++) {
    sum += Math.round(100 * Math.pow(lv, 1.5));
    arr.push(sum);
  }
  return arr;
})();

function calcServerLevelFromXp(xp: number): number {
  const safe = Math.max(0, Math.floor(xp || 0));
  let lv = 1;
  for (let i = 2; i <= SERVER_MAX_LEVEL; i++) {
    if (safe >= SERVER_LEVEL_THRESHOLDS[i]) lv = i;
    else break;
  }
  return lv;
}

function serverXpMultiplier(level: number): number {
  if (level >= 58) return 1.2;
  if (level >= 55) return 1.19;
  if (level >= 52) return 1.18;
  if (level >= 49) return 1.17;
  if (level >= 46) return 1.16;
  if (level >= 43) return 1.15;
  if (level >= 37) return 1.14;
  if (level >= 31) return 1.12;
  if (level >= 25) return 1.1;
  if (level >= 21) return 1.08;
  if (level >= 17) return 1.06;
  if (level >= 15) return 1.05;
  if (level >= 11) return 1.04;
  if (level >= 7) return 1.02;
  return 1.0;
}

function computeWordStreak(dateKeys: string[], timeZone = 'UTC'): number {
  return computeConsecutiveStreak(dateKeys, todayISO(0, timeZone), false).streak;
}

async function getUserPrefs(env: ReadyEnv, userId: string) {
  const row = await env.DB.prepare('SELECT buddy_accessory, profile_bg FROM user_prefs WHERE user_id = ?')
    .bind(userId)
    .first<{ buddy_accessory: string; profile_bg: string }>();
  return {
    buddyAccessory: String(row?.buddy_accessory || 'none'),
    profileBg: String(row?.profile_bg || 'indigo_desk'),
  };
}

async function computeAndPersistMedals(env: ReadyEnv, userId: string) {
  const now = new Date();
  const weekNum = Math.ceil(((now.getTime() - new Date(Date.UTC(now.getUTCFullYear(), 0, 1)).getTime()) / 86400000 + 1) / 7);
  const weekPeriod = `${now.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`;
  const monthPeriod = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;

  // Rank active students by XP for weekly top 3 medal
  const { results: students } = await env.DB.prepare("SELECT id, xp FROM users WHERE role = 'student' ORDER BY xp DESC LIMIT 10")
    .all<{ id: string; xp: number }>();
  const myRankIdx = students.findIndex((s) => String(s.id) === userId);
  if (myRankIdx >= 0 && myRankIdx < 3 && Number(students[myRankIdx]?.xp || 0) > 0) {
    const rank = myRankIdx + 1;
    await env.DB.prepare(
      'INSERT OR IGNORE INTO medals (id, user_id, title, period, kind, rank, awarded_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(uid('mdl'), userId, `Top ${rank} this week`, weekPeriod, 'weekly_top3', rank, now.toISOString())
      .run();
  }

  // Most Improved check (latest report beat previous by >= 10)
  const { results: myReps } = await env.DB.prepare(
    'SELECT overall_score, previous_score FROM reports WHERE user_id = ? ORDER BY created_at DESC LIMIT 5'
  )
    .bind(userId)
    .all<{ overall_score: number; previous_score: number | null }>();
  const improved = myReps.some(
    (r) => r.previous_score !== null && Number(r.overall_score) - Number(r.previous_score) >= 10
  );
  if (improved) {
    await env.DB.prepare(
      'INSERT OR IGNORE INTO medals (id, user_id, title, period, kind, rank, awarded_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(uid('mdl'), userId, 'Most Improved', monthPeriod, 'most_improved', 1, now.toISOString())
      .run();
  }

  const { results: rows } = await env.DB.prepare('SELECT * FROM medals WHERE user_id = ? ORDER BY awarded_at DESC LIMIT 20')
    .bind(userId)
    .all<Record<string, unknown>>();
  return rows.map((m) => ({
    id: String(m.id),
    title: String(m.title),
    period: String(m.period),
    kind: String(m.kind),
    rank: Number(m.rank) || 1,
    awardedAt: String(m.awarded_at),
  }));
}

async function applyStreakAndXp(
  env: ReadyEnv,
  userId: string,
  baseXpGain: number,
  badgeIds: string[],
  breakdownItems: Array<{ label: string; xp: number }> = [],
  timeZone = 'UTC'
) {
  const row = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first<Record<string, unknown>>();
  if (!row) return { xpGain: 0, oldLevel: 1, newLevel: 1, newBadges: [] as string[], breakdown: breakdownItems };
  const tz = normalizeTimezone(timeZone);
  const nowDate = new Date();
  const today = todayISO(0, tz, nowDate);
  let freeze = Number(row.streak_freeze) || 0;
  const oldLevel = calcServerLevelFromXp(Number(row.xp) || 0);
  const lastActive = String(row.last_active_date || '');
  const isFirstActionToday = lastActive !== today;

  // Merge legacy last_active_date + today into active_dates so existing learners never lose history
  const priorDates = safeParse<string[]>(row.active_dates_json, []);
  const activeSet = new Set<string>(priorDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)));
  if (/^\d{4}-\d{2}-\d{2}$/.test(lastActive)) activeSet.add(lastActive);
  activeSet.add(today);
  const activeDates = Array.from(activeSet).sort().slice(-400);

  const computed = computeConsecutiveStreak(activeDates, today, Boolean(freeze || oldLevel >= 10));
  const streak = Math.max(1, computed.streak);
  if (computed.freezeUsed && isFirstActionToday) freeze = 0;
  if (streak > 0 && (streak % 7 === 0 || oldLevel >= 10)) freeze = 1;

  const mult = serverXpMultiplier(oldLevel);
  const totalBase = Math.max(0, Math.round(baseXpGain));
  const dailyBonus = isFirstActionToday && totalBase > 0 ? 10 : 0;
  const subTotal = totalBase + dailyBonus;
  const multipliedTotal = Math.round(subTotal * mult);
  const rankBonus = Math.max(0, multipliedTotal - subTotal);

  const finalBreakdown = [...breakdownItems];
  if (dailyBonus > 0) finalBreakdown.push({ label: 'Daily streak bonus', xp: dailyBonus });
  if (rankBonus > 0) finalBreakdown.push({ label: `Rank multiplier (+${Math.round((mult - 1) * 100)}%)`, xp: rankBonus });

  const newXp = (Number(row.xp) || 0) + multipliedTotal;
  const newLv = calcServerLevelFromXp(newXp);
  const now = nowDate.toISOString();

  await env.DB.prepare(
    'UPDATE users SET xp = ?, level_number = ?, streak = ?, streak_freeze = ?, last_active_date = ?, active_dates_json = ?, last_practice_at = ?, updated_at = ? WHERE id = ?'
  )
    .bind(newXp, newLv, streak, freeze, today, JSON.stringify(activeDates), now, now, userId)
    .run();

  const { results: existingBadgeRows } = await env.DB.prepare('SELECT badge_id FROM badges WHERE user_id = ?')
    .bind(userId)
    .all<{ badge_id: string }>();
  const alreadyHave = new Set(existingBadgeRows.map((b) => String(b.badge_id)));

  const toAward = [...badgeIds];
  if (streak >= 3) toAward.push('streak_3');
  if (streak >= 7) toAward.push('streak_7');
  if (streak >= 14) toAward.push('streak_14');
  if (streak >= 30) toAward.push('streak_30');
  if (streak >= 100) toAward.push('streak_100');

  for (const ml of [5, 10, 15, 20, 25, 30, 40, 50, 60]) {
    if (newLv >= ml) toAward.push(`level_${ml}`);
  }

  // Time-of-day secret badges in the learner's own timezone
  const localHr = getHourInZone(nowDate, tz);
  if (localHr >= 21 || localHr < 4) toAward.push('secret_night_owl');
  if (localHr >= 4.5 && localHr < 7.5) toAward.push('secret_early_bird');

  const newBadges: string[] = [];
  for (const bid of new Set(toAward)) {
    if (!alreadyHave.has(bid)) {
      await env.DB.prepare('INSERT OR IGNORE INTO badges (id, user_id, badge_id, earned_at) VALUES (?, ?, ?, ?)')
        .bind(uid('bdg'), userId, bid, now)
        .run();
      newBadges.push(bid);
    }
  }
  return { xpGain: multipliedTotal, oldLevel, newLevel: newLv, newBadges, breakdown: finalBreakdown };
}

export async function handleApiRequest(
  request: Request,
  rawEnv: ApiEnv,
  opts: { platform?: ApiPlatform; ip?: string } = {}
): Promise<Response> {
  const platform: ApiPlatform = opts.platform || 'vercel';
  const url = new URL(request.url);
  const normalizedPath = url.pathname.replace(/\/{2,}/g, '/').replace(/\/+$/, '') || '/';
  const sub = normalizedPath === '/api' ? '' : normalizedPath.replace(/^\/api\//, '');
  const method = request.method;
  const forwardedProto = request.headers.get('x-forwarded-proto');
  const isSecure = url.protocol === 'https:' || forwardedProto === 'https';

  try {
    const caps = getCapabilities(rawEnv);
    const secretsStatus = {
      AI_API_KEY: caps.ai.enabled,
      TTS_API_KEY: caps.tts.enabled,
      STT_API_KEY: caps.stt.enabled,
      AUTH_SECRET: Boolean(rawEnv.AUTH_SECRET && rawEnv.AUTH_SECRET.trim()),
      ADMIN_PASSCODE: Boolean(rawEnv.ADMIN_PASSCODE && rawEnv.ADMIN_PASSCODE.trim()),
      TURSO_DATABASE_URL: Boolean(rawEnv.TURSO_DATABASE_URL && rawEnv.TURSO_DATABASE_URL.trim()),
      TURSO_AUTH_TOKEN: Boolean(rawEnv.TURSO_AUTH_TOKEN && rawEnv.TURSO_AUTH_TOKEN.trim()),
    };

    const isFileLibsql = Boolean(rawEnv.TURSO_DATABASE_URL && rawEnv.TURSO_DATABASE_URL.trim().startsWith('file:'));
    const dbBound = Boolean(rawEnv.DB);
    const dbConfigured =
      platform === 'vercel'
        ? Boolean(secretsStatus.TURSO_DATABASE_URL && (isFileLibsql || secretsStatus.TURSO_AUTH_TOKEN))
        : dbBound;

    if (sub === 'capabilities' && method === 'GET') {
      return json(caps);
    }

    if (sub === 'health' && method === 'GET') {
      let dbReachable = false;
      let tables: string[] = [];
      if (rawEnv.DB) {
        try {
          await ensureSchema(rawEnv.DB);
          tables = await listTables(rawEnv.DB);
          dbReachable = true;
        } catch (err) {
          console.error('[HILODUDE][health-db]', err instanceof Error ? err.message : 'DB connectivity check failed');
        }
      }
      // App works immediately with scripted AI & browser voice backups when optional provider keys are omitted
      const coreSecretsOk = secretsStatus.AUTH_SECRET && secretsStatus.ADMIN_PASSCODE;
      const tursoSecretsOk =
        platform !== 'vercel' ||
        (secretsStatus.TURSO_DATABASE_URL && (isFileLibsql || secretsStatus.TURSO_AUTH_TOKEN));
      const ok = dbConfigured && dbBound && dbReachable && tables.length > 0 && coreSecretsOk && tursoSecretsOk;
      return json({
        ok,
        platform,
        dbConfigured,
        dbBound,
        dbReachable,
        tables,
        secrets: secretsStatus,
        capabilities: caps,
        version: APP_VERSION,
      });
    }

    if (sub === 'admin/init-db' && method === 'POST') {
      let bodyPass = '';
      try {
        const b = (await request.json()) as { passcode?: string };
        bodyPass = String(b?.passcode || '');
      } catch {
        // allow header or admin session auth
      }
      const headerPass = String(request.headers.get('x-admin-passcode') || '');
      const supplied = (bodyPass || headerPass).trim();
      const validPass = Boolean(rawEnv.ADMIN_PASSCODE && supplied && supplied === rawEnv.ADMIN_PASSCODE);
      let validSession = false;
      if (!validPass && rawEnv.DB && rawEnv.AUTH_SECRET) {
        await ensureSchema(rawEnv.DB);
        const sess = await getSession(request, rawEnv as ReadyEnv);
        validSession = sess?.role === 'admin';
      }
      if (!validPass && !validSession) {
        return json({ error: 'FORBIDDEN', message: 'Valid ADMIN_PASSCODE required.' }, 403);
      }
      if (!rawEnv.DB) {
        return json({ error: 'DB_NOT_CONFIGURED', message: 'Database is not configured.' }, 500);
      }
      await ensureSchema(rawEnv.DB, true);
      const tables = await listTables(rawEnv.DB);
      return json({ ok: true, tables });
    }

    if (!rawEnv.DB) {
      return json(
        {
          error: 'DB_NOT_CONFIGURED',
          message:
            platform === 'vercel'
              ? 'Server setup incomplete: TURSO_DATABASE_URL (and TURSO_AUTH_TOKEN) missing.'
              : 'Server setup incomplete: D1 database binding named DB is missing.',
        },
        503
      );
    }

    const env = rawEnv as ReadyEnv;

    // Auto-create schema once per runtime instance before any DB route runs
    try {
      await ensureSchema(env.DB);
    } catch (schemaErr) {
      const msg = safeErrMsg(schemaErr);
      const schemaStage = sub === 'auth/continue' || sub === 'auth/login' ? 'login:schema' : 'db:schema';
      console.error(`[HILODUDE][${schemaStage}]`, msg);
      return json({ ok: false, stage: schemaStage, error: msg, message: msg }, 500);
    }

    if (sub === 'public-settings' && method === 'GET') {
      return json(await getSettingsMap(env));
    }

    if ((sub === 'auth/continue' || sub === 'auth/login') && method === 'POST') {
      let loginStage = 'login:config';
      try {
        if (!env.AUTH_SECRET || !env.AUTH_SECRET.trim()) {
          const msg = 'Server setup incomplete: AUTH_SECRET missing.';
          console.error(`[HILODUDE][${loginStage}]`, msg);
          return json({ ok: false, stage: loginStage, error: 'AUTH_SECRET_MISSING', message: msg }, 503);
        }

        loginStage = 'login:body';
        const rawText = await request.text();
        if (!rawText || !rawText.trim()) {
          const msg = 'Empty request body received.';
          console.error(`[HILODUDE][${loginStage}]`, msg);
          return json({ ok: false, stage: loginStage, error: 'EMPTY_BODY', message: msg }, 400);
        }
        let parsedBody: { username?: unknown; pin?: unknown };
        try {
          parsedBody = JSON.parse(rawText) as {
            username?: unknown;
            pin?: unknown;
            isChild?: unknown;
            parentConsent?: unknown;
          };
        } catch (parseErr) {
          const msg = `Invalid JSON body: ${safeErrMsg(parseErr)}`;
          console.error(`[HILODUDE][${loginStage}]`, msg);
          return json({ ok: false, stage: loginStage, error: 'INVALID_JSON', message: msg }, 400);
        }

        loginStage = 'login:validate';
        const { key, display } = normalizeUsername(String(parsedBody?.username ?? ''));
        const pinStr = String(parsedBody?.pin ?? '').trim();
        if (key.length < 2) {
          return json({ ok: false, stage: loginStage, error: 'INVALID_USERNAME', message: 'Please enter your name (at least 2 letters).' }, 400);
        }
        if (!/^\d{4}$/.test(pinStr)) {
          return json({ ok: false, stage: loginStage, error: 'INVALID_PIN', message: 'Please enter a 4-digit PIN.' }, 400);
        }

        loginStage = 'login:lookup';
        const clientIp = getClientIp(request, opts.ip);
        const userLockKey = `pin:u:${clientIp}:${key}`;
        const ipLockKey = `pin:ip:${clientIp}`;
        const lockKeys = [
          { key: userLockKey, maxFails: PIN_MAX_FAILS_USER },
          { key: ipLockKey, maxFails: PIN_MAX_FAILS_IP },
        ];
        const lockout = await checkPinLockout(env.DB, lockKeys);
        if (lockout.locked) {
          const mins = Math.max(1, Math.ceil(lockout.retryAfterSec / 60));
          return json(
            {
              ok: false,
              stage: 'login:rate-limit',
              error: 'TOO_MANY_ATTEMPTS',
              message: `Too many wrong PIN attempts. Please wait ${mins} minute${mins === 1 ? '' : 's'} and try again.`,
              retryAfterSec: lockout.retryAfterSec,
            },
            429,
            { 'Retry-After': String(lockout.retryAfterSec) }
          );
        }

        const existing = await env.DB.prepare('SELECT * FROM users WHERE username_key = ?')
          .bind(key)
          .first<Record<string, unknown>>();
        const now = new Date().toISOString();
        let userId: string;
        let isNewUser = false;

        if (existing) {
          loginStage = 'login:verify';
          const ok = await withTimeout(
            verifyPin(pinStr, String(existing.pin_salt), String(existing.pin_hash)),
            3000,
            'PIN verification'
          );
          if (!ok) {
            const failState = await recordPinFailure(env.DB, lockKeys);
            if (failState.lockedNow) {
              const mins = Math.max(1, Math.ceil(failState.retryAfterSec / 60));
              return json(
                {
                  ok: false,
                  stage: 'login:rate-limit',
                  error: 'TOO_MANY_ATTEMPTS',
                  message: `Too many wrong PIN attempts. Please wait ${mins} minute${mins === 1 ? '' : 's'} and try again.`,
                  retryAfterSec: failState.retryAfterSec,
                },
                429,
                { 'Retry-After': String(failState.retryAfterSec) }
              );
            }
            return json({ ok: false, stage: loginStage, error: 'WRONG_PIN', message: 'Wrong PIN, try again.' }, 401);
          }
          await clearPinFailures(env.DB, userLockKey);
          userId = String(existing.id);
        } else {
          const isChild = Boolean((parsedBody as { isChild?: unknown })?.isChild);
          const parentConsent = Boolean((parsedBody as { parentConsent?: unknown })?.parentConsent);
          if (isChild && !parentConsent) {
            return json(
              {
                ok: false,
                stage: 'login:validate',
                error: 'CONSENT_REQUIRED',
                message: 'Ask a parent or guardian to tick the consent box first (required for anyone under 18).',
              },
              400
            );
          }
          isNewUser = true;
          userId = uid('usr');
          loginStage = 'login:hash';
          const salt = generateSalt();
          const hash = await withTimeout(hashPin(pinStr, salt), 3000, 'PIN hashing');

          loginStage = 'login:insert-user';
          await env.DB.prepare(
            `INSERT INTO users (id, username_key, display_name, pin_hash, pin_salt, role, level, goal, buddy_id, weekly_goal, xp, level_number, streak, streak_freeze, last_active_date, active_dates_json, last_practice_at, onboarding_done, has_seen_tutorial, is_child_account, parent_consent_at, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, 'student', 'college', 'IIT', 'balu', 3, 0, 1, 0, 0, '', '[]', '', 0, 0, ?, ?, ?, ?)`
          )
            .bind(userId, key, display, hash, salt, isChild ? 1 : 0, isChild && parentConsent ? now : '', now, now)
            .run();
        }

        loginStage = 'login:sign-token';
        const exp = Date.now() + 30 * 24 * 60 * 60 * 1000;
        const token = await signSessionToken({ uid: userId, role: 'student', exp, jti: randomToken(12) }, env.AUTH_SECRET);
        const tokenHash = await sha256Hex(token);

        loginStage = 'login:insert-session';
        await env.DB.prepare('INSERT INTO sessions_auth (token_hash, user_id, role, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
          .bind(tokenHash, userId, 'student', exp, now)
          .run();

        loginStage = 'login:load-user';
        const u = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first<Record<string, unknown>>();
        const mapped = u ? await mapUserRow(env, u) : null;

        loginStage = 'login:cookie';
        const setCookie = buildSessionCookie(token, isSecure);
        return json(
          {
            ok: true,
            token,
            isNewUser,
            profileComplete: Boolean(mapped?.onboardingDone),
            user: mapped,
          },
          200,
          { 'Set-Cookie': setCookie }
        );
      } catch (loginErr) {
        const msg = safeErrMsg(loginErr);
        console.error(`[HILODUDE][${loginStage}]`, msg);
        return json({ ok: false, stage: loginStage, error: msg, message: msg }, 500);
      }
    }

    if (sub === 'auth/admin' && method === 'POST') {
      if (!env.ADMIN_PASSCODE || !env.AUTH_SECRET) {
        return json({ error: 'ADMIN_SECRET_MISSING', message: 'Server setup incomplete: ADMIN_PASSCODE or AUTH_SECRET missing.' }, 503);
      }
      const clientIp = getClientIp(request, opts.ip);
      const adminLockKeys = [{ key: `admin:ip:${clientIp}`, maxFails: ADMIN_MAX_FAILS_IP }];
      const adminLockout = await checkPinLockout(env.DB, adminLockKeys);
      if (adminLockout.locked) {
        const mins = Math.max(1, Math.ceil(adminLockout.retryAfterSec / 60));
        return json(
          {
            error: 'TOO_MANY_ATTEMPTS',
            message: `Too many wrong admin attempts. Please wait ${mins} minute${mins === 1 ? '' : 's'} and try again.`,
            retryAfterSec: adminLockout.retryAfterSec,
          },
          429,
          { 'Retry-After': String(adminLockout.retryAfterSec) }
        );
      }
      const { passcode } = (await request.json()) as { passcode?: string };
      if (String(passcode || '').trim() !== env.ADMIN_PASSCODE) {
        const failState = await recordPinFailure(env.DB, adminLockKeys);
        if (failState.lockedNow) {
          const mins = Math.max(1, Math.ceil(failState.retryAfterSec / 60));
          return json(
            {
              error: 'TOO_MANY_ATTEMPTS',
              message: `Too many wrong admin attempts. Please wait ${mins} minute${mins === 1 ? '' : 's'} and try again.`,
              retryAfterSec: failState.retryAfterSec,
            },
            429,
            { 'Retry-After': String(failState.retryAfterSec) }
          );
        }
        return json({ error: 'WRONG_PASSCODE', message: 'Wrong admin passcode, try again.' }, 401);
      }
      await clearPinFailures(env.DB, adminLockKeys[0].key);
      const now = new Date().toISOString();
      let admin = await env.DB.prepare("SELECT id FROM users WHERE username_key = '__admin__'").first<{ id: string }>();
      if (!admin) {
        const salt = generateSalt();
        const hash = await hashPin(randomToken(8), salt);
        await env.DB.prepare(
          `INSERT INTO users (id, username_key, display_name, pin_hash, pin_salt, role, onboarding_done, created_at, updated_at)
           VALUES ('usr_admin_root', '__admin__', 'Teacher / Admin', ?, ?, 'admin', 1, ?, ?)`
        )
          .bind(hash, salt, now, now)
          .run();
        admin = { id: 'usr_admin_root' };
      }
      const exp = Date.now() + 30 * 24 * 60 * 60 * 1000;
      const token = await signSessionToken({ uid: admin.id, role: 'admin', exp, jti: randomToken(12) }, env.AUTH_SECRET);
      await env.DB.prepare('INSERT INTO sessions_auth (token_hash, user_id, role, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
        .bind(await sha256Hex(token), admin.id, 'admin', exp, now)
        .run();
      return json({ ok: true, token, role: 'admin' }, 200, { 'Set-Cookie': buildSessionCookie(token, isSecure) });
    }

    if (sub === 'auth/logout' && method === 'POST') {
      const raw = extractAuthToken(request.headers.get('Authorization'), request.headers.get('Cookie'));
      if (raw) {
        await env.DB.prepare('DELETE FROM sessions_auth WHERE token_hash = ?')
          .bind(await sha256Hex(raw))
          .run();
      }
      return json({ ok: true }, 200, { 'Set-Cookie': buildClearCookie(isSecure) });
    }

    if ((sub === 'me' || sub === 'auth/me') && method === 'GET') {
      const session = await getSession(request, env);
      if (!session) return json({ authenticated: false, error: 'UNAUTHORIZED' }, 401);
      const settings = await getSettingsMap(env);
      if (session.role === 'admin') return json({ authenticated: true, role: 'admin', settings });

      const u = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(session.uid).first<Record<string, unknown>>();
      if (!u) return json({ authenticated: false, error: 'UNAUTHORIZED' }, 401);
      const user = await mapUserRow(env, u);

      const { results: reportRows } = await env.DB.prepare('SELECT * FROM reports WHERE user_id = ? ORDER BY created_at DESC LIMIT 60').bind(session.uid).all();
      const { results: attemptRows } = await env.DB.prepare('SELECT * FROM quiz_attempts WHERE user_id = ? ORDER BY completed_at DESC LIMIT 100').bind(session.uid).all();
      const { results: grammarRows } = await env.DB.prepare('SELECT * FROM grammar_progress WHERE user_id = ?').bind(session.uid).all();
      const { results: noteRows } = await env.DB.prepare('SELECT * FROM notes WHERE to_user_id = ? AND read = 0 ORDER BY created_at DESC').bind(session.uid).all();
      const { results: quizRows } = await env.DB.prepare("SELECT * FROM quizzes WHERE status = 'published' ORDER BY updated_at DESC").all();

      const activeRow = await env.DB.prepare("SELECT * FROM interviews WHERE user_id = ? AND status = 'in_progress' ORDER BY started_at DESC LIMIT 1")
        .bind(session.uid)
        .first<Record<string, unknown>>();
      let resumableInterview = null;
      if (activeRow) {
        const { results: tRows } = await env.DB.prepare('SELECT * FROM turns WHERE interview_id = ? ORDER BY turn_index ASC')
          .bind(String(activeRow.id))
          .all();
        resumableInterview = {
          id: String(activeRow.id),
          topicType: String(activeRow.topic_type),
          subject: String(activeRow.subject || ''),
          judgeId: String(activeRow.judge_id),
          questionLimit: activeRow.question_limit === null ? null : Number(activeRow.question_limit),
          currentIndex: Number(activeRow.current_index) || 0,
          summary: String(activeRow.summary || ''),
          cameraNotes: safeParse(activeRow.camera_notes_json, []),
          durationSec: Number(activeRow.duration_sec) || 0,
          startedAt: String(activeRow.started_at),
          turns: tRows.map((t) => ({
            id: String(t.id),
            turnIndex: Number(t.turn_index),
            questionText: String(t.question_text),
            studentAnswer: String(t.student_answer),
            isFollowUp: Boolean(t.is_follow_up),
            usedHint: Boolean(t.used_hint),
            typedFallback: Boolean(t.typed_fallback),
            skipped: Boolean(t.skipped),
            durationSec: Number(t.duration_sec),
            wpm: Number(t.wpm),
            pauseCount: Number(t.pause_count),
            fillerCounts: safeParse(t.filler_counts_json, {}),
            evalJson: safeParse(t.eval_json, null),
          })),
        };
      }

      const assignedQuizzes = quizRows
        .map(mapQuizRow)
        .filter(
          (q) =>
            q.audienceType === 'all' ||
            (q.audienceType === 'level' && (q.level === 'all' || q.level === user.level)) ||
            (q.audienceType === 'selected' && q.assignedStudentIds.includes(user.id))
        );

      const { results: learnedRows } = await env.DB.prepare('SELECT * FROM word_progress WHERE user_id = ? ORDER BY date_key DESC LIMIT 90')
        .bind(session.uid)
        .all<Record<string, unknown>>();
      const { results: savedWordRows } = await env.DB.prepare('SELECT * FROM saved_words WHERE user_id = ? ORDER BY saved_at DESC LIMIT 200')
        .bind(session.uid)
        .all<Record<string, unknown>>();
      const learnedWords = learnedRows.map((w) => ({
        dateKey: String(w.date_key),
        word: String(w.word),
        level: String(w.level),
        miniQuizDone: Boolean(w.mini_quiz_done),
        learnedAt: String(w.learned_at),
      }));
      const savedWords = savedWordRows.map((w) => ({
        word: String(w.word),
        level: String(w.level),
        savedAt: String(w.saved_at),
      }));
      const reqTz = getRequestTimezone(request);
      const wordStreak = computeWordStreak(learnedWords.map((w) => w.dateKey), reqTz);
      const prefs = await getUserPrefs(env, session.uid);
      const medals = await computeAndPersistMedals(env, session.uid);

      return json({
        authenticated: true,
        role: 'student',
        user,
        reports: reportRows.map(mapReportRow),
        attempts: attemptRows.map(mapAttemptRow),
        resumableInterview,
        grammar: grammarRows.map((g) => ({
          topic: String(g.topic),
          fixedCount: Number(g.fixed_count) || 0,
          attemptCount: Number(g.attempt_count) || 0,
          masteryPct: Number(g.mastery_pct) || 0,
          pendingMistakes: safeParse(g.pending_mistakes_json, []),
          nextReviewDate: String(g.next_review_date || ''),
        })),
        notes: noteRows.map((n) => ({
          id: String(n.id),
          toUserId: String(n.to_user_id),
          fromName: String(n.from_name),
          message: String(n.message),
          createdAt: String(n.created_at),
          read: Boolean(n.read),
        })),
        assignedQuizzes,
        learnedWords,
        savedWords,
        wordStreak,
        prefs,
        medals,
        settings,
      });
    }

    if (sub === 'custom-questions' && method === 'GET') {
      const { results } = await env.DB.prepare('SELECT * FROM custom_questions ORDER BY created_at DESC').all();
      return json(results.map(mapCustomQuestionRow));
    }

    // --- PROVIDER-NEUTRAL AI ADAPTER (ZERO GEMINI / ZERO GOOGLE GENAI) ---
    if (sub === 'ai' && method === 'POST') {
      const session = await getSession(request, env);
      const rateKey =
        session?.uid || opts.ip || request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'anon';
      if (!checkRateLimit(`ai:${rateKey}`, 45)) {
        return json({ error: 'RATE_LIMITED', message: 'The coach is thinking, please wait a moment...' }, 429);
      }
      const { action, payload } = (await request.json()) as { action: string; payload?: Record<string, unknown> };
      const aiCaps = getCapabilities(env);
      if (!aiCaps.ai.enabled) {
        return json({ available: false, source: 'scripted', error: 'AI_PROVIDER_NOT_CONFIGURED' }, 200);
      }

      try {
        if (action === 'web-coach') {
          const cacheKey = await sha256Hex(`wc:v2:${payload?.institute}:${payload?.level}:english`);
          const hit = await env.DB.prepare('SELECT value_json, created_at FROM ai_cache WHERE cache_key = ?')
            .bind(cacheKey)
            .first<{ value_json: string; created_at: number }>();
          if (hit && Date.now() - Number(hit.created_at) < 7 * 86400000) {
            return json({ ...JSON.parse(String(hit.value_json)), source: 'provider' });
          }
          const res = await callProviderAI(env, {
            system: 'You are a warm, child-safe English communication coach. Never ask for personal info.',
            user: `Give 3 concise, practical sentences of advice for a ${payload?.level} learner preparing for English speaking interviews (${payload?.institute}). Focus areas: ${((payload?.weaknesses as string[]) || []).join(', ')}.`,
            maxTokens: 200,
          });
          if (!res.available) return json({ available: false, source: 'scripted' }, 200);
          const out = { advice: sanitizeChildSafeReply(res.text), sources: [] };
          await env.DB.prepare('INSERT OR REPLACE INTO ai_cache (cache_key, value_json, created_at) VALUES (?, ?, ?)')
            .bind(cacheKey, JSON.stringify(out), Date.now())
            .run();
          return json({ ...out, source: 'provider' });
        }

        if (action === 'hint') {
          const res = await callProviderAI(env, {
            system: 'Give only ONE brief sentence-starter hint (max 14 words). Be warm and child-safe.',
            user: `Learner paused on: "${String(payload?.question || '').slice(0, 260)}".`,
            maxTokens: 60,
          });
          if (!res.available) return json({ available: false, source: 'scripted' }, 200);
          return json({ text: sanitizeChildSafeReply(res.text), source: 'provider' });
        }

        if (action === 'turn') {
          const isJunior = payload?.level === 'junior';
          const sys = isJunior
            ? 'You are a very kind, cheerful teacher talking with a 6-to-10-year-old child. Use simple short words. Never ask about resumes, work, or personal details like phone/address. Ask ONE tiny fun question at a time under 24 words. Always react to what the child actually said.'
            : `You are a courteous, realistic English communication interviewer for a ${payload?.level} learner. React in one short sentence referencing what the learner actually said. Never invent answers. Never ask for personal details. Ask ONE clear question at a time under 35 words.`;
          const res = await callProviderAI(env, {
            system: sys,
            user: `Turn ${payload?.questionIndex} (limit: ${payload?.limit || 'Unlimited'}). Allow follow-up: ${payload?.allowFollowUp}. Summary: ${String(payload?.summary || '').slice(0, 400)}. Learner said: "${String(payload?.studentAnswer || '').slice(0, 800)}". Next bank question: "${String(payload?.nextBankQuestion || '').slice(0, 260)}". Return JSON ONLY: {"reaction":"","nextAction":"followup"|"next","spokenText":"","questionOnly":"","emotion":"neutral"|"pleased"|"thoughtful"|"encouraging"|"concerned","qualityEstimate":7,"summaryUpdate":""}`,
            jsonMode: true,
            temperature: 0.3,
            maxTokens: 280,
          });
          const parsed = res.available ? extractJsonObject(res.text) : null;
          if (!parsed) return json({ available: false, source: 'scripted' }, 200);
          parsed.reaction = sanitizeChildSafeReply(String(parsed.reaction || ''));
          parsed.spokenText = sanitizeChildSafeReply(String(parsed.spokenText || ''));
          parsed.questionOnly = sanitizeChildSafeReply(String(parsed.questionOnly || ''));
          return json({ ...parsed, source: 'provider' });
        }

        if (action === 'eval-turn') {
          const normQ = String(payload?.question || '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 300);
          const normA = String(payload?.answer || '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 900);
          const evalCacheKey = await sha256Hex(`eval:v2:${String(payload?.level || 'school')}:${normQ}:${normA}`);
          const cached = await env.DB.prepare('SELECT value_json FROM ai_cache WHERE cache_key = ?')
            .bind(evalCacheKey)
            .first<{ value_json: string }>();
          if (cached?.value_json) {
            return json({ ...JSON.parse(String(cached.value_json)), source: 'provider' });
          }
          const res = await callProviderAI(env, {
            system: 'Score honestly and consistently (0-10). Be kind and child-safe. Return JSON only.',
            user: `Evaluate this ${payload?.level} spoken answer. Q: ${String(payload?.question || '').slice(0, 300)} A: ${String(payload?.answer || '').slice(0, 900)}. Return JSON: {"score":0,"mistakes":[{"original":"","corrected":"","explanation":"","type":"grammar"}],"note":"","modelAnswer":""}. Max 3 mistakes.`,
            jsonMode: true,
            temperature: 0,
            maxTokens: 320,
          });
          const parsed = res.available ? extractJsonObject(res.text) : null;
          if (!parsed) return json({ available: false, source: 'scripted' }, 200);
          await env.DB.prepare('INSERT OR REPLACE INTO ai_cache (cache_key, value_json, created_at) VALUES (?, ?, ?)')
            .bind(evalCacheKey, JSON.stringify(parsed), Date.now())
            .run();
          return json({ ...parsed, source: 'provider' });
        }

        if (action === 'finalize-report') {
          const res = await callProviderAI(env, {
            system: 'Summarize an English speaking session kindly and clearly. Return JSON only.',
            user: `Level: ${payload?.level} | Goal: ${payload?.goal} | Avg Turn Score: ${payload?.avgTurnScore}/10 | WPM: ${payload?.wpm} | Fillers: ${JSON.stringify(payload?.fillerWords)} | Mistakes: ${payload?.mistakeCount} | Notes: ${JSON.stringify(((payload?.notes as string[]) || []).slice(0, 6))}. Return JSON: {"strengths":["","",""],"weaknesses":["","",""],"tips":[{"title":"","detail":"","exercise":""}],"coachSummary":"","nextPractice":["","",""]}.`,
            jsonMode: true,
            maxTokens: 450,
          });
          const parsed = res.available ? extractJsonObject(res.text) : null;
          if (!parsed) return json({ available: false, source: 'scripted' }, 200);
          return json({ ...parsed, source: 'provider' });
        }

        if (action === 'generate-quiz') {
          const count = Math.min(12, Math.max(3, Number(payload?.count) || 5));
          const res = await callProviderAI(env, {
            system: 'Write realistic, everyday Indian-context English grammar MCQs suitable for children and students. Return JSON only.',
            user: `Generate ${count} MCQs on "${payload?.topic}" for level "${payload?.level}". Return JSON: {"questions":[{"prompt":"","options":["","","",""],"correctIndex":0,"explanation":"","topic":""}]}.`,
            jsonMode: true,
            maxTokens: 900,
          });
          const parsed = res.available ? extractJsonObject(res.text) : null;
          if (!parsed) return json({ available: false, source: 'scripted' }, 200);
          return json({ ...parsed, source: 'provider' });
        }

        if (action === 'weak-areas-summary') {
          const res = await callProviderAI(env, {
            system: 'You are a lead English coach. Write 3 crisp, helpful sentences.',
            user: `Review class-wide performance data: ${JSON.stringify(payload?.stats || {}).slice(0, 2500)}`,
            maxTokens: 160,
          });
          if (!res.available) return json({ available: false, source: 'scripted' }, 200);
          return json({ summary: sanitizeChildSafeReply(res.text), source: 'provider' });
        }

        return json({ error: 'UNKNOWN_ACTION' }, 400);
      } catch {
        return json({ available: false, source: 'scripted', error: 'AI_UNAVAILABLE' }, 200);
      }
    }

    // --- PROVIDER-NEUTRAL VOICE TTS / STT ---
    if (sub === 'voice/tts' && method === 'POST') {
      const session = await getSession(request, env);
      const rateKey = session?.uid || getClientIp(request, opts.ip);
      if (!checkRateLimit(`tts:${rateKey}`, 60)) {
        return json({ error: 'RATE_LIMITED' }, 429);
      }
      const body = (await request.json()) as {
        text?: string;
        voiceId?: string;
        characterId?: string;
        lang?: string;
        rate?: number;
        pitch?: number;
        emotion?: string;
      };
      // Look up display name purely so our server scrubs it BEFORE anything reaches Fish Audio
      let learnerName = '';
      if (session?.uid) {
        const userRow = await env.DB.prepare('SELECT display_name FROM users WHERE id = ?')
          .bind(session.uid)
          .first<{ display_name?: string }>();
        learnerName = String(userRow?.display_name || '');
      }
      const ttsResult = await synthesizeSpeechWithFallback(env, {
        text: String(body.text || ''),
        voiceId: body.voiceId,
        characterId: body.characterId || body.voiceId,
        learnerName,
        lang: body.lang,
        rate: body.rate,
        pitch: body.pitch,
        emotion: body.emotion,
      });
      if (!ttsResult.response) {
        return json(
          {
            available: false,
            mode: 'browser_backup',
            fallback: 'browser_backup',
            reason: ttsResult.reason || 'not_configured',
            message:
              ttsResult.message ||
              'Natural voice is unavailable right now. Using captions and browser voice backup.',
          },
          200
        );
      }
      return ttsResult.response;
    }

    if (sub === 'voice/stt' && method === 'POST') {
      const session = await getSession(request, env);
      const rateKey = session?.uid || getClientIp(request, opts.ip);
      if (!checkRateLimit(`stt:${rateKey}`, 40)) {
        return json({ error: 'RATE_LIMITED' }, 429);
      }
      const body = (await request.json()) as { audioBase64?: string; mimeType?: string; lang?: string };
      const res = await transcribeAudio(env, {
        audioBase64: String(body.audioBase64 || ''),
        mimeType: body.mimeType,
        lang: body.lang,
      });
      return json(res);
    }

    // --- SAFETY REPORT (accessible during practice so learners can flag any reply immediately) ---
    if (sub === 'safety/report' && method === 'POST') {
      const session = await getSession(request, env);
      const body = (await request.json()) as { context?: string; messageText?: string; reason?: string };
      const id = uid('srep');
      await env.DB.prepare(
        'INSERT INTO safety_reports (id, user_id, context, message_text, reason, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      )
        .bind(
          id,
          session?.uid || null,
          String(body.context || 'app').slice(0, 60),
          String(body.messageText || '').slice(0, 1000),
          String(body.reason || 'inappropriate_or_confusing').slice(0, 200),
          new Date().toISOString()
        )
        .run();
      return json({ ok: true, id });
    }

    // Return readable 404 for unknown routes instead of 401 when unauthenticated
    const isKnownAuthRoute =
      ((sub === 'profile' && (method === 'GET' || method === 'PUT')) ||
        (sub === 'profile/prefs' && method === 'PUT') ||
        (sub === 'words' && method === 'GET') ||
        (sub === 'words/learn' && method === 'POST') ||
        (sub === 'words/save' && method === 'POST') ||
        (sub.startsWith('words/save/') && method === 'DELETE') ||
        (sub === 'medals' && method === 'GET') ||
        (sub === 'badges/secret' && method === 'POST') ||
        (sub === 'interviews' && method === 'POST') ||
        (sub.startsWith('interviews/') && !sub.endsWith('/turns') && method === 'PUT') ||
        (sub.startsWith('interviews/') && sub.endsWith('/turns') && method === 'POST') ||
        (sub.startsWith('turns/') && sub.endsWith('/eval') && method === 'PUT') ||
        (sub === 'reports' && method === 'POST') ||
        (sub.startsWith('reports/') && sub.endsWith('/share') && method === 'PUT') ||
        (sub === 'quiz-attempts' && method === 'POST') ||
        (sub === 'grammar-progress' && method === 'PUT') ||
        (sub.startsWith('notes/') && sub.endsWith('/read') && method === 'PUT') ||
        (sub === 'admin/overview' && method === 'GET') ||
        (sub === 'admin/quizzes' && method === 'POST') ||
        (sub.startsWith('admin/quizzes/') && method === 'DELETE') ||
        (sub === 'admin/custom-questions' && method === 'POST') ||
        (sub.startsWith('admin/custom-questions/') && method === 'DELETE') ||
        (sub === 'admin/notes' && method === 'POST') ||
        (sub === 'admin/settings' && method === 'PUT') ||
        (sub === 'admin/hr-users' && (method === 'GET' || method === 'POST')) ||
        (sub.startsWith('admin/hr-users/') && method === 'PUT') ||
        (sub === 'admin/safety-reports' && method === 'GET'));

    if (!isKnownAuthRoute) {
      return json({ ok: false, error: 'Route not found', path: normalizedPath, method }, 404);
    }

    // --- Authenticated routes ---
    const session = await getSession(request, env);
    if (!session) return json({ error: 'UNAUTHORIZED' }, 401);

    if (sub === 'profile' && method === 'GET') {
      if (session.role === 'admin') {
        return json({ ok: true, role: 'admin', user: null });
      }
      const u = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(session.uid).first<Record<string, unknown>>();
      if (!u) return json({ ok: false, error: 'UNAUTHORIZED' }, 401);
      return json({ ok: true, user: await mapUserRow(env, u) });
    }

    if (sub === 'profile' && method === 'PUT') {
      if (session.role !== 'student') return json({ error: 'FORBIDDEN' }, 403);
      const { level, goal, buddyId, weeklyGoal, onboardingDone, hasSeenTutorial } = (await request.json()) as Record<string, unknown>;
      const now = new Date().toISOString();
      const cur = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(session.uid).first<Record<string, unknown>>();
      const currentTutorial = cur?.has_seen_tutorial === undefined ? 1 : Number(cur?.has_seen_tutorial) || 0;
      await env.DB.prepare('UPDATE users SET level=?, goal=?, buddy_id=?, weekly_goal=?, onboarding_done=?, has_seen_tutorial=?, updated_at=? WHERE id=?')
        .bind(
          level || cur?.level || 'college',
          goal || cur?.goal || 'IIT',
          buddyId || cur?.buddy_id || 'balu',
          Number(weeklyGoal) || Number(cur?.weekly_goal) || 3,
          onboardingDone !== undefined ? (onboardingDone ? 1 : 0) : Number(cur?.onboarding_done) || 0,
          hasSeenTutorial !== undefined ? (hasSeenTutorial ? 1 : 0) : currentTutorial,
          now,
          session.uid
        )
        .run();
      const updated = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(session.uid).first<Record<string, unknown>>();
      return json({ user: updated ? await mapUserRow(env, updated) : null });
    }

    if (sub === 'profile/prefs' && method === 'PUT') {
      if (session.role !== 'student') return json({ error: 'FORBIDDEN' }, 403);
      const { buddyAccessory, profileBg } = (await request.json()) as Record<string, unknown>;
      const now = new Date().toISOString();
      const cur = await getUserPrefs(env, session.uid);
      const nextAcc = String(buddyAccessory || cur.buddyAccessory || 'none').slice(0, 32);
      const nextBg = String(profileBg || cur.profileBg || 'indigo_desk').slice(0, 40);
      await env.DB.prepare(
        `INSERT INTO user_prefs (user_id, buddy_accessory, profile_bg, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET buddy_accessory = excluded.buddy_accessory, profile_bg = excluded.profile_bg, updated_at = excluded.updated_at`
      )
        .bind(session.uid, nextAcc, nextBg, now)
        .run();
      return json({ ok: true, prefs: { buddyAccessory: nextAcc, profileBg: nextBg } });
    }

    if (sub === 'words' && method === 'GET') {
      const { results: learnedRows } = await env.DB.prepare('SELECT * FROM word_progress WHERE user_id = ? ORDER BY date_key DESC LIMIT 90')
        .bind(session.uid)
        .all<Record<string, unknown>>();
      const { results: savedRows } = await env.DB.prepare('SELECT * FROM saved_words WHERE user_id = ? ORDER BY saved_at DESC LIMIT 200')
        .bind(session.uid)
        .all<Record<string, unknown>>();
      const learnedWords = learnedRows.map((w) => ({
        dateKey: String(w.date_key),
        word: String(w.word),
        level: String(w.level),
        miniQuizDone: Boolean(w.mini_quiz_done),
        learnedAt: String(w.learned_at),
      }));
      return json({
        learnedWords,
        savedWords: savedRows.map((w) => ({
          word: String(w.word),
          level: String(w.level),
          savedAt: String(w.saved_at),
        })),
        wordStreak: computeWordStreak(learnedWords.map((w) => w.dateKey), getRequestTimezone(request)),
      });
    }

    if (sub === 'words/learn' && method === 'POST') {
      if (session.role !== 'student') return json({ error: 'FORBIDDEN' }, 403);
      const body = (await request.json()) as {
        word?: string;
        level?: string;
        dateKey?: string;
        miniQuizDone?: boolean;
        miniQuizScore?: number;
      };
      const word = String(body.word || '').trim().slice(0, 60);
      if (!word) return json({ error: 'MISSING_WORD' }, 400);
      const reqTz = getRequestTimezone(request);
      const dateKey = String(body.dateKey || todayISO(0, reqTz)).slice(0, 12);
      const level = String(body.level || 'school');
      const quizDone = Boolean(body.miniQuizDone || body.miniQuizScore !== undefined);
      const now = new Date().toISOString();

      const existing = await env.DB.prepare('SELECT * FROM word_progress WHERE user_id = ? AND date_key = ?')
        .bind(session.uid, dateKey)
        .first<{ mini_quiz_done: number }>();

      let baseXp = 0;
      const breakdown: Array<{ label: string; xp: number }> = [];
      if (!existing) {
        await env.DB.prepare(
          'INSERT INTO word_progress (id, user_id, date_key, word, level, mini_quiz_done, learned_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        )
          .bind(uid('wp'), session.uid, dateKey, word, level, quizDone ? 1 : 0, now)
          .run();
        baseXp += 10;
        breakdown.push({ label: 'Word of the Day', xp: 10 });
        if (quizDone) {
          baseXp += 10;
          breakdown.push({ label: 'Word mini quiz bonus', xp: 10 });
        }
      } else if (quizDone && !existing.mini_quiz_done) {
        await env.DB.prepare('UPDATE word_progress SET mini_quiz_done = 1 WHERE user_id = ? AND date_key = ?')
          .bind(session.uid, dateKey)
          .run();
        baseXp += 10;
        breakdown.push({ label: 'Word mini quiz bonus', xp: 10 });
      }

      const { results: learnedRows } = await env.DB.prepare(
        'SELECT date_key, word, level, mini_quiz_done, learned_at FROM word_progress WHERE user_id = ? ORDER BY date_key DESC LIMIT 120'
      )
        .bind(session.uid)
        .all<Record<string, unknown>>();
      const { results: savedCountRow } = await env.DB.prepare('SELECT word FROM saved_words WHERE user_id = ?')
        .bind(session.uid)
        .all<{ word: string }>();

      const learnedWords = learnedRows.map((w) => ({
        dateKey: String(w.date_key),
        word: String(w.word),
        level: String(w.level),
        miniQuizDone: Boolean(w.mini_quiz_done),
        learnedAt: String(w.learned_at),
      }));
      const wordStreak = computeWordStreak(learnedWords.map((r) => r.dateKey), reqTz);
      const uniqueWords = new Set([
        ...learnedWords.map((r) => r.word.toLowerCase()),
        ...savedCountRow.map((s) => String(s.word).toLowerCase()),
      ]).size;

      const badgeIds: string[] = ['word_collector_1'];
      if (uniqueWords >= 10) badgeIds.push('word_collector_10');
      if (uniqueWords >= 50) badgeIds.push('word_collector_50');
      if (uniqueWords >= 100) badgeIds.push('word_collector_100');
      if (wordStreak >= 7) badgeIds.push('word_streak_7');

      const result = await applyStreakAndXp(env, session.uid, baseXp, badgeIds, breakdown, reqTz);
      const updatedUser = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(session.uid).first<Record<string, unknown>>();
      return json({
        ok: true,
        alreadyLearned: Boolean(existing),
        learnedWords,
        wordStreak,
        ...result,
        user: updatedUser ? await mapUserRow(env, updatedUser) : null,
      });
    }

    if (sub === 'words/save' && method === 'POST') {
      if (session.role !== 'student') return json({ error: 'FORBIDDEN' }, 403);
      const body = (await request.json()) as { word?: string; level?: string };
      const word = String(body.word || '').trim().slice(0, 60);
      if (!word) return json({ error: 'MISSING_WORD' }, 400);
      const now = new Date().toISOString();
      await env.DB.prepare(
        'INSERT OR IGNORE INTO saved_words (id, user_id, word, level, saved_at) VALUES (?, ?, ?, ?, ?)'
      )
        .bind(uid('sw'), session.uid, word, String(body.level || 'school'), now)
        .run();
      const { results: swRows } = await env.DB.prepare(
        'SELECT word, level, saved_at FROM saved_words WHERE user_id = ? ORDER BY saved_at DESC LIMIT 200'
      )
        .bind(session.uid)
        .all<Record<string, unknown>>();
      return json({
        ok: true,
        word,
        savedAt: now,
        savedWords: swRows.map((w) => ({
          word: String(w.word),
          level: String(w.level),
          savedAt: String(w.saved_at),
        })),
      });
    }

    if (sub.startsWith('words/save/') && method === 'DELETE') {
      if (session.role !== 'student') return json({ error: 'FORBIDDEN' }, 403);
      const word = decodeURIComponent(sub.slice('words/save/'.length)).trim();
      await env.DB.prepare('DELETE FROM saved_words WHERE user_id = ? AND lower(word) = lower(?)')
        .bind(session.uid, word)
        .run();
      const { results: swRows } = await env.DB.prepare(
        'SELECT word, level, saved_at FROM saved_words WHERE user_id = ? ORDER BY saved_at DESC LIMIT 200'
      )
        .bind(session.uid)
        .all<Record<string, unknown>>();
      return json({
        ok: true,
        savedWords: swRows.map((w) => ({
          word: String(w.word),
          level: String(w.level),
          savedAt: String(w.saved_at),
        })),
      });
    }

    if (sub === 'medals' && method === 'GET') {
      return json({ ok: true, medals: await computeAndPersistMedals(env, session.uid) });
    }

    if (sub === 'badges/secret' && method === 'POST') {
      if (session.role !== 'student') return json({ error: 'FORBIDDEN' }, 403);
      const { badgeId } = (await request.json()) as { badgeId?: string };
      const allowed = new Set(['secret_buddy_fan', 'secret_all_rounder']);
      if (!badgeId || !allowed.has(badgeId)) return json({ error: 'INVALID_BADGE' }, 400);
      const existing = await env.DB.prepare('SELECT id FROM badges WHERE user_id = ? AND badge_id = ?')
        .bind(session.uid, badgeId)
        .first<{ id: string }>();
      let unlocked = false;
      if (!existing) {
        await env.DB.prepare('INSERT OR IGNORE INTO badges (id, user_id, badge_id, earned_at) VALUES (?, ?, ?, ?)')
          .bind(uid('bdg'), session.uid, badgeId, new Date().toISOString())
          .run();
        unlocked = true;
      }
      const updatedUser = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(session.uid).first<Record<string, unknown>>();
      return json({
        ok: true,
        unlocked,
        newBadges: unlocked ? [badgeId] : [],
        user: updatedUser ? await mapUserRow(env, updatedUser) : null,
      });
    }

    if (sub === 'interviews' && method === 'POST') {
      if (session.role !== 'student') return json({ error: 'FORBIDDEN' }, 403);
      const b = (await request.json()) as Record<string, unknown>;
      const id = uid('int');
      const now = new Date().toISOString();
      const u = await env.DB.prepare('SELECT display_name, level, goal FROM users WHERE id = ?').bind(session.uid).first<Record<string, unknown>>();
      await env.DB.prepare("UPDATE interviews SET status='completed', ended_at=? WHERE user_id=? AND status='in_progress'").bind(now, session.uid).run();
      await env.DB.prepare(
        `INSERT INTO interviews (id, user_id, user_name, level, goal, topic_type, subject, judge_id, question_limit, current_index, status, summary, camera_notes_json, duration_sec, started_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'in_progress', '', '[]', 0, ?)`
      )
        .bind(id, session.uid, String(u?.display_name || ''), String(u?.level || 'college'), String(u?.goal || 'IIT'), String(b.topicType || 'english'), String(b.subject || ''), String(b.judgeId || 'judge_male'), b.questionLimit ?? null, now)
        .run();
      return json({ id, startedAt: now });
    }

    if (sub.startsWith('interviews/') && !sub.endsWith('/turns') && method === 'PUT') {
      const intId = sub.split('/')[1];
      const { currentIndex, summary, cameraNotes, durationSec, status } = (await request.json()) as Record<string, unknown>;
      const existing = await env.DB.prepare('SELECT * FROM interviews WHERE id = ? AND user_id = ?').bind(intId, session.uid).first<Record<string, unknown>>();
      if (!existing) return json({ error: 'NOT_FOUND' }, 404);
      await env.DB.prepare(
        'UPDATE interviews SET current_index=?, summary=?, camera_notes_json=?, duration_sec=?, status=?, ended_at=? WHERE id=?'
      )
        .bind(
          currentIndex !== undefined ? Number(currentIndex) : Number(existing.current_index),
          summary !== undefined ? String(summary) : String(existing.summary),
          cameraNotes !== undefined ? JSON.stringify(cameraNotes) : String(existing.camera_notes_json),
          durationSec !== undefined ? Number(durationSec) : Number(existing.duration_sec),
          status || String(existing.status),
          status === 'completed' ? new Date().toISOString() : String(existing.ended_at || ''),
          intId
        )
        .run();
      return json({ ok: true });
    }

    if (sub.startsWith('interviews/') && sub.endsWith('/turns') && method === 'POST') {
      const intId = sub.split('/')[1];
      const t = (await request.json()) as Record<string, unknown>;
      const id = String(t.id || uid('trn'));
      const now = new Date().toISOString();
      await env.DB.prepare(
        `INSERT OR REPLACE INTO turns (id, interview_id, user_id, turn_index, question_text, student_answer, is_follow_up, used_hint, typed_fallback, skipped, duration_sec, wpm, pause_count, filler_counts_json, eval_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(id, intId, session.uid, Number(t.turnIndex) || 0, String(t.questionText || ''), String(t.studentAnswer || ''), t.isFollowUp ? 1 : 0, t.usedHint ? 1 : 0, t.typedFallback ? 1 : 0, t.skipped ? 1 : 0, Number(t.durationSec) || 0, Number(t.wpm) || 0, Number(t.pauseCount) || 0, JSON.stringify(t.fillerCounts || {}), t.evalJson ? JSON.stringify(t.evalJson) : '', now)
        .run();
      await env.DB.prepare('UPDATE interviews SET current_index=?, duration_sec=? WHERE id=? AND user_id=?')
        .bind((Number(t.turnIndex) || 0) + 1, Number(t.totalElapsedSec) || 0, intId, session.uid)
        .run();
      const reqTz = getRequestTimezone(request);
      await env.DB.prepare('UPDATE users SET last_practice_at=?, last_active_date=? WHERE id=?').bind(now, todayISO(0, reqTz), session.uid).run();
      return json({ id });
    }

    if (sub.startsWith('turns/') && sub.endsWith('/eval') && method === 'PUT') {
      const turnId = sub.split('/')[1];
      const body = (await request.json()) as { evalJson?: unknown };
      await env.DB.prepare('UPDATE turns SET eval_json = ? WHERE id = ? AND user_id = ?')
        .bind(JSON.stringify(body?.evalJson || {}), turnId, session.uid)
        .run();
      return json({ ok: true });
    }

    if (sub === 'reports' && method === 'POST') {
      if (session.role !== 'student') return json({ error: 'FORBIDDEN' }, 403);
      const r = (await request.json()) as Record<string, unknown>;
      const id = String(r.id || uid('rep'));
      const now = new Date().toISOString();
      const u = await env.DB.prepare('SELECT display_name, level, goal FROM users WHERE id=?').bind(session.uid).first<Record<string, unknown>>();
      await env.DB.prepare(
        `INSERT OR REPLACE INTO reports (id, interview_id, user_id, user_name, level, goal, topic_type, subject, overall_score, scores_json, mistakes_json, filler_words_json, wpm, pauses, avg_answer_words, vocab_variety, strengths_json, weaknesses_json, tips_json, model_answers_json, coach_summary, web_coach_advice, web_coach_sources_json, next_practice_json, shared_with_teacher, previous_score, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          id,
          String(r.interviewId),
          session.uid,
          String(u?.display_name || ''),
          String(r.level || u?.level || 'college'),
          String(r.goal || u?.goal || 'IIT'),
          String(r.topicType || 'general'),
          String(r.subject || ''),
          Number(r.overallScore) || 0,
          JSON.stringify(r.scores || {}),
          JSON.stringify(r.mistakes || []),
          JSON.stringify(r.fillerWords || {}),
          Number(r.wpm) || 0,
          Number(r.pauses) || 0,
          Number(r.avgAnswerWords) || 0,
          Number(r.vocabVariety) || 0,
          JSON.stringify(r.strengths || []),
          JSON.stringify(r.weaknesses || []),
          JSON.stringify(r.tips || []),
          JSON.stringify(r.modelAnswers || []),
          String(r.coachSummary || ''),
          String(r.webCoachAdvice || ''),
          JSON.stringify(r.webCoachSources || []),
          JSON.stringify(r.nextPractice || []),
          r.sharedWithTeacher ? 1 : 0,
          r.previousScore ?? null,
          now
        )
        .run();
      await env.DB.prepare("UPDATE interviews SET status='completed', report_id=?, ended_at=? WHERE id=? AND user_id=?")
        .bind(id, now, String(r.interviewId), session.uid)
        .run();

      const turnCountRow = await env.DB.prepare('SELECT COUNT(*) as c FROM turns WHERE interview_id = ?')
        .bind(String(r.interviewId))
        .first<{ c: number }>();
      const totalReportsRow = await env.DB.prepare('SELECT COUNT(*) as c FROM reports WHERE user_id = ?')
        .bind(session.uid)
        .first<{ c: number }>();
      const tCount = Number(turnCountRow?.c || 0);
      const totalReps = Number(totalReportsRow?.c || 1);
      const fillersObj = (r.fillerWords as Record<string, number>) || {};
      const totalFillers = Object.values(fillersObj).reduce((s, n) => s + Number(n || 0), 0);
      const sc = (r.scores as Record<string, number>) || {};
      const badges = ['first_interview'];
      if (totalReps >= 5) badges.push('five_interviews');
      if (totalReps >= 25) badges.push('twentyfive_interviews');
      if (tCount >= 20) badges.push('marathon_20');
      if (Number(sc.confidence) >= 8) badges.push('calm_under_pressure');
      if (Number(sc.clarity) >= 8) badges.push('clear_speaker');
      if (tCount >= 3 && totalFillers <= 1) badges.push('filler_free');
      if (Number(r.overallScore) >= 85) badges.push('storyteller_badge');
      if (r.previousScore !== undefined && Number(r.overallScore) - Number(r.previousScore) >= 15) badges.push('comeback_kid');
      if (r.previousScore !== undefined && Number(r.overallScore) - Number(r.previousScore) >= 20) badges.push('secret_big_leap');

      const lenXp = tCount >= 12 ? 95 : tCount >= 8 ? 65 : 40;
      const answerXp = Math.min(120, tCount * 8);
      const scoreBonus = Number(r.overallScore) >= 85 ? 35 : Number(r.overallScore) >= 70 ? 20 : 0;
      const breakdown = [
        { label: `Interview complete (${tCount} Qs)`, xp: lenXp },
        { label: 'Spoken answers', xp: answerXp },
      ];
      if (scoreBonus > 0) breakdown.push({ label: `Score bonus (${r.overallScore}/100)`, xp: scoreBonus });
      const resXp = await applyStreakAndXp(env, session.uid, lenXp + answerXp + scoreBonus, badges, breakdown, getRequestTimezone(request));
      const medals = await computeAndPersistMedals(env, session.uid);

      const updatedUser = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(session.uid).first<Record<string, unknown>>();
      const savedRep = await env.DB.prepare('SELECT * FROM reports WHERE id = ?').bind(id).first<Record<string, unknown>>();
      return json({
        report: savedRep ? mapReportRow(savedRep) : null,
        user: updatedUser ? await mapUserRow(env, updatedUser) : null,
        medals,
        ...resXp,
      });
    }

    if (sub.startsWith('reports/') && sub.endsWith('/share') && method === 'PUT') {
      const repId = sub.split('/')[1];
      await env.DB.prepare('UPDATE reports SET shared_with_teacher = 1 WHERE id = ? AND user_id = ?').bind(repId, session.uid).run();
      await env.DB.prepare('INSERT OR IGNORE INTO badges (id, user_id, badge_id, earned_at) VALUES (?, ?, ?, ?)')
        .bind(uid('bdg'), session.uid, 'secret_teacher_pride', new Date().toISOString())
        .run();
      return json({ ok: true });
    }

    if (sub === 'quiz-attempts' && method === 'POST') {
      if (session.role !== 'student') return json({ error: 'FORBIDDEN' }, 403);
      const a = (await request.json()) as Record<string, unknown>;
      const u = await env.DB.prepare('SELECT display_name, level FROM users WHERE id = ?').bind(session.uid).first<Record<string, unknown>>();
      const id = uid('qa');
      const now = new Date().toISOString();
      const reqTz = getRequestTimezone(request);
      const todayKey = todayISO(0, reqTz);
      const score = Number(a.score) || 0;
      const total = Math.max(1, Number(a.total) || 1);
      const accuracy = Math.round((score / total) * 100);

      const todayCountRow = await env.DB.prepare('SELECT COUNT(*) as c FROM quiz_attempts WHERE user_id = ? AND completed_at LIKE ?')
        .bind(session.uid, `${todayKey}%`)
        .first<{ c: number }>();
      const totalAttemptsRow = await env.DB.prepare('SELECT COUNT(*) as c FROM quiz_attempts WHERE user_id = ?')
        .bind(session.uid)
        .first<{ c: number }>();
      const prevAttempt = await env.DB.prepare('SELECT accuracy FROM quiz_attempts WHERE user_id = ? ORDER BY completed_at DESC LIMIT 1')
        .bind(session.uid)
        .first<{ accuracy: number }>();

      await env.DB.prepare(
        `INSERT INTO quiz_attempts (id, quiz_id, quiz_title, user_id, user_name, level, is_daily, score, total, accuracy, answers_json, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(id, String(a.quizId), String(a.quizTitle || 'Daily Quiz'), session.uid, String(u?.display_name || ''), String(u?.level || 'college'), a.isDaily ? 1 : 0, score, total, accuracy, JSON.stringify(a.answers || []), now)
        .run();

      const isFirstToday = Number(todayCountRow?.c || 0) === 0;
      const totalQuizzes = Number(totalAttemptsRow?.c || 0) + 1;
      const ansXp = score * 4;
      const firstBonus = isFirstToday ? 20 : 0;
      const perfectBonus = accuracy === 100 ? 25 : 0;
      const breakdown = [{ label: `Quiz answers (${score}/${total})`, xp: ansXp }];
      if (firstBonus > 0) breakdown.push({ label: 'First quiz today', xp: firstBonus });
      if (perfectBonus > 0) breakdown.push({ label: 'Perfect score bonus', xp: perfectBonus });

      const qBadges = ['quiz_starter'];
      if (totalQuizzes >= 10) qBadges.push('quiz_master');
      if (totalQuizzes >= 30) qBadges.push('quiz_champion');
      if (accuracy === 100) qBadges.push('perfect_10');
      if (Number(todayCountRow?.c || 0) >= 1) qBadges.push('speed_thinker');
      if (prevAttempt && accuracy - Number(prevAttempt.accuracy) >= 15) qBadges.push('comeback_kid');

      const resXp = await applyStreakAndXp(env, session.uid, ansXp + firstBonus + perfectBonus, qBadges, breakdown, reqTz);
      const updatedUser = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(session.uid).first<Record<string, unknown>>();
      return json({ id, accuracy, ...resXp, user: updatedUser ? await mapUserRow(env, updatedUser) : null });
    }

    if (sub === 'grammar-progress' && method === 'PUT') {
      if (session.role !== 'student') return json({ error: 'FORBIDDEN' }, 403);
      const { topic, fixedCount, attemptCount, masteryPct, pendingMistakes, nextReviewDate } = (await request.json()) as Record<string, unknown>;
      const topicStr = String(topic || 'grammar');
      const nextFixed = Number(fixedCount) || 0;
      const prevRow = await env.DB.prepare('SELECT fixed_count FROM grammar_progress WHERE user_id = ? AND topic = ?')
        .bind(session.uid, topicStr)
        .first<{ fixed_count: number }>();
      const newlyFixed = Math.max(0, nextFixed - Number(prevRow?.fixed_count || 0));
      const now = new Date().toISOString();
      await env.DB.prepare(
        `INSERT INTO grammar_progress (id, user_id, topic, fixed_count, attempt_count, mastery_pct, pending_mistakes_json, next_review_date, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, topic) DO UPDATE SET
           fixed_count = excluded.fixed_count,
           attempt_count = excluded.attempt_count,
           mastery_pct = excluded.mastery_pct,
           pending_mistakes_json = excluded.pending_mistakes_json,
           next_review_date = excluded.next_review_date,
           updated_at = excluded.updated_at`
      )
        .bind(
          uid('gp'),
          session.uid,
          topicStr,
          nextFixed,
          Number(attemptCount) || 0,
          Math.min(100, Math.max(0, Number(masteryPct) || 0)),
          JSON.stringify(pendingMistakes || []),
          String(nextReviewDate || ''),
          now
        )
        .run();

      const { results: allGp } = await env.DB.prepare(
        'SELECT topic, fixed_count, mastery_pct FROM grammar_progress WHERE user_id = ?'
      )
        .bind(session.uid)
        .all<{ topic: string; fixed_count: number; mastery_pct: number }>();

      const totalFixed = allGp.reduce((sum, r) => sum + Number(r.fixed_count || 0), 0);
      const grammarBadges: string[] = [];
      if (totalFixed >= 5) grammarBadges.push('grammar_fixer');
      const masteryFor = (t: string) => Number(allGp.find((r) => r.topic === t)?.mastery_pct || 0);
      if (masteryFor('tenses') >= 80) grammarBadges.push('tense_tamer');
      if (masteryFor('articles') >= 80) grammarBadges.push('article_ace');
      if (masteryFor('prepositions') >= 80) grammarBadges.push('preposition_pro');
      if (allGp.length >= 4 && allGp.every((r) => Number(r.mastery_pct || 0) >= 80)) {
        grammarBadges.push('grammar_guardian');
      }

      if (newlyFixed > 0 || grammarBadges.length > 0) {
        const xpAdd = Math.min(25, newlyFixed * 5);
        const breakdown = xpAdd > 0 ? [{ label: 'Grammar fix', xp: xpAdd }] : [];
        const resXp = await applyStreakAndXp(env, session.uid, xpAdd, grammarBadges, breakdown, getRequestTimezone(request));
        const updatedUser = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(session.uid).first<Record<string, unknown>>();
        return json({ ok: true, ...resXp, user: updatedUser ? await mapUserRow(env, updatedUser) : null });
      }
      return json({ ok: true });
    }

    if (sub.startsWith('notes/') && sub.endsWith('/read') && method === 'PUT') {
      const noteId = sub.split('/')[1];
      await env.DB.prepare('UPDATE notes SET read = 1 WHERE id = ? AND to_user_id = ?').bind(noteId, session.uid).run();
      return json({ ok: true });
    }

    // --- Admin routes ---
    if (sub.startsWith('admin/')) {
      if (session.role !== 'admin') return json({ error: 'FORBIDDEN' }, 403);

      if (sub === 'admin/overview' && method === 'GET') {
        const { results: userRows } = await env.DB.prepare("SELECT * FROM users WHERE role = 'student' ORDER BY created_at DESC").all();
        const users = await Promise.all(userRows.map((u) => mapUserRow(env, u)));
        const { results: reportRows } = await env.DB.prepare('SELECT * FROM reports ORDER BY created_at DESC LIMIT 500').all();
        const { results: attemptRows } = await env.DB.prepare('SELECT * FROM quiz_attempts ORDER BY completed_at DESC LIMIT 500').all();
        const { results: quizRows } = await env.DB.prepare('SELECT * FROM quizzes ORDER BY updated_at DESC').all();
        const { results: cqRows } = await env.DB.prepare('SELECT * FROM custom_questions ORDER BY created_at DESC').all();
        return json({
          users,
          reports: reportRows.map(mapReportRow),
          attempts: attemptRows.map(mapAttemptRow),
          quizzes: quizRows.map(mapQuizRow),
          customQuestions: cqRows.map(mapCustomQuestionRow),
          settings: await getSettingsMap(env),
        });
      }

      if (sub === 'admin/safety-reports' && method === 'GET') {
        const { results } = await env.DB.prepare('SELECT * FROM safety_reports ORDER BY created_at DESC LIMIT 200').all<Record<string, unknown>>();
        return json({
          reports: results.map((r) => ({
            id: String(r.id),
            userId: r.user_id ? String(r.user_id) : null,
            context: String(r.context),
            messageText: String(r.message_text),
            reason: String(r.reason),
            createdAt: String(r.created_at),
          })),
        });
      }

      if (sub === 'admin/quizzes' && method === 'POST') {
        const q = (await request.json()) as Record<string, unknown>;
        const id = String(q.id || uid('quiz'));
        const now = new Date().toISOString();
        await env.DB.prepare(
          `INSERT OR REPLACE INTO quizzes (id, title, level, topic, due_date, audience_type, assigned_ids_json, questions_json, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(id, String(q.title), String(q.level || 'all'), String(q.topic || 'Grammar'), String(q.dueDate || ''), String(q.audienceType || 'all'), JSON.stringify(q.assignedStudentIds || []), JSON.stringify(q.questions || []), String(q.status || 'draft'), String(q.createdAt || now), now)
          .run();
        return json({ id });
      }

      if (sub.startsWith('admin/quizzes/') && method === 'DELETE') {
        await env.DB.prepare('DELETE FROM quizzes WHERE id = ?').bind(sub.split('/')[2]).run();
        return json({ ok: true });
      }

      if (sub === 'admin/custom-questions' && method === 'POST') {
        const q = (await request.json()) as Record<string, unknown>;
        const id = String(q.id || uid('cq'));
        await env.DB.prepare(
          `INSERT OR REPLACE INTO custom_questions (id, level, topic_type, subject, question, follow_up, ideal_note, active, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(id, String(q.level || 'all'), String(q.topicType || 'general'), String(q.subject || 'General'), String(q.question), String(q.followUp || ''), String(q.idealNote || ''), q.active === false ? 0 : 1, String(q.createdAt || new Date().toISOString()))
          .run();
        return json({ id });
      }

      if (sub.startsWith('admin/custom-questions/') && method === 'DELETE') {
        await env.DB.prepare('DELETE FROM custom_questions WHERE id = ?').bind(sub.split('/')[2]).run();
        return json({ ok: true });
      }

      if (sub === 'admin/notes' && method === 'POST') {
        const { toUserId, message } = (await request.json()) as { toUserId?: string; message?: string };
        if (!toUserId || !String(message || '').trim()) return json({ error: 'INVALID' }, 400);
        const id = uid('note');
        await env.DB.prepare('INSERT INTO notes (id, to_user_id, from_name, message, read, created_at) VALUES (?, ?, ?, ?, 0, ?)')
          .bind(id, String(toUserId), 'Your Teacher', String(message).trim(), new Date().toISOString())
          .run();
        return json({ id });
      }

      if (sub === 'admin/settings' && method === 'PUT') {
        const body = (await request.json()) as Record<string, unknown>;
        const next = { ...(await getSettingsMap(env)), ...body };
        await env.DB.prepare('INSERT OR REPLACE INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)')
          .bind('app_settings', JSON.stringify(next), new Date().toISOString())
          .run();
        return json({ settings: next });
      }
    }

    return json({ ok: false, error: 'Route not found', path: normalizedPath, method }, 404);
  } catch (err) {
    const msg = safeErrMsg(err);
    console.error(`[HILODUDE][api:${sub || 'root'}]`, msg);
    return json({ ok: false, stage: `api:${sub || 'root'}`, error: msg, message: msg }, 500);
  }
}
