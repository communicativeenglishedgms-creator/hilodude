import { useEffect, useId, useRef, useState } from 'react';
import type { AvatarActivity, AvatarEmotion, BuddyId, CustomBuddyAsset, Viseme } from '@/src/types';
import { BUDDIES, normalizeBuddyId } from '@/src/constants/config';

interface BuddyAvatarProps {
  buddyId: BuddyId | string;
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

const CIRCLE_BG: Record<BuddyId, string> = {
  balu: '#BFD9F5',
  luna_fox: '#FCE1C8',
  pixel_panda: '#CBE9DC',
  robo_buddy: '#C8E6EC',
  baby_dragon: '#CBEAD1',
  hoot_owl: '#DBD5F3',
  star_kid: '#C4D9FA',
};

function renderAccessory(accessory: string | undefined) {
  switch (accessory) {
    case 'glasses':
      return (
        <g>
          <circle cx="46" cy="54" r="9.5" fill="#FFFFFF" fillOpacity="0.18" stroke="#334155" strokeWidth="2.1" />
          <circle cx="74" cy="54" r="9.5" fill="#FFFFFF" fillOpacity="0.18" stroke="#334155" strokeWidth="2.1" />
          <line x1="55.5" y1="54" x2="64.5" y2="54" stroke="#334155" strokeWidth="2.1" />
        </g>
      );
    case 'bow':
      return (
        <g transform="translate(82, 31) rotate(14)">
          <path d="M 0 0 L -9 -5.5 Q -11 0 -9 5.5 Z" fill="#D47496" />
          <path d="M 0 0 L 9 -5.5 Q 11 0 9 5.5 Z" fill="#D47496" />
          <circle cx="0" cy="0" r="2.8" fill="#F6D1DF" />
        </g>
      );
    case 'crown':
      return (
        <g transform="translate(60, 17)">
          <path d="M -12 9 L -13 -3 L -4.5 2.5 L 0 -7 L 4.5 2.5 L 13 -3 L 12 9 Z" fill="#E8BE54" />
        </g>
      );
    case 'scarf':
      return <path d="M 32 95 Q 60 107 88 95 L 86 105 Q 60 116 34 105 Z" fill="#C9646B" />;
    default:
      return null;
  }
}

interface EyePairProps {
  leftX: number;
  rightX: number;
  y: number;
  color: string;
  highlight?: string;
  blink: boolean;
  r?: number;
}

function EyePair({ leftX, rightX, y, color, highlight = '#FFFFFF', blink, r = 3.5 }: EyePairProps) {
  if (blink) {
    return (
      <>
        <path d={`M ${leftX - 4.2} ${y} Q ${leftX} ${y + 3.2} ${leftX + 4.2} ${y}`} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        <path d={`M ${rightX - 4.2} ${y} Q ${rightX} ${y + 3.2} ${rightX + 4.2} ${y}`} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      </>
    );
  }
  return (
    <>
      <circle cx={leftX} cy={y} r={r} fill={color} />
      <circle cx={leftX - r * 0.32} cy={y - r * 0.35} r={r * 0.34} fill={highlight} />
      <circle cx={rightX} cy={y} r={r} fill={color} />
      <circle cx={rightX - r * 0.32} cy={y - r * 0.35} r={r * 0.34} fill={highlight} />
    </>
  );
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
  const id: BuddyId = normalizeBuddyId(buddyId);
  const custom = customBuddies.find((c) => c.buddyId === id && c.imageUrl);
  const meta = BUDDIES[id];
  const circleBg = CIRCLE_BG[id];
  const wrapRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    if (coverEyes) {
      setTurn(peekPin ? { x: 0.25, y: 0.14 } : { x: 0, y: 0.2 });
      return;
    }
    if (typeof lookX === 'number') {
      setTurn({ x: Math.max(-1, Math.min(1, lookX)), y: 0.36 });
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
      setTurn({ x: nx, y: ny * 0.6 });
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

  const animClass = successJump
    ? 'buddy-jump'
    : errorShake
      ? 'buddy-shake'
      : tapBounce
        ? 'buddy-squash'
        : reducedMotion
          ? ''
          : 'buddy-breathe';

  if (custom?.imageUrl) {
    return (
      <div
        ref={wrapRef}
        onClick={handleTap}
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-label={meta.name}
        className={`relative select-none cursor-pointer inline-flex items-center justify-center rounded-full overflow-hidden ${SIZE_MAP[size]} ${animClass} ${className}`}
        style={{ background: circleBg }}
      >
        <img src={custom.imageUrl} alt={meta.name} className="w-full h-full object-cover" />
      </div>
    );
  }

  const isTalking = speaking || activity === 'speaking';
  const happy = emotion === 'happy' || emotion === 'encouraging' || emotion === 'pleased' || successJump;
  const spring = reducedMotion ? 'none' : 'transform 320ms cubic-bezier(0.34, 1.42, 0.64, 1)';
  const eyeSpring = reducedMotion ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';

  // Distinct species motion tuning
  const turnScale = id === 'hoot_owl' ? 1.15 : id === 'robo_buddy' ? 0.72 : id === 'star_kid' ? 0.85 : 1;
  const earShiftX = -turn.x * 5.0 * turnScale;
  const earShiftY = -turn.y * 2.0;
  const headShiftX = turn.x * 2.5 * turnScale;
  const headShiftY = turn.y * 1.6;
  const headRotate = turn.x * (id === 'hoot_owl' ? 6 : id === 'robo_buddy' ? 2.4 : 4.2);
  const eyeShiftX = turn.x * 5.8 * turnScale;
  const eyeShiftY = turn.y * 2.8;
  const muzzleShiftX = turn.x * 9.5 * turnScale;
  const muzzleShiftY = turn.y * 4.2;

  const leftLimbTf = coverEyes
    ? 'translate(0px, 0px) rotate(8deg)'
    : 'translate(-2px, 58px) rotate(-12deg)';
  const rightLimbTf = coverEyes
    ? peekPin
      ? 'translate(5px, 24px) rotate(16deg)'
      : 'translate(0px, 0px) rotate(-8deg)'
    : 'translate(2px, 58px) rotate(12deg)';

  const clipId = `flat-buddy-clip-${uid}`;

  // Simple mouth helper for animal species
  const renderMouth = (stroke: string, cy = 75.5) => {
    if (isTalking) return <ellipse cx="60" cy={cy + 1} rx="4" ry="3.1" fill={stroke} />;
    if (errorShake) return <path d={`M 55.5 ${cy + 1.8} Q 60 ${cy - 1.2} 64.5 ${cy + 1.8}`} fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />;
    if (peekPin && coverEyes) return <path d={`M 56 ${cy} Q 60.5 ${cy + 2.8} 65 ${cy - 1}`} fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />;
    if (happy) return <path d={`M 55 ${cy - 0.5} Q 60 ${cy + 3.6} 65 ${cy - 0.5}`} fill="none" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" />;
    return <path d={`M 56 ${cy} Q 60 ${cy + 2} 64 ${cy}`} fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />;
  };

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

        <circle cx="60" cy="60" r="56" fill={circleBg} />

        <g clipPath={`url(#${clipId})`}>
          {/* 1. BALU — Warm Round Bear */}
          {id === 'balu' && (
            <>
              <path d="M 10 122 C 12 92, 30 82, 60 82 C 90 82, 108 92, 110 122 Z" fill="#6E503B" />
              <ellipse cx="60" cy="116" rx="22" ry="18" fill="#E8D7C5" opacity="0.35" />
              {accessory === 'scarf' && renderAccessory('scarf')}
              <g style={{ transformOrigin: '60px 66px', transform: `translate(${headShiftX}px, ${headShiftY}px) rotate(${headRotate}deg)`, transition: spring }}>
                <g style={{ transform: `translate(${earShiftX}px, ${earShiftY}px)`, transition: spring }}>
                  <circle cx="30" cy="36" r="14" fill="#7C5B42" />
                  <circle cx="32" cy="37" r="7.5" fill="#D6B9A3" />
                  <circle cx="90" cy="36" r="14" fill="#7C5B42" />
                  <circle cx="88" cy="37" r="7.5" fill="#D6B9A3" />
                </g>
                <ellipse cx="60" cy="61" rx="38" ry="34" fill="#9B7558" />
                <path d="M 92 49 C 97 67, 88 89, 64 94 C 80 85, 88 70, 88 50 Z" fill="#7C5B42" opacity="0.22" />
                <g style={{ transform: `translate(${eyeShiftX}px, ${eyeShiftY}px)`, transition: eyeSpring }}>
                  <EyePair leftX={45} rightX={75} y={53} color="#34261E" blink={blink} />
                </g>
                <g style={{ transform: `translate(${muzzleShiftX}px, ${muzzleShiftY}px)`, transition: spring }}>
                  <ellipse cx="37" cy="67" rx="5.5" ry="3.5" fill="#DFA59B" opacity="0.48" />
                  <ellipse cx="83" cy="67" rx="5.5" ry="3.5" fill="#DFA59B" opacity="0.48" />
                  <ellipse cx="60" cy="70" rx="20" ry="14.5" fill="#F4EAE0" />
                  <path d="M 54 64 C 54 61, 66 61, 66 64 C 66 67, 62 69.5, 60 69.5 C 58 69.5, 54 67, 54 64 Z" fill="#3C2D24" />
                  {renderMouth('#4D3B30', 75.5)}
                </g>
                {accessory && accessory !== 'scarf' && renderAccessory(accessory)}
              </g>
              <g>
                <g style={{ transformOrigin: '44px 56px', transform: leftLimbTf, transition: spring }}>
                  <ellipse cx="44" cy="59" rx="14" ry="15" fill="#7C5B42" />
                  <ellipse cx="44" cy="61" rx="6.5" ry="5.2" fill="#D6B9A3" opacity="0.8" />
                </g>
                <g style={{ transformOrigin: '76px 56px', transform: rightLimbTf, transition: spring }}>
                  <ellipse cx="76" cy="59" rx="14" ry="15" fill="#7C5B42" />
                  <ellipse cx="76" cy="61" rx="6.5" ry="5.2" fill="#D6B9A3" opacity="0.8" />
                </g>
              </g>
            </>
          )}

          {/* 2. LUNA FOX — Tapered Cheek Fur, Big Pointed Ears, Triangular Snout */}
          {id === 'luna_fox' && (
            <>
              <path d="M 14 122 C 18 92, 34 83, 60 83 C 86 83, 102 92, 106 122 Z" fill="#B55228" />
              <path d="M 42 86 L 60 116 L 78 86 Z" fill="#FDF3E7" />
              {accessory === 'scarf' && renderAccessory('scarf')}
              <g style={{ transformOrigin: '60px 66px', transform: `translate(${headShiftX}px, ${headShiftY}px) rotate(${headRotate}deg)`, transition: spring }}>
                <g style={{ transform: `translate(${earShiftX}px, ${earShiftY}px)`, transition: spring }}>
                  <path d="M 27 56 L 20 14 Q 24 10 31 15 L 52 34 Z" fill="#C95F30" />
                  <path d="M 21 15 L 25 27 L 31 21 Z" fill="#3E2A22" />
                  <path d="M 31 46 L 29 24 L 45 36 Z" fill="#FBE8D3" />
                  <path d="M 93 56 L 100 14 Q 96 10 89 15 L 68 34 Z" fill="#C95F30" />
                  <path d="M 99 15 L 95 27 L 89 21 Z" fill="#3E2A22" />
                  <path d="M 89 46 L 91 24 L 75 36 Z" fill="#FBE8D3" />
                </g>
                {/* Wide diamond-like fox face with fluffy cheek tufts */}
                <path d="M 60 28 C 82 28, 92 43, 100 62 C 92 78, 76 89, 60 92 C 44 89, 28 78, 20 62 C 28 43, 38 28, 60 28 Z" fill="#E0733F" />
                {/* Cream cheek masks tapering to chin */}
                <path d="M 20 62 C 33 58, 48 64, 60 72 C 72 64, 87 58, 100 62 C 92 78, 76 89, 60 92 C 44 89, 28 78, 20 62 Z" fill="#FDF3E7" />
                {/* Soft brow bridge tuft */}
                <path d="M 52 36 Q 60 29 68 36 Q 60 41 52 36 Z" fill="#F5A678" opacity="0.5" />
                <g style={{ transform: `translate(${eyeShiftX}px, ${eyeShiftY}px)`, transition: eyeSpring }}>
                  <EyePair leftX={44} rightX={76} y={54} color="#2F211B" blink={blink} r={3.3} />
                </g>
                <g style={{ transform: `translate(${muzzleShiftX}px, ${muzzleShiftY}px)`, transition: spring }}>
                  <ellipse cx="36" cy="68" rx="5.2" ry="3.2" fill="#F29E8A" opacity="0.52" />
                  <ellipse cx="84" cy="68" rx="5.2" ry="3.2" fill="#F29E8A" opacity="0.52" />
                  {/* Small pointed fox nose */}
                  <path d="M 55 68 L 65 68 Q 60 74 55 68 Z" fill="#32231D" />
                  {renderMouth('#4E362B', 76)}
                </g>
                {accessory && accessory !== 'scarf' && renderAccessory(accessory)}
              </g>
              <g>
                <g style={{ transformOrigin: '44px 55px', transform: leftLimbTf, transition: spring }}>
                  <ellipse cx="44" cy="58" rx="13" ry="15" fill="#3E2A22" />
                  <ellipse cx="44" cy="61" rx="6" ry="5" fill="#E0733F" opacity="0.6" />
                </g>
                <g style={{ transformOrigin: '76px 55px', transform: rightLimbTf, transition: spring }}>
                  <ellipse cx="76" cy="58" rx="13" ry="15" fill="#3E2A22" />
                  <ellipse cx="76" cy="61" rx="6" ry="5" fill="#E0733F" opacity="0.6" />
                </g>
              </g>
            </>
          )}

          {/* 3. PIXEL PANDA — Creamy Round Face, Soft Charcoal Eye Patches & Bamboo Leaf */}
          {id === 'pixel_panda' && (
            <>
              <path d="M 8 122 C 12 90, 30 81, 60 81 C 90 81, 108 90, 112 122 Z" fill="#2B3340" />
              <ellipse cx="60" cy="116" rx="25" ry="20" fill="#F4F1EA" />
              {accessory === 'scarf' && renderAccessory('scarf')}
              <g style={{ transformOrigin: '60px 66px', transform: `translate(${headShiftX}px, ${headShiftY}px) rotate(${headRotate}deg)`, transition: spring }}>
                <g style={{ transform: `translate(${earShiftX}px, ${earShiftY}px)`, transition: spring }}>
                  <circle cx="30" cy="34" r="13.5" fill="#2B3340" />
                  <circle cx="32" cy="35" r="6" fill="#465163" />
                  <circle cx="90" cy="34" r="13.5" fill="#2B3340" />
                  <circle cx="88" cy="35" r="6" fill="#465163" />
                </g>
                <ellipse cx="60" cy="61" rx="40" ry="33" fill="#F7F5F0" />
                <path d="M 92 47 C 99 65, 90 87, 65 93 C 81 84, 89 68, 89 49 Z" fill="#DFDCD3" opacity="0.5" />
                {/* Bamboo leaf tuck on ear side */}
                <path d="M 22 45 Q 15 39 22 36 Q 27 40 22 45 Z" fill="#4DA87A" />
                <g style={{ transform: `translate(${eyeShiftX}px, ${eyeShiftY}px)`, transition: eyeSpring }}>
                  <ellipse cx="44" cy="56" rx="11.5" ry="9" transform="rotate(-14 44 56)" fill="#2F3847" />
                  <ellipse cx="76" cy="56" rx="11.5" ry="9" transform="rotate(14 76 56)" fill="#2F3847" />
                  <EyePair leftX={45} rightX={75} y={55} color="#F8FAFC" highlight="#2B3340" blink={blink} r={3.2} />
                </g>
                <g style={{ transform: `translate(${muzzleShiftX}px, ${muzzleShiftY}px)`, transition: spring }}>
                  <ellipse cx="34" cy="69" rx="5.5" ry="3.4" fill="#EBB6B3" opacity="0.55" />
                  <ellipse cx="86" cy="69" rx="5.5" ry="3.4" fill="#EBB6B3" opacity="0.55" />
                  <ellipse cx="60" cy="67" rx="5.2" ry="3.6" fill="#2B3340" />
                  {renderMouth('#2B3340', 75)}
                </g>
                {accessory && accessory !== 'scarf' && renderAccessory(accessory)}
              </g>
              <g>
                <g style={{ transformOrigin: '44px 56px', transform: leftLimbTf, transition: spring }}>
                  <ellipse cx="44" cy="59" rx="14" ry="15" fill="#2B3340" />
                  <ellipse cx="44" cy="61" rx="6" ry="5" fill="#4B5668" />
                </g>
                <g style={{ transformOrigin: '76px 56px', transform: rightLimbTf, transition: spring }}>
                  <ellipse cx="76" cy="59" rx="14" ry="15" fill="#2B3340" />
                  <ellipse cx="76" cy="61" rx="6" ry="5" fill="#4B5668" />
                </g>
              </g>
            </>
          )}

          {/* 4. ROBO-BUDDY — Round Dome Robot, Glowing Antenna, Dark Visor & Rounded Clamps */}
          {id === 'robo_buddy' && (
            <>
              <rect x="22" y="88" width="76" height="36" rx="22" fill="#4B8B94" />
              <rect x="44" y="96" width="32" height="14" rx="7" fill="#DCEBEE" />
              <circle cx="53" cy="103" r="3" fill="#38BDF8" />
              <circle cx="67" cy="103" r="3" fill="#F59E0B" />
              {accessory === 'scarf' && renderAccessory('scarf')}
              <g style={{ transformOrigin: '60px 66px', transform: `translate(${headShiftX}px, ${headShiftY}px) rotate(${headRotate}deg)`, transition: spring }}>
                <g style={{ transform: `translate(${earShiftX}px, ${earShiftY}px)`, transition: spring }}>
                  {/* Antenna stem + softly glowing bulb */}
                  <rect x="57.5" y="13" width="5" height="18" rx="2.5" fill="#5D7E87" />
                  <circle cx="60" cy="12" r="6" fill={happy ? '#4CE0B3' : errorShake ? '#F87171' : '#38BDF8'} />
                  <circle cx="58" cy="10" r="2" fill="#FFFFFF" opacity="0.7" />
                  {/* Side audio pods */}
                  <rect x="16" y="47" width="12" height="24" rx="6" fill="#3E757E" />
                  <rect x="92" y="47" width="12" height="24" rx="6" fill="#3E757E" />
                </g>
                {/* Round metallic-matte capsule head */}
                <rect x="23" y="29" width="74" height="58" rx="28" fill="#E8F1F4" />
                <path d="M 32 33 Q 60 27 88 33 L 84 39 Q 60 35 36 39 Z" fill="#FFFFFF" opacity="0.65" />
                {/* Dark recessed visor screen */}
                <rect x="31" y="41" width="58" height="34" rx="15" fill="#1D2E3B" />
                <g style={{ transform: `translate(${eyeShiftX}px, ${eyeShiftY}px)`, transition: eyeSpring }}>
                  <EyePair leftX={46} rightX={74} y={55} color={errorShake ? '#FCA5A5' : '#67E8F9'} highlight="#FFFFFF" blink={blink} r={4} />
                </g>
                <g style={{ transform: `translate(${muzzleShiftX * 0.7}px, ${muzzleShiftY * 0.7}px)`, transition: spring }}>
                  {isTalking ? (
                    <rect x="52" y="64" width="16" height="5" rx="2.5" fill="#67E8F9" />
                  ) : errorShake ? (
                    <path d="M 53 67 L 57 64 L 61 67 L 65 64" fill="none" stroke="#FCA5A5" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
                  ) : (
                    <path d="M 53 64 Q 60 69 67 64" fill="none" stroke="#67E8F9" strokeWidth="2.2" strokeLinecap="round" />
                  )}
                </g>
                {accessory && accessory !== 'scarf' && renderAccessory(accessory)}
              </g>
              {/* Soft rounded robot hands */}
              <g>
                <g style={{ transformOrigin: '45px 55px', transform: leftLimbTf, transition: spring }}>
                  <rect x="32" y="44" width="24" height="27" rx="11" fill="#4B8B94" />
                  <rect x="37" y="49" width="14" height="10" rx="5" fill="#CBE4E8" />
                </g>
                <g style={{ transformOrigin: '75px 55px', transform: rightLimbTf, transition: spring }}>
                  <rect x="64" y="44" width="24" height="27" rx="11" fill="#4B8B94" />
                  <rect x="69" y="49" width="14" height="10" rx="5" fill="#CBE4E8" />
                </g>
              </g>
            </>
          )}

          {/* 5. BABY DRAGON — Little Curved Horns, Wing Tips, Mint Scallops & Cute Snout */}
          {id === 'baby_dragon' && (
            <>
              {/* Small folded dragon wings behind shoulders */}
              <path d="M 10 92 Q 2 62 28 72 L 32 96 Z" fill="#3B7F60" />
              <path d="M 110 92 Q 118 62 92 72 L 88 96 Z" fill="#3B7F60" />
              <path d="M 16 122 C 18 90, 34 82, 60 82 C 86 82, 102 90, 104 122 Z" fill="#4F9E78" />
              {/* Ridged golden belly */}
              <ellipse cx="60" cy="116" rx="18" ry="22" fill="#E8F0B4" />
              {accessory === 'scarf' && renderAccessory('scarf')}
              <g style={{ transformOrigin: '60px 66px', transform: `translate(${headShiftX}px, ${headShiftY}px) rotate(${headRotate}deg)`, transition: spring }}>
                <g style={{ transform: `translate(${earShiftX}px, ${earShiftY}px)`, transition: spring }}>
                  {/* Two small cream dragon horns */}
                  <path d="M 38 35 Q 28 19 36 13 Q 45 19 48 31 Z" fill="#F2D28B" />
                  <path d="M 82 35 Q 92 19 84 13 Q 75 19 72 31 Z" fill="#F2D28B" />
                  {/* Central crest spine */}
                  <path d="M 55 28 Q 60 15 65 28 Z" fill="#E8A849" />
                  {/* Small side ear fins */}
                  <path d="M 25 56 Q 10 50 18 65 L 28 66 Z" fill="#3B7F60" />
                  <path d="M 95 56 Q 110 50 102 65 L 92 66 Z" fill="#3B7F60" />
                </g>
                {/* Rounded dragon head, slightly pear-shaped for snout */}
                <path d="M 60 28 C 82 28, 93 41, 93 60 C 93 80, 80 91, 60 91 C 40 91, 27 80, 27 60 C 27 41, 38 28, 60 28 Z" fill="#5DB288" />
                <path d="M 89 48 C 95 66, 86 85, 65 90 C 80 82, 87 67, 87 50 Z" fill="#3F8665" opacity="0.28" />
                <g style={{ transform: `translate(${eyeShiftX}px, ${eyeShiftY}px)`, transition: eyeSpring }}>
                  <EyePair leftX={45} rightX={75} y={53} color="#223D31" blink={blink} />
                </g>
                <g style={{ transform: `translate(${muzzleShiftX}px, ${muzzleShiftY}px)`, transition: spring }}>
                  {/* Wide pale snout with two tiny dragon nostrils */}
                  <ellipse cx="60" cy="70" rx="22" ry="13.5" fill="#E9F2C6" />
                  <circle cx="53.5" cy="65.5" r="2.2" fill="#345E4A" />
                  <circle cx="66.5" cy="65.5" r="2.2" fill="#345E4A" />
                  <ellipse cx="36" cy="68" rx="4.8" ry="3" fill="#F0B092" opacity="0.45" />
                  <ellipse cx="84" cy="68" rx="4.8" ry="3" fill="#F0B092" opacity="0.45" />
                  {renderMouth('#2F5744', 75)}
                </g>
                {accessory && accessory !== 'scarf' && renderAccessory(accessory)}
              </g>
              {/* Winged dragon arms rise to cover eyes */}
              <g>
                <g style={{ transformOrigin: '45px 56px', transform: leftLimbTf, transition: spring }}>
                  <path d="M 30 66 Q 32 42 46 43 Q 58 44 58 67 Q 45 73 30 66 Z" fill="#3F8665" />
                  <circle cx="40" cy="54" r="3" fill="#E8F0B4" opacity="0.55" />
                </g>
                <g style={{ transformOrigin: '75px 56px', transform: rightLimbTf, transition: spring }}>
                  <path d="M 90 66 Q 88 42 74 43 Q 62 44 62 67 Q 75 73 90 66 Z" fill="#3F8665" />
                  <circle cx="80" cy="54" r="3" fill="#E8F0B4" opacity="0.55" />
                </g>
              </g>
            </>
          )}

          {/* 6. HOOT OWL — Ear Tufts, Scalloped Facial Disc, Warm Beak & Feather Wings */}
          {id === 'hoot_owl' && (
            <>
              <ellipse cx="60" cy="108" rx="40" ry="30" fill="#6D6499" />
              <ellipse cx="60" cy="113" rx="25" ry="22" fill="#EFEBF7" />
              {/* Soft chest feather V ticks */}
              <path d="M 48 100 Q 52 104 56 100 M 64 100 Q 68 104 72 100 M 56 109 Q 60 113 64 109" fill="none" stroke="#BEB6D9" strokeWidth="2.4" strokeLinecap="round" />
              {accessory === 'scarf' && renderAccessory('scarf')}
              <g style={{ transformOrigin: '60px 66px', transform: `translate(${headShiftX}px, ${headShiftY}px) rotate(${headRotate}deg)`, transition: spring }}>
                <g style={{ transform: `translate(${earShiftX}px, ${earShiftY}px)`, transition: spring }}>
                  {/* Owl feather tufts */}
                  <path d="M 27 42 L 24 19 Q 35 20 44 33 Z" fill="#574E80" />
                  <path d="M 93 42 L 96 19 Q 85 20 76 33 Z" fill="#574E80" />
                </g>
                {/* Round plump owl head */}
                <ellipse cx="60" cy="59" rx="37" ry="32" fill="#7D73AB" />
                {/* Heart-shaped pale facial disc */}
                <circle cx="46" cy="56" r="19" fill="#F6F3FC" />
                <circle cx="74" cy="56" r="19" fill="#F6F3FC" />
                <path d="M 44 62 Q 60 82 76 62 L 60 46 Z" fill="#F6F3FC" />
                <g style={{ transform: `translate(${eyeShiftX}px, ${eyeShiftY}px)`, transition: eyeSpring }}>
                  <EyePair leftX={46} rightX={74} y={55} color="#2D2645" blink={blink} r={4.2} />
                </g>
                <g style={{ transform: `translate(${muzzleShiftX * 0.85}px, ${muzzleShiftY * 0.85}px)`, transition: spring }}>
                  {/* Warm triangular beak */}
                  <path d="M 54 61 L 66 61 L 60 72 Z" fill={isTalking ? '#D97E26' : '#E9A840'} />
                  {isTalking && <path d="M 56.5 64 L 63.5 64 L 60 70 Z" fill="#5B3618" />}
                  <ellipse cx="34" cy="66" rx="4.8" ry="2.8" fill="#E3B3C8" opacity="0.5" />
                  <ellipse cx="86" cy="66" rx="4.8" ry="2.8" fill="#E3B3C8" opacity="0.5" />
                </g>
                {accessory && accessory !== 'scarf' && renderAccessory(accessory)}
              </g>
              {/* Soft purple feather wings fold up over eyes */}
              <g>
                <g style={{ transformOrigin: '44px 56px', transform: leftLimbTf, transition: spring }}>
                  <path d="M 28 63 Q 26 42 46 43 Q 58 44 58 63 Q 45 73 28 63 Z" fill="#574E80" />
                  <path d="M 35 61 Q 43 66 51 61" fill="none" stroke="#8C82BD" strokeWidth="2.2" strokeLinecap="round" />
                </g>
                <g style={{ transformOrigin: '76px 56px', transform: rightLimbTf, transition: spring }}>
                  <path d="M 92 63 Q 94 42 74 43 Q 62 44 62 63 Q 75 73 92 63 Z" fill="#574E80" />
                  <path d="M 69 61 Q 77 66 85 61" fill="none" stroke="#8C82BD" strokeWidth="2.2" strokeLinecap="round" />
                </g>
              </g>
            </>
          )}

          {/* 7. STAR KID — Original Star-Suit Superhero Kid (no copyrighted lookalike) */}
          {id === 'star_kid' && (
            <>
              {/* Sunny flowing cape behind shoulders */}
              <path d="M 14 122 L 26 83 L 94 83 L 106 122 Z" fill="#E9B44C" />
              {/* Blue star-suit shoulders & star chest emblem */}
              <path d="M 18 122 C 20 92, 34 83, 60 83 C 86 83, 100 92, 102 122 Z" fill="#3B6CB7" />
              <polygon points="60,93 62.6,99.5 69.5,100 64.2,104.5 65.8,111.2 60,107.6 54.2,111.2 55.8,104.5 50.5,100 57.4,99.5" fill="#F6C956" />
              {accessory === 'scarf' && renderAccessory('scarf')}
              <g style={{ transformOrigin: '60px 66px', transform: `translate(${headShiftX}px, ${headShiftY}px) rotate(${headRotate}deg)`, transition: spring }}>
                <g style={{ transform: `translate(${earShiftX}px, ${earShiftY}px)`, transition: spring }}>
                  <circle cx="28" cy="59" r="6" fill="#E5B391" />
                  <circle cx="92" cy="59" r="6" fill="#E5B391" />
                </g>
                {/* Warm friendly kid head */}
                <ellipse cx="60" cy="58" rx="31" ry="30" fill="#F0C6A6" />
                {/* Swept dark-navy hair cap + star badge headband */}
                <path d="M 28 53 C 26 28, 43 21, 61 21 C 79 21, 93 30, 92 53 C 84 40, 74 37, 60 39 C 46 37, 36 41, 28 53 Z" fill="#283652" />
                <path d="M 33 43 Q 60 33 87 43 L 85 48 Q 60 39 35 48 Z" fill="#3B6CB7" />
                <polygon points="60,34 62,38.5 67,39 63.2,42 64.3,46.8 60,44.2 55.7,46.8 56.8,42 53,39 58,38.5" fill="#F6C956" />
                {/* Friendly star-visor mask around eyes */}
                <rect x="33" y="49" width="54" height="16" rx="8" fill="#2B5294" opacity="0.92" />
                <g style={{ transform: `translate(${eyeShiftX}px, ${eyeShiftY}px)`, transition: eyeSpring }}>
                  <EyePair leftX={46} rightX={74} y={57} color="#FFFFFF" highlight="#1E293B" blink={blink} r={3.5} />
                </g>
                <g style={{ transform: `translate(${muzzleShiftX * 0.72}px, ${muzzleShiftY * 0.72}px)`, transition: spring }}>
                  <ellipse cx="38" cy="70" rx="5" ry="2.8" fill="#E89D8C" opacity="0.48" />
                  <ellipse cx="82" cy="70" rx="5" ry="2.8" fill="#E89D8C" opacity="0.48" />
                  <path d="M 58 65 Q 60 67.5 62 65" fill="none" stroke="#BA8868" strokeWidth="1.8" strokeLinecap="round" />
                  {renderMouth('#6F4432', 74.5)}
                </g>
                {accessory && accessory !== 'scarf' && renderAccessory(accessory)}
              </g>
              {/* Soft gloved hands */}
              <g>
                <g style={{ transformOrigin: '45px 56px', transform: leftLimbTf, transition: spring }}>
                  <ellipse cx="45" cy="58" rx="13" ry="14" fill="#E9B44C" />
                  <ellipse cx="45" cy="60" rx="6" ry="5" fill="#F7DC91" opacity="0.7" />
                </g>
                <g style={{ transformOrigin: '75px 56px', transform: rightLimbTf, transition: spring }}>
                  <ellipse cx="75" cy="58" rx="13" ry="14" fill="#E9B44C" />
                  <ellipse cx="75" cy="60" rx="6" ry="5" fill="#F7DC91" opacity="0.7" />
                </g>
              </g>
            </>
          )}
        </g>
      </svg>
    </div>
  );
}
