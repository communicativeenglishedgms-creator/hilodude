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
}

export type TtsFallbackReason = 'not_configured' | 'quota' | 'rate_limited' | 'error';

export interface TtsSynthesisResult {
  response: Response | null;
  reason?: TtsFallbackReason;
  message?: string;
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

export function resolveFishVoiceId(env: ApiEnv, characterId?: string, explicitVoiceId?: string): string {
  const key = String(characterId || explicitVoiceId || '').trim().toLowerCase();
  const map: Record<string, string | undefined> = {
    judge_female: env.FISH_VOICE_ANANYA,
    ananya: env.FISH_VOICE_ANANYA,
    judge_male: env.FISH_VOICE_ROHAN,
    rohan: env.FISH_VOICE_ROHAN,
    judge_imran: env.FISH_VOICE_ROHAN,
    judge_harpreet: env.FISH_VOICE_ROHAN,
    judge_prof: env.FISH_VOICE_NANDHINI,
    nandhini: env.FISH_VOICE_NANDHINI,
    judge_karthik: env.FISH_VOICE_KARTHIK,
    karthik: env.FISH_VOICE_KARTHIK,
    judge_meera: env.FISH_VOICE_NANDHINI,
    judge_lakshmi: env.FISH_VOICE_NANDHINI,
    npc_warm: env.FISH_VOICE_NPC_WARM || env.FISH_VOICE_ANANYA,
    npc_crisp: env.FISH_VOICE_NPC_CRISP || env.FISH_VOICE_ROHAN,
  };
  if (map[key]?.trim()) return map[key]!.trim();

  // Check optional per-NPC env var FISH_VOICE_<UPPERCASE_ID>
  if (key && env.FISH_VOICES) {
    const dynamicKey = `FISH_VOICE_${key.replace(/[^a-z0-9]/gi, '_').toUpperCase()}`;
    const dynamicVal = env.FISH_VOICES[dynamicKey];
    if (dynamicVal?.trim()) return dynamicVal.trim();
  }

  // Fallback to any configured voice ID (never a guessed hardcoded ID)
  return (
    env.FISH_VOICE_ANANYA?.trim() ||
    env.FISH_VOICE_NANDHINI?.trim() ||
    env.FISH_VOICE_ROHAN?.trim() ||
    env.FISH_VOICE_NPC_WARM?.trim() ||
    env.FISH_VOICE_NPC_CRISP?.trim() ||
    ''
  );
}

async function sha256CacheKey(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function synthesizeSpeechWithFallback(env: ApiEnv, input: TtsInput): Promise<TtsSynthesisResult> {
  const caps = getCapabilities(env);
  if (!caps.tts.enabled) {
    return {
      response: null,
      reason: 'not_configured',
      message: 'Natural voice is not set up yet — using captions and your browser voice backup.',
    };
  }
  const safeText = scrubPersonalInfoForTts(input.text, input.learnerName);
  if (!safeText) return { response: null, reason: 'error', message: 'Nothing to read aloud.' };

  const apiKey = String(env.TTS_API_KEY || '').trim();
  const baseUrl = String(env.TTS_BASE_URL || '').trim().replace(/\/+$/, '');
  const region = String(env.TTS_REGION || 'eastus').trim();
  const rate = Math.max(0.65, Math.min(1.4, Number(input.rate) || 1.0));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8500);

  try {
    if (caps.tts.provider === 'fish_audio') {
      const fishKey = String(env.FISH_AUDIO_API_KEY || '').trim();
      const fishModel = String(env.FISH_AUDIO_MODEL || '').trim();
      const referenceId = resolveFishVoiceId(env, input.characterId, input.voiceId);
      if (!fishKey || !fishModel || !referenceId) {
        console.warn('[fish-tts] Not configured:', {
          hasApiKey: Boolean(fishKey),
          hasModel: Boolean(fishModel),
          hasVoiceId: Boolean(referenceId),
          characterId: input.characterId || '',
        });
        return {
          response: null,
          reason: 'not_configured',
          message: 'Voice settings are waiting for your Fish Audio model ID and voice IDs — using browser voice backup.',
        };
      }

      // Cache repeated lines by (model, voice, normalized text) so repeated lines cost zero extra credits
      const cacheKey = await sha256CacheKey(`fish|${fishModel}|${referenceId}|${safeText.toLowerCase()}`);
      const cached = getCachedTts(cacheKey);
      if (cached) {
        return {
          response: new Response(cached.slice(0), {
            status: 200,
            headers: {
              'Content-Type': 'audio/mpeg',
              'Cache-Control': 'private, max-age=3600',
              'X-Voice-Mode': 'neural',
              'X-Voice-Provider': 'fish_audio',
              'X-TTS-Cache': 'HIT',
            },
          }),
        };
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
      if (!res.ok) {
        let bodySnippet = '';
        try {
          const raw = await res.text();
          // Scrub anything key-like and cap length
          bodySnippet = raw.replace(/Bearer\s+\S+/gi, 'Bearer [REDACTED]').slice(0, 220);
        } catch {
          bodySnippet = '';
        }
        console.warn('[fish-tts] Request failed:', {
          status: res.status,
          statusText: res.statusText,
          model: fishModel,
          characterId: input.characterId || '',
          voiceIdPrefix: referenceId.slice(0, 6),
          bodySnippet,
        });
      }
      if (res.status === 402) {
        return {
          response: null,
          reason: 'quota',
          message: 'Natural voice credits ran out for now. You can keep learning with captions, typing, and browser voice backup!',
        };
      }
      if (res.status === 429) {
        return {
          response: null,
          reason: 'rate_limited',
          message: 'Natural voice is busy right now. Using captions and browser voice backup for a moment.',
        };
      }
      if (!res.ok) {
        return {
          response: null,
          reason: 'error',
          message: `Natural voice returned HTTP ${res.status}. Switched to captions and browser voice backup.`,
        };
      }
      const buf = await res.arrayBuffer();
      setCachedTts(cacheKey, buf);
      return {
        response: new Response(buf.slice(0), {
          status: 200,
          headers: {
            'Content-Type': 'audio/mpeg',
            'Cache-Control': 'private, max-age=3600',
            'X-Voice-Mode': 'neural',
            'X-Voice-Provider': 'fish_audio',
            'X-TTS-Cache': 'MISS',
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
  } catch {
    return {
      response: null,
      reason: 'error',
      message: 'Natural voice could not connect right now. Using captions and browser voice backup.',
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
