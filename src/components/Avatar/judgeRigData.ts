import type { JudgeId } from '@/src/types';

export const RIG_VIEWBOX_WIDTH = 1000;
export const RIG_VIEWBOX_HEIGHT = 1200;

export type HandPoseId =
  | 'hidden'
  | 'rest_desk'
  | 'hold_pen'
  | 'open_palm'
  | 'hold_glass'
  | 'steepled';

export interface FingerJointAngles {
  mcp: number; // proximal (0..90 deg)
  pip: number; // middle (0..90 deg)
  dip: number; // distal (0..90 deg)
  splay: number; // spread offset in deg (-14..14)
}

export interface ThumbJointAngles {
  cmc: number; // base flexion (0..90 deg)
  ip: number; // distal flexion (0..90 deg)
  abduct: number; // opposition angle (0..90 deg)
}

export interface HandPoseAngles {
  index: FingerJointAngles;
  middle: FingerJointAngles;
  ring: FingerJointAngles;
  little: FingerJointAngles;
  thumb: ThumbJointAngles;
  wristRot: number; // deg
  palmTilt: number; // subtle visual curl 0..1
}

export interface JudgePalette {
  skinHighlight: string;
  skinBase: string;
  skinMid: string;
  skinShadow: string;
  skinDeepShadow: string;
  cheekBlush: string;
  lipUpper: string;
  lipLower: string;
  lipLine: string;
  hairBase: string;
  hairDark: string;
  hairHighlight: string;
  hairGrey: string;
  brow: string;
  irisOuter: string;
  irisInner: string;
  suitBase: string;
  suitMid: string;
  suitDark: string;
  suitHighlight: string;
  shirt: string;
  accent: string;
  accentDark: string;
  metal: string;
  glassFrame: string;
}

export interface JudgeRigSpec {
  id: JudgeId;
  name: string;
  title: string;
  ageLabel: string;
  voiceDesc: string;
  isFemale: boolean;
  hasStubble: boolean;
  hasGlasses: boolean;
  hasBindi: boolean;
  hasEarrings: boolean;
  hasNecklace: boolean;
  hasAdamsApple: boolean;
  hasPocketSquare: boolean;
  hasSweaterVest: boolean;
  asymmetryDeg: number; // subtle natural tilt/asymmetry
  browAsymY: number; // subtle right-brow height offset
  head: {
    cx: number;
    width: number; // 300u default
    skullTop: number; // 150u
    hairline: number; // 200u
    browLine: number; // 330u
    eyeLine: number; // 355u
    cheekY: number; // 395u
    cheekWidth: number; // 300u
    noseBase: number; // 450u
    jawAngleY: number; // 470u
    jawAngleHalfW: number; // 128u -> x=372..628
    mouthLine: number; // 486u
    chinWidth: number; // 90u
    chinBottom: number; // 560u
    pivotX: number; // 500u
    pivotY: number; // 575u
  };
  ears: {
    top: number; // 330u
    bottom: number; // 450u
    width: number; // 28u
    leftX: number; // 336u
    rightX: number; // 664u
  };
  eyes: {
    width: number; // 66u
    openHeight: number; // 30u
    leftCx: number; // 440u
    rightCx: number; // 560u
    irisDiameter: number; // 34u
    pupilBase: number; // 14u
    pupilMin: number; // 12u
    pupilMax: number; // 17u
    maxGazeX: number; // 9u
    maxGazeY: number; // 6u
    upperLidCover: number; // 0.17 (15–20% iris covered)
    lashThickness: number;
  };
  brows: {
    width: number; // 74u
    innerThick: number; // 11u
    tailThick: number; // 5u
    innerY: number; // 326u
    archY: number; // 318u
  };
  nose: {
    bridgeTop: number; // 360u
    bridgeBottom: number; // 430u
    baseWidth: number; // 64u
    nostrilY: number; // 440u
  };
  mouth: {
    lineY: number; // 486u
    restWidth: number; // 92u
    upperLipH: number; // 10u
    lowerLipH: number; // 14u
  };
  neck: {
    topWidth: number; // 180u
    baseWidth: number; // 210u
    behindJawY: number; // 540u
    collarTopY: number; // 640u -> visible neck = 80u = 0.195 * 410u (in 0.10..0.22)
    collarBaseY: number; // 665u
    collarOverlap: number; // 14u overlap on each side
  };
  shoulders: {
    width: number; // 720u
    leftX: number; // 140u
    rightX: number; // 860u
    leftY: number; // 735u
    rightY: number; // 741u (6u natural asymmetry)
    trapTopLeftX: number; // 410u
    trapTopRightX: number; // 590u
    trapTopY: number; // 655u
  };
  arms: {
    upperLength: number; // 190u
    forearmLength: number; // 180u
    leftShoulderX: number;
    rightShoulderX: number;
    shoulderY: number;
  };
  palette: JudgePalette;
}

