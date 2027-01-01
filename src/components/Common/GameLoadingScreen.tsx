import { useEffect, useMemo, useState } from 'react';
import { isLowEndDevice, prefersReducedMotion } from '@/src/utils/deviceCapabilities';

const SELECTED_ANIMAL_KEY = 'hilodude_selected_animal_v1';

interface AnimalRunnerMeta {
  id: string;
  name: string;
  fur: string;
  furLight: string;
  furDark: string;
  accent: string;
}

const ANIMAL_RUNNERS: Record<string, AnimalRunnerMeta> = {
  hoot: { id: 'hoot', name: 'Hoot', fur: '#8E623C', furLight: '#F3DFBC', furDark: '#4D321B', accent: '#C94A38' },
  zara: { id: 'zara', name: 'Zara', fur: '#D6692B', furLight: '#FFF3E4', furDark: '#863710', accent: '#2D6A74' },
  tara: { id: 'tara', name: 'Tara', fur: '#8793A2', furLight: '#CFD7E0', furDark: '#4F5A67', accent: '#D9A74B' },
  bruno: { id: 'bruno', name: 'Bruno', fur: '#C48A45', furLight: '#F7DFB9', furDark: '#70491C', accent: '#3E7A56' },
  leo: { id: 'leo', name: 'Leo', fur: '#D59C41', furLight: '#FCE8BE', furDark: '#7D5015', accent: '#B53830' },
};

const LOADING_TIPS = [
  { en: 'Pause for one calm second before answering', ta: 'பதில் சொல்லும் முன் ஒரு நொடி நிதானியுங்கள்' },
  { en: 'Speak in short, clear sentences first', ta: 'முதலில் சிறிய, தெளிவான வாக்கியங்களில் பேசுங்கள்' },
  { en: 'Listen to the stress on key words in movies', ta: 'படங்களில் முக்கிய வார்த்தைகளின் அழுத்தத்தை கவனியுங்கள்' },
  { en: 'Use "would like" when asking politely', ta: 'மரியாதையாக கேட்க "would like" பயன்படுத்துங்கள்' },
  { en: 'Shadow one line slowly before normal speed', ta: 'சாதாரண வேகத்திற்கு முன் ஒரு வரியை மெதுவாக பேசுங்கள்' },
];

const DAILY_WORDS = [
  { word: 'Steady', meaning: 'Calm, even and reliable', ta: 'நிலையான' },
  { word: 'Clarity', meaning: 'Easy to hear and understand', ta: 'தெளிவு' },
  { word: 'Curious', meaning: 'Eager to learn and ask', ta: 'ஆர்வமுள்ள' },
  { word: 'Composed', meaning: 'Calm under pressure', ta: 'அமைதியான' },
  { word: 'Prompt', meaning: 'Quick and on time', ta: 'உடனடியான' },
  { word: 'Articulate', meaning: 'Able to express ideas clearly', ta: 'தெளிவாக பேசும்' },
  { word: 'Resilient', meaning: 'Bounces back from mistakes', ta: 'மீண்டு எழும்' },
];

const SPROUT_LETTERS = ['A', 'E', 'I', 'O', 'U', 'S', 'P', 'K', 'R'];

function readSelectedAnimal(): AnimalRunnerMeta {
  if (typeof window === 'undefined') return ANIMAL_RUNNERS.hoot;
  try {
    const raw = window.localStorage.getItem(SELECTED_ANIMAL_KEY);
    if (raw && ANIMAL_RUNNERS[raw]) return ANIMAL_RUNNERS[raw];
  } catch {
    // ignore storage errors
  }
  return ANIMAL_RUNNERS.hoot;
}

function getDailyWord() {
  const dayIndex = Math.floor(Date.now() / 86_400_000) % DAILY_WORDS.length;
  return DAILY_WORDS[Math.abs(dayIndex)];
}

