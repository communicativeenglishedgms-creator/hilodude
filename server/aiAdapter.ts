// Server-side AI / TTS / STT adapter.
// Supports official Google Gen AI SDK (@google/genai) via ai.interactions.create (default: gemini-helium)
// and retains legacy provider-neutral fallback (OpenAI/Groq/Anthropic/Azure/Fish Audio).
// API keys NEVER leave the server or appear in logs.

import { GoogleGenAI } from '@google/genai';
import type { ApiEnv } from './dbTypes.js';

export type AiProviderKind = 'gemini' | 'openai' | 'groq' | 'anthropic' | 'azure' | 'custom' | 'none';
export type TtsProviderKind = 'fish_audio' | 'openai' | 'elevenlabs' | 'azure' | 'none';
export type SttProviderKind = 'openai' | 'deepgram' | 'none';

export interface AdapterCapabilities {
  ai: { enabled: boolean; provider: AiProviderKind; mode: 'provider' | 'scripted' };
  tts: { enabled: boolean; provider: TtsProviderKind; mode: 'neural' | 'browser_backup' };
  stt: { enabled: boolean; provider: SttProviderKind; mode: 'server' | 'browser_backup' };
}

function normProvider(val: string | undefined): string {
  return String(val || '').trim().toLowerCase();
}

export function resolveGeminiModel(env: ApiEnv): string {
  const raw = String(env.GEMINI_MODEL || '').trim();
  if (!raw) return 'gemini-helium';
  const lower = raw.toLowerCase();
  // Guard against deprecated model strings that cause 404/400 errors on the Gemini API
  if (
    lower.startsWith('gemini-1.5') ||
    lower.startsWith('gemini-2.0') ||
    lower === 'gemini-pro' ||
    lower === 'gemini-pro-vision'
  ) {
    console.warn(`[gemini] Deprecated GEMINI_MODEL "${raw}" ignored; using gemini-helium.`);
    return 'gemini-helium';
  }
  return raw;
}

export function getCapabilities(env: ApiEnv): AdapterCapabilities {
  const geminiKey = String(env.GEMINI_API_KEY || '').trim();
  const aiKey = String(env.AI_API_KEY || '').trim();
  const rawAi = normProvider(env.AI_PROVIDER);
  const aiProvider: AiProviderKind = geminiKey
    ? 'gemini'
    : !aiKey || !rawAi
      ? 'none'
      : rawAi === 'openai' || rawAi === 'groq' || rawAi === 'anthropic' || rawAi === 'azure' || rawAi === 'custom'
        ? rawAi
        : 'custom';
  const aiEnabled =
    aiProvider === 'gemini' ||
    (aiProvider !== 'none' && (aiProvider !== 'custom' || Boolean(env.AI_BASE_URL?.trim())));

  // Fish Audio is enabled ONLY when API key AND explicit model ID are provided (never guessed).
  const fishKey = String(env.FISH_AUDIO_API_KEY || '').trim();
  const fishModel = String(env.FISH_AUDIO_MODEL || '').trim();
  const hasFishVoice = Boolean(
    env.FISH_VOICE_ANANYA?.trim() ||
    env.FISH_VOICE_ROHAN?.trim() ||
    env.FISH_VOICE_NANDHINI?.trim() ||
    env.FISH_VOICE_KARTHIK?.trim() ||
    env.FISH_VOICE_MEERA?.trim() ||
    env.FISH_VOICE_IMRAN?.trim() ||
    env.FISH_VOICE_PRIYA?.trim() ||
    env.FISH_VOICE_HARPREET?.trim() ||
    env.FISH_VOICE_LAKSHMI?.trim() ||
    env.FISH_VOICE_NPC_WARM?.trim() ||
    env.FISH_VOICE_NPC_CRISP?.trim() ||
    Object.values(env.FISH_VOICES || {}).some((v) => Boolean(v && v.trim()))
  );
  const fishReady = Boolean(fishKey && fishModel && hasFishVoice);

  const ttsKey = String(env.TTS_API_KEY || '').trim();
  const rawTts = normProvider(env.TTS_PROVIDER);
  const ttsProvider: TtsProviderKind = fishReady
    ? 'fish_audio'
    : !ttsKey || !rawTts
      ? 'none'
      : rawTts === 'openai' || rawTts === 'elevenlabs' || rawTts === 'azure'
        ? rawTts
        : 'none';

  const sttKey = String(env.STT_API_KEY || '').trim();
  const rawStt = normProvider(env.STT_PROVIDER);
  const sttProvider: SttProviderKind =
    !sttKey || !rawStt
      ? 'none'
      : rawStt === 'openai' || rawStt === 'deepgram'
        ? rawStt
        : 'none';

  return {
    ai: { enabled: aiEnabled, provider: aiEnabled ? aiProvider : 'none', mode: aiEnabled ? 'provider' : 'scripted' },
    tts: {
      enabled: ttsProvider !== 'none',
      provider: ttsProvider,
      mode: ttsProvider !== 'none' ? 'neural' : 'browser_backup',
    },
    stt: {
      enabled: sttProvider !== 'none',
      provider: sttProvider,
      mode: sttProvider !== 'none' ? 'server' : 'browser_backup',
    },
  };
}

/**
 * Returns ONLY the names of missing Fish Audio env vars (never secret values).
 * Exposed strictly to authenticated admins inside admin/overview.
 */
export function getMissingFishVoiceEnvVars(env: ApiEnv): string[] {
  const missing: string[] = [];
  if (!String(env.FISH_AUDIO_API_KEY || '').trim()) missing.push('FISH_AUDIO_API_KEY');
  if (!String(env.FISH_AUDIO_MODEL || '').trim()) missing.push('FISH_AUDIO_MODEL');
  if (!String(env.FISH_VOICE_ANANYA || '').trim()) missing.push('FISH_VOICE_ANANYA');
  if (!String(env.FISH_VOICE_ROHAN || '').trim()) missing.push('FISH_VOICE_ROHAN');
  if (!String(env.FISH_VOICE_NANDHINI || '').trim()) missing.push('FISH_VOICE_NANDHINI');
  if (!String(env.FISH_VOICE_KARTHIK || '').trim()) missing.push('FISH_VOICE_KARTHIK');
  return missing;
}

// Child-safety guardrail applied to every AI text response before returning to the browser.
const UNSAFE_ASK_PATTERNS = [
  /\b(phone\s*number|mobile\s*number|whatsapp\s*number|home\s*address|street\s*address|pin\s*code|password|credit\s*card|bank\s*account|aadhaar|pan\s*card)\b/i,
  /\b(meet\s+me\s+in\s+person|send\s+(a\s+)?(photo|picture|selfie)\s+of|keep\s+this\s+a\s+secret\s+from\s+your\s+parents?)\b/i,
  /\b(kill|suicide|self[\s-]?harm|hurt\s+yourself|murder|weapon)\b/i,
];

const PROFANITY_REPLACE = /\b(damn|hell|idiot|stupid|dumb|shut\s+up|crap)\b/gi;

export function sanitizeChildSafeReply(text: string): string {
  let clean = String(text || '').trim();
  if (!clean) return '';
  for (const pat of UNSAFE_ASK_PATTERNS) {
    if (pat.test(clean)) {
      return 'Let us stay focused on English speaking practice! Tell me about your favourite hobby or a book you enjoy.';
    }
  }
  clean = clean.replace(PROFANITY_REPLACE, 'tricky');
  return clean;
}

export interface ProviderChatInput {
  system: string;
  user: string;
  jsonMode?: boolean;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  learnerName?: string;
}

export interface ProviderChatResult {
  available: boolean;
  text: string;
  provider: AiProviderKind;
  model?: string;
  httpStatus?: number;
  error?: string;
  fallbackReason?: 'not_configured' | 'quota' | 'rate_limited' | 'timeout' | 'error';
  cached?: boolean;
}

