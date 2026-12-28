import type { JudgeId } from '@/src/types';

export type CharacterSlug = 'ananya' | 'rohan' | 'nandhini' | 'karthik';
export type PortraitFrameKey = 'base' | 'mid' | 'open' | 'round' | 'blink';
export type MouthShape = 'closed' | 'mid' | 'open' | 'round';

/** Fixed 16:9 unified stage coordinate system (1600×900). */
export const STAGE_W = 1600;
export const STAGE_H = 900;
/** Default desk top edge: ~72% of stage height (y = 648px). */
export const DESK_TOP_Y = 648;
/** Strict cap: never enlarge any portrait beyond 1.5× its natural pixel size. */
export const MAX_NATURAL_ENLARGEMENT = 1.5;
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
  /** Multiplier applied on top of baseline stage framing (0.7..1.5, hard-capped to <=1.5× natural pixels) */
  scale: number;
  /** Horizontal nudge in stage pixels (-220..220) */
  offsetX: number;
  /** Vertical nudge in stage pixels (-220..220) */
  offsetY: number;
  /** Desk top surface Y coordinate on the 1600×900 stage (540..720, default 648 = 72%) */
  deskTopY: number;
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
 * Pixel-measured baseline framing on the 1600×900 stage (desk top = 648px / 72%):
 * - Every character stays strictly <= 1.5× their natural pixels.
 * - Flat cropped bottom edge sits >= 12px behind the desk (bottom >= 660px).
 * - Ananya's clasped hands (91.5%..99.8%) rest just above y=648px (~30px visible).
 * - Note: karthik.png (399×374) has only 140px below the eyes; at the strict 1.5× cap (598×561),
 *   seating his bottom 12px behind y=648 puts his eyes at y=450px (50%). Admin can adjust deskTopY per character.
 */
export const BASE_FRAME_PLACEMENT: Record<CharacterSlug, { w: number; h: number; top: number; eyeY: number; naturalScale: number }> = {
  // ananya: 600×647 * 0.98 = 588×634, top=38 -> eye=291px (32.3%), handsStart=618px (30px above desk 648), bottom=672px (24px behind desk)
  ananya: { w: 588, h: 634, top: 38, eyeY: 0.399, naturalScale: 0.98 },
  // rohan: 480×313 * 1.50 = 720×470, top=190 -> eye=318px (35.3%), bottom=660px (12px behind desk)
  rohan: { w: 720, h: 470, top: 190, eyeY: 0.273, naturalScale: 1.5 },
  // nandhini: 477×474 * 1.46 = 696×692, top=-28 -> eye=346px (38.5%), bottom=664px (16px behind desk)
  nandhini: { w: 696, h: 692, top: -28, eyeY: 0.541, naturalScale: 1.46 },
  // karthik: 399×374 * 1.50 = 598×561, top=99 -> eye=450px (50.0%), bottom=660px (12px behind desk)
  karthik: { w: 598, h: 561, top: 99, eyeY: 0.626, naturalScale: 1.5 },
};

export const DEFAULT_PORTRAIT_CALIBRATION: Record<CharacterSlug, PortraitCalibration> = {
  ananya: {
    scale: 1,
    offsetX: -6,
    offsetY: 0,
    deskTopY: DESK_TOP_Y,
    mouthCx: 51.1,
    mouthCy: 50.4,
    mouthRx: 9.0,
    mouthRy: 5.8,
    eyeCx: 51.0,
    eyeCy: 39.9,
    eyeRx: 14.8,
    eyeRy: 4.8,
    softCore: 54,
    delayMs: 0,
    lipSyncEnabled: true,
  },
  rohan: {
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    deskTopY: DESK_TOP_Y,
    mouthCx: 50.3,
    mouthCy: 43.3,
    mouthRx: 9.0,
    mouthRy: 8.2,
    eyeCx: 50.2,
    eyeCy: 27.3,
    eyeRx: 14.6,
    eyeRy: 7.4,
    softCore: 54,
    delayMs: 0,
    lipSyncEnabled: true,
  },
  nandhini: {
    scale: 1,
    offsetX: -6,
    offsetY: 0,
    deskTopY: DESK_TOP_Y,
    mouthCx: 50.6,
    mouthCy: 65.4,
    mouthRx: 8.0,
    mouthRy: 6.2,
    eyeCx: 51.6,
    eyeCy: 54.1,
    eyeRx: 14.2,
    eyeRy: 5.2,
    softCore: 54,
    delayMs: 0,
    lipSyncEnabled: true,
  },
  karthik: {
    scale: 1,
    offsetX: -8,
    offsetY: 0,
    deskTopY: DESK_TOP_Y,
    mouthCx: 51.7,
    mouthCy: 72.3,
    mouthRx: 8.4,
    mouthRy: 6.4,
    eyeCx: 50.8,
    eyeCy: 62.6,
    eyeRx: 13.0,
    eyeRy: 4.8,
    softCore: 54,
    delayMs: 0,
    lipSyncEnabled: true,
  },
};

function clampNum(v: unknown, fallback: number, min: number, max: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function getMaxAllowedCalScale(slug: CharacterSlug): number {
  const nat = CHARACTER_NATURAL_SIZE[slug];
  const base = BASE_FRAME_PLACEMENT[slug];
  return Number(((nat.w * MAX_NATURAL_ENLARGEMENT) / base.w).toFixed(2));
}

export function sanitizePortraitCalibrationEntry(
  slug: CharacterSlug,
  raw: Partial<PortraitCalibration> | undefined
): PortraitCalibration {
  const d = DEFAULT_PORTRAIT_CALIBRATION[slug];
  if (!raw || typeof raw !== 'object') return { ...d };
  const maxScale = Math.max(1, getMaxAllowedCalScale(slug));
  return {
    scale: clampNum(raw.scale, d.scale, 0.7, maxScale),
    offsetX: clampNum(raw.offsetX, d.offsetX, -220, 220),
    offsetY: clampNum(raw.offsetY, d.offsetY, -220, 220),
    deskTopY: clampNum(raw.deskTopY, d.deskTopY, 540, 720),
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
  naturalScale: number;
  wasCapped: boolean;
} {
  const nat = CHARACTER_NATURAL_SIZE[slug];
  const base = BASE_FRAME_PLACEMENT[slug];
  const maxW = nat.w * MAX_NATURAL_ENLARGEMENT;
  const rawW = base.w * cal.scale;
  const wasCapped = rawW > maxW + 0.5;
  const width = Math.min(rawW, maxW);
  const scaleFactor = width / base.w;
  const height = base.h * scaleFactor;
  // Scale around bottom-center so bottom edge stays tucked behind the desk
  const baseBottom = base.top + base.h;
  const top = baseBottom - height + cal.offsetY;
  const left = STAGE_W / 2 - width / 2 + cal.offsetX;
  return { left, top, width, height, naturalScale: width / nat.w, wasCapped };
}

export function buildSoftEllipseMask(cx: number, cy: number, rx: number, ry: number, corePct: number): string {
  const c = Math.max(25, Math.min(80, corePct));
  return `radial-gradient(ellipse ${rx}% ${ry}% at ${cx}% ${cy}%, #000 ${c}%, rgba(0,0,0,0.45) ${Math.min(92, c + 24)}%, transparent 100%)`;
}
