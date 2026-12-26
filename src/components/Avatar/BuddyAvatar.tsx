import { useEffect, useId, useRef, useState } from 'react';
import type { AvatarActivity, AvatarEmotion, BuddyId, CustomBuddyAsset, Viseme } from '@/src/types';
import { BUDDIES } from '@/src/constants/config';

interface BuddyAvatarProps {
  buddyId: BuddyId;
  activity?: AvatarActivity;
  emotion?: AvatarEmotion;
  viseme?: Viseme;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  accessory?: string;
  customBuddies?: CustomBuddyAsset[];
  interactive?: boolean;
  lookX?: number;
  coverEyes?: boolean;
  peekPin?: boolean;
  errorShake?: boolean;
  successJump?: boolean;
  forceWave?: boolean;
  speaking?: boolean;
  onTap?: () => void;
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-11 h-11',
  sm: 'w-14 h-14',
  md: 'w-24 h-24',
  lg: 'w-32 h-32',
  xl: 'w-40 h-40 sm:w-44 sm:h-44',
};

interface FlatPalette {
  circle: string;
  fur: string;
  furDeep: string;
  muzzle: string;
  earInner: string;
  nose: string;
  mouth: string;
  cheek: string;
  shoulder: string;
  earKind: 'round' | 'pointed' | 'tall' | 'floppy' | 'tuft' | 'crest' | 'antenna' | 'hood';
}

// Flat vector, zero outlines, 2-3 muted natural tones per buddy (all 12 original animal buddies).
// Solid calm blue circle backdrop (#BFD9F5) for a unified storybook portrait family.
const FLAT_PALETTES: Record<BuddyId, FlatPalette> = {
  balu: {
    circle: '#BFD9F5',
    fur: '#9B7558',
    furDeep: '#7C5B42',
    muzzle: '#F4EAE0',
    earInner: '#D6B9A3',
    nose: '#3C2D24',
    mouth: '#4D3B30',
    cheek: '#DFA59B',
    shoulder: '#6E503B',
    earKind: 'round',
  },
  web_wing: {
    circle: '#BFD9F5',
    fur: '#647D99',
    furDeep: '#4B637D',
    muzzle: '#F2F4F7',
    earInner: '#CBD7E3',
    nose: '#C48A5A',
    mouth: '#3E4F61',
    cheek: '#DFABA8',
    shoulder: '#425870',
    earKind: 'tuft',
  },
  shadow_kid: {
    circle: '#BFD9F5',
    fur: '#586178',
    furDeep: '#3F4659',
    muzzle: '#ECEFF4',
    earInner: '#BFC9DB',
    nose: '#2C3240',
    mouth: '#373F52',
    cheek: '#D3AEBA',
    shoulder: '#363C4D',
    earKind: 'pointed',
  },
  captain_shield: {
    circle: '#BFD9F5',
    fur: '#6B7FA3',
    furDeep: '#506282',
    muzzle: '#F4F2EE',
    earInner: '#C9D2E0',
    nose: '#2E3545',
    mouth: '#3A4354',
    cheek: '#DFABA8',
    shoulder: '#465775',
    earKind: 'floppy',
  },
  iron_spark: {
    circle: '#BFD9F5',
    fur: '#BC7B63',
    furDeep: '#995D48',
    muzzle: '#F7EFE6',
    earInner: '#E4C2B2',
    nose: '#4A3128',
    mouth: '#593E33',
    cheek: '#E5B09E',
    shoulder: '#8B5440',
    earKind: 'round',
  },
  sorcerer_mia: {
    circle: '#BFD9F5',
    fur: '#8F82A6',
    furDeep: '#716487',
    muzzle: '#F5F2F7',
    earInner: '#D8CEE6',
    nose: '#4A4057',
    mouth: '#544863',
    cheek: '#E2B4C8',
    shoulder: '#635778',
    earKind: 'tall',
  },
  robo_buddy: {
    circle: '#BFD9F5',
    fur: '#6B9C9A',
    furDeep: '#4E7D7B',
    muzzle: '#EEF5F4',
    earInner: '#B7D9D7',
    nose: '#2D4D4B',
    mouth: '#345755',
    cheek: '#DFB1A8',
    shoulder: '#45706E',
    earKind: 'antenna',
  },
  dino_dash: {
    circle: '#BFD9F5',
    fur: '#739C7B',
    furDeep: '#567D5E',
    muzzle: '#F3F5E8',
    earInner: '#BBD1BA',
    nose: '#3A523E',
    mouth: '#445E49',
    cheek: '#E0ADA0',
    shoulder: '#4B6E52',
    earKind: 'crest',
  },
  luna_fox: {
    circle: '#BFD9F5',
    fur: '#C47E58',
    furDeep: '#9E5E3D',
    muzzle: '#F8F0E8',
    earInner: '#E8C6B0',
    nose: '#382B24',
    mouth: '#4A3830',
    cheek: '#E3AA98',
    shoulder: '#8F5336',
    earKind: 'pointed',
  },
  pixel_panda: {
    circle: '#BFD9F5',
    fur: '#EDEAE4',
    furDeep: '#525761',
    muzzle: '#FAF8F5',
    earInner: '#717885',
    nose: '#32363E',
    mouth: '#40454F',
    cheek: '#E6B3B0',
    shoulder: '#484D57',
    earKind: 'round',
  },
  rocket_rani: {
    circle: '#BFD9F5',
    fur: '#B87B8E',
    furDeep: '#945B6E',
    muzzle: '#F8EFF2',
    earInner: '#E3C3CE',
    nose: '#452C35',
    mouth: '#523540',
    cheek: '#E6A8B8',
    shoulder: '#854F61',
    earKind: 'tuft',
  },
  turbo_tortoise: {
    circle: '#BFD9F5',
    fur: '#6E998D',
    furDeep: '#50786D',
    muzzle: '#EDF5F1',
    earInner: '#BDD6CE',
    nose: '#2E4740',
    mouth: '#38574E',
    cheek: '#E2B4A4',
    shoulder: '#456B61',
    earKind: 'hood',
  },
};

