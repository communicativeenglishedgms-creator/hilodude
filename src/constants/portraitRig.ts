import type { JudgeId } from '@/src/types';

export type CharacterSlug = 'ananya' | 'rohan' | 'nandhini' | 'karthik';
export type PortraitFrameKey = 'base' | 'mid' | 'open' | 'round' | 'blink';
export type MouthShape = 'closed' | 'mid' | 'open' | 'round';

export const STAGE_W = 1280;
export const STAGE_H = 720;
export const DESK_TOP_Y = 616; // 85.6% of stage height — hides flat bottoms while keeping Ananya's hands visible
export const OFFICE_BG_URL = '/assets/interview/office.png';

export const CHARACTER_SLUGS: CharacterSlug[] = ['ananya', 'rohan', 'nandhini', 'karthik'];

export const INTERVIEW_FRAME_URLS: Record<CharacterSlug, Record<PortraitFrameKey, string>> = {
  ananya: {
    base: '/assets/interview/ananya.png',
    mid: '/assets/interview/ananya_mid.png',
    open: '/assets/interview/ananya_open.png',
    round: '/assets/interview/ananya_round.png',
    blink: '/assets/interview/ananya_blink.png',
  },
  rohan: {
    base: '/assets/interview/rohan.png',
    mid: '/assets/interview/rohan_mid.png',
    open: '/assets/interview/rohan_open.png',
    round: '/assets/interview/rohan_round.png',
    blink: '/assets/interview/rohan_blink.png',
  },
  nandhini: {
    base: '/assets/interview/nandhini.png',
    mid: '/assets/interview/nandhini_mid.png',
    open: '/assets/interview/nandhini_open.png',
    round: '/assets/interview/nandhini_round.png',
    blink: '/assets/interview/nandhini_blink.png',
  },
  karthik: {
    base: '/assets/interview/karthik.png',
    mid: '/assets/interview/karthik_mid.png',
    open: '/assets/interview/karthik_open.png',
    round: '/assets/interview/karthik_round.png',
    blink: '/assets/interview/karthik_blink.png',
  },
};

export const INTERVIEW_PORTRAIT_FILES: Record<CharacterSlug, string> = {
  ananya: INTERVIEW_FRAME_URLS.ananya.base,
  rohan: INTERVIEW_FRAME_URLS.rohan.base,
  nandhini: INTERVIEW_FRAME_URLS.nandhini.base,
  karthik: INTERVIEW_FRAME_URLS.karthik.base,
};

export const CHARACTER_NATURAL_SIZE: Record<CharacterSlug, { w: number; h: number }> = {
  ananya: { w: 600, h: 647 },
  rohan: { w: 480, h: 313 },
  nandhini: { w: 477, h: 474 },
  karthik: { w: 399, h: 374 },
};

export const CHARACTER_TO_JUDGE_ID: Record<CharacterSlug, JudgeId> = {
  ananya: 'judge_female',
  rohan: 'judge_male',
  nandhini: 'judge_prof',
  karthik: 'judge_karthik',
};

export function mapJudgeToSlug(judgeId: JudgeId): CharacterSlug {
  if (judgeId === 'judge_karthik') return 'karthik';
  if (judgeId === 'judge_male' || judgeId === 'judge_imran' || judgeId === 'judge_harpreet') return 'rohan';
  if (judgeId === 'judge_prof' || judgeId === 'judge_meera' || judgeId === 'judge_lakshmi') return 'nandhini';
  return 'ananya';
}

export interface PortraitCalibration {
  /** Multiplier applied on top of baseline stage framing (0.7..1.4) */
  scale: number;
  /** Horizontal nudge in stage pixels (-180..180) */
  offsetX: number;
  /** Vertical nudge in stage pixels (-180..180) */
  offsetY: number;
  /** Soft-edged mouth mask center X (% of frame width) */
  mouthCx: number;
  /** Soft-edged mouth mask center Y (% of frame height) */
  mouthCy: number;
  /** Soft-edged mouth mask horizontal radius (% of frame width) */
  mouthRx: number;
  /** Soft-edged mouth mask vertical radius (% of frame height) */
  mouthRy: number;
  /** Soft-edged eye mask center X (% of frame width) */
  eyeCx: number;
  /** Soft-edged eye mask center Y (% of frame height) */
  eyeCy: number;
  /** Soft-edged eye mask horizontal radius (% of frame width) */
  eyeRx: number;
  /** Soft-edged eye mask vertical radius (% of frame height) */
  eyeRy: number;
  /** Inner solid mask percentage before soft edge fade (25..80) */
  softCore: number;
  /** Lip-sync timing offset in milliseconds (-150..250) */
  delayMs: number;
  /** Allow toggling overlay animation off back to still base frame if misaligned */
  lipSyncEnabled: boolean;
}

/**
 * Pixel-measured defaults from the 21 aligned transparent PNGs in public/assets/interview/.
 * Baseline frame placement keeps eye height around ~35% from stage top, faces centered,
 * bottom flat edge hidden behind the desk (y=616), and Ananya's clasped hands visible above it.
 */
