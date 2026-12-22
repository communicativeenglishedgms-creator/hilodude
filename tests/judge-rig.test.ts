import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  HAND_POSE_IDS,
  JUDGE_SPECS,
  computeJudgeFrameSize,
  validateHandPresets,
  validateHandShapeKeys,
  validateRigRatios,
} from '../src/components/Avatar/judgeRigData.ts';
import { JudgeRigEngine } from '../src/components/Avatar/JudgeRigEngine.ts';
import {
  DEFAULT_FAN_CONFIG,
  computeFanAngleRad,
  computeFanProjectionMetrics,
} from '../src/components/InterviewRoom/CeilingFan3D.tsx';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

// 1. Existing eye, neck, collar, shoulder ratios for all 3 judges
for (const judgeId of ['judge_male', 'judge_female', 'judge_prof'] as const) {
  const spec = JUDGE_SPECS[judgeId];
  check(`Rig ratios for ${spec.name}`, () => {
    const res = validateRigRatios(spec);
    for (const c of res.checks) {
      assert.ok(c.pass, `${spec.name} failed ${c.label}: got ${c.value}, expected ${c.rangeLabel}`);
    }
  });
}

// 2. Stage 1 Hands: size ratios + 12 matching shape keys + no joint snaps
check('Hands: 12 vertex-matched shape keys & exact anatomical ratios', () => {
  assert.equal(HAND_POSE_IDS.length, 12, 'Must have exactly 12 hand key shapes');
  for (const judgeId of ['judge_male', 'judge_female', 'judge_prof'] as const) {
    const spec = JUDGE_SPECS[judgeId];
    const faceHeight = spec.head.chinBottom - spec.head.hairline;
    const s = validateHandShapeKeys(faceHeight);
    assert.ok(s.allPass, `${spec.name} shape key errors: ${s.errors.join(', ')}`);
  }
  const res = validateHandPresets();
  assert.ok(res.allPass, `Hand preset errors: ${res.errors.join(', ')}`);
});

// 3. Framing scale rules at 1920, 1280, and 390 px
check('Head width >= 11% at 1920px desktop & 1280px desktop', () => {
  const f1920 = computeJudgeFrameSize(1920, 1080);
  const f1280 = computeJudgeFrameSize(1280, 720);
  assert.ok(f1920.headWidthRatio >= 0.11, `1920 headWidthRatio=${f1920.headWidthRatio.toFixed(3)}`);
  assert.ok(f1280.headWidthRatio >= 0.11, `1280 headWidthRatio=${f1280.headWidthRatio.toFixed(3)}`);
  assert.ok(
    f1920.judgeVisibleHeightRatio >= 0.50 && f1920.judgeVisibleHeightRatio <= 0.66,
    `1920 heightRatio=${f1920.judgeVisibleHeightRatio.toFixed(3)}`
  );
});

check('Head width >= 38% on 390px portrait phone', () => {
  const f390 = computeJudgeFrameSize(390, 844);
  assert.ok(f390.headWidthRatio >= 0.38, `390 headWidthRatio=${f390.headWidthRatio.toFixed(3)}`);
});

// 4. Stage 1 Centered 3-blade Indian Ceiling Fan
check('Ceiling Fan: centered (50% ±1%), 3 blades, ellipse 0.30–0.40, width 22–26%, time-based spin', () => {
  const m = computeFanProjectionMetrics(1440, 900);
  console.log('  Fan metrics (room):', {
    hubX: m.hubCenterXRatio,
    hubY: m.hubCenterYRatio,
    discW: m.discWidthRatio,
    ellipseRatio: m.ellipseRatio,
    blades: m.bladeCount,
    fullyVisible: m.fullyVisible,
  });
  assert.ok(Math.abs(m.hubCenterXRatio - 0.5) <= 0.01, `Fan hub X=${m.hubCenterXRatio} not centered within 1%`);
  assert.ok(m.hubCenterYRatio >= 0.10 && m.hubCenterYRatio <= 0.13, `Fan hub Y=${m.hubCenterYRatio} out of [0.10,0.13]`);
  assert.ok(m.discWidthRatio >= 0.22 && m.discWidthRatio <= 0.26, `Fan discW=${m.discWidthRatio} out of [0.22,0.26]`);
  assert.ok(m.ellipseRatio >= 0.30 && m.ellipseRatio <= 0.40, `Fan ellipseRatio=${m.ellipseRatio} out of [0.30,0.40]`);
  assert.equal(m.bladeCount, 3, 'Expected 3-blade Indian ceiling fan');
  assert.ok(m.fullyVisible, 'Fan must be fully inside viewport');
  assert.equal(m.bladeAttachGap, 0);
  assert.equal(m.motorRodGap, 0);
  assert.equal(m.rodCanopyGap, 0);

  // Verify smooth monotonic time-based spin with 3s spin-up
  const a0 = computeFanAngleRad(0);
  const a1 = computeFanAngleRad(1.5);
  const a3 = computeFanAngleRad(3.0);
  const a4 = computeFanAngleRad(4.0);
  assert.equal(a0, 0);
  assert.ok(a1 > a0 && a3 > a1 && a4 > a3);
  const steadyOmega = (a4 - a3) / (Math.PI * 2);
  assert.ok(Math.abs(steadyOmega - DEFAULT_FAN_CONFIG.speedRevPerSec) < 0.001, `Steady speed=${steadyOmega}`);
});

