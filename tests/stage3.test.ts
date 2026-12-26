import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BUDDIES, BUDDY_LIST, JUDGES, JUDGE_ROTATION } from '../src/constants/config';
import { getBuddyLine } from '../src/constants/buddyLines';
import { computeJudgeFrameSize, JUDGE_SPECS } from '../src/components/Avatar/judgeRigData';
import {
  JUDGE_WARDROBE,
  pickJudgeAndOutfit,
  type WardrobeHistoryEntry,
} from '../src/components/Avatar/judgeWardrobe';
import { SIDE_CHARACTER_META } from '../src/components/Avatar/SideCharacters';

function runStage3Tests() {
  // 1. Verify 8 judges × >=5 outfits each = >=40 outfits
  assert.equal(JUDGE_ROTATION.length, 8, `Expected 8 judges in rotation, got ${JUDGE_ROTATION.length}`);
  let totalOutfits = 0;

  for (const jid of JUDGE_ROTATION) {
    assert.ok(JUDGES[jid], `Missing judge metadata for ${jid}`);
    const spec = JUDGE_SPECS[jid];
    assert.ok(spec, `Missing rig spec for ${jid}`);
    const outfits = JUDGE_WARDROBE[jid];
    assert.ok(outfits && outfits.length >= 5, `Expected >=5 outfits for ${jid}, got ${outfits?.length}`);
    totalOutfits += outfits.length;

    // Collar & neck alignment + framing check across every outfit
    const neckHeight = spec.neck.collarTopY - spec.head.chinBottom;
    const faceToCollar = spec.neck.collarTopY - spec.head.skullTop;
    const neckRatio = neckHeight / faceToCollar;
    assert.ok(neckRatio >= 0.10 && neckRatio <= 0.22, `${jid} neckRatio out of bounds: ${neckRatio.toFixed(3)}`);

    const desk1920 = computeJudgeFrameSize(1920, 1080);
    const desk1280 = computeJudgeFrameSize(1280, 720);
    const phone390 = computeJudgeFrameSize(390, 844);
    assert.ok(desk1920.headWidthPx / 1920 >= 0.11, `${jid} headWidth < 11% on 1920px`);
    assert.ok(desk1280.headWidthPx / 1280 >= 0.11, `${jid} headWidth < 11% on 1280px`);
    assert.ok(phone390.headWidthPx / 390 >= 0.38, `${jid} headWidth < 38% on 390px phone`);

    for (const outfit of outfits) {
      assert.ok(
        outfit.collarOverlap >= 14,
        `Outfit ${outfit.id} for ${jid} has collarOverlap ${outfit.collarOverlap} < 14u`
      );
      assert.ok(outfit.suitBase && outfit.shirt && outfit.accent, `Outfit ${outfit.id} missing colors`);
    }
  }
  console.log(`PASS: 8 judges × 5+ outfits (${totalOutfits} outfits total), all collars & head framing verified`);

  // 2. Simulate 80 sessions verifying no judge twice in a row & no outfit repeat within last 3 sessions per judge
  const history: WardrobeHistoryEntry[] = [];
  for (let i = 0; i < 80; i++) {
    const { judgeId, outfit } = pickJudgeAndOutfit(JUDGE_ROTATION, history, i * 17 + 3);
    if (history.length > 0) {
      assert.notEqual(
        judgeId,
        history[history.length - 1].judgeId,
        `Judge repeated twice in a row at session ${i}: ${judgeId}`
      );
    }
    const recentForJudge = history
      .filter((h) => h.judgeId === judgeId)
      .slice(-3)
      .map((h) => h.outfitId);
    assert.ok(
      !recentForJudge.includes(outfit.id),
      `Outfit ${outfit.id} repeated within last 3 sessions for ${judgeId} at session ${i}`
    );
    history.push({ judgeId, outfitId: outfit.id, ts: Date.now() + i });
  }
  console.log('PASS: 80-session rotation — no judge twice in a row, no outfit repeat within last 3 sessions');

  // 3. Verify 7 distinct buddies total & varied lines per buddy
  assert.equal(BUDDY_LIST.length, 7, `Expected 7 buddies, got ${BUDDY_LIST.length}`);
  for (const b of ['balu', 'luna_fox', 'pixel_panda', 'robo_buddy', 'baby_dragon', 'hoot_owl', 'star_kid'] as const) {
    assert.ok(BUDDIES[b], `Missing canonical buddy ${b}`);
    const seen = new Set<string>();
    for (let k = 0; k < 15; k++) {
      seen.add(getBuddyLine(b, 'greeting', 'Asha'));
    }
    assert.equal(seen.size, 15, `Expected 15 distinct greeting lines for ${b}, got ${seen.size}`);
  }
  console.log('PASS: 7 buddies present, all 7 have 15 distinct greeting lines without repeat');

  // 4. Verify side characters (receptionist + 4+ more)
  const sideCount = Object.keys(SIDE_CHARACTER_META).length;
  assert.ok(sideCount >= 5, `Expected >=5 side characters, got ${sideCount}`);
  console.log(`PASS: ${sideCount} original side characters defined`);

  // 5. Verify InterviewSetupPage has both "Mic only" and "Camera + Mic" cards & fallback logic
  const setupSrc = fs.readFileSync('src/pages/InterviewSetupPage.tsx', 'utf8');
  assert.ok(setupSrc.includes('Mic only'), 'Missing Mic only card in InterviewSetupPage');
  assert.ok(setupSrc.includes('Camera + Mic'), 'Missing Camera + Mic card in InterviewSetupPage');
  assert.ok(setupSrc.includes('hilodude_capture_mode_v3'), 'Missing remembered capture mode key');
  assert.ok(setupSrc.includes('pickJudgeAndOutfit'), 'Missing judge/outfit rotation wiring');
  console.log('PASS: InterviewSetupPage Mic only & Camera + Mic cards verified');
}

runStage3Tests();
