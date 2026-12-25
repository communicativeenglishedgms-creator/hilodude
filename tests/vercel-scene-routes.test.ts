import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import vercelHandler from '../api/[...path].ts';

interface MockResponseData {
  statusCode: number;
  headers: Record<string, string | string[]>;
  bodyText: string;
}

function createMockReq(opts: {
  method: string;
  url: string;
  body?: unknown;
  headers?: Record<string, string>;
  query?: Record<string, string | string[]>;
}): VercelRequest {
  return {
    method: opts.method,
    url: opts.url,
    body: opts.body,
    query: opts.query || {},
    headers: {
      host: 'hilo-dude.vercel.app',
      'x-forwarded-proto': 'https',
      ...(opts.body !== undefined ? { 'content-type': 'application/json' } : {}),
      ...(opts.headers || {}),
    },
    socket: { remoteAddress: '127.0.0.1' },
  } as unknown as VercelRequest;
}

function createMockRes(): { res: VercelResponse; data: MockResponseData } {
  const data: MockResponseData = {
    statusCode: 200,
    headers: {},
    bodyText: '',
  };
  const res = {
    get statusCode() {
      return data.statusCode;
    },
    set statusCode(code: number) {
      data.statusCode = code;
    },
    status(code: number) {
      data.statusCode = code;
      return res;
    },
    setHeader(name: string, value: string | string[]) {
      data.headers[name.toLowerCase()] = value;
      return res;
    },
    getHeader(name: string) {
      return data.headers[name.toLowerCase()];
    },
    end(chunk?: unknown) {
      if (chunk !== undefined) {
        data.bodyText += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk);
      }
      return res;
    },
    send(chunk?: unknown) {
      if (chunk !== undefined) {
        data.bodyText += typeof chunk === 'string' ? chunk : JSON.stringify(chunk);
      }
      return res;
    },
  } as unknown as VercelResponse;
  return { res, data };
}

async function callVercel(opts: {
  method: string;
  url: string;
  body?: unknown;
  cookie?: string;
  query?: Record<string, string | string[]>;
}) {
  const req = createMockReq({
    method: opts.method,
    url: opts.url,
    body: opts.body,
    query: opts.query,
    headers: opts.cookie ? { cookie: opts.cookie } : undefined,
  });
  const { res, data } = createMockRes();
  await vercelHandler(req, res);
  let json: Record<string, unknown> | null = null;
  try {
    json = JSON.parse(data.bodyText) as Record<string, unknown>;
  } catch {
    json = null;
  }
  return { status: data.statusCode, headers: data.headers, text: data.bodyText, json };
}

function assertNotRouteNotFound(label: string, res: { status: number; json: Record<string, unknown> | null; text: string }) {
  const err = String(res.json?.error || '');
  assert.ok(
    !(res.status === 404 && err === 'Route not found'),
    `${label} returned 404 "Route not found": ${res.text}`
  );
}