// 5. 10-minute simulated session: joint speeds, listening rules, no snaps >= 350ms, allowed poses only
check('10-minute simulated session invariants & staggered hand transitions >= 350ms', () => {
  const engine = new JudgeRigEngine(undefined, mulberry32(42));
  const dt = 0.05;
  const totalSteps = Math.floor((600 * 1000) / (dt * 1000));
  for (let i = 0; i < totalSteps; i++) {
    const nowMs = i * dt * 1000;
    const cycle = i % 600;
    const activity =
      cycle < 220 ? 'idle' : cycle < 420 ? 'speaking' : cycle < 560 ? 'listening' : 'thinking';
    engine.step(
      nowMs,
      dt,
      activity,
      activity === 'thinking' ? 'thoughtful' : activity === 'speaking' ? 'pleased' : 'neutral',
      activity === 'speaking' ? (['aa', 'ee', 'oo', 'mbp', 'fv', 'th'] as const)[i % 6] : 'rest',
      activity === 'listening' ? 0.25 : 0,
      false
    );
  }
  const t = engine.telemetry;
  assert.ok(t.maxHeadSpeedDegPerSec <= 120.01, `Head speed exceeded: ${t.maxHeadSpeedDegPerSec}`);
  assert.ok(t.maxForearmSpeedDegPerSec <= 250.01, `Forearm speed exceeded: ${t.maxForearmSpeedDegPerSec}`);
  assert.equal(t.drinksDuringListening, 0, 'Drinking happened during listening!');
  assert.equal(t.gesturesDuringListening, 0, 'Big speaking gesture happened during listening!');
  assert.ok(t.minHandTransitionMs >= 350, `Hand transition snapped too fast: ${t.minHandTransitionMs}ms`);
  for (const used of t.usedHandPoses) {
    assert.ok(HAND_POSE_IDS.includes(used), `Forbidden hand pose used: ${used}`);
  }
  for (let i = 1; i < t.subActionHistory.length; i++) {
    assert.notEqual(t.subActionHistory[i], t.subActionHistory[i - 1], `Repeated sub-action back-to-back: ${t.subActionHistory[i]}`);
  }
  assert.ok(t.blinkIntervalsMs.length >= 20, 'Expected plenty of blinks over 10 minutes');
  for (const iv of t.blinkIntervalsMs) {
    assert.ok(iv >= 2700 && iv <= 7000, `Blink interval out of range: ${iv}ms`);
  }
  console.log('  Simulation:', {
    maxHeadDegS: Number(t.maxHeadSpeedDegPerSec.toFixed(1)),
    maxForeDegS: Number(t.maxForearmSpeedDegPerSec.toFixed(1)),
    minHandMorphMs: t.minHandTransitionMs,
    usedPoses: t.usedHandPoses.length,
    subActions: t.subActionHistory.length,
    blinks: t.blinkIntervalsMs.length,
    drinks: t.drinkCount,
  });
});

// 6. Single End button check in InterviewLivePage.tsx
check('Exactly one End button in InterviewLivePage', () => {
  const src = fs.readFileSync('src/pages/InterviewLivePage.tsx', 'utf8');
  const endLabels = src.match(/>\s*End\s*</g) || [];
  assert.equal(endLabels.length, 1, `Expected 1 End button label, found ${endLabels.length}`);
});

console.log(`\nALL ${passed} STAGE 1 ACCEPTANCE TESTS PASSED!`);