// In-memory LRU cache to preserve free-tier quota on repeated prompts
const MAX_AI_CACHE_ENTRIES = 200;
const aiResponseCache = new Map<string, string>();
let geminiCooldownUntil = 0;

function getCachedAi(key: string): string | null {
  const hit = aiResponseCache.get(key);
  if (hit === undefined) return null;
  aiResponseCache.delete(key);
  aiResponseCache.set(key, hit);
  return hit;
}

function setCachedAi(key: string, value: string): void {
  if (!value || value.length > 16000) return;
  if (aiResponseCache.size >= MAX_AI_CACHE_ENTRIES) {
    const oldest = aiResponseCache.keys().next().value;
    if (oldest) aiResponseCache.delete(oldest);
  }
  aiResponseCache.set(key, value);
}

/**
 * Strips emails, phone numbers, numeric IDs/PINs, and learner display names before sending text to Gemini.
 */
export function scrubPersonalInfoForAi(rawText: string, learnerName?: string): string {
  let text = String(rawText || '');
  if (!text) return '';
  text = text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]');
  text = text.replace(/\b\+?\d[\d\s()-]{6,}\d\b/g, '[number]');
  text = text.replace(/\b\d{4,}\b/g, '[id]');
  text = text.replace(/\b(my name is|i am called|i'm called)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?/gi, '$1 [name]');
  const cleanName = String(learnerName || '').trim();
  if (cleanName.length >= 2) {
    const parts = [cleanName, ...cleanName.split(/\s+/).filter((p) => p.length >= 3)];
    for (const part of parts) {
      const escaped = part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      text = text.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), '[learner]');
    }
  }
  return text.replace(/[ \t]{2,}/g, ' ').trim();
}

function sanitizeProviderError(raw: string, apiKey: string): string {
  let clean = String(raw || '').trim();
  if (apiKey && apiKey.length >= 6) {
    clean = clean.split(apiKey).join('[REDACTED]');
  }
  clean = clean.replace(/AIza[0-9A-Za-z_-]{12,}/g, '[REDACTED]');
  clean = clean.replace(/sk-[a-zA-Z0-9_-]{8,}/g, '[REDACTED]');
  clean = clean.replace(/gsk_[a-zA-Z0-9_-]{8,}/g, '[REDACTED]');
  clean = clean.replace(/\s+/g, ' ').slice(0, 220);
  return clean;
}

async function readErrorSummary(res: Response, apiKey: string): Promise<string> {
  try {
    const rawText = await res.text();
    if (!rawText) return `HTTP ${res.status}`;
    try {
      const parsed = JSON.parse(rawText) as { error?: { message?: string } | string; message?: string };
      const msg =
        typeof parsed?.error === 'string'
          ? parsed.error
          : parsed?.error?.message || parsed?.message || rawText;
      return `HTTP ${res.status}: ${sanitizeProviderError(String(msg), apiKey)}`;
    } catch {
      return `HTTP ${res.status}: ${sanitizeProviderError(rawText, apiKey)}`;
    }
  } catch {
    return `HTTP ${res.status}`;
  }
}

export async function callProviderAI(env: ApiEnv, input: ProviderChatInput): Promise<ProviderChatResult> {
  const caps = getCapabilities(env);
  if (!caps.ai.enabled) {
    return {
      available: false,
      text: '',
      provider: 'none',
      fallbackReason: 'not_configured',
      error: 'AI_PROVIDER_NOT_CONFIGURED',
    };
  }

  // Primary path: Official Google Gen AI SDK (@google/genai) via ai.interactions.create
  if (caps.ai.provider === 'gemini') {
    const geminiKey = String(env.GEMINI_API_KEY || '').trim();
    const effectiveModel = resolveGeminiModel(env);
    const timeoutMs = input.timeoutMs ?? 9500;
    const safeSystem = scrubPersonalInfoForAi(input.system, input.learnerName).slice(0, 1200);
    const safeUser = scrubPersonalInfoForAi(input.user, input.learnerName).slice(0, 2800);

    const cacheKey = await sha256CacheKey(
      `gem|${effectiveModel}|${input.jsonMode ? 'json' : 'text'}|${safeSystem}|${safeUser}`
    );
    const cached = getCachedAi(cacheKey);
    if (cached) {
      return {
        available: true,
        text: input.jsonMode ? cached : sanitizeChildSafeReply(cached),
        provider: 'gemini',
        model: effectiveModel,
        httpStatus: 200,
        cached: true,
      };
    }

    if (Date.now() < geminiCooldownUntil) {
      return {
        available: false,
        text: '',
        provider: 'gemini',
        model: effectiveModel,
        httpStatus: 429,
        fallbackReason: 'quota',
        error: 'GEMINI_QUOTA_COOLDOWN',
      };
    }

    let timeoutHandle: ReturnType<typeof setTimeout> | null = null;
    try {
      const ai = new GoogleGenAI({
        apiKey: geminiKey,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' },
        },
      });

      const interactionPromise = ai.interactions.create({
        model: effectiveModel,
        input: input.jsonMode ? `${safeUser}\n\nRespond with a valid JSON object only.` : safeUser,
        system_instruction: safeSystem,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutHandle = setTimeout(() => {
          const e = new Error(`Request timed out after ${timeoutMs}ms`);
          e.name = 'AbortError';
          reject(e);
        }, timeoutMs);
      });

      // Single call only — ZERO retry loops to protect free-tier quota
      await incrementDailyUsage(env.DB, '__global__', 'gemini_calls', 1);
      const interaction = await Promise.race([interactionPromise, timeoutPromise]);
      const rawOut = String(interaction?.output_text || '').trim();
      if (!rawOut) {
        console.warn('[gemini] Empty output_text returned', { model: effectiveModel });
        return {
          available: false,
          text: '',
          provider: 'gemini',
          model: effectiveModel,
          fallbackReason: 'error',
          error: 'EMPTY_RESPONSE',
        };
      }

      setCachedAi(cacheKey, rawOut);
      return {
        available: true,
        text: input.jsonMode ? rawOut : sanitizeChildSafeReply(rawOut),
        provider: 'gemini',
        model: effectiveModel,
        httpStatus: 200,
      };
    } catch (err) {
      const errObj = err as Error & { status?: number; code?: number };
      const status = Number(errObj?.status || errObj?.code || 0) || undefined;
      const reason = sanitizeProviderError(errObj?.message || 'gemini_error', geminiKey);
      const isQuota =
        status === 429 ||
        /quota|rate.?limit|resource.?exhausted|too many requests/i.test(reason);
      const isTimeout = errObj?.name === 'AbortError' || /timed out/i.test(reason);
      if (isQuota) {
        geminiCooldownUntil = Date.now() + 90_000;
      }
      console.warn('[gemini] Request failed:', {
        model: effectiveModel,
        status: status || (isTimeout ? 408 : 500),
        reason,
      });
      return {
        available: false,
        text: '',
        provider: 'gemini',
        model: effectiveModel,
        httpStatus: status || (isTimeout ? 408 : undefined),
        fallbackReason: isQuota ? 'quota' : isTimeout ? 'timeout' : 'error',
        error: reason,
      };
    } finally {
      if (timeoutHandle !== null) clearTimeout(timeoutHandle);
    }
  }

  const apiKey = String(env.AI_API_KEY || '').trim();
  const baseUrl = String(env.AI_BASE_URL || '').trim().replace(/\/+$/, '');
  const model = String(env.AI_MODEL || '').trim();
  const effectiveModel =
    model ||
    (caps.ai.provider === 'anthropic'
      ? 'claude-3-5-haiku-latest'
      : caps.ai.provider === 'groq'
        ? 'llama-3.1-8b-instant'
        : 'gpt-4o-mini');
  const timeoutMs = input.timeoutMs ?? 8000;
  const temperature = typeof input.temperature === 'number' ? input.temperature : 0.4;
  const maxTokens = input.maxTokens ?? 450;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (caps.ai.provider === 'anthropic') {
      const endpoint = baseUrl ? `${baseUrl}/v1/messages` : 'https://api.anthropic.com/v1/messages';
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: effectiveModel,
          max_tokens: maxTokens,
          temperature,
          system: input.system,
          messages: [{ role: 'user', content: input.user }],
        }),
      });
      if (!res.ok) {
        return {
          available: false,
          text: '',
          provider: caps.ai.provider,
          model: effectiveModel,
          httpStatus: res.status,
          error: await readErrorSummary(res, apiKey),
        };
      }
      const data = (await res.json()) as { content?: Array<{ type?: string; text?: string }> };
      const text = (data.content || []).filter((c) => c.type === 'text').map((c) => c.text || '').join('\n').trim();
      return {
        available: Boolean(text),
        text: sanitizeChildSafeReply(text),
        provider: caps.ai.provider,
        model: effectiveModel,
        httpStatus: res.status,
      };
    }

    // OpenAI-compatible path: openai, groq, azure, custom
    let endpoint = '';
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (caps.ai.provider === 'groq') {
      endpoint = `${baseUrl || 'https://api.groq.com/openai/v1'}/chat/completions`;
      headers.Authorization = `Bearer ${apiKey}`;
    } else if (caps.ai.provider === 'azure') {
      endpoint = baseUrl.includes('/chat/completions')
        ? baseUrl
        : `${baseUrl}/openai/deployments/${encodeURIComponent(effectiveModel)}/chat/completions?api-version=2024-06-01`;
      headers['api-key'] = apiKey;
    } else if (caps.ai.provider === 'custom') {
      endpoint = baseUrl.endsWith('/chat/completions') ? baseUrl : `${baseUrl}/chat/completions`;
      headers.Authorization = `Bearer ${apiKey}`;
    } else {
      endpoint = `${baseUrl || 'https://api.openai.com/v1'}/chat/completions`;
      headers.Authorization = `Bearer ${apiKey}`;
    }

    const body: Record<string, unknown> = {
      model: effectiveModel,
      temperature,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: input.system },
        { role: 'user', content: input.user },
      ],
    };
    if (input.jsonMode) {
      body.response_format = { type: 'json_object' };
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers,
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      return {
        available: false,
        text: '',
        provider: caps.ai.provider,
        model: effectiveModel,
        httpStatus: res.status,
        error: await readErrorSummary(res, apiKey),
      };
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = String(data.choices?.[0]?.message?.content || '').trim();
    return {
      available: Boolean(text),
      text: input.jsonMode ? text : sanitizeChildSafeReply(text),
      provider: caps.ai.provider,
      model: effectiveModel,
      httpStatus: res.status,
    };
  } catch (err) {
    const errObj = err as Error;
    const msg =
      errObj?.name === 'AbortError'
        ? `Request timed out after ${timeoutMs}ms`
        : sanitizeProviderError(errObj?.message || 'provider_error', apiKey);
    return {
      available: false,
      text: '',
      provider: caps.ai.provider,
      model: effectiveModel,
      error: msg,
    };
  } finally {
    clearTimeout(timer);
  }
}