function renderFlatEars(p: FlatPalette) {
  switch (p.earKind) {
    case 'round':
      return (
        <g>
          <circle cx="31" cy="36" r="14" fill={p.furDeep} />
          <circle cx="32.5" cy="37" r="7.5" fill={p.earInner} />
          <circle cx="89" cy="36" r="14" fill={p.furDeep} />
          <circle cx="87.5" cy="37" r="7.5" fill={p.earInner} />
        </g>
      );
    case 'pointed':
      return (
        <g>
          <path d="M 27 56 L 24 19 Q 26 15 31 19 L 52 34 Z" fill={p.furDeep} />
          <path d="M 31 46 L 31 27 L 45 36 Z" fill={p.earInner} />
          <path d="M 93 56 L 96 19 Q 94 15 89 19 L 68 34 Z" fill={p.furDeep} />
          <path d="M 89 46 L 89 27 L 75 36 Z" fill={p.earInner} />
        </g>
      );
    case 'tall':
      return (
        <g>
          <ellipse cx="42" cy="24" rx="10" ry="22" transform="rotate(-12 42 24)" fill={p.furDeep} />
          <ellipse cx="43" cy="26" rx="5.2" ry="14" transform="rotate(-12 43 26)" fill={p.earInner} />
          <ellipse cx="78" cy="24" rx="10" ry="22" transform="rotate(12 78 24)" fill={p.furDeep} />
          <ellipse cx="77" cy="26" rx="5.2" ry="14" transform="rotate(12 77 26)" fill={p.earInner} />
        </g>
      );
    case 'floppy':
      return (
        <g>
          <ellipse cx="22" cy="60" rx="11.5" ry="22" transform="rotate(14 22 60)" fill={p.furDeep} />
          <ellipse cx="98" cy="60" rx="11.5" ry="22" transform="rotate(-14 98 60)" fill={p.furDeep} />
        </g>
      );
    case 'tuft':
      return (
        <g>
          <path d="M 27 48 Q 22 25 38 26 L 46 39 Z" fill={p.furDeep} />
          <path d="M 93 48 Q 98 25 82 26 L 74 39 Z" fill={p.furDeep} />
          <path d="M 54 27 Q 60 15 66 27 Z" fill={p.furDeep} />
        </g>
      );
    case 'crest':
      return (
        <g>
          <ellipse cx="46" cy="27" rx="7" ry="11" fill={p.furDeep} />
          <ellipse cx="60" cy="22" rx="8" ry="12" fill={p.furDeep} />
          <ellipse cx="74" cy="27" rx="7" ry="11" fill={p.furDeep} />
        </g>
      );
    case 'antenna':
      return (
        <g>
          <rect x="57.5" y="14" width="5" height="16" rx="2.5" fill={p.furDeep} />
          <circle cx="60" cy="13" r="6" fill={p.earInner} />
          <ellipse cx="22" cy="58" rx="7" ry="13" fill={p.furDeep} />
          <ellipse cx="98" cy="58" rx="7" ry="13" fill={p.furDeep} />
        </g>
      );
    case 'hood':
      return (
        <g>
          <ellipse cx="60" cy="56" rx="44" ry="36" fill={p.furDeep} />
        </g>
      );
  }
}

