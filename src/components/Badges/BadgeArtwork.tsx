import type { Badge, BadgeTier } from '@/src/types';

interface BadgeArtworkProps {
  badge: Badge;
  earned: boolean;
  size?: number;
  className?: string;
}

const TIER_METAL: Record<BadgeTier, { rimLight: string; rimDark: string; glow: string }> = {
  bronze: { rimLight: '#E7A977', rimDark: '#7C431C', glow: '#D97706' },
  silver: { rimLight: '#F1F5F9', rimDark: '#64748B', glow: '#94A3B8' },
  gold: { rimLight: '#FEF08A', rimDark: '#B45309', glow: '#F59E0B' },
  platinum: { rimLight: '#E0F2FE', rimDark: '#6D28D9', glow: '#38BDF8' },
};

function renderShapePath(shape: Badge['shape']): string {
  switch (shape) {
    case 'shield':
      return 'M 40 6 L 68 16 L 66 44 Q 60 66 40 74 Q 20 66 14 44 L 12 16 Z';
    case 'hex':
      return 'M 40 6 L 68 22 L 68 58 L 40 74 L 12 58 L 12 22 Z';
    case 'star':
      return 'M 40 5 L 49 25 L 71 27 L 55 42 L 60 64 L 40 53 L 20 64 L 25 42 L 9 27 L 31 25 Z';
    case 'diamond':
      return 'M 40 5 L 72 40 L 40 75 L 8 40 Z';
    case 'octagon':
      return 'M 26 7 L 54 7 L 73 26 L 73 54 L 54 73 L 26 73 L 7 54 L 7 26 Z';
    case 'crest':
      return 'M 14 10 L 66 10 L 66 40 Q 66 64 40 75 Q 14 64 14 40 Z';
    case 'ribbon':
      return 'M 40 7 A 28 28 0 1 1 39.9 7 Z';
    case 'medal':
    default:
      return 'M 40 12 A 28 28 0 1 1 39.9 12 Z';
  }
}

function renderGlyph(icon: Badge['icon'], stroke: string) {
  switch (icon) {
    case 'mic':
      return (
        <g stroke={stroke} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="34" y="25" width="12" height="19" rx="6" fill={stroke} fillOpacity="0.22" />
          <path d="M 28 38 A 12 12 0 0 0 52 38 M 40 50 L 40 57 M 33 57 L 47 57" />
        </g>
      );
    case 'flame':
      return (
        <path
          d="M 40 22 C 47 32 54 36 52 47 C 50 55 45 59 40 59 C 34 59 28 54 28 46 C 28 39 33 35 35 30 C 37 33 39 34 40 22 Z"
          fill={stroke}
          fillOpacity="0.92"
        />
      );
    case 'book':
      return (
        <g stroke={stroke} strokeWidth="2.6" fill="none" strokeLinejoin="round">
          <path d="M 24 29 Q 32 25 40 31 Q 48 25 56 29 L 56 53 Q 48 49 40 55 Q 32 49 24 53 Z" fill={stroke} fillOpacity="0.2" />
          <line x1="40" y1="31" x2="40" y2="55" />
        </g>
      );
    case 'trophy':
      return (
        <g stroke={stroke} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 30 26 L 50 26 L 48 40 Q 40 48 32 40 Z" fill={stroke} fillOpacity="0.25" />
          <path d="M 30 30 L 24 30 Q 24 39 31 39 M 50 30 L 56 30 Q 56 39 49 39" />
          <path d="M 40 45 L 40 54 M 32 54 L 48 54" />
        </g>
      );
    case 'crown':
      return (
        <path
          d="M 24 50 L 22 31 L 32 39 L 40 26 L 48 39 L 58 31 L 56 50 Z"
          fill={stroke}
          fillOpacity="0.92"
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      );
    case 'bolt':
      return <path d="M 44 21 L 29 43 L 39 43 L 36 59 L 51 37 L 41 37 Z" fill={stroke} />;
    case 'shield':
      return <path d="M 40 24 L 54 30 L 52 44 Q 47 54 40 58 Q 33 54 28 44 L 26 30 Z" fill={stroke} fillOpacity="0.28" stroke={stroke} strokeWidth="2.6" />;
    case 'check':
      return (
        <path
          d="M 27 42 L 36 51 L 54 31"
          stroke={stroke}
          strokeWidth="4.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      );
    case 'moon':
      return <path d="M 46 25 A 15 15 0 1 0 53 49 A 12 12 0 1 1 46 25 Z" fill={stroke} />;
    case 'sun':
      return (
        <g stroke={stroke} strokeWidth="2.6" strokeLinecap="round" fill={stroke}>
          <circle cx="40" cy="40" r="8" fillOpacity="0.9" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
            const rad = (a * Math.PI) / 180;
            return (
              <line
                key={a}
                x1={40 + Math.cos(rad) * 12}
                y1={40 + Math.sin(rad) * 12}
                x2={40 + Math.cos(rad) * 16}
                y2={40 + Math.sin(rad) * 16}
              />
            );
          })}
        </g>
      );
    case 'heart':
      return (
        <path
          d="M 40 55 C 24 44 23 29 33 27 C 37 26 40 30 40 32 C 40 30 43 26 47 27 C 57 29 56 44 40 55 Z"
          fill={stroke}
        />
      );
    case 'clock':
      return (
        <g stroke={stroke} strokeWidth="2.8" fill="none" strokeLinecap="round">
          <circle cx="40" cy="40" r="14" fill={stroke} fillOpacity="0.18" />
          <path d="M 40 31 L 40 40 L 47 44" />
        </g>
      );
    case 'sparkles':
      return (
        <path
          d="M 40 21 L 44 35 L 58 40 L 44 45 L 40 59 L 36 45 L 22 40 L 36 35 Z"
          fill={stroke}
        />
      );
    case 'target':
      return (
        <g stroke={stroke} strokeWidth="2.6" fill="none">
          <circle cx="40" cy="40" r="14" />
          <circle cx="40" cy="40" r="8" />
          <circle cx="40" cy="40" r="2.8" fill={stroke} />
        </g>
      );
    case 'feather':
      return (
        <g stroke={stroke} strokeWidth="2.4" fill={stroke} fillOpacity="0.25" strokeLinecap="round">
          <path d="M 52 24 C 36 26 27 38 26 54 L 30 56 C 42 52 52 40 52 24 Z" />
          <path d="M 25 57 L 48 29" fill="none" />
        </g>
      );
    case 'star':
    default:
      return (
        <polygon
          points="40,23 44.8,33.2 56,34.4 47.6,42 50,53.2 40,47.5 30,53.2 32.4,42 24,34.4 35.2,33.2"
          fill={stroke}
        />
      );
  }
}

