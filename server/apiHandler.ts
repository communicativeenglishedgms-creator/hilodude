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
  getDailyUsageCount,
  getDailyUsageSummary,
  getMissingFishVoiceEnvVars,
  getRecentFishTtsLogs,
  incrementDailyUsage,
  resolveGeminiModel,
  sanitizeChildSafeReply,
  synthesizeSpeechWithFallback,
  testFishVoiceCharacter,
  transcribeAudio,
} from './aiAdapter.js';
import {
  SERVER_DEFAULT_SCENE_GENRES,
  SERVER_SEED_SCENE_LEVELS,
  checkYouTubeEmbedServer,
  computeDeterministicBlanksServer,
  computeStarsServer,
  isLevelUnlockedInChainServer,
  isLikelyFanUpload,
  isSceneVisibleOnMap,
  isSceneVisibleToStudent,
  matchSceneByFileName,
  mergeBestProgress,
  mergeTranscriptFragmentsServer,
  parseSrtOrVttServer,
  parseYouTubeIdServer,
  pickAutoSegmentServer,
  sortSceneLevelsChain,
  validateSceneLevelServer,
  type ServerSceneAgeRating,
  type ServerSceneEmbedStatus,
  type ServerSceneLevel,
  type ServerSceneLine,
} from './sceneTypingHelpers.js';

const seededSceneDbs = new WeakSet<DbClient>();

/**
 * Seed default scene metadata ONLY when the database has zero scene_levels rows.
 * NEVER deletes, overwrites, or republishes existing or edited scenes on redeploy.
 */
async function ensureSceneLevelsSeeded(db: DbClient): Promise<void> {
  if (seededSceneDbs.has(db)) return;
  const countRow = await db
    .prepare('SELECT COUNT(*) as cnt FROM scene_levels')
    .first<{ cnt: number }>();
  const existingCount = Number(countRow?.cnt || 0);

  if (existingCount > 0) {
    // Database already has scene records — never delete, overwrite, or republish them.
    seededSceneDbs.add(db);
    return;
  }

  const now = new Date().toISOString();

  // Seed default genres idempotently only on a fresh empty database
  for (let i = 0; i < SERVER_DEFAULT_SCENE_GENRES.length; i++) {
    await db
      .prepare('INSERT OR IGNORE INTO scene_genres (name, order_index, created_at) VALUES (?, ?, ?)')
      .bind(SERVER_DEFAULT_SCENE_GENRES[i], i, now)
      .run();
  }

  for (const lvl of SERVER_SEED_SCENE_LEVELS) {
    await db
      .prepare(
        `INSERT OR IGNORE INTO scene_levels
         (id, order_index, slug, title, source_film, description, difficulty, blank_percent, genre, genres_json, age_rating, content_note, clip_start, clip_end, timing_offset_sec, provider, youtube_video_id, video_url, embed_status, embed_note, status, published, is_original_practice, unlock_threshold, duration_sec, tags_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        lvl.id,
        lvl.orderIndex,
        lvl.slug,
        lvl.title,
        lvl.sourceFilm,
        lvl.description,
        lvl.difficulty,
        lvl.blankPercent,
        lvl.genre,
        JSON.stringify(lvl.genres),
        lvl.ageRating,
        lvl.contentNote,
        lvl.clipStart,
        lvl.clipEnd,
        Number(lvl.timingOffsetSec || 0),
        lvl.provider,
        lvl.youtubeVideoId,
        lvl.videoUrl,
        lvl.embedStatus,
        lvl.embedNote,
        lvl.status,
        lvl.published ? 1 : 0,
        lvl.isOriginalPractice ? 1 : 0,
        lvl.unlockThreshold,
        lvl.durationSec,
        JSON.stringify(lvl.tags),
        now
      )
      .run();
    for (const ln of lvl.lines) {
      await db
        .prepare(
          `INSERT OR IGNORE INTO scene_lines
           (id, level_id, line_index, start_sec, end_sec, speaker, text, blank_ratio, blank_indices_json, translations_json, hint)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          ln.id,
          lvl.id,
          ln.lineIndex,
          ln.startSec,
          ln.endSec,
          ln.speaker,
          ln.text,
          ln.blankRatio ?? null,
          JSON.stringify(ln.blankWordIndices || []),
          JSON.stringify(ln.translations || {}),
          ln.hint || ''
        )
        .run();
    }
  }
  seededSceneDbs.add(db);
}

