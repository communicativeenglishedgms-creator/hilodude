// Vercel Serverless Catch-All Function: /api/[...path].ts
// Uses lazy @libsql/client (Turso) + shared Web-standard API handler (zero Cloudflare-only code).
// Stays within Vercel free Hobby plan 10s execution limit.

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handleApiRequest } from '../server/apiHandler.js';
import { getLibsqlDb } from '../server/libsqlAdapter.js';
import type { ApiEnv, DbClient } from '../server/dbTypes.js';

export const config = {
  maxDuration: 10,
};

function safeErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : 'Unexpected server error';
  // Strip any accidental connection strings or bearer tokens from error output
  const redacted = raw
    .replace(/libsql:\/\/[^\s'"]+/gi, 'libsql://[redacted]')
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [redacted]')
    .replace(/eyJ[A-Za-z0-9._-]{10,}/g, '[redacted-token]');
  return redacted.slice(0, 180) || 'Unexpected server error';
}

function sendJsonError(res: VercelResponse, status: number, payload: { ok: false; error: string; stage: string }): void {
  const body = JSON.stringify(payload);
  try {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    if (typeof res.send === 'function') {
      res.send(body);
    } else if (typeof res.end === 'function') {
      res.end(body);
    }
  } catch (sendErr) {
    console.error('[HILODUDE][response] Failed to write error JSON:', safeErrorMessage(sendErr));
  }
}

function buildWebRequest(req: VercelRequest): Request {
  const protoHeader = req.headers?.['x-forwarded-proto'];
  const proto = (Array.isArray(protoHeader) ? protoHeader[0] : protoHeader) || 'https';
  const hostHeader = req.headers?.['x-forwarded-host'] || req.headers?.host;
  const host = (Array.isArray(hostHeader) ? hostHeader[0] : hostHeader) || 'hilodude.vercel.app';
  const pathPart = req.url || '/api';
  const url = pathPart.startsWith('http://') || pathPart.startsWith('https://')
    ? pathPart
    : `${proto}://${host}${pathPart.startsWith('/') ? '' : '/'}${pathPart}`;

  const headers = new Headers();
  if (req.headers) {
    for (const [k, v] of Object.entries(req.headers)) {
      if (v === undefined) continue;
      if (Array.isArray(v)) {
        for (const item of v) headers.append(k, item);
      } else {
        headers.set(k, v);
      }
    }
  }

  const method = req.method || 'GET';
  let body: string | undefined;
  if (method !== 'GET' && method !== 'HEAD' && req.body !== undefined && req.body !== null) {
    body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
  }

  return new Request(url, { method, headers, body });
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  let stage = 'env';
  try {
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
      GEMINI_API_KEY: process.env.GEMINI_API_KEY,
      AUTH_SECRET: process.env.AUTH_SECRET,
      ADMIN_PASSCODE: process.env.ADMIN_PASSCODE,
      TEXT_MODEL: process.env.TEXT_MODEL,
      FAST_MODEL: process.env.FAST_MODEL,
    };

    stage = 'request';
    const ipHeader = req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress;
    const ip = (Array.isArray(ipHeader) ? ipHeader[0] : ipHeader)?.split(',')[0]?.trim();
    const webReq = buildWebRequest(req);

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

    const text = await webRes.text();
    if (typeof res.send === 'function') {
      res.send(text);
    } else {
      res.end(text);
    }
  } catch (err) {
    const message = safeErrorMessage(err);
    console.error(`[HILODUDE][${stage}] Uncaught function error:`, message);
    sendJsonError(res, 500, { ok: false, error: message, stage });
  }
}
