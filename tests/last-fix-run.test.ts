import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import vercelHandler from '../api/[...path].ts';
import {
  normalizeCinemaMode,
  CINEMA_MODE_OPTIONS,
} from '../src/components/SceneTyping/CinemaTicketPoster.tsx';
import {
  getLevelLockInfo,
  sortSceneLevelsChain,
} from '../src/utils/sceneTypingLogic.ts';
import {
  isLevelUnlockedInChainServer,
  sortSceneLevelsChain as sortServerChain,
} from '../server/sceneTypingHelpers.ts';

interface MockResData {
  statusCode: number;
  headers: Record<string, string | string[]>;
  bodyText: string;
}

function makeReq(opts: {
  method: string;
  url: string;
  body?: unknown;
  cookie?: string;
}): VercelRequest {
  return {
    method: opts.method,
    url: opts.url,
    body: opts.body,
    query: {},
    headers: {
      host: 'hilo-dude.vercel.app',
      'x-forwarded-proto': 'https',
      ...(opts.body !== undefined ? { 'content-type': 'application/json' } : {}),
      ...(opts.cookie ? { cookie: opts.cookie } : {}),
    },
    socket: { remoteAddress: '127.0.0.1' },
  } as unknown as VercelRequest;
}

function makeRes(): { res: VercelResponse; data: MockResData } {
  const data: MockResData = { statusCode: 200, headers: {}, bodyText: '' };
  const res = {
    get statusCode() {
      return data.statusCode;
    },
    set statusCode(c: number) {
      data.statusCode = c;
    },
    status(c: number) {
      data.statusCode = c;
      return res;
    },
    setHeader(k: string, v: string | string[]) {
      data.headers[k.toLowerCase()] = v;
      return res;
    },
    getHeader(k: string) {
      return data.headers[k.toLowerCase()];
    },
    write(chunk: unknown) {
      data.bodyText += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk);
      return true;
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

async function callVercel(opts: { method: string; url: string; body?: unknown; cookie?: string }) {
  const req = makeReq(opts);
  const { res, data } = makeRes();
  await vercelHandler(req, res);
  let json: any = null;
  try {
    json = JSON.parse(data.bodyText);
  } catch {
    json = null;
  }
  const setCookie = data.headers['set-cookie'];
  const cookieHeader = Array.isArray(setCookie)
    ? setCookie.map((c) => c.split(';')[0]).join('; ')
    : typeof setCookie === 'string'
      ? setCookie.split(';')[0]
      : '';
  return { status: data.statusCode, headers: data.headers, body: data.bodyText, json, cookie: cookieHeader };
}

async function run() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hilo-last-fix-'));
  const dbPath = path.join(tmpDir, 'test.db');

  process.env.TURSO_DATABASE_URL = `file:${dbPath}`;
  process.env.TURSO_AUTH_TOKEN = '';
  process.env.AUTH_SECRET = 'test-auth-secret-last-fix-run-123456';
  process.env.ADMIN_PASSCODE = '998877';
  delete process.env.GEMINI_API_KEY;
  delete process.env.FISH_AUDIO_API_KEY;
  delete process.env.AI_API_KEY;

  try {
    // 1. Admin & student auth through Vercel handler
    const adminLogin = await callVercel({
      method: 'POST',
      url: '/api/auth/admin',
      body: { passcode: '998877' },
    });
    assert.equal(adminLogin.status, 200, 'Admin login must return 200');
    const adminCookie = adminLogin.cookie;
    assert.ok(adminCookie, 'Admin cookie must be set');

    const studentReg = await callVercel({
      method: 'POST',
      url: '/api/auth/continue',
      body: { username: 'TesterA', pin: '4321' },
    });
    assert.equal(studentReg.status, 200, `Student register must return 200, got ${studentReg.status}: ${studentReg.body}`);
    const studentCookie = studentReg.cookie;
    assert.ok(studentCookie, 'Student cookie must be set');

    // 2. interview-seen GET & POST (previously 404 Route not found!)
    const seenGet = await callVercel({
      method: 'GET',
      url: '/api/interview-seen?track=college',
      cookie: studentCookie,
    });
    assert.equal(seenGet.status, 200, `GET /api/interview-seen must return 200, got ${seenGet.status}: ${seenGet.body}`);
    assert.ok(Array.isArray(seenGet.json?.items), 'interview-seen GET must return items array');

    const seenPost = await callVercel({
      method: 'POST',
      url: '/api/interview-seen',
      cookie: studentCookie,
      body: { track: 'college', sessionId: 'sess-1', questions: [{ id: 'q1', text: 'Tell me about yourself.' }] },
    });
    assert.equal(seenPost.status, 200, `POST /api/interview-seen must return 200, got ${seenPost.status}`);
    assert.equal(seenPost.json?.saved, 1, 'interview-seen POST should save 1 question');

    // 3. admin/overview includes usageToday + dailyAiInterviewLimit default 2
    const overview = await callVercel({
      method: 'GET',
      url: '/api/admin/overview',
      cookie: adminCookie,
    });
    assert.equal(overview.status, 200, 'GET /api/admin/overview must return 200');
    assert.equal(overview.json?.settings?.dailyAiInterviewLimit, 2, 'Default dailyAiInterviewLimit must be 2');
    assert.ok(overview.json?.usageToday, 'admin/overview must include usageToday');

    // 4. admin/settings updates dailyAiInterviewLimit cleanly (clamped)
    const updSettings = await callVercel({
      method: 'PUT',
      url: '/api/admin/settings',
      cookie: adminCookie,
      body: { dailyAiInterviewLimit: 3, dailyFishSoftLimit: 40 },
    });
    assert.equal(updSettings.status, 200, 'PUT /api/admin/settings must return 200');
    assert.equal(updSettings.json?.settings?.dailyAiInterviewLimit, 3);
    assert.equal(updSettings.json?.settings?.dailyFishSoftLimit, 40);

    // 5. admin/test-ai & admin/test-voice routes must exist (not 404 Route not found!)
    const testAi = await callVercel({
      method: 'POST',
      url: '/api/admin/test-ai',
      cookie: adminCookie,
    });
    assert.equal(testAi.status, 200, `POST /api/admin/test-ai must return 200, got ${testAi.status}`);
    assert.equal(testAi.json?.ok, false, 'Without GEMINI_API_KEY, test-ai returns ok:false cleanly');

    const testVoice = await callVercel({
      method: 'POST',
      url: '/api/admin/test-voice',
      cookie: adminCookie,
      body: { characterId: 'judge_female' },
    });
    assert.equal(testVoice.status, 200, `POST /api/admin/test-voice must return 200, got ${testVoice.status}`);
    assert.equal(testVoice.json?.voiceVarName, 'FISH_VOICE_ANANYA');
    assert.equal(testVoice.json?.ok, false, 'Without FISH_AUDIO_API_KEY, test-voice returns ok:false cleanly');

    // 6. Other previously-missing allowlisted routes
    for (const check of [
      { method: 'GET', url: '/api/seen-questions', cookie: studentCookie },
      { method: 'GET', url: '/api/practice-state', cookie: studentCookie },
      { method: 'GET', url: '/api/admin/audit-log', cookie: adminCookie },
    ]) {
      const r = await callVercel(check);
      assert.notEqual(r.status, 404, `${check.method} ${check.url} must NOT return 404`);
    }

    // 7. evaluate-interview without Gemini key returns pendingAiReview:true, NO blocking error
    const evalRes = await callVercel({
      method: 'POST',
      url: '/api/ai',
      cookie: studentCookie,
      body: {
        action: 'evaluate-interview',
        payload: {
          track: 'college',
          level: 'college',
          turns: [{ turnIndex: 0, question: 'Tell me about yourself.', answer: 'I am a final year engineering student.', skipped: false }],
        },
      },
    });
    assert.equal(evalRes.status, 200);
    assert.equal(evalRes.json?.available, false);
    assert.equal(evalRes.json?.pendingAiReview, true);

    // 8. Daily AI interview limit = 0 triggers limitReached without calling AI
    await callVercel({
      method: 'PUT',
      url: '/api/admin/settings',
      cookie: adminCookie,
      body: { dailyAiInterviewLimit: 0 },
    });
    const evalLimited = await callVercel({
      method: 'POST',
      url: '/api/ai',
      cookie: studentCookie,
      body: {
        action: 'evaluate-interview',
        payload: { track: 'college', level: 'college', turns: [] },
      },
    });
    assert.equal(evalLimited.status, 200);
    assert.equal(evalLimited.json?.limitReached, true);
    assert.equal(evalLimited.json?.pendingAiReview, true);

    // 9. Cinema modes: ONLY Type along & Challenge; old modes fall back to type_along
    assert.deepEqual(
      CINEMA_MODE_OPTIONS.map((o) => o.id),
      ['type_along', 'challenge'],
      'Only 2 Cinema modes allowed'
    );
    assert.equal(normalizeCinemaMode('watch'), 'type_along');
    assert.equal(normalizeCinemaMode('fill_gap'), 'type_along');
    assert.equal(normalizeCinemaMode('speak'), 'type_along');
    assert.equal(normalizeCinemaMode('expert'), 'challenge');
    assert.equal(normalizeCinemaMode('challenge'), 'challenge');

    // 10. Single-chain unlock order: Kung Fu Panda -> Toy Story -> Rango -> rest by orderIndex (client + server)
    const sampleLevels: any[] = [
      { id: 'l-lion', title: 'The Lion King', orderIndex: 3, published: true, status: 'ready', unlockThreshold: 70, isOriginalPractice: false, lines: [{}] },
      { id: 'l-draft', title: 'Draft Film', orderIndex: 0, published: false, status: 'draft', unlockThreshold: 70, isOriginalPractice: false, lines: [{}] },
      { id: 'l-toy', title: 'Toy Story', orderIndex: 1, published: true, status: 'ready', unlockThreshold: 70, isOriginalPractice: false, lines: [{}] },
      { id: 'l-rango', title: 'Rango', orderIndex: 9, published: true, status: 'ready', unlockThreshold: 70, isOriginalPractice: false, lines: [{}] },
      { id: 'l-kfp', title: 'Kung Fu Panda', orderIndex: 2, published: true, status: 'ready', unlockThreshold: 70, isOriginalPractice: false, lines: [{}] },
    ];
    const pubOnly = sampleLevels.filter((l) => l.published && l.status === 'ready');
    const clientOrdered = sortSceneLevelsChain(pubOnly);
    const serverOrdered = sortServerChain(pubOnly);
    assert.deepEqual(
      clientOrdered.map((l) => l.title),
      ['Kung Fu Panda', 'Toy Story', 'Rango', 'The Lion King']
    );
    assert.deepEqual(
      serverOrdered.map((l) => l.title),
      ['Kung Fu Panda', 'Toy Story', 'Rango', 'The Lion King']
    );
    const lockToy = getLevelLockInfo(clientOrdered[1], sampleLevels, {});
    assert.equal(lockToy.unlocked, false);
    assert.equal(lockToy.message, 'Finish Kung Fu Panda first');
    const lockKfp = getLevelLockInfo(clientOrdered[0], sampleLevels, {});
    assert.equal(lockKfp.unlocked, true);

    const serverLockRango = isLevelUnlockedInChainServer(
      serverOrdered[2],
      serverOrdered,
      new Map([['l-kfp', { bestAccuracy: 82 }]])
    );
    assert.equal(serverLockRango.unlocked, false);
    assert.equal(serverLockRango.requiredTitle, 'Toy Story');

    // 11. Server-side chain lock enforcement via Vercel handler (403 LEVEL_LOCKED)
    // Publish Kung Fu Panda (scene-slot-02) and Toy Story (scene-slot-01) with 1 valid 60s line each
    const sampleLines = [
      { lineIndex: 0, startSec: 0, endSec: 60, speaker: 'A', text: 'Hello my good friend welcome home.', translations: {} },
    ];
    for (const sid of ['scene-slot-02', 'scene-slot-01']) {
      await callVercel({
        method: 'POST',
        url: '/api/admin/scene-levels',
        cookie: adminCookie,
        body: {
          id: sid,
          clipStart: 0,
          clipEnd: 60,
          embedStatus: 'ok',
          status: 'ready',
          published: true,
          lines: sampleLines,
        },
      });
    }
    const studentList = await callVercel({
      method: 'GET',
      url: '/api/scene-typing/levels',
      cookie: studentCookie,
    });
    assert.equal(studentList.status, 200);
    assert.equal(
      studentList.json.levels.length,
      2,
      'Students must ONLY see the 2 published scenes (all 10 drafts hidden)'
    );
    assert.deepEqual(
      studentList.json.levels.map((l: any) => l.title),
      ['Kung Fu Panda', 'Toy Story'],
      'Kung Fu Panda must come before Toy Story'
    );

    const kfpDirect = await callVercel({
      method: 'GET',
      url: '/api/scene-typing/levels/scene-slot-02',
      cookie: studentCookie,
    });
    assert.equal(kfpDirect.status, 200, 'First scene (Kung Fu Panda) must be accessible');

    const toyDirect = await callVercel({
      method: 'GET',
      url: '/api/scene-typing/levels/scene-slot-01',
      cookie: studentCookie,
    });
    assert.equal(toyDirect.status, 403, 'Second scene (Toy Story) must be 403 locked on server');
    assert.equal(toyDirect.json?.error, 'LEVEL_LOCKED');
    assert.equal(toyDirect.json?.message, 'Finish Kung Fu Panda first');

    const toyProg = await callVercel({
      method: 'PUT',
      url: '/api/scene-typing/progress/scene-slot-01',
      cookie: studentCookie,
      body: { lastLineIndex: 0, resumeDraftJson: '{}' },
    });
    assert.equal(toyProg.status, 403, 'Locked scene progress PUT must return 403');

    // Complete Kung Fu Panda at 85% -> Toy Story unlocks!
    const kfpPass = await callVercel({
      method: 'POST',
      url: '/api/scene-typing/attempt',
      cookie: studentCookie,
      body: { levelId: 'scene-slot-02', mode: 'easy', accuracy: 85, wpm: 35, score: 200, totalChars: 30, wrongChars: 2, durationSec: 20 },
    });
    assert.equal(kfpPass.status, 200, 'Completing Kung Fu Panda must succeed');

    const toyUnlocked = await callVercel({
      method: 'GET',
      url: '/api/scene-typing/levels/scene-slot-01',
      cookie: studentCookie,
    });
    assert.equal(toyUnlocked.status, 200, 'Toy Story must unlock after Kung Fu Panda >= 70%');

    // 12. Voice TTS fallback returns real non-200 HTTP error status (503) with browser_backup metadata
    const ttsFallback = await callVercel({
      method: 'POST',
      url: '/api/voice/tts',
      cookie: studentCookie,
      body: { text: 'Hello there.', characterId: 'judge_female', isFixedLine: true },
    });
    assert.equal(ttsFallback.status, 503, `Unconfigured TTS must return 503, got ${ttsFallback.status}`);
    assert.equal(ttsFallback.json?.ok, false);
    assert.equal(ttsFallback.json?.fallback, 'browser_backup');
    assert.equal(ttsFallback.json?.reason, 'not_configured');

    // 13. AI turn action handles unconfigured Gemini gracefully with gradeLater & scripted fallback
    const turnRes = await callVercel({
      method: 'POST',
      url: '/api/ai',
      cookie: studentCookie,
      body: {
        action: 'turn',
        payload: {
          roundMode: 'Job',
          studentAnswer: 'I built a web app using React last semester.',
          nextBankQuestion: 'What challenge did you face on that project?',
          recentTurns: [{ q: 'Tell me about yourself.', a: 'I am a CS student.' }],
        },
      },
    });
    assert.equal(turnRes.status, 200);
    assert.equal(turnRes.json?.available, false);

    // 14. Static check: Plaza routes scenarios -> reallife, Interview -> setup; single caption & More menu
    const homeSrc = fs.readFileSync(path.join(process.cwd(), 'src/pages/HomePage.tsx'), 'utf8');
    assert.ok(homeSrc.includes("setInterviewStartPhase('reallife')"), 'Plaza must route to reallife phase');
    assert.ok(homeSrc.includes("setInterviewStartPhase('setup')"), 'Interview building must route to setup phase');
    const liveSrc = fs.readFileSync(path.join(process.cwd(), 'src/pages/InterviewLivePage.tsx'), 'utf8');
    assert.ok(!liveSrc.includes('reactionBanner'), 'Duplicate yellow reactionBanner must be removed');
    assert.ok(liveSrc.includes('aria-label="More controls"'), 'Secondary controls must be grouped under More');

    console.log('ALL LAST-FIX-RUN CHECKS PASSED (14/14)');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error('LAST-FIX-RUN TEST FAILED:', err);
  process.exit(1);
});
