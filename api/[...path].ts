// Vercel Serverless Catch-All Function: /api/[...path].ts
// Uses lazy @libsql/client (Turso) + shared Web-standard API handler (zero Cloudflare-only code).
// Stays within Vercel free Hobby plan 10s execution limit.

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handleApiRequest } from '../server/apiHandler.js';
import { getLibsqlDb } from '../server/libsqlAdapter.js';
import type { ApiEnv, DbClient } from '../server/dbTypes.js';

export const config = {
  maxDuration: 30,
};

function safeErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : 'Unexpected server error';
  // Strip any accidental connection strings, tokens, or auth headers from error output
  const redacted = raw
    .replace(/libsql:\/\/[^\s'"]+/gi, 'libsql://[redacted]')
    .replace(/https?:\/\/[^\s'"]*turso[^\s'"]*/gi, 'https://[redacted-db]')
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [redacted]')
    .replace(/eyJ[A-Za-z0-9._-]{10,}/g, '[redacted-token]');
  return redacted.slice(0, 180) || 'Unexpected server error';
}

function sendJsonError(
  res: VercelResponse,
  status: number,
  payload: { ok: false; error: string; message: string; stage: string }
): void {
  const body = JSON.stringify(payload);
  try {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (typeof res.end === 'function') {
      res.end(body);
    } else if (typeof res.send === 'function') {
      res.send(body);
    }
  } catch (sendErr) {
    console.error('[HILODUDE][response] Failed to write error JSON:', safeErrorMessage(sendErr));
  }
}

async function readRawBody(req: VercelRequest): Promise<string | undefined> {
  const method = (req.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD') return undefined;

  // Case 1: Vercel already parsed or buffered req.body
  const parsed = req.body as unknown;
  if (typeof parsed === 'string') return parsed;
  if (typeof Buffer !== 'undefined' && Buffer.isBuffer(parsed)) {
    return parsed.toString('utf8');
  }
  if (parsed instanceof Uint8Array) {
    return new TextDecoder().decode(parsed);
  }
  if (parsed !== undefined && parsed !== null) {
    return JSON.stringify(parsed);
  }

  // Case 2: Stream not yet consumed by Vercel — read raw chunks safely with timeout
  const stream = req as unknown as {
    readableEnded?: boolean;
    destroyed?: boolean;
    on?: (event: string, listener: (...args: unknown[]) => void) => void;
    removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
    [Symbol.asyncIterator]?: () => AsyncIterator<unknown>;
  };
  if (stream.readableEnded || stream.destroyed || typeof stream.on !== 'function') {
    return undefined;
  }

  return await new Promise<string | undefined>((resolve, reject) => {
    const chunks: Uint8Array[] = [];
    let settled = false;
    const decoder = new TextDecoder();

    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      stream.removeListener?.('data', onData);
      stream.removeListener?.('end', onEnd);
      stream.removeListener?.('error', onErr);
      fn();
    };

    const timer = setTimeout(() => {
      finish(() => reject(new Error('Request body read timed out')));
    }, 3000);

    const onData = (chunk: unknown) => {
      if (typeof chunk === 'string') {
        chunks.push(new TextEncoder().encode(chunk));
      } else if (typeof Buffer !== 'undefined' && Buffer.isBuffer(chunk)) {
        chunks.push(new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength));
      } else if (chunk instanceof Uint8Array) {
        chunks.push(chunk);
      }
    };

    const onEnd = () => {
      finish(() => {
        if (chunks.length === 0) return resolve(undefined);
        let total = 0;
        for (const c of chunks) total += c.byteLength;
        const merged = new Uint8Array(total);
        let offset = 0;
        for (const c of chunks) {
          merged.set(c, offset);
          offset += c.byteLength;
        }
        resolve(decoder.decode(merged));
      });
    };

    const onErr = (err: unknown) => {
      finish(() => reject(err instanceof Error ? err : new Error('Failed to read request body')));
    };

    stream.on!('data', onData);
    stream.on!('end', onEnd);
    stream.on!('error', onErr);
  });
}

function resolveRequestUrl(req: VercelRequest): string {
  const protoHeader = req.headers?.['x-forwarded-proto'];
  const rawProto = (Array.isArray(protoHeader) ? protoHeader[0] : protoHeader) || 'https';
  const proto = rawProto.split(',')[0].trim() || 'https';

  const hostHeader = req.headers?.['x-forwarded-host'] || req.headers?.host;
  const rawHost = (Array.isArray(hostHeader) ? hostHeader[0] : hostHeader) || 'hilodude.vercel.app';
  const host = rawHost.split(',')[0].trim() || 'hilodude.vercel.app';
  const origin = `${proto}://${host}`;

  const rawPath = req.url || '/api';
  const parsed = new URL(
    rawPath.startsWith('http://') || rawPath.startsWith('https://')
      ? rawPath
      : `${origin}${rawPath.startsWith('/') ? '' : '/'}${rawPath}`
  );

  // Use req.url pathname directly unless Vercel's rewrite replaced it with the literal bracket filename
  const isLiteralCatchAll = /\/api\/(?:\[\.\.\.path\]|%5B\.\.\.path%5D)\/?$/i.test(parsed.pathname);
  let targetPathname = parsed.pathname;
  let targetSearch = parsed.search;

  if (isLiteralCatchAll) {
    const headerCandidates = [
      'x-original-url',
      'x-forwarded-uri',
      'x-invoke-path',
      'x-matched-path',
      'x-vercel-original-path',
    ];
    for (const h of headerCandidates) {
      const val = req.headers?.[h];
      const str = (Array.isArray(val) ? val[0] : val)?.trim();
      if (!str || /\[(?:\.\.\.)?path\]|%5B(?:\.\.\.)?path%5D/i.test(str)) continue;
      const hdrUrl = new URL(str.startsWith('http') ? str : `${origin}${str.startsWith('/') ? '' : '/'}${str}`);
      targetPathname = hdrUrl.pathname;
      if (hdrUrl.search && !targetSearch) targetSearch = hdrUrl.search;
      break;
    }

    if (/\/api\/(?:\[\.\.\.path\]|%5B\.\.\.path%5D)\/?$/i.test(targetPathname)) {
      const qPath = req.query?.path;
      const parts = Array.isArray(qPath)
        ? qPath.flatMap((p) => String(p).split('/')).filter(Boolean)
        : typeof qPath === 'string'
          ? qPath.split('/').filter(Boolean)
          : [];
      if (parts.length > 0) {
        targetPathname = `/api/${parts.join('/')}`;
      }
    }
  }

  // Collapse duplicate slashes and trim trailing slashes (preserve query string & root /api)
  const cleanPath = targetPathname.replace(/\/{2,}/g, '/').replace(/\/+$/, '') || '/api';
  return `${origin}${cleanPath}${targetSearch}`;
}

function buildWebRequest(req: VercelRequest, rawBody: string | undefined): Request {
  const url = resolveRequestUrl(req);

  const headers = new Headers();
  // Strip hop/body-framing headers so undici computes the exact length for the rebuilt body
  const skipHeaders = new Set(['content-length', 'transfer-encoding', 'content-encoding', 'expect', 'connection']);
  if (req.headers) {
    for (const [k, v] of Object.entries(req.headers)) {
      if (v === undefined) continue;
      const lower = k.toLowerCase();
      if (skipHeaders.has(lower)) continue;
      if (Array.isArray(v)) {
        for (const item of v) headers.append(k, item);
      } else {
        headers.set(k, v);
      }
    }
  }

  const method = (req.method || 'GET').toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD' && rawBody !== undefined && rawBody.length > 0;
  if (hasBody && !headers.has('content-type')) {
    const trimmed = rawBody.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      headers.set('content-type', 'application/json');
    }
  }

  return new Request(url, {
    method,
    headers,
    body: hasBody ? rawBody : undefined,
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  let stage = 'request:body';
  try {
    // Read raw body BEFORE any async import/DB await so stream chunks are never dropped
    const rawBody = await readRawBody(req);

    stage = 'env';
    const dbUrl = (process.env.TURSO_DATABASE_URL || '').trim();
    const dbToken = (process.env.TURSO_AUTH_TOKEN || '').trim();
    const isLocalFile = dbUrl.startsWith('file:');
    const canConnectDb = Boolean(dbUrl && (isLocalFile || dbToken));

    stage = 'db';
    let db: DbClient | undefined;
    if (canConnectDb) {
      try {
        db = await getLibsqlDb(dbUrl, dbToken);
      } catch (dbErr) {
        console.error('[HILODUDE][db] Failed to initialize libSQL client:', safeErrorMessage(dbErr));
        db = undefined;
      }
    } else {
      console.error('[HILODUDE][env] Turso credentials incomplete; running without DB binding');
    }

    const env: ApiEnv = {
      DB: db,
      TURSO_DATABASE_URL: dbUrl || undefined,
      TURSO_AUTH_TOKEN: dbToken || undefined,
      AUTH_SECRET: process.env.AUTH_SECRET,
      ADMIN_PASSCODE: process.env.ADMIN_PASSCODE,
      GEMINI_API_KEY: process.env.GEMINI_API_KEY,
      GEMINI_MODEL: process.env.GEMINI_MODEL,
      AI_PROVIDER: process.env.AI_PROVIDER,
      AI_API_KEY: process.env.AI_API_KEY,
      AI_BASE_URL: process.env.AI_BASE_URL,
      AI_MODEL: process.env.AI_MODEL,
      TTS_PROVIDER: process.env.TTS_PROVIDER,
      TTS_API_KEY: process.env.TTS_API_KEY,
      TTS_BASE_URL: process.env.TTS_BASE_URL,
      TTS_REGION: process.env.TTS_REGION,
      FISH_AUDIO_API_KEY: process.env.FISH_AUDIO_API_KEY,
      FISH_AUDIO_MODEL: process.env.FISH_AUDIO_MODEL,
      FISH_VOICE_ANANYA: process.env.FISH_VOICE_ANANYA,
      FISH_VOICE_ROHAN: process.env.FISH_VOICE_ROHAN,
      FISH_VOICE_NANDHINI: process.env.FISH_VOICE_NANDHINI,
      FISH_VOICE_KARTHIK: process.env.FISH_VOICE_KARTHIK,
      FISH_VOICE_MEERA: process.env.FISH_VOICE_MEERA,
      FISH_VOICE_IMRAN: process.env.FISH_VOICE_IMRAN,
      FISH_VOICE_PRIYA: process.env.FISH_VOICE_PRIYA,
      FISH_VOICE_HARPREET: process.env.FISH_VOICE_HARPREET,
      FISH_VOICE_LAKSHMI: process.env.FISH_VOICE_LAKSHMI,
      FISH_VOICE_NPC_WARM: process.env.FISH_VOICE_NPC_WARM,
      FISH_VOICE_NPC_CRISP: process.env.FISH_VOICE_NPC_CRISP,
      FISH_VOICES: Object.fromEntries(
        Object.entries(process.env).filter(([k, v]) => k.startsWith('FISH_VOICE_') && typeof v === 'string' && v.trim().length > 0)
      ),
      STT_PROVIDER: process.env.STT_PROVIDER,
      STT_API_KEY: process.env.STT_API_KEY,
      STT_BASE_URL: process.env.STT_BASE_URL,
    };

    stage = 'request:build';
    const ipHeader = req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress;
    const ip = (Array.isArray(ipHeader) ? ipHeader[0] : ipHeader)?.split(',')[0]?.trim();
    const webReq = buildWebRequest(req, rawBody);

    stage = 'handler';
    const webRes = await handleApiRequest(webReq, env, { platform: 'vercel', ip });

    stage = 'response';
    res.statusCode = webRes.status;
    if (typeof res.status === 'function') {
      res.status(webRes.status);
    }

    // Forward Set-Cookie headers properly as an array (never collapse multiple cookies)
    const getSetCookie = (webRes.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
    const setCookies = typeof getSetCookie === 'function' ? getSetCookie.call(webRes.headers) : [];
    webRes.headers.forEach((value, key) => {
      if (key.toLowerCase() === 'set-cookie') return;
      res.setHeader(key, value);
    });
    if (setCookies.length > 0) {
      res.setHeader('Set-Cookie', setCookies);
    } else {
      const single = webRes.headers.get('set-cookie');
      if (single) res.setHeader('Set-Cookie', single);
    }

    const contentType = webRes.headers.get('content-type') || '';
    if (contentType.startsWith('audio/') || contentType.startsWith('application/octet-stream')) {
      if (webRes.body && typeof (webRes.body as ReadableStream<Uint8Array>).getReader === 'function' && typeof res.write === 'function') {
        const reader = webRes.body.getReader();
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value && value.byteLength > 0) {
              res.write(Buffer.from(value));
            }
          }
        } finally {
          reader.releaseLock();
        }
        res.end();
      } else {
        const arrBuf = await webRes.arrayBuffer();
        res.end(Buffer.from(arrBuf));
      }
    } else {
      const text = await webRes.text();
      if (typeof res.end === 'function') {
        res.end(text);
      } else if (typeof res.send === 'function') {
        res.send(text);
      }
    }
  } catch (err) {
    const message = safeErrorMessage(err);
    console.error(`[HILODUDE][${stage}] Uncaught function error:`, message);
    sendJsonError(res, 500, { ok: false, error: message, message, stage });
  }
}
