import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { getAnimalById, type AnimalId } from '@/src/constants/animalCast';

interface CharacterLoadingOverlayProps {
  animalId: AnimalId;
  reducedMotion?: boolean;
  progress?: number;
  stageLabel?: string;
  onRetry: () => void;
}

interface LoadingPalette {
  fur: string;
  furLight: string;
  furDark: string;
  accent: string;
  outfit: string;
  outfitDark: string;
  trim: string;
  eyeIris: string;
  entranceClass: string;
  entranceLabel: string;
}

const LOADING_PALETTES: Record<AnimalId, LoadingPalette> = {
  hoot: {
    fur: '#8E623C',
    furLight: '#F3DFBC',
    furDark: '#4D321B',
    accent: '#C94A38',
    outfit: '#4B3A2C',
    outfitDark: '#2C2117',
    trim: '#C8A36E',
    eyeIris: '#E5A230',
    entranceClass: 'char-enter-glide',
    entranceLabel: 'gliding in',
  },
  zara: {
    fur: '#D6692B',
    furLight: '#FFF3E4',
    furDark: '#863710',
    accent: '#2D6A74',
    outfit: '#264653',
    outfitDark: '#162B34',
    trim: '#528A96',
    eyeIris: '#3A8268',
    entranceClass: 'char-enter-dash',
    entranceLabel: 'dashing in',
  },
  tara: {
    fur: '#8793A2',
    furLight: '#CFD7E0',
    furDark: '#4F5A67',
    accent: '#D9A74B',
    outfit: '#6D3A4F',
    outfitDark: '#462332',
    trim: '#A86480',
    eyeIris: '#5E4B3B',
    entranceClass: 'char-enter-stamp',
    entranceLabel: 'arriving gently',
  },
  bruno: {
    fur: '#C48A45',
    furLight: '#F7DFB9',
    furDark: '#70491C',
    accent: '#3E7A56',
    outfit: '#2F4D3A',
    outfitDark: '#1E3225',
    trim: '#699B77',
    eyeIris: '#6E4720',
    entranceClass: 'char-enter-bound',
    entranceLabel: 'bounding in',
  },
  leo: {
    fur: '#D59C41',
    furLight: '#FCE8BE',
    furDark: '#7D5015',
    accent: '#B53830',
    outfit: '#2E3B56',
    outfitDark: '#1B2438',
    trim: '#6B82B0',
    eyeIris: '#C27920',
    entranceClass: 'char-enter-stride',
    entranceLabel: 'striding in',
  },
  misha: {
    fur: '#B58963',
    furLight: '#F5E5D2',
    furDark: '#6A4B31',
    accent: '#C45B6B',
    outfit: '#4E3B5A',
    outfitDark: '#2E2136',
    trim: '#8A6F99',
    eyeIris: '#4E7D78',
    entranceClass: 'char-enter-dash',
    entranceLabel: 'arriving',
  },
  pip: {
    fur: '#F4F1E8',
    furLight: '#FFFDF8',
    furDark: '#2B2B30',
    accent: '#A83834',
    outfit: '#4F6D48',
    outfitDark: '#2F432B',
    trim: '#7C9E73',
    eyeIris: '#6B4E34',
    entranceClass: 'char-enter-bound',
    entranceLabel: 'hopping in',
  },
};

const SPEAKING_TIPS: ReadonlyArray<{ en: string; ta: string }> = [
  {
    en: 'Pause briefly before answering — calm beats rushing.',
    ta: 'பதில் சொல்லும் முன் ஒரு விநாடி நிறுத்துங்கள் — அமைதி வேகத்தை விட சிறந்தது.',
  },
  {
    en: 'Start with a clear point, then give one short example.',
    ta: 'முதலில் முக்கிய கருத்தைச் சொல்லி, பின்னர் ஒரு சிறிய உதாரணம் கொடுங்கள்.',
  },
  {
    en: 'Simple, correct words sound stronger than long difficult ones.',
    ta: 'நீளமான கடினச் சொற்களை விட எளிய சரியான சொற்களே வலிமையானவை.',
  },
  {
    en: 'Use “For example” to make your answer easy to remember.',
    ta: 'உங்கள் பதில் நினைவில் நிற்க “For example” என்று உதாரணம் சேர்க்கவும்.',
  },
  {
    en: 'If you forget a word, describe it in your own simple way.',
    ta: 'ஒரு சொல் மறந்தால், அதை உங்கள் எளிய முறையில் விவரிக்கவும்.',
  },
  {
    en: 'End your answer clearly so the listener knows you finished.',
    ta: 'பதில் முடிந்தது என்பதைக் காட்ட தெளிவான கடைசி வாக்கியம் சொல்லவும்.',
  },
];

