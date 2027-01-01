export type VideoQualityPref = 'low' | 'standard' | 'auto';

const VIDEO_QUALITY_KEY = 'hilodude_video_quality_v1';

interface NetConnection {
  saveData?: boolean;
  effectiveType?: string;
}

function getNetConnection(): NetConnection | undefined {
  if (typeof navigator === 'undefined') return undefined;
  return (navigator as Navigator & { connection?: NetConnection }).connection;
}

export function isSlowNetwork(): boolean {
  const conn = getNetConnection();
  if (!conn) return false;
  if (conn.saveData) return true;
  const t = String(conn.effectiveType || '').toLowerCase();
  return t === 'slow-2g' || t === '2g';
}

export function isLowEndDevice(): boolean {
  if (typeof navigator === 'undefined') return true;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    hardwareConcurrency?: number;
  };
  const mem = nav.deviceMemory;
  const cores = nav.hardwareConcurrency;
  if (typeof mem === 'number' && mem <= 3) return true;
  if (typeof cores === 'number' && cores <= 4) return true;
  return isSlowNetwork();
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

export function shouldReduceEffects(): boolean {
  if (typeof window === 'undefined') return false;
  if (prefersReducedMotion()) return true;
  return isLowEndDevice();
}

export function canOffer3D(reducedMotion: boolean): boolean {
  if (typeof window === 'undefined' || reducedMotion) return false;
  if (isLowEndDevice() || isSlowNetwork()) return false;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function readVideoQuality(): VideoQualityPref {
  try {
    const raw = window.localStorage.getItem(VIDEO_QUALITY_KEY);
    if (raw === 'low' || raw === 'standard' || raw === 'auto') return raw;
  } catch {
    // ignore storage errors
  }
  return isSlowNetwork() || isLowEndDevice() ? 'low' : 'auto';
}

export function saveVideoQuality(pref: VideoQualityPref): void {
  try {
    window.localStorage.setItem(VIDEO_QUALITY_KEY, pref);
  } catch {
    // ignore storage errors
  }
}

export function resolveEffectiveQuality(pref: VideoQualityPref): 'low' | 'standard' {
  if (pref === 'low') return 'low';
  if (pref === 'standard') return 'standard';
  return isSlowNetwork() || isLowEndDevice() ? 'low' : 'standard';
}
