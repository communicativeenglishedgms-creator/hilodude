import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { getAnimalById, type AnimalId } from '@/src/constants/animalCast';
import { SPECIES_PALETTES } from './AnimalCharacters';

interface CharacterLoadingOverlayProps {
  animalId: AnimalId;
  reducedMotion?: boolean;
  onRetry: () => void;
}

/**
 * Lightweight SVG + CSS loading animation (< 30 KB) shown ONLY while
 * the interview session is genuinely loading (no artificial delay).
 * The selected animal character waves warmly, then sits down behind the desk
 * with three moving sound bars. After 8 seconds shows "Still loading" + Retry.
 */
export function CharacterLoadingOverlay({
  animalId,
  reducedMotion = false,
  onRetry,
}: CharacterLoadingOverlayProps) {
  const animal = getAnimalById(animalId);
  const pal = SPECIES_PALETTES[animal.id] || SPECIES_PALETTES.hoot;
  const [stalled, setStalled] = useState(false);

  useEffect(() => {
    setStalled(false);
    const timer = window.setTimeout(() => {
      setStalled(true);
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [animal.id]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Loading interview with ${animal.name}`}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#231812] text-[#F8EFE2] px-6 text-center"
    >
      <div className="w-full max-w-[260px] flex flex-col items-center gap-4">
        {/* Compact animated SVG character (< 6 KB) */}
        <svg
          viewBox="0 0 200 200"
          className={`w-44 h-44 sm:w-52 sm:h-52 ${reducedMotion ? '' : 'char-load-root'}`}
          aria-hidden="true"
        >
          {/* Warm backdrop halo */}
          <circle cx="100" cy="96" r="80" fill="#3A281E" />
          <circle cx="100" cy="96" r="64" fill="#4A3426" opacity="0.55" />

          {/* Character group that settles / sits down */}
          <g className={reducedMotion ? '' : 'char-load-sit'}>
            {/* Lion mane */}
            {pal.hasMane && (
              <circle cx="100" cy="76" r="46" fill="#8C4A18" stroke="#4D2508" strokeWidth="3" />
            )}

            {/* Waving right arm / wing */}
            <g
              className={reducedMotion ? '' : 'char-load-wave'}
              style={{ transformOrigin: '132px 124px' }}
            >
              <path
                d="M128 124 Q152 108 160 88"
                fill="none"
                stroke={pal.isBird ? pal.furMid : pal.outfitMain}
                strokeWidth="16"
                strokeLinecap="round"
              />
              <circle cx="161" cy="85" r="9" fill={pal.furMain} stroke={pal.furDark} strokeWidth="2" />
            </g>

            {/* Left resting arm */}
            <path
              d="M72 124 Q58 140 62 158"
              fill="none"
              stroke={pal.isBird ? pal.furMid : pal.outfitMain}
              strokeWidth="16"
              strokeLinecap="round"
            />

            {/* Torso & outfit */}
            <path
              d="M66 116 Q100 106 134 116 L140 166 L60 166 Z"
              fill={pal.outfitMain}
              stroke={pal.outfitDark}
              strokeWidth="2.5"
            />
            <polygon points="88,113 100,136 112,113" fill="#FAF4E8" />
            {pal.earStyle === 'tuft' ? (
              <g transform="translate(100 120)">
                <path d="M-12 -5 L0 0 L-12 5 Z" fill={pal.accent} />
                <path d="M12 -5 L0 0 L12 5 Z" fill={pal.accent} />
                <circle r="3" fill={pal.accent} />
              </g>
            ) : pal.earStyle === 'lion' ? (
              <polygon points="100,118 104,125 100,144 96,125" fill={pal.accent} />
            ) : (
              <path d="M88 119 Q100 126 112 119" fill="none" stroke={pal.accent} strokeWidth="3.5" strokeLinecap="round" />
            )}

            {/* Species ears */}
            {pal.earStyle === 'tuft' && (
              <>
                <path d="M74 52 Q66 36 58 28 Q64 46 70 58 Z" fill={pal.furDark} />
                <path d="M126 52 Q134 36 142 28 Q136 46 130 58 Z" fill={pal.furDark} />
              </>
            )}
            {pal.earStyle === 'fox' && (
              <>
                <polygon points="68,62 58,26 86,48" fill={pal.furMid} stroke={pal.furDark} strokeWidth="2" />
                <polygon points="71,57 64,35 81,49" fill="#FFEADB" />
                <polygon points="132,62 142,26 114,48" fill={pal.furMid} stroke={pal.furDark} strokeWidth="2" />
                <polygon points="129,57 136,35 119,49" fill="#FFEADB" />
              </>
            )}
            {pal.earStyle === 'elephant' && (
              <>
                <path d="M68 58 Q36 48 32 82 Q30 112 62 112 Z" fill={pal.furMid} stroke={pal.furDark} strokeWidth="2.5" />
                <path d="M132 58 Q164 48 168 82 Q170 112 138 112 Z" fill={pal.furMid} stroke={pal.furDark} strokeWidth="2.5" />
              </>
            )}
            {pal.earStyle === 'dog' && (
              <>
                <path d="M70 58 Q50 64 48 92 Q48 110 64 106 Z" fill={pal.furDark} />
                <path d="M130 58 Q150 64 152 92 Q152 110 136 106 Z" fill={pal.furDark} />
              </>
            )}
            {pal.earStyle === 'lion' && (
              <>
                <circle cx="70" cy="48" r="11" fill={pal.furMid} stroke={pal.furDark} strokeWidth="2" />
                <circle cx="130" cy="48" r="11" fill={pal.furMid} stroke={pal.furDark} strokeWidth="2" />
              </>
            )}

            {/* Head */}
            <ellipse cx="100" cy="78" rx="34" ry="31" fill={pal.furMain} stroke={pal.furDark} strokeWidth="2.5" />
            <ellipse cx="100" cy="88" rx="22" ry="16" fill={pal.faceLight} />

            {/* Eyes */}
            <circle cx="87" cy="75" r="7" fill="#FFFDF7" />
            <circle cx="113" cy="75" r="7" fill="#FFFDF7" />
            <circle cx="87" cy="75" r="4" fill="#16120F" />
            <circle cx="113" cy="75" r="4" fill="#16120F" />
            <circle cx="85.5" cy="73.5" r="1.4" fill="#FFFFFF" />
            <circle cx="111.5" cy="73.5" r="1.4" fill="#FFFFFF" />

            {/* Glasses for Hoot */}
            {pal.hasGlasses && (
              <g fill="none" stroke="#C49134" strokeWidth="2.2">
                <circle cx="87" cy="75" r="9.5" />
                <circle cx="113" cy="75" r="9.5" />
                <line x1="96.5" y1="75" x2="103.5" y2="75" />
              </g>
            )}

            {/* Nose / beak / trunk */}
            {pal.isBird ? (
              <polygon points="94,82 106,82 100,92" fill={pal.nose} stroke="#7A4C0C" strokeWidth="1.2" />
            ) : pal.hasTrunk ? (
              <path
                d="M93 84 Q100 84 107 84 Q109 102 102 114 Q97 116 95 110 Q97 100 93 84 Z"
                fill={pal.furMid}
                stroke={pal.furDark}
                strokeWidth="1.6"
              />
            ) : (
              <>
                <ellipse cx="100" cy="84" rx="6.5" ry="4.5" fill={pal.nose} />
                <path d="M93 92 Q100 97 107 92" fill="none" stroke={pal.furDark} strokeWidth="2" strokeLinecap="round" />
              </>
            )}
          </g>

          {/* Desk foreground */}
          <rect x="26" y="156" width="148" height="14" rx="3" fill="#8C5930" stroke="#4D2D15" strokeWidth="2" />
          <rect x="34" y="170" width="132" height="14" fill="#5D391D" />
        </svg>

        {/* Three moving sound bars */}
        <div className="flex items-end justify-center gap-2 h-7" aria-hidden="true">
          <span className={`w-2 rounded-sm bg-[#F5C563] ${reducedMotion ? 'h-4' : 'char-load-bar char-load-bar-1'}`} />
          <span className={`w-2 rounded-sm bg-[#F5C563] ${reducedMotion ? 'h-6' : 'char-load-bar char-load-bar-2'}`} />
          <span className={`w-2 rounded-sm bg-[#F5C563] ${reducedMotion ? 'h-3' : 'char-load-bar char-load-bar-3'}`} />
        </div>

        <p className="font-display font-bold text-lg text-[#FFF6E8]">
          {stalled ? 'Still loading' : `Opening ${animal.name}'s room…`}
        </p>

        {stalled && (
          <button
            type="button"
            onClick={() => {
              setStalled(false);
              onRetry();
            }}
            className="min-h-[48px] px-5 rounded-[8px] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Retry</span>
          </button>
        )}
      </div>
    </div>
  );
}
