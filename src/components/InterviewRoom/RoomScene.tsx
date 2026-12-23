import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Box } from 'lucide-react';
import type { AvatarActivity, AvatarEmotion, JudgeId, Viseme } from '@/src/types';
import { JUDGES } from '@/src/constants/config';
import { JudgeAvatar } from '@/src/components/Avatar/JudgeAvatar';
import { computeJudgeFrameSize } from '@/src/components/Avatar/judgeRigData';
import type { SoundCueType } from '@/src/components/Avatar/GestureScheduler';
import { CeilingFan3D } from './CeilingFan3D';
import { ThreeInterviewerScene } from './ThreeInterviewerScene';
import type { InterviewActionCue } from './ThreeInterviewerRig';

interface RoomSceneProps {
  judgeId: JudgeId;
  outfitId?: string;
  activity: AvatarActivity;
  emotion: AvatarEmotion;
  viseme: Viseme;
  micLevel: number;
  micPeak: boolean;
  reducedMotion: boolean;
  actionCue?: InterviewActionCue | null;
  subtitleText: string;
  onSoundCue?: (cue: SoundCueType) => void;
  children?: ReactNode;
}

type DayPhase = 'morning' | 'afternoon' | 'evening' | 'night';

function getDayPhase(hour: number): DayPhase {
  if (hour >= 6 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 20) return 'evening';
  return 'night';
}

const SKY_GRADIENTS: Record<DayPhase, [string, string]> = {
  morning: ['#8FC4EE', '#FCE8C5'],
  afternoon: ['#6FA8DF', '#D9ECFB'],
  evening: ['#4F5D8A', '#F1A66E'],
  night: ['#0F1932', '#1F2F52'],
};

const LIGHT_WASH: Record<DayPhase, string> = {
  morning: 'rgba(255, 232, 185, 0.20)',
  afternoon: 'rgba(225, 242, 255, 0.16)',
  evening: 'rgba(255, 178, 112, 0.22)',
  night: 'rgba(255, 200, 128, 0.13)',
};

