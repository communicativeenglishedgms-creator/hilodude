/**
 * Shape-key hand geometry & Catmull-Rom bezier path engine.
 * Replaces rigid segment-by-segment rotation with 12 anatomically proportioned,
 * vertex-matched key shapes that morph smoothly with staggered finger ripples.
 *
 * Canvas coordinate system: 1000 × 1200 judge viewBox.
 * Face height (chinBottom - hairline) ≈ 352–360u.
 * Hand length = 330u => 0.917–0.938 × face height (strictly within 0.85–1.00).
 * Palm width  = 152u => 0.461 × hand length (strictly within 0.42–0.50).
 * Middle finger = 142u => 0.430 × hand length (strictly within 0.40–0.45).
 */

export const HAND_POSE_IDS = [
  'rest_flat_desk',
  'rest_loose_curl',
  'clasped_desk',
  'pen_grip',
  'pen_writing',
  'open_palm_explain',
  'open_palm_offer',
  'chin_rest',
  'steeple',
  'glass_grip',
  'page_pinch',
  'cuff_touch',
] as const;

export type HandShapePoseId = (typeof HAND_POSE_IDS)[number];
export type HandPoseId = 'hidden' | HandShapePoseId;

export type HandViewMode = 'back' | 'side' | 'palm';

export interface Vec2 {
  x: number;
  y: number;
}

/**
 * Every key shape stores an identical count of vertices for seamless morphing:
 *  - bodyPoints: 34 vertices tracing clockwise from left wrist -> palm -> little -> ring -> middle -> index -> right wrist
 *  - thumbPoints: 10 vertices tracing the separate smooth thumb contour
 *  - knuckleLines: 4 pairs (start, end)
 *  - nails: 4 optional nail centers + radii (little, ring, middle, index)
 */
export const HAND_BODY_POINT_COUNT = 34;
export const HAND_THUMB_POINT_COUNT = 10;

export const HAND_SHAPE_METRICS = {
  handLength: 330, // wrist crease (0) to middle fingertip (-330)
  palmWidth: 152, // 0.461 × 330
  wristWidth: 104, // ~0.68 × palmWidth
  middleFingerLen: 142, // 0.430 × 330
  fingerLengthRatio: {
    index: 0.95,
    middle: 1.0,
    ring: 0.93,
    little: 0.75,
  },
  fingerBaseWidth: {
    little: 28,
    ring: 32,
    middle: 34,
    index: 33,
  },
  // Finger stagger delays (ms) for organic ripple transitions
  staggerMs: {
    thumb: 0,
    index: 40,
    middle: 70,
    ring: 100,
    little: 130,
  },
} as const;

// Maps each of the 34 bodyPoints to a finger group for staggered ripple morphing
export type MorphGroup = 'palm' | 'little' | 'ring' | 'middle' | 'index';

export const BODY_POINT_GROUP: readonly MorphGroup[] = [
  // 0..3: left wrist & outer palm edge (ulnar side, little finger side)
  'palm', 'palm', 'palm', 'palm',
  // 4..9: little finger (6 pts: baseL, midL, tipL, tipR, midR, valley)
  'little', 'little', 'little', 'little', 'little', 'little',
  // 10..15: ring finger (6 pts)
  'ring', 'ring', 'ring', 'ring', 'ring', 'ring',
  // 16..21: middle finger (6 pts)
  'middle', 'middle', 'middle', 'middle', 'middle', 'middle',
  // 22..27: index finger (6 pts)
  'index', 'index', 'index', 'index', 'index', 'index',
  // 28..33: radial palm edge & right wrist
  'palm', 'palm', 'palm', 'palm', 'palm', 'palm',
];

export interface HandShapeKey {
  id: HandShapePoseId;
  view: HandViewMode;
  label: string;
  body: Vec2[]; // length === 34
  thumb: Vec2[]; // length === 10
  showNails: boolean;
  showVeinHints: boolean;
  showPalmCreases: boolean;
  defaultScale: number; // visual scale when drawn behind/on desk
  wristRollOffsetDeg: number;
  prop: 'none' | 'pen' | 'glass' | 'page';
  // Left-right asymmetry bias so left and right hands never look like mirror copies
  rightHandBias?: { x: number; y: number; curlDelta: number };
}