export const BASE_FRAME_PLACEMENT: Record<CharacterSlug, { w: number; h: number; top: number; eyeY: number }> = {
  // ananya: 600x647, hands visible y=592..646 (91.5%..99.8%) -> ~46px visible above desk y=616
  ananya: { w: 630, h: 680, top: -52, eyeY: 0.399 },
  // rohan: 480x313 -> eye at 252px (35.0%), bottom 628px hidden 12px behind desk
  rohan: { w: 793, h: 517, top: 111, eyeY: 0.273 },
  // nandhini: 477x474 -> eye at 263px (36.5%), bottom 628px hidden 12px behind desk
  nandhini: { w: 801, h: 796, top: -168, eyeY: 0.541 },
  // karthik: 399x374 -> eye at 284px (39.5%), bottom 628px hidden 12px behind desk
  karthik: { w: 980, h: 919, top: -291, eyeY: 0.626 },
};

export const DEFAULT_PORTRAIT_CALIBRATION: Record<CharacterSlug, PortraitCalibration> = {
  ananya: {
    scale: 1,
    offsetX: -6,
    offsetY: 0,
    mouthCx: 51.1,
    mouthCy: 50.4,
    mouthRx: 8.4,
    mouthRy: 5.0,
    eyeCx: 51.0,
    eyeCy: 39.9,
    eyeRx: 14.5,
    eyeRy: 4.5,
    softCore: 52,
    delayMs: 0,
    lipSyncEnabled: true,
  },
  rohan: {
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    mouthCx: 50.3,
    mouthCy: 43.3,
    mouthRx: 8.2,
    mouthRy: 7.4,
    eyeCx: 50.2,
    eyeCy: 27.3,
    eyeRx: 14.2,
    eyeRy: 7.2,
    softCore: 52,
    delayMs: 0,
    lipSyncEnabled: true,
  },
  nandhini: {
    scale: 1,
    offsetX: -6,
    offsetY: 0,
    mouthCx: 50.6,
    mouthCy: 65.4,
    mouthRx: 7.2,
    mouthRy: 5.5,
    eyeCx: 51.6,
    eyeCy: 54.1,
    eyeRx: 13.8,
    eyeRy: 4.9,
    softCore: 52,
    delayMs: 0,
    lipSyncEnabled: true,
  },
  karthik: {
    scale: 1,
    offsetX: -8,
    offsetY: 0,
    mouthCx: 51.7,
    mouthCy: 72.3,
    mouthRx: 7.6,
    mouthRy: 5.8,
    eyeCx: 50.8,
    eyeCy: 62.6,
    eyeRx: 12.6,
    eyeRy: 4.4,
    softCore: 52,
    delayMs: 0,
    lipSyncEnabled: true,
  },
};

function clampNum(v: unknown, fallback: number, min: number, max: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function sanitizePortraitCalibrationEntry(
  slug: CharacterSlug,
  raw: Partial<PortraitCalibration> | undefined
): PortraitCalibration {
  const d = DEFAULT_PORTRAIT_CALIBRATION[slug];
  if (!raw || typeof raw !== 'object') return { ...d };
  return {
    scale: clampNum(raw.scale, d.scale, 0.7, 1.4),
    offsetX: clampNum(raw.offsetX, d.offsetX, -180, 180),
    offsetY: clampNum(raw.offsetY, d.offsetY, -180, 180),
    mouthCx: clampNum(raw.mouthCx, d.mouthCx, 20, 80),
    mouthCy: clampNum(raw.mouthCy, d.mouthCy, 15, 92),
    mouthRx: clampNum(raw.mouthRx, d.mouthRx, 2, 26),
    mouthRy: clampNum(raw.mouthRy, d.mouthRy, 2, 22),
    eyeCx: clampNum(raw.eyeCx, d.eyeCx, 20, 80),
    eyeCy: clampNum(raw.eyeCy, d.eyeCy, 10, 85),
    eyeRx: clampNum(raw.eyeRx, d.eyeRx, 4, 30),
    eyeRy: clampNum(raw.eyeRy, d.eyeRy, 2, 20),
    softCore: clampNum(raw.softCore, d.softCore, 25, 80),
    delayMs: clampNum(raw.delayMs, d.delayMs, -150, 250),
    lipSyncEnabled: typeof raw.lipSyncEnabled === 'boolean' ? raw.lipSyncEnabled : d.lipSyncEnabled,
  };
}

export function getPortraitCalibration(
  slug: CharacterSlug,
  saved?: Record<string, Partial<PortraitCalibration>> | null,
  override?: Partial<PortraitCalibration> | null
): PortraitCalibration {
  const mergedBase = sanitizePortraitCalibrationEntry(slug, saved?.[slug]);
  if (!override) return mergedBase;
  return sanitizePortraitCalibrationEntry(slug, { ...mergedBase, ...override });
}

export function computePortraitRect(slug: CharacterSlug, cal: PortraitCalibration): {
  left: number;
  top: number;
  width: number;
  height: number;
} {
  const base = BASE_FRAME_PLACEMENT[slug];
  const width = base.w * cal.scale;
  const height = base.h * cal.scale;
  // Scale around bottom-center so bottom edge stays tucked behind the desk when zooming slightly
  const baseBottom = base.top + base.h;
  const top = baseBottom - height + cal.offsetY;
  const left = STAGE_W / 2 - width / 2 + cal.offsetX;
  return { left, top, width, height };
}

export function buildSoftEllipseMask(cx: number, cy: number, rx: number, ry: number, corePct: number): string {
  const c = Math.max(25, Math.min(80, corePct));
  return `radial-gradient(ellipse ${rx}% ${ry}% at ${cx}% ${cy}%, #000 ${c}%, rgba(0,0,0,0.45) ${Math.min(92, c + 24)}%, transparent 100%)`;
}