// Section 3 exact hand construction constants
export const HAND_METRICS = {
  palmWidth: 70,
  palmHeight: 78,
  wristWidth: 52,
  cuffExtend: 8,
  proximalLen: 34,
  middleLen: 24,
  distalLen: 20,
  fingerLengthScale: {
    index: 0.95,
    middle: 1.0,
    ring: 0.93,
    little: 0.75,
  },
  fingerBaseWidth: {
    index: 15.5,
    middle: 16,
    ring: 15,
    little: 12.8,
  },
  fingerTipWidth: {
    index: 12.2,
    middle: 12.6,
    ring: 11.8,
    little: 10.2,
  },
  thumbProximal: 36,
  thumbDistal: 28,
  thumbWidth: 18,
  jointMinDeg: 0,
  jointMaxDeg: 90,
} as const;

export const JUDGE_SPECS: Record<JudgeId, JudgeRigSpec> = {
  judge_male: {
    id: 'judge_male',
    name: 'Dr. Arvind Mehta',
    title: 'Chair of Admissions Panel',
    ageLabel: 'About 50',
    voiceDesc: 'Calm, lower pitch',
    isFemale: false,
    hasStubble: true,
    hasGlasses: false,
    hasBindi: false,
    hasEarrings: false,
    hasNecklace: false,
    hasAdamsApple: true,
    hasPocketSquare: true,
    hasSweaterVest: false,
    asymmetryDeg: -0.5,
    browAsymY: -1.5,
    head: {
      cx: 500,
      width: 300,
      skullTop: 150,
      hairline: 200,
      browLine: 330,
      eyeLine: 355,
      cheekY: 395,
      cheekWidth: 300,
      noseBase: 450,
      jawAngleY: 470,
      jawAngleHalfW: 128,
      mouthLine: 486,
      chinWidth: 90,
      chinBottom: 560,
      pivotX: 500,
      pivotY: 575,
    },
    ears: { top: 330, bottom: 450, width: 28, leftX: 336, rightX: 664 },
    eyes: {
      width: 66,
      openHeight: 30,
      leftCx: 440,
      rightCx: 560,
      irisDiameter: 34,
      pupilBase: 14,
      pupilMin: 12,
      pupilMax: 17,
      maxGazeX: 9,
      maxGazeY: 6,
      upperLidCover: 0.17,
      lashThickness: 3.4,
    },
    brows: { width: 74, innerThick: 11, tailThick: 5, innerY: 326, archY: 318 },
    nose: { bridgeTop: 360, bridgeBottom: 430, baseWidth: 64, nostrilY: 440 },
    mouth: { lineY: 486, restWidth: 92, upperLipH: 10, lowerLipH: 14 },
    neck: {
      topWidth: 180,
      baseWidth: 210,
      behindJawY: 540,
      collarTopY: 638,
      collarBaseY: 665,
      collarOverlap: 14,
    },
    shoulders: {
      width: 720,
      leftX: 140,
      rightX: 860,
      leftY: 735,
      rightY: 741,
      trapTopLeftX: 410,
      trapTopRightX: 590,
      trapTopY: 655,
    },
    arms: {
      upperLength: 190,
      forearmLength: 180,
      leftShoulderX: 196,
      rightShoulderX: 804,
      shoulderY: 785,
    },
    palette: {
      skinHighlight: '#DB9D73',
      skinBase: '#C4835A',
      skinMid: '#B17049',
      skinShadow: '#8B5233',
      skinDeepShadow: '#643720',
      cheekBlush: '#C86E58',
      lipUpper: '#8E4E45',
      lipLower: '#A75E54',
      lipLine: '#5A2C27',
      hairBase: '#222126',
      hairDark: '#121114',
      hairHighlight: '#4C4A54',
      hairGrey: '#9AA0AC',
      brow: '#232024',
      irisOuter: '#27170D',
      irisInner: '#6D4325',
      suitBase: '#2F343D',
      suitMid: '#23272F',
      suitDark: '#15181E',
      suitHighlight: '#454C59',
      shirt: '#F3F5F8',
      accent: '#1B3A63',
      accentDark: '#102440',
      metal: '#C7A96B',
      glassFrame: '#3A2E25',
    },
  },

  judge_female: {
    id: 'judge_female',
    name: 'Prof. Kavitha Rao',
    title: 'Senior Interviewer',
    ageLabel: 'About 45',
    voiceDesc: 'Clear, medium pitch',
    isFemale: true,
    hasStubble: false,
    hasGlasses: false,
    hasBindi: true,
    hasEarrings: true,
    hasNecklace: true,
    hasAdamsApple: false,
    hasPocketSquare: false,
    hasSweaterVest: false,
    asymmetryDeg: 0.45,
    browAsymY: 1.2,
    head: {
      cx: 500,
      width: 286, // -4.7%
      skullTop: 156,
      hairline: 204,
      browLine: 332,
      eyeLine: 356,
      cheekY: 396,
      cheekWidth: 286,
      noseBase: 448,
      jawAngleY: 468,
      jawAngleHalfW: 118,
      mouthLine: 484,
      chinWidth: 80,
      chinBottom: 556,
      pivotX: 500,
      pivotY: 572,
    },
    ears: { top: 332, bottom: 446, width: 26, leftX: 344, rightX: 656 },
    eyes: {
      width: 64, // 64/286 = 0.2237
      openHeight: 30, // 30/64 = 0.468
      leftCx: 442,
      rightCx: 558,
      irisDiameter: 33, // 33/64 = 0.515
      pupilBase: 14,
      pupilMin: 12,
      pupilMax: 17,
      maxGazeX: 9,
      maxGazeY: 6,
      upperLidCover: 0.16,
      lashThickness: 4.3,
    },
    brows: { width: 70, innerThick: 8.5, tailThick: 3.8, innerY: 326, archY: 316 },
    nose: { bridgeTop: 362, bridgeBottom: 428, baseWidth: 58, nostrilY: 438 },
    mouth: { lineY: 484, restWidth: 88, upperLipH: 10.5, lowerLipH: 14.5 },
    neck: {
      topWidth: 164, // 164/286 = 0.573
      baseWidth: 194,
      behindJawY: 538,
      collarTopY: 636, // visible 80u / 400u = 0.20
      collarBaseY: 664,
      collarOverlap: 14,
    },
    shoulders: {
      width: 676, // 676/286 = 2.36
      leftX: 162,
      rightX: 838,
      leftY: 742,
      rightY: 736,
      trapTopLeftX: 416,
      trapTopRightX: 584,
      trapTopY: 654,
    },
    arms: {
      upperLength: 190,
      forearmLength: 180,
      leftShoulderX: 214,
      rightShoulderX: 786,
      shoulderY: 788,
    },
    palette: {
      skinHighlight: '#E3A77C',
      skinBase: '#CC8B60',
      skinMid: '#B9784E',
      skinShadow: '#905535',
      skinDeepShadow: '#663820',
      cheekBlush: '#D17066',
      lipUpper: '#9B4249',
      lipLower: '#B8545B',
      lipLine: '#632329',
      hairBase: '#1C191F',
      hairDark: '#0D0B10',
      hairHighlight: '#3E3746',
      hairGrey: '#5B5462',
      brow: '#1D191F',
      irisOuter: '#1E1109',
      irisInner: '#5E381E',
      suitBase: '#194A54',
      suitMid: '#123941',
      suitDark: '#0A2429',
      suitHighlight: '#276774',
      shirt: '#F3EBDD',
      accent: '#C99B3E',
      accentDark: '#8F6A20',
      metal: '#E2BD65',
      glassFrame: '#4A3828',
    },
  },

  judge_prof: {
    id: 'judge_prof',
    name: 'Mr. Daniel Fernandes',
    title: 'Dean of Student Communication',
    ageLabel: 'About 60',
    voiceDesc: 'Measured, slower',
    isFemale: false,
    hasStubble: false,
    hasGlasses: true,
    hasBindi: false,
    hasEarrings: false,
    hasNecklace: false,
    hasAdamsApple: true,
    hasPocketSquare: false,
    hasSweaterVest: true,
    asymmetryDeg: 0.55,
    browAsymY: -1.8,
    head: {
      cx: 500,
      width: 306, // +2%
      skullTop: 148,
      hairline: 206,
      browLine: 332,
      eyeLine: 356,
      cheekY: 396,
      cheekWidth: 306,
      noseBase: 452,
      jawAngleY: 472,
      jawAngleHalfW: 132,
      mouthLine: 488,
      chinWidth: 94,
      chinBottom: 562,
      pivotX: 500,
      pivotY: 577,
    },
    ears: { top: 332, bottom: 452, width: 29, leftX: 333, rightX: 667 },
    eyes: {
      width: 67, // 67/306 = 0.219
      openHeight: 29, // 29/67 = 0.433
      leftCx: 438,
      rightCx: 562,
      irisDiameter: 34, // 34/67 = 0.507
      pupilBase: 14,
      pupilMin: 12,
      pupilMax: 17,
      maxGazeX: 9,
      maxGazeY: 6,
      upperLidCover: 0.19,
      lashThickness: 3.1,
    },
    brows: { width: 76, innerThick: 11.5, tailThick: 5.2, innerY: 326, archY: 318 },
    nose: { bridgeTop: 360, bridgeBottom: 432, baseWidth: 66, nostrilY: 442 },
    mouth: { lineY: 488, restWidth: 94, upperLipH: 9.5, lowerLipH: 13.5 },
    neck: {
      topWidth: 186, // 186/306 = 0.608
      baseWidth: 218,
      behindJawY: 542,
      collarTopY: 640, // visible 78u / 414u = 0.188
      collarBaseY: 668,
      collarOverlap: 14,
    },
    shoulders: {
      width: 734, // 734/306 = 2.40
      leftX: 133,
      rightX: 867,
      leftY: 734,
      rightY: 740,
      trapTopLeftX: 408,
      trapTopRightX: 592,
      trapTopY: 656,
    },
    arms: {
      upperLength: 190,
      forearmLength: 180,
      leftShoulderX: 190,
      rightShoulderX: 810,
      shoulderY: 786,
    },
    palette: {
      skinHighlight: '#EBC7AE',
      skinBase: '#D5AC8F',
      skinMid: '#C09476',
      skinShadow: '#956D52',
      skinDeepShadow: '#6F4E39',
      cheekBlush: '#D18B7C',
      lipUpper: '#9E685F',
      lipLower: '#B47B71',
      lipLine: '#683E39',
      hairBase: '#8C929C',
      hairDark: '#616670',
      hairHighlight: '#D4D8DF',
      hairGrey: '#E5E8EE',
      brow: '#5C616B',
      irisOuter: '#273138',
      irisInner: '#5E6F68',
      suitBase: '#1F304D',
      suitMid: '#17243A',
      suitDark: '#0F1827',
      suitHighlight: '#32486F',
      shirt: '#EDF2F7',
      accent: '#B5AFA2', // light sweater vest
      accentDark: '#878072',
      metal: '#BFC5CE',
      glassFrame: '#322923',
    },
  },
};

