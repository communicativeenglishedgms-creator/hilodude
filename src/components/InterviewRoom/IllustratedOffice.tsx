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
import { KokoroTtsService } from '@/src/services/KokoroTtsService';
import type { Ananya3DConfig } from '@/src/constants/ananya3d';
import { AnanyaAvatar3D } from './AnanyaAvatar3D';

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
  naturalScale: number;
  wasCapped: boolean;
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

/** Preloads and decodes an image as-is — NEVER modifies pixels or chroma-keys transparent PNGs. */
async function preloadDecodedImage(src: string): Promise<{ ok: boolean; w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const done = () => resolve({ ok: true, w: img.naturalWidth, h: img.naturalHeight });
      if (typeof img.decode === 'function') {
        img.decode().then(done).catch(done);
      } else {
        done();
      }
    };
    img.onerror = () => resolve({ ok: false, w: 0, h: 0 });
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
  lookingAtFile = false,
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
  const savedAnanya3d = useAppStore((s) => s.settings.ananya3dConfig) as
    | Partial<Ananya3DConfig>
    | undefined;

  const cal = useMemo(
    () => getPortraitCalibration(slug, savedCalibration, calibrationOverride),
    [slug, savedCalibration, calibrationOverride]
  );

  const portraitRect = useMemo(() => computePortraitRect(slug, cal), [slug, cal]);
  const deskTopY = cal.deskTopY || DESK_TOP_Y;

  useEffect(() => {
    SpeechService.setLipSyncDelayMs(cal.delayMs);
  }, [cal.delayMs]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [boxSize, setBoxSize] = useState({ w: 1280, h: 720 });
  const [isTabHidden, setIsTabHidden] = useState(
    () => typeof document !== 'undefined' && document.hidden
  );

  const [officeReady, setOfficeReady] = useState(false);
  const [readySlug, setReadySlug] = useState<CharacterSlug | null>(null);
  const [baseMissing, setBaseMissing] = useState(false);
  const [overlaysAligned, setOverlaysAligned] = useState(false);

  const [liveMouth, setLiveMouth] = useState<MouthShape>('closed');
  const [unifiedSpeaking, setUnifiedSpeaking] = useState<boolean>(() => SpeechService.getIsSpeaking());
  const [kokoroSpeaking, setKokoroSpeaking] = useState<boolean>(() => KokoroTtsService.getIsSpeaking());
  const [isBlinking, setIsBlinking] = useState(false);
  const [nowTime, setNowTime] = useState(() => new Date());
  const isAnanya3D = slug === 'ananya';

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

  // Preload & decode office.png + ALL 5 untouched transparent portrait frames (skipped for Ananya's 3D avatar)
  useEffect(() => {
    if (isAnanya3D) {
      setOfficeReady(true);
      setBaseMissing(false);
      setOverlaysAligned(true);
      setReadySlug(slug);
      onFrameDiagnostics?.({
        slug,
        loaded: { base: true, mid: true, open: true, round: true, blink: true },
        sizes: {
          base: { w: 1280, h: 720 },
          mid: { w: 1280, h: 720 },
          open: { w: 1280, h: 720 },
          round: { w: 1280, h: 720 },
          blink: { w: 1280, h: 720 },
        },
        aligned: true,
        officeLoaded: true,
        naturalScale: 1,
        wasCapped: false,
      });
      return;
    }

    let alive = true;
    const urls = INTERVIEW_FRAME_URLS[slug];
    setReadySlug(null);
    setBaseMissing(false);
    setOverlaysAligned(false);

    void Promise.all([
      preloadDecodedImage(OFFICE_BG_URL),
      ...ALL_FRAME_KEYS.map((k) => preloadDecodedImage(urls[k]).then((r) => ({ key: k, ...r }))),
    ]).then(([officeRes, ...frames]) => {
      if (!alive) return;
      setOfficeReady(officeRes.ok);

      const loadedMap: Record<PortraitFrameKey, boolean> = {
        base: false,
        mid: false,
        open: false,
        round: false,
        blink: false,
      };
      const sizeMap: Partial<Record<PortraitFrameKey, { w: number; h: number }>> = {};
      for (const f of frames) {
        loadedMap[f.key] = f.ok;
        if (f.ok) sizeMap[f.key] = { w: f.w, h: f.h };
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
            reason = `Size mismatch on ${slug}_${k}.png (${sz.w}×${sz.h} vs ${baseSize.w}×${baseSize.h})`;
            break;
          }
        }
      }

      setBaseMissing(!loadedMap.base);
      setOverlaysAligned(aligned);
      setReadySlug(slug);
      onFrameDiagnostics?.({
        slug,
        loaded: loadedMap,
        sizes: sizeMap,
        aligned,
        officeLoaded: officeRes.ok,
        naturalScale: portraitRect.naturalScale,
        wasCapped: portraitRect.wasCapped,
        reason,
      });
    });

    return () => {
      alive = false;
    };
  }, [slug, isAnanya3D]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep live mouth synced strictly to Web Audio AnalyserNode output
  useEffect(() => {
    const unsub = SpeechService.onMouthShape(setLiveMouth);
    return unsub;
  }, []);

  // Subscribe to ONE unified speaking state driven strictly by heard sound (plus 500ms silence hold)
  useEffect(() => {
    return SpeechService.onSpeakingChange(setUnifiedSpeaking);
  }, []);

  useEffect(() => {
    return KokoroTtsService.onSpeakingChange(setKokoroSpeaking);
  }, []);

  const showAnanyaTalk =
    isAnanya3D &&
    Boolean(
      forceSpeaking ||
        kokoroSpeaking ||
        unifiedSpeaking ||
        forceFrame === 'mid' ||
        forceFrame === 'open' ||
        forceFrame === 'round'
    );

  // Natural blink: 120ms closed every 3–6s (paused in hidden tabs or reduced motion)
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

  const composition: StageComposition = useMemo(() => {
    if (compositionOverride) return compositionOverride;
    const { w, h } = boxSize;
    const aspect = w / Math.max(1, h);
    if (aspect < 0.85) return 'phone-portrait';
    if (h < 420 && aspect > 1.35) return 'phone-landscape';
    if (aspect < 1.15) return 'tablet-portrait';
    return 'laptop';
  }, [boxSize, compositionOverride]);

  // Unified 1600×900 stage scale — NEVER stretches any layer or crops head/desk/nameplate
  const stageScale = useMemo(() => {
    const scaleX = boxSize.w / STAGE_W;
    const scaleY = boxSize.h / STAGE_H;
    if (composition === 'phone-landscape') {
      // Fit full head-to-nameplate height on very short phone landscape viewports
      return scaleY;
    }
    // Laptop, tablet portrait, and phone portrait fill edge-to-edge cleanly
    return Math.max(scaleX, scaleY);
  }, [boxSize, composition]);

  // Gentle vertical anchor on tall/wide screens so both head top and nameplate stay well inside frame
  const stageOffsetY = useMemo(() => {
    if (composition === 'phone-portrait') return 0;
    if (composition === 'laptop') {
      const visibleH = boxSize.h / Math.max(0.01, stageScale);
      if (visibleH < 790) return -18;
    }
    return 0;
  }, [boxSize.h, composition, stageScale]);

  const officeViewBox = `0 0 ${STAGE_W} ${STAGE_H}`;
  const isSpeaking = forceSpeaking || activity === 'speaking' || liveMouth !== 'closed';
  const isTakingNotes = !isSpeaking && (activity === 'writing' || lookingAtFile);
  const isListening = !isSpeaking && !isTakingNotes && activity === 'listening';
  const isThinking = !isSpeaking && !isTakingNotes && activity === 'thinking';
  const statusLabel = isSpeaking
    ? 'Speaking'
    : isTakingNotes
      ? 'Taking notes'
      : isListening
        ? 'Listening'
        : isThinking
          ? 'Thinking'
          : 'Ready';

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
        ? 'translateY(3px) scale(1.006)'
        : isThinking
          ? 'rotate(0.7deg)'
          : isTakingNotes
            ? 'translateY(4px) rotate(-0.5deg) scale(1.004)'
            : 'translateY(0) scale(1)',
    animation:
      motionActive && !isListening && !isThinking && !isTakingNotes
        ? 'portraitBreathe 4s ease-in-out infinite'
        : undefined,
  };

  // Analog wall clock angles (used only in SVG fallback when office.png is absent)
  const seconds = nowTime.getSeconds();
  const minutes = nowTime.getMinutes() + seconds / 60;
  const hours = (nowTime.getHours() % 12) + minutes / 60;

  const chairCenterX = STAGE_W / 2 + cal.offsetX * 0.4;
  const chairTopY = Math.max(250, Math.min(395, deskTopY - 308));
  const frameUrls = INTERVIEW_FRAME_URLS[slug];

  if (isAnanya3D) {
    return (
      <AnanyaAvatar3D
        firstName={firstName}
        activity={activity}
        emotion={_emotion}
        reducedMotion={reducedMotion}
        hideNameplate={hideNameplate}
        isSpeaking={showAnanyaTalk}
        savedConfig={savedAnanya3d}
        className={className}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden select-none bg-[#d8c8b3] ${className}`}
      style={{ contain: 'layout paint' }}
    >
      <style>{`
        @keyframes portraitBreathe {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.006); }
        }
        @keyframes voiceBar {
          0%, 100% { transform: scaleY(0.26); }
          50% { transform: scaleY(1); }
        }
      `}</style>

      {/* Ambient full-bleed room backdrop on short phone landscape so zero dark bars show beside the 16:9 stage */}
      {composition === 'phone-landscape' && officeReady && (
        <img
          src={OFFICE_BG_URL}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover scale-105 blur-md opacity-85 pointer-events-none"
        />
      )}

      {/* ONE fixed 1600×900 stage scaled uniformly as a single unit */}
      <div
        className="absolute left-1/2 top-1/2 pointer-events-none"
        style={{
          width: `${STAGE_W}px`,
          height: `${STAGE_H}px`,
          transform: `translate(-50%, calc(-50% + ${stageOffsetY * stageScale}px)) scale(${stageScale})`,
          transformOrigin: '50% 50%',
        }}
      >
        {/* Layer a) office.png (1344×756 exact 16:9, object-fit: cover) */}
        {officeReady ? (
          <img
            src={OFFICE_BG_URL}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="absolute inset-0 w-full h-full object-cover object-center"
            style={{ zIndex: 1 }}
          />
        ) : (
          <svg
            viewBox={officeViewBox}
            className="absolute inset-0 w-full h-full"
            style={{ zIndex: 1 }}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`wall-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F2E9DE" />
                <stop offset="100%" stopColor="#DAC7B0" />
              </linearGradient>
            </defs>
            <rect width={STAGE_W} height={STAGE_H} fill={`url(#wall-${uid})`} />
            <rect x="0" y="610" width={STAGE_W} height="290" fill="#B69977" />
            <g transform="translate(1320 140)">
              <circle cx="0" cy="0" r="52" fill="#FAF6F0" stroke="#6E4E34" strokeWidth="7" />
              <line x1="0" y1="0" x2="0" y2="-24" stroke="#2D241E" strokeWidth="4" strokeLinecap="round" transform={`rotate(${hours * 30})`} />
              <line x1="0" y1="0" x2="0" y2="-35" stroke="#2D241E" strokeWidth="3" strokeLinecap="round" transform={`rotate(${minutes * 6})`} />
              <line x1="0" y1="0" x2="0" y2="-40" stroke="#B45309" strokeWidth="1.8" strokeLinecap="round" transform={`rotate(${seconds * 6})`} />
              <circle cx="0" cy="0" r="3.5" fill="#2D241E" />
            </g>
          </svg>
        )}

        {/* Layer b) Soft warm ambient shadow cast onto the cream wall behind the person (NOT a cutout outline) */}
        <svg
          viewBox={officeViewBox}
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ zIndex: 4 }}
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={`backShadow-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(54, 34, 18, 0.24)" />
              <stop offset="55%" stopColor="rgba(54, 34, 18, 0.10)" />
              <stop offset="100%" stopColor="rgba(54, 34, 18, 0)" />
            </radialGradient>
          </defs>
          <ellipse cx={STAGE_W / 2 - 22} cy={deskTopY - 150} rx="310" ry="275" fill={`url(#backShadow-${uid})`} />
        </svg>

        {/* Layer c) Executive leather chair back drawn in SVG, matching office.png walnut & espresso tones */}
        <svg
          viewBox={officeViewBox}
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ zIndex: 6 }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`leatherMain-${uid}`} x1="0" y1="0" x2="1" y2="0.2">
              <stop offset="0%" stopColor="#2A1B14" />
              <stop offset="32%" stopColor="#462F24" />
              <stop offset="68%" stopColor="#563B2D" />
              <stop offset="100%" stopColor="#241610" />
            </linearGradient>
            <linearGradient id={`leatherSheen-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(255,228,196,0.16)" />
              <stop offset="28%" stopColor="rgba(255,228,196,0.03)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0.22)" />
            </linearGradient>
            <linearGradient id={`chairWoodTrim-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6D4124" />
              <stop offset="100%" stopColor="#3B200F" />
            </linearGradient>
          </defs>

          <g transform={`translate(${chairCenterX}, ${chairTopY})`}>
            {/* Subtle bentwood outer shell rim */}
            <path
              d="M -186 355 L -198 165 Q -202 36 -118 14 Q 0 -6 118 14 Q 202 36 198 165 L 186 355 Z"
              fill={`url(#chairWoodTrim-${uid})`}
              stroke="#1C0F08"
              strokeWidth="2"
            />
            {/* Main espresso leather backrest */}
            <path
              d="M -176 355 L -186 168 Q -190 46 -110 24 Q 0 5 110 24 Q 190 46 186 168 L 176 355 Z"
              fill={`url(#leatherMain-${uid})`}
            />
            {/* Daylight sheen from window on right */}
            <path
              d="M -176 355 L -186 168 Q -190 46 -110 24 Q 0 5 110 24 Q 190 46 186 168 L 176 355 Z"
              fill={`url(#leatherSheen-${uid})`}
            />
            {/* Horizontal ribbed leather stitching lines */}
            {[82, 138, 198, 258].map((sy) => (
              <path
                key={sy}
                d={`M -166 ${sy} Q 0 ${sy - 8} 166 ${sy}`}
                fill="none"
                stroke="rgba(18, 9, 5, 0.42)"
                strokeWidth="2"
              />
            ))}
            {/* Subtle inner seam stitch */}
            <path
              d="M -154 345 L -162 174 Q -166 64 -96 42 Q 0 26 96 42 Q 166 64 162 174 L 154 345"
              fill="none"
              stroke="rgba(220, 185, 150, 0.14)"
              strokeWidth="1.4"
              strokeDasharray="5 5"
            />
            {/* Top curved headrest highlight */}
            <path
              d="M -108 28 Q 0 10 108 28"
              fill="none"
              stroke="rgba(255, 224, 190, 0.22)"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
        </svg>

        {/* Layer d) Portrait frames — all 5 stacked identically, NO chroma-keying, NO drop-shadow glow */}
        {!baseMissing ? (
          <div
            className="absolute"
            style={{
              left: `${portraitRect.left}px`,
              top: `${portraitRect.top}px`,
              width: `${portraitRect.width}px`,
              height: `${portraitRect.height}px`,
              zIndex: 10,
              ...poseStyle,
              // Subtle warmth & brightness filter to match office.png daylight/warm-LED mood (no dark outline or glow)
              filter: 'brightness(0.98) contrast(1.01) saturate(0.96) sepia(0.045)',
            }}
          >
            {/* Base portrait stays visible underneath */}
            <img
              src={frameUrls.base}
              alt={judge.name}
              draggable={false}
              className="absolute inset-0 w-full h-full object-contain pointer-events-none"
              style={{ opacity: 1 }}
            />

            {/* Soft-edged mouth overlays (mid, open, round) */}
            {(['mid', 'open', 'round'] as const).map((mKey) => (
              <img
                key={mKey}
                src={frameUrls[mKey]}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                style={{
                  opacity: activeMouth === mKey ? 1 : 0,
                  maskImage: mouthMask,
                  WebkitMaskImage: mouthMask,
                  transition: 'opacity 40ms linear',
                }}
              />
            ))}

            {/* Soft-edged eye blink overlay */}
            <img
              src={frameUrls.blink}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="absolute inset-0 w-full h-full object-contain pointer-events-none"
              style={{
                opacity: showBlink ? 1 : 0,
                maskImage: eyeMask,
                WebkitMaskImage: eyeMask,
                transition: 'opacity 25ms linear',
              }}
            />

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
            style={{ top: `${Math.max(180, deskTopY - 340)}px`, zIndex: 10 }}
          >
            <div
              className={`w-60 h-60 rounded-full bg-gradient-to-br ${palette.avatarBg} border-4 ${palette.avatarRing} shadow-xl flex items-center justify-center`}
            >
              <span className="font-display font-bold text-7xl tracking-tight text-white">
                {initialsOf(judge.name)}
              </span>
            </div>
          </div>
        )}

        {/* Layer e) Rich walnut wooden desk (top edge at deskTopY, default 648px / 72%) */}
        <svg
          viewBox={officeViewBox}
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ zIndex: 20 }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`walnutTop-${uid}`} x1="0" y1="0" x2="1" y2="0.1">
              <stop offset="0%" stopColor="#6B3E22" />
              <stop offset="38%" stopColor="#7C4929" />
              <stop offset="72%" stopColor="#895330" />
              <stop offset="100%" stopColor="#693C20" />
            </linearGradient>
            <linearGradient id={`walnutTopDepth-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(30,14,6,0.28)" />
              <stop offset="18%" stopColor="rgba(255,222,184,0.12)" />
              <stop offset="100%" stopColor="rgba(255,220,180,0.0)" />
            </linearGradient>
            <linearGradient id={`walnutFront-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4F2B15" />
              <stop offset="14%" stopColor="#442411" />
              <stop offset="85%" stopColor="#31190B" />
              <stop offset="100%" stopColor="#241208" />
            </linearGradient>
            <linearGradient id={`deskFloorShadow-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(26,16,8,0.45)" />
              <stop offset="100%" stopColor="rgba(26,16,8,0)" />
            </linearGradient>
            <radialGradient id={`handsContact-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(32,16,6,0.52)" />
              <stop offset="100%" stopColor="rgba(32,16,6,0)" />
            </radialGradient>
          </defs>

          {/* Soft contact shadow right below the desk front edge on the floor */}
          <rect x="0" y={STAGE_H - 18} width={STAGE_W} height="18" fill={`url(#deskFloorShadow-${uid})`} />

          {/* Desk surface plane */}
          <rect x="0" y={deskTopY} width={STAGE_W} height="48" fill={`url(#walnutTop-${uid})`} />
          <rect x="0" y={deskTopY} width={STAGE_W} height="48" fill={`url(#walnutTopDepth-${uid})`} />

          {/* Soft wood grain veins across desk top */}
          <path d={`M0 ${deskTopY + 12} Q400 ${deskTopY + 9} 800 ${deskTopY + 14} T1600 ${deskTopY + 11}`} fill="none" stroke="rgba(42,19,8,0.28)" strokeWidth="1.8" />
          <path d={`M0 ${deskTopY + 25} Q360 ${deskTopY + 28} 760 ${deskTopY + 22} T1600 ${deskTopY + 26}`} fill="none" stroke="rgba(255,214,170,0.14)" strokeWidth="1.3" />
          <path d={`M0 ${deskTopY + 38} Q480 ${deskTopY + 35} 960 ${deskTopY + 39} T1600 ${deskTopY + 37}`} fill="none" stroke="rgba(36,15,6,0.24)" strokeWidth="1.4" />

          {/* Crisp beveled front lip catching warm room daylight */}
          <line x1="0" y1={deskTopY + 48} x2={STAGE_W} y2={deskTopY + 48} stroke="rgba(255,220,178,0.34)" strokeWidth="2.4" />
          <line x1="0" y1={deskTopY + 50} x2={STAGE_W} y2={deskTopY + 50} stroke="#1F0E05" strokeWidth="2" />

          {/* Desk front apron with subtle walnut architectural paneling */}
          <rect x="0" y={deskTopY + 50} width={STAGE_W} height={STAGE_H - deskTopY - 50} fill={`url(#walnutFront-${uid})`} />
          <rect x="96" y={deskTopY + 72} width="380" height={Math.max(40, STAGE_H - deskTopY - 98)} rx="4" fill="none" stroke="rgba(255,215,175,0.09)" strokeWidth="2" />
          <rect x="520" y={deskTopY + 72} width="560" height={Math.max(40, STAGE_H - deskTopY - 98)} rx="4" fill="none" stroke="rgba(255,215,175,0.09)" strokeWidth="2" />
          <rect x="1124" y={deskTopY + 72} width="380" height={Math.max(40, STAGE_H - deskTopY - 98)} rx="4" fill="none" stroke="rgba(255,215,175,0.09)" strokeWidth="2" />
        </svg>

        {/* Layer f) Desk objects strictly at the sides — closed laptop, papers, pen, glass of water, small plant */}
        <svg
          viewBox={officeViewBox}
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ zIndex: 25 }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`laptopLid-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4B5563" />
              <stop offset="55%" stopColor="#2D333B" />
              <stop offset="100%" stopColor="#1B1F24" />
            </linearGradient>
            <linearGradient id={`glassWater-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(220,242,250,0.48)" />
              <stop offset="30%" stopColor="rgba(255,255,255,0.22)" />
              <stop offset="72%" stopColor="rgba(195,228,240,0.24)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.52)" />
            </linearGradient>
            <linearGradient id={`potShade-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#B8A99A" />
              <stop offset="55%" stopColor="#DFD4C6" />
              <stop offset="100%" stopColor="#9C8D7E" />
            </linearGradient>
          </defs>

          {/* LEFT: Closed sleek laptop */}
          <g transform={`translate(165, ${deskTopY + 12})`}>
            <ellipse cx="122" cy="24" rx="134" ry="8" fill="rgba(18,8,4,0.45)" />
            <polygon points="18,0 226,0 248,18 0,18" fill={`url(#laptopLid-${uid})`} stroke="#14171A" strokeWidth="1.2" />
            <line x1="22" y1="2" x2="222" y2="2" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
            <rect x="0" y="18" width="248" height="7" rx="2.5" fill="#181C21" />
            <rect x="102" y="19" width="44" height="3" rx="1.5" fill="#3B424B" />
          </g>

          {/* LEFT-CENTER: Stack of cream papers + brass/dark pen (well clear of Ananya's hands) */}
          <g transform={`translate(432, ${deskTopY + 18})`}>
            <ellipse cx="58" cy="18" rx="64" ry="5" fill="rgba(18,8,4,0.34)" />
            {/* Lower sheet */}
            <polygon points="8,4 108,2 116,17 2,19" fill="#E6DFD3" stroke="rgba(80,60,40,0.2)" strokeWidth="0.8" />
            {/* Top sheet slightly fanned */}
            <polygon points="4,0 104,2 112,15 0,15" fill="#FAF6EE" stroke="rgba(90,70,50,0.18)" strokeWidth="0.8" />
            {/* Subtle typed lines */}
            <line x1="16" y1="5" x2="72" y2="5.5" stroke="rgba(120,110,95,0.35)" strokeWidth="1.1" />
            <line x1="14" y1="9" x2="88" y2="9.5" stroke="rgba(120,110,95,0.28)" strokeWidth="1.1" />
            {/* Executive pen */}
            <g transform="translate(88, 12) rotate(-14)">
              <rect x="0" y="0" width="52" height="5" rx="2.5" fill="#1F2937" />
              <rect x="4" y="1" width="14" height="1.8" rx="0.9" fill="#D4A24C" />
              <polygon points="52,0.5 60,2.5 52,4.5" fill="#D4A24C" />
            </g>
          </g>

          {/* RIGHT-CENTER: Glass of water */}
          <g transform={`translate(1152, ${deskTopY - 38})`}>
            <ellipse cx="22" cy="60" rx="24" ry="5" fill="rgba(18,8,4,0.38)" />
            {/* Glass body */}
            <polygon points="2,0 42,0 38,58 6,58" fill={`url(#glassWater-${uid})`} stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
            {/* Water fill */}
            <polygon points="4,18 40,18 37,54 7,54" fill="rgba(176,222,238,0.44)" />
            {/* Water meniscus ellipse */}
            <ellipse cx="22" cy="18" rx="18" ry="3.2" fill="rgba(225,246,255,0.62)" stroke="rgba(255,255,255,0.55)" strokeWidth="1" />
            {/* Heavy glass base */}
            <polygon points="6,52 38,52 38,58 6,58" fill="rgba(230,244,248,0.52)" />
            {/* Top rim */}
            <ellipse cx="22" cy="0" rx="20" ry="3.5" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="1.2" />
          </g>

          {/* RIGHT: Small stoneware potted plant matching office.png botanical tone */}
          <g transform={`translate(1318, ${deskTopY - 58})`}>
            <ellipse cx="44" cy="84" rx="34" ry="6" fill="rgba(18,8,4,0.4)" />
            {/* Leaves */}
            <path d="M44 38 Q22 14 14 26 Q24 38 44 38 Z" fill="#3B623B" />
            <path d="M44 38 Q26 4 38 2 Q48 14 44 38 Z" fill="#4D7949" />
            <path d="M44 38 Q56 0 70 8 Q62 24 44 38 Z" fill="#355A34" />
            <path d="M44 38 Q68 18 78 28 Q66 42 44 38 Z" fill="#54824E" />
            <path d="M44 38 Q18 32 10 42 Q26 48 44 38 Z" fill="#467244" />
            {/* Leaf specular ribs */}
            <line x1="44" y1="36" x2="22" y2="25" stroke="rgba(215,240,200,0.28)" strokeWidth="1" />
            <line x1="44" y1="36" x2="40" y2="10" stroke="rgba(215,240,200,0.28)" strokeWidth="1" />
            <line x1="44" y1="36" x2="64" y2="15" stroke="rgba(215,240,200,0.24)" strokeWidth="1" />
            {/* Ceramic pot */}
            <path d="M18 38 L70 38 L64 80 Q63 85 56 85 L32 85 Q25 85 24 80 Z" fill={`url(#potShade-${uid})`} stroke="rgba(75,60,48,0.25)" strokeWidth="1" />
            <rect x="16" y="34" width="56" height="6" rx="2.5" fill="#E6DDD0" />
          </g>
        </svg>

        {/* Layer g) Name plate + h) State indicator centered on the walnut desk front */}
        {!hideNameplate && (
          <div
            aria-label={`Interviewer: ${firstName}, ${statusLabel}`}
            className="absolute left-1/2 -translate-x-1/2 flex items-center gap-4 px-7 py-2.5 rounded-xl border transition-all"
            style={{
              top: `${Math.min(STAGE_H - 96, deskTopY + 74)}px`,
              zIndex: 30,
              background: isSpeaking
                ? 'linear-gradient(180deg, rgba(32, 24, 18, 0.94), rgba(18, 13, 9, 0.96))'
                : isTakingNotes
                  ? 'linear-gradient(180deg, rgba(28, 30, 34, 0.92), rgba(16, 18, 22, 0.95))'
                  : isListening
                    ? 'linear-gradient(180deg, rgba(16, 38, 32, 0.92), rgba(10, 24, 20, 0.95))'
                    : 'linear-gradient(180deg, rgba(26, 20, 15, 0.92), rgba(16, 12, 9, 0.95))',
              borderColor: isSpeaking
                ? palette.accent
                : isTakingNotes
                  ? '#93C5FD'
                  : isListening
                    ? '#34D399'
                    : isThinking
                      ? '#FBBF24'
                      : 'rgba(218, 184, 128, 0.45)',
              boxShadow: isSpeaking
                ? `0 6px 24px ${palette.accent}44`
                : isListening
                  ? '0 6px 22px rgba(52,211,153,0.34)'
                  : '0 8px 22px rgba(0,0,0,0.42)',
            }}
          >
            {/* Compact state audio wave / status indicator */}
            <div className="flex items-end gap-[3px] h-5 w-6 shrink-0" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className="block w-[4px] rounded-full transition-colors"
                  style={{
                    height: isSpeaking ? '100%' : isListening ? '72%' : isTakingNotes ? '52%' : isThinking ? '46%' : '26%',
                    backgroundColor: isSpeaking
                      ? palette.accent
                      : isTakingNotes
                        ? '#93C5FD'
                        : isListening
                          ? '#34D399'
                          : isThinking
                            ? '#FBBF24'
                            : 'rgba(232,210,178,0.55)',
                    transformOrigin: 'bottom',
                    animation:
                      !reducedMotion && !isTabHidden && (isSpeaking || isListening || isThinking || isTakingNotes)
                        ? `voiceBar ${isSpeaking ? 0.5 + i * 0.1 : 1.05 + i * 0.14}s ease-in-out ${i * 0.08}s infinite`
                        : undefined,
                  }}
                />
              ))}
            </div>
            <div className="leading-none">
              <p className="font-display font-bold text-[22px] text-[#FDF6EA] tracking-tight whitespace-nowrap">
                {firstName}
              </p>
              <p
                className="text-[11px] font-bold uppercase tracking-widest mt-1 whitespace-nowrap"
                style={{
                  color: isSpeaking
                    ? palette.accent
                    : isTakingNotes
                      ? '#BFDBFE'
                      : isListening
                        ? '#6EE7B7'
                        : isThinking
                          ? '#FDE68A'
                          : 'rgba(238,220,192,0.72)',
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
