import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { AvatarActivity, AvatarEmotion, JudgeId, Viseme } from '@/src/types';
import { JUDGES } from '@/src/constants/config';
import { useAppStore } from '@/src/store/useAppStore';
import {
  buildSoftEllipseMask,
  computePortraitRect,
  DESK_TOP_Y,
  getPortraitCalibration,
  INTERVIEW_FRAME_URLS,
  INTERVIEW_PORTRAIT_FILES,
  mapJudgeToSlug,
  OFFICE_BG_URL,
  STAGE_H,
  STAGE_W,
  type CharacterSlug,
  type MouthShape,
  type PortraitCalibration,
  type PortraitFrameKey,
} from '@/src/constants/portraitRig';
import { SpeechService } from '@/src/services/SpeechService';

export type { CharacterSlug };
export { INTERVIEW_PORTRAIT_FILES };

export type StageComposition =
  | 'laptop'
  | 'tablet-portrait'
  | 'phone-portrait'
  | 'phone-landscape';

export interface FrameLoadDiagnostics {
  slug: CharacterSlug;
  loaded: Record<PortraitFrameKey, boolean>;
  sizes: Partial<Record<PortraitFrameKey, { w: number; h: number }>>;
  aligned: boolean;
  officeLoaded: boolean;
  reason?: string;
}

interface IllustratedOfficeProps {
  judgeId: JudgeId;
  activity: AvatarActivity;
  emotion: AvatarEmotion;
  viseme: Viseme;
  reducedMotion?: boolean;
  lookingAtFile?: boolean;
  noddingPulse?: boolean;
  forceBlink?: boolean;
  forceSpeaking?: boolean;
  hideNameplate?: boolean;
  compositionOverride?: StageComposition;
  /** Admin preview: lock a specific frame ('base' | 'mid' | 'open' | 'round' | 'blink') */
  forceFrame?: PortraitFrameKey | null;
  /** Admin preview: live unsaved calibration overrides */
  calibrationOverride?: Partial<PortraitCalibration> | null;
  /** Admin preview: draw subtle dashed guides for mouth and eye overlay masks */
  showMaskGuides?: boolean;
  /** Admin preview: override live mouth shape (e.g. during preview) */
  forceMouthShape?: MouthShape | null;
  /** Callback reporting frame load & dimension alignment status */
  onFrameDiagnostics?: (diag: FrameLoadDiagnostics) => void;
  className?: string;
}

export type ExpressionState =
  | 'neutral'
  | 'blink'
  | 'mouth_small'
  | 'mouth_open'
  | 'smile'
  | 'listening'
  | 'thinking';

export const EXPRESSION_STATES: ExpressionState[] = [
  'neutral',
  'blink',
  'mouth_small',
  'mouth_open',
  'smile',
  'listening',
  'thinking',
];

const ALL_FRAME_KEYS: PortraitFrameKey[] = ['base', 'mid', 'open', 'round', 'blink'];

interface RoomPalette {
  avatarBg: string;
  avatarRing: string;
  accent: string;
}

const PALETTES: Record<CharacterSlug, RoomPalette> = {
  ananya: { avatarBg: 'from-teal-700 to-emerald-900', avatarRing: 'border-amber-300/70', accent: '#E5A94C' },
  rohan: { avatarBg: 'from-slate-700 to-blue-950', avatarRing: 'border-sky-300/70', accent: '#5BA9D6' },
  nandhini: { avatarBg: 'from-rose-900 to-stone-900', avatarRing: 'border-amber-200/70', accent: '#E8C57D' },
  karthik: { avatarBg: 'from-emerald-900 to-slate-900', avatarRing: 'border-amber-300/60', accent: '#D8A24A' },
};

const processedFrameCache = new Map<string, string>();

/**
 * Leaves already-transparent PNGs completely untouched pixel-for-pixel.
 * Only keys out a solid opaque green OR magenta background if the four outer corners
 * are opaque and clearly chroma-green or chroma-magenta.
 */