export const HAND_POSE_PRESETS: Record<Exclude<HandPoseId, 'hidden'>, HandPoseAngles> = {
  rest_desk: {
    index: { mcp: 24, pip: 28, dip: 16, splay: -3 },
    middle: { mcp: 28, pip: 32, dip: 18, splay: 0 },
    ring: { mcp: 32, pip: 36, dip: 20, splay: 2.5 },
    little: { mcp: 36, pip: 40, dip: 22, splay: 5 },
    thumb: { cmc: 18, ip: 12, abduct: 24 },
    wristRot: 6,
    palmTilt: 0.25,
  },
  hold_pen: {
    index: { mcp: 46, pip: 52, dip: 26, splay: -5 },
    middle: { mcp: 52, pip: 58, dip: 28, splay: -1 },
    ring: { mcp: 66, pip: 72, dip: 38, splay: 3 },
    little: { mcp: 70, pip: 76, dip: 42, splay: 6 },
    thumb: { cmc: 44, ip: 28, abduct: 48 },
    wristRot: -22,
    palmTilt: 0.5,
  },
  open_palm: {
    index: { mcp: 6, pip: 8, dip: 6, splay: -7 },
    middle: { mcp: 4, pip: 6, dip: 4, splay: -1 },
    ring: { mcp: 8, pip: 10, dip: 6, splay: 4 },
    little: { mcp: 12, pip: 14, dip: 8, splay: 9 },
    thumb: { cmc: 8, ip: 6, abduct: 42 },
    wristRot: -14,
    palmTilt: 0.05,
  },
  hold_glass: {
    index: { mcp: 54, pip: 58, dip: 30, splay: -4 },
    middle: { mcp: 58, pip: 62, dip: 34, splay: 0 },
    ring: { mcp: 62, pip: 64, dip: 36, splay: 3 },
    little: { mcp: 66, pip: 68, dip: 38, splay: 6 },
    thumb: { cmc: 46, ip: 32, abduct: 62 },
    wristRot: -18,
    palmTilt: 0.6,
  },
  steepled: {
    index: { mcp: 12, pip: 10, dip: 6, splay: -2 },
    middle: { mcp: 10, pip: 8, dip: 6, splay: 0 },
    ring: { mcp: 14, pip: 12, dip: 8, splay: 2 },
    little: { mcp: 18, pip: 16, dip: 10, splay: 4 },
    thumb: { cmc: 14, ip: 8, abduct: 20 },
    wristRot: -28,
    palmTilt: 0.15,
  },
};