export interface TtsInput {
  text: string;
  voiceId?: string;
  characterId?: string;
  learnerName?: string;
  lang?: string;
  rate?: number;
  pitch?: number;
  emotion?: string;
  isFixedLine?: boolean;
  userId?: string;
  dailySoftLimit?: number;
}

export type TtsFallbackReason = 'not_configured' | 'quota' | 'rate_limited' | 'limit' | 'timeout' | 'error';

export interface TtsSynthesisResult {
  response: Response | null;
  reason?: TtsFallbackReason;
  message?: string;
}

export function getTodayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function incrementDailyUsage(
  db: ApiEnv['DB'] | undefined,
  userId: string,
  metric: string,
  amount = 1
): Promise<number> {
  if (!db) return 0;
  const dateKey = getTodayDateKey();
  const now = new Date().toISOString();
  try {
    await db
      .prepare(
        `INSERT INTO api_usage_daily (date_key, user_id, metric, count, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(date_key, user_id, metric) DO UPDATE SET
           count = count + excluded.count,
           updated_at = excluded.updated_at`
      )
      .bind(dateKey, userId || '__global__', metric, amount, now)
      .run();
    const row = await db
      .prepare('SELECT count FROM api_usage_daily WHERE date_key = ? AND user_id = ? AND metric = ?')
      .bind(dateKey, userId || '__global__', metric)
      .first<{ count?: number }>();
    return Number(row?.count || amount);
  } catch {
    return 0;
  }
}

export async function getDailyUsageCount(
  db: ApiEnv['DB'] | undefined,
  userId: string,
  metric: string
): Promise<number> {
  if (!db) return 0;
  const dateKey = getTodayDateKey();
  try {
    const row = await db
      .prepare('SELECT count FROM api_usage_daily WHERE date_key = ? AND user_id = ? AND metric = ?')
      .bind(dateKey, userId || '__global__', metric)
      .first<{ count?: number }>();
    return Number(row?.count || 0);
  } catch {
    return 0;
  }
}

export async function getDailyUsageSummary(db: ApiEnv['DB'] | undefined): Promise<{
  dateKey: string;
  geminiCallsToday: number;
  fishCallsToday: number;
  fishCacheHitsToday: number;
  aiInterviewsToday: number;
}> {
  const dateKey = getTodayDateKey();
  const out = {
    dateKey,
    geminiCallsToday: 0,
    fishCallsToday: 0,
    fishCacheHitsToday: 0,
    aiInterviewsToday: 0,
  };
  if (!db) return out;
  try {
    const { results } = await db
      .prepare(
        `SELECT metric, SUM(count) as total
         FROM api_usage_daily
         WHERE date_key = ?
         GROUP BY metric`
      )
      .bind(dateKey)
      .all<{ metric?: string; total?: number }>();
    for (const r of results || []) {
      const total = Number(r.total || 0);
      if (r.metric === 'gemini_calls') out.geminiCallsToday = total;
      else if (r.metric === 'fish_calls') out.fishCallsToday = total;
      else if (r.metric === 'fish_cache_hits') out.fishCacheHitsToday = total;
      else if (r.metric === 'ai_interview') out.aiInterviewsToday = total;
    }
  } catch {
    // Table missing on fresh DB — return zeros cleanly
  }
  return out;
}

function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

const MAX_TTS_CACHE_ENTRIES = 180;
const ttsAudioCache = new Map<string, ArrayBuffer>();

function getCachedTts(key: string): ArrayBuffer | null {
  const hit = ttsAudioCache.get(key);
  if (!hit) return null;
  // Refresh LRU order
  ttsAudioCache.delete(key);
  ttsAudioCache.set(key, hit);
  return hit;
}

function setCachedTts(key: string, buf: ArrayBuffer): void {
  if (buf.byteLength === 0 || buf.byteLength > 1_200_000) return;
  if (ttsAudioCache.size >= MAX_TTS_CACHE_ENTRIES) {
    const oldest = ttsAudioCache.keys().next().value;
    if (oldest) ttsAudioCache.delete(oldest);
  }
  ttsAudioCache.set(key, buf);
}

/**
 * Strips children's names and personal details before any text leaves our server for Fish Audio.
 */
export function scrubPersonalInfoForTts(rawText: string, learnerName?: string): string {
  let text = String(rawText || '').trim().slice(0, 600);
  if (!text) return '';
  // Remove emails, phone numbers, and 4+ digit numeric IDs/PINs
  text = text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, 'our contact');
  text = text.replace(/\b\+?\d[\d\s-]{6,}\d\b/g, '');
  text = text.replace(/\b\d{4,}\b/g, '');
  // Strip learner's display name (and each word part >= 3 chars) so children's names are never sent
  const cleanName = String(learnerName || '').trim();
  if (cleanName.length >= 2) {
    const parts = [cleanName, ...cleanName.split(/\s+/).filter((p) => p.length >= 3)];
    for (const part of parts) {
      const escaped = part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      text = text.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), 'friend');
    }
  }
  return text.replace(/\s{2,}/g, ' ').trim();
}