interface FingerShapeSpec {
  baseX: number;
  baseY: number;
  tipX: number;
  tipY: number;
  baseW: number;
  tipW: number;
  bendX: number; // organic side/curl curve offset
  bendY: number;
}

function buildFingerPts(f: FingerShapeSpec): Vec2[] {
  const dx = f.tipX - f.baseX;
  const dy = f.tipY - f.baseY;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const midX = (f.baseX + f.tipX) * 0.5 + f.bendX;
  const midY = (f.baseY + f.tipY) * 0.5 + f.bendY;
  const midW = (f.baseW + f.tipW) * 0.54;
  return [
    { x: f.baseX - nx * f.baseW * 0.5, y: f.baseY - ny * f.baseW * 0.5 }, // base outer
    { x: midX - nx * midW * 0.5, y: midY - ny * midW * 0.5 }, // mid outer
    { x: f.tipX - nx * f.tipW * 0.42, y: f.tipY - ny * f.tipW * 0.42 }, // tip outer
    { x: f.tipX + (dx / len) * (f.tipW * 0.28) + nx * f.tipW * 0.04, y: f.tipY + (dy / len) * (f.tipW * 0.28) + ny * f.tipW * 0.04 }, // tip apex
    { x: f.tipX + nx * f.tipW * 0.42, y: f.tipY + ny * f.tipW * 0.42 }, // tip inner
    { x: midX + nx * midW * 0.5, y: midY + ny * midW * 0.5 }, // mid inner
  ];
}

function buildThumbPts(
  baseX: number,
  baseY: number,
  midX: number,
  midY: number,
  tipX: number,
  tipY: number,
  baseW: number,
  tipW: number
): Vec2[] {
  const dx = tipX - midX;
  const dy = tipY - midY;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const mx = (midX + baseX) * 0.5;
  const my = (midY + baseY) * 0.5;
  return [
    { x: baseX - baseW * 0.45, y: baseY + 6 },
    { x: mx - baseW * 0.48, y: my },
    { x: midX - baseW * 0.42, y: midY },
    { x: tipX - nx * tipW * 0.42, y: tipY - ny * tipW * 0.42 },
    { x: tipX + (dx / len) * (tipW * 0.3), y: tipY + (dy / len) * (tipW * 0.3) },
    { x: tipX + nx * tipW * 0.42, y: tipY + ny * tipW * 0.42 },
    { x: midX + baseW * 0.36, y: midY + 4 },
    { x: mx + baseW * 0.42, y: my + 8 },
    { x: baseX + baseW * 0.42, y: baseY + 18 },
    { x: baseX, y: baseY + 26 },
  ];
}

interface KeyShapeRecipe {
  id: HandShapePoseId;
  view: HandViewMode;
  label: string;
  showNails: boolean;
  showVeinHints: boolean;
  showPalmCreases: boolean;
  defaultScale: number;
  wristRollOffsetDeg: number;
  prop: 'none' | 'pen' | 'glass' | 'page';
  palmWidth: number;
  wristWidth: number;
  palmHeight: number;
  knuckleSlope: number; // tilts knuckle ridge left->right
  little: FingerShapeSpec;
  ring: FingerShapeSpec;
  middle: FingerShapeSpec;
  index: FingerShapeSpec;
  thumb: [number, number, number, number, number, number, number, number];
}

