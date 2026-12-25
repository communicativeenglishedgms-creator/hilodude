import { useEffect, useMemo, useRef, useState } from 'react';
import type { AvatarActivity, AvatarEmotion, JudgeId, Viseme } from '@/src/types';
import { JUDGES } from '@/src/constants/config';

interface IllustratedOfficeProps {
  judgeId: JudgeId;
  activity: AvatarActivity;
  emotion: AvatarEmotion;
  viseme: Viseme;
  reducedMotion?: boolean;
  lookingAtFile?: boolean;
  noddingPulse?: boolean;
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

function mapJudgeToAssetSlug(judgeId: JudgeId): 'ananya' | 'rohan' | 'nandhini' | 'karthik' {
  if (judgeId === 'judge_karthik') return 'karthik';
  if (judgeId === 'judge_male' || judgeId === 'judge_imran' || judgeId === 'judge_harpreet') return 'rohan';
  if (judgeId === 'judge_prof' || judgeId === 'judge_meera' || judgeId === 'judge_lakshmi') return 'nandhini';
  return 'ananya';
}

function getRoomGradient(slug: 'ananya' | 'rohan' | 'nandhini' | 'karthik'): string {
  switch (slug) {
    case 'karthik':
      return 'from-[#21312F] via-[#1B2625] to-[#121918]';
    case 'rohan':
      return 'from-[#1F2C3D] via-[#1A2431] to-[#10161E]';
    case 'nandhini':
      return 'from-[#34232E] via-[#271B22] to-[#171014]';
    default:
      return 'from-[#3A2C20] via-[#2B2017] to-[#1B130E]';
  }
}

/**
 * Painted Image-Layer Interview Stage.
 * Loads user-supplied painted .webp artwork with identical canvas framing:
 *   /assets/interview/room.webp   (2560x1440 background)
 *   /assets/interview/desk.webp   (transparent foreground desk)
 *   /assets/interview/<slug>/<state>.webp (neutral, blink, mouth_small, mouth_open, smile, listening, thinking)
 *
 * Until the image files are placed under public/assets/interview/, renders a clearly labelled
 * studio placeholder — NO code-drawn SVG person or room.
 * Only the compact wooden/brass desk name plate text is rendered in code.
 */
export function IllustratedOffice({
  judgeId,
  activity,
  emotion,
  viseme,
  reducedMotion = false,
  className = '',
}: IllustratedOfficeProps) {
  const judge = JUDGES[judgeId] || JUDGES.judge_female;
  const firstName = (judge?.name || 'Ananya').split(/\s+/)[0];
  const roleLabel = judge?.title || 'Interviewer';
  const slug = mapJudgeToAssetSlug(judgeId);

  const [loadedMap, setLoadedMap] = useState<Record<string, boolean>>({});
  const [isBlinking, setIsBlinking] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const stageRef = useRef<HTMLDivElement | null>(null);

  const roomSrc = '/assets/interview/room.webp';
  const deskSrc = '/assets/interview/desk.webp';

  // Preload room, desk, and all 7 expression layers for the active interviewer
  useEffect(() => {
    let cancelled = false;
    const urls = [
      roomSrc,
      deskSrc,
      ...EXPRESSION_STATES.map((st) => `/assets/interview/${slug}/${st}.webp`),
    ];

    urls.forEach((url) => {
      const img = new Image();
      img.onload = () => {
        if (!cancelled) {
          setLoadedMap((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
        }
      };
      img.onerror = () => {
        if (!cancelled) {
          setLoadedMap((prev) => (prev[url] === false ? prev : { ...prev, [url]: false }));
        }
      };
      img.src = url;
    });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  // Natural ~120ms blink every 3–6s (never gets stuck closed)
  useEffect(() => {
    if (reducedMotion) {
      setIsBlinking(false);
      return;
    }
    let timeoutId: number | null = null;
    let openId: number | null = null;

    const scheduleNext = () => {
      const delay = 3000 + Math.random() * 3000;
      timeoutId = window.setTimeout(() => {
        setIsBlinking(true);
        openId = window.setTimeout(() => {
          setIsBlinking(false);
          scheduleNext();
        }, 120);
      }, delay);
    };

    scheduleNext();
    return () => {
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      if (openId !== null) window.clearTimeout(openId);
      setIsBlinking(false);
    };
  }, [reducedMotion]);

  // Choose active expression state from audio viseme + interviewer activity/emotion
  const activeState: ExpressionState = useMemo(() => {
    if (activity === 'speaking') {
      if (viseme === 'aa' || viseme === 'oo' || viseme === 'ee' || viseme === 'uu') return 'mouth_open';
      if (viseme === 'fv' || viseme === 'mbp' || viseme === 'th') return 'mouth_small';
      if (viseme === 'closed-smile') return 'smile';
      if (isBlinking) return 'blink';
      return 'neutral';
    }
    if (isBlinking) return 'blink';
    if (activity === 'thinking') return 'thinking';
    if (activity === 'listening') return 'listening';
    if (emotion === 'pleased' || emotion === 'encouraging') return 'smile';
    return 'neutral';
  }, [activity, emotion, isBlinking, viseme]);

  const roomReady = Boolean(loadedMap[roomSrc]);
  const deskReady = Boolean(loadedMap[deskSrc]);
  const activeExprUrl = `/assets/interview/${slug}/${activeState}.webp`;
  const neutralExprUrl = `/assets/interview/${slug}/neutral.webp`;
  const characterReady = Boolean(loadedMap[activeExprUrl] || loadedMap[neutralExprUrl]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    setParallax({ x: Math.max(-1, Math.min(1, nx)), y: Math.max(-1, Math.min(1, ny)) });
  };

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setParallax({ x: 0, y: 0 })}
      className={`relative w-full h-full overflow-hidden bg-gradient-to-b ${getRoomGradient(slug)} ${className}`}
      data-interviewer-slug={slug}
      data-expression-state={activeState}
    >
      {/* Layer 1: Painted background room (2560x1440) */}
      {roomReady && (
        <img
          src={roomSrc}
          alt=""
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-300 ease-out scale-[1.03]"
          style={
            reducedMotion
              ? undefined
              : { transform: `translate3d(${parallax.x * -6}px, ${parallax.y * -4}px, 0) scale(1.03)` }
          }
        />
      )}

      {/* Subtle safe-area lighting vignette so top bar & subtitles stay legible */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/55 z-[1]"
        aria-hidden="true"
      />

      {/* Layer 2: Painted interviewer expressions (crossfade + gentle breathing) */}
      {characterReady ? (
        <div
          className={`absolute inset-0 flex items-end justify-center pt-10 pb-12 sm:pb-16 z-[2] ${
            reducedMotion ? '' : 'animate-gentle-breathe'
          }`}
          style={
            reducedMotion
              ? undefined
              : { transform: `translate3d(${parallax.x * -2}px, ${parallax.y * -1}px, 0)` }
          }
        >
          {EXPRESSION_STATES.map((st) => {
            const url = `/assets/interview/${slug}/${st}.webp`;
            if (!loadedMap[url]) return null;
            const visible = st === activeState || (!loadedMap[activeExprUrl] && st === 'neutral');
            return (
              <img
                key={st}
                src={url}
                alt={visible ? `${firstName} interviewer` : ''}
                draggable={false}
                className={`absolute bottom-0 left-1/2 -translate-x-1/2 max-h-full max-w-full w-auto h-full object-contain object-bottom transition-opacity ${
                  st === 'blink' || st === 'mouth_open' || st === 'mouth_small'
                    ? 'duration-75'
                    : 'duration-200'
                } ${visible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
              />
            );
          })}
        </div>
      ) : (
        /* Clearly labelled placeholder until painted .webp files are added */
        <div className="relative z-[2] h-full w-full flex items-center justify-center px-4 pt-12 pb-24">
          <div className="max-w-md w-full rounded-2xl border-2 border-dashed border-amber-300/50 bg-slate-950/65 backdrop-blur-sm p-5 sm:p-6 text-center text-amber-50 shadow-2xl space-y-2.5">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-amber-300">
              Placeholder Artwork
            </p>
            <h2 className="font-display font-bold text-2xl text-white">{firstName}</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Add your painted <code className="text-amber-200">.webp</code> layers under{' '}
              <code className="text-amber-200">/public/assets/interview/</code> to replace this placeholder.
              Lip-sync, blinking, breathing, and parallax are wired and ready.
            </p>
            <div className="text-[11px] font-mono text-slate-400 bg-black/40 rounded-xl px-3 py-2 text-left space-y-0.5">
              <div>• {roomSrc} {roomReady ? '✓' : '(missing)'}</div>
              <div>• {deskSrc} {deskReady ? '✓' : '(missing)'}</div>
              <div>• /assets/interview/{slug}/[neutral|blink|mouth_small|mouth_open|smile|listening|thinking].webp</div>
            </div>
            <p className="text-[11px] text-emerald-300 font-semibold">
              Live state: {activeState}
            </p>
          </div>
        </div>
      )}

      {/* Layer 3: Painted foreground desk (transparent .webp) */}
      {deskReady && (
        <img
          src={deskSrc}
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-full object-cover object-bottom z-[3] transition-transform duration-300 ease-out"
          style={
            reducedMotion
              ? undefined
              : { transform: `translate3d(${parallax.x * 5}px, ${parallax.y * 2}px, 0)` }
          }
        />
      )}

      {/* Compact code-rendered wooden/brass desk name plate (low bottom-left, never hides hands) */}
      <div
        className="pointer-events-none absolute bottom-16 sm:bottom-20 left-3 sm:left-6 z-[4]"
        aria-label={`Interviewer: ${firstName}`}
      >
        <div className="rounded-md bg-gradient-to-b from-[#4A2E1A] to-[#2B190C] p-[3px] shadow-xl border border-[#7A5438]/60">
          <div className="rounded-[3px] bg-gradient-to-b from-[#F5D08A] via-[#DFB05C] to-[#C28D38] px-3 py-1 text-left shadow-inner">
            <p className="font-display font-extrabold text-xs sm:text-sm leading-tight text-[#2B190C] tracking-tight">
              {firstName}
            </p>
            <p className="text-[9px] sm:text-[10px] font-bold leading-tight text-[#4A2E1A]/90">
              {roleLabel}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