function MiniAnimalSilhouette({ meta }: { meta: AnimalRunnerMeta }) {
  return (
    <svg viewBox="0 0 40 40" className="w-8 h-8 shrink-0" aria-hidden="true">
      {/* Ears / crest */}
      {meta.id === 'hoot' ? (
        <>
          <polygon points="10,16 14,6 18,14" fill={meta.furDark} />
          <polygon points="30,16 26,6 22,14" fill={meta.furDark} />
        </>
      ) : meta.id === 'tara' ? (
        <>
          <ellipse cx="9" cy="20" rx="6" ry="9" fill={meta.furDark} />
          <ellipse cx="31" cy="20" rx="6" ry="9" fill={meta.furDark} />
        </>
      ) : meta.id === 'leo' ? (
        <circle cx="20" cy="19" r="14" fill={meta.furDark} />
      ) : (
        <>
          <polygon points="9,18 13,6 19,14" fill={meta.furDark} />
          <polygon points="31,18 27,6 21,14" fill={meta.furDark} />
        </>
      )}
      {/* Head */}
      <circle cx="20" cy="20" r="11" fill={meta.fur} />
      {/* Inner face */}
      <ellipse cx="20" cy="22.5" rx="7.5" ry="6" fill={meta.furLight} />
      {/* Eyes */}
      <circle cx="16.2" cy="18.5" r="1.9" fill="#16243E" />
      <circle cx="23.8" cy="18.5" r="1.9" fill="#16243E" />
      <circle cx="16.8" cy="17.8" r="0.65" fill="#FFFBF3" />
      <circle cx="24.4" cy="17.8" r="0.65" fill="#FFFBF3" />
      {/* Nose / beak */}
      {meta.id === 'hoot' ? (
        <polygon points="18,21 22,21 20,25" fill="#D9931E" />
      ) : meta.id === 'tara' ? (
        <path d="M18.5 22 Q20 29 24 28" fill="none" stroke={meta.fur} strokeWidth="3.2" strokeLinecap="round" />
      ) : (
        <ellipse cx="20" cy="21.5" rx="2.4" ry="1.6" fill="#2A1C17" />
      )}
      {/* Scarf accent */}
      <rect x="11" y="29" width="18" height="4.5" rx="2" fill={meta.accent} />
    </svg>
  );
}

interface GameLoadingScreenProps {
  /** Real loading progress percentage (0–100) */
  progress: number;
  label?: string;
  /** True right as app becomes ready so the doors swing open */
  doorsOpen?: boolean;
  /** Compact inline mode for lazy route transitions */
  compact?: boolean;
}

