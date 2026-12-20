import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  HAND_METRICS,
  JUDGE_SPECS,
  computeJudgeFrameSize,
  validateHandPresets,
  validateRigRatios,
} from '../src/components/Avatar/judgeRigData.ts';
import { JudgeRigEngine } from '../src/components/Avatar/JudgeRigEngine.ts';
import { computeFanProjectionMetrics } from '../src/components/InterviewRoom/CeilingFan3D.tsx';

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

// 1. All 3 judges exact anatomical ratios
for (const judgeId of ['judge_male', 'judge_female', 'judge_prof'] as const) {
  const spec = JUDGE_SPECS[judgeId];
  check(`Rig ratios for ${spec.name}`, () => {
    const res = validateRigRatios(spec);
    for (const c of res.checks) {
      assert.ok(c.pass, `${spec.name} failed ${c.label}: got ${c.value}, expected ${c.rangeLabel}`);
    }
  });
}

// 2. Hands: 4 fingers x 3 segments + thumb x 2, all joint angles in [0, 90]
check('Hand segment constants & preset joint limits', () => {
  assert.equal(HAND_METRICS.jointMinDeg, 0);
  assert.equal(HAND_METRICS.jointMaxDeg, 90);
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

// 4. 3D Ceiling Fan projection, visibility, attachment gaps, ellipse ratio
check('3D Ceiling Fan unclipped, zero attachment gaps, ellipse ratio 0.30–0.55', () => {
  const m = computeFanProjectionMetrics(1440, 900);
  console.log('  Fan metrics (room):', {
    ellipseRatio: Number(m.ellipseRatio.toFixed(3)),
    fullyVisible: m.fullyVisible,
    minX: Number(m.minXRatio.toFixed(3)),
    maxX: Number(m.maxXRatio.toFixed(3)),
    minY: Number(m.minYRatio.toFixed(3)),
    maxY: Number(m.maxYRatio.toFixed(3)),
    gaps: [m.bladeAttachGap, m.motorRodGap, m.rodCanopyGap],
  });
  assert.ok(m.fullyVisible, `Fan clipped! bounds x=[${m.minXRatio.toFixed(2)},${m.maxXRatio.toFixed(2)}] y=[${m.minYRatio.toFixed(2)},${m.maxYRatio.toFixed(2)}]`);
  assert.ok(m.ellipseRatio >= 0.30 && m.ellipseRatio <= 0.55, `Fan ellipseRatio=${m.ellipseRatio.toFixed(3)} out of [0.30,0.55]`);
  assert.equal(m.bladeAttachGap, 0);
  assert.equal(m.motorRodGap, 0);
  assert.equal(m.rodCanopyGap, 0);
});

// 5. 10-minute simulated session: joint speeds, listening rules, no repeated sub-actions, blink intervals
check('10-minute simulated session invariants', () => {
  const engine = new JudgeRigEngine(undefined, mulberry32(42));
  const dt = 0.05; // 20 Hz step (clamped max dt)
  const totalSteps = Math.floor((600 * 1000) / (dt * 1000));
  for (let i = 0; i < totalSteps; i++) {
    const nowMs = i * dt * 1000;
    const cycle = (i % 600);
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
  for (let i = 1; i < t.subActionHistory.length; i++) {
    assert.notEqual(
      t.subActionHistory[i],
      t.subActionHistory[i - 1],
      `Repeated sub-action back-to-back: ${t.subActionHistory[i]}`
    );
  }
  assert.ok(t.blinkIntervalsMs.length >= 20, 'Expected plenty of blinks over 10 minutes');
  for (const iv of t.blinkIntervalsMs) {
    assert.ok(iv >= 2700 && iv <= 7000, `Blink interval out of range: ${iv}ms`);
  }
  console.log('  Simulation:', {
    maxHeadDegS: Number(t.maxHeadSpeedDegPerSec.toFixed(1)),
    maxForeDegS: Number(t.maxForearmSpeedDegPerSec.toFixed(1)),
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

console.log(`\nALL ${passed} SECTION 14 ACCEPTANCE TESTS PASSED!`);