export interface RigRatioReport {
  eyeWidthOverHeadWidth: number;
  eyeOpenHeightOverEyeWidth: number;
  irisDiameterOverEyeWidth: number;
  interocularGapOverEyeWidth: number;
  eyeLinePercent: number;
  neckWidthOverHeadWidth: number;
  visibleNeckOverHeadHeight: number;
  shoulderWidthOverHeadWidth: number;
  collarOverlapsBothSides: boolean;
  noNeckShoulderGap: boolean;
  headHeight: number;
  interocularGap: number;
  visibleNeckLength: number;
}

export interface RatioCheckItem {
  key: keyof Omit<RigRatioReport, 'headHeight' | 'interocularGap' | 'visibleNeckLength'>;
  label: string;
  value: number | boolean;
  rangeLabel: string;
  pass: boolean;
}

export function computeRigRatios(spec: JudgeRigSpec): RigRatioReport {
  const headHeight = spec.head.chinBottom - spec.head.skullTop;
  const interocularGap = (spec.eyes.rightCx - spec.eyes.width / 2) - (spec.eyes.leftCx + spec.eyes.width / 2);
  const visibleNeckLength = spec.neck.collarTopY - spec.head.chinBottom;

  return {
    eyeWidthOverHeadWidth: spec.eyes.width / spec.head.width,
    eyeOpenHeightOverEyeWidth: spec.eyes.openHeight / spec.eyes.width,
    irisDiameterOverEyeWidth: spec.eyes.irisDiameter / spec.eyes.width,
    interocularGapOverEyeWidth: interocularGap / spec.eyes.width,
    eyeLinePercent: (spec.head.eyeLine - spec.head.skullTop) / headHeight,
    neckWidthOverHeadWidth: spec.neck.topWidth / spec.head.width,
    visibleNeckOverHeadHeight: visibleNeckLength / headHeight,
    shoulderWidthOverHeadWidth: spec.shoulders.width / spec.head.width,
    collarOverlapsBothSides: spec.neck.collarOverlap > 0 && spec.neck.collarTopY < spec.neck.collarBaseY,
    noNeckShoulderGap: spec.shoulders.trapTopY <= spec.neck.collarBaseY && spec.neck.baseWidth >= spec.neck.topWidth,
    headHeight,
    interocularGap,
    visibleNeckLength,
  };
}

