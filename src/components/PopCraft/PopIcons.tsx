import React from 'react';

export const POP_ICON_NAMES = [
  'mic', 'star', 'flame', 'book', 'trophy', 'gift', 'crown', 'sparkle',
  'heart', 'shield', 'rocket', 'compass', 'clock', 'bell', 'sun', 'moon',
  'map', 'chat', 'brain', 'badge', 'target', 'key', 'lock', 'unlock',
  'camera', 'volume', 'mute', 'check', 'cross', 'arrowRight', 'arrowLeft', 'home',
  'shop', 'train', 'plate', 'clinic', 'plane', 'bank', 'hotel', 'bag',
  'pen', 'note', 'chart', 'medal', 'zap', 'leaf', 'cloud', 'smile',
  'wave', 'bolt', 'gem', 'dice', 'dragon', 'sword', 'feather', 'globe',
  'calendar', 'bookmark', 'speaker', 'headphones', 'puzzle', 'hourglass', 'flag', 'refresh',
] as const;

export type PopIconName = (typeof POP_ICON_NAMES)[number];

interface PopIconProps {
  name: PopIconName;
  size?: number;
  className?: string;
  accent?: string;
}

/**
 * Custom Pop-Craft illustrated SVG icon set (64 original code-drawn sticker icons).
 */
