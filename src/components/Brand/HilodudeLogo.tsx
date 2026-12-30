interface HilodudeLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  inverted?: boolean;
  className?: string;
}

/**
 * Hand-lettered notebook stamp wordmark for HILO DUDE.
 */
export function HilodudeLogo({
  size = 'md',
  showTagline = false,
  inverted = false,
  className = '',
}: HilodudeLogoProps) {
  const boxSize =
    size === 'lg' ? 'w-12 h-12' : size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  const wordSize =
    size === 'lg'
      ? 'text-3xl'
      : size === 'sm'
        ? 'text-[1.05rem]'
        : 'text-xl';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <span
        className={`${boxSize} relative flex items-center justify-center shrink-0 rounded-[5px] border-2 ${
          inverted
            ? 'bg-[#E9A820] text-[#1C1B19] border-[#F6F0E4] shadow-[2px_2px_0_#F6F0E4]'
            : 'bg-[#D9432F] text-[#F6F0E4] border-[#1C1B19] dark:border-[#E5DCC8] shadow-[2px_2px_0_#1C1B19] dark:shadow-[2px_2px_0_#0A0908]'
        } -rotate-3`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 28 28" fill="none" className="w-[68%] h-[68%]">
          <path d="M5 20V8" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M13 20V8" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M5 14h8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <path
            d="M17.5 11.5c1.5-2.5 5.5-2.5 5.5 1.5s-4 5.5-5.5 7"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <div className="leading-none">
        <span
          className={`font-display font-extrabold ${wordSize} tracking-[-0.04em] block ${
            inverted ? 'text-[#F6F0E4]' : 'text-[#1C1B19] dark:text-[#F2EBDC]'
          }`}
        >
          HILO <span className="italic font-bold text-[#D9432F] dark:text-[#EC6956]">DUDE</span>
        </span>
        {showTagline && (
          <span
            className={`font-mono-num text-[11px] font-medium block mt-1 ${
              inverted ? 'text-[#F6F0E4]/80' : 'text-[#4E4A42] dark:text-[#C4BBA8]'
            }`}
          >
            English practice notebook
          </span>
        )}
      </div>
    </div>
  );
}