export function validateRigRatios(spec: JudgeRigSpec): { allPass: boolean; checks: RatioCheckItem[]; report: RigRatioReport } {
  const r = computeRigRatios(spec);
  const checks: RatioCheckItem[] = [
    {
      key: 'eyeWidthOverHeadWidth',
      label: 'eyeWidth / headWidth',
      value: r.eyeWidthOverHeadWidth,
      rangeLabel: '0.20 – 0.24',
      pass: r.eyeWidthOverHeadWidth >= 0.20 && r.eyeWidthOverHeadWidth <= 0.24,
    },
    {
      key: 'eyeOpenHeightOverEyeWidth',
      label: 'eyeOpenHeight / eyeWidth',
      value: r.eyeOpenHeightOverEyeWidth,
      rangeLabel: '0.38 – 0.50',
      pass: r.eyeOpenHeightOverEyeWidth >= 0.38 && r.eyeOpenHeightOverEyeWidth <= 0.50,
    },
    {
      key: 'irisDiameterOverEyeWidth',
      label: 'irisDiameter / eyeWidth',
      value: r.irisDiameterOverEyeWidth,
      rangeLabel: '0.48 – 0.58',
      pass: r.irisDiameterOverEyeWidth >= 0.48 && r.irisDiameterOverEyeWidth <= 0.58,
    },
    {
      key: 'interocularGapOverEyeWidth',
      label: 'interocularGap / eyeWidth',
      value: r.interocularGapOverEyeWidth,
      rangeLabel: '0.75 – 1.05',
      pass: r.interocularGapOverEyeWidth >= 0.75 && r.interocularGapOverEyeWidth <= 1.05,
    },
    {
      key: 'eyeLinePercent',
      label: 'eyeLine % of head height',
      value: r.eyeLinePercent,
      rangeLabel: '46% – 54%',
      pass: r.eyeLinePercent >= 0.46 && r.eyeLinePercent <= 0.54,
    },
    {
      key: 'neckWidthOverHeadWidth',
      label: 'neckWidth / headWidth',
      value: r.neckWidthOverHeadWidth,
      rangeLabel: '0.55 – 0.68',
      pass: r.neckWidthOverHeadWidth >= 0.55 && r.neckWidthOverHeadWidth <= 0.68,
    },
    {
      key: 'visibleNeckOverHeadHeight',
      label: 'visibleNeck / headHeight',
      value: r.visibleNeckOverHeadHeight,
      rangeLabel: '0.10 – 0.22',
      pass: r.visibleNeckOverHeadHeight >= 0.10 && r.visibleNeckOverHeadHeight <= 0.22,
    },
    {
      key: 'shoulderWidthOverHeadWidth',
      label: 'shoulderWidth / headWidth',
      value: r.shoulderWidthOverHeadWidth,
      rangeLabel: '2.20 – 2.80',
      pass: r.shoulderWidthOverHeadWidth >= 2.2 && r.shoulderWidthOverHeadWidth <= 2.8,
    },
    {
      key: 'collarOverlapsBothSides',
      label: 'collar overlaps neck both sides',
      value: r.collarOverlapsBothSides,
      rangeLabel: 'true',
      pass: r.collarOverlapsBothSides,
    },
    {
      key: 'noNeckShoulderGap',
      label: 'no gap neck → shoulders',
      value: r.noNeckShoulderGap,
      rangeLabel: 'true',
      pass: r.noNeckShoulderGap,
    },
  ];
  return { allPass: checks.every((c) => c.pass), checks, report: r };
}

