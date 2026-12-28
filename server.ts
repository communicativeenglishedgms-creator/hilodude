import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { handleApiRequest } from './server/apiHandler.ts';
import { getLibsqlDb } from './server/libsqlAdapter.ts';
import type { ApiEnv } from './server/dbTypes.ts';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Ensure local data directory exists for file-based libSQL dev DB
const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const TURSO_DATABASE_URL = process.env.TURSO_DATABASE_URL || 'file:./data/dev.db';
const TURSO_AUTH_TOKEN = process.env.TURSO_AUTH_TOKEN || '';
const AUTH_SECRET = process.env.AUTH_SECRET || crypto.randomBytes(32).toString('hex');
const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || '';

const serverEnv: ApiEnv = {
  DB: undefined,
  TURSO_DATABASE_URL,
  TURSO_AUTH_TOKEN: TURSO_AUTH_TOKEN || 'local-file-mode',
  AUTH_SECRET,
  ADMIN_PASSCODE,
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

function expressToWebRequest(req: Request): globalThis.Request {
  const proto = String(req.headers['x-forwarded-proto'] || (req.secure ? 'https' : 'http'));
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`);
  const url = `${proto}://${host}${req.originalUrl}`;

  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (v === undefined) continue;
    if (Array.isArray(v)) {
      for (const item of v) headers.append(k, item);
    } else {
      headers.set(k, v);
    }
  }

  const method = req.method;
  const body =
    method !== 'GET' && method !== 'HEAD' && req.body !== undefined && req.body !== null
      ? typeof req.body === 'string'
        ? req.body
        : JSON.stringify(req.body)
      : undefined;

  return new Request(url, { method, headers, body });
}

async function createServer() {
  try {
    serverEnv.DB = await getLibsqlDb(TURSO_DATABASE_URL, TURSO_AUTH_TOKEN);
  } catch (dbErr) {
    console.error('[HILODUDE][db] Local libSQL init failed:', dbErr instanceof Error ? dbErr.message : dbErr);
  }

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));

  // Forward all /api/* requests through the exact same shared handler as Vercel & Cloudflare
  app.all('/api/*', async (req: Request, res: Response) => {
    try {
      if (!serverEnv.DB) {
        serverEnv.DB = await getLibsqlDb(TURSO_DATABASE_URL, TURSO_AUTH_TOKEN);
      }
      const webReq = expressToWebRequest(req);
      const webRes = await handleApiRequest(webReq, serverEnv, {
        platform: 'local',
        ip: req.ip,
      });

      res.status(webRes.status);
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
        const arrBuf = await webRes.arrayBuffer();
        res.send(Buffer.from(arrBuf));
      } else {
        const text = await webRes.text();
        res.send(text);
      }
    } catch (err) {
      console.error('[HILODUDE Local Server Error]', err);
      res.status(500).json({ error: 'SERVER_ERROR', message: "Can't reach the server, retrying..." });
    }
  });

  const server = http.createServer(app);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('/', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    app.get('*', (_req, res) => {
      const notFound = path.join(distPath, '404.html');
      if (fs.existsSync(notFound)) {
        res.status(404).sendFile(notFound);
      } else {
        res.status(404).send('Not Found');
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`HILODUDE running on http://localhost:${PORT} (DB: ${TURSO_DATABASE_URL})`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