function keyOutOpaqueChromaIfNeeded(img: HTMLImageElement, src: string): string {
  const cached = processedFrameCache.get(src);
  if (cached) return cached;
  try {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) return src;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return src;
    ctx.drawImage(img, 0, 0);

    // Check 4 corners — if ANY corner is already transparent, DO NOT alter colors!
    const corners: Array<[number, number]> = [
      [2, 2],
      [Math.max(0, w - 3), 2],
      [2, Math.max(0, h - 3)],
      [Math.max(0, w - 3), Math.max(0, h - 3)],
    ];
    let opaqueCount = 0;
    let greenCount = 0;
    let magentaCount = 0;
    for (const [cx, cy] of corners) {
      const d = ctx.getImageData(cx, cy, 1, 1).data;
      const [r, g, b, a] = d;
      if (a > 235) {
        opaqueCount += 1;
        if (g > 140 && g - r > 45 && g - b > 45) greenCount += 1;
        if (r > 140 && b > 140 && r - g > 45 && b - g > 45) magentaCount += 1;
      }
    }

    const mode: 'none' | 'green' | 'magenta' =
      opaqueCount >= 3 && greenCount >= 2
        ? 'green'
        : opaqueCount >= 3 && magentaCount >= 2
          ? 'magenta'
          : 'none';

    if (mode === 'none') {
      processedFrameCache.set(src, src);
      return src;
    }

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (mode === 'green') {
        const diff = g - Math.max(r, b);
        if (diff > 52) {
          data[i + 3] = 0;
        } else if (diff > 20) {
          const factor = 1 - (diff - 20) / 32;
          data[i + 3] = Math.round(data[i + 3] * Math.max(0, factor));
          data[i + 1] = Math.min(g, Math.max(r, b) + 12);
        }
      } else {
        const minRB = Math.min(r, b);
        const diff = minRB - g;
        if (diff > 52) {
          data[i + 3] = 0;
        } else if (diff > 20) {
          const factor = 1 - (diff - 20) / 32;
          data[i + 3] = Math.round(data[i + 3] * Math.max(0, factor));
          data[i] = Math.min(r, g + 16);
          data[i + 2] = Math.min(b, g + 16);
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
    const url = canvas.toDataURL('image/png');
    processedFrameCache.set(src, url);
    return url;
  } catch {
    return src;
  }
}

async function preloadImage(src: string): Promise<{ ok: boolean; w: number; h: number; resolvedSrc: string }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const finish = () => {
        const resolvedSrc = keyOutOpaqueChromaIfNeeded(img, src);
        resolve({ ok: true, w: img.naturalWidth, h: img.naturalHeight, resolvedSrc });
      };
      if (typeof img.decode === 'function') {
        img.decode().then(finish).catch(finish);
      } else {
        finish();
      }
    };
    img.onerror = () => resolve({ ok: false, w: 0, h: 0, resolvedSrc: src });
    img.src = src;
  });
}