async function main() {
  const tmpDb = path.join(os.tmpdir(), `hilodude-vercel-routes-${process.pid}-${Date.now()}.db`);
  const prevUrl = process.env.TURSO_DATABASE_URL;
  const prevToken = process.env.TURSO_AUTH_TOKEN;
  const prevSecret = process.env.AUTH_SECRET;
  const prevPass = process.env.ADMIN_PASSCODE;

  process.env.TURSO_DATABASE_URL = `file:${tmpDb}`;
  process.env.TURSO_AUTH_TOKEN = '';
  process.env.AUTH_SECRET = 'test-secret-for-vercel-scene-routes-only';
  process.env.ADMIN_PASSCODE = 'test-admin-pass-123';

  try {
    // 1. Login as admin via Vercel handler to get a real signed session cookie
    const login = await callVercel({
      method: 'POST',
      url: '/api/auth/admin',
      body: { passcode: 'test-admin-pass-123' },
    });
    assert.equal(login.status, 200, `Admin login failed: ${login.text}`);
    const setCookie = login.headers['set-cookie'];
    const cookieHeader = Array.isArray(setCookie)
      ? setCookie.map((c) => c.split(';')[0]).join('; ')
      : String(setCookie || '').split(';')[0];
    assert.ok(cookieHeader.includes('hilodude_session='), 'Expected session cookie from /api/auth/admin');

    // 2. Negative control: unknown route MUST still return 404 "Route not found"
    const unknown = await callVercel({ method: 'GET', url: '/api/admin/definitely-unknown-route', cookie: cookieHeader });
    assert.equal(unknown.status, 404);
    assert.equal(unknown.json?.error, 'Route not found');

    // 3. Unauthenticated scene calls MUST return 401, never 404 "Route not found"
    for (const [method, url] of [
      ['GET', '/api/admin/scene-levels'],
      ['GET', '/api/admin/scene-levels/flags'],
      ['POST', '/api/admin/scene-levels/test-all'],
      ['POST', '/api/admin/scene-levels/upload-transcripts'],
      ['GET', '/api/scene-typing/levels'],
      ['GET', '/api/scene-typing/progress'],
      ['POST', '/api/scene-typing/flag-line'],
    ] as const) {
      const r = await callVercel({ method, url });
      assertNotRouteNotFound(`UNAUTH ${method} ${url}`, r);
      assert.equal(r.status, 401, `Expected 401 for unauthenticated ${method} ${url}, got ${r.status}`);
    }

    // 4. Authenticated ADMIN scene routes through Vercel handler
    const createdId = 'vercel-test-scene';
    const adminChecks: Array<{ label: string; method: string; url: string; body?: unknown; expectStatus?: number }> = [
      { label: 'list admin scene-levels', method: 'GET', url: '/api/admin/scene-levels', expectStatus: 200 },
      { label: 'list admin scene-genres', method: 'GET', url: '/api/admin/scene-genres', expectStatus: 200 },
      { label: 'add admin scene-genre', method: 'POST', url: '/api/admin/scene-genres', body: { name: 'Sci-Fi' }, expectStatus: 200 },
      {
        label: 'create scene-level',
        method: 'POST',
        url: '/api/admin/scene-levels',
        body: { id: createdId, title: 'Vercel Route Test Scene', provider: 'speech', lines: [] },
        expectStatus: 200,
      },
      {
        label: 'edit scene-level',
        method: 'POST',
        url: '/api/admin/scene-levels',
        body: { id: createdId, title: 'Vercel Route Test Scene Edited', provider: 'speech', lines: [] },
        expectStatus: 200,
      },
      {
        label: 'reorder scene-levels',
        method: 'POST',
        url: '/api/admin/scene-levels/reorder',
        body: { orderedIds: [createdId] },
        expectStatus: 200,
      },
      {
        label: 'check-embed',
        method: 'POST',
        url: '/api/admin/scene-levels/check-embed',
        body: { url: 'invalid-url' },
      },
      {
        label: 'upload-transcripts',
        method: 'POST',
        url: '/api/admin/scene-levels/upload-transcripts',
        body: { files: [{ fileName: 'unmatched_test.txt', content: '0:01 Hello world.' }] },
        expectStatus: 200,
      },
      {
        label: 'list scene flags',
        method: 'GET',
        url: '/api/admin/scene-levels/flags',
        expectStatus: 200,
      },
      {
        label: 'resolve scene flag',
        method: 'POST',
        url: '/api/admin/scene-levels/flags/nonexistent-flag/resolve',
        body: {},
        expectStatus: 200,
      },
      {
        label: 'replace-link',
        method: 'POST',
        url: `/api/admin/scene-levels/${createdId}/replace-link`,
        body: { url: 'not-a-valid-youtube-url' },
      },
      {
        label: 'publish',
        method: 'POST',
        url: `/api/admin/scene-levels/${createdId}/publish`,
        body: { published: false },
        expectStatus: 200,
      },
      {
        label: 'import-subtitles',
        method: 'POST',
        url: `/api/admin/scene-levels/${createdId}/import-subtitles`,
        body: { content: '1\n00:00:01,000 --> 00:00:03,000\nHello world.' },
        expectStatus: 200,
      },
      {
        label: 'test-all',
        method: 'POST',
        url: '/api/admin/scene-levels/test-all',
        body: {},
        expectStatus: 200,
      },
    ];

    for (const c of adminChecks) {
      const r = await callVercel({ method: c.method, url: c.url, body: c.body, cookie: cookieHeader });
      assertNotRouteNotFound(`ADMIN ${c.label} (${c.method} ${c.url})`, r);
      if (c.expectStatus !== undefined) {
        assert.equal(r.status, c.expectStatus, `ADMIN ${c.label} expected ${c.expectStatus}, got ${r.status}: ${r.text}`);
      }
    }

    // 5. Student scene routes through Vercel handler (all must match, none return "Route not found")
    const studentChecks: Array<{ label: string; method: string; url: string; body?: unknown; expectStatus?: number }> = [
      { label: 'student list levels', method: 'GET', url: '/api/scene-typing/levels', expectStatus: 200 },
      { label: 'student get level', method: 'GET', url: `/api/scene-typing/levels/${createdId}`, expectStatus: 200 },
      { label: 'student get progress', method: 'GET', url: '/api/scene-typing/progress', expectStatus: 200 },
      {
        label: 'student save progress',
        method: 'PUT',
        url: `/api/scene-typing/progress/${createdId}`,
        body: { lastLineIndex: 0, resumeDraftJson: '{}' },
        expectStatus: 200,
      },
      {
        label: 'student flag line',
        method: 'POST',
        url: '/api/scene-typing/flag-line',
        body: { levelId: createdId, lineId: 'sl-1', lineIndex: 0, lineText: 'Hello world.', flaggedSec: 1.5 },
        expectStatus: 200,
      },
      {
        label: 'student save attempt',
        method: 'POST',
        url: '/api/scene-typing/attempt',
        body: {
          levelId: createdId,
          mode: 'easy',
          accuracy: 90,
          wpm: 25,
          score: 100,
          maxCombo: 4,
          hintsUsed: 0,
          skippedCount: 0,
          totalChars: 20,
          wrongChars: 2,
          missedWords: [],
          durationSec: 15,
        },
        expectStatus: 200,
      },
    ];

    for (const c of studentChecks) {
      const r = await callVercel({ method: c.method, url: c.url, body: c.body, cookie: cookieHeader });
      assertNotRouteNotFound(`STUDENT ${c.label} (${c.method} ${c.url})`, r);
      if (c.expectStatus !== undefined) {
        assert.equal(r.status, c.expectStatus, `STUDENT ${c.label} expected ${c.expectStatus}, got ${r.status}: ${r.text}`);
      }
    }

    // 6. Verify Vercel literal catch-all rewrite resolves nested paths via req.query.path
    const rewrittenFlags = await callVercel({
      method: 'GET',
      url: '/api/[...path]',
      query: { path: ['admin', 'scene-levels', 'flags'] },
      cookie: cookieHeader,
    });
    assertNotRouteNotFound('REWRITTEN GET /api/admin/scene-levels/flags', rewrittenFlags);
    assert.equal(rewrittenFlags.status, 200, `Expected 200 on rewritten flags route, got ${rewrittenFlags.status}: ${rewrittenFlags.text}`);

    // 7. Delete test scene level at the end
    const del = await callVercel({
      method: 'DELETE',
      url: `/api/admin/scene-levels/${createdId}`,
      cookie: cookieHeader,
    });
    assertNotRouteNotFound(`ADMIN delete (${createdId})`, del);
    assert.equal(del.status, 200, `Delete failed: ${del.text}`);

    console.log(
      `PASS: All ${adminChecks.length + 1} admin scene routes, ${studentChecks.length} student scene routes, unauth 401 checks, and rewritten Vercel nested path verified without 404 "Route not found".`
    );
  } finally {
    process.env.TURSO_DATABASE_URL = prevUrl;
    process.env.TURSO_AUTH_TOKEN = prevToken;
    process.env.AUTH_SECRET = prevSecret;
    process.env.ADMIN_PASSCODE = prevPass;
    for (const suffix of ['', '-wal', '-shm']) {
      const f = `${tmpDb}${suffix}`;
      if (fs.existsSync(f)) fs.unlinkSync(f);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