export function BadgeArtwork({ badge, earned, size = 64, className = '' }: BadgeArtworkProps) {
  const metal = TIER_METAL[badge.tier || 'bronze'];
  const gradId = `bdg_${badge.id}`;
  const rimId = `bdgRim_${badge.id}`;
  const clipId = `bdgClip_${badge.id}`;
  const pathD = renderShapePath(badge.shape);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      className={`select-none ${earned ? '' : 'grayscale opacity-50'} ${className}`}
      role="img"
      aria-label={earned ? `${badge.name} (${badge.tier} badge)` : `Locked badge: ${badge.name}`}
    >
      <defs>
        <linearGradient id={gradId} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor={earned ? badge.accent : '#94A3B8'} />
          <stop offset="48%" stopColor={earned ? badge.color : '#64748B'} />
          <stop offset="100%" stopColor={earned ? '#0F172A' : '#334155'} stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={rimId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={earned ? metal.rimLight : '#CBD5E1'} />
          <stop offset="100%" stopColor={earned ? metal.rimDark : '#475569'} />
        </linearGradient>
        <clipPath id={clipId}>
          <path d={pathD} />
        </clipPath>
      </defs>

      {/* Ribbon tails for medal / ribbon shapes */}
      {(badge.shape === 'medal' || badge.shape === 'ribbon') && (
        <g>
          <path d="M 27 56 L 22 76 L 32 70 L 38 76 L 36 56 Z" fill={earned ? metal.rimDark : '#475569'} />
          <path d="M 53 56 L 58 76 L 48 70 L 42 76 L 44 56 Z" fill={earned ? badge.color : '#334155'} />
        </g>
      )}

      {/* Drop shadow + Crest Body */}
      <path d={pathD} fill="#000000" opacity="0.18" transform="translate(0, 2.5)" />
      <path d={pathD} fill={`url(#${gradId})`} stroke={`url(#${rimId})`} strokeWidth="4.2" strokeLinejoin="round" />

      {/* Inner metallic highlight rim */}
      <path
        d={pathD}
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity={earned ? '0.32' : '0.14'}
        strokeWidth="1.2"
        transform="translate(40, 40) scale(0.84) translate(-40, -40)"
      />

      {/* Icon Glyph */}
      {renderGlyph(badge.icon, earned ? '#FFFFFF' : '#E2E8F0')}

      {/* Subtle animated shine sweep for unlocked badges */}
      {earned && (
        <g clipPath={`url(#${clipId})`}>
          <rect
            x="0"
            y="-10"
            width="22"
            height="100"
            fill="#FFFFFF"
            opacity="0.24"
            className="badge-shine"
          />
        </g>
      )}
    </svg>
  );
}
