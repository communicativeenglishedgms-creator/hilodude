interface HilodudeLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  inverted?: boolean;
  className?: string;
}

/**
 * Flat hand-lettered HILO DUDE wordmark — no borders, shadows, italics, or negative tracking.
 */
export function HilodudeLogo({
  size = 'md',
  showTagline = false,
  inverted = false,
  className = '',
}: HilodudeLogoProps) {
  const boxSize =
    size === 'lg' ? 'w-11 h-11' : size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  const wordSize =
    size === 'lg'
      ? 'text-3xl'
      : size === 'sm'
        ? 'text-lg'
        : 'text-xl';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <span
        className={`${boxSize} flex items-center justify-center shrink-0 rounded-[4px] ${
          inverted
            ? 'bg-[#E9A820] text-[#1C1B19]'
            : 'bg-[#D9432F] text-[#F6F0E4]'
        }`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 28 28" fill="none" className="w-[66%] h-[66%]">
          <path d="M6 20V8M14 20V8M6 14h8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <circle cx="20.5" cy="14" r="3" fill="currentColor" />
        </svg>
      </span>
      <div className="leading-none">
        <span
          className={`font-display font-extrabold ${wordSize} block ${
            inverted ? 'text-[#F6F0E4]' : 'text-[#1C1B19] dark:text-[#F6F0E4]'
          }`}
        >
          HILO <span className="text-[#D9432F] dark:text-[#EC6956]">DUDE</span>
        </span>
        {showTagline && (
          <span
            className={`text-xs block mt-1 ${
              inverted ? 'text-[#F6F0E4]' : 'text-[#4A463F] dark:text-[#C9C0AE]'
            }`}
          >
            Plain English speaking practice
          </span>
        )}
      </div>
    </div>
  );
}