export function GameLoadingScreen({
  progress,
  label = 'Preparing your study building',
  doorsOpen = false,
  compact = false,
}: GameLoadingScreenProps) {
  const animal = useMemo(() => readSelectedAnimal(), []);
  const word = useMemo(() => getDailyWord(), []);
  const [tipIdx, setTipIdx] = useState(0);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const clamped = Math.max(8, Math.min(100, Math.round(progress)));
  const lowEnd = isLowEndDevice();

  useEffect(() => {
    const id = window.setInterval(() => {
      setTipIdx((prev) => (prev + 1) % LOADING_TIPS.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  const tip = LOADING_TIPS[tipIdx];

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (compact || lowEnd || prefersReducedMotion()) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 14;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 8;
    setParallax({ x: nx, y: ny });
  };

  // Building block assembly thresholds driven by real loading progress
  const hasFoundation = clamped >= 10;
  const hasLeftWing = clamped >= 25;
  const hasRightWing = clamped >= 40;
  const hasUpperHall = clamped >= 55;
  const hasRoof = clamped >= 70;
  const hasLanterns = clamped >= 84;
  const hasDoorsReady = clamped >= 95 || doorsOpen;

  return (
    <div
      onPointerMove={handlePointerMove}
      role="status"
      aria-live="polite"
      className={`relative overflow-hidden flex flex-col items-center justify-center px-4 text-[#F6F0E4] bg-[#161B26] ${
        compact ? 'min-h-[46vh] py-6 rounded-[8px] my-4' : 'fixed inset-0 z-[120] min-h-[100dvh] py-8'
      }`}
    >
      {/* Distant parallax sky ridge silhouettes (flat solid tones — zero gradients, zero glow) */}
      {!compact && (
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 320"
          preserveAspectRatio="xMidYMax slice"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-90"
          style={{ transform: `translate3d(${-parallax.x * 0.45}px, ${-parallax.y * 0.35}px, 0)` }}
        >
          <rect x="0" y="0" width="1200" height="320" fill="#161B26" />
          {/* Quiet moon disc */}
          <circle cx="960" cy="68" r="24" fill="#F2DFB6" opacity="0.22" />
          {/* Far mountain blocks */}
          <polygon points="0,320 0,210 180,165 360,220 560,155 780,210 990,148 1200,200 1200,320" fill="#1E2534" />
          {/* Near ridge */}
          <polygon points="0,320 0,252 240,224 460,264 740,218 1020,258 1200,228 1200,320" fill="#252E40" />
        </svg>
      )}

      {/* Main scene container */}
      <div
        className="relative z-10 w-full max-w-lg flex flex-col items-center gap-4"
        style={!compact ? { transform: `translate3d(${parallax.x * 0.28}px, ${parallax.y * 0.2}px, 0)` } : undefined}
      >
        {/* Title without trailing full stop */}
        <div className="text-center space-y-1">
          <p className="font-display font-extrabold text-xl sm:text-2xl tracking-tight text-[#F6F0E4]">
            HILO DUDE
          </p>
          <p className="text-xs sm:text-sm text-[#D6CFBF]">{label}</p>
        </div>

        {/* Torch-lit study building assembled block by block */}
        <div className="relative w-full max-w-[380px] aspect-[16/10] flex items-end justify-center">
          <svg
            viewBox="0 0 380 230"
            className="w-full h-full overflow-visible"
            aria-label="Study building assembling block by block"
          >
            {/* Ground terrace */}
            <rect x="18" y="206" width="344" height="12" rx="2" fill="#3B312B" />

            {/* Left torch post & flat flame */}
            <rect x="44" y="148" width="6" height="58" fill="#5A4230" />
            <polygon
              points="47,130 54,144 47,149 40,144"
              fill="#D9931E"
              className="gl-torch-flicker"
            />
            <polygon points="47,136 50,144 47,147 44,144" fill="#F2DFB6" className="gl-torch-flicker" />

            {/* Right torch post & flat flame */}
            <rect x="330" y="148" width="6" height="58" fill="#5A4230" />
            <polygon
              points="333,130 340,144 333,149 326,144"
              fill="#D9931E"
              className="gl-torch-flicker"
            />
            <polygon points="333,136 336,144 333,147 330,144" fill="#F2DFB6" className="gl-torch-flicker" />

            {/* Block 1: Stone foundation */}
            {hasFoundation && (
              <g className="gl-block-drop">
                <rect x="74" y="190" width="232" height="16" fill="#5B534B" />
                <rect x="86" y="190" width="2" height="16" fill="#463E37" />
                <rect x="150" y="190" width="2" height="16" fill="#463E37" />
                <rect x="228" y="190" width="2" height="16" fill="#463E37" />
                <rect x="292" y="190" width="2" height="16" fill="#463E37" />
              </g>
            )}

            {/* Block 2: Left wing (Library) */}
            {hasLeftWing && (
              <g className="gl-block-drop">
                <rect x="82" y="118" width="76" height="72" fill="#B69872" />
                <rect x="96" y="134" width="20" height="28" rx="2" fill="#2A3346" />
                <rect x="124" y="134" width="20" height="28" rx="2" fill="#2A3346" />
                {hasLanterns && (
                  <>
                    <rect x="98" y="136" width="16" height="24" rx="1" fill="#E8B85B" />
                    <rect x="126" y="136" width="16" height="24" rx="1" fill="#E8B85B" />
                  </>
                )}
              </g>
            )}

            {/* Block 3: Right wing (Cinema hall) */}
            {hasRightWing && (
              <g className="gl-block-drop">
                <rect x="222" y="118" width="76" height="72" fill="#B69872" />
                <rect x="236" y="134" width="20" height="28" rx="2" fill="#2A3346" />
                <rect x="264" y="134" width="20" height="28" rx="2" fill="#2A3346" />
                {hasLanterns && (
                  <>
                    <rect x="238" y="136" width="16" height="24" rx="1" fill="#E8B85B" />
                    <rect x="266" y="136" width="16" height="24" rx="1" fill="#E8B85B" />
                  </>
                )}
              </g>
            )}

            {/* Block 4: Center grand hall */}
            {hasUpperHall && (
              <g className="gl-block-drop">
                <rect x="150" y="92" width="80" height="98" fill="#D5BC98" />
                <rect x="168" y="106" width="44" height="26" rx="13" fill="#2A3346" />
                {hasLanterns && <rect x="172" y="110" width="36" height="18" rx="9" fill="#F2DFB6" />}
              </g>
            )}

            {/* Block 5: Stepped roof ridge */}
            {hasRoof && (
              <g className="gl-block-drop">
                <polygon points="72,118 190,62 308,118" fill="#7C2D26" />
                <polygon points="142,92 190,50 238,92" fill="#9A362C" />
                <rect x="184" y="42" width="12" height="12" fill="#D9931E" />
              </g>
            )}

            {/* Grand double doors — swing open when ready */}
            {hasUpperHall && (
              <g>
                {/* Warm interior revealed behind doors */}
                <rect x="166" y="142" width="48" height="48" fill={hasDoorsReady ? '#F2DFB6' : '#1E1A18'} />
                {/* Left oak door */}
                <g
                  className={doorsOpen ? 'gl-door-open-l' : ''}
                  style={{ transformOrigin: '166px 166px' }}
                >
                  <rect x="166" y="142" width="24" height="48" fill="#5E3A26" stroke="#3B2316" strokeWidth="1.5" />
                  <circle cx="185" cy="168" r="2.2" fill="#D9931E" />
                </g>
                {/* Right oak door */}
                <g
                  className={doorsOpen ? 'gl-door-open-r' : ''}
                  style={{ transformOrigin: '214px 166px' }}
                >
                  <rect x="190" y="142" width="24" height="48" fill="#5E3A26" stroke="#3B2316" strokeWidth="1.5" />
                  <circle cx="195" cy="168" r="2.2" fill="#D9931E" />
                </g>
              </g>
            )}
          </svg>
        </div>

        {/* Animal character rolling a film reel across the progress bar leaving sprouting letters */}
        <div className="relative w-full pt-8 pb-2">
          {/* Sprouting letters left behind the rolling reel */}
          <div className="pointer-events-none absolute inset-x-0 top-1 h-7 flex items-end justify-between px-3">
            {SPROUT_LETTERS.map((ltr, i) => {
              const threshold = Math.round(((i + 0.5) / SPROUT_LETTERS.length) * 100);
              const sprouted = clamped >= threshold;
              return (
                <span
                  key={ltr + i}
                  className={`font-display font-extrabold text-xs sm:text-sm text-[#9BE2C0] transition-opacity ${
                    sprouted ? 'gl-letter-sprout opacity-100' : 'opacity-0'
                  }`}
                >
                  {ltr}
                </span>
              );
            })}
          </div>

          {/* Moving character + spinning film reel */}
          <div
            className="absolute top-0 -translate-x-1/2 flex items-end gap-0.5 transition-transform duration-200 ease-out"
            style={{ left: `${clamped}%` }}
          >
            <MiniAnimalSilhouette meta={animal} />
            <svg viewBox="0 0 28 28" className="w-6 h-6 text-[#D9931E] gl-reel-roll shrink-0" aria-hidden="true">
              <circle cx="14" cy="14" r="11" fill="#1E1815" stroke="currentColor" strokeWidth="2.2" />
              <circle cx="14" cy="7.5" r="2.1" fill="currentColor" />
              <circle cx="20.5" cy="14" r="2.1" fill="currentColor" />
              <circle cx="14" cy="20.5" r="2.1" fill="currentColor" />
              <circle cx="7.5" cy="14" r="2.1" fill="currentColor" />
              <circle cx="14" cy="14" r="3" fill="currentColor" />
            </svg>
          </div>

          {/* Progress rail */}
          <div className="w-full h-3 rounded-[4px] bg-[#283142] overflow-hidden border border-[#3E4C66]">
            <div
              className="h-full bg-[#D9931E] transition-all duration-200 ease-out"
              style={{ width: `${clamped}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs text-[#C8C2B4]">
            <span>{animal.name} is rolling the reel</span>
            <span className="font-mono-num font-bold text-[#F2DFB6]">{clamped}%</span>
          </div>
        </div>

        {/* Rotating English tip (with Tamil meaning) + Word of the Day */}
        {!compact && (
          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#2E384B] text-left">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#D9931E]">
                Speaking tip
              </p>
              <p className="text-xs sm:text-sm text-[#F6F0E4] mt-0.5">{tip.en}</p>
              <p className="font-tamil text-xs text-[#9AD5CA] mt-0.5">{tip.ta}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#D9931E]">
                Word of the day
              </p>
              <p className="font-display font-bold text-sm text-[#F6F0E4] mt-0.5">
                {word.word}
                <span className="font-sans font-normal text-xs text-[#C8C2B4]"> — {word.meaning}</span>
              </p>
              <p className="font-tamil text-xs text-[#9AD5CA] mt-0.5">{word.ta}</p>
            </div>
          </div>
        )}
      </div>

      {/* Full-height door sweep overlay when doorsOpen triggers */}
      {doorsOpen && !compact && (
        <div className="pointer-events-none fixed inset-0 z-[130] flex">
          <div className="w-1/2 h-full bg-[#3B2316] gl-curtain-exit-l" />
          <div className="w-1/2 h-full bg-[#3B2316] gl-curtain-exit-r" />
        </div>
      )}
    </div>
  );
}