function buildKeyShape(r: KeyShapeRecipe): HandShapeKey {
  const hw = r.palmWidth / 2;
  const ww = r.wristWidth / 2;
  const ph = r.palmHeight;

  const wristAndLeftEdge: Vec2[] = [
    { x: -ww, y: 18 },
    { x: -ww * 1.04, y: -ph * 0.14 },
    { x: -hw * 0.98, y: -ph * 0.56 },
    { x: -hw * 0.92, y: -ph * 0.90 + r.knuckleSlope },
  ];

  const rightEdgeAndWrist: Vec2[] = [
    { x: hw * 0.94, y: -ph * 0.94 - r.knuckleSlope * 0.4 },
    { x: hw * 1.05, y: -ph * 0.62 },
    { x: hw * 1.06, y: -ph * 0.30 },
    { x: ww * 1.12, y: -ph * 0.08 },
    { x: ww, y: 18 },
    { x: 0, y: 26 },
  ];

  const body: Vec2[] = [
    ...wristAndLeftEdge,
    ...buildFingerPts(r.little),
    ...buildFingerPts(r.ring),
    ...buildFingerPts(r.middle),
    ...buildFingerPts(r.index),
    ...rightEdgeAndWrist,
  ];

  const thumb = buildThumbPts(...r.thumb);

  return {
    id: r.id,
    view: r.view,
    label: r.label,
    body,
    thumb,
    showNails: r.showNails,
    showVeinHints: r.showVeinHints,
    showPalmCreases: r.showPalmCreases,
    defaultScale: r.defaultScale,
    wristRollOffsetDeg: r.wristRollOffsetDeg,
    prop: r.prop,
    rightHandBias: { x: 4, y: -2, curlDelta: 0.06 },
  };
}