export function RoomScene({
  judgeId,
  outfitId,
  activity,
  emotion,
  viseme,
  micLevel,
  micPeak,
  reducedMotion,
  actionCue,
  subtitleText,
  onSoundCue,
  children,
}: RoomSceneProps) {
  const judge = JUDGES[judgeId] || JUDGES.judge_male;
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [drinkProgress, setDrinkProgress] = useState(0);
  const [render3D, setRender3D] = useState(true);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Smooth sweeping second hand for wall clock (pauses when tab hidden)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) setNowMs(Date.now());
    }, reducedMotion ? 1000 : 120);
    return () => window.clearInterval(id);
  }, [reducedMotion]);

  const handleDrinkChange = useCallback((p: number) => {
    setDrinkProgress(p);
  }, []);

  const handleWebGLUnavailable = useCallback(() => {
    setWebglUnavailable(true);
    setRender3D(false);
  }, []);

  const now = new Date(nowMs);
  const phase = getDayPhase(now.getHours());
  const sky = SKY_GRADIENTS[phase];
  const hours = now.getHours() % 12;
  const minutes = now.getMinutes();
  const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
  const secAngle = seconds * 6;
  const minAngle = minutes * 6 + seconds * 0.1;
  const hourAngle = hours * 30 + minutes * 0.5;

  const isListening = activity === 'listening';
  const showDeskGlass = drinkProgress < 0.12;
  const frameSize = computeJudgeFrameSize(viewport.w, viewport.h);
  const deskHeightPct = viewport.w < 640 ? 18 : 19;
  const use3D = render3D && !webglUnavailable;

  // One-point perspective vanishing point behind judge's head at ~40% frame height
  // (y=360 on 900 height viewBox)
  return (
    <div className="relative w-full h-full overflow-hidden bg-[#1B1410] room-enter select-none">
      {/* Subtle 3D / 2D View Switcher (top-right corner below header) */}
      {!webglUnavailable && (
        <button
          type="button"
          onClick={() => setRender3D((v) => !v)}
          title={use3D ? 'Switch to 2D Lite View' : 'Switch to 3D Studio View'}
          className="absolute top-14 left-4 z-30 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/55 hover:bg-black/75 border border-white/20 text-[11px] font-bold text-amber-100 transition-colors"
        >
          <Box className="w-3.5 h-3.5 text-amber-300" />
          {use3D ? '3D Studio' : '2D Lite'}
        </button>
      )}

      {use3D ? (
        <>
          {/* Full-screen realistic 3D Interviewer & Formal 3D Room (no backdrop-blur over WebGL) */}
          <div className="absolute inset-0 z-0">
            <ThreeInterviewerScene
              judgeId={judgeId}
              outfitId={outfitId}
              activity={activity}
              emotion={emotion}
              viseme={viseme}
              micLevel={micLevel}
              reducedMotion={reducedMotion}
              actionCue={actionCue}
              onWebGLUnavailable={handleWebGLUnavailable}
              className="w-full h-full"
            />
          </div>

          {/* Crisp Judge Nameplate mounted cleanly at bottom-left above controls */}
          <div className="pointer-events-none hidden sm:inline-flex flex-col items-start absolute left-6 bottom-[82px] z-20 px-3 py-1 rounded-[4px] border border-[#D4AF6A]/65 shadow-lg bg-gradient-to-b from-[#3E2A1A]/95 to-[#23170F]/95">
            <span className="text-[11px] font-display font-bold tracking-wide text-[#F3DFB4] leading-tight whitespace-nowrap">
              {judge.name}
            </span>
            <span className="text-[9px] text-[#CBB28A]/90 leading-tight whitespace-nowrap">
              {judge.title}
            </span>
          </div>
        </>
      ) : (
        <>
      {/* 1. Background Room Layer (subtle 2.5px depth-of-field blur on wall objects) */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full"
        style={{ filter: 'blur(2.2px)' }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="rmCeiling" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E1D6C8" />
            <stop offset="70%" stopColor="#CFC0AC" />
            <stop offset="100%" stopColor="#BCA891" />
          </linearGradient>

          <linearGradient id="rmBackWall" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#C8B49B" />
            <stop offset="56%" stopColor="#B89D80" />
            <stop offset="100%" stopColor="#94785B" />
          </linearGradient>

          <linearGradient id="rmLeftWall" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8A7157" />
            <stop offset="100%" stopColor="#B2987C" />
          </linearGradient>

          <linearGradient id="rmRightWall" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#9E8266" />
            <stop offset="100%" stopColor="#745C45" />
          </linearGradient>

          <linearGradient id="rmWainscot" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#5C3E2A" />
            <stop offset="100%" stopColor="#352216" />
          </linearGradient>

          <linearGradient id="rmWindowSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={sky[0]} />
            <stop offset="100%" stopColor={sky[1]} />
          </linearGradient>

          <radialGradient id="rmWallAo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1D120A" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#1D120A" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="rmKeyWash" cx="28%" cy="22%" r="68%">
            <stop offset="0%" stopColor="#FFF0D2" stopOpacity={phase === 'night' ? '0.24' : '0.20'} />
            <stop offset="56%" stopColor="#EBC592" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.34" />
          </radialGradient>
        </defs>

        {/* Ceiling band across top 10–12% with crown molding */}
        <polygon points="0,0 1440,0 1245,112 195,112" fill="url(#rmCeiling)" />
        <polygon points="195,104 1245,104 1245,114 195,114" fill="#EFE7DB" opacity="0.7" />
        <polygon points="0,0 195,112 195,102 18,0" fill="#B5A18A" opacity="0.6" />
        <polygon points="1440,0 1245,112 1245,102 1422,0" fill="#9A856D" opacity="0.6" />

        {/* Back / side walls & floor (one-point perspective converging behind judge head at y=360) */}
        <rect x="195" y="112" width="1050" height="538" fill="url(#rmBackWall)" />
        <polygon points="0,0 195,112 195,650 0,790" fill="url(#rmLeftWall)" />
        <polygon points="1440,0 1245,112 1245,650 1440,790" fill="url(#rmRightWall)" />
        <polygon points="0,790 195,650 1245,650 1440,790 1440,900 0,900" fill="#322015" />

        {/* Subtle lower-third wood paneling / wainscoting */}
        <rect x="195" y="504" width="1050" height="146" fill="url(#rmWainscot)" />
        <rect x="195" y="498" width="1050" height="8" fill="#7C573C" />
        {[240, 410, 580, 750, 920, 1090].map((px) => (
          <rect key={px} x={px} y="522" width="128" height="106" rx="2" fill="none" stroke="#2B1A10" strokeWidth="3" opacity="0.55" />
        ))}

        {/* Left Window with frame, mullions & gentle outdoor daylight */}
        <g>
          <polygon points="36,188 164,232 164,534 36,568" fill="#463122" />
          <polygon points="48,202 152,240 152,522 48,552" fill="url(#rmWindowSky)" />
          {phase !== 'night' ? (
            <circle cx="96" cy={phase === 'evening' ? 405 : 295} r="28" fill="#FFF7DC" opacity="0.58" />
          ) : (
            <circle cx="104" cy="285" r="14" fill="#F2F6FF" opacity="0.72" />
          )}
          <line x1="100" y1="220" x2="100" y2="537" stroke="#3E2B1E" strokeWidth="6" />
          <line x1="48" y1="368" x2="152" y2="380" stroke="#3E2B1E" strokeWidth="6" />
          <polygon points="164,240 580,475 500,650 164,522" fill={LIGHT_WASH[phase]} className={reducedMotion ? '' : 'window-light'} />
        </g>

        {/* Small framed HILODUDE plaque on back wall (no floating circle) */}
        <g transform="translate(652, 168)">
          <rect x="-2" y="4" width="140" height="58" rx="4" fill="#2A1C12" opacity="0.28" />
          <rect x="0" y="0" width="136" height="54" rx="3" fill="#473021" stroke="#B68B4C" strokeWidth="2.5" />
          <rect x="6" y="6" width="124" height="42" rx="1.5" fill="#1F2937" />
          <rect x="10" y="10" width="116" height="34" fill="none" stroke="#D1B27A" strokeWidth="0.9" opacity="0.65" />
          <text
            x="68"
            y="26"
            textAnchor="middle"
            fill="#E8D2A6"
            fontSize="12"
            fontWeight="700"
            letterSpacing="2.4"
            fontFamily="Bricolage Grotesque, sans-serif"
          >
            HILODUDE
          </text>
          <text
            x="68"
            y="38"
            textAnchor="middle"
            fill="#9BA6B6"
            fontSize="6.6"
            letterSpacing="1.6"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            ENGLISH INTERVIEW
          </text>
        </g>

        {/* Framed Certificates */}
        <g transform="translate(296, 232)">
          <rect x="2" y="5" width="96" height="74" rx="2" fill="#2A1C12" opacity="0.24" />
          <rect x="0" y="0" width="96" height="74" rx="2" fill="#3D281A" stroke="#8F6D45" strokeWidth="2" />
          <rect x="7" y="7" width="82" height="60" fill="#F2ECE1" />
          <rect x="13" y="13" width="70" height="48" fill="none" stroke="#BFA270" strokeWidth="1" />
          <line x1="25" y1="26" x2="71" y2="26" stroke="#7A6B5D" strokeWidth="2.2" />
          <line x1="21" y1="35" x2="75" y2="35" stroke="#9B8E82" strokeWidth="1.4" />
          <line x1="26" y1="42" x2="70" y2="42" stroke="#9B8E82" strokeWidth="1.4" />
          <circle cx="68" cy="52" r="5" fill="#B5413E" opacity="0.82" />
        </g>
        <g transform="translate(410, 244)">
          <rect x="2" y="5" width="68" height="84" rx="2" fill="#2A1C12" opacity="0.24" />
          <rect x="0" y="0" width="68" height="84" rx="2" fill="#3D281A" stroke="#8F6D45" strokeWidth="2" />
          <rect x="6" y="6" width="56" height="72" fill="#EFE9DE" />
          <line x1="16" y1="26" x2="52" y2="26" stroke="#7A6B5D" strokeWidth="2" />
          <line x1="14" y1="36" x2="54" y2="36" stroke="#9B8E82" strokeWidth="1.3" />
          <line x1="16" y1="44" x2="52" y2="44" stroke="#9B8E82" strokeWidth="1.3" />
          <circle cx="34" cy="60" r="6" fill="#C49A45" opacity="0.75" />
        </g>

        {/* Analog Wall Clock with Ambient Occlusion Shadow & Smooth Sweeping Second Hand */}
        <g transform="translate(932, 244)">
          <ellipse cx="4" cy="10" rx="50" ry="50" fill="url(#rmWallAo)" />
          <circle cx="0" cy="0" r="46" fill="#3D281A" stroke="#9C7B50" strokeWidth="2.5" />
          <circle cx="0" cy="0" r="39" fill="#F7F3EA" />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i * 30 * Math.PI) / 180;
            const r1 = i % 3 === 0 ? 30 : 33;
            const r2 = 36;
            return (
              <line
                key={i}
                x1={Math.sin(a) * r1}
                y1={-Math.cos(a) * r1}
                x2={Math.sin(a) * r2}
                y2={-Math.cos(a) * r2}
                stroke="#2A2420"
                strokeWidth={i % 3 === 0 ? '2.4' : '1.2'}
                strokeLinecap="round"
              />
            );
          })}
          <line x1="0" y1="4" x2="0" y2="-20" stroke="#1E1A17" strokeWidth="3.2" strokeLinecap="round" transform={`rotate(${hourAngle})`} />
          <line x1="0" y1="5" x2="0" y2="-28" stroke="#1E1A17" strokeWidth="2.2" strokeLinecap="round" transform={`rotate(${minAngle})`} />
          <line x1="0" y1="8" x2="0" y2="-31" stroke="#B43B37" strokeWidth="1.2" strokeLinecap="round" transform={`rotate(${secAngle})`} />
          <circle cx="0" cy="0" r="3.2" fill="#B43B37" />
        </g>

        {/* Walnut Bookshelf with AO Shadow, Varied Books & Small Decorative Objects */}
        <g transform="translate(1030, 198)">
          <rect x="-6" y="10" width="198" height="404" fill="#1E120A" opacity="0.28" />
          <rect x="0" y="0" width="184" height="398" rx="2" fill="#462F20" />
          {[14, 104, 194, 284].map((sy, rowIdx) => (
            <g key={sy}>
              <rect x="12" y={sy} width="160" height="76" fill="#2E1D13" />
              {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((bi) => {
                if (rowIdx === 0 && bi === 7) {
                  return <circle key={bi} cx={18 + bi * 16 + 6} cy={sy + 58} r={10} fill="#B88E4D" opacity="0.85" />;
                }
                const bx = 18 + bi * 16 + (rowIdx % 2) * 2;
                const bh = 44 + ((bi * 13 + rowIdx * 7) % 24);
                const colors = ['#7D302E', '#2D4863', '#495C3F', '#8F6A35', '#5C445C', '#3A535C', '#9A573B', '#4A4E5A'];
                const bw = 11 + ((bi + rowIdx) % 4);
                const tilt = bi === 8 ? -10 : 0;
                return (
                  <rect
                    key={bi}
                    x={bx}
                    y={sy + 74 - bh}
                    width={bw}
                    height={bh}
                    rx="1"
                    fill={colors[(bi + rowIdx * 3) % colors.length]}
                    transform={tilt ? `rotate(${tilt} ${bx} ${sy + 74})` : undefined}
                  />
                );
              })}
              <rect x="10" y={sy + 74} width="164" height="10" fill="#5E402B" />
            </g>
          ))}
        </g>

        {/* Potted Plant on Left */}
        <g transform="translate(238, 458)">
          <ellipse cx="0" cy="186" rx="34" ry="8" fill="#1E130B" opacity="0.34" />
          <path d="M -24 128 L 24 128 L 19 186 L -19 186 Z" fill="#9D5436" />
          <rect x="-27" y="122" width="54" height="10" rx="2" fill="#B56544" />
          <path d="M 0 124 Q -28 82 -44 52 Q -12 72 0 124 Z" fill="#3F6B46" />
          <path d="M 0 124 Q 26 78 42 46 Q 14 70 0 124 Z" fill="#2F5536" />
          <path d="M 0 124 Q -8 66 -22 24 Q 4 58 0 124 Z" fill="#4D7E52" />
          <path d="M 0 124 Q 14 58 26 18 Q 2 52 0 124 Z" fill="#3C6B43" />
          <path d="M 0 124 Q -42 98 -56 82 Q -22 96 0 124 Z" fill="#365D3B" />
        </g>

        {/* Subtle wall brightness flicker (4Hz, ~2% amplitude as blades pass window light) */}
        <rect
          x="0"
          y="0"
          width="1440"
          height="900"
          fill="url(#rmKeyWash)"
          className={reducedMotion ? '' : 'lamp-glow'}
        />
      </svg>

      {/* 2. Centered 3-Blade Indian Ceiling Fan (Canvas 2D, exact 50% x, 30 fps) */}
      <div className="pointer-events-none absolute inset-0 z-10 flex items-start justify-center overflow-hidden">
        <CeilingFan3D
          reducedMotion={reducedMotion}
          width={1440}
          height={900}
          className="w-full h-full object-cover object-center"
        />
      </div>

      {/* 3. High-Back Leather Chair behind Judge with visible vertical stitching */}
      <div className="pointer-events-none absolute inset-x-0 flex justify-center z-10" style={{ bottom: `${deskHeightPct - 2}%` }}>
        <div
          className="relative w-[360px] sm:w-[440px] md:w-[520px] h-[300px] sm:h-[360px] rounded-t-[84px] border-t border-white/10 shadow-2xl"
          style={{
            background: 'linear-gradient(180deg, #32231B 0%, #1E140F 72%, #130D09 100%)',
          }}
        >
          {/* Tufted leather seams */}
          <div className="absolute inset-x-10 top-10 bottom-0 border-x border-black/35 flex justify-evenly opacity-45">
            <div className="w-px h-full bg-white/10" />
            <div className="w-px h-full bg-white/10" />
            <div className="w-px h-full bg-white/10" />
          </div>
        </div>
      </div>

      {/* 4. Medium Close-Up Foreground Human Judge (scaled to meet exact Section 1 framing rules!) */}
      <div
        className="pointer-events-none absolute inset-x-0 flex justify-center z-20"
        style={{ bottom: `${deskHeightPct - 18}%` }}
      >
        <div style={{ width: `${Math.round(frameSize.svgWidthPx)}px` }} className="shrink-0">
          <JudgeAvatar
            judgeId={judgeId}
            outfitId={outfitId}
            activity={activity}
            emotion={emotion}
            viseme={viseme}
            micLevel={micLevel}
            reducedMotion={reducedMotion}
            onSoundCue={onSoundCue}
            onDrinkChange={handleDrinkChange}
            className="w-full h-auto drop-shadow-[0_24px_38px_rgba(0,0,0,0.48)]"
          />
        </div>
      </div>

      {/* 5. Wooden Interview Desk Foreground (polished top reflection, beveled edge, props & contact shadows) */}
      <div
        className="absolute inset-x-0 bottom-0 z-25 pointer-events-none"
        style={{ height: `${deskHeightPct}%` }}
      >
        {/* Polished top surface with subtle soft reflection */}
        <div
          className="absolute inset-x-0 top-0 h-[20px] border-t border-[#A97B53]/65 shadow-[0_-10px_30px_rgba(0,0,0,0.42)]"
          style={{
            background: 'linear-gradient(180deg, #744D31 0%, #573822 52%, #472D1C 100%)',
          }}
        >
          <div className="absolute inset-x-12 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-100/30 to-transparent" />
          {/* Gentle daylight patch from left window onto desk surface */}
          <div className="absolute left-[8%] top-0 w-[26%] h-full bg-gradient-to-r from-amber-100/18 via-amber-100/10 to-transparent" />
        </div>
        {/* Visible wooden desk front */}
        <div
          className="absolute inset-x-0 top-[20px] bottom-0"
          style={{
            background: 'linear-gradient(180deg, #3D2719 0%, #24160E 65%, #160D09 100%)',
          }}
        >
          <div className="absolute inset-x-8 top-4 bottom-3 border border-[#6E492F]/25 rounded-sm" />
        </div>

        {/* Desk Props with soft contact shadows */}
        <div className="relative mx-auto max-w-6xl h-full px-4 sm:px-8">
          {/* Desktop Flag Stand */}
          <div className="hidden sm:flex flex-col items-center absolute left-8 -top-[58px]">
            <div className="w-[26px] h-[16px] rounded-[2px] overflow-hidden shadow-md border border-white/10">
              <div className="h-1/3 bg-[#E07A2E]" />
              <div className="h-1/3 bg-[#F6F5F0]" />
              <div className="h-1/3 bg-[#2E7D4F]" />
            </div>
            <div className="w-[2px] h-[44px] bg-[#C9A66B]" />
            <div className="w-7 h-2 rounded-full bg-[#8D6E3F] shadow" />
          </div>

          {/* Stack of Papers + Notepad + Pen */}
          <div className="hidden md:block absolute left-28 -top-[10px] -rotate-2">
            <div className="w-28 h-8 rounded-[2px] bg-[#E2DAC7] border border-[#BEB39A] shadow-[0_6px_12px_rgba(0,0,0,0.45)] translate-x-1.5 translate-y-1" />
            <div className="w-28 h-8 rounded-[3px] bg-[#F4EFE0] border border-[#C6BBA2] shadow-lg absolute inset-0" />
            <div className="w-16 h-1.5 rounded-full bg-[#1E293B] absolute -top-1 right-2 rotate-12" />
          </div>

          {/* Desk Lamp (warm glow edge on far right) */}
          <div className="hidden lg:flex flex-col items-center absolute right-10 -top-[72px]">
            <div className="w-14 h-7 rounded-t-full bg-[#24322B] border border-[#C9A66B]/50 shadow-lg" />
            <div className="w-2 h-11 bg-[#B38E52]" />
            <div className="w-11 h-2.5 rounded-full bg-[#24322B] shadow-[0_4px_10px_rgba(0,0,0,0.5)]" />
          </div>

          {/* Transparent Water Glass (hides seamlessly when judge lifts it to sip!) */}
          {showDeskGlass && (
            <div
              className="hidden sm:block absolute right-28 -top-[36px] w-7 h-10 rounded-b-md rounded-t-[3px] border border-sky-100/60 shadow-[0_6px_14px_rgba(0,0,0,0.45)] transition-opacity duration-300"
              style={{
                background:
                  'linear-gradient(180deg, rgba(220,242,255,0.22) 0%, rgba(162,216,248,0.42) 55%, rgba(205,235,255,0.62) 100%)',
              }}
            />
          )}

          {/* Small Judge Name Plate mounted neatly on Desk Front */}
          <div className="inline-flex flex-col items-start absolute left-4 sm:left-8 top-[30px] px-3 py-1 rounded-[4px] border border-[#D4AF6A]/60 shadow-lg bg-gradient-to-b from-[#3E2A1A] to-[#23170F]">
            <span className="text-[11px] font-display font-bold tracking-wide text-[#F3DFB4] leading-tight whitespace-nowrap">
              {judge.name}
            </span>
            <span className="text-[9px] text-[#CBB28A]/85 leading-tight whitespace-nowrap">
              {judge.title}
            </span>
          </div>
        </div>
      </div>

      {/* 6. Subtle Vignette */}
      <div
        className="pointer-events-none absolute inset-0 z-20"
        style={{
          background: 'radial-gradient(ellipse at center, transparent 52%, rgba(8, 5, 3, 0.46) 100%)',
        }}
      />
        </>
      )}

      {/* Quiet Listening Meter beside desk */}
      {isListening && (
        <div className="absolute right-4 sm:right-6 bottom-[22%] z-30 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-sm border border-white/15">
          <span
            className={`w-2 h-2 rounded-full transition-colors ${
              micPeak ? 'bg-amber-300' : 'bg-emerald-400'
            }`}
          />
          <div className="w-16 h-1.5 rounded-full bg-white/15 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-75 ${
                micPeak ? 'bg-amber-300' : 'bg-emerald-400'
              }`}
              style={{ width: `${Math.max(8, Math.round(micLevel * 100))}%` }}
            />
          </div>
        </div>
      )}

      {/* Slim Semi-Transparent Caption Strip (max 2 lines, 16–18px, pinned above control bar — NEVER over judge face/shoulders) */}
      {subtitleText && (
        <div className="pointer-events-none absolute inset-x-4 bottom-[80px] sm:bottom-[84px] z-30 flex justify-center">
          <p className="max-w-3xl px-4 py-1.5 rounded-lg bg-black/58 backdrop-blur-sm border border-white/12 text-white/95 text-[16px] sm:text-[17px] text-center leading-snug line-clamp-2 shadow-lg">
            {subtitleText}
          </p>
        </div>
      )}

      {/* Bottom control slot */}
      {children && (
        <div className="absolute inset-x-0 bottom-3.5 z-30 flex justify-center px-3">
          {children}
        </div>
      )}
    </div>
  );
}