export function validateHandPresets(): { allPass: boolean; errors: string[] } {
  const errors: string[] = [];
  const entries = Object.entries(HAND_POSE_PRESETS) as Array<[string, HandPoseAngles]>;
  for (const [poseName, pose] of entries) {
    for (const f of ['index', 'middle', 'ring', 'little'] as const) {
      for (const j of ['mcp', 'pip', 'dip'] as const) {
        const val = pose[f][j];
        if (val < HAND_METRICS.jointMinDeg || val > HAND_METRICS.jointMaxDeg) {
          errors.push(`${poseName}.${f}.${j}=${val} outside [0,90]`);
        }
      }
    }
    for (const j of ['cmc', 'ip', 'abduct'] as const) {
      const val = pose.thumb[j];
      if (val < HAND_METRICS.jointMinDeg || val > HAND_METRICS.jointMaxDeg) {
        errors.push(`${poseName}.thumb.${j}=${val} outside [0,90]`);
      }
    }
  }
  return { allPass: errors.length === 0, errors };
}

// Compute actual judge SVG width (px) matching RoomScene framing rules:
// Desktop (1280/1920): head width >= 11% of viewport width; judge height ~55–60% of viewport height
// Mobile portrait (390): head width >= 38% of viewport width
export function computeJudgeFrameSize(viewportWidth: number, viewportHeight: number): {
  svgWidthPx: number;
  svgHeightPx: number;
  headWidthPx: number;
  headWidthRatio: number;
  judgeVisibleHeightRatio: number;
} {
  const isPhonePortrait = viewportWidth < 640;
  // Head is 300 / 1000 = 0.30 of SVG width
  // Visible hair-to-desk crop is y=130..930 = 800 / 1200 = 0.667 of SVG height
  const targetByWidth = isPhonePortrait ? viewportWidth * 1.38 : viewportWidth * 0.42;
  const targetByHeight = isPhonePortrait
    ? viewportHeight * 0.90 // portrait allows tall hero bust so head >= 38% w
    : (viewportHeight * 0.58) / 0.667;

  // Ensure minimum 11% head width on desktop and 38% on phone portrait
  const minWidthForHead = isPhonePortrait
    ? (viewportWidth * 0.39) / 0.30
    : (viewportWidth * 0.115) / 0.30;

  const svgWidthPx = isPhonePortrait
    ? Math.max(minWidthForHead, Math.min(targetByWidth, viewportWidth * 1.48))
    : Math.max(minWidthForHead, Math.min(targetByWidth, targetByHeight * (1000 / 1200) * 1.08));

  const svgHeightPx = svgWidthPx * (RIG_VIEWBOX_HEIGHT / RIG_VIEWBOX_WIDTH);
  const headWidthPx = svgWidthPx * 0.30;
  const visibleJudgeHeightPx = svgHeightPx * 0.667;
  return {
    svgWidthPx,
    svgHeightPx,
    headWidthPx,
    headWidthRatio: headWidthPx / viewportWidth,
    judgeVisibleHeightRatio: visibleJudgeHeightPx / viewportHeight,
  };
}

// Section 11: optional raster art pack manifest paths
export const RASTER_ART_PARTS = [
  'torso.webp',
  'neck.webp',
  'head.webp',
  'eyes-sclera.webp',
  'iris.webp',
  'eyelid-upper.webp',
  'eyelid-lower.webp',
  'brow-left.webp',
  'brow-right.webp',
  'mouth-rest.webp',
  'mouth-a.webp',
  'mouth-e.webp',
  'mouth-o.webp',
  'mouth-m.webp',
  'hair.webp',
  'hand-rest.webp',
] as const;

export function getJudgeArtUrl(judgeId: JudgeId, part: (typeof RASTER_ART_PARTS)[number]): string {
  return `/judges/${judgeId}/${part}`;
}