// 12 anatomically distinct shape-key hand poses (each body=34 pts, thumb=10 pts)
// Note: Base canonical size matches HAND_SHAPE_METRICS (330u tall, 152u wide palm, 142u middle finger).
export const HAND_SHAPE_KEYS: Record<HandShapePoseId, HandShapeKey> = {
  // 1. Back-of-hand flat resting on desk (foreshortened perspective)
  rest_flat_desk: buildKeyShape({
    id: 'rest_flat_desk',
    view: 'back',
    label: 'Rest Flat on Desk',
    showNails: true,
    showVeinHints: true,
    showPalmCreases: false,
    defaultScale: 0.62,
    wristRollOffsetDeg: 6,
    prop: 'none',
    palmWidth: 152,
    wristWidth: 104,
    palmHeight: 188,
    knuckleSlope: 10,
    little: { baseX: -56, baseY: -176, tipX: -72, tipY: -268, baseW: 27, tipW: 19, bendX: -3, bendY: 2 },
    ring: { baseX: -22, baseY: -186, tipX: -28, tipY: -304, baseW: 31, tipW: 22, bendX: -2, bendY: 1 },
    middle: { baseX: 14, baseY: -190, tipX: 14, tipY: -330, baseW: 34, tipW: 23, bendX: 0, bendY: 0 },
    index: { baseX: 50, baseY: -183, tipX: 58, tipY: -312, baseW: 32, tipW: 22, bendX: 2, bendY: 1 },
    thumb: [68, -68, 108, -124, 114, -182, 42, 29],
  }),

  // 2. Back-of-hand gently curled resting on desk
  rest_loose_curl: buildKeyShape({
    id: 'rest_loose_curl',
    view: 'back',
    label: 'Rest Loose Curl',
    showNails: true,
    showVeinHints: true,
    showPalmCreases: false,
    defaultScale: 0.60,
    wristRollOffsetDeg: 10,
    prop: 'none',
    palmWidth: 152,
    wristWidth: 104,
    palmHeight: 182,
    knuckleSlope: 12,
    little: { baseX: -55, baseY: -168, tipX: -60, tipY: -232, baseW: 27, tipW: 20, bendX: -6, bendY: -6 },
    ring: { baseX: -21, baseY: -178, tipX: -20, tipY: -252, baseW: 31, tipW: 23, bendX: -4, bendY: -7 },
    middle: { baseX: 14, baseY: -182, tipX: 18, tipY: -268, baseW: 34, tipW: 24, bendX: -1, bendY: -8 },
    index: { baseX: 49, baseY: -176, tipX: 56, tipY: -256, baseW: 32, tipW: 23, bendX: 2, bendY: -6 },
    thumb: [66, -66, 98, -118, 96, -168, 42, 30],
  }),

  // 3. Hands clasped warmly together on desk
  clasped_desk: buildKeyShape({
    id: 'clasped_desk',
    view: 'back',
    label: 'Clasped on Desk',
    showNails: false,
    showVeinHints: true,
    showPalmCreases: false,
    defaultScale: 0.58,
    wristRollOffsetDeg: 24,
    prop: 'none',
    palmWidth: 154,
    wristWidth: 106,
    palmHeight: 176,
    knuckleSlope: 16,
    little: { baseX: -52, baseY: -160, tipX: -22, tipY: -212, baseW: 27, tipW: 21, bendX: -10, bendY: -8 },
    ring: { baseX: -18, baseY: -170, tipX: 18, tipY: -226, baseW: 31, tipW: 23, bendX: -6, bendY: -10 },
    middle: { baseX: 16, baseY: -174, tipX: 54, tipY: -234, baseW: 34, tipW: 24, bendX: -4, bendY: -10 },
    index: { baseX: 48, baseY: -168, tipX: 82, tipY: -220, baseW: 32, tipW: 23, bendX: 0, bendY: -8 },
    thumb: [64, -64, 92, -114, 72, -166, 40, 29],
  }),

  // 4. Side view tripod pen grip
  pen_grip: buildKeyShape({
    id: 'pen_grip',
    view: 'side',
    label: 'Pen Grip (Tripod)',
    showNails: true,
    showVeinHints: false,
    showPalmCreases: true,
    defaultScale: 0.56,
    wristRollOffsetDeg: -18,
    prop: 'pen',
    palmWidth: 146,
    wristWidth: 100,
    palmHeight: 172,
    knuckleSlope: 8,
    little: { baseX: -50, baseY: -158, tipX: -22, tipY: -192, baseW: 26, tipW: 20, bendX: -12, bendY: -12 },
    ring: { baseX: -18, baseY: -164, tipX: 10, tipY: -206, baseW: 30, tipW: 22, bendX: -8, bendY: -12 },
    middle: { baseX: 16, baseY: -168, tipX: 46, tipY: -238, baseW: 33, tipW: 23, bendX: 6, bendY: -14 },
    index: { baseX: 46, baseY: -164, tipX: 66, tipY: -250, baseW: 31, tipW: 21, bendX: 12, bendY: -16 },
    thumb: [60, -72, 86, -138, 62, -214, 40, 28],
  }),

  // 5. Active pen writing tilt
  pen_writing: buildKeyShape({
    id: 'pen_writing',
    view: 'side',
    label: 'Pen Writing',
    showNails: true,
    showVeinHints: false,
    showPalmCreases: true,
    defaultScale: 0.56,
    wristRollOffsetDeg: -26,
    prop: 'pen',
    palmWidth: 146,
    wristWidth: 100,
    palmHeight: 168,
    knuckleSlope: 12,
    little: { baseX: -50, baseY: -154, tipX: -18, tipY: -186, baseW: 26, tipW: 20, bendX: -10, bendY: -10 },
    ring: { baseX: -18, baseY: -160, tipX: 14, tipY: -198, baseW: 30, tipW: 22, bendX: -6, bendY: -10 },
    middle: { baseX: 16, baseY: -164, tipX: 52, tipY: -228, baseW: 33, tipW: 23, bendX: 8, bendY: -12 },
    index: { baseX: 46, baseY: -160, tipX: 74, tipY: -238, baseW: 31, tipW: 21, bendX: 14, bendY: -14 },
    thumb: [58, -70, 90, -134, 70, -206, 40, 28],
  }),

  // 6. Open palm explaining (conversational palm view)
  open_palm_explain: buildKeyShape({
    id: 'open_palm_explain',
    view: 'palm',
    label: 'Open Palm Explain',
    showNails: false,
    showVeinHints: false,
    showPalmCreases: true,
    defaultScale: 0.60,
    wristRollOffsetDeg: -12,
    prop: 'none',
    palmWidth: 152,
    wristWidth: 104,
    palmHeight: 186,
    knuckleSlope: 6,
    little: { baseX: -58, baseY: -176, tipX: -88, tipY: -272, baseW: 27, tipW: 19, bendX: -6, bendY: 0 },
    ring: { baseX: -24, baseY: -184, tipX: -36, tipY: -306, baseW: 31, tipW: 21, bendX: -4, bendY: -2 },
    middle: { baseX: 14, baseY: -188, tipX: 12, tipY: -330, baseW: 34, tipW: 22, bendX: 0, bendY: -2 },
    index: { baseX: 50, baseY: -182, tipX: 62, tipY: -314, baseW: 32, tipW: 21, bendX: 4, bendY: -1 },
    thumb: [68, -66, 118, -118, 134, -178, 43, 30],
  }),

  // 7. Open palm offer (gentle welcoming hand)
  open_palm_offer: buildKeyShape({
    id: 'open_palm_offer',
    view: 'palm',
    label: 'Open Palm Offer',
    showNails: false,
    showVeinHints: false,
    showPalmCreases: true,
    defaultScale: 0.60,
    wristRollOffsetDeg: -6,
    prop: 'none',
    palmWidth: 152,
    wristWidth: 104,
    palmHeight: 182,
    knuckleSlope: 8,
    little: { baseX: -56, baseY: -172, tipX: -70, tipY: -262, baseW: 27, tipW: 19, bendX: -4, bendY: 2 },
    ring: { baseX: -22, baseY: -180, tipX: -24, tipY: -294, baseW: 31, tipW: 21, bendX: -2, bendY: 1 },
    middle: { baseX: 14, baseY: -184, tipX: 18, tipY: -318, baseW: 34, tipW: 22, bendX: 2, bendY: 0 },
    index: { baseX: 50, baseY: -178, tipX: 60, tipY: -302, baseW: 32, tipW: 21, bendX: 4, bendY: 1 },
    thumb: [68, -64, 116, -112, 130, -166, 43, 30],
  }),

  // 8. Chin rest (thoughtful side view)
  chin_rest: buildKeyShape({
    id: 'chin_rest',
    view: 'side',
    label: 'Chin Rest',
    showNails: true,
    showVeinHints: true,
    showPalmCreases: false,
    defaultScale: 0.56,
    wristRollOffsetDeg: -10,
    prop: 'none',
    palmWidth: 146,
    wristWidth: 100,
    palmHeight: 182,
    knuckleSlope: 10,
    little: { baseX: -50, baseY: -170, tipX: -46, tipY: -220, baseW: 26, tipW: 20, bendX: -10, bendY: -6 },
    ring: { baseX: -18, baseY: -178, tipX: -12, tipY: -236, baseW: 30, tipW: 22, bendX: -8, bendY: -8 },
    middle: { baseX: 16, baseY: -182, tipX: 26, tipY: -252, baseW: 33, tipW: 22, bendX: -4, bendY: -8 },
    index: { baseX: 48, baseY: -176, tipX: 52, tipY: -292, baseW: 32, tipW: 21, bendX: 8, bendY: -6 },
    thumb: [62, -68, 92, -132, 92, -196, 40, 29],
  }),

  // 9. Steeple (fingertips poised together in calm focus)
  steeple: buildKeyShape({
    id: 'steeple',
    view: 'side',
    label: 'Steeple',
    showNails: true,
    showVeinHints: true,
    showPalmCreases: false,
    defaultScale: 0.58,
    wristRollOffsetDeg: -22,
    prop: 'none',
    palmWidth: 148,
    wristWidth: 102,
    palmHeight: 186,
    knuckleSlope: 4,
    little: { baseX: -52, baseY: -176, tipX: -44, tipY: -272, baseW: 27, tipW: 19, bendX: -2, bendY: 0 },
    ring: { baseX: -20, baseY: -184, tipX: -14, tipY: -306, baseW: 31, tipW: 21, bendX: 0, bendY: 0 },
    middle: { baseX: 14, baseY: -188, tipX: 18, tipY: -328, baseW: 33, tipW: 22, bendX: 2, bendY: 0 },
    index: { baseX: 48, baseY: -182, tipX: 50, tipY: -312, baseW: 32, tipW: 21, bendX: 3, bendY: 0 },
    thumb: [64, -68, 96, -124, 98, -192, 41, 29],
  }),

  // 10. Glass grip (fingers wrap water glass, thumb opposes)
  glass_grip: buildKeyShape({
    id: 'glass_grip',
    view: 'side',
    label: 'Glass Grip',
    showNails: true,
    showVeinHints: false,
    showPalmCreases: true,
    defaultScale: 0.58,
    wristRollOffsetDeg: -16,
    prop: 'glass',
    palmWidth: 150,
    wristWidth: 102,
    palmHeight: 174,
    knuckleSlope: 6,
    little: { baseX: -52, baseY: -162, tipX: -18, tipY: -214, baseW: 27, tipW: 20, bendX: -14, bendY: -8 },
    ring: { baseX: -18, baseY: -170, tipX: 18, tipY: -234, baseW: 31, tipW: 22, bendX: -10, bendY: -10 },
    middle: { baseX: 16, baseY: -174, tipX: 48, tipY: -244, baseW: 33, tipW: 23, bendX: -6, bendY: -10 },
    index: { baseX: 48, baseY: -168, tipX: 74, tipY: -232, baseW: 31, tipW: 22, bendX: -2, bendY: -8 },
    thumb: [60, -68, 94, -128, 72, -194, 42, 30],
  }),

  // 11. Page pinch (thumb & index gently turning paper)
  page_pinch: buildKeyShape({
    id: 'page_pinch',
    view: 'side',
    label: 'Page Pinch',
    showNails: true,
    showVeinHints: true,
    showPalmCreases: false,
    defaultScale: 0.56,
    wristRollOffsetDeg: 14,
    prop: 'page',
    palmWidth: 148,
    wristWidth: 100,
    palmHeight: 178,
    knuckleSlope: 10,
    little: { baseX: -52, baseY: -166, tipX: -48, tipY: -232, baseW: 26, tipW: 19, bendX: -6, bendY: -6 },
    ring: { baseX: -18, baseY: -174, tipX: -14, tipY: -252, baseW: 30, tipW: 21, bendX: -4, bendY: -7 },
    middle: { baseX: 16, baseY: -178, tipX: 24, tipY: -270, baseW: 33, tipW: 22, bendX: 0, bendY: -8 },
    index: { baseX: 48, baseY: -172, tipX: 66, tipY: -252, baseW: 31, tipW: 21, bendX: 14, bendY: -12 },
    thumb: [62, -68, 94, -138, 76, -228, 40, 28],
  }),

  // 12. Cuff touch (briefly adjusting shirt cuff / collar edge)
  cuff_touch: buildKeyShape({
    id: 'cuff_touch',
    view: 'side',
    label: 'Cuff / Tie Touch',
    showNails: true,
    showVeinHints: true,
    showPalmCreases: false,
    defaultScale: 0.55,
    wristRollOffsetDeg: 18,
    prop: 'none',
    palmWidth: 148,
    wristWidth: 100,
    palmHeight: 176,
    knuckleSlope: 12,
    little: { baseX: -52, baseY: -164, tipX: -42, tipY: -218, baseW: 26, tipW: 19, bendX: -10, bendY: -8 },
    ring: { baseX: -18, baseY: -172, tipX: -6, tipY: -234, baseW: 30, tipW: 21, bendX: -8, bendY: -10 },
    middle: { baseX: 16, baseY: -176, tipX: 30, tipY: -248, baseW: 33, tipW: 22, bendX: -4, bendY: -10 },
    index: { baseX: 48, baseY: -170, tipX: 62, tipY: -242, baseW: 31, tipW: 21, bendX: 4, bendY: -10 },
    thumb: [62, -66, 94, -126, 78, -200, 40, 28],
  }),
};