const MALE_CHARACTER_KEYS = new Set([
  'judge_male',
  'rohan',
  'judge_karthik',
  'karthik',
  'judge_imran',
  'imran',
  'judge_harpreet',
  'harpreet',
  'npc_crisp',
  'raju_grocer',
  'sharma_clerk',
  'iyer_bank',
  'murugan_bus',
  'das_post',
  'arjun_friend',
  'nair_teacher',
  'inspector_ravi',
  'dean_kulkarni',
  'guide_karthik',
]);

export interface ResolvedFishVoice {
  id: string;
  varName: string;
}

export function resolveFishVoiceDetails(
  env: ApiEnv,
  characterId?: string,
  explicitVoiceId?: string
): ResolvedFishVoice {
  const key = String(characterId || explicitVoiceId || '').trim().toLowerCase();
  const fv = env.FISH_VOICES || {};
  const named: Record<string, { val: string | undefined; varName: string }> = {
    judge_female: { val: env.FISH_VOICE_ANANYA || fv.FISH_VOICE_ANANYA, varName: 'FISH_VOICE_ANANYA' },
    ananya: { val: env.FISH_VOICE_ANANYA || fv.FISH_VOICE_ANANYA, varName: 'FISH_VOICE_ANANYA' },
    judge_male: { val: env.FISH_VOICE_ROHAN || fv.FISH_VOICE_ROHAN, varName: 'FISH_VOICE_ROHAN' },
    rohan: { val: env.FISH_VOICE_ROHAN || fv.FISH_VOICE_ROHAN, varName: 'FISH_VOICE_ROHAN' },
    judge_prof: { val: env.FISH_VOICE_NANDHINI || fv.FISH_VOICE_NANDHINI, varName: 'FISH_VOICE_NANDHINI' },
    nandhini: { val: env.FISH_VOICE_NANDHINI || fv.FISH_VOICE_NANDHINI, varName: 'FISH_VOICE_NANDHINI' },
    judge_karthik: { val: env.FISH_VOICE_KARTHIK || fv.FISH_VOICE_KARTHIK, varName: 'FISH_VOICE_KARTHIK' },
    karthik: { val: env.FISH_VOICE_KARTHIK || fv.FISH_VOICE_KARTHIK, varName: 'FISH_VOICE_KARTHIK' },
    judge_meera: { val: env.FISH_VOICE_MEERA || fv.FISH_VOICE_MEERA, varName: 'FISH_VOICE_MEERA' },
    meera: { val: env.FISH_VOICE_MEERA || fv.FISH_VOICE_MEERA, varName: 'FISH_VOICE_MEERA' },
    judge_imran: { val: env.FISH_VOICE_IMRAN || fv.FISH_VOICE_IMRAN, varName: 'FISH_VOICE_IMRAN' },
    imran: { val: env.FISH_VOICE_IMRAN || fv.FISH_VOICE_IMRAN, varName: 'FISH_VOICE_IMRAN' },
    judge_priya: { val: env.FISH_VOICE_PRIYA || fv.FISH_VOICE_PRIYA, varName: 'FISH_VOICE_PRIYA' },
    priya: { val: env.FISH_VOICE_PRIYA || fv.FISH_VOICE_PRIYA, varName: 'FISH_VOICE_PRIYA' },
    judge_harpreet: { val: env.FISH_VOICE_HARPREET || fv.FISH_VOICE_HARPREET, varName: 'FISH_VOICE_HARPREET' },
    harpreet: { val: env.FISH_VOICE_HARPREET || fv.FISH_VOICE_HARPREET, varName: 'FISH_VOICE_HARPREET' },
    judge_lakshmi: { val: env.FISH_VOICE_LAKSHMI || fv.FISH_VOICE_LAKSHMI, varName: 'FISH_VOICE_LAKSHMI' },
    lakshmi: { val: env.FISH_VOICE_LAKSHMI || fv.FISH_VOICE_LAKSHMI, varName: 'FISH_VOICE_LAKSHMI' },
    npc_warm: { val: env.FISH_VOICE_NPC_WARM || fv.FISH_VOICE_NPC_WARM, varName: 'FISH_VOICE_NPC_WARM' },
    npc_crisp: { val: env.FISH_VOICE_NPC_CRISP || fv.FISH_VOICE_NPC_CRISP, varName: 'FISH_VOICE_NPC_CRISP' },
  };
  if (named[key]?.val?.trim()) {
    return { id: named[key].val!.trim(), varName: named[key].varName };
  }

  // Check per-character env var FISH_VOICE_<UPPERCASE_ID> (covers all 20 scenario NPCs, including guide_karthik)
  if (key) {
    const dynamicKey = `FISH_VOICE_${key.replace(/[^a-z0-9]/gi, '_').toUpperCase()}`;
    const dynamicVal = fv[dynamicKey];
    if (dynamicVal?.trim()) return { id: dynamicVal.trim(), varName: dynamicKey };
  }

  // Gender-aware fallback to any configured voice ID (never a guessed hardcoded ID)
  const candidates: Array<{ val: string | undefined; varName: string }> = MALE_CHARACTER_KEYS.has(key)
    ? [
        { val: env.FISH_VOICE_NPC_CRISP || fv.FISH_VOICE_NPC_CRISP, varName: 'FISH_VOICE_NPC_CRISP' },
        { val: env.FISH_VOICE_ROHAN || fv.FISH_VOICE_ROHAN, varName: 'FISH_VOICE_ROHAN' },
        { val: env.FISH_VOICE_KARTHIK || fv.FISH_VOICE_KARTHIK, varName: 'FISH_VOICE_KARTHIK' },
        { val: env.FISH_VOICE_IMRAN || fv.FISH_VOICE_IMRAN, varName: 'FISH_VOICE_IMRAN' },
        { val: env.FISH_VOICE_HARPREET || fv.FISH_VOICE_HARPREET, varName: 'FISH_VOICE_HARPREET' },
        { val: env.FISH_VOICE_ANANYA || fv.FISH_VOICE_ANANYA, varName: 'FISH_VOICE_ANANYA' },
        { val: env.FISH_VOICE_NANDHINI || fv.FISH_VOICE_NANDHINI, varName: 'FISH_VOICE_NANDHINI' },
        { val: env.FISH_VOICE_NPC_WARM || fv.FISH_VOICE_NPC_WARM, varName: 'FISH_VOICE_NPC_WARM' },
      ]
    : [
        { val: env.FISH_VOICE_NPC_WARM || fv.FISH_VOICE_NPC_WARM, varName: 'FISH_VOICE_NPC_WARM' },
        { val: env.FISH_VOICE_ANANYA || fv.FISH_VOICE_ANANYA, varName: 'FISH_VOICE_ANANYA' },
        { val: env.FISH_VOICE_NANDHINI || fv.FISH_VOICE_NANDHINI, varName: 'FISH_VOICE_NANDHINI' },
        { val: env.FISH_VOICE_MEERA || fv.FISH_VOICE_MEERA, varName: 'FISH_VOICE_MEERA' },
        { val: env.FISH_VOICE_PRIYA || fv.FISH_VOICE_PRIYA, varName: 'FISH_VOICE_PRIYA' },
        { val: env.FISH_VOICE_LAKSHMI || fv.FISH_VOICE_LAKSHMI, varName: 'FISH_VOICE_LAKSHMI' },
        { val: env.FISH_VOICE_ROHAN || fv.FISH_VOICE_ROHAN, varName: 'FISH_VOICE_ROHAN' },
        { val: env.FISH_VOICE_KARTHIK || fv.FISH_VOICE_KARTHIK, varName: 'FISH_VOICE_KARTHIK' },
        { val: env.FISH_VOICE_NPC_CRISP || fv.FISH_VOICE_NPC_CRISP, varName: 'FISH_VOICE_NPC_CRISP' },
      ];
  for (const c of candidates) {
    if (c.val?.trim()) return { id: c.val.trim(), varName: c.varName };
  }
  return { id: '', varName: named[key]?.varName || (key ? `FISH_VOICE_${key.replace(/[^a-z0-9]/gi, '_').toUpperCase()}` : '') };
}

