import { getRankForLevel } from '@/src/constants/progression';

interface RankEmblemProps {
  levelNumber: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showTitle?: boolean;
  className?: string;
}

const ICON_PX = {
  xs: 14,
  sm: 18,
  md: 24,
  lg: 42,
};

export function RankEmblem({
  levelNumber,
  size = 'sm',
  showTitle = true,
  className = '',
}: RankEmblemProps) {
  const rank = getRankForLevel(levelNumber);
  const px = ICON_PX[size];

  const iconSvg = (
    <svg width={px} height={px} viewBox="0 0 28 28" className="shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id={`rk_${rank.minLevel}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={rank.accent} />
          <stop offset="100%" stopColor={rank.color} />
        </linearGradient>
      </defs>
      <polygon
        points="14,2 25,8 25,20 14,26 3,20 3,8"
        fill={`url(#rk_${rank.minLevel})`}
        stroke="#FFFFFF"
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      {rank.emblem === 'trophy' || rank.emblem === 'crown_sm' ? (
        <path d="M 8 18 L 7 11 L 11 14 L 14 9 L 17 14 L 21 11 L 20 18 Z" fill="#FFFFFF" />
      ) : rank.emblem === 'star' || rank.emblem === 'ace' || rank.emblem === 'diamond' ? (
        <polygon points="14,7.5 16,12 21,12.5 17.2,15.8 18.4,20.5 14,18 9.6,20.5 10.8,15.8 7,12.5 12,12" fill="#FFFFFF" />
      ) : rank.emblem === 'flame' ? (
        <path d="M 14 7 C 17 11 19 13 18 17 C 17 19.5 15.8 20.5 14 20.5 C 12 20.5 10 19 10 16.5 C 10 14 12 12 12.5 10.5 Z" fill="#FFFFFF" />
      ) : (
        <path d="M 14 8 L 19 14 L 14 20 L 9 14 Z" fill="#FFFFFF" fillOpacity="0.92" />
      )}
    </svg>
  );

  if (!showTitle) return <span className={`inline-flex items-center ${className}`}>{iconSvg}</span>;

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${
        size === 'xs' ? 'text-[11px]' : size === 'lg' ? 'text-base' : 'text-xs sm:text-sm'
      } ${className}`}
      style={{ color: rank.color }}
    >
      {iconSvg}
      <span className="dark:brightness-125">{rank.title}</span>
    </span>
  );
}