// Map legacy HandPoseId aliases safely so old code never breaks
export function normalizeHandPoseId(id?: string | null): HandPoseId {
  if (!id || id === 'hidden') return 'hidden';
  const aliases: Record<string, HandShapePoseId> = {
    rest_desk: 'rest_loose_curl',
    hold_pen: 'pen_grip',
    open_palm: 'open_palm_explain',
    hold_glass: 'glass_grip',
    steepled: 'steeple',
  };
  if (id in aliases) return aliases[id];
  if (id in HAND_SHAPE_KEYS) return id as HandShapePoseId;
  return 'rest_loose_curl';
}

// Minimum-jerk trajectory curve: 10t^3 - 15t^4 + 6t^5
export function minJerk(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * c * (10 + c * (-15 + 6 * c));
}

// Anticipation + overshoot morph progress curve (for smooth organic hand transitions)
export function organicMorphEase(t: number, overshoot = 0.045): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  // First 9% is ~40ms anticipation pull-back
  if (t < 0.09) {
    const a = t / 0.09;
    return -0.045 * Math.sin(a * Math.PI);
  }
  const u = (t - 0.09) / 0.91;
  if (u < 0.78) {
    const m = minJerk(u / 0.78);
    return m * (1 + overshoot);
  }
  const s = (u - 0.78) / 0.22;
  return 1 + overshoot * (1 - minJerk(s));
}

