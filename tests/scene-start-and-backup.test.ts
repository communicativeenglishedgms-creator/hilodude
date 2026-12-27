import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@libsql/client';
import { handleApiRequest } from '../server/apiHandler.ts';
import type { ApiEnv, DbClient } from '../server/dbTypes.ts';
import { ensureSchema } from '../server/dbTypes.ts';
import { isLikelyFanUpload, isSceneRestrictedForUserLevel } from '../server/sceneTypingHelpers.ts';

function readRel(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
}

function makeDbClient(url: string): DbClient {
  const client = createClient({ url });
  return {
    prepare(query: string) {
      let bound: unknown[] = [];
      return {
        bind(...values: unknown[]) {
          bound = values;
          return this;
        },
        async first<T = Record<string, unknown>>() {
          const rs = await client.execute({ sql: query, args: bound as never[] });
          return (rs.rows[0] as unknown as T) ?? null;
        },
        async all<T = Record<string, unknown>>() {
          const rs = await client.execute({ sql: query, args: bound as never[] });
          return { results: rs.rows as unknown as T[] };
        },
        async run() {
          await client.execute({ sql: query, args: bound as never[] });
          return { success: true };
        },
      };
    },
  };
}

async function run() {
  // 1. Redeploy survival & empty-DB-only seeding + export backup + timingOffsetSec + unpublish-flagged
  const tmpDbPath = `/tmp/hilo-scene-backup-test-${Date.now()}.db`;
  const db1 = makeDbClient(`file:${tmpDbPath}`);
  await ensureSchema(db1);

  const env1: ApiEnv = {
    DB: db1,
    AUTH_SECRET: 'test-secret-key-for-scene-backup-123456',
    ADMIN_PASSCODE: 'test-admin-pass',
  };

  // Sign in as admin
  const loginRes = await handleApiRequest(
    new Request('https://hilo.local/api/auth/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: 'test-admin-pass' }),
    }),
    env1,
    { platform: 'vercel' }
  );
  assert.equal(loginRes.status, 200, 'Admin login must succeed');
  const setCookie = loginRes.headers.get('set-cookie') || '';
  const cookie = setCookie.split(';')[0];

  // Initial list seeds ONLY because DB was empty
  const list1Res = await handleApiRequest(
    new Request('https://hilo.local/api/admin/scene-levels', {
      headers: { Cookie: cookie },
    }),
    env1,
    { platform: 'vercel' }
  );
  assert.equal(list1Res.status, 200);
  assert.ok(
    (list1Res.headers.get('cache-control') || '').includes('no-store'),
    'GET /api/admin/scene-levels must send Cache-Control: no-store'
  );
  const list1 = (await list1Res.json()) as { levels: Array<{ id: string; title: string }>; version?: string };
  assert.ok(list1.levels.length >= 12, 'Empty DB should seed default scenes');
  assert.ok(Boolean(list1.version), 'Levels response must include data version');

  // Edit a scene with custom title, lines, timingOffsetSec, and publish it
  const saveRes = await handleApiRequest(
    new Request('https://hilo.local/api/admin/scene-levels', {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: 'scene-slot-01',
        title: 'Toy Story (Custom Edited)',
        youtubeVideoId: 'KcK_RuuEwkg',
        embedStatus: 'ok',
        clipStart: 0,
        clipEnd: 60,
        timingOffsetSec: 0.4,
        published: true,
        lines: [
          { id: 'ln-1', startSec: 0, endSec: 5, speaker: 'Woody', text: 'Custom saved dialogue line one.' },
          { id: 'ln-2', startSec: 5, endSec: 12, speaker: 'Buzz', text: 'Custom saved dialogue line two.' },
        ],
      }),
    }),
    env1,
    { platform: 'vercel' }
  );
  assert.equal(saveRes.status, 200, 'Saving edited scene must succeed');
  const savedPayload = (await saveRes.json()) as { level: { title: string; published: boolean; timingOffsetSec?: number; lines: unknown[] } };
  assert.equal(savedPayload.level.title, 'Toy Story (Custom Edited)');
  assert.equal(savedPayload.level.published, true);
  assert.equal(savedPayload.level.timingOffsetSec, 0.4);
  assert.equal(savedPayload.level.lines.length, 2);

  // Simulate redeploy with a brand-new DbClient instance (clears WeakSet seededSceneDbs!)
  const db2 = makeDbClient(`file:${tmpDbPath}`);
  await ensureSchema(db2);
  const env2: ApiEnv = {
    DB: db2,
    AUTH_SECRET: 'test-secret-key-for-scene-backup-123456',
    ADMIN_PASSCODE: 'test-admin-pass',
  };

  // Insert a legacy marker row and confirm redeploy does NOT run unconditional DELETEs or overwrite edits
  const afterRedeployRes = await handleApiRequest(
    new Request('https://hilo.local/api/admin/scene-levels', {
      headers: { Cookie: cookie },
    }),
    env2,
    { platform: 'vercel' }
  );
  assert.equal(afterRedeployRes.status, 200);
  const afterRedeploy = (await afterRedeployRes.json()) as {
    levels: Array<{ id: string; title: string; published: boolean; timingOffsetSec?: number; lines: Array<{ text: string }> }>;
  };
  const edited = afterRedeploy.levels.find((l) => l.id === 'scene-slot-01');
  assert.ok(edited, 'Edited scene must still exist after redeploy');
  assert.equal(edited.title, 'Toy Story (Custom Edited)', 'Redeploy must NEVER overwrite edited scene title');
  assert.equal(edited.published, true, 'Redeploy must preserve published state');
  assert.equal(edited.timingOffsetSec, 0.4, 'Redeploy must preserve timingOffsetSec');
  assert.equal(edited.lines.length, 2, 'Redeploy must preserve uploaded lines');
  assert.equal(edited.lines[0].text, 'Custom saved dialogue line one.');

  // Verify Export Backup JSON endpoint returns full snapshot
  const exportRes = await handleApiRequest(
    new Request('https://hilo.local/api/admin/scene-levels/export', {
      headers: { Cookie: cookie },
    }),
    env2,
    { platform: 'vercel' }
  );
  assert.equal(exportRes.status, 200, 'Export backup endpoint must return 200');
  const exportJson = (await exportRes.json()) as { ok: boolean; levels: unknown[]; storage: string };
  assert.equal(exportJson.ok, true);
  assert.ok(exportJson.levels.length >= 12);
  assert.ok(exportJson.storage.includes('Turso'));

  // Verify unpublish-flagged endpoint unpublishes possible fan uploads
  await db2.prepare("UPDATE scene_levels SET published = 1, status = 'ready' WHERE id = 'scene-slot-03'").run();
  const unpubRes = await handleApiRequest(
    new Request('https://hilo.local/api/admin/scene-levels/unpublish-flagged', {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: '{}',
    }),
    env2,
    { platform: 'vercel' }
  );
  assert.equal(unpubRes.status, 200);
  const unpubJson = (await unpubRes.json()) as { unpublishedCount: number; unpublishedIds: string[] };
  assert.ok(unpubJson.unpublishedIds.includes('scene-slot-03'), 'Fan-upload flagged scene must be unpublished');

  // Verify helpers: fan upload detector + under-16 gating
  assert.equal(isLikelyFanUpload({ tags: ['fan-upload-check'], embedNote: '' }), true);
  assert.equal(isLikelyFanUpload({ tags: [], embedNote: 'oEmbed HTTP 200 (possible fan upload)' }), true);
  assert.equal(isLikelyFanUpload({ tags: ['Animation'], embedNote: 'Paramount Movies' }), false);
  assert.equal(isSceneRestrictedForUserLevel({ ageRating: '16+', genre: 'Crime thriller', genres: [] }, 'school'), true);
  assert.equal(isSceneRestrictedForUserLevel({ ageRating: '16+', genre: 'Crime thriller', genres: [] }, 'junior'), true);
  assert.equal(isSceneRestrictedForUserLevel({ ageRating: '16+', genre: 'Crime thriller', genres: [] }, 'under16'), true);
  assert.equal(isSceneRestrictedForUserLevel({ ageRating: 'all', genre: 'Horror', genres: ['Horror'] }, 'school'), true);
  assert.equal(isSceneRestrictedForUserLevel({ ageRating: '16+', genre: 'Crime thriller', genres: [] }, 'college'), false);

  // 2. Static Start-button regression checks (unmount bug fix, no preset flash, URL restore, Retry)
  const appSrc = readRel('src/App.tsx');
  assert.ok(
    !appSrc.includes("route === 'scene-typing' && scenePlayerOpen"),
    'App.tsx must NOT unmount SceneTypingPage by switching branches on scenePlayerOpen'
  );
  const shellSrc = readRel('src/components/Layout/AppShell.tsx');
  assert.ok(
    shellSrc.includes('const hideChrome = route === \'scene-typing\' && scenePlayerOpen;') &&
      !shellSrc.includes("if (route === 'scene-typing' && scenePlayerOpen)"),
    'AppShell must hide chrome via CSS class without switching JSX trees or unmounting children'
  );
  const pageSrc = readRel('src/pages/SceneTypingPage.tsx');
  assert.ok(!pageSrc.includes('useState<SceneLevel[]>(SEED_SCENE_LEVELS)'), 'SceneTypingPage must NOT flash SEED_SCENE_LEVELS');
  assert.ok(pageSrc.includes("url.searchParams.set('scene'"), 'SceneTypingPage must persist ?scene= for refresh');
  assert.ok(pageSrc.includes('Retry'), 'SceneTypingPage must show Retry button on load failure');

  // 3. Fish Audio server diagnostics never log the API key
  const aiAdapterSrc = readRel('server/aiAdapter.ts');
  assert.ok(aiAdapterSrc.includes("console.info('[fish-tts]'"), 'aiAdapter must log Fish Audio status');
  assert.ok(!/console\.(log|warn|error)\([^)]*(?<!Boolean\()fishKey/.test(aiAdapterSrc), 'Must NEVER log raw fishKey');

  // Clean up temp test DB
  try {
    fs.unlinkSync(tmpDbPath);
  } catch {
    // ignore
  }

  console.log('ALL SCENE START, BACKUP, REDEPLOY SURVIVAL & SAFETY ASSERTIONS PASSED!');
}

void run();
