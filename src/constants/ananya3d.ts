export interface Ananya3DConfig {
  /** Legacy calibration fields retained for backwards compatibility with saved DB settings. */
  avatarScale: number;
  avatarY: number;
  deskY: number;
  deskZ: number;
  cameraY: number;
  cameraZ: number;
  cameraFov: number;
  keyLightIntensity: number;
  fillLightIntensity: number;
  rimLightIntensity: number;
}

/**
 * On-device voice configuration for Ananya (Kokoro TTS in Web Worker).
 * Ananya uses aligned transparent PNG portrait frames (zero GLB/3D model dependency).
 */
export const ANANYA_VOICE_CONFIG = {
  officeBg: '/assets/interview/office.png',
  fallbackImage: '/assets/interview/ananya.png',
  kokoroModelId: 'onnx-community/Kokoro-82M-v1.0-ONNX',
  kokoroVoice: 'af_heart',
  kokoroDtype: 'q8' as const,
  kokoroEstimatedMb: 85,
} as const;

/** Kept as an alias for existing imports. */
export const ANANYA_3D_ASSETS = ANANYA_VOICE_CONFIG;

export const DEFAULT_ANANYA_3D_CONFIG: Ananya3DConfig = {
  avatarScale: 1.0,
  avatarY: 0.0,
  deskY: 1.08,
  deskZ: 0.44,
  cameraY: 1.44,
  cameraZ: 2.15,
  cameraFov: 32,
  keyLightIntensity: 2.35,
  fillLightIntensity: 0.95,
  rimLightIntensity: 0.85,
};

export const ANANYA_3D_BOUNDS: Record<keyof Ananya3DConfig, [number, number]> = {
  avatarScale: [0.75, 1.35],
  avatarY: [-0.25, 0.25],
  deskY: [0.9, 1.28],
  deskZ: [0.28, 0.68],
  cameraY: [1.28, 1.65],
  cameraZ: [1.55, 3.1],
  cameraFov: [24, 46],
  keyLightIntensity: [0.4, 4.0],
  fillLightIntensity: [0.2, 2.5],
  rimLightIntensity: [0.0, 2.5],
};

function clamp(value: unknown, fallback: number, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function sanitizeAnanya3DConfig(raw?: Partial<Ananya3DConfig> | null): Ananya3DConfig {
  const d = DEFAULT_ANANYA_3D_CONFIG;
  if (!raw || typeof raw !== 'object') return { ...d };
  return {
    avatarScale: clamp(raw.avatarScale, d.avatarScale, ...ANANYA_3D_BOUNDS.avatarScale),
    avatarY: clamp(raw.avatarY, d.avatarY, ...ANANYA_3D_BOUNDS.avatarY),
    deskY: clamp(raw.deskY, d.deskY, ...ANANYA_3D_BOUNDS.deskY),
    deskZ: clamp(raw.deskZ, d.deskZ, ...ANANYA_3D_BOUNDS.deskZ),
    cameraY: clamp(raw.cameraY, d.cameraY, ...ANANYA_3D_BOUNDS.cameraY),
    cameraZ: clamp(raw.cameraZ, d.cameraZ, ...ANANYA_3D_BOUNDS.cameraZ),
    cameraFov: clamp(raw.cameraFov, d.cameraFov, ...ANANYA_3D_BOUNDS.cameraFov),
    keyLightIntensity: clamp(raw.keyLightIntensity, d.keyLightIntensity, ...ANANYA_3D_BOUNDS.keyLightIntensity),
    fillLightIntensity: clamp(raw.fillLightIntensity, d.fillLightIntensity, ...ANANYA_3D_BOUNDS.fillLightIntensity),
    rimLightIntensity: clamp(raw.rimLightIntensity, d.rimLightIntensity, ...ANANYA_3D_BOUNDS.rimLightIntensity),
  };
}