function renderAccessory(accessory: string | undefined) {
  switch (accessory) {
    case 'glasses':
      return (
        <g>
          <circle cx="48" cy="56" r="10" fill="#FFFFFF" fillOpacity="0.18" stroke="#334155" strokeWidth="2.4" />
          <circle cx="72" cy="56" r="10" fill="#FFFFFF" fillOpacity="0.18" stroke="#334155" strokeWidth="2.4" />
          <line x1="58" y1="56" x2="62" y2="56" stroke="#334155" strokeWidth="2.4" />
        </g>
      );
    case 'bow':
      return (
        <g transform="translate(82, 32) rotate(14)">
          <path d="M 0 0 L -9 -5.5 Q -11 0 -9 5.5 Z" fill="#D47496" />
          <path d="M 0 0 L 9 -5.5 Q 11 0 9 5.5 Z" fill="#D47496" />
          <circle cx="0" cy="0" r="3" fill="#F6D1DF" />
        </g>
      );
    case 'crown':
      return (
        <g transform="translate(60, 19)">
          <path d="M -13 10 L -14 -4 L -5 2 L 0 -8 L 5 2 L 14 -4 L 13 10 Z" fill="#E3BE5A" />
        </g>
      );
    case 'scarf':
      return (
        <path d="M 32 95 Q 60 107 88 95 L 86 105 Q 60 116 34 105 Z" fill="#C9646B" />
      );
    default:
      return null;
  }
}

