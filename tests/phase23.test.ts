import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createClient } from '@libsql/client';
import { wrapLibsqlClient } from '../server/libsqlAdapter';
import { handleApiRequest } from '../server/apiHandler';
import { ensureSchema } from '../server/dbTypes';

async function main() {
  fs.mkdirSync('./data', { recursive: true });
  const dbPath = `./data/phase23_test_${Date.now()}.db`;
  const client = createClient({ url: `file:${dbPath}` });
  const db = wrapLibsqlClient(client);
  const env = {
    DB: db,
    AUTH_SECRET: 'test_secret_phase23_1234567890abcdef',
    ADMIN_PASSCODE: 'admin9999',
  };

  try {
    // 1. Seed a legacy pre-migration user (without specifying has_seen_tutorial) to verify DEFAULT 1
    await ensureSchema(db, true);
    const now = new Date().toISOString();
    await db
      .prepare(
        `INSERT INTO users (id, username_key, display_name, pin_hash, pin_salt, role, onboarding_done, created_at, updated_at)
         VALUES ('usr_legacy', 'legacykid', 'Legacy Kid', 'dummyhash', 'dummysalt', 'student', 1, ?, ?)`
      )
      .bind(now, now)
      .run();
    const legacyRow = await db
      .prepare('SELECT has_seen_tutorial FROM users WHERE id = ?')
      .bind('usr_legacy')
      .first<{ has_seen_tutorial: number }>();
    assert.equal(Number(legacyRow?.has_seen_tutorial), 1, 'Existing accounts must default to has_seen_tutorial=1');
    console.log('PASS: Existing accounts marked as hasSeenTutorial=true');

    // 2. Weak-PIN blocking rule must be gone — client & server source check
    const loginSrc = fs.readFileSync('src/pages/LoginPage.tsx', 'utf8');
    const apiSrc = fs.readFileSync('server/apiHandler.ts', 'utf8');
    assert.equal(/too easy to guess/i.test(loginSrc), false, 'LoginPage must not mention weak PIN message');
    assert.equal(/too easy to guess/i.test(apiSrc), false, 'apiHandler must not mention weak PIN message');
    assert.equal(fs.existsSync('src/utils/pinPolicy.ts'), false, 'src/utils/pinPolicy.ts should be removed');
    console.log('PASS: Weak-PIN blocking rule & message removed from client and server');

    // 3. New child account WITHOUT parent consent -> 400 CONSENT_REQUIRED
    const noConsentRes = await handleApiRequest(
      new Request('https://hilo-dude.test/api/auth/continue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'Aarav', pin: '1234', isChild: true, parentConsent: false }),
      }),
      env,
      { ip: '10.0.0.1' }
    );
    assert.equal(noConsentRes.status, 400, 'Child signup without consent must return 400');
    const noConsentBody = (await noConsentRes.json()) as { error?: string };
    assert.equal(noConsentBody.error, 'CONSENT_REQUIRED');
    console.log('PASS: New child accounts require parent/teacher consent on server');

    // 4. New child account WITH consent and PIN "1234" -> 200 OK, hashed PIN, hasSeenTutorial=false
    const signupRes = await handleApiRequest(
      new Request('https://hilo-dude.test/api/auth/continue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'Aarav', pin: '1234', isChild: true, parentConsent: true }),
      }),
      env,
      { ip: '10.0.0.2' }
    );
    assert.equal(signupRes.status, 200, 'PIN 1234 must be accepted for new student signup');
    const signupBody = (await signupRes.json()) as {
      ok: boolean;
      token: string;
      user: { id: string; hasSeenTutorial: boolean; isChildAccount: boolean; parentConsentAt: string };
    };
    assert.equal(signupBody.ok, true);
    assert.equal(signupBody.user.hasSeenTutorial, false, 'New accounts must start with hasSeenTutorial=false');
    assert.equal(signupBody.user.isChildAccount, true);
    assert.ok(signupBody.user.parentConsentAt.length > 0);

    const dbUser = await db
      .prepare('SELECT pin_hash, pin_salt FROM users WHERE id = ?')
      .bind(signupBody.user.id)
      .first<{ pin_hash: string; pin_salt: string }>();
    assert.ok(dbUser?.pin_hash && dbUser.pin_hash !== '1234', 'PIN must be hashed, never plaintext');
    assert.ok(dbUser?.pin_salt && dbUser.pin_salt.length > 0, 'PIN must have a salt');
    console.log('PASS: PIN 1234 accepted, hashed securely, and hasSeenTutorial=false for new account');

    // 5. Persist hasSeenTutorial=true on server and confirm it survives a fresh /api/me read
    const updRes = await handleApiRequest(
      new Request('https://hilo-dude.test/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${signupBody.token}`,
        },
        body: JSON.stringify({ hasSeenTutorial: true }),
      }),
      env
    );
    assert.equal(updRes.status, 200);
    const meRes = await handleApiRequest(
      new Request('https://hilo-dude.test/api/me', {
        headers: { Authorization: `Bearer ${signupBody.token}` },
      }),
      env
    );
    const meBody = (await meRes.json()) as { user: { hasSeenTutorial: boolean } };
    assert.equal(meBody.user.hasSeenTutorial, true, 'hasSeenTutorial must persist on server');
    console.log('PASS: hasSeenTutorial persists on server across sessions');

    // 6. Verify 0000 also works (any 4-digit PIN allowed)
    const zeroRes = await handleApiRequest(
      new Request('https://hilo-dude.test/api/auth/continue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'Diya', pin: '0000', isChild: false }),
      }),
      env,
      { ip: '10.0.0.3' }
    );
    assert.equal(zeroRes.status, 200, 'PIN 0000 must also be accepted');
    console.log('PASS: PIN 0000 accepted for new adult/teen signup');

    // 7. Keep 5-wrong-attempt lockout intact!
    let lastStatus = 0;
    for (let i = 1; i <= 5; i++) {
      const badRes = await handleApiRequest(
        new Request('https://hilo-dude.test/api/auth/continue', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'Aarav', pin: '9999' }),
        }),
        env,
        { ip: '10.0.0.99' }
      );
      lastStatus = badRes.status;
    }
    assert.equal(lastStatus, 429, '5th wrong PIN attempt must trigger HTTP 429 lockout');
    console.log('PASS: 5-wrong-attempt lockout still active (HTTP 429)');

    // 8. Verify GuidedTour covers all 9 real buttons + Buddy hides during interviews/scenarios + Profile button exists
    const tourSrc = fs.readFileSync('src/components/Tour/GuidedTour.tsx', 'utf8');
    const appShellSrc = fs.readFileSync('src/components/Layout/AppShell.tsx', 'utf8');
    const homeSrc = fs.readFileSync('src/pages/HomePage.tsx', 'utf8');
    const profileSrc = fs.readFileSync('src/pages/ProfilePage.tsx', 'utf8');
    const helperSrc = fs.readFileSync('src/components/Avatar/RoamingHelper.tsx', 'utf8');

    const targets = ['home', 'interview', 'learn', 'practice', 'real-life-talk', 'tamil-zone', 'games', 'progress', 'profile'];
    for (const t of targets) {
      assert.ok(tourSrc.includes(`target: '${t}'`), `GuidedTour missing target ${t}`);
      assert.ok(
        appShellSrc.includes(`data-tour="${t}"`) || appShellSrc.includes(`data-tour={r}`) || homeSrc.includes(`data-tour="${t}"`),
        `Real UI button missing data-tour="${t}"`
      );
    }
    assert.ok(profileSrc.includes('Show tour again'), 'ProfilePage must include "Show tour again"');
    assert.ok(
      helperSrc.includes("route === 'interview-live'") && helperSrc.includes("inScenario"),
      'Buddy must hide in interviews & scenarios'
    );
    assert.ok(loginSrc.includes("I&apos;m new") && loginSrc.includes("I&apos;m back"), 'LoginPage must show "I\'m new" and "I\'m back"');
    assert.ok(loginSrc.includes("cover_eyes") && loginSrc.includes("watching") && loginSrc.includes("waving"), 'LoginPage Buddy must wave, watch name, and cover eyes for PIN');
    console.log('PASS: Tour targets (9/9), Show tour again, Login reactions, and Buddy hiding verified');

    console.log('ALL PHASE 2 & 3 CHECKS PASSED!');
  } finally {
    try {
      fs.unlinkSync(dbPath);
    } catch {
      // ignore cleanup error
    }
  }
}

void main();