function initialsOf(name: string): string {
  const parts = String(name || 'I')
    .replace(/^(dr\.?|prof\.?|mr\.?|ms\.?|mrs\.?)\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (parts[0] || 'I').slice(0, 2).toUpperCase();
}

export function IllustratedOffice({
  judgeId,
  activity,
  emotion: _emotion,
  viseme: _viseme,
  reducedMotion = false,
  forceBlink = false,
  forceSpeaking = false,
  hideNameplate = false,
  compositionOverride,
  forceFrame = null,
  calibrationOverride = null,
  showMaskGuides = false,
  forceMouthShape = null,
  onFrameDiagnostics,
  className = '',
}: IllustratedOfficeProps) {
  const uid = useId().replace(/:/g, '');
  const slug = mapJudgeToSlug(judgeId);
  const palette = PALETTES[slug];
  const judge = JUDGES[judgeId] || JUDGES.judge_female;
  const firstName = judge.name.split(/\s+/)[0] || 'Interviewer';
  const savedCalibration = useAppStore((s) => s.settings.portraitCalibration) as
    | Record<string, Partial<PortraitCalibration>>
    | undefined;

  const cal = useMemo(
    () => getPortraitCalibration(slug, savedCalibration, calibrationOverride),
    [slug, savedCalibration, calibrationOverride]
  );

  // Sync SpeechService lip-sync delay with this character's calibration
  useEffect(() => {
    SpeechService.setLipSyncDelayMs(cal.delayMs);
  }, [cal.delayMs]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [boxSize, setBoxSize] = useState({ w: 960, h: 540 });
  const [isTabHidden, setIsTabHidden] = useState(
    () => typeof document !== 'undefined' && document.hidden
  );

  // Preload & decode ALL 5 frames + office.png before enabling overlays
  const [frameSrcs, setFrameSrcs] = useState<Partial<Record<PortraitFrameKey, string>>>({});
  const [officeSrc, setOfficeSrc] = useState<string | null>(null);
  const [readySlug, setReadySlug] = useState<CharacterSlug | null>(null);
  const [baseMissing, setBaseMissing] = useState(false);
  const [overlaysAligned, setOverlaysAligned] = useState(false);

  // Real-time audio-driven mouth shape + random blink state
  const [liveMouth, setLiveMouth] = useState<MouthShape>('closed');
  const [isBlinking, setIsBlinking] = useState(false);

  // Clock state for SVG office fallback
  const [nowTime, setNowTime] = useState(() => new Date());

  useEffect(() => {
    const t = window.setInterval(() => setNowTime(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    const onVis = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setBoxSize({ w: r.width, h: r.height });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Preload and decode all 5 portrait frames + office background
  useEffect(() => {
    let alive = true;
    const urls = INTERVIEW_FRAME_URLS[slug];
    setReadySlug(null);
    setBaseMissing(false);
    setOverlaysAligned(false);

    void Promise.all([
      preloadImage(OFFICE_BG_URL),
      ...ALL_FRAME_KEYS.map((k) => preloadImage(urls[k]).then((r) => ({ key: k, ...r }))),
    ]).then(([officeRes, ...frames]) => {
      if (!alive) return;
      setOfficeSrc(officeRes.ok ? officeRes.resolvedSrc : null);

      const loadedMap: Record<PortraitFrameKey, boolean> = {
        base: false,
        mid: false,
        open: false,
        round: false,
        blink: false,
      };
      const sizeMap: Partial<Record<PortraitFrameKey, { w: number; h: number }>> = {};
      const nextSrcs: Partial<Record<PortraitFrameKey, string>> = {};

      for (const f of frames) {
        loadedMap[f.key] = f.ok;
        if (f.ok) {
          sizeMap[f.key] = { w: f.w, h: f.h };
          nextSrcs[f.key] = f.resolvedSrc;
        }
      }

      const baseSize = sizeMap.base;
      let aligned = Boolean(baseSize);
      let reason: string | undefined;
      if (!baseSize) {
        aligned = false;
        reason = 'Base portrait missing';
      } else {
        for (const k of ALL_FRAME_KEYS) {
          if (k === 'base') continue;
          const sz = sizeMap[k];
          if (!sz) {
            aligned = false;
            reason = `Missing ${slug}_${k}.png`;
            break;
          }
          if (sz.w !== baseSize.w || sz.h !== baseSize.h) {
            aligned = false;
            reason = `Size mismatch on ${slug}_${k}.png (${sz.w}x${sz.h} vs ${baseSize.w}x${baseSize.h})`;
            break;
          }
        }
      }

      setFrameSrcs(nextSrcs);
      setBaseMissing(!loadedMap.base);
      setOverlaysAligned(aligned);
      setReadySlug(slug);
      onFrameDiagnostics?.({
        slug,
        loaded: loadedMap,
        sizes: sizeMap,
        aligned,
        officeLoaded: officeRes.ok,
        reason,
      });
    });

    return () => {
      alive = false;
    };
  }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps

  // Subscribe directly to real-time Web Audio AnalyserNode mouth shape
  useEffect(() => {
    const unsub = SpeechService.onMouthShape((shape) => {
      setLiveMouth(shape);
    });
    return unsub;
  }, []);

  // Random blink: 120ms closed every 3 to 6 seconds (paused when tab hidden or reducedMotion)
  useEffect(() => {
    if (forceBlink) {
      setIsBlinking(true);
      return;
    }
    setIsBlinking(false);
    if (reducedMotion || isTabHidden || !overlaysAligned || !cal.lipSyncEnabled || forceFrame) {
      return;
    }
    let waitTimer: number | null = null;
    let openTimer: number | null = null;
    let cancelled = false;

    const scheduleNext = () => {
      const delayMs = 3000 + Math.random() * 3000;
      waitTimer = window.setTimeout(() => {
        if (cancelled) return;
        setIsBlinking(true);
        openTimer = window.setTimeout(() => {
          if (cancelled) return;
          setIsBlinking(false);
          scheduleNext();
        }, 120);
      }, delayMs);
    };
    scheduleNext();

    return () => {
      cancelled = true;
      if (waitTimer !== null) window.clearTimeout(waitTimer);
      if (openTimer !== null) window.clearTimeout(openTimer);
    };
  }, [forceBlink, reducedMotion, isTabHidden, overlaysAligned, cal.lipSyncEnabled, forceFrame]);

  // Composition mode for phone portrait zoom vs laptop office view
  const composition: StageComposition = useMemo(() => {
    if (compositionOverride) return compositionOverride;
    const { w, h } = boxSize;
    const aspect = w / Math.max(1, h);
    if (aspect < 0.85) return 'phone-portrait';
    if (h < 470 && aspect > 1.35) return 'phone-landscape';
    if (aspect < 1.15) return 'tablet-portrait';
    return 'laptop';
  }, [boxSize, compositionOverride]);

  // Single uniform scale — NEVER stretches any image!
  const stageScale = useMemo(() => {
    const scaleX = boxSize.w / STAGE_W;
    const scaleY = boxSize.h / STAGE_H;
    if (composition === 'phone-portrait') {
      // Zoom in gently on head & shoulders on tall portrait phones
      return Math.max(scaleY * 0.96, scaleX * 1.48);
    }
    if (composition === 'tablet-portrait') {
      return Math.max(scaleY * 0.98, scaleX * 1.24);
    }
    // Laptop / landscape: fill container cleanly while showing more office width
    return Math.max(scaleX, scaleY);
  }, [boxSize, composition]);

  const officeViewBox = `0 0 ${STAGE_W} ${STAGE_H}`;
  const isSpeaking = forceSpeaking || activity === 'speaking' || liveMouth !== 'closed';
  const isListening = !isSpeaking && activity === 'listening';
  const isThinking = !isSpeaking && activity === 'thinking';
  const statusLabel = isSpeaking ? 'Speaking' : isListening ? 'Listening' : isThinking ? 'Thinking' : 'Ready';

  const activeMouth: MouthShape = useMemo(() => {
    if (!overlaysAligned || readySlug !== slug) return 'closed';
    if (forceFrame === 'mid' || forceFrame === 'open' || forceFrame === 'round') return forceFrame;
    if (forceFrame === 'base' || forceFrame === 'blink') return 'closed';
    if (forceMouthShape) return forceMouthShape;
    if (!cal.lipSyncEnabled) return 'closed';
    return liveMouth;
  }, [overlaysAligned, readySlug, slug, forceFrame, forceMouthShape, cal.lipSyncEnabled, liveMouth]);

  const showBlink = useMemo(() => {
    if (!overlaysAligned || readySlug !== slug) return false;
    if (forceFrame === 'blink') return true;
    if (forceFrame) return false;
    if (!cal.lipSyncEnabled) return false;
    return isBlinking || forceBlink;
  }, [overlaysAligned, readySlug, slug, forceFrame, cal.lipSyncEnabled, isBlinking, forceBlink]);

  const portraitRect = useMemo(() => computePortraitRect(slug, cal), [slug, cal]);

  const mouthMask = useMemo(
    () => buildSoftEllipseMask(cal.mouthCx, cal.mouthCy, cal.mouthRx, cal.mouthRy, cal.softCore),
    [cal.mouthCx, cal.mouthCy, cal.mouthRx, cal.mouthRy, cal.softCore]
  );

  const eyeMask = useMemo(
    () => buildSoftEllipseMask(cal.eyeCx, cal.eyeCy, cal.eyeRx, cal.eyeRy, cal.softCore),
    [cal.eyeCx, cal.eyeCy, cal.eyeRx, cal.eyeRy, cal.softCore]
  );

  const motionActive = !reducedMotion && !isTabHidden && !forceFrame;
  const poseStyle: React.CSSProperties = {
    transformOrigin: '50% 100%',
    transition: motionActive ? 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
    transform: !motionActive
      ? 'none'
      : isListening
        ? 'translateY(2.5px) scale(1.005)'
        : isThinking
          ? 'rotate(0.7deg)'
          : 'translateY(0) scale(1)',
    animation: motionActive && !isListening && !isThinking ? 'portraitBreathe 4s ease-in-out infinite' : undefined,
  };

  // Fallback clock angles if SVG room fallback renders
  const seconds = nowTime.getSeconds();
  const minutes = nowTime.getMinutes() + seconds / 60;
  const hours = (nowTime.getHours() % 12) + minutes / 60;

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden select-none bg-[#e8dccb] ${className}`}
      style={{ contain: 'layout paint' }}
    >
      <style>{`
        @keyframes portraitBreathe {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.006); }
        }
        @keyframes voiceBar {
          0%, 100% { transform: scaleY(0.28); }
          50% { transform: scaleY(1); }
        }
      `}</style>

      {/* ONE unified scaled stage (1280x720) containing office, portrait, desk & nameplate */}
      <div
        className="absolute left-1/2 top-1/2 pointer-events-none"
        style={{
          width: `${STAGE_W}px`,
          height: `${STAGE_H}px`,
          transform: `translate(-50%, -50%) scale(${stageScale})`,
          transformOrigin: '50% 50%',
        }}
      >
        {/* 1. Office Background Layer (office.png with object-fit: cover, zero stretching) */}
        {officeSrc ? (
          <img
            src={officeSrc}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="absolute inset-0 w-full h-full object-cover object-bottom"
            style={{
              // Slight 1.8% bottom-anchored scale trims the 3px white top border of office.png cleanly
              transform: 'scale(1.018)',
              transformOrigin: '50% 100%',
            }}
          />
        ) : (
          <svg
            viewBox={officeViewBox}
            className="absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`wall-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F4EBE0" />
                <stop offset="100%" stopColor="#DFCCB5" />
              </linearGradient>
            </defs>
            <rect width={STAGE_W} height={STAGE_H} fill={`url(#wall-${uid})`} />
            <rect x="0" y="490" width={STAGE_W} height="230" fill="#B89B78" />
            <line x1="0" y1="490" x2={STAGE_W} y2="490" stroke="#8C6E4D" strokeWidth="4" />
            <g transform="translate(1080 120)">
              <circle cx="0" cy="0" r="46" fill="#FAF6F0" stroke="#6E4E34" strokeWidth="6" />
              <line x1="0" y1="0" x2="0" y2="-22" stroke="#2D241E" strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${hours * 30})`} />
              <line x1="0" y1="0" x2="0" y2="-32" stroke="#2D241E" strokeWidth="2.5" strokeLinecap="round" transform={`rotate(${minutes * 6})`} />
              <line x1="0" y1="0" x2="0" y2="-36" stroke="#B45309" strokeWidth="1.5" strokeLinecap="round" transform={`rotate(${seconds * 6})`} />
              <circle cx="0" cy="0" r="3" fill="#2D241E" />
            </g>
          </svg>
        )}

        {/* 2. Unified Interviewer Portrait Group — all 5 frames share ONE exact box & transform */}
        {!baseMissing && frameSrcs.base ? (
          <div
            className="absolute"
            style={{
              left: `${portraitRect.left}px`,
              top: `${portraitRect.top}px`,
              width: `${portraitRect.width}px`,
              height: `${portraitRect.height}px`,
              zIndex: 10,
              ...poseStyle,
            }}
          >
            {/* Base frame: ALWAYS visible */}
            <img
              src={frameSrcs.base}
              alt={judge.name}
              draggable={false}
              className="absolute inset-0 w-full h-full object-contain pointer-events-none"
              style={{
                opacity: 1,
                filter: 'drop-shadow(0 12px 24px rgba(24, 15, 8, 0.22))',
              }}
            />

            {/* Soft-edged mouth overlays — exact same position & size, zero cropping or separate scaling */}
            {overlaysAligned && (['mid', 'open', 'round'] as const).map((mKey) =>
              frameSrcs[mKey] ? (
                <img
                  key={mKey}
                  src={frameSrcs[mKey]}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                  style={{
                    opacity: activeMouth === mKey ? 1 : 0,
                    maskImage: mouthMask,
                    WebkitMaskImage: mouthMask,
                    transition: 'opacity 45ms linear',
                  }}
                />
              ) : null
            )}

            {/* Soft-edged eye blink overlay */}
            {overlaysAligned && frameSrcs.blink && (
              <img
                src={frameSrcs.blink}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                style={{
                  opacity: showBlink ? 1 : 0,
                  maskImage: eyeMask,
                  WebkitMaskImage: eyeMask,
                  transition: 'opacity 28ms linear',
                }}
              />
            )}

            {/* Admin-only visual guide overlays for mouth & eye masks */}
            {showMaskGuides && (
              <>
                <div
                  className="absolute rounded-full border-2 border-dashed border-cyan-400 bg-cyan-400/10"
                  style={{
                    left: `${cal.eyeCx - cal.eyeRx}%`,
                    top: `${cal.eyeCy - cal.eyeRy}%`,
                    width: `${cal.eyeRx * 2}%`,
                    height: `${cal.eyeRy * 2}%`,
                  }}
                />
                <div
                  className="absolute rounded-full border-2 border-dashed border-amber-400 bg-amber-400/15"
                  style={{
                    left: `${cal.mouthCx - cal.mouthRx}%`,
                    top: `${cal.mouthCy - cal.mouthRy}%`,
                    width: `${cal.mouthRx * 2}%`,
                    height: `${cal.mouthRy * 2}%`,
                  }}
                />
              </>
            )}
          </div>
        ) : (
          /* Clean initials fallback when base portrait PNG is unavailable */
          <div
            className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center"
            style={{ top: '185px', zIndex: 10 }}
          >
            <div
              className={`w-56 h-56 rounded-full bg-gradient-to-br ${palette.avatarBg} border-4 ${palette.avatarRing} shadow-2xl flex items-center justify-center`}
            >
              <span className="font-display font-bold text-7xl tracking-tight text-white">
                {initialsOf(judge.name)}
              </span>
            </div>
          </div>
        )}

        {/* 3. Foreground Desk (top edge at DESK_TOP_Y=616px hides flat bottom edge cleanly; Ananya's hands stay visible above it!) */}
        <svg
          viewBox={officeViewBox}
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ zIndex: 20 }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`deskTop-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#9E6236" />
              <stop offset="45%" stopColor="#844E28" />
              <stop offset="100%" stopColor="#65381A" />
            </linearGradient>
            <linearGradient id={`deskFront-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5C3216" />
              <stop offset="100%" stopColor="#3B1E0C" />
            </linearGradient>
            <linearGradient id={`deskContact-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(0,0,0,0.28)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0)" />
            </linearGradient>
          </defs>

          {/* Subtle top contact shadow right above desk horizon */}
          <rect x="0" y={DESK_TOP_Y - 12} width={STAGE_W} height="12" fill={`url(#deskContact-${uid})`} />

          {/* Desk surface plane */}
          <rect x="0" y={DESK_TOP_Y} width={STAGE_W} height="34" fill={`url(#deskTop-${uid})`} />
          <line x1="0" y1={DESK_TOP_Y + 1} x2={STAGE_W} y2={DESK_TOP_Y + 1} stroke="rgba(255,222,184,0.42)" strokeWidth="2" />

          {/* Subtle wood-grain horizontal lines */}
          <path d={`M0 ${DESK_TOP_Y + 11} Q320 ${DESK_TOP_Y + 9} 640 ${DESK_TOP_Y + 12} T1280 ${DESK_TOP_Y + 10}`} fill="none" stroke="rgba(60,28,10,0.22)" strokeWidth="1.4" />
          <path d={`M0 ${DESK_TOP_Y + 23} Q360 ${DESK_TOP_Y + 25} 720 ${DESK_TOP_Y + 22} T1280 ${DESK_TOP_Y + 24}`} fill="none" stroke="rgba(255,220,180,0.14)" strokeWidth="1.2" />

          {/* Desk front apron */}
          <rect x="0" y={DESK_TOP_Y + 34} width={STAGE_W} height={STAGE_H - DESK_TOP_Y - 34} fill={`url(#deskFront-${uid})`} />
          <line x1="0" y1={DESK_TOP_Y + 34} x2={STAGE_W} y2={DESK_TOP_Y + 34} stroke="#2B1407" strokeWidth="2" />
        </svg>

        {/* 4. Glowing Nameplate + Sound Wave on the desk front (inside the SAME stage coordinate system!) */}
        {!hideNameplate && (
          <div
            aria-label={`Interviewer: ${firstName}, ${statusLabel}`}
            className="absolute left-1/2 -translate-x-1/2 flex items-center gap-3.5 px-5 py-2 rounded-2xl border backdrop-blur-md transition-all"
            style={{
              top: `${DESK_TOP_Y + 42}px`,
              zIndex: 30,
              background: isSpeaking
                ? 'rgba(20, 29, 44, 0.88)'
                : isListening
                  ? 'rgba(12, 40, 34, 0.86)'
                  : 'rgba(18, 22, 30, 0.82)',
              borderColor: isSpeaking
                ? palette.accent
                : isListening
                  ? '#34D399'
                  : isThinking
                    ? '#FBBF24'
                    : 'rgba(255,255,255,0.2)',
              boxShadow: isSpeaking
                ? `0 0 24px ${palette.accent}55`
                : isListening
                  ? '0 0 22px rgba(52,211,153,0.42)'
                  : isThinking
                    ? '0 0 20px rgba(251,191,36,0.34)'
                    : '0 6px 18px rgba(0,0,0,0.3)',
            }}
          >
            <div className="flex items-end gap-[3px] h-5 w-6 shrink-0" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className="block w-[4px] rounded-full transition-colors"
                  style={{
                    height: isSpeaking ? '100%' : isListening ? '70%' : isThinking ? '45%' : '26%',
                    backgroundColor: isSpeaking
                      ? palette.accent
                      : isListening
                        ? '#34D399'
                        : isThinking
                          ? '#FBBF24'
                          : 'rgba(255,255,255,0.45)',
                    transformOrigin: 'bottom',
                    animation:
                      !reducedMotion && !isTabHidden && (isSpeaking || isListening || isThinking)
                        ? `voiceBar ${isSpeaking ? 0.52 + i * 0.1 : 1.0 + i * 0.14}s ease-in-out ${i * 0.08}s infinite`
                        : undefined,
                  }}
                />
              ))}
            </div>
            <div className="leading-none">
              <p className="font-display font-bold text-lg text-white tracking-tight whitespace-nowrap">
                {firstName}
              </p>
              <p
                className="text-[11px] font-bold uppercase tracking-wider mt-0.5 whitespace-nowrap"
                style={{
                  color: isSpeaking
                    ? palette.accent
                    : isListening
                      ? '#6EE7B7'
                      : isThinking
                        ? '#FDE68A'
                        : 'rgba(255,255,255,0.68)',
                }}
              >
                {statusLabel}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