export function BuddyAvatar({
  buddyId,
  activity = 'idle',
  emotion = 'happy',
  size = 'lg',
  accessory,
  customBuddies = [],
  interactive = true,
  lookX,
  coverEyes = false,
  peekPin = false,
  errorShake = false,
  successJump = false,
  speaking = false,
  onTap,
  className = '',
}: BuddyAvatarProps) {
  const uid = useId().replace(/:/g, '');
  const custom = customBuddies.find((c) => c.buddyId === buddyId && c.imageUrl);
  const meta = BUDDIES[buddyId] || BUDDIES.balu;
  const p = FLAT_PALETTES[buddyId] || FLAT_PALETTES.balu;
  const wrapRef = useRef<HTMLDivElement | null>(null);

  // Parallax turn state (-1..1). Ears shift opposite, eyes less, muzzle MOST for true 3/4 depth!
  const [turn, setTurn] = useState({ x: 0, y: 0 });
  const [blink, setBlink] = useState(false);
  const [tapBounce, setTapBounce] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Natural blinking every 3.2–5.8s
  useEffect(() => {
    if (coverEyes && !peekPin) return;
    let alive = true;
    let timer: number;
    const schedule = () => {
      timer = window.setTimeout(() => {
        if (!alive) return;
        setBlink(true);
        window.setTimeout(() => {
          if (!alive) return;
          setBlink(false);
          schedule();
        }, 125);
      }, 3100 + Math.random() * 2700);
    };
    schedule();
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [coverEyes, peekPin]);

  // Follow typed text (`lookX`), PIN turn-away/peek, or gentle desktop pointer
  useEffect(() => {
    if (coverEyes) {
      if (peekPin) {
        setTurn({ x: 0.25, y: 0.15 });
      } else {
        setTurn({ x: 0, y: 0.22 });
      }
      return;
    }
    if (typeof lookX === 'number') {
      setTurn({ x: Math.max(-1, Math.min(1, lookX)), y: 0.42 });
      return;
    }
    setTurn({ x: 0, y: 0 });
  }, [lookX, coverEyes, peekPin]);

  useEffect(() => {
    if (!interactive || reducedMotion || typeof lookX === 'number' || coverEyes) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const el = wrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, (e.clientX - (rect.left + rect.width / 2)) / 260));
      const ny = Math.max(-1, Math.min(1, (e.clientY - (rect.top + rect.height / 2)) / 260));
      setTurn({ x: nx, y: ny * 0.65 });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [interactive, reducedMotion, lookX, coverEyes]);

  function handleTap() {
    if (!interactive) return;
    setTapBounce(true);
    window.setTimeout(() => setTapBounce(false), 520);
    onTap?.();
  }

  if (custom?.imageUrl) {
    return (
      <div
        ref={wrapRef}
        onClick={handleTap}
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-label={meta.name}
        className={`relative select-none cursor-pointer inline-flex items-center justify-center rounded-full overflow-hidden ${SIZE_MAP[size]} ${
          successJump ? 'buddy-jump' : errorShake ? 'buddy-shake' : tapBounce ? 'buddy-squash' : !reducedMotion ? 'buddy-breathe' : ''
        } ${className}`}
        style={{ background: p.circle }}
      >
        <img src={custom.imageUrl} alt={meta.name} className="w-full h-full object-cover" />
      </div>
    );
  }

  const isTalking = speaking || activity === 'speaking';
  const isPanda = buddyId === 'pixel_panda';
  const spring = reducedMotion ? 'none' : 'transform 320ms cubic-bezier(0.34, 1.45, 0.64, 1)';
  const eyeSpring = reducedMotion ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';

  // Exact three-quarter parallax depth:
  // Ears shift OPPOSITE, Head slightly, Eyes LESS, Muzzle/Nose/Mouth MOST!
  const earShiftX = -turn.x * 5.2;
  const earShiftY = -turn.y * 2.2;
  const headShiftX = turn.x * 2.6;
  const headShiftY = turn.y * 1.8;
  const headRotate = turn.x * 4.2;
  const eyeShiftX = turn.x * 6.0;
  const eyeShiftY = turn.y * 3.2;
  const muzzleShiftX = turn.x * 10.2;
  const muzzleShiftY = turn.y * 4.6;

  // Paws rise smoothly from below the circle edge when covering eyes for PIN; right paw peeks when Show PIN!
  const leftPawTf = coverEyes
    ? 'translate(0px, 0px) rotate(6deg)'
    : 'translate(-2px, 56px) rotate(-10deg)';
  const rightPawTf = coverEyes
    ? peekPin
      ? 'translate(4px, 23px) rotate(14deg)'
      : 'translate(0px, 0px) rotate(-6deg)'
    : 'translate(2px, 56px) rotate(10deg)';

  const animClass = successJump
    ? 'buddy-jump'
    : errorShake
      ? 'buddy-shake'
      : tapBounce
        ? 'buddy-squash'
        : reducedMotion
          ? ''
          : 'buddy-breathe';

  const clipId = `flat-buddy-clip-${uid}`;

  return (
    <div
      ref={wrapRef}
      onClick={handleTap}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={meta.name}
      onKeyDown={(e) => {
        if (interactive && (e.key === 'Enter' || e.key === ' ')) handleTap();
      }}
      className={`relative select-none inline-flex items-center justify-center rounded-full ${
        interactive ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-400' : ''
      } ${SIZE_MAP[size]} ${animClass} ${className}`}
    >
      <svg viewBox="0 0 120 120" className="w-full h-full block">
        <defs>
          <clipPath id={clipId}>
            <circle cx="60" cy="60" r="56" />
          </clipPath>
        </defs>

        {/* Solid muted blue circle */}
        <circle cx="60" cy="60" r="56" fill={p.circle} />

        {/* Everything fills the blue circle and crops cleanly at its bottom edge — zero tiny body, zero outlines */}
        <g clipPath={`url(#${clipId})`}>
          {/* Broad flat shoulders filling lower half of circle */}
          <path
            d="M 10 122 C 12 92, 30 82, 60 82 C 90 82, 108 92, 110 122 Z"
            fill={p.shoulder}
          />
          {/* Subtle pale chest arc */}
          <ellipse cx="60" cy="116" rx="22" ry="20" fill={p.muzzle} opacity="0.28" />
          {accessory === 'scarf' && renderAccessory('scarf')}

          {/* Whole head turns in three-quarter view */}
          <g
            style={{
              transformOrigin: '60px 66px',
              transform: `translate(${headShiftX}px, ${headShiftY}px) rotate(${headRotate}deg)`,
              transition: spring,
            }}
          >
            {/* Ears move OPPOSITE to create natural depth */}
            <g
              style={{
                transform: `translate(${earShiftX}px, ${earShiftY}px)`,
                transition: spring,
              }}
            >
              {renderFlatEars(p)}
            </g>

            {/* Large flat head (fills the circle harmoniously) */}
            <ellipse cx="60" cy="61" rx="39" ry="34.5" fill={p.fur} />
            {/* Quiet muted shade crescent on lower-right side */}
            <path
              d="M 92 48 C 98 66, 89 89, 64 95 C 80 86, 88 70, 88 50 Z"
              fill={p.furDeep}
              opacity="0.22"
            />

            {/* Optional panda soft eye patches */}
            {isPanda && (
              <g
                style={{
                  transform: `translate(${eyeShiftX}px, ${eyeShiftY}px)`,
                  transition: eyeSpring,
                }}
              >
                <ellipse cx="45" cy="54" rx="10.5" ry="8.5" transform="rotate(-12 45 54)" fill={p.furDeep} />
                <ellipse cx="75" cy="54" rx="10.5" ry="8.5" transform="rotate(12 75 54)" fill={p.furDeep} />
              </g>
            )}

            {/* Small dot eyes with tiny crisp highlights (eyes move LESS than muzzle) */}
            <g
              style={{
                transform: `translate(${eyeShiftX}px, ${eyeShiftY}px)`,
                transition: eyeSpring,
              }}
            >
              {blink ? (
                <>
                  <path d="M 41 54 Q 45.5 57.5 50 54" fill="none" stroke={p.nose} strokeWidth="2.6" strokeLinecap="round" />
                  <path d="M 70 54 Q 74.5 57.5 79 54" fill="none" stroke={p.nose} strokeWidth="2.6" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <circle cx="45.5" cy="53.5" r="3.8" fill={isPanda ? '#F8FAFC' : p.nose} />
                  <circle cx="44.3" cy="52.2" r="1.25" fill={isPanda ? p.nose : '#FFFFFF'} />
                  <circle cx="74.5" cy="53.5" r="3.8" fill={isPanda ? '#F8FAFC' : p.nose} />
                  <circle cx="73.3" cy="52.2" r="1.25" fill={isPanda ? p.nose : '#FFFFFF'} />
                </>
              )}
            </g>

            {/* Large pale muzzle + dark nose + small mouth (moves MOST for authentic 3/4 parallax!) */}
            <g
              style={{
                transform: `translate(${muzzleShiftX}px, ${muzzleShiftY}px)`,
                transition: spring,
              }}
            >
              {/* Soft cheeks */}
              <ellipse cx="38" cy="68" rx="6" ry="3.8" fill={p.cheek} opacity="0.45" />
              <ellipse cx="82" cy="68" rx="6" ry="3.8" fill={p.cheek} opacity="0.45" />

              {/* Large pale rounded muzzle */}
              <ellipse cx="60" cy="70.5" rx="20.5" ry="15" fill={p.muzzle} />

              {/* Dark flat rounded nose */}
              <path
                d="M 54.5 64 C 54.5 61.2, 65.5 61.2, 65.5 64 C 65.5 67.2, 62.2 69.5, 60 69.5 C 57.8 69.5, 54.5 67.2, 54.5 64 Z"
                fill={p.nose}
              />

              {/* Small gentle mouth */}
              {isTalking ? (
                <ellipse cx="60" cy="76.5" rx="4.2" ry="3.2" fill={p.mouth} />
              ) : errorShake ? (
                <path d="M 55.5 77.5 Q 60 74.5 64.5 77.5" fill="none" stroke={p.mouth} strokeWidth="2.1" strokeLinecap="round" />
              ) : peekPin && coverEyes ? (
                <path d="M 56 75.5 Q 60.5 78.2 65 74.2" fill="none" stroke={p.mouth} strokeWidth="2.1" strokeLinecap="round" />
              ) : emotion === 'happy' || emotion === 'encouraging' || emotion === 'pleased' || successJump ? (
                <path d="M 55.5 75 Q 60 79 64.5 75" fill="none" stroke={p.mouth} strokeWidth="2.1" strokeLinecap="round" />
              ) : (
                <path d="M 56.5 75.8 Q 60 77.5 63.5 75.8" fill="none" stroke={p.mouth} strokeWidth="2" strokeLinecap="round" />
              )}
            </g>

            {accessory && accessory !== 'scarf' && renderAccessory(accessory)}
          </g>

          {/* Flat rounded paws rising smoothly from below the circle edge when entering PIN */}
          <g>
            <g
              style={{
                transformOrigin: '44px 56px',
                transform: leftPawTf,
                transition: reducedMotion ? 'none' : 'transform 340ms cubic-bezier(0.34, 1.45, 0.64, 1)',
              }}
            >
              <ellipse cx="44" cy="59" rx="14" ry="15.5" fill={p.furDeep} />
              <ellipse cx="44" cy="60" rx="6.5" ry="5.5" fill={p.earInner} opacity="0.65" />
            </g>
            <g
              style={{
                transformOrigin: '76px 56px',
                transform: rightPawTf,
                transition: reducedMotion ? 'none' : 'transform 340ms cubic-bezier(0.34, 1.45, 0.64, 1)',
              }}
            >
              <ellipse cx="76" cy="59" rx="14" ry="15.5" fill={p.furDeep} />
              <ellipse cx="76" cy="60" rx="6.5" ry="5.5" fill={p.earInner} opacity="0.65" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