/**
 * Pure SVG + CSS loading stage shown only while the interview session is genuinely loading.
 * - Distinct per-character entrance (glide, dash, gentle stamp, bound, stride)
 * - Short looping scene: enters with notebook, slides to desk, adjusts clothes, waves
 * - Real progress bar (transform: scaleX) + rotating English/Tamil speaking tip
 * - Leaves immediately when ready (no forced wait); shows "Still loading" + Retry after 8s
 */
export function CharacterLoadingOverlay({
  animalId,
  reducedMotion = false,
  progress = 20,
  stageLabel,
  onRetry,
}: CharacterLoadingOverlayProps) {
  const animal = getAnimalById(animalId);
  const pal = LOADING_PALETTES[animalId] || LOADING_PALETTES.hoot;
  const [stalled, setStalled] = useState(false);
  const [tipIdx, setTipIdx] = useState(() => {
    const ids: AnimalId[] = ['hoot', 'zara', 'tara', 'bruno', 'leo', 'misha', 'pip'];
    return Math.max(0, ids.indexOf(animalId)) % SPEAKING_TIPS.length;
  });

  useEffect(() => {
    setStalled(false);
    const timer = window.setTimeout(() => setStalled(true), 8000);
    return () => window.clearTimeout(timer);
  }, [animalId]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) {
        setTipIdx((prev) => (prev + 1) % SPEAKING_TIPS.length);
      }
    }, 3400);
    return () => window.clearInterval(id);
  }, []);

  const clampedProgress = Math.max(0.08, Math.min(1, progress / 100));
  const tip = SPEAKING_TIPS[tipIdx];

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Loading ${animal.name}`}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#1F1611] px-4 py-6 text-amber-50 select-none"
    >
      <div className="w-full max-w-[340px] flex flex-col items-center gap-4">
        {/* Compact SVG stage: character enters with notebook, slides to desk, adjusts clothes, waves */}
        <svg
          viewBox="0 0 320 208"
          className="w-full max-w-[300px] h-auto rounded-2xl border border-amber-900/50 bg-[#2B1E16]"
          aria-hidden="true"
        >
          {/* Warm evening study backdrop (flat vector + crisp cel light bands, zero blur/glow) */}
          <rect x="0" y="0" width="320" height="208" fill="#2A1D15" />
          <polygon points="36,0 132,0 108,148 16,148" fill="#F2C887" opacity="0.12" />
          <rect x="28" y="20" width="76" height="86" rx="8" fill="#3B291E" stroke="#6E4E33" strokeWidth="2.5" />
          <rect x="34" y="26" width="64" height="74" rx="4" fill="#E8AE68" opacity="0.32" />
          <line x1="66" y1="26" x2="66" y2="100" stroke="#5A3F2B" strokeWidth="2.5" />
          <line x1="34" y1="63" x2="98" y2="63" stroke="#5A3F2B" strokeWidth="2.5" />

          {/* Small bookshelf silhouette on right */}
          <rect x="232" y="28" width="62" height="114" rx="4" fill="#342419" stroke="#5B402A" strokeWidth="2" />
          <rect x="240" y="42" width="11" height="24" rx="1.5" fill="#9E4B3B" />
          <rect x="253" y="46" width="9" height="20" rx="1.5" fill="#46756D" />
          <rect x="264" y="38" width="12" height="28" rx="1.5" fill="#C99848" />
          <rect x="278" y="48" width="9" height="18" rx="1.5" fill="#5D6F8A" />
          <line x1="234" y1="68" x2="292" y2="68" stroke="#5B402A" strokeWidth="3" />
          <rect x="242" y="82" width="12" height="22" rx="1.5" fill="#4D684E" />
          <rect x="256" y="86" width="10" height="18" rx="1.5" fill="#B66B36" />
          <rect x="269" y="79" width="14" height="25" rx="1.5" fill="#7C5266" />
          <line x1="234" y1="106" x2="292" y2="106" stroke="#5B402A" strokeWidth="3" />

          {/* Floor line */}
          <rect x="0" y="160" width="320" height="48" fill="#1D140E" />

          {/* Speed lines during entrance (transform + opacity only) */}
          {!reducedMotion && (
            <g className="char-load-lines" stroke="#F7D59C" strokeWidth="2.5" strokeLinecap="round" opacity="0.55">
              <line x1="18" y1="92" x2="66" y2="92" />
              <line x1="10" y1="112" x2="54" y2="112" />
              <line x1="28" y1="132" x2="74" y2="132" />
            </g>
          )}

          {/* Moving character rig (unique entrance animation per character) */}
          <g className={reducedMotion ? '' : pal.entranceClass}>
            {/* Lion mane behind head */}
            {animalId === 'leo' && (
              <path
                d="M 160 40 Q 192 40 202 68 Q 214 96 196 116 Q 178 130 160 128 Q 142 130 124 116 Q 106 96 118 68 Q 128 40 160 40 Z"
                fill="#8C4A18"
                stroke="#4D2508"
                strokeWidth="2.5"
              />
            )}

            {/* Back torso & tailored outfit */}
            <path
              d="M 122 158 Q 126 114 146 108 L 174 108 Q 194 114 198 158 Z"
              fill={pal.outfit}
              stroke={pal.outfitDark}
              strokeWidth="2.5"
            />
            {/* Crisp anime cel shadow & highlight bands on outfit */}
            <path d="M 122 158 Q 126 114 140 110 L 146 158 Z" fill="#140C07" opacity="0.22" />
            <path d="M 184 110 Q 194 114 198 158 L 186 158 Z" fill="#FFF7E2" opacity="0.18" />

            {/* Collar trim / tie / bow / pearls */}
            <g className={reducedMotion ? '' : 'char-load-adjust'} style={{ transformOrigin: '160px 116px' }}>
              <path d="M 146 108 L 160 130 L 174 108 Z" fill="#FAF2E4" />
              {animalId === 'hoot' || animalId === 'pip' ? (
                <path d="M 160 116 L 147 111 L 147 121 Z M 160 116 L 173 111 L 173 121 Z" fill={pal.accent} />
              ) : animalId === 'tara' ? (
                <g fill={pal.accent}>
                  <circle cx="151" cy="112" r="2.6" />
                  <circle cx="156" cy="115" r="2.6" />
                  <circle cx="160" cy="116.5" r="2.6" />
                  <circle cx="164" cy="115" r="2.6" />
                  <circle cx="169" cy="112" r="2.6" />
                </g>
              ) : animalId === 'leo' ? (
                <polygon points="160,113 165,119 160,136 155,119" fill={pal.accent} />
              ) : (
                <path d="M 148 113 Q 160 122 172 113" fill="none" stroke={pal.accent} strokeWidth="4" strokeLinecap="round" />
              )}
            </g>

            {/* Left arm (adjusts clothes/collar then rests) */}
            <g className={reducedMotion ? '' : 'char-load-adjust-arm'} style={{ transformOrigin: '132px 124px' }}>
              <path
                d="M 134 114 Q 112 128 118 148 Q 124 156 138 150 Q 134 134 142 122 Z"
                fill={animalId === 'hoot' ? pal.fur : pal.outfit}
                stroke={pal.furDark}
                strokeWidth="2.2"
              />
              <circle cx="128" cy="148" r="8" fill={pal.fur} stroke={pal.furDark} strokeWidth="2" />
            </g>

            {/* Right waving arm */}
            <g className={reducedMotion ? '' : 'char-load-wave'} style={{ transformOrigin: '188px 124px' }}>
              <path
                d="M 186 114 Q 212 104 220 88 Q 226 92 222 104 Q 212 124 190 130 Z"
                fill={animalId === 'hoot' ? pal.fur : pal.outfit}
                stroke={pal.furDark}
                strokeWidth="2.2"
              />
              <circle cx="220" cy="90" r="8" fill={pal.fur} stroke={pal.furDark} strokeWidth="2" />
            </g>

            {/* Species Ears */}
            {animalId === 'hoot' && (
              <>
                <path d="M 136 58 L 122 36 L 146 50 Z" fill={pal.furDark} />
                <path d="M 184 58 L 198 36 L 174 50 Z" fill={pal.furDark} />
              </>
            )}
            {animalId === 'zara' && (
              <>
                <polygon points="130,66 122,34 150,54" fill={pal.fur} stroke={pal.furDark} strokeWidth="2.2" />
                <polygon points="134,60 128,42 144,54" fill="#FFEADB" />
                <polygon points="190,66 198,34 170,54" fill={pal.fur} stroke={pal.furDark} strokeWidth="2.2" />
                <polygon points="186,60 192,42 176,54" fill="#FFEADB" />
              </>
            )}
            {animalId === 'tara' && (
              <>
                <ellipse cx="116" cy="84" rx="20" ry="25" fill={pal.fur} stroke={pal.furDark} strokeWidth="2.4" />
                <ellipse cx="204" cy="84" rx="20" ry="25" fill={pal.fur} stroke={pal.furDark} strokeWidth="2.4" />
              </>
            )}
            {animalId === 'bruno' && (
              <>
                <path d="M 130 62 Q 112 72 114 102 Q 124 110 134 96 Z" fill={pal.furDark} />
                <path d="M 190 62 Q 208 72 206 102 Q 196 110 186 96 Z" fill={pal.furDark} />
              </>
            )}
            {animalId === 'leo' && (
              <>
                <circle cx="134" cy="54" r="10" fill={pal.fur} stroke={pal.furDark} strokeWidth="2" />
                <circle cx="186" cy="54" r="10" fill={pal.fur} stroke={pal.furDark} strokeWidth="2" />
              </>
            )}
            {animalId === 'misha' && (
              <>
                <polygon points="130,66 124,38 148,54" fill={pal.fur} stroke={pal.furDark} strokeWidth="2.2" />
                <polygon points="190,66 196,38 172,54" fill={pal.fur} stroke={pal.furDark} strokeWidth="2.2" />
              </>
            )}
            {animalId === 'pip' && (
              <>
                <circle cx="134" cy="54" r="11" fill={pal.furDark} />
                <circle cx="186" cy="54" r="11" fill={pal.furDark} />
              </>
            )}

            {/* Head with crisp anime cel-shading bands */}
            <circle cx="160" cy="82" r="34" fill={pal.fur} stroke={pal.furDark} strokeWidth="2.6" />
            <path d="M 134 59 Q 124 84 140 108 Q 150 114 158 115 Q 138 106 135 84 Q 133 68 134 59 Z" fill="#180D08" opacity="0.14" />
            <path d="M 150 51 Q 172 47 186 60 Q 172 54 150 51 Z" fill="#FFF9E8" opacity="0.34" />
            <ellipse cx="160" cy="91" rx="22" ry="18" fill={pal.furLight} />

            {/* Soft anime cheek blush */}
            <ellipse cx="138" cy="89" rx="5.5" ry="2.8" fill="#F08A7E" opacity="0.52" />
            <ellipse cx="182" cy="89" rx="5.5" ry="2.8" fill="#F08A7E" opacity="0.52" />

            {/* Expressive anime eyes with crisp catchlights */}
            <circle cx="147" cy="77" r="7.5" fill="#FFFDF7" stroke="#5A3F2B" strokeWidth="1.5" />
            <circle cx="173" cy="77" r="7.5" fill="#FFFDF7" stroke="#5A3F2B" strokeWidth="1.5" />
            <circle cx="147" cy="77.5" r="5" fill={pal.eyeIris} />
            <circle cx="173" cy="77.5" r="5" fill={pal.eyeIris} />
            <circle cx="147" cy="77.5" r="2.7" fill="#14100D" />
            <circle cx="173" cy="77.5" r="2.7" fill="#14100D" />
            <circle cx="145" cy="75" r="2" fill="#FFFFFF" />
            <circle cx="171" cy="75" r="2" fill="#FFFFFF" />
            <path d="M 140 73.5 Q 147 68 154 73.5" fill="none" stroke="#24150B" strokeWidth="2" strokeLinecap="round" />
            <path d="M 166 73.5 Q 173 68 180 73.5" fill="none" stroke="#24150B" strokeWidth="2" strokeLinecap="round" />

            {/* Hoot glasses */}
            {animalId === 'hoot' && (
              <g fill="none" stroke="#C89B42" strokeWidth="2.2">
                <circle cx="147" cy="77" r="10.2" />
                <circle cx="173" cy="77" r="10.2" />
                <line x1="157.2" y1="77" x2="162.8" y2="77" />
              </g>
            )}

            {/* Beak / trunk / friendly smile */}
            {animalId === 'hoot' ? (
              <path d="M 154 83 L 166 83 L 160 94 Z" fill="#E39B2D" stroke="#6E420E" strokeWidth="1.5" />
            ) : animalId === 'tara' ? (
              <path d="M 154 86 Q 158 106 168 102 Q 170 96 166 86 Z" fill={pal.fur} stroke={pal.furDark} strokeWidth="1.8" />
            ) : (
              <>
                <ellipse cx="160" cy="87" rx="5" ry="3.5" fill={pal.furDark} />
                <path d="M 152 94 Q 160 100 168 94" fill="none" stroke={pal.furDark} strokeWidth="2" strokeLinecap="round" />
              </>
            )}

            {/* Carried notebook that slides smoothly onto the desk */}
            <g className={reducedMotion ? '' : 'char-load-notebook'}>
              <rect x="98" y="128" width="32" height="24" rx="3" fill="#F7EAD2" stroke="#5A3F2B" strokeWidth="2" />
              <line x1="104" y1="128" x2="104" y2="152" stroke={pal.accent} strokeWidth="3.5" />
              <line x1="110" y1="136" x2="124" y2="136" stroke="#8C7458" strokeWidth="1.6" strokeLinecap="round" />
              <line x1="110" y1="142" x2="121" y2="142" stroke="#8C7458" strokeWidth="1.6" strokeLinecap="round" />
            </g>
          </g>

          {/* Desk foreground */}
          <rect x="44" y="152" width="232" height="12" rx="4" fill="#6A462B" stroke="#3B2414" strokeWidth="2" />
          <rect x="52" y="164" width="216" height="44" fill="#4B311E" />
          {/* Little notebook resting accent shadow on desk */}
          <rect x="92" y="148" width="36" height="5" rx="2" fill="#2A1B11" opacity="0.45" />
          {/* Warm desk lamp silhouette */}
          <path d="M 244 152 L 244 128 L 234 122" fill="none" stroke="#C89B42" strokeWidth="3" strokeLinecap="round" />
          <path d="M 222 126 Q 234 112 246 126 Z" fill="#D4A44C" stroke="#5A3F2B" strokeWidth="1.6" />
          <rect x="234" y="149" width="20" height="4" rx="2" fill="#A87A30" />

          {/* Small anime sparkles when settled */}
          {!reducedMotion && (
            <g className="char-load-sparkle" fill="#FFE69A">
              <path d="M 218 52 L 220 58 L 226 60 L 220 62 L 218 68 L 216 62 L 210 60 L 216 58 Z" />
              <path d="M 102 68 L 103.5 72.5 L 108 74 L 103.5 75.5 L 102 80 L 100.5 75.5 L 96 74 L 100.5 72.5 Z" />
            </g>
          )}
        </svg>

        {/* Character name & real loading stage */}
        <div className="text-center space-y-1">
          <p className="text-lg font-display font-bold text-amber-50">
            {stalled ? 'Still loading…' : `${animal.name} is ${pal.entranceLabel}…`}
          </p>
          <p className="text-xs text-amber-200/80">
            {stalled
              ? 'Your connection seems slow. You can wait or try again.'
              : stageLabel || 'Setting up your interview room'}
          </p>
        </div>

        {/* Real progress bar (scaleX only) + 3 subtle sound bars */}
        <div className="w-full flex items-center gap-3">
          <div className="flex-1 h-2 rounded-full bg-amber-950/90 border border-amber-800/50 overflow-hidden">
            <div
              className="h-full w-full bg-amber-400 origin-left transition-transform duration-300 ease-out"
              style={{ transform: `scaleX(${clampedProgress.toFixed(3)})` }}
            />
          </div>
          <div className="flex items-end gap-1 h-5 shrink-0" aria-hidden="true">
            <span className={`w-1 rounded-full bg-amber-400 ${reducedMotion ? 'h-2.5' : 'char-load-bar char-load-bar-1'}`} />
            <span className={`w-1 rounded-full bg-amber-300 ${reducedMotion ? 'h-4' : 'char-load-bar char-load-bar-2'}`} />
            <span className={`w-1 rounded-full bg-amber-500 ${reducedMotion ? 'h-3' : 'char-load-bar char-load-bar-3'}`} />
          </div>
        </div>

        {/* One rotating English tip with Tamil meaning */}
        <div className="w-full rounded-xl bg-[#271C15] border border-amber-900/50 px-3.5 py-2.5 text-center space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">Quick Tip</p>
          <p className="text-xs sm:text-sm text-amber-50 leading-snug">{tip.en}</p>
          <p className="text-[11px] sm:text-xs text-amber-200/80 leading-snug">{tip.ta}</p>
        </div>

        {stalled && (
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[48px] px-6 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-transform active:scale-[0.97]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Retry</span>
          </button>
        )}
      </div>
    </div>
  );
}
