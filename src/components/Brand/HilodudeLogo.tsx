export interface HilodudeLogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'light' | 'dark' | 'icon';
  showTagline?: boolean;
  /** Backwards-compatible alias for variant="dark". */
  inverted?: boolean;
  className?: string;
}

/**
 * Unique HILO DUDE logo:
 * - "HILO" crisp clean geometric uppercase
 * - "DUDE" relaxed hand-drawn playful stroke/tilt
 * - Speech bubble icon shaped like a winking smile (navy, white & teal)
 */
export function HilodudeLogo({
  size = 'md',
  variant,
  showTagline = false,
  inverted = false,
  className = '',
}: HilodudeLogoProps) {
  const resolvedVariant: 'light' | 'dark' | 'icon' = variant ?? (inverted ? 'dark' : 'light');
  const isDark = resolvedVariant === 'dark';
  const iconOnly = resolvedVariant === 'icon';

  const iconSize = size === 'lg' ? 46 : size === 'sm' ? 32 : 38;
  const hiloClass =
    size === 'lg' ? 'text-[30px]' : size === 'sm' ? 'text-[18px]' : 'text-[22px]';
  const dudeClass =
    size === 'lg' ? 'text-[29px]' : size === 'sm' ? 'text-[17px]' : 'text-[21px]';

  const bubbleMark = (
    <svg
      width={iconSize}
      height={iconSize}
      viewBox="0 0 40 40"
      fill="none"
      className="shrink-0"
      aria-hidden="true"
    >
      {/* Rounded speech bubble silhouette shaped with a bottom-left tail */}
      <path
        d="M8 10.5C8 6.9 11.4 4.5 20 4.5C28.6 4.5 34 8.5 34 17.5C34 26.5 27.9 31.5 19.6 31.5C17.1 31.5 14.9 31.1 13.1 30.3L6.8 34.4C6.1 34.8 5.4 34.2 5.7 33.4L7.7 26.8C5.9 24.4 5 21.3 5 17.8C5 14.6 6.2 12.1 8 10.5Z"
        fill={isDark ? '#2DD4BF' : '#0F766E'}
      />
      {/* Left eye: crisp dot */}
      <circle cx="14.5" cy="15.2" r="2.1" fill={isDark ? '#0F172A' : '#FFFFFF'} />
      {/* Right eye: playful wink arc */}
      <path
        d="M22.2 15.6C23.1 13.9 25.9 13.9 26.8 15.6"
        stroke={isDark ? '#0F172A' : '#FFFFFF'}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Warm hand-drawn smile echoing the bubble curve */}
      <path
        d="M12.8 21.2C15.1 25.2 24.4 25.2 27 20.6"
        stroke={isDark ? '#0F172A' : '#FFFFFF'}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );

  if (iconOnly) {
    return (
      <span
        className={`inline-flex items-center justify-center select-none ${className}`}
        role="img"
        aria-label="HILO DUDE"
      >
        {bubbleMark}
      </span>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2 select-none ${className}`}>
      {bubbleMark}
      <div className="leading-none">
        <span className="inline-flex items-baseline gap-1.5 whitespace-nowrap">
          {/* HILO: crisp geometric letters */}
          <span
            className={`font-display font-extrabold tracking-[0.04em] ${hiloClass} ${
              isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A] dark:text-[#F8FAFC]'
            }`}
          >
            HILO
          </span>
          {/* DUDE: relaxed hand-drawn feel */}
          <span
            className={`relative font-bold italic -rotate-2 inline-block origin-bottom-left ${dudeClass} ${
              isDark ? 'text-[#2DD4BF]' : 'text-[#0F766E] dark:text-[#2DD4BF]'
            }`}
            style={{ fontFamily: 'ui-rounded, "Comic Sans MS", "Bricolage Grotesque", sans-serif' }}
          >
            dude
            <svg
              viewBox="0 0 64 8"
              fill="none"
              className="w-full h-[5px] -mt-0.5 block"
              aria-hidden="true"
            >
              <path
                d="M2 5.5C18 1.8 44 2.2 62 5"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </span>
        </span>
        {showTagline && (
          <span
            className={`text-xs block mt-1 ${
              isDark ? 'text-[#CBD5E1]' : 'text-[#475569] dark:text-[#94A3B8]'
            }`}
          >
            Plain English speaking practice
          </span>
        )}
      </div>
    </div>
  );
}