export function PopIcon({ name, size = 24, className = '', accent = '#F59E0B' }: PopIconProps): React.ReactElement {
  const stroke = 'currentColor';
  const common = { stroke, strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

  let glyph: React.ReactNode;
  switch (name) {
    case 'mic':
      glyph = (<><rect x="8.5" y="3.5" width="7" height="11" rx="3.5" fill={accent} {...common} /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6" fill="none" {...common} /></>);
      break;
    case 'star':
      glyph = <path d="M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.9z" fill={accent} {...common} />;
      break;
    case 'flame':
      glyph = <path d="M12 3c2 3.5 6 5.4 6 10a6 6 0 1 1-12 0c0-2.5 1.3-4.6 3-6 .2 1.8 1.2 2.8 2 3 .3-2.5 0-5 1-7z" fill={accent} {...common} />;
      break;
    case 'gift':
      glyph = (<><rect x="4" y="10" width="16" height="10" rx="2.5" fill={accent} {...common} /><path d="M3 7h18v3H3zM12 7v13M12 7c-2-3.5-5-3-5-1s3 1 5 1zm0 0c2-3.5 5-3 5-1s-3 1-5 1z" fill="none" {...common} /></>);
      break;
    case 'crown':
      glyph = <path d="M3 18L5 7l4.5 4L12 5l2.5 6L19 7l2 11z" fill={accent} {...common} />;
      break;
    case 'trophy':
      glyph = (<><path d="M7 4h10v5a5 5 0 0 1-10 0z" fill={accent} {...common} /><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8.5 20h7" fill="none" {...common} /></>);
      break;
    case 'rocket':
      glyph = (<><path d="M12 3c3.5 2.5 5 6.5 5 11H7c0-4.5 1.5-8.5 5-11z" fill={accent} {...common} /><circle cx="12" cy="10" r="1.8" fill="#fff" {...common} /><path d="M7 12l-3 3v3l3-2M17 12l3 3v3l-3-2M10 17l2 4 2-4" fill="none" {...common} /></>);
      break;
    case 'book':
      glyph = (<><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v16H6.5A2.5 2.5 0 0 0 4 21.5z" fill={accent} {...common} /><path d="M8 7h7M8 11h5" fill="none" {...common} /></>);
      break;
    case 'dragon':
      glyph = (<><circle cx="12" cy="13" r="6.5" fill={accent} {...common} /><path d="M7 8L5 4l4 2M17 8l2-4-4 2M9.5 12h.01M14.5 12h.01M9 16c1.5 1 4.5 1 6 0" fill="none" {...common} /></>);
      break;
    case 'sword':
      glyph = (<><path d="M19 5l-9 9M14 16l-6-6M7 17l-2 2M19 5l-3 .5L12 9.5l2.5 2.5 4-4z" fill={accent} {...common} /></>);
      break;
    case 'gem':
      glyph = <path d="M6 4h12l3 5-9 11L3 9z" fill={accent} {...common} />;
      break;
    case 'dice':
      glyph = (<><rect x="4" y="4" width="16" height="16" rx="4" fill={accent} {...common} /><circle cx="9" cy="9" r="1.2" fill="currentColor" /><circle cx="15" cy="9" r="1.2" fill="currentColor" /><circle cx="12" cy="12" r="1.2" fill="currentColor" /><circle cx="9" cy="15" r="1.2" fill="currentColor" /><circle cx="15" cy="15" r="1.2" fill="currentColor" /></>);
      break;
    case 'key':
      glyph = (<><circle cx="8" cy="12" r="4.5" fill={accent} {...common} /><path d="M12.5 12H21M18 12v3M20.5 12v2.5" fill="none" {...common} /></>);
      break;
    case 'bolt':
    case 'zap':
      glyph = <path d="M13 2L5 13h6l-1 9 9-11h-6z" fill={accent} {...common} />;
      break;
    case 'heart':
      glyph = <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" fill={accent} {...common} />;
      break;
    case 'shield':
      glyph = <path d="M12 3l7.5 3v5.5c0 4.5-3.2 8.2-7.5 9.5-4.3-1.3-7.5-5-7.5-9.5V6z" fill={accent} {...common} />;
      break;
    case 'target':
      glyph = (<><circle cx="12" cy="12" r="8" fill="none" {...common} /><circle cx="12" cy="12" r="4.5" fill={accent} {...common} /><circle cx="12" cy="12" r="1.4" fill="currentColor" /></>);
      break;
    case 'sparkle':
      glyph = <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" fill={accent} {...common} />;
      break;
    case 'shop':
      glyph = (<><path d="M4 9l1.5-5h13L20 9z" fill={accent} {...common} /><rect x="5" y="9" width="14" height="11" rx="1.5" fill="none" {...common} /><path d="M10 20v-5h4v5" fill="none" {...common} /></>);
      break;
    case 'train':
      glyph = (<><rect x="5" y="4" width="14" height="13" rx="3" fill={accent} {...common} /><path d="M8 10h8M8 17l-2 3M16 17l2 3" fill="none" {...common} /></>);
      break;
    case 'plane':
      glyph = <path d="M12 3l2 6 6 3.5v2l-6-2v4.5l2.5 1.8v1.2L12 19l-4.5 1v-1.2L10 17v-4.5l-6 2v-2L10 9z" fill={accent} {...common} />;
      break;
    case 'bank':
      glyph = (<><path d="M3 9l9-5 9 5z" fill={accent} {...common} /><path d="M5 10v7M10 10v7M14 10v7M19 10v7M3 19h18" fill="none" {...common} /></>);
      break;
    case 'hotel':
      glyph = (<><rect x="5" y="4" width="14" height="16" rx="2" fill={accent} {...common} /><path d="M9 8h2M13 8h2M9 12h2M13 12h2M10 20v-4h4v4" fill="none" {...common} /></>);
      break;
    case 'clinic':
      glyph = (<><rect x="4" y="4" width="16" height="16" rx="4" fill="#CCFBF1" {...common} /><path d="M12 8v8M8 12h8" fill="none" stroke="#0F766E" strokeWidth="3" strokeLinecap="round" /></>);
      break;
    case 'plate':
      glyph = (<><circle cx="12" cy="12" r="7.5" fill={accent} {...common} /><circle cx="12" cy="12" r="4" fill="none" {...common} /></>);
      break;
    case 'sun':
      glyph = (<><circle cx="12" cy="12" r="4.5" fill={accent} {...common} /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4" fill="none" {...common} /></>);
      break;
    case 'moon':
      glyph = <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" fill={accent} {...common} />;
      break;
    case 'medal':
      glyph = (<><circle cx="12" cy="14" r="5.5" fill={accent} {...common} /><path d="M9 3l3 5.5L15 3" fill="none" {...common} /></>);
      break;
    case 'check':
      glyph = (<><circle cx="12" cy="12" r="8.5" fill={accent} {...common} /><path d="M8.5 12.2l2.4 2.4 4.8-5" fill="none" {...common} /></>);
      break;
    case 'cross':
      glyph = (<><circle cx="12" cy="12" r="8.5" fill="#FECDD3" {...common} /><path d="M9 9l6 6M15 9l-6 6" fill="none" {...common} /></>);
      break;
    case 'chat':
      glyph = <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7A2.5 2.5 0 0 1 17.5 16H10l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 13.5z" fill={accent} {...common} />;
      break;
    case 'smile':
      glyph = (<><circle cx="12" cy="12" r="8.5" fill={accent} {...common} /><circle cx="9.2" cy="10" r="1.1" fill="currentColor" /><circle cx="14.8" cy="10" r="1.1" fill="currentColor" /><path d="M8.5 14c1 1.8 6 1.8 7 0" fill="none" {...common} /></>);
      break;
    case 'calendar':
      glyph = (<><rect x="4" y="6" width="16" height="14" rx="2.5" fill={accent} {...common} /><path d="M8 3.5v4M16 3.5v4M4 10h16" fill="none" {...common} /></>);
      break;
    case 'bookmark':
      glyph = <path d="M6 4h12v16l-6-4-6 4z" fill={accent} {...common} />;
      break;
    case 'bell':
      glyph = (<><path d="M6 16h12l-1.5-2.5V10a4.5 4.5 0 1 0-9 0v3.5z" fill={accent} {...common} /><path d="M10 19a2 2 0 0 0 4 0" fill="none" {...common} /></>);
      break;
    default: {
      // Deterministic custom geometric sticker badge for remaining icon slots
      const seed = name.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
      const r = 4 + (seed % 3);
      glyph = (
        <>
          <rect x="4" y="4" width="16" height="16" rx={seed % 2 === 0 ? 8 : 5} fill={accent} opacity="0.9" {...common} />
          <circle cx="12" cy="12" r={r - 1} fill="#fff" opacity="0.9" {...common} />
          <path d={seed % 3 === 0 ? 'M9 12h6' : seed % 3 === 1 ? 'M12 9v6' : 'M10 10l4 4'} fill="none" {...common} />
        </>
      );
      break;
    }
  }

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
      {glyph}
    </svg>
  );
}