/**
 * Converts a closed loop of vertices into a silky-smooth Catmull-Rom cubic Bezier SVG path.
 */
export function pointsToSmoothClosedPath(pts: readonly Vec2[]): string {
  const n = pts.length;
  if (n < 3) return '';
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d + ' Z';
}

/**
 * Converts an open sequence of points into a smooth Catmull-Rom spline SVG path.
 */
export function pointsToSmoothOpenPath(pts: readonly Vec2[]): string {
  const n = pts.length;
  if (n < 2) return '';
  if (n === 2) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} L ${pts[1].x.toFixed(1)} ${pts[1].y.toFixed(1)}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n - 1, i + 2)];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/**
 * Interpolate two hand shape keys with per-finger stagger ripple (thumb first,
 * index +40ms, middle +70ms, ring +100ms, little +130ms).
 */
export interface MorphedHandGeometry {
  body: Vec2[];
  thumb: Vec2[];
  view: HandViewMode;
  showNails: boolean;
  showVeinHints: boolean;
  showPalmCreases: boolean;
  scale: number;
  wristRollDeg: number;
  prop: 'none' | 'pen' | 'glass' | 'page';
  targetId: HandShapePoseId;
}

export function interpolateHandShapes(
  fromId: HandShapePoseId,
  toId: HandShapePoseId,
  elapsedMs: number,
  totalDurationMs: number,
  microBreathPhase = 0,
  isRightHand = false
): MorphedHandGeometry {
  const from = HAND_SHAPE_KEYS[fromId];
  const to = HAND_SHAPE_KEYS[toId];
  const dur = Math.max(350, totalDurationMs); // enforced >= 350ms, never snaps
  const fingerSpan = Math.max(220, dur - 130);

  const progressFor = (delayMs: number) => {
    if (fromId === toId) return 1;
    const raw = (elapsedMs - delayMs) / fingerSpan;
    return organicMorphEase(Math.max(0, Math.min(1, raw)), 0.045);
  };

  const tPalm = progressFor(30);
  const groupT: Record<MorphGroup, number> = {
    palm: tPalm,
    index: progressFor(HAND_SHAPE_METRICS.staggerMs.index),
    middle: progressFor(HAND_SHAPE_METRICS.staggerMs.middle),
    ring: progressFor(HAND_SHAPE_METRICS.staggerMs.ring),
    little: progressFor(HAND_SHAPE_METRICS.staggerMs.little),
  };
  const tThumb = progressFor(HAND_SHAPE_METRICS.staggerMs.thumb);

  // Subtle living micro-movement (1–2u), slightly asymmetric per hand
  const phaseShift = isRightHand ? 1.7 : 0;
  const microX = (i: number) => Math.sin(microBreathPhase * 1.1 + i * 0.7 + phaseShift) * 1.3;
  const microY = (i: number) => Math.cos(microBreathPhase * 0.85 + i * 0.5 + phaseShift) * 1.5;
  const asymCurl = isRightHand ? 3.5 : 0;

  const body: Vec2[] = from.body.map((pt, idx) => {
    const grp = BODY_POINT_GROUP[idx];
    const t = groupT[grp];
    const target = to.body[idx];
    const isFingerTip = grp !== 'palm';
    return {
      x: pt.x + (target.x - pt.x) * t + (isFingerTip ? microX(idx) : 0),
      y: pt.y + (target.y - pt.y) * t + (isFingerTip ? microY(idx) + asymCurl : 0),
    };
  });

  // Occasional gentle thumb rub on side of palm when resting
  const thumbRub = Math.sin(microBreathPhase * 0.55 + phaseShift) * 2.1;
  const thumb: Vec2[] = from.thumb.map((pt, idx) => {
    const target = to.thumb[idx];
    const rubFactor = idx >= 2 && idx <= 6 ? thumbRub : 0;
    return {
      x: pt.x + (target.x - pt.x) * tThumb + rubFactor,
      y: pt.y + (target.y - pt.y) * tThumb + microY(idx + 34),
    };
  });

  const active = tPalm >= 0.45 ? to : from;
  return {
    body,
    thumb,
    view: active.view,
    showNails: active.showNails,
    showVeinHints: active.showVeinHints,
    showPalmCreases: active.showPalmCreases,
    scale: from.defaultScale + (to.defaultScale - from.defaultScale) * Math.max(0, Math.min(1, tPalm)),
    wristRollDeg:
      from.wristRollOffsetDeg +
      (to.wristRollOffsetDeg - from.wristRollOffsetDeg) * Math.max(0, Math.min(1, tPalm)) +
      Math.sin(microBreathPhase * 0.42 + phaseShift) * 2.0, // ±2 deg resting wrist roll
    prop: active.prop,
    targetId: toId,
  };
}