export function resolveFishVoiceId(env: ApiEnv, characterId?: string, explicitVoiceId?: string): string {
  return resolveFishVoiceDetails(env, characterId, explicitVoiceId).id;
}

export interface FishTtsLogEntry {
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
}

const FISH_LOG_MAX = 60;
const fishLogBuffer: FishTtsLogEntry[] = [];

function sanitizeFishError(raw: string): string {
  return String(raw || '')
    .replace(/Bearer\s+\S+/gi, 'Bearer [REDACTED]')
    .replace(/api[_-]?key\s*[:=]\s*\S+/gi, 'api_key=[REDACTED]')
    .slice(0, 200);
}

function recordFishTtsLog(
  db: ApiEnv['DB'] | undefined,
  entry: Omit<FishTtsLogEntry, 'id' | 'createdAt'>
): void {
  const full: FishTtsLogEntry = {
    id: `flog_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    characterId: String(entry.characterId || '').slice(0, 64),
    voiceVarName: String(entry.voiceVarName || '').slice(0, 64),
    model: String(entry.model || '').slice(0, 64),
    status: Number.isFinite(entry.status) ? Math.round(entry.status) : 0,
    elapsedMs: Number.isFinite(entry.elapsedMs) ? Math.max(0, Math.round(entry.elapsedMs)) : 0,
    bytes: Number.isFinite(entry.bytes) ? Math.max(0, Math.round(entry.bytes)) : 0,
    cache: String(entry.cache || '').slice(0, 32),
    error: sanitizeFishError(entry.error),
  };
  fishLogBuffer.unshift(full);
  if (fishLogBuffer.length > FISH_LOG_MAX) {
    fishLogBuffer.length = FISH_LOG_MAX;
  }
  if (db) {
    void db
      .prepare(
        `INSERT INTO fish_tts_logs (id, created_at, character_id, voice_var, model, status, elapsed_ms, bytes, cache_status, error_reason)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        full.id,
        full.createdAt,
        full.characterId,
        full.voiceVarName,
        full.model,
        full.status,
        full.elapsedMs,
        full.bytes,
        full.cache,
        full.error
      )
      .run()
      .catch(() => {});
  }
}

export async function getRecentFishTtsLogs(db: ApiEnv['DB'] | undefined, limit = 40): Promise<FishTtsLogEntry[]> {
  const safeLimit = Math.max(1, Math.min(FISH_LOG_MAX, Math.floor(limit)));
  if (db) {
    try {
      const res = await db
        .prepare(
          `SELECT id, created_at, character_id, voice_var, model, status, elapsed_ms, bytes, cache_status, error_reason
           FROM fish_tts_logs
           ORDER BY created_at DESC
           LIMIT ?`
        )
        .bind(safeLimit)
        .all<{
          id: string;
          created_at: string;
          character_id: string;
          voice_var: string;
          model: string;
          status: number;
          elapsed_ms: number;
          bytes: number;
          cache_status: string;
          error_reason: string;
        }>();
      const rows = (res.results || []).map((r) => ({
        id: r.id,
        createdAt: r.created_at,
        characterId: r.character_id,
        voiceVarName: r.voice_var,
        model: r.model,
        status: Number(r.status || 0),
        elapsedMs: Number(r.elapsed_ms || 0),
        bytes: Number(r.bytes || 0),
        cache: r.cache_status,
        error: r.error_reason,
      }));
      if (rows.length > 0) return rows;
    } catch {
      // Fallback to in-memory ring buffer if table is missing on cold DB
    }
  }
  return fishLogBuffer.slice(0, safeLimit);
}