async function snapshotSceneBackup(db: DbClient, reason: string): Promise<void> {
  try {
    const { results: lvlRows } = await db.prepare('SELECT * FROM scene_levels ORDER BY order_index ASC').all<Record<string, unknown>>();
    const { results: lineRows } = await db.prepare('SELECT * FROM scene_lines ORDER BY level_id ASC, line_index ASC').all<Record<string, unknown>>();
    const { results: genreRows } = await db.prepare('SELECT name FROM scene_genres ORDER BY order_index ASC, name ASC').all<{ name: string }>();
    const byLevel = new Map<string, Array<Record<string, unknown>>>();
    for (const lr of lineRows) {
      const lid = String(lr.level_id);
      const list = byLevel.get(lid) || [];
      list.push(lr);
      byLevel.set(lid, list);
    }
    const levels = lvlRows.map((r) => mapSceneLevelRow(r, byLevel.get(String(r.id)) || []));
    const now = new Date().toISOString();
    const id = `sbk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    await db
      .prepare('INSERT INTO scene_backups (id, reason, snapshot_json, created_at) VALUES (?, ?, ?, ?)')
      .bind(id, reason.slice(0, 80), JSON.stringify({ exportedAt: now, levels, genres: genreRows.map((g) => String(g.name)) }), now)
      .run();
    // Keep last 25 snapshots so storage stays lean
    await db
      .prepare('DELETE FROM scene_backups WHERE id NOT IN (SELECT id FROM scene_backups ORDER BY created_at DESC LIMIT 25)')
      .run();
  } catch (err) {
    console.warn('[scene-backup] Could not save snapshot:', err instanceof Error ? err.message : 'unknown error');
  }
}

async function loadSceneLevelWithLines(db: DbClient, levelId: string): Promise<ServerSceneLevel | null> {
  const row = await db.prepare('SELECT * FROM scene_levels WHERE id = ?').bind(levelId).first<Record<string, unknown>>();
  if (!row) return null;
  const { results: lineRows } = await db
    .prepare('SELECT * FROM scene_lines WHERE level_id = ? ORDER BY line_index ASC')
    .bind(levelId)
    .all<Record<string, unknown>>();
  return mapSceneLevelRow(row, lineRows);
}

function mapSceneLineRow(r: Record<string, unknown>): ServerSceneLine {
  let translations: Record<string, string | undefined> = {};
  let blankWordIndices: number[] = [];
  let expertBlankWordIndices: number[] = [];
  try {
    translations = JSON.parse(String(r.translations_json || '{}'));
  } catch {
    translations = {};
  }
  try {
    blankWordIndices = JSON.parse(String(r.blank_indices_json || '[]'));
  } catch {
    blankWordIndices = [];
  }
  try {
    expertBlankWordIndices = JSON.parse(String(r.expert_blank_indices_json || '[]'));
  } catch {
    expertBlankWordIndices = [];
  }
  return {
    id: String(r.id),
    levelId: String(r.level_id),
    lineIndex: Number(r.line_index || 0),
    startSec: Number(r.start_sec || 0),
    endSec: Number(r.end_sec || 0),
    speaker: String(r.speaker || 'Speaker'),
    text: String(r.text || ''),
    blankRatio: r.blank_ratio === null || r.blank_ratio === undefined ? null : Number(r.blank_ratio),
    blankWordIndices,
    expertBlankWordIndices,
    translations,
    hint: String(r.hint || ''),
  };
}

function mapSceneLevelRow(r: Record<string, unknown>, lineRows: Array<Record<string, unknown>> = []): ServerSceneLevel {
  let tags: string[] = [];
  let genres: string[] = [];
  try {
    tags = JSON.parse(String(r.tags_json || '[]'));
  } catch {
    tags = [];
  }
  try {
    const parsedGenres = JSON.parse(String(r.genres_json || '[]'));
    genres = Array.isArray(parsedGenres) ? parsedGenres.map((g) => String(g || '').trim()).filter(Boolean) : [];
  } catch {
    genres = [];
  }
  const primaryGenre = String(r.genre || genres[0] || (r.is_original_practice ? 'Hilo Practice' : 'Animation')).trim();
  if (!genres.includes(primaryGenre)) genres = [primaryGenre, ...genres];
  const rawAge = String(r.age_rating || 'all');
  const ageRating: ServerSceneAgeRating = rawAge === '16+' || rawAge === '13+' ? rawAge : 'all';
  const rawEmbed = String(r.embed_status || 'unchecked');
  const embedStatus: ServerSceneEmbedStatus = rawEmbed === 'ok' || rawEmbed === 'failed' ? rawEmbed : 'unchecked';
  const rawStatus = String(r.status || 'draft');
  const status: 'ready' | 'needs_source' | 'draft' =
    rawStatus === 'ready' || rawStatus === 'needs_source' ? rawStatus : 'draft';
  return {
    id: String(r.id),
    orderIndex: Number(r.order_index || 0),
    slug: String(r.slug || r.id),
    title: String(r.title || ''),
    sourceFilm: String(r.source_film || ''),
    description: String(r.description || ''),
    difficulty: (String(r.difficulty || 'easy') as 'easy' | 'medium' | 'hard'),
    blankPercent: Number(r.blank_percent || 30),
    genre: primaryGenre,
    genres,
    ageRating,
    contentNote: String(r.content_note || ''),
    clipStart: Number(r.clip_start || 0),
    clipEnd: Number(r.clip_end || 0),
    timingOffsetSec: Math.max(-2, Math.min(2, Number(r.timing_offset_sec || 0))),
    peakTimeSec:
      r.peak_time_sec !== null && r.peak_time_sec !== undefined && Number.isFinite(Number(r.peak_time_sec))
        ? Number(r.peak_time_sec)
        : null,
    provider: (String(r.provider || 'youtube') as 'youtube' | 'html5' | 'speech'),
    youtubeVideoId: String(r.youtube_video_id || ''),
    videoUrl: String(r.video_url || ''),
    embedStatus,
    embedNote: String(r.embed_note || ''),
    status,
    published: Boolean(r.published),
    isOriginalPractice: Boolean(r.is_original_practice),
    unlockThreshold: Number(r.unlock_threshold || 70),
    durationSec: Number(r.duration_sec || 0),
    tags,
    lines: lineRows.map(mapSceneLineRow),
  };
}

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
  if (row.role !== 'admin') {
    const userState = await env.DB.prepare('SELECT disabled FROM users WHERE id = ?')
      .bind(row.user_id)
      .first<{ disabled?: number }>();
    if (!userState || Boolean(userState.disabled)) return null;
  }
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
    dailyAiInterviewLimit: 2,
    dailyFishSoftLimit: 60,
    hiddenWordIds: [],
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
    buddyId: (
      {
        dino_dash: 'baby_dragon',
        web_wing: 'hoot_owl',
        sorcerer_mia: 'hoot_owl',
        captain_shield: 'star_kid',
        shadow_kid: 'star_kid',
        rocket_rani: 'star_kid',
        iron_spark: 'robo_buddy',
        turbo_tortoise: 'balu',
      } as Record<string, string>
    )[String(u.buddy_id || '').trim().toLowerCase()] ||
      (['balu', 'luna_fox', 'pixel_panda', 'robo_buddy', 'baby_dragon', 'hoot_owl', 'star_kid'].includes(
        String(u.buddy_id || '').trim().toLowerCase()
      )
        ? String(u.buddy_id).trim().toLowerCase()
        : 'balu'),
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
    disabled: Boolean(u.disabled),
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
    pendingAiReview: Boolean(r.pending_ai_review),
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

    if (sub === 'manga/suggest' && method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as {
        title?: string;
        skill?: string;
        chapterText?: string;
        panelCaptions?: string[];
      };
      const title = String(body.title || 'Classroom Chapter').slice(0, 120);
      const skill = String(body.skill || 'Grammar in context').slice(0, 100);
      const chapterText = String(body.chapterText || '').slice(0, 4500);
      const captions = Array.isArray(body.panelCaptions)
        ? body.panelCaptions.slice(0, 8).map((c) => String(c || '').slice(0, 120)).join('; ')
        : '';

      if (!caps.ai.enabled) {
        return json({ ok: false, source: 'unconfigured', error: 'AI_NOT_CONFIGURED' });
      }

      const aiRes = await callProviderAI(rawEnv, {
        system:
          'You help English teachers turn permissioned manga chapters into simple English grammar lessons for students. Never quote copyrighted dialogue verbatim; write completely original simple example sentences. Return strict JSON with keys: vocabulary (array of 3-4 objects: word, meaning, example), grammar (array of 1-2 objects: sentence, highlight, ruleTitle, explanation), questions (array of 2 objects: sentenceBefore, sentenceAfter, options (array of 3 strings), correctIndex (0|1|2), explanation). Keep language warm, simple, and age-appropriate.',
        user: `Lesson title: ${title}\nTarget English skill: ${skill}\nSelected panels: ${captions || 'none'}\nChapter text snippet:\n${chapterText || '(image-only chapter — invent original simple sentences fitting the topic)'}`,
        maxTokens: 900,
        temperature: 0.4,
        timeoutMs: 18000,
      });

      if (!aiRes.available || !aiRes.text) {
        return json({ ok: false, source: 'fallback', error: aiRes.error || 'AI_EMPTY' });
      }

      const parsed = extractJsonObject(aiRes.text) as {
        vocabulary?: Array<{ word?: string; meaning?: string; example?: string }>;
        grammar?: Array<{ sentence?: string; highlight?: string; ruleTitle?: string; explanation?: string }>;
        questions?: Array<{
          sentenceBefore?: string;
          sentenceAfter?: string;
          options?: string[];
          correctIndex?: number;
          explanation?: string;
        }>;
      } | null;

      if (!parsed) {
        return json({ ok: false, source: 'fallback', error: 'INVALID_JSON' });
      }

      return json({
        ok: true,
        source: 'provider',
        vocabulary: (Array.isArray(parsed.vocabulary) ? parsed.vocabulary : []).slice(0, 6).map((v) => ({
          word: sanitizeChildSafeReply(String(v.word || '')),
          meaning: sanitizeChildSafeReply(String(v.meaning || '')),
          example: sanitizeChildSafeReply(String(v.example || '')),
        })),
        grammar: (Array.isArray(parsed.grammar) ? parsed.grammar : []).slice(0, 4).map((g) => ({
          sentence: sanitizeChildSafeReply(String(g.sentence || '')),
          highlight: sanitizeChildSafeReply(String(g.highlight || '')),
          ruleTitle: sanitizeChildSafeReply(String(g.ruleTitle || '')),
          explanation: sanitizeChildSafeReply(String(g.explanation || '')),
        })),
        questions: (Array.isArray(parsed.questions) ? parsed.questions : []).slice(0, 4).map((q) => {
          const opts = Array.isArray(q.options) ? q.options.slice(0, 3).map((o) => sanitizeChildSafeReply(String(o || ''))) : ['', '', ''];
          while (opts.length < 3) opts.push('');
          const ci = Number(q.correctIndex);
          return {
            sentenceBefore: sanitizeChildSafeReply(String(q.sentenceBefore || '')),
            sentenceAfter: sanitizeChildSafeReply(String(q.sentenceAfter || '')),
            options: [opts[0], opts[1], opts[2]] as [string, string, string],
            correctIndex: (ci === 1 || ci === 2 ? ci : 0) as 0 | 1 | 2,
            explanation: sanitizeChildSafeReply(String(q.explanation || '')),
          };
        }),
      });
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
          if (Boolean(existing.disabled)) {
            return json(
              {
                ok: false,
                stage: 'login:disabled',
                error: 'ACCOUNT_DISABLED',
                message: 'This account has been paused by your teacher. Please ask them to re-enable it.',
              },
              403
            );
          }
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
          isNewUser = true;
          userId = uid('usr');
          loginStage = 'login:hash';
          const salt = generateSalt();
          const hash = await withTimeout(hashPin(pinStr, salt), 3000, 'PIN hashing');

          loginStage = 'login:insert-user';
          await env.DB.prepare(
            `INSERT INTO users (id, username_key, display_name, pin_hash, pin_salt, role, level, goal, buddy_id, weekly_goal, xp, level_number, streak, streak_freeze, last_active_date, active_dates_json, last_practice_at, onboarding_done, has_seen_tutorial, is_child_account, parent_consent_at, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, 'student', 'college', 'IIT', 'balu', 3, 0, 1, 0, 0, '', '[]', '', 0, 0, 0, '', ?, ?)`
          )
            .bind(userId, key, display, hash, salt, now, now)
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

      // Single end-of-interview batch evaluation (respects editable daily limit per user, default 2)
      if (action === 'evaluate-interview') {
        const settings = await getSettingsMap(env);
        const dailyLimitRaw = Number(settings.dailyAiInterviewLimit ?? 2);
        const dailyLimit = Number.isFinite(dailyLimitRaw) ? Math.max(0, Math.min(50, Math.floor(dailyLimitRaw))) : 2;
        const limitUserId = session?.uid || `anon:${rateKey}`;
        const usedToday = await getDailyUsageCount(env.DB, limitUserId, 'ai_interview');

        if (usedToday >= dailyLimit) {
          return json(
            {
              available: false,
              limitReached: true,
              pendingAiReview: true,
              usedToday,
              dailyLimit,
              source: 'scripted',
              message: `Daily AI feedback limit (${dailyLimit}/day) reached. Answers saved to grade later.`,
            },
            200
          );
        }

        if (!aiCaps.ai.enabled) {
          return json(
            {
              available: false,
              pendingAiReview: true,
              usedToday,
              dailyLimit,
              source: 'scripted',
              error: 'AI_PROVIDER_NOT_CONFIGURED',
            },
            200
          );
        }

        try {
          const rawTurns = Array.isArray(payload?.turns) ? payload!.turns.slice(0, 20) : [];
          const compactTurns = rawTurns.map((t, idx) => {
            const item = (t || {}) as Record<string, unknown>;
            return {
              turnIndex: Number(item.turnIndex ?? idx),
              q: String(item.question || '').slice(0, 220),
              a: String(item.answer || '').slice(0, 500),
              skipped: Boolean(item.skipped),
            };
          });
          const res = await callProviderAI(env, {
            system:
              'You are a fair, clear English interview coach for adults. Grade ALL answers together in one response. Never praise off-topic, gibberish, or empty answers. Quote concrete evidence. Return JSON only.',
            user: `Track: ${String(payload?.track || 'general')}. Level: ${String(payload?.level || 'college')}.
Turns: ${JSON.stringify(compactTurns).slice(0, 3200)}
Return JSON only:
{"overallScore":0,"coachSummary":"","strengths":["","",""],"weaknesses":["","",""],"tips":[{"title":"","detail":"","exercise":""}],"nextPractice":["","",""],"turns":[{"turnIndex":0,"score":0,"note":"","mistakes":[{"original":"","corrected":"","explanation":"","type":"grammar"}],"modelAnswer":""}]}. Scores: overallScore 0-100, turn score 0-10.`,
            jsonMode: true,
            maxTokens: 900,
            timeoutMs: 18000,
          });
          const parsed = res.available ? extractJsonObject(res.text) : null;
          if (!parsed) {
            return json(
              {
                available: false,
                pendingAiReview: true,
                usedToday,
                dailyLimit,
                fallbackReason: res.fallbackReason || 'error',
                source: 'scripted',
              },
              200
            );
          }
          await incrementDailyUsage(env.DB, limitUserId, 'ai_interview', 1);
          return json({
            ...parsed,
            available: true,
            pendingAiReview: false,
            usedToday: usedToday + 1,
            dailyLimit,
            source: 'provider',
            cached: Boolean(res.cached),
          });
        } catch {
          return json(
            {
              available: false,
              pendingAiReview: true,
              usedToday,
              dailyLimit,
              source: 'scripted',
            },
            200
          );
        }
      }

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
          const modeLabel = String(payload?.roundMode || payload?.interviewerStyle || 'Friendly').slice(0, 40);
          const currentQ = String(payload?.currentQuestion || '').slice(0, 220);
          const attemptCount = Math.max(1, Number(payload?.attemptCount || 1));
          const recentTurns = Array.isArray(payload?.recentTurns)
            ? payload.recentTurns
                .slice(-2)
                .map((t: { q?: string; a?: string }) => `Q: ${String(t?.q || '').slice(0, 90)} | A: ${String(t?.a || '').slice(0, 120)}`)
                .join(' || ')
            : String(payload?.summary || '').slice(-220);
          const askedList = Array.isArray(payload?.askedQuestions)
            ? payload.askedQuestions
                .slice(-8)
                .map((q: unknown) => String(q || '').slice(0, 120))
                .filter(Boolean)
                .join(' | ')
            : '';
          const turnNum = Number(payload?.questionIndex || 1);
          const totalLimit = Number(payload?.limit || 6);
          const sys = `You are a thoughtful, realistic interviewer running a ${modeLabel} round. Strict relevance rules:
- FIRST classify the candidate's answer as exactly ONE of: "relevant", "partly_relevant", "off_topic", "too_short", "unclear", "rude".
- NEVER say "amazing input", "great answer", "awesome", or generic praise by default.
- Praise ONLY if relevanceCategory is "relevant", and explicitly name ONE specific detail from their answer in praisedDetail and spokenText.
- If "off_topic": politely say it is off-topic and ask the current question again (next_action:"redirect").
- If "too_short": ask for a concrete example (next_action:"clarify").
- If "unclear": politely ask them to rephrase clearly (next_action:"clarify").
- If "rude": give a calm respectful boundary (score:0, next_action:"redirect").
- If attemptCount >= 2 and answer is still not relevant/partly_relevant: move on to FallbackNextQ (next_action:"next", score 0-2).
- Keep reply strictly UNDER 25 words total, in natural spoken English.
- Never repeat any previously asked question when moving on.
- Never say goodbye until the final turn. Return JSON only.`;
          const turnT0 = Date.now();
          const res = await callProviderAI(env, {
            system: sys,
            user: `Turn ${turnNum}/${totalLimit}. AttemptOnThisQ: ${attemptCount}. PrevQ: "${currentQ}". AlreadyAsked: "${askedList}". Recent: "${recentTurns}". UserSaid: "${String(payload?.studentAnswer || '').slice(0, 420)}". FallbackNextQ: "${String(payload?.nextBankQuestion || '').slice(0, 160)}".
Return JSON only: {"relevanceCategory":"relevant"|"partly_relevant"|"off_topic"|"too_short"|"unclear"|"rude","praisedDetail":"","category":"strong"|"partial"|"vague"|"off-topic"|"dont_know"|"clarification"|"silence"|"rude","score":0,"next_action":"followup"|"clarify"|"redirect"|"next","spokenText":"","questionOnly":"","emotion":"neutral"|"pleased"|"thoughtful"|"encouraging"|"concerned","evidence_from_answer":"","summaryUpdate":""}`,
            jsonMode: true,
            maxTokens: 140,
          });
          const turnElapsedMs = Date.now() - turnT0;
          const parsed = res.available ? extractJsonObject(res.text) : null;
          if (!parsed) {
            const failReason = res.available ? 'invalid_json' : (res.fallbackReason || 'error');
            await env.DB.prepare(
              'INSERT OR REPLACE INTO app_settings (key, value_json, updated_at) VALUES (?, ?, ?)'
            )
              .bind(
                'last_ai_turn_status',
                JSON.stringify({
                  source: 'scripted',
                  reason: failReason,
                  model: String(res.model || env.GEMINI_MODEL || 'unset'),
                  elapsedMs: turnElapsedMs,
                  at: new Date().toISOString(),
                }),
                new Date().toISOString()
              )
              .run()
              .catch(() => {});
            return json(
              {
                available: false,
                error: failReason === 'quota' ? 'AI_QUOTA_REACHED' : 'AI_UNAVAILABLE',
                fallbackReason: failReason,
                gradeLater: true,
                source: 'scripted',
              },
              200
            );
          }
          await env.DB.prepare(
            'INSERT OR REPLACE INTO app_settings (key, value_json, updated_at) VALUES (?, ?, ?)'
          )
            .bind(
              'last_ai_turn_status',
              JSON.stringify({
                source: 'gemini',
                reason: res.cached ? 'cached' : 'ok',
                model: String(res.model || env.GEMINI_MODEL || 'gemini'),
                elapsedMs: turnElapsedMs,
                at: new Date().toISOString(),
              }),
              new Date().toISOString()
            )
            .run()
            .catch(() => {});
          const validRel = new Set(['relevant', 'partly_relevant', 'off_topic', 'too_short', 'unclear', 'rude']);
          const relCat = validRel.has(String(parsed.relevanceCategory || '')) ? String(parsed.relevanceCategory) : 'partly_relevant';
          const validCats = new Set(['strong', 'partial', 'vague', 'off-topic', 'dont_know', 'clarification', 'silence', 'rude']);
          const mapRelToLegacy: Record<string, string> = {
            relevant: 'strong',
            partly_relevant: 'partial',
            off_topic: 'off-topic',
            too_short: 'vague',
            unclear: 'clarification',
            rude: 'rude',
          };
          const category = validCats.has(String(parsed.category || ''))
            ? String(parsed.category)
            : (mapRelToLegacy[relCat] || 'partial');
          const needsRetryRaw = relCat !== 'relevant' && relCat !== 'partly_relevant';
          const movedOnAfterMaxTries = needsRetryRaw && attemptCount >= 2;
          const retrySameQuestion = needsRetryRaw && attemptCount < 2;
          const rawScore = Number(parsed.score ?? (relCat === 'relevant' ? 7 : relCat === 'partly_relevant' ? 5 : 1));
          const cappedScore = movedOnAfterMaxTries
            ? Math.min(2, rawScore)
            : relCat === 'rude'
              ? 0
              : relCat !== 'relevant' && relCat !== 'partly_relevant'
                ? Math.min(3, rawScore)
                : rawScore;
          const score = Math.max(0, Math.min(10, Number.isFinite(cappedScore) ? Math.round(cappedScore) : 0));
          const trimTo25 = (txt: string) => {
            const clean = sanitizeChildSafeReply(txt).replace(/\bamazing\s+input\b/gi, 'noted').replace(/\s+/g, ' ').trim();
            const words = clean.split(' ').filter(Boolean);
            return words.length <= 25 ? clean : `${words.slice(0, 25).join(' ').replace(/[,;:-]+$/, '')}?`;
          };
          const spokenText = trimTo25(String(parsed.spokenText || parsed.reply || parsed.questionOnly || ''));
          parsed.relevanceCategory = relCat;
          parsed.praisedDetail = relCat === 'relevant' ? sanitizeChildSafeReply(String(parsed.praisedDetail || '')) : '';
          parsed.retrySameQuestion = retrySameQuestion;
          parsed.movedOnAfterMaxTries = movedOnAfterMaxTries;
          parsed.category = category;
          parsed.score = score;
          parsed.evidence_from_answer = sanitizeChildSafeReply(String(parsed.evidence_from_answer || ''));
          parsed.reply = spokenText;
          parsed.reaction = '';
          parsed.spokenText = spokenText;
          parsed.questionOnly = retrySameQuestion ? currentQ : sanitizeChildSafeReply(String(parsed.questionOnly || spokenText));
          parsed.nextAction = retrySameQuestion || parsed.next_action === 'followup' ? 'followup' : 'next';
          parsed.qualityEstimate = score;
          return json({ ...parsed, available: true, source: 'provider', cached: Boolean(res.cached) });
        }

        if (action === 'eval-turn') {
          const normQ = String(payload?.question || '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 260);
          const normA = String(payload?.answer || '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 700);
          const evalCacheKey = await sha256Hex(`eval:v3:${String(payload?.level || 'school')}:${normQ}:${normA}`);
          const cached = await env.DB.prepare('SELECT value_json FROM ai_cache WHERE cache_key = ?')
            .bind(evalCacheKey)
            .first<{ value_json: string }>();
          if (cached?.value_json) {
            return json({ ...JSON.parse(String(cached.value_json)), available: true, source: 'provider', cached: true });
          }
          const res = await callProviderAI(env, {
            system: 'Score strictly (0-10). Never praise off-topic, vague, or gibberish answers. Quote concrete evidence. Child-safe. JSON only.',
            user: `Level: ${payload?.level}. Q: ${normQ}. A: ${normA}. Return JSON: {"category":"strong"|"partial"|"vague"|"off-topic"|"dont_know"|"clarification"|"silence"|"rude","evidence_from_answer":"","score":0,"mistakes":[{"original":"","corrected":"","explanation":"","type":"grammar"}],"note":"","modelAnswer":""}. Max 3 mistakes.`,
            jsonMode: true,
            maxTokens: 280,
          });
          const parsed = res.available ? extractJsonObject(res.text) : null;
          if (!parsed) {
            return json(
              {
                available: false,
                error: res.fallbackReason === 'quota' ? 'AI_QUOTA_REACHED' : 'AI_UNAVAILABLE',
                fallbackReason: res.fallbackReason || 'error',
                gradeLater: true,
                source: 'scripted',
              },
              200
            );
          }
          await env.DB.prepare('INSERT OR REPLACE INTO ai_cache (cache_key, value_json, created_at) VALUES (?, ?, ?)')
            .bind(evalCacheKey, JSON.stringify(parsed), Date.now())
            .run();
          return json({ ...parsed, available: true, source: 'provider' });
        }

        if (action === 'scene-progress-copy') {
          const res = await callProviderAI(env, {
            system: 'Write concise, encouraging, strictly accurate feedback from real dictation game numbers. Never invent facts or numbers. Child-safe. Return JSON only.',
            user: `Stats: ${JSON.stringify(payload || {}).slice(0, 1200)}. Return JSON: {"headline":"","compliment":"","weakness":"","tip":""}`,
            jsonMode: true,
            temperature: 0.2,
            maxTokens: 220,
          });
          const parsed = res.available ? extractJsonObject(res.text) : null;
          if (!parsed) return json({ available: false, source: 'rule-based' }, 200);
          return json({
            headline: sanitizeChildSafeReply(String(parsed.headline || '')),
            compliment: sanitizeChildSafeReply(String(parsed.compliment || '')),
            weakness: sanitizeChildSafeReply(String(parsed.weakness || '')),
            tip: sanitizeChildSafeReply(String(parsed.tip || '')),
            available: true,
            source: 'provider',
          });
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
        isFixedLine?: boolean;
      };
      // Look up display name purely so our server scrubs it BEFORE anything reaches Fish Audio
      let learnerName = '';
      if (session?.uid) {
        const userRow = await env.DB.prepare('SELECT display_name FROM users WHERE id = ?')
          .bind(session.uid)
          .first<{ display_name?: string }>();
        learnerName = String(userRow?.display_name || '');
      }
      const settings = await getSettingsMap(env);
      const softLimitRaw = Number(settings.dailyFishSoftLimit ?? 60);
      const dailySoftLimit = Number.isFinite(softLimitRaw) ? Math.max(0, Math.floor(softLimitRaw)) : 60;
      const ttsResult = await synthesizeSpeechWithFallback(env, {
        text: String(body.text || ''),
        voiceId: body.voiceId,
        characterId: body.characterId || body.voiceId,
        learnerName,
        lang: body.lang,
        rate: body.rate,
        pitch: body.pitch,
        emotion: body.emotion,
        isFixedLine: body.isFixedLine,
        userId: session?.uid || rateKey,
        dailySoftLimit,
      });
      if (!ttsResult.response) {
        const statusMap: Record<string, number> = {
          not_configured: 503,
          quota: 402,
          rate_limited: 429,
          limit: 429,
          timeout: 504,
          error: 502,
        };
        const reason = ttsResult.reason || 'not_configured';
        const httpStatus = statusMap[reason] || 503;
        return json(
          {
            ok: false,
            available: false,
            mode: 'browser_backup',
            fallback: 'browser_backup',
            reason,
            message:
              ttsResult.message ||
              'Backup voice active — Fish Audio is unavailable right now.',
          },
          httpStatus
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
        (sub === 'grammar-map/progress' && (method === 'GET' || method === 'PUT')) ||
        (sub.startsWith('notes/') && sub.endsWith('/read') && method === 'PUT') ||
        (sub === 'seen-questions' && (method === 'GET' || method === 'POST')) ||
        (sub === 'practice-state' && (method === 'GET' || method === 'PUT')) ||
        (sub === 'interview-seen' && (method === 'GET' || method === 'POST')) ||
        (sub === 'admin/overview' && method === 'GET') ||
        (sub.startsWith('admin/students/') && sub.endsWith('/progress') && method === 'GET') ||
        (sub.startsWith('admin/students/') && sub.endsWith('/reset-pin') && method === 'POST') ||
        (sub.startsWith('admin/students/') && sub.endsWith('/disable') && method === 'POST') ||
        (sub.startsWith('admin/students/') && method === 'DELETE') ||
        (sub === 'admin/audit-log' && method === 'GET') ||
        (sub === 'admin/quizzes' && method === 'POST') ||
        (sub.startsWith('admin/quizzes/') && method === 'DELETE') ||
        (sub === 'admin/custom-questions' && method === 'POST') ||
        (sub.startsWith('admin/custom-questions/') && method === 'DELETE') ||
        (sub === 'admin/notes' && method === 'POST') ||
        (sub === 'admin/settings' && method === 'PUT') ||
        (sub === 'admin/test-ai' && method === 'POST') ||
        (sub === 'admin/test-voice' && method === 'POST') ||
        (sub === 'admin/prewarm-voices' && method === 'POST') ||
        (sub === 'admin/hr-users' && (method === 'GET' || method === 'POST')) ||
        (sub.startsWith('admin/hr-users/') && method === 'PUT') ||
        (sub === 'admin/safety-reports' && method === 'GET') ||
        // Student scene routes
        (sub === 'scene-typing/levels' && method === 'GET') ||
        (sub.startsWith('scene-typing/levels/') && method === 'GET') ||
        (sub === 'scene-typing/progress' && method === 'GET') ||
        (sub.startsWith('scene-typing/progress/') && method === 'PUT') ||
        (sub === 'scene-typing/flag-line' && method === 'POST') ||
        (sub === 'scene-typing/attempt' && method === 'POST') ||
        // Admin scene routes
        (sub === 'admin/scene-genres' && (method === 'GET' || method === 'POST')) ||
        (sub === 'admin/scene-levels' && (method === 'GET' || method === 'POST')) ||
        (sub === 'admin/scene-levels/export' && method === 'GET') ||
        (sub === 'admin/scene-levels/unpublish-flagged' && method === 'POST') ||
        (sub === 'admin/scene-levels/check-embed' && method === 'POST') ||
        (sub === 'admin/scene-levels/reorder' && method === 'POST') ||
        (sub === 'admin/scene-levels/test-all' && method === 'POST') ||
        (sub === 'admin/scene-levels/upload-transcripts' && method === 'POST') ||
        (sub === 'admin/scene-levels/flags' && method === 'GET') ||
        (sub.startsWith('admin/scene-levels/flags/') && sub.endsWith('/resolve') && method === 'POST') ||
        (sub.startsWith('admin/scene-levels/') && sub.endsWith('/replace-link') && method === 'POST') ||
        (sub.startsWith('admin/scene-levels/') && sub.endsWith('/publish') && method === 'POST') ||
        (sub.startsWith('admin/scene-levels/') && sub.endsWith('/import-subtitles') && method === 'POST') ||
        (sub.startsWith('admin/scene-levels/') && sub.endsWith('/peak-time') && method === 'POST') ||
        (sub.startsWith('admin/scene-levels/') && method === 'DELETE'));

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
      const reqTz = getRequestTimezone(request);
      await Promise.all([
        env.DB.prepare(
          `INSERT OR REPLACE INTO turns (id, interview_id, user_id, turn_index, question_text, student_answer, is_follow_up, used_hint, typed_fallback, skipped, duration_sec, wpm, pause_count, filler_counts_json, eval_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(id, intId, session.uid, Number(t.turnIndex) || 0, String(t.questionText || ''), String(t.studentAnswer || ''), t.isFollowUp ? 1 : 0, t.usedHint ? 1 : 0, t.typedFallback ? 1 : 0, t.skipped ? 1 : 0, Number(t.durationSec) || 0, Number(t.wpm) || 0, Number(t.pauseCount) || 0, JSON.stringify(t.fillerCounts || {}), t.evalJson ? JSON.stringify(t.evalJson) : '', now)
          .run(),
        env.DB.prepare('UPDATE interviews SET current_index=?, duration_sec=? WHERE id=? AND user_id=?')
          .bind((Number(t.turnIndex) || 0) + 1, Number(t.totalElapsedSec) || 0, intId, session.uid)
          .run(),
        env.DB.prepare('UPDATE users SET last_practice_at=?, last_active_date=? WHERE id=?')
          .bind(now, todayISO(0, reqTz), session.uid)
          .run(),
      ]);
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
        `INSERT OR REPLACE INTO reports (id, interview_id, user_id, user_name, level, goal, topic_type, subject, overall_score, scores_json, mistakes_json, filler_words_json, wpm, pauses, avg_answer_words, vocab_variety, strengths_json, weaknesses_json, tips_json, model_answers_json, coach_summary, web_coach_advice, web_coach_sources_json, next_practice_json, shared_with_teacher, previous_score, pending_ai_review, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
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
          r.pendingAiReview ? 1 : 0,
          now
        )
        .run();
      const [, turnCountRow, totalReportsRow] = await Promise.all([
        env.DB.prepare("UPDATE interviews SET status='completed', report_id=?, ended_at=? WHERE id=? AND user_id=?")
          .bind(id, now, String(r.interviewId), session.uid)
          .run(),
        env.DB.prepare('SELECT COUNT(*) as c FROM turns WHERE interview_id = ?')
          .bind(String(r.interviewId))
          .first<{ c: number }>(),
        env.DB.prepare('SELECT COUNT(*) as c FROM reports WHERE user_id = ?')
          .bind(session.uid)
          .first<{ c: number }>(),
      ]);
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

    if (sub === 'grammar-map/progress' && method === 'GET') {
      if (session.role === 'admin') {
        return json({ ok: true, progress: [] });
      }
      const { results } = await env.DB.prepare(
        'SELECT section_id, completed, best_stars, best_accuracy, attempts_count, completed_at, updated_at FROM grammar_map_progress WHERE user_id = ?'
      )
        .bind(session.uid)
        .all<Record<string, unknown>>();
      return json({
        ok: true,
        progress: (results || []).map((r) => ({
          sectionId: String(r.section_id || ''),
          completed: Boolean(r.completed),
          bestStars: Math.max(0, Math.min(3, Number(r.best_stars || 0))),
          bestAccuracy: Math.max(0, Math.min(100, Number(r.best_accuracy || 0))),
          attemptsCount: Math.max(0, Number(r.attempts_count || 0)),
          completedAt: String(r.completed_at || ''),
          updatedAt: String(r.updated_at || ''),
        })),
      });
    }

    if (sub === 'grammar-map/progress' && method === 'PUT') {
      if (session.role !== 'student') return json({ error: 'FORBIDDEN' }, 403);
      const body = (await request.json()) as {
        sectionId?: string;
        accuracy?: number;
        totalQuestions?: number;
        answeredQuestions?: number;
      };
      const sectionId = String(body.sectionId || '').trim().slice(0, 64);
      const allowedOrder = [
        '01-noun',
        '02-pronoun',
        '03-verb',
        '04-adjective',
        '05-adverb',
        '06-preposition',
        '07-conjunction',
        '08-interjection',
        '09-articles',
        '10-present-tense',
        '11-past-tense',
        '12-future-tense',
        '13-modals',
        '14-conditionals',
      ];
      if (!allowedOrder.includes(sectionId)) {
        return json({ error: 'INVALID_SECTION' }, 400);
      }
      const totalQuestions = Math.max(1, Math.floor(Number(body.totalQuestions || 0)));
      const answeredQuestions = Math.max(0, Math.floor(Number(body.answeredQuestions || 0)));
      const completedNow = answeredQuestions >= totalQuestions;
      const accuracy = Math.max(0, Math.min(100, Math.round(Number(body.accuracy || 0))));
      const starsNow = completedNow
        ? accuracy >= 90
          ? 3
          : accuracy >= 70
            ? 2
            : 1
        : 0;
      const now = new Date().toISOString();

      const existing = await env.DB.prepare(
        'SELECT completed, best_stars, best_accuracy, attempts_count, completed_at FROM grammar_map_progress WHERE user_id = ? AND section_id = ?'
      )
        .bind(session.uid, sectionId)
        .first<Record<string, unknown>>();

      const nextCompleted = Boolean(existing?.completed) || completedNow ? 1 : 0;
      const nextBestStars = Math.max(Number(existing?.best_stars || 0), starsNow);
      const nextBestAccuracy = Math.max(Number(existing?.best_accuracy || 0), completedNow ? accuracy : 0);
      const nextAttempts = Number(existing?.attempts_count || 0) + (completedNow ? 1 : 0);
      const nextCompletedAt = String(existing?.completed_at || '') || (completedNow ? now : '');

      await env.DB.prepare(
        `INSERT INTO grammar_map_progress (user_id, section_id, completed, best_stars, best_accuracy, attempts_count, completed_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, section_id) DO UPDATE SET
           completed = excluded.completed,
           best_stars = excluded.best_stars,
           best_accuracy = excluded.best_accuracy,
           attempts_count = excluded.attempts_count,
           completed_at = excluded.completed_at,
           updated_at = excluded.updated_at`
      )
        .bind(
          session.uid,
          sectionId,
          nextCompleted,
          nextBestStars,
          nextBestAccuracy,
          nextAttempts,
          nextCompletedAt,
          now
        )
        .run();

      const { results: allRows } = await env.DB.prepare(
        'SELECT section_id, completed, best_stars, best_accuracy, attempts_count, completed_at, updated_at FROM grammar_map_progress WHERE user_id = ?'
      )
        .bind(session.uid)
        .all<Record<string, unknown>>();
      return json({
        ok: true,
        progress: (allRows || []).map((r) => ({
          sectionId: String(r.section_id || ''),
          completed: Boolean(r.completed),
          bestStars: Math.max(0, Math.min(3, Number(r.best_stars || 0))),
          bestAccuracy: Math.max(0, Math.min(100, Number(r.best_accuracy || 0))),
          attemptsCount: Math.max(0, Number(r.attempts_count || 0)),
          completedAt: String(r.completed_at || ''),
          updatedAt: String(r.updated_at || ''),
        })),
      });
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

    // --- Per-account seen question tracking (Learn & Practice) ---
    if (sub === 'seen-questions' && method === 'GET') {
      const bankId = (url.searchParams.get('bankId') || '').trim().slice(0, 80);
      const query = bankId
        ? env.DB.prepare(
            'SELECT bank_id, question_id, seen_count, wrong_count, last_was_wrong, last_seen_at FROM seen_questions WHERE user_id = ? AND bank_id = ?'
          ).bind(session.uid, bankId)
        : env.DB.prepare(
            'SELECT bank_id, question_id, seen_count, wrong_count, last_was_wrong, last_seen_at FROM seen_questions WHERE user_id = ?'
          ).bind(session.uid);
      const { results } = await query.all<Record<string, unknown>>();
      const records = results.map((r) => ({
        bankId: String(r.bank_id),
        questionId: String(r.question_id),
        seenCount: Number(r.seen_count || 0),
        wrongCount: Number(r.wrong_count || 0),
        lastWasWrong: Boolean(r.last_was_wrong),
        lastSeenAt: String(r.last_seen_at || ''),
      }));
      return json({ records });
    }

    if (sub === 'seen-questions' && method === 'POST') {
      const body = (await request.json()) as {
        items?: Array<{ bankId?: unknown; questionId?: unknown; isCorrect?: unknown }>;
      };
      const items = Array.isArray(body?.items) ? body.items.slice(0, 120) : [];
      if (items.length === 0) return json({ ok: true, saved: 0 });
      const now = new Date().toISOString();
      let saved = 0;
      for (const item of items) {
        const bankId = String(item?.bankId || '').trim().slice(0, 80);
        const questionId = String(item?.questionId || '').trim().slice(0, 120);
        if (!bankId || !questionId) continue;
        const isCorrect = Boolean(item?.isCorrect);
        const wrongInc = isCorrect ? 0 : 1;
        const lastWrong = isCorrect ? 0 : 1;
        await env.DB.prepare(
          `INSERT INTO seen_questions (user_id, bank_id, question_id, seen_count, wrong_count, last_was_wrong, last_seen_at)
           VALUES (?, ?, ?, 1, ?, ?, ?)
           ON CONFLICT(user_id, bank_id, question_id) DO UPDATE SET
             seen_count = seen_count + 1,
             wrong_count = wrong_count + excluded.wrong_count,
             last_was_wrong = excluded.last_was_wrong,
             last_seen_at = excluded.last_seen_at`
        )
          .bind(session.uid, bankId, questionId, wrongInc, lastWrong, now)
          .run();
        saved += 1;
      }
      return json({ ok: true, saved });
    }

    // --- Per-account Speaking Studio & practice progress sync ---
    if (sub === 'practice-state' && method === 'GET') {
      const row = await env.DB.prepare(
        'SELECT state_json, updated_at FROM practice_state WHERE user_id = ?'
      )
        .bind(session.uid)
        .first<{ state_json: string; updated_at: string }>();
      let state: unknown = null;
      if (row?.state_json) {
        try {
          state = JSON.parse(row.state_json);
        } catch {
          state = null;
        }
      }
      return json({ ok: true, state, updatedAt: row?.updated_at || '' });
    }

    if (sub === 'practice-state' && method === 'PUT') {
      const body = (await request.json()) as { state?: unknown };
      if (!body || typeof body.state !== 'object' || body.state === null) {
        return json({ error: 'INVALID_STATE' }, 400);
      }
      const serialized = JSON.stringify(body.state);
      if (serialized.length > 260_000) {
        return json({ error: 'STATE_TOO_LARGE' }, 413);
      }
      const now = new Date().toISOString();
      await env.DB.prepare(
        `INSERT INTO practice_state (user_id, state_json, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at`
      )
        .bind(session.uid, serialized, now)
        .run();
      return json({ ok: true, updatedAt: now });
    }

    // --- Per-account Interview seen questions across sessions ---
    if (sub === 'interview-seen' && method === 'GET') {
      try {
        await env.DB.prepare(
          `CREATE TABLE IF NOT EXISTS interview_seen_questions (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            track TEXT NOT NULL,
            question_id TEXT NOT NULL,
            question_text TEXT NOT NULL,
            session_id TEXT NOT NULL,
            asked_at TEXT NOT NULL
          )`
        ).run();
        const track = (url.searchParams.get('track') || '').trim().slice(0, 40);
        const query = track
          ? env.DB.prepare(
              'SELECT track, question_id, question_text, session_id, asked_at FROM interview_seen_questions WHERE user_id = ? AND track = ? ORDER BY asked_at DESC LIMIT 200'
            ).bind(session.uid, track)
          : env.DB.prepare(
              'SELECT track, question_id, question_text, session_id, asked_at FROM interview_seen_questions WHERE user_id = ? ORDER BY asked_at DESC LIMIT 250'
            ).bind(session.uid);
        const { results } = await query.all<Record<string, unknown>>();
        const items = results.map((r) => ({
          track: String(r.track || ''),
          questionId: String(r.question_id || ''),
          questionText: String(r.question_text || ''),
          sessionId: String(r.session_id || ''),
          askedAt: String(r.asked_at || ''),
        }));
        return json({ items });
      } catch (err) {
        console.warn('[interview-seen:GET] safe fallback:', safeErrMsg(err));
        return json({ items: [] });
      }
    }

    if (sub === 'interview-seen' && method === 'POST') {
      try {
        await env.DB.prepare(
          `CREATE TABLE IF NOT EXISTS interview_seen_questions (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            track TEXT NOT NULL,
            question_id TEXT NOT NULL,
            question_text TEXT NOT NULL,
            session_id TEXT NOT NULL,
            asked_at TEXT NOT NULL
          )`
        ).run();
        const body = (await request.json().catch(() => ({}))) as {
          track?: unknown;
          sessionId?: unknown;
          questions?: Array<{ id?: unknown; text?: unknown }>;
        };
        const track = String(body?.track || 'general').trim().slice(0, 40);
        const sessionId = String(body?.sessionId || uid('intv')).trim().slice(0, 80);
        const questions = Array.isArray(body?.questions) ? body.questions.slice(0, 60) : [];
        const now = new Date().toISOString();
        let saved = 0;
        for (const q of questions) {
          const qId = String(q?.id || '').trim().slice(0, 120);
          const qText = String(q?.text || '').trim().slice(0, 400);
          if (!qId && !qText) continue;
          await env.DB.prepare(
            'INSERT INTO interview_seen_questions (id, user_id, track, question_id, question_text, session_id, asked_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
          )
            .bind(uid('isq'), session.uid, track, qId || qText.slice(0, 80), qText, sessionId, now)
            .run();
          saved += 1;
        }
        return json({ ok: true, saved });
      } catch (err) {
        console.warn('[interview-seen:POST] safe fallback:', safeErrMsg(err));
        return json({ ok: true, saved: 0 });
      }
    }

    // --- Scene Typing game (student routes) ---
    if (sub === 'scene-typing/levels' && method === 'GET') {
      const [userRowForAge, lvlRes, lineRes, genreRes] = await Promise.all([
        env.DB.prepare('SELECT level FROM users WHERE id = ?').bind(session.uid).first<{ level: string }>(),
        env.DB.prepare('SELECT * FROM scene_levels ORDER BY order_index ASC').all<Record<string, unknown>>(),
        env.DB.prepare('SELECT * FROM scene_lines ORDER BY level_id ASC, line_index ASC').all<Record<string, unknown>>(),
        env.DB.prepare('SELECT name FROM scene_genres ORDER BY order_index ASC, name ASC').all<{ name: string }>(),
      ]);
      let lvlRows = lvlRes.results;
      if (lvlRows.length === 0) {
        await ensureSceneLevelsSeeded(env.DB);
        const seeded = await env.DB.prepare('SELECT * FROM scene_levels ORDER BY order_index ASC').all<Record<string, unknown>>();
        lvlRows = seeded.results;
      }
      const userLevel = String(userRowForAge?.level || 'college');
      const byLevel = new Map<string, Array<Record<string, unknown>>>();
      for (const lr of lineRes.results) {
        const lid = String(lr.level_id);
        const list = byLevel.get(lid) || [];
        list.push(lr);
        byLevel.set(lid, list);
      }
      const mapped = lvlRows.map((r) => mapSceneLevelRow(r, byLevel.get(String(r.id)) || []));
      // Single ordered chain skipping drafts for students: Kung Fu Panda -> Toy Story -> Rango -> rest by orderIndex
      const visibleRaw =
        session.role === 'admin'
          ? mapped
          : mapped.filter((lvl) => isSceneVisibleOnMap(lvl, userLevel));
      const visible = sortSceneLevelsChain(visibleRaw);
      const dataVersion = lvlRows.reduce((acc, r) => {
        const u = String(r.updated_at || '');
        return u > acc ? u : acc;
      }, '') || String(visible.length);
      return json(
        {
          levels: visible,
          genres: genreRes.results.map((g) => String(g.name)),
          version: dataVersion,
        },
        200,
        { 'Cache-Control': 'no-store, no-cache, must-revalidate' }
      );
    }

    if (sub.startsWith('scene-typing/levels/') && method === 'GET') {
      const levelId = sub.split('/')[2] || '';
      const level = await loadSceneLevelWithLines(env.DB, levelId);
      if (!level) return json({ error: 'LEVEL_NOT_FOUND' }, 404);
      if (session.role !== 'admin') {
        const [userRowForAge, lvlRes, lineRes, progRes] = await Promise.all([
          env.DB.prepare('SELECT level FROM users WHERE id = ?').bind(session.uid).first<{ level: string }>(),
          env.DB.prepare('SELECT * FROM scene_levels ORDER BY order_index ASC').all<Record<string, unknown>>(),
          env.DB.prepare('SELECT level_id, id FROM scene_lines').all<{ level_id: string; id: string }>(),
          env.DB.prepare('SELECT level_id, best_accuracy, expert_best_accuracy, stars, expert_stars, attempts_count, unlocked FROM scene_progress WHERE user_id = ?').bind(session.uid).all<Record<string, unknown>>(),
        ]);
        const userLevel = String(userRowForAge?.level || 'college');
        if (!isSceneVisibleToStudent(level, userLevel)) {
          return json({ error: 'LEVEL_NOT_AVAILABLE', message: 'This level is not published yet.' }, 403);
        }
        const lineCounts = new Map<string, number>();
        for (const lr of lineRes.results) {
          lineCounts.set(lr.level_id, (lineCounts.get(lr.level_id) || 0) + 1);
        }
        const publishedOrdered = sortSceneLevelsChain(
          lvlRes.results
            .map((r) => mapSceneLevelRow(r, []))
            .filter((l) => isSceneVisibleOnMap({ ...l, lines: (lineCounts.get(l.id) || 0) > 0 ? [{} as ServerSceneLine] : [] }, userLevel))
        );
        const progMap = new Map<string, { bestAccuracy: number; expertBestAccuracy?: number; stars?: number; expertStars?: number; attemptsCount?: number; unlocked?: boolean }>();
        for (const p of progRes.results) {
          progMap.set(String(p.level_id), {
            bestAccuracy: Number(p.best_accuracy || 0),
            expertBestAccuracy: Number(p.expert_best_accuracy || 0),
            stars: Number(p.stars || 0),
            expertStars: Number(p.expert_stars || 0),
            attemptsCount: Number(p.attempts_count || 0),
            unlocked: Boolean(p.unlocked),
          });
        }
        const lock = isLevelUnlockedInChainServer(level, publishedOrdered, progMap);
        if (!lock.unlocked) {
          return json(
            {
              error: 'LEVEL_LOCKED',
              requiredTitle: lock.requiredTitle,
              remainingTries: lock.remainingTries,
              message: lock.message || `Finish ${lock.requiredTitle} first`,
            },
            403
          );
        }
      }
      return json({ level }, 200, { 'Cache-Control': 'no-store, no-cache, must-revalidate' });
    }

    if (sub === 'scene-typing/progress' && method === 'GET') {
      await ensureSceneLevelsSeeded(env.DB);
      const { results: progRows } = await env.DB.prepare(
        'SELECT * FROM scene_progress WHERE user_id = ?'
      )
        .bind(session.uid)
        .all<Record<string, unknown>>();
      const { results: attemptRows } = await env.DB.prepare(
        'SELECT * FROM scene_attempts WHERE user_id = ? ORDER BY completed_at DESC LIMIT 30'
      )
        .bind(session.uid)
        .all<Record<string, unknown>>();
      return json({
        progress: progRows.map((r) => ({
          levelId: String(r.level_id),
          unlocked: Boolean(r.unlocked),
          bestAccuracy: Number(r.best_accuracy || 0),
          bestScore: Number(r.best_score || 0),
          stars: Math.min(3, Math.max(0, Number(r.stars || 0))),
          expertBestAccuracy: Number(r.expert_best_accuracy || 0),
          expertBestScore: Number(r.expert_best_score || 0),
          expertStars: Math.min(3, Math.max(0, Number(r.expert_stars || 0))),
          attemptsCount: Number(r.attempts_count || 0),
          lastLineIndex: Number(r.last_line_index || 0),
          resumeDraftJson: String(r.resume_draft_json || ''),
          completedAt: String(r.completed_at || ''),
          updatedAt: String(r.updated_at || ''),
        })),
        attempts: attemptRows.map((r) => {
          let missedWords: string[] = [];
          try {
            missedWords = JSON.parse(String(r.missed_words_json || '[]'));
          } catch {
            missedWords = [];
          }
          return {
            id: String(r.id),
            levelId: String(r.level_id),
            levelTitle: String(r.level_title || ''),
            mode: String(r.mode || 'easy') === 'expert' ? 'expert' : 'easy',
            accuracy: Number(r.accuracy || 0),
            wpm: Number(r.wpm || 0),
            score: Number(r.score || 0),
            xpEarned: Number(r.xp_earned || 0),
            maxCombo: Number(r.max_combo || 0),
            hintsUsed: Number(r.hints_used || 0),
            skippedCount: Number(r.skipped_count || 0),
            totalChars: Number(r.total_chars || 0),
            wrongChars: Number(r.wrong_chars || 0),
            stars: Math.min(3, Math.max(0, Number(r.stars || 0))),
            missedWords,
            durationSec: Number(r.duration_sec || 0),
            completedAt: String(r.completed_at || ''),
          };
        }),
      });
    }

    if (sub.startsWith('scene-typing/progress/') && method === 'PUT') {
      const levelId = sub.split('/')[2] || '';
      if (!levelId) return json({ error: 'INVALID_LEVEL' }, 400);
      if (session.role !== 'admin') {
        const [userRowForAge, lvlRes, lineRes, progRes] = await Promise.all([
          env.DB.prepare('SELECT level FROM users WHERE id = ?').bind(session.uid).first<{ level: string }>(),
          env.DB.prepare('SELECT * FROM scene_levels ORDER BY order_index ASC').all<Record<string, unknown>>(),
          env.DB.prepare('SELECT level_id FROM scene_lines').all<{ level_id: string }>(),
          env.DB.prepare('SELECT level_id, best_accuracy, expert_best_accuracy, stars, expert_stars, attempts_count, unlocked FROM scene_progress WHERE user_id = ?').bind(session.uid).all<Record<string, unknown>>(),
        ]);
        const userLevel = String(userRowForAge?.level || 'college');
        const lineCounts = new Map<string, number>();
        for (const lr of lineRes.results) {
          lineCounts.set(lr.level_id, (lineCounts.get(lr.level_id) || 0) + 1);
        }
        const publishedOrdered = sortSceneLevelsChain(
          lvlRes.results
            .map((r) => mapSceneLevelRow(r, []))
            .filter((l) => isSceneVisibleOnMap({ ...l, lines: (lineCounts.get(l.id) || 0) > 0 ? [{} as ServerSceneLine] : [] }, userLevel))
        );
        const target = publishedOrdered.find((l) => l.id === levelId);
        if (!target) {
          return json({ error: 'LEVEL_NOT_AVAILABLE', message: 'This level is not published yet.' }, 403);
        }
        const progMap = new Map<string, { bestAccuracy: number; expertBestAccuracy?: number; stars?: number; expertStars?: number; attemptsCount?: number; unlocked?: boolean }>();
        for (const p of progRes.results) {
          progMap.set(String(p.level_id), {
            bestAccuracy: Number(p.best_accuracy || 0),
            expertBestAccuracy: Number(p.expert_best_accuracy || 0),
            stars: Number(p.stars || 0),
            expertStars: Number(p.expert_stars || 0),
            attemptsCount: Number(p.attempts_count || 0),
            unlocked: Boolean(p.unlocked),
          });
        }
        const lock = isLevelUnlockedInChainServer(target, publishedOrdered, progMap);
        if (!lock.unlocked) {
          return json(
            {
              error: 'LEVEL_LOCKED',
              requiredTitle: lock.requiredTitle,
              remainingTries: lock.remainingTries,
              message: lock.message || `Finish ${lock.requiredTitle} first`,
            },
            403
          );
        }
      }
      const body = (await request.json()) as { lastLineIndex?: number; resumeDraftJson?: string };
      const now = new Date().toISOString();
      const draft = String(body.resumeDraftJson || '').slice(0, 60_000);
      const lineIdx = Math.max(0, Math.floor(Number(body.lastLineIndex || 0)));
      await env.DB.prepare(
        `INSERT INTO scene_progress (user_id, level_id, unlocked, best_accuracy, best_score, stars, attempts_count, last_line_index, resume_draft_json, completed_at, updated_at)
         VALUES (?, ?, 1, 0, 0, 0, 0, ?, ?, '', ?)
         ON CONFLICT(user_id, level_id) DO UPDATE SET
           last_line_index = excluded.last_line_index,
           resume_draft_json = excluded.resume_draft_json,
           updated_at = excluded.updated_at`
      )
        .bind(session.uid, levelId, lineIdx, draft, now)
        .run();
      return json({ ok: true, updatedAt: now });
    }

    if (sub === 'scene-typing/flag-line' && method === 'POST') {
      await ensureSchema(env.DB);
      const body = (await request.json()) as {
        levelId?: string;
        lineId?: string;
        lineIndex?: number;
        lineText?: string;
        flaggedSec?: number;
      };
      const levelId = String(body.levelId || '').trim().slice(0, 80);
      const lineId = String(body.lineId || '').trim().slice(0, 80);
      if (!levelId || !lineId) return json({ error: 'INVALID_FLAG' }, 400);
      await env.DB.prepare(
        `INSERT INTO scene_line_flags (id, user_id, level_id, line_id, line_index, line_text, flagged_sec, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?)`
      )
        .bind(
          uid('sflag'),
          session.uid,
          levelId,
          lineId,
          Math.max(0, Math.floor(Number(body.lineIndex || 0))),
          String(body.lineText || '').slice(0, 240),
          Math.max(0, Number(body.flaggedSec || 0)),
          new Date().toISOString()
        )
        .run();
      return json({ ok: true });
    }

    if (sub === 'scene-typing/attempt' && method === 'POST') {
      await ensureSceneLevelsSeeded(env.DB);
      const body = (await request.json()) as {
        levelId?: string;
        mode?: 'easy' | 'expert';
        accuracy?: number;
        wpm?: number;
        score?: number;
        maxCombo?: number;
        hintsUsed?: number;
        skippedCount?: number;
        totalChars?: number;
        wrongChars?: number;
        missedWords?: string[];
        durationSec?: number;
      };
      const levelId = String(body.levelId || '').trim();
      const rawMode = String(body.mode || 'fill_blanks').trim().toLowerCase();
      const mode: 'fill_blanks' | 'full_hints' | 'listen_type' =
        rawMode === 'listen_type' || rawMode === 'listen' || rawMode === 'challenge' || rawMode === 'expert'
          ? 'listen_type'
          : rawMode === 'full_hints' || rawMode === 'hints' || rawMode === 'full_line'
            ? 'full_hints'
            : 'fill_blanks';
      const isHarderMode = mode === 'listen_type' || mode === 'full_hints';
      const level = await loadSceneLevelWithLines(env.DB, levelId);
      if (!level) return json({ error: 'LEVEL_NOT_FOUND' }, 404);
      if (session.role !== 'admin') {
        const [userRowForAge, lvlRes, lineRes, progRes] = await Promise.all([
          env.DB.prepare('SELECT level FROM users WHERE id = ?').bind(session.uid).first<{ level: string }>(),
          env.DB.prepare('SELECT * FROM scene_levels ORDER BY order_index ASC').all<Record<string, unknown>>(),
          env.DB.prepare('SELECT level_id FROM scene_lines').all<{ level_id: string }>(),
          env.DB.prepare('SELECT level_id, best_accuracy, expert_best_accuracy, stars, expert_stars, attempts_count, unlocked FROM scene_progress WHERE user_id = ?').bind(session.uid).all<Record<string, unknown>>(),
        ]);
        const userLevel = String(userRowForAge?.level || 'college');
        if (!isSceneVisibleToStudent(level, userLevel)) {
          return json({ error: 'LEVEL_NOT_AVAILABLE', message: 'This level is not published yet.' }, 403);
        }
        const lineCounts = new Map<string, number>();
        for (const lr of lineRes.results) {
          lineCounts.set(lr.level_id, (lineCounts.get(lr.level_id) || 0) + 1);
        }
        const publishedOrdered = sortSceneLevelsChain(
          lvlRes.results
            .map((r) => mapSceneLevelRow(r, []))
            .filter((l) => isSceneVisibleOnMap({ ...l, lines: (lineCounts.get(l.id) || 0) > 0 ? [{} as ServerSceneLine] : [] }, userLevel))
        );
        const progMap = new Map<string, { bestAccuracy: number; expertBestAccuracy?: number; stars?: number; expertStars?: number; attemptsCount?: number; unlocked?: boolean }>();
        for (const p of progRes.results) {
          progMap.set(String(p.level_id), {
            bestAccuracy: Number(p.best_accuracy || 0),
            expertBestAccuracy: Number(p.expert_best_accuracy || 0),
            stars: Number(p.stars || 0),
            expertStars: Number(p.expert_stars || 0),
            attemptsCount: Number(p.attempts_count || 0),
            unlocked: Boolean(p.unlocked),
          });
        }
        const lock = isLevelUnlockedInChainServer(level, publishedOrdered, progMap);
        if (!lock.unlocked) {
          return json(
            {
              error: 'LEVEL_LOCKED',
              requiredTitle: lock.requiredTitle,
              remainingTries: lock.remainingTries,
              message: lock.message || `Finish ${lock.requiredTitle} first`,
            },
            403
          );
        }
      }
      const accuracy = Math.max(0, Math.min(100, Math.round(Number(body.accuracy || 0))));
      const wpm = Math.max(0, Math.min(220, Math.round(Number(body.wpm || 0))));
      const score = Math.max(0, Math.round(Number(body.score || 0)));
      const maxCombo = Math.max(0, Math.round(Number(body.maxCombo || 0)));
      const hintsUsed = Math.max(0, Math.round(Number(body.hintsUsed || 0)));
      const skippedCount = Math.max(0, Math.round(Number(body.skippedCount || 0)));
      const totalChars = Math.max(0, Math.round(Number(body.totalChars || 0)));
      const wrongChars = Math.max(0, Math.round(Number(body.wrongChars || 0)));
      const durationSec = Math.max(0, Math.round(Number(body.durationSec || 0)));
      const missedWords = Array.isArray(body.missedWords)
        ? body.missedWords.map((w) => String(w).slice(0, 40)).slice(0, 40)
        : [];
      const threshold = level.unlockThreshold || 70;
      const stars = computeStarsServer(accuracy, threshold);

      // Anti-farming check: inspect prior attempts for THIS (user, level, mode)
      const modeAliases = mode === 'listen_type' ? ['listen_type', 'expert'] : mode === 'fill_blanks' ? ['fill_blanks', 'easy'] : ['full_hints'];
      const priorRes = await env.DB.prepare(
        `SELECT accuracy FROM scene_attempts WHERE user_id = ? AND level_id = ? AND mode IN (${modeAliases.map(() => '?').join(',')})`
      )
        .bind(session.uid, levelId, ...modeAliases)
        .all<{ accuracy: number }>();
      const priorAccs = (priorRes.results || []).map((r) => Number(r.accuracy || 0));
      const priorAttemptsForMode = priorAccs.length;
      const priorBestAccuracyForMode = priorAccs.length > 0 ? Math.max(...priorAccs) : 0;
      const priorClearedForMode = priorBestAccuracyForMode >= threshold;

      const xpMultiplier = mode === 'listen_type' ? 2 : mode === 'full_hints' ? 1.5 : 1;
      let xpEarned = 0;
      let xpAlreadyClaimed = false;
      let xpNote = '';

      if (totalChars < 3) {
        xpEarned = 0;
        xpNote = 'Complete the line to earn XP.';
      } else if (accuracy >= threshold) {
        const baseXp = Math.min(75, Math.max(10, Math.round(accuracy * 0.4 + stars * 8 + Math.min(12, maxCombo))));
        if (!priorClearedForMode) {
          xpEarned = Math.round(baseXp * xpMultiplier);
          xpNote = `First clear (${xpMultiplier}× XP)!`;
        } else {
          const improvement = accuracy - priorBestAccuracyForMode;
          if (improvement >= 5) {
            xpEarned = Math.min(18, Math.max(3, Math.round(improvement * xpMultiplier)));
            xpNote = `New personal best (+${improvement}%) bonus XP.`;
          } else {
            xpEarned = 0;
            xpAlreadyClaimed = true;
            xpNote = 'XP already claimed for this mode — beat your best by 5%+ or try a harder mode!';
          }
        }
      } else if (priorAttemptsForMode === 0) {
        xpEarned = 5;
        xpNote = 'Warm-up practice XP — reach 70% to clear and unlock full XP.';
      } else {
        xpEarned = 0;
        xpAlreadyClaimed = true;
        xpNote = 'Reach 70% accuracy to clear and unlock this mode’s XP.';
      }

      const now = new Date().toISOString();
      const attemptId = uid('sca');

      await env.DB.prepare(
        `INSERT INTO scene_attempts (id, user_id, level_id, level_title, mode, accuracy, wpm, score, xp_earned, max_combo, hints_used, skipped_count, total_chars, wrong_chars, stars, missed_words_json, duration_sec, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(attemptId, session.uid, levelId, level.title, mode, accuracy, wpm, score, xpEarned, maxCombo, hintsUsed, skippedCount, totalChars, wrongChars, stars, JSON.stringify(missedWords), durationSec, now)
        .run();

      const prevProg = await env.DB.prepare(
        'SELECT best_accuracy, best_score, stars, expert_best_accuracy, expert_best_score, expert_stars, attempts_count, completed_at FROM scene_progress WHERE user_id = ? AND level_id = ?'
      )
        .bind(session.uid, levelId)
        .first<{
          best_accuracy: number;
          best_score: number;
          stars: number;
          expert_best_accuracy?: number;
          expert_best_score?: number;
          expert_stars?: number;
          attempts_count: number;
          completed_at: string;
        }>();

      const bestAccuracy = Math.max(Number(prevProg?.best_accuracy || 0), accuracy);
      const bestScore = mode === 'fill_blanks' ? Math.max(Number(prevProg?.best_score || 0), score) : Number(prevProg?.best_score || 0);
      const bestStars = mode === 'fill_blanks' ? Math.max(Number(prevProg?.stars || 0), stars) : Number(prevProg?.stars || 0);
      const expertBestAccuracy = isHarderMode ? Math.max(Number(prevProg?.expert_best_accuracy || 0), accuracy) : Number(prevProg?.expert_best_accuracy || 0);
      const expertBestScore = isHarderMode ? Math.max(Number(prevProg?.expert_best_score || 0), score) : Number(prevProg?.expert_best_score || 0);
      const expertStars = isHarderMode ? Math.max(Number(prevProg?.expert_stars || 0), stars) : Number(prevProg?.expert_stars || 0);
      const attemptsCount = Number(prevProg?.attempts_count || 0) + 1;
      const completedAt = prevProg?.completed_at || (stars >= 1 ? now : '');

      await env.DB.prepare(
        `INSERT INTO scene_progress (user_id, level_id, unlocked, best_accuracy, best_score, stars, expert_best_accuracy, expert_best_score, expert_stars, attempts_count, last_line_index, resume_draft_json, completed_at, updated_at)
         VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?, ?, 0, '', ?, ?)
         ON CONFLICT(user_id, level_id) DO UPDATE SET
           unlocked = 1,
           best_accuracy = excluded.best_accuracy,
           best_score = excluded.best_score,
           stars = excluded.stars,
           expert_best_accuracy = excluded.expert_best_accuracy,
           expert_best_score = excluded.expert_best_score,
           expert_stars = excluded.expert_stars,
           attempts_count = excluded.attempts_count,
           last_line_index = 0,
           resume_draft_json = '',
           completed_at = excluded.completed_at,
           updated_at = excluded.updated_at`
      )
        .bind(session.uid, levelId, bestAccuracy, bestScore, bestStars, expertBestAccuracy, expertBestScore, expertStars, attemptsCount, completedAt, now)
        .run();

      // Monotonic unlock: if this attempt satisfies the rule, permanently mark the next scene unlocked
      const combinedStars = Math.max(bestStars, expertStars);
      if (combinedStars >= 2 || (combinedStars === 1 && attemptsCount >= 3)) {
        try {
          const [userRowForUnlock, allLvlRes, allLineRes] = await Promise.all([
            env.DB.prepare('SELECT level FROM users WHERE id = ?').bind(session.uid).first<{ level: string }>(),
            env.DB.prepare('SELECT * FROM scene_levels ORDER BY order_index ASC').all<Record<string, unknown>>(),
            env.DB.prepare('SELECT level_id FROM scene_lines').all<{ level_id: string }>(),
          ]);
          const uLevel = String(userRowForUnlock?.level || 'college');
          const lc = new Map<string, number>();
          for (const lr of allLineRes.results) lc.set(lr.level_id, (lc.get(lr.level_id) || 0) + 1);
          const chain = sortSceneLevelsChain(
            allLvlRes.results
              .map((r) => mapSceneLevelRow(r, []))
              .filter((l) => isSceneVisibleOnMap({ ...l, lines: (lc.get(l.id) || 0) > 0 ? [{} as ServerSceneLine] : [] }, uLevel))
          );
          const curIdx = chain.findIndex((l) => l.id === levelId);
          const nextScene = curIdx >= 0 ? chain[curIdx + 1] : undefined;
          if (nextScene) {
            await env.DB.prepare(
              `INSERT INTO scene_progress (user_id, level_id, unlocked, best_accuracy, best_score, stars, attempts_count, last_line_index, resume_draft_json, completed_at, updated_at)
               VALUES (?, ?, 1, 0, 0, 0, 0, 0, '', '', ?)
               ON CONFLICT(user_id, level_id) DO UPDATE SET unlocked = 1, updated_at = excluded.updated_at`
            )
              .bind(session.uid, nextScene.id, now)
              .run();
          }
        } catch {
          // Non-fatal unlock persistence fallback
        }
      }

      const unlockedBadges: string[] = [];
      if (stars >= 1) unlockedBadges.push('scene_first_clear');
      if (accuracy >= 95) unlockedBadges.push('cinema_ears');
      const modeLabel =
        mode === 'listen_type' ? 'Cinema (Listen & Type)' : mode === 'full_hints' ? 'Cinema (Full Line Hints)' : 'Cinema (Fill the Blanks)';
      const resXp = xpEarned > 0
        ? await applyStreakAndXp(env, session.uid, xpEarned, unlockedBadges, [{ label: modeLabel, xp: xpEarned }], getRequestTimezone(request))
        : { xpGain: 0, streak: undefined };
      const updatedUser = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(session.uid).first<Record<string, unknown>>();
      return json({
        ok: true,
        xpAlreadyClaimed,
        xpNote,
        xpMultiplier,
        attempt: { id: attemptId, levelId, levelTitle: level.title, mode, accuracy, wpm, score, xpEarned, maxCombo, hintsUsed, skippedCount, totalChars, wrongChars, stars, missedWords, durationSec, completedAt: now },
        ...resXp,
        user: updatedUser ? await mapUserRow(env, updatedUser) : null,
      });
    }

    // --- Admin routes (strictly role === 'admin') ---
    if (sub.startsWith('admin/')) {
      if (session.role !== 'admin') return json({ error: 'FORBIDDEN' }, 403);

      if (sub === 'admin/scene-genres' && method === 'GET') {
        await ensureSceneLevelsSeeded(env.DB);
        const { results } = await env.DB.prepare(
          'SELECT name, order_index FROM scene_genres ORDER BY order_index ASC, name ASC'
        ).all<{ name: string; order_index: number }>();
        return json({ genres: results.map((r) => String(r.name)) });
      }

      if (sub === 'admin/scene-genres' && method === 'POST') {
        await ensureSceneLevelsSeeded(env.DB);
        const body = (await request.json()) as { name?: string };
        const name = String(body.name || '').trim().slice(0, 40);
        if (!name || name.length < 2) {
          return json({ error: 'INVALID_GENRE', message: 'Genre name must be at least 2 characters.' }, 400);
        }
        const maxRow = await env.DB.prepare('SELECT MAX(order_index) as m FROM scene_genres').first<{ m: number }>();
        await env.DB.prepare('INSERT OR IGNORE INTO scene_genres (name, order_index, created_at) VALUES (?, ?, ?)')
          .bind(name, Number(maxRow?.m ?? 0) + 1, new Date().toISOString())
          .run();
        const { results } = await env.DB.prepare(
          'SELECT name FROM scene_genres ORDER BY order_index ASC, name ASC'
        ).all<{ name: string }>();
        return json({ ok: true, genre: name, genres: results.map((r) => String(r.name)) });
      }

      if (sub === 'admin/scene-levels' && method === 'GET') {
        await ensureSceneLevelsSeeded(env.DB);
        const { results: lvlRows } = await env.DB.prepare('SELECT * FROM scene_levels ORDER BY order_index ASC').all<Record<string, unknown>>();
        const { results: lineRows } = await env.DB.prepare('SELECT * FROM scene_lines ORDER BY level_id ASC, line_index ASC').all<Record<string, unknown>>();
        const byLevel = new Map<string, Array<Record<string, unknown>>>();
        for (const lr of lineRows) {
          const lid = String(lr.level_id);
          const list = byLevel.get(lid) || [];
          list.push(lr);
          byLevel.set(lid, list);
        }
        const { results: genreRows } = await env.DB.prepare(
          'SELECT name FROM scene_genres ORDER BY order_index ASC, name ASC'
        ).all<{ name: string }>();
        const dataVersion = lvlRows.reduce((acc, r) => {
          const u = String(r.updated_at || '');
          return u > acc ? u : acc;
        }, '') || String(lvlRows.length);
        return json(
          {
            levels: lvlRows.map((r) => mapSceneLevelRow(r, byLevel.get(String(r.id)) || [])),
            genres: genreRows.map((g) => String(g.name)),
            version: dataVersion,
          },
          200,
          { 'Cache-Control': 'no-store, no-cache, must-revalidate' }
        );
      }

      if (sub === 'admin/scene-levels/export' && method === 'GET') {
        await ensureSceneLevelsSeeded(env.DB);
        const { results: lvlRows } = await env.DB.prepare('SELECT * FROM scene_levels ORDER BY order_index ASC').all<Record<string, unknown>>();
        const { results: lineRows } = await env.DB.prepare('SELECT * FROM scene_lines ORDER BY level_id ASC, line_index ASC').all<Record<string, unknown>>();
        const { results: genreRows } = await env.DB.prepare('SELECT name FROM scene_genres ORDER BY order_index ASC, name ASC').all<{ name: string }>();
        const { results: flagRows } = await env.DB.prepare('SELECT * FROM scene_line_flags ORDER BY created_at DESC').all<Record<string, unknown>>();
        const backupCnt = await env.DB.prepare('SELECT COUNT(*) as cnt FROM scene_backups').first<{ cnt: number }>();
        const byLevel = new Map<string, Array<Record<string, unknown>>>();
        for (const lr of lineRows) {
          const lid = String(lr.level_id);
          const list = byLevel.get(lid) || [];
          list.push(lr);
          byLevel.set(lid, list);
        }
        return json(
          {
            ok: true,
            exportedAt: new Date().toISOString(),
            storage: 'Turso / libSQL (scene_levels, scene_lines, scene_genres, scene_line_flags, scene_backups)',
            levels: lvlRows.map((r) => mapSceneLevelRow(r, byLevel.get(String(r.id)) || [])),
            genres: genreRows.map((g) => String(g.name)),
            flags: flagRows,
            backupsCount: Number(backupCnt?.cnt || 0),
          },
          200,
          { 'Cache-Control': 'no-store' }
        );
      }

      if (sub === 'admin/scene-levels/unpublish-flagged' && method === 'POST') {
        await ensureSceneLevelsSeeded(env.DB);
        const { results: lvlRows } = await env.DB.prepare('SELECT * FROM scene_levels WHERE published = 1').all<Record<string, unknown>>();
        const unpublishedIds: string[] = [];
        const now = new Date().toISOString();
        for (const r of lvlRows) {
          const mapped = mapSceneLevelRow(r, []);
          if (isLikelyFanUpload(mapped)) {
            await env.DB.prepare("UPDATE scene_levels SET published = 0, status = 'draft', updated_at = ? WHERE id = ?")
              .bind(now, mapped.id)
              .run();
            unpublishedIds.push(mapped.id);
          }
        }
        if (unpublishedIds.length > 0) {
          await snapshotSceneBackup(env.DB, 'unpublish-flagged');
        }
        return json({ ok: true, unpublishedCount: unpublishedIds.length, unpublishedIds });
      }

      if (sub === 'admin/scene-levels/check-embed' && method === 'POST') {
        const body = (await request.json()) as { url?: string; videoId?: string; levelId?: string };
        const result = await checkYouTubeEmbedServer(String(body.url || body.videoId || ''));
        if (body.levelId) {
          const now = new Date().toISOString();
          await env.DB.prepare(
            'UPDATE scene_levels SET embed_status = ?, embed_note = ?, updated_at = ? WHERE id = ?'
          )
            .bind(result.status, result.note, now, String(body.levelId))
            .run();
        }
        return json(result);
      }

      if (sub === 'admin/scene-levels/reorder' && method === 'POST') {
        const body = (await request.json()) as { orderedIds?: string[] };
        const ids = Array.isArray(body.orderedIds) ? body.orderedIds.map((x) => String(x)).filter(Boolean) : [];
        const now = new Date().toISOString();
        for (let i = 0; i < ids.length; i++) {
          await env.DB.prepare('UPDATE scene_levels SET order_index = ?, updated_at = ? WHERE id = ?')
            .bind(i + 1, now, ids[i])
            .run();
        }
        return json({ ok: true, count: ids.length });
      }

      if (sub === 'admin/scene-levels/test-all' && method === 'POST') {
        try {
          await ensureSchema(env.DB, true);
          await ensureSceneLevelsSeeded(env.DB);
          const { results: lvlRows } = await env.DB.prepare('SELECT * FROM scene_levels ORDER BY order_index ASC').all<Record<string, unknown>>();
          const { results: lineRows } = await env.DB.prepare('SELECT * FROM scene_lines ORDER BY level_id ASC, line_index ASC').all<Record<string, unknown>>();
          const byLevel = new Map<string, Array<Record<string, unknown>>>();
          for (const lr of lineRows) {
            const lid = String(lr.level_id || '');
            if (!lid) continue;
            const list = byLevel.get(lid) || [];
            list.push(lr);
            byLevel.set(lid, list);
          }
          const results = lvlRows.map((r) => {
            try {
              const level = mapSceneLevelRow(r, byLevel.get(String(r.id)) || []);
              const check = validateSceneLevelServer(level);
              return {
                levelId: level.id,
                title: level.title,
                ok: check.ok,
                status: level.status,
                published: level.published,
                embedStatus: level.embedStatus,
                lineCount: level.lines.length,
                issues: check.issues,
              };
            } catch (rowErr) {
              return {
                levelId: String(r.id || 'unknown'),
                title: String(r.title || 'Untitled scene'),
                ok: false,
                status: 'draft' as const,
                published: false,
                embedStatus: 'unchecked' as const,
                lineCount: 0,
                issues: [`Could not inspect row: ${safeErrMsg(rowErr)}`],
              };
            }
          });
          return json({ ok: true, results, passing: results.filter((x) => x.ok).length, total: results.length });
        } catch (err) {
          return json(
            {
              ok: false,
              error: 'HEALTH_CHECK_FAILED',
              message: `Health check failed: ${safeErrMsg(err)}`,
            },
            500
          );
        }
      }

      if (sub === 'admin/scene-levels/upload-transcripts' && method === 'POST') {
        await ensureSchema(env.DB);
        await ensureSceneLevelsSeeded(env.DB);
        const body = (await request.json()) as {
          files?: Array<{ fileName?: string; content?: string }>;
        };
        const files = Array.isArray(body.files) ? body.files.slice(0, 30) : [];
        if (!files.length) {
          return json({ error: 'NO_FILES', message: 'Select at least one transcript file.' }, 400);
        }
        const { results: lvlRows } = await env.DB.prepare('SELECT * FROM scene_levels ORDER BY order_index ASC').all<Record<string, unknown>>();
        const allLevels = lvlRows.map((r) => mapSceneLevelRow(r, []));
        const outcomes: Array<{
          fileName: string;
          matchedLevelId?: string;
          matchedTitle?: string;
          status: 'published' | 'draft' | 'unmatched' | 'error';
          lineCount: number;
          clipStart: number;
          clipEnd: number;
          reasons: string[];
        }> = [];
        const now = new Date().toISOString();

        for (const f of files) {
          const fileName = String(f.fileName || '').trim().slice(0, 140);
          const content = String(f.content || '');
          const matched = matchSceneByFileName(fileName, allLevels);
          if (!matched) {
            outcomes.push({
              fileName,
              status: 'unmatched',
              lineCount: 0,
              clipStart: 0,
              clipEnd: 0,
              reasons: ['Could not match filename to a scene slug (e.g. toy-story.txt, dark-knight.srt).'],
            });
            continue;
          }
          const rawCues = parseSrtOrVttServer(content, matched.id);
          if (!rawCues.length) {
            outcomes.push({
              fileName,
              matchedLevelId: matched.id,
              matchedTitle: matched.title,
              status: 'error',
              lineCount: 0,
              clipStart: 0,
              clipEnd: 0,
              reasons: ['No valid timestamps found in file. Use SRT, VTT, or YouTube transcript text.'],
            });
            continue;
          }
          const merged = mergeTranscriptFragmentsServer(rawCues, matched.id, 14);
          const picked = pickAutoSegmentServer(merged);
          const enrichedLines: ServerSceneLine[] = picked.lines.map((ln, idx) => ({
            ...ln,
            id: uid('sl'),
            levelId: matched.id,
            lineIndex: idx,
            blankWordIndices: computeDeterministicBlanksServer(ln.text, idx, 'easy'),
            expertBlankWordIndices: computeDeterministicBlanksServer(ln.text, idx, 'expert'),
          }));

          await env.DB.prepare('DELETE FROM scene_lines WHERE level_id = ?').bind(matched.id).run();
          for (const ln of enrichedLines) {
            await env.DB.prepare(
              `INSERT INTO scene_lines (id, level_id, line_index, start_sec, end_sec, speaker, text, blank_ratio, blank_indices_json, expert_blank_indices_json, translations_json, hint)
               VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, '{}', '')`
            )
              .bind(
                ln.id,
                matched.id,
                ln.lineIndex,
                ln.startSec,
                ln.endSec,
                ln.speaker,
                ln.text,
                JSON.stringify(ln.blankWordIndices || []),
                JSON.stringify(ln.expertBlankWordIndices || [])
              )
              .run();
          }

          const candidate: ServerSceneLevel = {
            ...matched,
            clipStart: picked.clipStart,
            clipEnd: picked.clipEnd,
            durationSec: Math.max(0, Math.round(picked.clipEnd - picked.clipStart)),
            lines: enrichedLines,
          };
          const check = validateSceneLevelServer(candidate);
          const published = check.ok;
          const nextStatus: 'ready' | 'draft' = published ? 'ready' : 'draft';

          await env.DB.prepare(
            'UPDATE scene_levels SET clip_start = ?, clip_end = ?, duration_sec = ?, published = ?, status = ?, updated_at = ? WHERE id = ?'
          )
            .bind(
              candidate.clipStart,
              candidate.clipEnd,
              candidate.durationSec,
              published ? 1 : 0,
              nextStatus,
              now,
              matched.id
            )
            .run();

          outcomes.push({
            fileName,
            matchedLevelId: matched.id,
            matchedTitle: matched.title,
            status: published ? 'published' : 'draft',
            lineCount: enrichedLines.length,
            clipStart: candidate.clipStart,
            clipEnd: candidate.clipEnd,
            reasons: published ? ['Passed all checks and published.'] : check.issues,
          });
        }

        return json({ ok: true, results: outcomes });
      }

      if (sub === 'admin/scene-levels/flags' && method === 'GET') {
        await ensureSchema(env.DB);
        const { results } = await env.DB.prepare(
          `SELECT f.*, l.title as level_title, u.display_name as user_name
           FROM scene_line_flags f
           LEFT JOIN scene_levels l ON l.id = f.level_id
           LEFT JOIN users u ON u.id = f.user_id
           WHERE f.status = 'open'
           ORDER BY f.created_at DESC LIMIT 100`
        ).all<Record<string, unknown>>();
        return json({
          flags: results.map((r) => ({
            id: String(r.id),
            levelId: String(r.level_id),
            levelTitle: String(r.level_title || r.level_id),
            lineId: String(r.line_id),
            lineIndex: Number(r.line_index || 0),
            lineText: String(r.line_text || ''),
            flaggedSec: Number(r.flagged_sec || 0),
            userName: String(r.user_name || 'Student'),
            createdAt: String(r.created_at || ''),
          })),
        });
      }

      if (sub.startsWith('admin/scene-levels/flags/') && sub.endsWith('/resolve') && method === 'POST') {
        await ensureSchema(env.DB);
        const flagId = sub.split('/')[3] || '';
        await env.DB.prepare("UPDATE scene_line_flags SET status = 'resolved' WHERE id = ?").bind(flagId).run();
        return json({ ok: true });
      }

      if (sub === 'admin/scene-levels' && method === 'POST') {
        await ensureSceneLevelsSeeded(env.DB);
        const body = (await request.json()) as Partial<ServerSceneLevel>;
        const id = String(body.id || uid('scene')).trim().slice(0, 80);
        const existing = await loadSceneLevelWithLines(env.DB, id);
        const slug = String(body.slug || existing?.slug || `${id}-${String(body.title || 'scene').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}`)
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 80);
        const title = String(body.title || existing?.title || '').trim().slice(0, 140);
        if (!title) return json({ error: 'TITLE_REQUIRED' }, 400);
        const provider = body.provider === 'html5' || body.provider === 'speech' ? body.provider : 'youtube';
        const ytId = provider === 'youtube' ? parseYouTubeIdServer(String(body.youtubeVideoId ?? body.videoUrl ?? existing?.youtubeVideoId ?? '')) : '';
        const videoUrl =
          provider === 'youtube' && ytId
            ? `https://www.youtube.com/watch?v=${ytId}`
            : String(body.videoUrl ?? existing?.videoUrl ?? '').trim().slice(0, 500);
        const lines = Array.isArray(body.lines) ? body.lines : (existing?.lines || []);
        const genre = String(body.genre ?? existing?.genre ?? 'Animation').trim().slice(0, 40) || 'Animation';
        const genresRaw = Array.isArray(body.genres)
          ? body.genres.map((g) => String(g || '').trim().slice(0, 40)).filter(Boolean)
          : (existing?.genres || [genre]);
        const genres = genresRaw.includes(genre) ? genresRaw : [genre, ...genresRaw];
        const rawAge = String(body.ageRating ?? existing?.ageRating ?? 'all');
        const ageRating: ServerSceneAgeRating = rawAge === '16+' || rawAge === '13+' ? rawAge : 'all';
        const contentNote = String(body.contentNote ?? existing?.contentNote ?? '').trim().slice(0, 240);
        const clipStart = Math.max(0, Number(body.clipStart ?? existing?.clipStart ?? 0));
        const clipEnd = Math.max(0, Number(body.clipEnd ?? existing?.clipEnd ?? 0));
        const timingOffsetSec = Math.max(-2, Math.min(2, Math.round(Number(body.timingOffsetSec ?? existing?.timingOffsetSec ?? 0) * 10) / 10));
        const rawPeak = body.peakTimeSec !== undefined ? body.peakTimeSec : existing?.peakTimeSec;
        const peakTimeSec =
          rawPeak === null || rawPeak === undefined || String(rawPeak).trim() === ''
            ? null
            : Number.isFinite(Number(rawPeak)) && Number(rawPeak) >= 0
              ? Math.round(Number(rawPeak) * 100) / 100
              : null;
        const isOriginalPractice = Boolean(body.isOriginalPractice ?? existing?.isOriginalPractice ?? false);
        const ytChanged = Boolean(existing && existing.youtubeVideoId !== ytId);
        const rawEmbed = ytChanged
          ? String(body.embedStatus || 'unchecked')
          : String(body.embedStatus ?? existing?.embedStatus ?? 'unchecked');
        const embedStatus: ServerSceneEmbedStatus = rawEmbed === 'ok' || rawEmbed === 'failed' ? rawEmbed : 'unchecked';
        const embedNote = String(body.embedNote ?? existing?.embedNote ?? '').slice(0, 240);

        // Snapshot before overwriting an existing scene with lines
        if (existing && (existing.lines.length > 0 || existing.published)) {
          await snapshotSceneBackup(env.DB, `save:${id}`);
        }

        // Save genre into scene_genres if custom
        await env.DB.prepare('INSERT OR IGNORE INTO scene_genres (name, order_index, created_at) VALUES (?, ?, ?)')
          .bind(genre, 50, new Date().toISOString())
          .run();

        const candidate: ServerSceneLevel = {
          id,
          orderIndex: Number(body.orderIndex ?? existing?.orderIndex ?? 20),
          slug,
          title,
          sourceFilm: String(body.sourceFilm ?? existing?.sourceFilm ?? title).slice(0, 140),
          description: String(body.description ?? existing?.description ?? '').slice(0, 400),
          difficulty: body.difficulty === 'medium' || body.difficulty === 'hard' ? body.difficulty : (existing?.difficulty || 'easy'),
          blankPercent: Math.max(25, Math.min(100, Number(body.blankPercent ?? existing?.blankPercent ?? 40))),
          genre,
          genres,
          ageRating,
          contentNote,
          clipStart,
          clipEnd,
          timingOffsetSec,
          peakTimeSec,
          provider,
          youtubeVideoId: ytId,
          videoUrl,
          embedStatus,
          embedNote,
          status: 'draft',
          published: false,
          isOriginalPractice,
          unlockThreshold: Math.max(50, Math.min(95, Number(body.unlockThreshold ?? existing?.unlockThreshold ?? 70))),
          durationSec: Math.max(0, Number(body.durationSec ?? existing?.durationSec ?? (clipEnd > clipStart ? Math.round(clipEnd - clipStart) : 0))),
          tags: Array.isArray(body.tags) ? body.tags.slice(0, 10) : (existing?.tags || [genre, ageRating]),
          lines: lines.map((ln, idx) => ({
            id: String(ln.id || uid('sl')),
            levelId: id,
            lineIndex: idx,
            startSec: Number(ln.startSec || 0),
            endSec: Number(ln.endSec || 0),
            speaker: String(ln.speaker || 'Speaker').slice(0, 60),
            text: String(ln.text || '').trim().slice(0, 320),
            blankRatio: typeof ln.blankRatio === 'number' ? ln.blankRatio : null,
            blankWordIndices: Array.isArray(ln.blankWordIndices) ? ln.blankWordIndices : [],
            translations: ln.translations || {},
            hint: String(ln.hint || '').slice(0, 160),
          })).filter((ln) => Boolean(ln.text)),
        };

        const check = validateSceneLevelServer(candidate);
        const wantsPublish = Boolean(body.published);
        const published = wantsPublish && check.ok;
        const status: 'ready' | 'draft' | 'needs_source' = published ? 'ready' : check.ok ? 'ready' : 'draft';
        const now = new Date().toISOString();

        await env.DB.prepare(
          `INSERT INTO scene_levels (id, order_index, slug, title, source_film, description, difficulty, blank_percent, genre, genres_json, age_rating, content_note, clip_start, clip_end, timing_offset_sec, peak_time_sec, provider, youtube_video_id, video_url, embed_status, embed_note, status, published, is_original_practice, unlock_threshold, duration_sec, tags_json, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             order_index=excluded.order_index, title=excluded.title, source_film=excluded.source_film, description=excluded.description,
             difficulty=excluded.difficulty, blank_percent=excluded.blank_percent, genre=excluded.genre, genres_json=excluded.genres_json,
             age_rating=excluded.age_rating, content_note=excluded.content_note, clip_start=excluded.clip_start, clip_end=excluded.clip_end,
             timing_offset_sec=excluded.timing_offset_sec, peak_time_sec=excluded.peak_time_sec, provider=excluded.provider, youtube_video_id=excluded.youtube_video_id, video_url=excluded.video_url,
             embed_status=excluded.embed_status, embed_note=excluded.embed_note, status=excluded.status, published=excluded.published,
             unlock_threshold=excluded.unlock_threshold, duration_sec=excluded.duration_sec, tags_json=excluded.tags_json, updated_at=excluded.updated_at`
        )
          .bind(
            candidate.id,
            candidate.orderIndex,
            candidate.slug,
            candidate.title,
            candidate.sourceFilm,
            candidate.description,
            candidate.difficulty,
            candidate.blankPercent,
            candidate.genre,
            JSON.stringify(candidate.genres),
            candidate.ageRating,
            candidate.contentNote,
            candidate.clipStart,
            candidate.clipEnd,
            Number(candidate.timingOffsetSec || 0),
            candidate.peakTimeSec ?? null,
            candidate.provider,
            candidate.youtubeVideoId,
            candidate.videoUrl,
            candidate.embedStatus,
            candidate.embedNote,
            status,
            published ? 1 : 0,
            candidate.isOriginalPractice ? 1 : 0,
            candidate.unlockThreshold,
            candidate.durationSec,
            JSON.stringify(candidate.tags),
            now
          )
          .run();

        if (Array.isArray(body.lines)) {
          await env.DB.prepare('DELETE FROM scene_lines WHERE level_id = ?').bind(id).run();
          for (let i = 0; i < candidate.lines.length; i++) {
            const ln = candidate.lines[i];
            await env.DB.prepare(
              `INSERT INTO scene_lines (id, level_id, line_index, start_sec, end_sec, speaker, text, blank_ratio, blank_indices_json, expert_blank_indices_json, translations_json, hint)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
              .bind(
                ln.id,
                id,
                i,
                ln.startSec,
                ln.endSec,
                ln.speaker,
                ln.text,
                ln.blankRatio ?? null,
                JSON.stringify(
                  Array.isArray(ln.blankWordIndices) && ln.blankWordIndices.length
                    ? ln.blankWordIndices
                    : computeDeterministicBlanksServer(ln.text, i, 'easy')
                ),
                JSON.stringify(
                  Array.isArray(ln.expertBlankWordIndices) && ln.expertBlankWordIndices.length
                    ? ln.expertBlankWordIndices
                    : computeDeterministicBlanksServer(ln.text, i, 'expert')
                ),
                JSON.stringify(ln.translations || {}),
                ln.hint || ''
              )
              .run();
          }
        }
        const saved = await loadSceneLevelWithLines(env.DB, id);
        return json({ ok: true, level: saved, publishBlocked: wantsPublish && !check.ok, issues: check.issues });
      }

      if (sub.startsWith('admin/scene-levels/') && sub.endsWith('/replace-link') && method === 'POST') {
        const levelId = sub.split('/')[2] || '';
        const existing = await loadSceneLevelWithLines(env.DB, levelId);
        if (!existing) return json({ error: 'LEVEL_NOT_FOUND' }, 404);
        const body = (await request.json()) as { url?: string; youtubeVideoId?: string };
        const check = await checkYouTubeEmbedServer(String(body.url || body.youtubeVideoId || ''));
        if (!check.videoId) {
          return json({ error: 'INVALID_YOUTUBE_URL', message: check.note }, 400);
        }
        // Only updates link + embed verification — preserves scene_progress, scene_attempts, and dialogue lines
        const now = new Date().toISOString();
        await env.DB.prepare(
          'UPDATE scene_levels SET youtube_video_id = ?, video_url = ?, embed_status = ?, embed_note = ?, updated_at = ? WHERE id = ?'
        )
          .bind(check.videoId, `https://www.youtube.com/watch?v=${check.videoId}`, check.status, check.note, now, levelId)
          .run();
        const updated = await loadSceneLevelWithLines(env.DB, levelId);
        return json({ ok: true, embed: check, level: updated });
      }

      if (sub.startsWith('admin/scene-levels/') && sub.endsWith('/peak-time') && method === 'POST') {
        const levelId = sub.split('/')[2] || '';
        const existing = await loadSceneLevelWithLines(env.DB, levelId);
        if (!existing) return json({ error: 'LEVEL_NOT_FOUND' }, 404);
        const body = (await request.json()) as { peakTimeSec?: number | null };
        const raw = body.peakTimeSec;
        let peak: number | null = null;
        if (raw !== null && raw !== undefined && raw !== ('' as unknown as number)) {
          const num = Number(raw);
          if (!Number.isFinite(num) || num < 0 || num > 36000) {
            return json({ error: 'INVALID_PEAK_TIME', message: 'Enter a valid time in seconds.' }, 400);
          }
          peak = Math.round(num * 100) / 100;
        }
        const now = new Date().toISOString();
        await env.DB.prepare('UPDATE scene_levels SET peak_time_sec = ?, updated_at = ? WHERE id = ?')
          .bind(peak, now, levelId)
          .run();
        const updated = await loadSceneLevelWithLines(env.DB, levelId);
        return json({ ok: true, peakTimeSec: peak, level: updated });
      }

      if (sub.startsWith('admin/scene-levels/') && sub.endsWith('/publish') && method === 'POST') {
        const levelId = sub.split('/')[2] || '';
        const existing = await loadSceneLevelWithLines(env.DB, levelId);
        if (!existing) return json({ error: 'LEVEL_NOT_FOUND' }, 404);
        const body = (await request.json()) as { published?: boolean };
        const publish = Boolean(body.published);
        if (publish) {
          const check = validateSceneLevelServer(existing);
          if (!check.ok) {
            return json(
              {
                error: 'NOT_READY_TO_PUBLISH',
                message: check.issues[0] || 'This scene is not ready to publish yet.',
                issues: check.issues,
              },
              400
            );
          }
        }
        const now = new Date().toISOString();
        await env.DB.prepare('UPDATE scene_levels SET published = ?, status = ?, updated_at = ? WHERE id = ?')
          .bind(publish ? 1 : 0, publish ? 'ready' : 'draft', now, levelId)
          .run();
        const updated = await loadSceneLevelWithLines(env.DB, levelId);
        return json({ ok: true, level: updated });
      }

      if (sub.startsWith('admin/scene-levels/') && sub.endsWith('/import-subtitles') && method === 'POST') {
        const levelId = sub.split('/')[2] || '';
        const existing = await loadSceneLevelWithLines(env.DB, levelId);
        if (!existing) return json({ error: 'LEVEL_NOT_FOUND' }, 404);
        const body = (await request.json()) as { content?: string };
        const parsedLines = parseSrtOrVttServer(String(body.content || ''), levelId);
        if (parsedLines.length === 0) {
          return json({ error: 'NO_VALID_CUES', message: 'No valid SRT/VTT timestamps found.' }, 400);
        }
        await env.DB.prepare('DELETE FROM scene_lines WHERE level_id = ?').bind(levelId).run();
        for (let i = 0; i < parsedLines.length; i++) {
          const ln = parsedLines[i];
          await env.DB.prepare(
            `INSERT INTO scene_lines (id, level_id, line_index, start_sec, end_sec, speaker, text, blank_ratio, blank_indices_json, translations_json, hint)
             VALUES (?, ?, ?, ?, ?, ?, ?, NULL, '[]', '{}', '')`
          )
            .bind(uid('sl'), levelId, i, ln.startSec, ln.endSec, ln.speaker, ln.text)
            .run();
        }
        const lastEnd = parsedLines[parsedLines.length - 1]?.endSec || 0;
        const firstStart = parsedLines[0]?.startSec || 0;
        const clipStart = existing.clipEnd > existing.clipStart ? existing.clipStart : firstStart;
        const clipEnd = existing.clipEnd > existing.clipStart ? existing.clipEnd : lastEnd;
        await env.DB.prepare('UPDATE scene_levels SET duration_sec = ?, clip_start = ?, clip_end = ?, updated_at = ? WHERE id = ?')
          .bind(Math.ceil(lastEnd), clipStart, clipEnd, new Date().toISOString(), levelId)
          .run();
        const updated = await loadSceneLevelWithLines(env.DB, levelId);
        return json({ ok: true, importedCount: parsedLines.length, level: updated });
      }

      if (sub.startsWith('admin/scene-levels/') && method === 'DELETE') {
        const levelId = sub.split('/')[2] || '';
        await snapshotSceneBackup(env.DB, `delete:${levelId}`);
        await env.DB.prepare('DELETE FROM scene_lines WHERE level_id = ?').bind(levelId).run();
        await env.DB.prepare('DELETE FROM scene_levels WHERE id = ?').bind(levelId).run();
        return json({ ok: true });
      }

      if (sub === 'admin/overview' && method === 'GET') {
        const { results: userRows } = await env.DB.prepare("SELECT * FROM users WHERE role = 'student' ORDER BY created_at DESC").all();
        const users = await Promise.all(userRows.map((u) => mapUserRow(env, u)));
        const { results: reportRows } = await env.DB.prepare('SELECT * FROM reports ORDER BY created_at DESC LIMIT 500').all();
        const { results: attemptRows } = await env.DB.prepare('SELECT * FROM quiz_attempts ORDER BY completed_at DESC LIMIT 500').all();
        const { results: quizRows } = await env.DB.prepare('SELECT * FROM quizzes ORDER BY updated_at DESC').all();
        const { results: cqRows } = await env.DB.prepare('SELECT * FROM custom_questions ORDER BY created_at DESC').all();
        let lastAiTurn: { source: string; reason: string; model: string; elapsedMs: number; at: string } | null = null;
        try {
          const turnRow = await env.DB.prepare('SELECT value_json FROM app_settings WHERE key = ?')
            .bind('last_ai_turn_status')
            .first<{ value_json?: string }>();
          if (turnRow?.value_json) {
            lastAiTurn = JSON.parse(String(turnRow.value_json));
          }
        } catch {
          lastAiTurn = null;
        }
        return json({
          users,
          reports: reportRows.map(mapReportRow),
          attempts: attemptRows.map(mapAttemptRow),
          quizzes: quizRows.map(mapQuizRow),
          customQuestions: cqRows.map(mapCustomQuestionRow),
          settings: await getSettingsMap(env),
          missingVoiceVars: getMissingFishVoiceEnvVars(env),
          usageToday: await getDailyUsageSummary(env.DB),
          lastAiTurn,
        });
      }

      if (sub.startsWith('admin/students/') && sub.endsWith('/progress') && method === 'GET') {
        await ensureSchema(env.DB);
        const studentId = sub.split('/')[2] || '';
        const u = await env.DB.prepare("SELECT * FROM users WHERE id = ? AND role = 'student'").bind(studentId).first<Record<string, unknown>>();
        if (!u) return json({ error: 'STUDENT_NOT_FOUND' }, 404);
        const { results: reports } = await env.DB.prepare('SELECT id, topic_type, overall_score, created_at FROM reports WHERE user_id = ? ORDER BY created_at DESC LIMIT 30').bind(studentId).all<Record<string, unknown>>();
        const { results: quizzes } = await env.DB.prepare('SELECT id, quiz_title, accuracy, score, total, completed_at FROM quiz_attempts WHERE user_id = ? ORDER BY completed_at DESC LIMIT 30').bind(studentId).all<Record<string, unknown>>();
        const { results: scenes } = await env.DB.prepare('SELECT level_id, best_accuracy, stars, expert_best_accuracy, expert_stars, attempts_count FROM scene_progress WHERE user_id = ?').bind(studentId).all<Record<string, unknown>>();
        return json({
          student: await mapUserRow(env, u),
          reports: reports.map((r) => ({ id: String(r.id), topicType: String(r.topic_type || ''), overallScore: Number(r.overall_score || 0), createdAt: String(r.created_at || '') })),
          quizAttempts: quizzes.map((q) => ({ id: String(q.id), quizTitle: String(q.quiz_title || ''), accuracy: Number(q.accuracy || 0), score: Number(q.score || 0), total: Number(q.total || 0), completedAt: String(q.completed_at || '') })),
          sceneProgress: scenes.map((s) => ({ levelId: String(s.level_id), bestAccuracy: Number(s.best_accuracy || 0), stars: Number(s.stars || 0), expertBestAccuracy: Number(s.expert_best_accuracy || 0), expertStars: Number(s.expert_stars || 0), attemptsCount: Number(s.attempts_count || 0) })),
        });
      }

      if (sub.startsWith('admin/students/') && sub.endsWith('/reset-pin') && method === 'POST') {
        await ensureSchema(env.DB);
        const studentId = sub.split('/')[2] || '';
        const { newPin } = (await request.json()) as { newPin?: string };
        const pinStr = String(newPin || '').trim();
        if (!/^\d{4}$/.test(pinStr)) return json({ error: 'INVALID_PIN', message: 'Enter a 4-digit PIN.' }, 400);
        const u = await env.DB.prepare("SELECT id, username_key, display_name FROM users WHERE id = ? AND role = 'student'").bind(studentId).first<{ id: string; username_key: string; display_name: string }>();
        if (!u) return json({ error: 'STUDENT_NOT_FOUND' }, 404);
        const salt = generateSalt();
        const hash = await hashPin(pinStr, salt);
        const now = new Date().toISOString();
        await env.DB.prepare('UPDATE users SET pin_hash = ?, pin_salt = ?, updated_at = ? WHERE id = ?').bind(hash, salt, now, studentId).run();
        await env.DB.prepare('DELETE FROM sessions_auth WHERE user_id = ?').bind(studentId).run();
        await env.DB.prepare(
          'INSERT INTO admin_audit_log (id, admin_id, action, target_user_id, target_username, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).bind(uid('aud'), session.uid, 'reset_pin', studentId, u.display_name, '{}', now).run();
        return json({ ok: true });
      }

      if (sub.startsWith('admin/students/') && sub.endsWith('/disable') && method === 'POST') {
        await ensureSchema(env.DB);
        const studentId = sub.split('/')[2] || '';
        const { disabled } = (await request.json()) as { disabled?: boolean };
        const u = await env.DB.prepare("SELECT id, display_name FROM users WHERE id = ? AND role = 'student'").bind(studentId).first<{ id: string; display_name: string }>();
        if (!u) return json({ error: 'STUDENT_NOT_FOUND' }, 404);
        const flag = disabled ? 1 : 0;
        const now = new Date().toISOString();
        await env.DB.prepare('UPDATE users SET disabled = ?, updated_at = ? WHERE id = ?').bind(flag, now, studentId).run();
        if (flag === 1) {
          await env.DB.prepare('DELETE FROM sessions_auth WHERE user_id = ?').bind(studentId).run();
        }
        await env.DB.prepare(
          'INSERT INTO admin_audit_log (id, admin_id, action, target_user_id, target_username, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).bind(uid('aud'), session.uid, flag ? 'disable_student' : 'enable_student', studentId, u.display_name, JSON.stringify({ disabled: Boolean(flag) }), now).run();
        return json({ ok: true, disabled: Boolean(flag) });
      }

      if (sub.startsWith('admin/students/') && method === 'DELETE') {
        await ensureSchema(env.DB);
        const studentId = sub.split('/')[2] || '';
        const body = (await request.json().catch(() => ({}))) as { confirmUsername?: string };
        const u = await env.DB.prepare("SELECT id, username_key, display_name FROM users WHERE id = ? AND role = 'student'")
          .bind(studentId)
          .first<{ id: string; username_key: string; display_name: string }>();
        if (!u) return json({ error: 'STUDENT_NOT_FOUND' }, 404);
        const confirm = String(body.confirmUsername || '').trim().toLowerCase();
        if (!confirm || (confirm !== u.display_name.trim().toLowerCase() && confirm !== u.username_key.trim().toLowerCase())) {
          return json({ error: 'USERNAME_MISMATCH', message: `Type "${u.display_name}" exactly to confirm deletion.` }, 400);
        }
        const now = new Date().toISOString();
        const stmts = [
          env.DB.prepare('DELETE FROM sessions_auth WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM scene_line_flags WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM scene_attempts WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM scene_progress WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM turns WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM reports WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM interviews WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM quiz_attempts WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM grammar_progress WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM badges WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM notes WHERE to_user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM word_progress WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM saved_words WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM medals WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM user_prefs WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM question_history WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM scenario_sessions WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM daily_quests WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM mystery_boxes WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM twister_scores WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM stories WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM boss_runs WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM duels WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM cosmetics WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM seen_questions WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM practice_state WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM interview_seen_questions WHERE user_id = ?').bind(studentId),
          env.DB.prepare('DELETE FROM users WHERE id = ?').bind(studentId),
          env.DB.prepare(
            'INSERT INTO admin_audit_log (id, admin_id, action, target_user_id, target_username, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
          ).bind(uid('aud'), session.uid, 'delete_student', studentId, u.display_name, JSON.stringify({ usernameKey: u.username_key }), now),
        ];
        if (typeof env.DB.batch === 'function') {
          await env.DB.batch(stmts);
        } else {
          for (const st of stmts) {
            await st.run();
          }
        }
        return json({ ok: true, deletedUserId: studentId });
      }

      if (sub === 'admin/audit-log' && method === 'GET') {
        await ensureSchema(env.DB);
        const { results } = await env.DB.prepare(
          'SELECT * FROM admin_audit_log ORDER BY created_at DESC LIMIT 100'
        ).all<Record<string, unknown>>();
        return json({
          logs: results.map((r) => ({
            id: String(r.id),
            adminId: String(r.admin_id || ''),
            action: String(r.action || ''),
            targetUserId: String(r.target_user_id || ''),
            targetUsername: String(r.target_username || ''),
            createdAt: String(r.created_at || ''),
          })),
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
        const sanitized: Record<string, unknown> = { ...body };
        if ('dailyAiInterviewLimit' in sanitized) {
          const n = Number(sanitized.dailyAiInterviewLimit);
          sanitized.dailyAiInterviewLimit = Number.isFinite(n) ? Math.max(0, Math.min(50, Math.floor(n))) : 2;
        }
        if ('dailyFishSoftLimit' in sanitized) {
          const n = Number(sanitized.dailyFishSoftLimit);
          sanitized.dailyFishSoftLimit = Number.isFinite(n) ? Math.max(0, Math.min(2000, Math.floor(n))) : 60;
        }
        if ('hiddenWordIds' in sanitized) {
          const rawList = Array.isArray(sanitized.hiddenWordIds) ? sanitized.hiddenWordIds : [];
          sanitized.hiddenWordIds = Array.from(
            new Set(
              rawList
                .map((x) => String(x || '').trim().toLowerCase())
                .filter((x) => /^[a-z0-9_-]{1,40}$/.test(x))
            )
          ).slice(0, 200);
        }
        if ('portraitCalibration' in sanitized && sanitized.portraitCalibration && typeof sanitized.portraitCalibration === 'object') {
          const allowedSlugs = ['ananya', 'rohan', 'nandhini', 'karthik'];
          const bounds: Record<string, [number, number]> = {
            scale: [0.7, 1.5],
            offsetX: [-220, 220],
            offsetY: [-220, 220],
            deskTopY: [540, 720],
            mouthCx: [20, 80],
            mouthCy: [15, 92],
            mouthRx: [2, 26],
            mouthRy: [2, 22],
            eyeCx: [20, 80],
            eyeCy: [10, 85],
            eyeRx: [4, 30],
            eyeRy: [2, 20],
            softCore: [25, 80],
            delayMs: [-150, 250],
          };
          const cleanMap: Record<string, Record<string, number | boolean>> = {};
          const rawCal = sanitized.portraitCalibration as Record<string, Record<string, unknown>>;
          for (const slug of allowedSlugs) {
            const entry = rawCal[slug];
            if (!entry || typeof entry !== 'object') continue;
            const out: Record<string, number | boolean> = {};
            for (const [k, [lo, hi]] of Object.entries(bounds)) {
              const v = Number(entry[k]);
              if (Number.isFinite(v)) out[k] = Math.max(lo, Math.min(hi, v));
            }
            if (typeof entry.lipSyncEnabled === 'boolean') {
              out.lipSyncEnabled = entry.lipSyncEnabled;
            }
            cleanMap[slug] = out;
          }
          sanitized.portraitCalibration = cleanMap;
        }
        if ('ananya3dConfig' in sanitized && sanitized.ananya3dConfig && typeof sanitized.ananya3dConfig === 'object') {
          const bounds3d: Record<string, [number, number]> = {
            avatarScale: [0.75, 1.35],
            avatarY: [-0.25, 0.25],
            deskY: [0.9, 1.28],
            deskZ: [0.28, 0.68],
            cameraY: [1.28, 1.65],
            cameraZ: [1.55, 3.1],
            cameraFov: [24, 46],
            keyLightIntensity: [0.4, 4.0],
            fillLightIntensity: [0.2, 2.5],
            rimLightIntensity: [0.0, 2.5],
          };
          const raw3d = sanitized.ananya3dConfig as Record<string, unknown>;
          const clean3d: Record<string, number> = {};
          for (const [k, [lo, hi]] of Object.entries(bounds3d)) {
            const v = Number(raw3d[k]);
            if (Number.isFinite(v)) clean3d[k] = Math.max(lo, Math.min(hi, v));
          }
          sanitized.ananya3dConfig = clean3d;
        }
        const next = { ...(await getSettingsMap(env)), ...sanitized };
        await env.DB.prepare('INSERT OR REPLACE INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)')
          .bind('app_settings', JSON.stringify(next), new Date().toISOString())
          .run();
        return json({ settings: next });
      }

      if (sub === 'admin/prewarm-voices' && method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as { characterIds?: string[] };
        const charIds = Array.isArray(body.characterIds) && body.characterIds.length > 0
          ? body.characterIds.map((c) => String(c || '').trim()).filter(Boolean).slice(0, 4)
          : ['judge_female', 'judge_male', 'judge_prof', 'judge_karthik'];
        const commonLines = [
          'Hello, welcome to your interview. Tell me a little about yourself.',
          'Thanks for sharing that.',
          'Could you tell me about a recent challenge you handled?',
          'Thank you for speaking with me today. Goodbye.',
        ];
        let generated = 0;
        let cached = 0;
        let failed = 0;
        const details: Array<{ characterId: string; line: string; status: string; elapsedMs: number; bytes: number }> = [];
        for (const characterId of charIds) {
          for (const line of commonLines) {
            const tStart = Date.now();
            const res = await synthesizeSpeechWithFallback(env, {
              text: line,
              characterId,
              isFixedLine: true,
              dailySoftLimit: 200,
            });
            const elapsedMs = Date.now() - tStart;
            if (!res.response) {
              failed += 1;
              details.push({ characterId, line: line.slice(0, 32), status: res.reason || 'error', elapsedMs, bytes: 0 });
              continue;
            }
            const cacheHdr = res.response.headers.get('X-TTS-Cache') || '';
            const arr = await res.response.arrayBuffer();
            if (cacheHdr.includes('HIT')) cached += 1;
            else generated += 1;
            details.push({ characterId, line: line.slice(0, 32), status: cacheHdr || 'OK', elapsedMs, bytes: arr.byteLength });
          }
        }
        return json({ ok: failed === 0, generated, cached, failed, details });
      }

      if (sub === 'admin/fish-logs' && method === 'GET') {
        const logs = await getRecentFishTtsLogs(env.DB, 40);
        return json({ logs });
      }

      if (sub === 'admin/test-voice' && method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as { characterId?: string };
        const characterId = String(body.characterId || '').trim().slice(0, 64);
        if (!characterId) {
          return json({ ok: false, configured: false, status: 0, elapsedMs: 0, model: 'unset', voiceVarName: '', error: 'Missing characterId.' }, 400);
        }
        const result = await testFishVoiceCharacter(env, characterId);
        return json(result);
      }

      if (sub === 'admin/test-ai' && method === 'POST') {
        const caps = getCapabilities(env);
        const hasGeminiKey = Boolean(String(env.GEMINI_API_KEY || '').trim());
        const hasGenericKey = Boolean(String(env.AI_API_KEY || '').trim());
        const provider: string =
          caps.ai.provider || (hasGeminiKey ? 'gemini' : String(env.AI_PROVIDER || '').trim() || 'unset');
        const model =
          provider === 'gemini'
            ? resolveGeminiModel(env)
            : String(env.AI_MODEL || '').trim() || 'default';
        const baseUrl = String(env.AI_BASE_URL || '').trim();
        const hasKey = hasGeminiKey || hasGenericKey;
        if (!caps.ai.enabled) {
          return json({
            ok: false,
            configured: false,
            provider,
            model,
            baseUrlSet: Boolean(baseUrl),
            hasKey,
            latencyMs: 0,
            error: !hasKey
              ? 'GEMINI_API_KEY (or AI_API_KEY) is not set on the server.'
              : provider === 'unset'
                ? 'AI_PROVIDER is not set on the server.'
                : 'AI_BASE_URL is required for custom provider.',
          });
        }
        const t0 = Date.now();
        const res = await callProviderAI(env, {
          system: 'Reply with the single word OK.',
          user: 'ping',
          maxTokens: 12,
          temperature: 0,
          timeoutMs: 10000,
        });
        const latencyMs = Date.now() - t0;
        return json({
          ok: res.available,
          configured: true,
          provider: res.provider,
          model: res.model || model,
          baseUrlSet: Boolean(baseUrl),
          hasKey,
          httpStatus: res.httpStatus,
          latencyMs,
          reply: res.available ? res.text.slice(0, 40) : undefined,
          error: res.available ? undefined : res.error || 'Empty response from AI provider.',
        });
      }
    }

    return json({ ok: false, error: 'Route not found', path: normalizedPath, method }, 404);
  } catch (err) {
    const msg = safeErrMsg(err);
    console.error(`[HILODUDE][api:${sub || 'root'}]`, msg);
    return json({ ok: false, stage: `api:${sub || 'root'}`, error: msg, message: msg }, 500);
  }
}
