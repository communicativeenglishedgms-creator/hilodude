import { useEffect, useRef, useState } from 'react';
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
  xl: 'w-40 h-40',
};

function renderAccessory(accessory: string | undefined) {
  switch (accessory) {
    case 'scarf':
      return (
        <g>
          <path d="M 38 78 Q 60 88 82 78 L 80 86 Q 60 95 40 86 Z" fill="#E11D48" />
          <path d="M 68 83 L 78 106 L 69 108 L 62 85 Z" fill="#BE123C" />
          <path d="M 44 82 Q 60 89 76 82" stroke="#FDA4AF" strokeWidth="1.6" strokeDasharray="3 3" fill="none" />
        </g>
      );
    case 'glasses':
      return (
        <g>
          <circle cx="48" cy="52" r="9.5" fill="#E0F2FE" fillOpacity="0.28" stroke="#1E293B" strokeWidth="2.6" />
          <circle cx="72" cy="52" r="9.5" fill="#E0F2FE" fillOpacity="0.28" stroke="#1E293B" strokeWidth="2.6" />
          <line x1="57.5" y1="52" x2="62.5" y2="52" stroke="#1E293B" strokeWidth="2.6" />
          <path d="M 42 47 L 47 54" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );
    case 'bow':
      return (
        <g transform="translate(80, 26) rotate(14)">
          <path d="M 0 0 L -11 -7 Q -14 0 -11 7 Z" fill="#EC4899" />
          <path d="M 0 0 L 11 -7 Q 14 0 11 7 Z" fill="#EC4899" />
          <circle cx="0" cy="0" r="3.6" fill="#FBCFE8" />
        </g>
      );
    case 'headphones':
      return (
        <g>
          <path d="M 28 50 C 28 20 92 20 92 50" fill="none" stroke="#334155" strokeWidth="5.5" strokeLinecap="round" />
          <rect x="22" y="44" width="11" height="20" rx="5" fill="#0EA5E9" stroke="#1E293B" strokeWidth="2" />
          <rect x="87" y="44" width="11" height="20" rx="5" fill="#0EA5E9" stroke="#1E293B" strokeWidth="2" />
        </g>
      );
    case 'cape':
      return (
        <g>
          <path d="M 38 78 L 22 114 Q 60 119 98 114 L 82 78 Z" fill="#B91C1C" opacity="0.92" />
          <circle cx="42" cy="80" r="3" fill="#FACC15" />
          <circle cx="78" cy="80" r="3" fill="#FACC15" />
        </g>
      );
    case 'crown':
      return (
        <g transform="translate(60, 18)">
          <path d="M -16 10 L -18 -6 L -7 2 L 0 -10 L 7 2 L 18 -6 L 16 10 Z" fill="#FACC15" stroke="#B45309" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="0" cy="-2" r="2.1" fill="#EF4444" />
          <circle cx="-11" cy="4" r="1.6" fill="#3B82F6" />
          <circle cx="11" cy="4" r="1.6" fill="#10B981" />
        </g>
      );
    case 'halo':
      return (
        <g transform="translate(60, 12)">
          <ellipse cx="0" cy="0" rx="22" ry="5.5" fill="none" stroke="#FDE047" strokeWidth="3.5" />
          <ellipse cx="0" cy="0" rx="22" ry="5.5" fill="none" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.8" />
        </g>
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
  forceWave = false,
  speaking = false,
  onTap,
  className = '',
}: BuddyAvatarProps) {
  const custom = customBuddies.find((c) => c.buddyId === buddyId && c.imageUrl);
  const meta = BUDDIES[buddyId] || BUDDIES.balu;
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });
  const [blink, setBlink] = useState(false);
  const [tapBounce, setTapBounce] = useState(false);
  const [waving, setWaving] = useState(false);
  const [sleeping, setSleeping] = useState(false);
  const lastActivityRef = useRef(Date.now());

  // Gentle greeting wave briefly on mount
  useEffect(() => {
    setWaving(true);
    const t = window.setTimeout(() => setWaving(false), 2100);
    return () => window.clearTimeout(t);
  }, [buddyId]);

  useEffect(() => {
    if (typeof lookX === 'number') {
      const clamped = Math.max(-1, Math.min(1, lookX));
      setEyeOffset({ x: clamped * 3.4, y: 1.5 });
    }
  }, [lookX]);

  const effectiveWaving = waving || forceWave;
  void effectiveWaving;

  // Natural blinking
  useEffect(() => {
    let alive = true;
    const schedule = () => {
      const gap = 2600 + Math.random() * 3400;
      return window.setTimeout(() => {
        if (!alive) return;
        setBlink(true);
        window.setTimeout(() => {
          if (alive) setBlink(false);
        }, 145);
        timer = schedule();
      }, gap);
    };
    let timer = schedule();
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, []);

  // Sleep after 60s inactivity & wake on pointer movement or tap
  useEffect(() => {
    if (!interactive) return;
    const onMove = (e: PointerEvent) => {
      lastActivityRef.current = Date.now();
      if (sleeping) setSleeping(false);
      if (!wrapRef.current || document.hidden) return;
      const rect = wrapRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 260));
      const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 260));
      setEyeOffset({ x: dx * 2.6, y: dy * 1.9 });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    const sleepCheck = window.setInterval(() => {
      if (Date.now() - lastActivityRef.current > 60000) {
        setSleeping(true);
      }
    }, 5000);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.clearInterval(sleepCheck);
    };
  }, [interactive, sleeping]);

  function handleTap() {
    lastActivityRef.current = Date.now();
    if (sleeping) setSleeping(false);
    setTapBounce(true);
    setWaving(true);
    window.setTimeout(() => setTapBounce(false), 560);
    window.setTimeout(() => setWaving(false), 1600);
    onTap?.();
  }

  if (custom?.imageUrl) {
    return (
      <div
        ref={wrapRef}
        onClick={interactive ? handleTap : undefined}
        className={`${SIZE_MAP[size]} relative rounded-3xl overflow-hidden shadow-lg buddy-float bg-white/80 ${interactive ? 'cursor-pointer' : ''} ${className}`}
      >
        <img src={custom.imageUrl} alt={meta.name} className="w-full h-full object-cover" />
      </div>
    );
  }

  const isCape = accessory === 'cape';
  const showSleep = sleeping && activity === 'idle' && !speaking;
  const motionClass = tapBounce
    ? 'buddy-squash'
    : showSleep
      ? 'buddy-float'
      : emotion === 'happy' || activity === 'speaking' || speaking
        ? 'buddy-bounce'
        : forceWave
          ? 'helper-wiggle'
          : 'buddy-float';

  const drawEyes = (color = '#1E293B', cy = 52) => {
    if (showSleep || blink) {
      return (
        <g stroke={color} strokeWidth="2.8" strokeLinecap="round" fill="none">
          <path d={`M 42 ${cy} Q 48 ${cy + 4} 54 ${cy}`} />
          <path d={`M 66 ${cy} Q 72 ${cy + 4} 78 ${cy}`} />
        </g>
      );
    }
    return (
      <g>
        <circle cx={48 + eyeOffset.x} cy={cy + eyeOffset.y} r="4.3" fill={color} />
        <circle cx={72 + eyeOffset.x} cy={cy + eyeOffset.y} r="4.3" fill={color} />
        <circle cx={49.4 + eyeOffset.x} cy={cy - 1.5 + eyeOffset.y} r="1.5" fill="#FFFFFF" />
        <circle cx={73.4 + eyeOffset.x} cy={cy - 1.5 + eyeOffset.y} r="1.5" fill="#FFFFFF" />
      </g>
    );
  };

  return (
    <div
      ref={wrapRef}
      role={interactive ? 'button' : 'img'}
      tabIndex={interactive ? 0 : undefined}
      onClick={interactive ? handleTap : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleTap();
              }
            }
          : undefined
      }
      aria-label={`${meta.name}, ${meta.tagline}`}
      className={`${SIZE_MAP[size]} relative flex items-center justify-center select-none ${interactive ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-indigo-500 rounded-full' : ''} ${motionClass} ${className}`}
    >
      <svg viewBox="0 0 120 128" className="w-full h-full drop-shadow-md overflow-visible">
        <defs>
          <radialGradient id={`bHalo_${buddyId}`} cx="42%" cy="30%" r="68%">
            <stop offset="0%" stopColor={meta.secondaryColor} stopOpacity="0.30" />
            <stop offset="100%" stopColor={meta.primaryColor} stopOpacity="0.10" />
          </radialGradient>
        </defs>

        {/* Soft circular stage glow */}
        <circle cx="60" cy="64" r="54" fill={`url(#bHalo_${buddyId})`} />
        <ellipse cx="60" cy="116" rx="26" ry="5.5" fill="#0F172A" opacity="0.16" />

        {/* Back cape accessory if equipped */}
        {isCape && renderAccessory('cape')}

        {/* 1. BALU — Warm Jungle Bear in Honey Vest */}
        {buddyId === 'balu' && (
          <g>
            {/* Legs & little paws */}
            <rect x="44" y="96" width="12" height="17" rx="6" fill="#6F472B" />
            <rect x="64" y="96" width="12" height="17" rx="6" fill="#6F472B" />
            <ellipse cx="49" cy="112" rx="7" ry="4" fill="#5B3920" />
            <ellipse cx="71" cy="112" rx="7" ry="4" fill="#5B3920" />
            {/* Arms */}
            <rect x="27" y="75" width="13" height="24" rx="6.5" fill="#7D5233" transform={waving ? 'rotate(-42 33 78)' : 'rotate(16 33 78)'} />
            <rect x="80" y="75" width="13" height="24" rx="6.5" fill="#7D5233" transform={waving ? 'rotate(-140 86 78)' : 'rotate(-16 86 78)'} />
            {/* Torso + teal adventure vest */}
            <ellipse cx="60" cy="88" rx="24" ry="20" fill="#8B5E3C" />
            <path d="M 41 78 Q 60 72 79 78 L 76 102 Q 60 107 44 102 Z" fill="#0F766E" />
            <ellipse cx="60" cy="91" rx="11" ry="12" fill="#E6C29F" />
            {/* Ears + Head */}
            <circle cx="38" cy="30" r="11" fill="#8B5E3C" />
            <circle cx="82" cy="30" r="11" fill="#8B5E3C" />
            <circle cx="38" cy="30" r="5.5" fill="#D4A373" />
            <circle cx="82" cy="30" r="5.5" fill="#D4A373" />
            <circle cx="60" cy="54" r="27" fill="#8B5E3C" />
            <ellipse cx="60" cy="61" rx="14" ry="11" fill="#E6C29F" />
            <ellipse cx="60" cy="56.5" rx="5.2" ry="3.5" fill="#2B1B12" />
            {drawEyes('#2B1B12', 48)}
            <path d="M 52 64 Q 60 71 68 64" stroke="#3B2314" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          </g>
        )}

        {/* 2. WEB WING — Original Sky-Acrobat Falcon Hero */}
        {buddyId === 'web_wing' && (
          <g>
            {/* Feathered glider wings */}
            <path d="M 42 78 Q 14 70 12 94 Q 28 96 42 88 Z" fill="#DC2626" />
            <path d="M 78 78 Q 106 70 108 94 Q 92 96 78 88 Z" fill="#DC2626" />
            <rect x="46" y="98" width="10" height="15" rx="5" fill="#1D4ED8" />
            <rect x="64" y="98" width="10" height="15" rx="5" fill="#1D4ED8" />
            <ellipse cx="60" cy="88" rx="19" ry="19" fill="#2563EB" />
            <path d="M 47 78 L 60 92 L 73 78" fill="#FACC15" opacity="0.9" />
            {/* Arms */}
            <rect x="30" y="75" width="10" height="20" rx="5" fill="#DC2626" transform={waving ? 'rotate(-145 35 78)' : 'rotate(20 35 78)'} />
            <rect x="80" y="75" width="10" height="20" rx="5" fill="#DC2626" transform="rotate(-20 85 78)" />
            {/* Head + Aviator Goggles */}
            <circle cx="60" cy="52" r="24" fill="#EF4444" />
            <path d="M 38 46 Q 60 36 82 46 L 82 54 Q 60 48 38 54 Z" fill="#1E3A8A" />
            <ellipse cx="48" cy="50" rx="8.5" ry="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
            <ellipse cx="72" cy="50" rx="8.5" ry="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
            {drawEyes('#0F172A', 50)}
            <path d="M 54 62 Q 60 67 66 62" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            {/* Tiny crest tuft */}
            <path d="M 55 29 L 60 18 L 65 29 Z" fill="#FACC15" />
          </g>
        )}

        {/* 3. SHADOW KID — Original Moonlit Acorn Ninja */}
        {buddyId === 'shadow_kid' && (
          <g>
            <rect x="46" y="98" width="10" height="15" rx="5" fill="#0F172A" />
            <rect x="64" y="98" width="10" height="15" rx="5" fill="#0F172A" />
            <rect x="30" y="76" width="11" height="21" rx="5.5" fill="#312E81" transform={waving ? 'rotate(-140 35 80)' : 'rotate(18 35 80)'} />
            <rect x="79" y="76" width="11" height="21" rx="5.5" fill="#312E81" transform="rotate(-18 85 80)" />
            <ellipse cx="60" cy="88" rx="20" ry="18" fill="#1E293B" />
            <path d="M 41 85 L 79 85 L 77 92 L 43 92 Z" fill="#38BDF8" />
            {/* Flowing headband tail */}
            <path d="M 80 42 Q 98 34 103 44 Q 95 48 80 47 Z" fill="#38BDF8" />
            <circle cx="60" cy="52" r="24" fill="#1E293B" />
            <rect x="35" y="40" width="50" height="8" rx="4" fill="#4F46E5" />
            <rect x="39" y="48" width="42" height="14" rx="7" fill="#E8B892" />
            {drawEyes('#0F172A', 55)}
            {/* Tiny scarfed grin */}
            <path d="M 40 60 Q 60 66 80 60 L 76 74 Q 60 80 44 74 Z" fill="#312E81" />
          </g>
        )}

        {/* 4. CAPTAIN SHIELD — Original Star-Badge Explorer */}
        {buddyId === 'captain_shield' && (
          <g>
            <rect x="46" y="98" width="10" height="15" rx="5" fill="#7F1D1D" />
            <rect x="64" y="98" width="10" height="15" rx="5" fill="#7F1D1D" />
            <rect x="29" y="76" width="11" height="21" rx="5.5" fill="#1E40AF" transform={waving ? 'rotate(-140 34 79)' : 'rotate(18 34 79)'} />
            <rect x="80" y="76" width="11" height="21" rx="5.5" fill="#1E40AF" transform="rotate(-14 85 79)" />
            <ellipse cx="60" cy="88" rx="20" ry="18" fill="#1D4ED8" />
            <polygon points="60,80 62.4,86 68.5,86 63.5,89.8 65.4,95.5 60,92 54.6,95.5 56.5,89.8 51.5,86 57.6,86" fill="#F8FAFC" />
            {/* Small friendly round shield */}
            <circle cx="90" cy="88" r="13" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2.2" />
            <circle cx="90" cy="88" r="7" fill="#1E40AF" />
            <circle cx="90" cy="88" r="3" fill="#F8FAFC" />
            {/* Head + Helmet */}
            <circle cx="60" cy="52" r="24" fill="#1E3A8A" />
            <path d="M 38 50 C 38 71 48 77 60 77 C 72 77 82 71 82 50 Z" fill="#E8B892" />
            <path d="M 55 34 L 65 34 L 60 42 Z" fill="#FACC15" />
            {drawEyes('#1E293B', 55)}
            <path d="M 52 65 Q 60 72 68 65" stroke="#5B3420" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          </g>
        )}

        {/* 5. IRON SPARK — Original Sunny Gadget Tinkerer */}
        {buddyId === 'iron_spark' && (
          <g>
            <rect x="46" y="98" width="10" height="15" rx="5" fill="#991B1B" />
            <rect x="64" y="98" width="10" height="15" rx="5" fill="#991B1B" />
            <rect x="29" y="75" width="11" height="22" rx="5.5" fill="#DC2626" transform={waving ? 'rotate(-140 34 78)' : 'rotate(16 34 78)'} />
            <rect x="80" y="75" width="11" height="22" rx="5.5" fill="#DC2626" transform="rotate(-16 85 78)" />
            <rect x="40" y="74" width="40" height="29" rx="12" fill="#B91C1C" />
            <circle cx="60" cy="88" r="7.5" fill="#38BDF8" stroke="#F8FAFC" strokeWidth="2.2" />
            {/* Helmet */}
            <rect x="35" y="28" width="50" height="46" rx="18" fill="#B91C1C" />
            <rect x="41" y="34" width="38" height="34" rx="12" fill="#F59E0B" />
            <rect x="44" y="47" width="11" height="7" rx="3.5" fill="#0F172A" />
            <rect x="65" y="47" width="11" height="7" rx="3.5" fill="#0F172A" />
            {!showSleep && !blink ? (
              <>
                <circle cx={49.5 + eyeOffset.x * 0.6} cy={50.5 + eyeOffset.y * 0.5} r="2.6" fill="#7DD3FC" />
                <circle cx={70.5 + eyeOffset.x * 0.6} cy={50.5 + eyeOffset.y * 0.5} r="2.6" fill="#7DD3FC" />
              </>
            ) : (
              <path d="M 45 50.5 L 54 50.5 M 66 50.5 L 75 50.5" stroke="#7DD3FC" strokeWidth="2" strokeLinecap="round" />
            )}
            <path d="M 52 60 Q 60 64 68 60" stroke="#7C2D12" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </g>
        )}

        {/* 6. SORCERER MIA — Original Library Star-Mage */}
        {buddyId === 'sorcerer_mia' && (
          <g>
            <path d="M 40 76 L 34 110 Q 60 116 86 110 L 80 76 Z" fill="#6D28D9" />
            <path d="M 60 76 L 60 113" stroke="#FDE047" strokeWidth="2" opacity="0.7" />
            <rect x="29" y="76" width="10" height="20" rx="5" fill="#7C3AED" transform={waving ? 'rotate(-140 34 79)' : 'rotate(20 34 79)'} />
            <rect x="81" y="76" width="10" height="20" rx="5" fill="#7C3AED" transform="rotate(-20 86 79)" />
            {/* Tiny floating wand */}
            <g transform="translate(96, 62) rotate(18)">
              <line x1="0" y1="0" x2="0" y2="26" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
              <polygon points="0,-7 2.5,-1 8,0 3,4 4.5,9 0,6 -4.5,9 -3,4 -8,0 -2.5,-1" fill="#FDE047" />
            </g>
            {/* Hair + Head */}
            <ellipse cx="60" cy="58" rx="26" ry="24" fill="#BE185D" />
            <circle cx="60" cy="54" r="21" fill="#F0C8A0" />
            {/* Pointy Wizard Hat */}
            <polygon points="60,8 30,38 90,38" fill="#7C3AED" />
            <ellipse cx="60" cy="39" rx="33" ry="6.5" fill="#5B21B6" />
            <circle cx="60" cy="24" r="3.5" fill="#FDE047" />
            {drawEyes('#2E1065', 54)}
            <path d="M 52 64 Q 60 71 68 64" stroke="#9D174D" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          </g>
        )}

        {/* 7. ROBO-BUDDY — Original Friendly Mint Desk-Bot */}
        {buddyId === 'robo_buddy' && (
          <g>
            <rect x="46" y="100" width="10" height="14" rx="5" fill="#334155" />
            <rect x="64" y="100" width="10" height="14" rx="5" fill="#334155" />
            <rect x="25" y="75" width="11" height="22" rx="5.5" fill="#14B8A6" transform={waving ? 'rotate(-140 30 78)' : 'rotate(16 30 78)'} />
            <rect x="84" y="75" width="11" height="22" rx="5.5" fill="#14B8A6" transform="rotate(-16 89 78)" />
            <rect x="38" y="75" width="44" height="27" rx="10" fill="#0D9488" />
            <rect x="47" y="83" width="26" height="11" rx="4" fill="#CCFBF1" />
            <circle cx="53" cy="88.5" r="2.5" fill="#10B981" />
            <circle cx="60" cy="88.5" r="2.5" fill="#F59E0B" />
            <circle cx="67" cy="88.5" r="2.5" fill="#0EA5E9" />
            {/* Antenna */}
            <line x1="60" y1="16" x2="60" y2="29" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="60" cy="14" r="5" fill="#2DD4BF" />
            {/* Screen Head */}
            <rect x="31" y="28" width="58" height="44" rx="15" fill="#0D9488" />
            <rect x="38" y="36" width="44" height="28" rx="9" fill="#0F172A" />
            {drawEyes('#2DD4BF', 48)}
            <path d="M 52 57 Q 60 63 68 57" stroke="#2DD4BF" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          </g>
        )}

        {/* 8. DINO DASH — Original Peppy Meadow Dinosaur */}
        {buddyId === 'dino_dash' && (
          <g>
            {/* Wagging tail */}
            <path d="M 78 96 Q 100 94 106 80 Q 94 104 74 105 Z" fill="#16A34A" />
            <rect x="46" y="99" width="11" height="14" rx="5.5" fill="#15803D" />
            <rect x="63" y="99" width="11" height="14" rx="5.5" fill="#15803D" />
            <rect x="29" y="77" width="11" height="18" rx="5.5" fill="#16A34A" transform={waving ? 'rotate(-140 34 79)' : 'rotate(20 34 79)'} />
            <rect x="80" y="77" width="11" height="18" rx="5.5" fill="#16A34A" transform="rotate(-20 85 79)" />
            <ellipse cx="60" cy="88" rx="22" ry="18" fill="#16A34A" />
            <ellipse cx="60" cy="91" rx="13" ry="12" fill="#86EFAC" />
            {/* Sunny dorsal spikes */}
            <polygon points="48,22 55,34 42,34" fill="#FACC15" />
            <polygon points="60,17 67,31 53,31" fill="#FACC15" />
            <polygon points="72,22 78,34 65,34" fill="#FACC15" />
            <circle cx="60" cy="54" r="24" fill="#15803D" />
            <ellipse cx="60" cy="61" rx="16" ry="10" fill="#86EFAC" />
            {drawEyes('#052E16', 49)}
            <path d="M 50 64 Q 60 72 70 64" stroke="#052E16" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          </g>
        )}

        {/* 9. LUNA FOX — Original Starlight Storyteller Fox */}
        {buddyId === 'luna_fox' && (
          <g>
            {/* Fluffy starlight tail */}
            <path d="M 76 96 Q 106 94 109 72 Q 92 78 78 88 Z" fill="#C2410C" />
            <path d="M 101 80 Q 108 75 109 72 Q 100 74 96 81 Z" fill="#FFF7ED" />
            <rect x="46" y="98" width="10" height="15" rx="5" fill="#9A3412" />
            <rect x="64" y="98" width="10" height="15" rx="5" fill="#9A3412" />
            <rect x="29" y="76" width="11" height="21" rx="5.5" fill="#EA580C" transform={waving ? 'rotate(-140 34 79)' : 'rotate(18 34 79)'} />
            <rect x="80" y="76" width="11" height="21" rx="5.5" fill="#EA580C" transform="rotate(-18 85 79)" />
            {/* Cozy indigo scarf-vest */}
            <ellipse cx="60" cy="88" rx="20" ry="18" fill="#4338CA" />
            <ellipse cx="60" cy="91" rx="11" ry="11" fill="#FFEDD5" />
            <circle cx="60" cy="79" r="3.2" fill="#FDE047" />
            {/* Pointy ears */}
            <polygon points="35,44 39,14 54,35" fill="#C2410C" />
            <polygon points="85,44 81,14 66,35" fill="#C2410C" />
            <polygon points="39,40 42,22 50,35" fill="#FED7AA" />
            <polygon points="81,40 78,22 70,35" fill="#FED7AA" />
            {/* Head + white cheek fur */}
            <ellipse cx="60" cy="54" rx="26" ry="22" fill="#EA580C" />
            <path d="M 35 55 Q 46 74 60 72 Q 74 74 85 55 Q 72 58 60 62 Q 48 58 35 55 Z" fill="#FFF7ED" />
            <polygon points="56,58 64,58 60,64" fill="#1E293B" />
            {drawEyes('#1E293B', 49)}
            <path d="M 52 66 Q 60 71 68 66" stroke="#7C2D12" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </g>
        )}

        {/* 10. PIXEL PANDA — Original Zen Rhythm Panda */}
        {buddyId === 'pixel_panda' && (
          <g>
            <rect x="45" y="98" width="12" height="15" rx="6" fill="#1E293B" />
            <rect x="63" y="98" width="12" height="15" rx="6" fill="#1E293B" />
            <rect x="28" y="76" width="12" height="21" rx="6" fill="#1E293B" transform={waving ? 'rotate(-140 34 79)' : 'rotate(18 34 79)'} />
            <rect x="80" y="76" width="12" height="21" rx="6" fill="#1E293B" transform="rotate(-18 86 79)" />
            <ellipse cx="60" cy="88" rx="22" ry="18" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
            {/* Emerald rhythm tee */}
            <path d="M 41 79 Q 60 72 79 79 L 76 99 Q 60 104 44 99 Z" fill="#10B981" />
            <path d="M 50 88 L 54 84 L 58 92 L 62 82 L 66 91 L 70 87" stroke="#ECFDF5" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            {/* Ears + head */}
            <circle cx="38" cy="32" r="10" fill="#1E293B" />
            <circle cx="82" cy="32" r="10" fill="#1E293B" />
            <circle cx="60" cy="54" r="26" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
            <ellipse cx="48" cy="52" rx="8.5" ry="7" fill="#1E293B" transform="rotate(-14 48 52)" />
            <ellipse cx="72" cy="52" rx="8.5" ry="7" fill="#1E293B" transform="rotate(14 72 52)" />
            {!showSleep && !blink ? (
              <>
                <circle cx={48 + eyeOffset.x * 0.6} cy={52 + eyeOffset.y * 0.6} r="2.7" fill="#F8FAFC" />
                <circle cx={72 + eyeOffset.x * 0.6} cy={52 + eyeOffset.y * 0.6} r="2.7" fill="#F8FAFC" />
              </>
            ) : (
              <path d="M 43 52 L 53 52 M 67 52 L 77 52" stroke="#F8FAFC" strokeWidth="2" strokeLinecap="round" />
            )}
            <ellipse cx="60" cy="60" rx="5" ry="3.2" fill="#1E293B" />
            <path d="M 53 66 Q 60 71 67 66" stroke="#334155" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </g>
        )}

        {/* 11. ROCKET RANI — Original Sky-Explorer Aviator */}
        {buddyId === 'rocket_rani' && (
          <g>
            {/* Tiny rocket backpack flames */}
            <polygon points="48,104 42,119 54,108" fill="#FACC15" />
            <polygon points="72,104 78,119 66,108" fill="#FACC15" />
            <rect x="46" y="98" width="10" height="14" rx="5" fill="#BE185D" />
            <rect x="64" y="98" width="10" height="14" rx="5" fill="#BE185D" />
            <rect x="29" y="76" width="10" height="20" rx="5" fill="#DB2777" transform={waving ? 'rotate(-142 34 79)' : 'rotate(18 34 79)'} />
            <rect x="81" y="76" width="10" height="20" rx="5" fill="#DB2777" transform="rotate(-18 86 79)" />
            <ellipse cx="60" cy="88" rx="20" ry="18" fill="#DB2777" />
            <circle cx="60" cy="86" r="7" fill="#FDE047" />
            <polygon points="60,81 62,86 67,86 63,89 64,94 60,91 56,94 57,89 53,86 58,86" fill="#0EA5E9" />
            {/* Helmet & visor */}
            <circle cx="60" cy="52" r="26" fill="#F8FAFC" stroke="#0EA5E9" strokeWidth="3.5" />
            <ellipse cx="60" cy="53" rx="20" ry="17" fill="#F3C9A5" />
            <path d="M 38 40 Q 60 22 82 40 L 80 46 Q 60 36 40 46 Z" fill="#0EA5E9" opacity="0.82" />
            <circle cx="60" cy="24" r="4" fill="#FDE047" />
            {drawEyes('#1E293B', 54)}
            <path d="M 52 64 Q 60 71 68 64" stroke="#9D174D" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          </g>
        )}

        {/* 12. TURBO TORTOISE — Original Steady Streak Master */}
        {buddyId === 'turbo_tortoise' && (
          <g>
            {/* Domed emerald shell peeking behind */}
            <ellipse cx="60" cy="85" rx="29" ry="23" fill="#0F766E" stroke="#115E59" strokeWidth="2.5" />
            <path d="M 42 74 L 60 66 L 78 74 L 74 96 L 46 96 Z" fill="#14B8A6" opacity="0.55" />
            <rect x="44" y="99" width="12" height="14" rx="6" fill="#5EEAD4" />
            <rect x="64" y="99" width="12" height="14" rx="6" fill="#5EEAD4" />
            <rect x="26" y="79" width="12" height="19" rx="6" fill="#2DD4BF" transform={waving ? 'rotate(-140 32 82)' : 'rotate(20 32 82)'} />
            <rect x="82" y="79" width="12" height="19" rx="6" fill="#2DD4BF" transform="rotate(-20 88 82)" />
            <ellipse cx="60" cy="91" rx="16" ry="13" fill="#99F6E4" />
            {/* Gold turbo headband */}
            <circle cx="60" cy="54" r="23" fill="#2DD4BF" stroke="#0F766E" strokeWidth="2" />
            <rect x="37" y="40" width="46" height="7" rx="3.5" fill="#F59E0B" />
            {drawEyes('#134E4A', 54)}
            <path d="M 51 64 Q 60 72 69 64" stroke="#134E4A" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          </g>
        )}

        {/* Foreground unlockable accessory (everything except cape) */}
        {!isCape && accessory && accessory !== 'none' && renderAccessory(accessory)}

        {/* Friendly paws/hands covering eyes when entering secret PIN */}
        {coverEyes && (
          <g>
            <rect x="33" y="42" width="23" height="19" rx="9" fill={meta.primaryColor} stroke="#0F172A" strokeOpacity="0.25" strokeWidth="1.5" />
            <rect x="64" y="42" width="23" height="19" rx="9" fill={meta.primaryColor} stroke="#0F172A" strokeOpacity="0.25" strokeWidth="1.5" />
            <circle cx="40" cy="44" r="3.4" fill={meta.secondaryColor} opacity="0.8" />
            <circle cx="46" cy="43" r="3.4" fill={meta.secondaryColor} opacity="0.8" />
            <circle cx="74" cy="43" r="3.4" fill={meta.secondaryColor} opacity="0.8" />
            <circle cx="80" cy="44" r="3.4" fill={meta.secondaryColor} opacity="0.8" />
          </g>
        )}

        {/* Cute speaking pulse indicator when reading aloud */}
        {speaking && (
          <g>
            <circle cx="96" cy="68" r="4" fill={meta.accentColor} className="gram-pulse" />
            <circle cx="104" cy="60" r="2.8" fill={meta.accentColor} opacity="0.7" className="gram-bob" />
          </g>
        )}

        {/* Cute sleep Zzz bubbles */}
        {showSleep && (
          <g fill="#6366F1" fontWeight="800" fontFamily="Bricolage Grotesque, sans-serif">
            <text x="86" y="34" fontSize="11" opacity="0.8">z</text>
            <text x="94" y="24" fontSize="14" opacity="0.65">Z</text>
          </g>
        )}
      </svg>
    </div>
  );
}