async function sha256CacheKey(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function testFishVoiceCharacter(
  env: ApiEnv,
  characterId: string
): Promise<{
  ok: boolean;
  configured: boolean;
  status: number;
  elapsedMs: number;
  bytes?: number;
  model: string;
  voiceVarName: string;
  error?: string;
}> {
  const t0 = Date.now();
  const fishKey = String(env.FISH_AUDIO_API_KEY || '').trim();
  const rawFishModel = String(env.FISH_AUDIO_MODEL || '').trim();
  const fishModel = !rawFishModel || rawFishModel.toLowerCase() === 's1' ? 's3-pro' : rawFishModel;
  const resolved = resolveFishVoiceDetails(env, characterId);
  const expectedVarName =
    resolved.varName || `FISH_VOICE_${String(characterId || '').replace(/[^a-z0-9]/gi, '_').toUpperCase()}`;
  if (!fishKey) {
    const err = 'FISH_AUDIO_API_KEY is not set on the server.';
    recordFishTtsLog(env.DB, { characterId, voiceVarName: expectedVarName, model: fishModel || 'unset', status: 0, elapsedMs: Date.now() - t0, bytes: 0, cache: 'admin_test', error: err });
    return {
      ok: false,
      configured: false,
      status: 0,
      elapsedMs: Date.now() - t0,
      model: fishModel || 'unset',
      voiceVarName: expectedVarName,
      error: err,
    };
  }
  if (!resolved.id) {
    const err = `${expectedVarName} is not set on the server.`;
    recordFishTtsLog(env.DB, { characterId, voiceVarName: expectedVarName, model: fishModel, status: 0, elapsedMs: Date.now() - t0, bytes: 0, cache: 'admin_test', error: err });
    return {
      ok: false,
      configured: false,
      status: 0,
      elapsedMs: Date.now() - t0,
      model: fishModel,
      voiceVarName: expectedVarName,
      error: err,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 24000);
  try {
    const res = await fetch('https://api.fish.audio/v1/tts', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${fishKey}`,
        'Content-Type': 'application/json',
        model: fishModel,
      },
      body: JSON.stringify({
        text: 'Hello, voice check.',
        reference_id: resolved.id,
        format: 'mp3',
      }),
    });
    const elapsedMs = Date.now() - t0;
    console.info('[fish-tts][admin-test]', {
      status: res.status,
      elapsedMs,
      model: fishModel,
      voiceVarName: resolved.varName,
    });
    if (!res.ok) {
      let detail = '';
      try {
        detail = sanitizeFishError(await res.text());
      } catch {
        detail = '';
      }
      const errMsg = `HTTP ${res.status}${res.statusText ? ` ${res.statusText}` : ''}${detail ? ` — ${detail}` : ''}`;
      recordFishTtsLog(env.DB, { characterId, voiceVarName: resolved.varName, model: fishModel, status: res.status, elapsedMs, bytes: 0, cache: 'admin_test', error: errMsg });
      return {
        ok: false,
        configured: true,
        status: res.status,
        elapsedMs,
        model: fishModel,
        voiceVarName: resolved.varName,
        error: errMsg,
      };
    }
    const buf = await res.arrayBuffer();
    const totalMs = Date.now() - t0;
    console.info('[fish-tts][admin-test][done]', {
      status: res.status,
      elapsedMs: totalMs,
      bytes: buf.byteLength,
      model: fishModel,
      voiceVarName: resolved.varName,
    });
    if (buf.byteLength < 512) {
      const errMsg = `Fish Audio returned tiny/empty audio (${buf.byteLength} bytes).`;
      recordFishTtsLog(env.DB, { characterId, voiceVarName: resolved.varName, model: fishModel, status: res.status, elapsedMs: totalMs, bytes: buf.byteLength, cache: 'admin_test', error: errMsg });
      return {
        ok: false,
        configured: true,
        status: res.status,
        elapsedMs: totalMs,
        bytes: buf.byteLength,
        model: fishModel,
        voiceVarName: resolved.varName,
        error: errMsg,
      };
    }
    recordFishTtsLog(env.DB, { characterId, voiceVarName: resolved.varName, model: fishModel, status: res.status, elapsedMs: totalMs, bytes: buf.byteLength, cache: 'admin_test', error: '' });
    return {
      ok: true,
      configured: true,
      status: res.status,
      elapsedMs: totalMs,
      bytes: buf.byteLength,
      model: fishModel,
      voiceVarName: resolved.varName,
    };
  } catch (err) {
    const elapsedMs = Date.now() - t0;
    const isAbort = (err as { name?: string })?.name === 'AbortError';
    const errMsg = isAbort ? 'Timed out after 24 seconds waiting for Fish Audio.' : 'Network error reaching Fish Audio.';
    recordFishTtsLog(env.DB, { characterId, voiceVarName: resolved.varName, model: fishModel, status: isAbort ? 504 : 0, elapsedMs, bytes: 0, cache: 'admin_test', error: errMsg });
    console.warn('[fish-tts][admin-test]', {
      status: isAbort ? 504 : 0,
      elapsedMs,
      model: fishModel,
      voiceVarName: resolved.varName,
      error: isAbort ? 'timeout' : 'network_error',
    });
    return {
      ok: false,
      configured: true,
      status: isAbort ? 504 : 0,
      elapsedMs,
      bytes: 0,
      model: fishModel,
      voiceVarName: resolved.varName,
      error: errMsg,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function synthesizeSpeechWithFallback(env: ApiEnv, input: TtsInput): Promise<TtsSynthesisResult> {
  const t0 = Date.now();
  const caps = getCapabilities(env);
  if (!caps.tts.enabled) {
    return {
      response: null,
      reason: 'not_configured',
      message: 'Backup voice active — Fish Audio is not configured yet.',
    };
  }
  const safeText = scrubPersonalInfoForTts(input.text, input.learnerName);
  if (!safeText) return { response: null, reason: 'error', message: 'Nothing to read aloud.' };

  const apiKey = String(env.TTS_API_KEY || '').trim();
  const baseUrl = String(env.TTS_BASE_URL || '').trim().replace(/\/+$/, '');
  const region = String(env.TTS_REGION || 'eastus').trim();
  const rate = Math.max(0.65, Math.min(1.4, Number(input.rate) || 1.0));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);

  try {
    if (caps.tts.provider === 'fish_audio') {
      const fishKey = String(env.FISH_AUDIO_API_KEY || '').trim();
      const rawModel = String(env.FISH_AUDIO_MODEL || '').trim();
      const fishModel = !rawModel || rawModel.toLowerCase() === 's1' ? 's3-pro' : rawModel;
      const resolvedVoice = resolveFishVoiceDetails(env, input.characterId, input.voiceId);
      const referenceId = resolvedVoice.id;
      const voiceVarName = resolvedVoice.varName || 'FISH_VOICE_UNSET';
      if (!fishKey || !referenceId) {
        const errMsg = !fishKey ? 'FISH_AUDIO_API_KEY missing' : `${voiceVarName} missing`;
        recordFishTtsLog(env.DB, { characterId: String(input.characterId || ''), voiceVarName, model: fishModel, status: 0, elapsedMs: Date.now() - t0, bytes: 0, cache: 'not_configured', error: errMsg });
        console.warn('[fish-tts] Not configured:', {
          hasApiKey: Boolean(fishKey),
          model: fishModel,
          hasVoiceId: Boolean(referenceId),
          voiceVarName,
        });
        return {
          response: null,
          reason: 'not_configured',
          message: 'Backup voice active — waiting for Fish Audio API key or voice ID.',
        };
      }

      // Permanent shared cache key across ALL users: (model, referenceId, normalized text)
      const cacheKey = await sha256CacheKey(`fish|${fishModel}|${referenceId}|${safeText.toLowerCase()}`);

      // 1. Fast in-memory cache check
      const memHit = getCachedTts(cacheKey);
      if (memHit) {
        const hitMs = Date.now() - t0;
        void incrementDailyUsage(env.DB, '__global__', 'fish_cache_hits', 1);
        recordFishTtsLog(env.DB, { characterId: String(input.characterId || ''), voiceVarName, model: fishModel, status: 200, elapsedMs: hitMs, bytes: memHit.byteLength, cache: 'mem_hit', error: '' });
        console.info('[fish-tts]', { status: 200, elapsedMs: hitMs, bytes: memHit.byteLength, model: fishModel, voiceVarName, cache: 'mem_hit' });
        return {
          response: new Response(memHit.slice(0), {
            status: 200,
            headers: {
              'Content-Type': 'audio/mpeg',
              'Cache-Control': 'public, max-age=604800',
              'X-Voice-Mode': 'neural',
              'X-Voice-Provider': 'fish_audio',
              'X-TTS-Cache': 'MEM_HIT',
              'X-TTS-Model': fishModel,
              'X-TTS-Voice-Var': voiceVarName,
              'X-TTS-Elapsed-Ms': String(hitMs),
            },
          }),
        };
      }

      // 2. Permanent shared DB cache check (survives cold starts & serves every user with 0 API calls)
      if (env.DB) {
        try {
          const row = await env.DB.prepare('SELECT audio_b64, content_type FROM tts_cache WHERE cache_key = ?')
            .bind(cacheKey)
            .first<{ audio_b64?: string; content_type?: string }>();
          if (row?.audio_b64) {
            const buf = base64ToArrayBuffer(String(row.audio_b64));
            const hitMs = Date.now() - t0;
            setCachedTts(cacheKey, buf);
            void env.DB.prepare('UPDATE tts_cache SET hit_count = hit_count + 1 WHERE cache_key = ?')
              .bind(cacheKey)
              .run()
              .catch(() => {});
            void incrementDailyUsage(env.DB, '__global__', 'fish_cache_hits', 1);
            recordFishTtsLog(env.DB, { characterId: String(input.characterId || ''), voiceVarName, model: fishModel, status: 200, elapsedMs: hitMs, bytes: buf.byteLength, cache: 'db_hit', error: '' });
            console.info('[fish-tts]', { status: 200, elapsedMs: hitMs, bytes: buf.byteLength, model: fishModel, voiceVarName, cache: 'db_hit' });
            return {
              response: new Response(buf.slice(0), {
                status: 200,
                headers: {
                  'Content-Type': String(row.content_type || 'audio/mpeg'),
                  'Cache-Control': 'public, max-age=604800',
                  'X-Voice-Mode': 'neural',
                  'X-Voice-Provider': 'fish_audio',
                  'X-TTS-Cache': 'DB_HIT',
                  'X-TTS-Model': fishModel,
                  'X-TTS-Voice-Var': voiceVarName,
                  'X-TTS-Elapsed-Ms': String(hitMs),
                },
              }),
            };
          }
        } catch {
          // Table may not exist yet — proceed cleanly to Fish Audio
        }
      }

      // 3. Soft daily cap for uncached unique lines (fixed lines stay free forever via cache!)
      const softLimit = Math.max(0, Number(input.dailySoftLimit ?? 60));
      if (softLimit > 0 && env.DB && !input.isFixedLine) {
        const usedToday = await getDailyUsageCount(env.DB, '__global__', 'fish_calls');
        if (usedToday >= softLimit) {
          recordFishTtsLog(env.DB, { characterId: String(input.characterId || ''), voiceVarName, model: fishModel, status: 429, elapsedMs: Date.now() - t0, bytes: 0, cache: 'soft_limit', error: `Daily soft limit (${softLimit}) reached` });
          console.info('[fish-tts]', { status: 0, elapsedMs: Date.now() - t0, model: fishModel, voiceVarName, cache: 'soft_limit' });
          return {
            response: null,
            reason: 'limit',
            message: 'Backup voice active — daily neural voice limit reached for new lines.',
          };
        }
      }

      const res = await fetch('https://api.fish.audio/v1/tts', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${fishKey}`,
          'Content-Type': 'application/json',
          model: fishModel,
        },
        body: JSON.stringify({
          text: safeText,
          reference_id: referenceId,
          format: 'mp3',
        }),
      });
      const elapsedMs = Date.now() - t0;
      console.info('[fish-tts]', {
        status: res.status,
        elapsedMs,
        model: fishModel,
        voiceVarName,
        cache: 'miss',
      });
      if (!res.ok) {
        let detail = '';
        try {
          detail = sanitizeFishError(await res.text());
        } catch {
          detail = '';
        }
        const errMsg = `HTTP ${res.status}${res.statusText ? ` ${res.statusText}` : ''}${detail ? ` — ${detail}` : ''}`;
        recordFishTtsLog(env.DB, { characterId: String(input.characterId || ''), voiceVarName, model: fishModel, status: res.status, elapsedMs, bytes: 0, cache: 'error', error: errMsg });
        return {
          response: null,
          reason: res.status === 402 ? 'quota' : res.status === 429 ? 'rate_limited' : 'error',
          message:
            res.status === 402
              ? 'Backup voice active — Fish Audio credits ran out.'
              : res.status === 429
                ? 'Backup voice active — Fish Audio is busy right now.'
                : `Backup voice active — Fish Audio returned HTTP ${res.status}.`,
        };
      }

      const upstreamCt = (res.headers.get('content-type') || '').toLowerCase();
      if (upstreamCt && !upstreamCt.startsWith('audio/') && !upstreamCt.includes('octet-stream')) {
        let detail = '';
        try {
          detail = sanitizeFishError(await res.text());
        } catch {
          detail = '';
        }
        recordFishTtsLog(env.DB, { characterId: String(input.characterId || ''), voiceVarName, model: fishModel, status: res.status, elapsedMs, bytes: 0, cache: 'bad_ct', error: `${upstreamCt || 'non-audio'}${detail ? `: ${detail}` : ''}` });
        console.warn('[fish-tts]', { status: res.status, elapsedMs, model: fishModel, voiceVarName, cache: 'bad_content_type', contentType: upstreamCt });
        return {
          response: null,
          reason: 'error',
          message: `Backup voice active — Fish Audio returned ${upstreamCt || 'non-audio'}${detail ? `: ${detail}` : '.'}`,
        };
      }

      // Count actual billed Fish Audio call
      void incrementDailyUsage(env.DB, '__global__', 'fish_calls', 1);

      const shouldPersist = input.isFixedLine !== false && safeText.length <= 420;
      if (shouldPersist && res.body && typeof res.body.tee === 'function') {
        const [clientStream, cacheStream] = res.body.tee();
        // Permanently store the audio in memory + Turso DB while streaming immediately to the client
        void new Response(cacheStream)
          .arrayBuffer()
          .then(async (buf) => {
            const totalMs = Date.now() - t0;
            if (buf.byteLength < 512) {
              recordFishTtsLog(env.DB, { characterId: String(input.characterId || ''), voiceVarName, model: fishModel, status: res.status, elapsedMs: totalMs, bytes: buf.byteLength, cache: 'empty_audio', error: `Tiny/empty audio (${buf.byteLength} bytes)` });
              return;
            }
            setCachedTts(cacheKey, buf);
            recordFishTtsLog(env.DB, { characterId: String(input.characterId || ''), voiceVarName, model: fishModel, status: res.status, elapsedMs: totalMs, bytes: buf.byteLength, cache: 'miss_stream', error: '' });
            console.info('[fish-tts][stored]', {
              status: res.status,
              elapsedMs: totalMs,
              bytes: buf.byteLength,
              model: fishModel,
              voiceVarName,
            });
            if (env.DB && buf.byteLength <= 650_000) {
              const b64 = arrayBufferToBase64(buf);
              await env.DB.prepare(
                `INSERT OR IGNORE INTO tts_cache (cache_key, model, voice_var, character_id, audio_b64, content_type, hit_count, created_at)
                 VALUES (?, ?, ?, ?, ?, 'audio/mpeg', 0, ?)`
              )
                .bind(cacheKey, fishModel, voiceVarName, String(input.characterId || ''), b64, new Date().toISOString())
                .run()
                .catch(() => {});
            }
          })
          .catch(() => {});
        return {
          response: new Response(clientStream, {
            status: 200,
            headers: {
              'Content-Type': 'audio/mpeg',
              'Cache-Control': 'public, max-age=604800',
              'X-Voice-Mode': 'neural',
              'X-Voice-Provider': 'fish_audio',
              'X-TTS-Cache': 'MISS_STREAM_STORE',
              'X-TTS-Model': fishModel,
              'X-TTS-Voice-Var': voiceVarName,
              'X-TTS-Elapsed-Ms': String(elapsedMs),
            },
          }),
        };
      }

      if (shouldPersist || !res.body) {
        const buf = await res.arrayBuffer();
        const totalMs = Date.now() - t0;
        if (buf.byteLength < 512) {
          recordFishTtsLog(env.DB, { characterId: String(input.characterId || ''), voiceVarName, model: fishModel, status: res.status, elapsedMs: totalMs, bytes: buf.byteLength, cache: 'empty_audio', error: `Tiny/empty audio (${buf.byteLength} bytes)` });
          console.warn('[fish-tts]', { status: res.status, elapsedMs: totalMs, bytes: buf.byteLength, model: fishModel, voiceVarName, cache: 'empty_audio' });
          return {
            response: null,
            reason: 'error',
            message: 'Backup voice active — Fish Audio returned empty audio.',
          };
        }
        setCachedTts(cacheKey, buf);
        recordFishTtsLog(env.DB, { characterId: String(input.characterId || ''), voiceVarName, model: fishModel, status: res.status, elapsedMs: totalMs, bytes: buf.byteLength, cache: 'miss_stored', error: '' });
        if (env.DB && buf.byteLength <= 650_000) {
          const b64 = arrayBufferToBase64(buf);
          await env.DB.prepare(
            `INSERT OR IGNORE INTO tts_cache (cache_key, model, voice_var, character_id, audio_b64, content_type, hit_count, created_at)
             VALUES (?, ?, ?, ?, ?, 'audio/mpeg', 0, ?)`
          )
            .bind(cacheKey, fishModel, voiceVarName, String(input.characterId || ''), b64, new Date().toISOString())
            .run()
            .catch(() => {});
        }
        return {
          response: new Response(buf.slice(0), {
            status: 200,
            headers: {
              'Content-Type': 'audio/mpeg',
              'Content-Length': String(buf.byteLength),
              'Cache-Control': 'public, max-age=604800',
              'X-Voice-Mode': 'neural',
              'X-Voice-Provider': 'fish_audio',
              'X-TTS-Cache': 'MISS_STORED',
              'X-TTS-Model': fishModel,
              'X-TTS-Voice-Var': voiceVarName,
              'X-TTS-Elapsed-Ms': String(totalMs),
            },
          }),
        };
      }

      // Stream uncached audio directly to minimize time-to-first-audio (also log streamed byte count)
      const [outStream, measureStream] = res.body.tee();
      void new Response(measureStream)
        .arrayBuffer()
        .then((buf) => {
          recordFishTtsLog(env.DB, { characterId: String(input.characterId || ''), voiceVarName, model: fishModel, status: res.status, elapsedMs: Date.now() - t0, bytes: buf.byteLength, cache: 'miss_stream', error: '' });
        })
        .catch(() => {});
      return {
        response: new Response(outStream, {
          status: 200,
          headers: {
            'Content-Type': 'audio/mpeg',
            'Cache-Control': 'private, max-age=3600',
            'X-Voice-Mode': 'neural',
            'X-Voice-Provider': 'fish_audio',
            'X-TTS-Cache': 'MISS_STREAM',
            'X-TTS-Model': fishModel,
            'X-TTS-Voice-Var': voiceVarName,
            'X-TTS-Elapsed-Ms': String(elapsedMs),
          },
        }),
      };
    }

    if (caps.tts.provider === 'openai') {
      const endpoint = `${baseUrl || 'https://api.openai.com/v1'}/audio/speech`;
      const voice = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer', 'coral', 'sage', 'verse'].includes(
        String(input.voiceId || '')
      )
        ? String(input.voiceId)
        : 'nova';
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'tts-1',
          input: safeText,
          voice,
          speed: rate,
          response_format: 'mp3',
        }),
      });
      if (!res.ok) {
        return { response: null, reason: res.status === 402 ? 'quota' : res.status === 429 ? 'rate_limited' : 'error', message: 'Switched to browser voice backup.' };
      }
      const buf = await res.arrayBuffer();
      return {
        response: new Response(buf, {
          status: 200,
          headers: {
            'Content-Type': 'audio/mpeg',
            'Cache-Control': 'private, max-age=300',
            'X-Voice-Mode': 'neural',
            'X-Voice-Provider': 'openai',
          },
        }),
      };
    }

    if (caps.tts.provider === 'elevenlabs') {
      const voiceId = String(input.voiceId || 'EXAVITQu4vr4xnSDxMaL').trim();
      const endpoint = `${baseUrl || 'https://api.elevenlabs.io/v1'}/text-to-speech/${encodeURIComponent(voiceId)}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': apiKey,
        },
        body: JSON.stringify({
          text: safeText,
          model_id: 'eleven_multilingual_v2',
          voice_settings: { stability: 0.55, similarity_boost: 0.78, speed: rate },
        }),
      });
      if (!res.ok) {
        return { response: null, reason: res.status === 402 ? 'quota' : res.status === 429 ? 'rate_limited' : 'error', message: 'Switched to browser voice backup.' };
      }
      const buf = await res.arrayBuffer();
      return {
        response: new Response(buf, {
          status: 200,
          headers: {
            'Content-Type': 'audio/mpeg',
            'Cache-Control': 'private, max-age=300',
            'X-Voice-Mode': 'neural',
            'X-Voice-Provider': 'elevenlabs',
          },
        }),
      };
    }

    if (caps.tts.provider === 'azure') {
      const endpoint = baseUrl || `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`;
      const voiceName = String(input.voiceId || 'en-IN-NeerjaNeural');
      const pctRate = `${Math.round((rate - 1) * 100)}%`;
      const xmlSafe = safeText
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      const ssml = `<speak version='1.0' xml:lang='${input.lang || 'en-IN'}'><voice name='${voiceName}'><prosody rate='${pctRate}'>${xmlSafe}</prosody></voice></speak>`;
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/ssml+xml',
          'Ocp-Apim-Subscription-Key': apiKey,
          'X-Microsoft-OutputFormat': 'audio-16khz-128kbitrate-mono-mp3',
        },
        body: ssml,
      });
      if (!res.ok) {
        return { response: null, reason: res.status === 402 ? 'quota' : res.status === 429 ? 'rate_limited' : 'error', message: 'Switched to browser voice backup.' };
      }
      const buf = await res.arrayBuffer();
      return {
        response: new Response(buf, {
          status: 200,
          headers: {
            'Content-Type': 'audio/mpeg',
            'Cache-Control': 'private, max-age=300',
            'X-Voice-Mode': 'neural',
            'X-Voice-Provider': 'azure',
          },
        }),
      };
    }

    return { response: null, reason: 'not_configured', message: 'Using browser voice backup.' };
  } catch (err) {
    const isAbort = (err as { name?: string })?.name === 'AbortError';
    console.warn('[fish-tts]', {
      status: isAbort ? 504 : 0,
      elapsedMs: Date.now() - t0,
      error: isAbort ? 'timeout_25s' : 'network_error',
    });
    return {
      response: null,
      reason: isAbort ? 'timeout' : 'error',
      message: isAbort
        ? 'Backup voice active (1.0x) — Fish Audio took longer than 25 seconds.'
        : 'Backup voice active (1.0x) — natural voice could not connect right now.',
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function synthesizeSpeech(env: ApiEnv, input: TtsInput): Promise<Response | null> {
  const result = await synthesizeSpeechWithFallback(env, input);
  return result.response;
}

export interface SttInput {
  audioBase64: string;
  mimeType?: string;
  lang?: string;
}

export interface SttResult {
  available: boolean;
  text: string;
  provider: SttProviderKind;
}

function base64ToUint8Array(b64: string): Uint8Array {
  const clean = b64.replace(/^data:[^;]+;base64,/, '');
  const bin = atob(clean);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function transcribeAudio(env: ApiEnv, input: SttInput): Promise<SttResult> {
  const caps = getCapabilities(env);
  if (!caps.stt.enabled) return { available: false, text: '', provider: 'none' };
  const apiKey = String(env.STT_API_KEY || '').trim();
  const baseUrl = String(env.STT_BASE_URL || '').trim().replace(/\/+$/, '');
  const mime = String(input.mimeType || 'audio/webm');
  const rawBytes = base64ToUint8Array(String(input.audioBase64 || ''));
  if (rawBytes.byteLength === 0) return { available: false, text: '', provider: caps.stt.provider };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);

  try {
    if (caps.stt.provider === 'deepgram') {
      const endpoint = `${baseUrl || 'https://api.deepgram.com/v1'}/listen?smart_format=true&language=${encodeURIComponent(input.lang || 'en-IN')}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          Authorization: `Token ${apiKey}`,
          'Content-Type': mime,
        },
        body: rawBytes.buffer.slice(rawBytes.byteOffset, rawBytes.byteOffset + rawBytes.byteLength) as ArrayBuffer,
      });
      if (!res.ok) return { available: false, text: '', provider: caps.stt.provider };
      const data = (await res.json()) as {
        results?: { channels?: Array<{ alternatives?: Array<{ transcript?: string }> }> };
      };
      const text = String(data.results?.channels?.[0]?.alternatives?.[0]?.transcript || '').trim();
      return { available: true, text, provider: caps.stt.provider };
    }

    // OpenAI Whisper compatible
    const form = new FormData();
    const blob = new Blob([rawBytes.buffer.slice(rawBytes.byteOffset, rawBytes.byteOffset + rawBytes.byteLength) as ArrayBuffer], { type: mime });
    form.append('file', blob, 'speech.webm');
    form.append('model', 'whisper-1');
    if (input.lang) form.append('language', input.lang.split('-')[0]);
    const res = await fetch(`${baseUrl || 'https://api.openai.com/v1'}/audio/transcriptions`, {
      method: 'POST',
      signal: controller.signal,
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    });
    if (!res.ok) return { available: false, text: '', provider: caps.stt.provider };
    const data = (await res.json()) as { text?: string };
    return { available: true, text: String(data.text || '').trim(), provider: caps.stt.provider };
  } catch {
    return { available: false, text: '', provider: caps.stt.provider };
  } finally {
    clearTimeout(timer);
  }
}

export function extractJsonObject(raw: string): Record<string, unknown> | null {
  const clean = String(raw || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!clean) return null;
  try {
    const parsed = JSON.parse(clean);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    const a = clean.indexOf('{');
    const b = clean.lastIndexOf('}');
    if (a !== -1 && b > a) {
      try {
        const parsed = JSON.parse(clean.slice(a, b + 1));
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
      } catch {
        return null;
      }
    }
    return null;
  }
}