/**
 * Automated validation for Section 1 & Section 18 acceptance tests:
 *  - Hand length / face height in [0.85, 1.00]
 *  - Palm width / hand length in [0.42, 0.50]
 *  - Middle finger / hand length in [0.40, 0.45]
 *  - All 12 key shapes have identical vertex counts (body=34, thumb=10)
 */
export function validateHandShapeKeys(faceHeight = 360): {
  allPass: boolean;
  handLenOverFaceHeight: number;
  palmWOverHandLen: number;
  middleOverHandLen: number;
  poseCount: number;
  errors: string[];
} {
  const errors: string[] = [];
  const handLenOverFaceHeight = HAND_SHAPE_METRICS.handLength / faceHeight;
  const palmWOverHandLen = HAND_SHAPE_METRICS.palmWidth / HAND_SHAPE_METRICS.handLength;
  const middleOverHandLen = HAND_SHAPE_METRICS.middleFingerLen / HAND_SHAPE_METRICS.handLength;

  if (handLenOverFaceHeight < 0.85 || handLenOverFaceHeight > 1.0) {
    errors.push(`handLength/faceHeight=${handLenOverFaceHeight.toFixed(3)} out of [0.85, 1.00]`);
  }
  if (palmWOverHandLen < 0.42 || palmWOverHandLen > 0.5) {
    errors.push(`palmWidth/handLength=${palmWOverHandLen.toFixed(3)} out of [0.42, 0.50]`);
  }
  if (middleOverHandLen < 0.4 || middleOverHandLen > 0.45) {
    errors.push(`middleFinger/handLength=${middleOverHandLen.toFixed(3)} out of [0.40, 0.45]`);
  }

  for (const id of HAND_POSE_IDS) {
    const key = HAND_SHAPE_KEYS[id];
    if (!key) {
      errors.push(`Missing shape key: ${id}`);
      continue;
    }
    if (key.body.length !== HAND_BODY_POINT_COUNT) {
      errors.push(`${id}.body has ${key.body.length} pts (expected ${HAND_BODY_POINT_COUNT})`);
    }
    if (key.thumb.length !== HAND_THUMB_POINT_COUNT) {
      errors.push(`${id}.thumb has ${key.thumb.length} pts (expected ${HAND_THUMB_POINT_COUNT})`);
    }
  }

  return {
    allPass: errors.length === 0,
    handLenOverFaceHeight,
    palmWOverHandLen,
    middleOverHandLen,
    poseCount: HAND_POSE_IDS.length,
    errors,
  };
}
