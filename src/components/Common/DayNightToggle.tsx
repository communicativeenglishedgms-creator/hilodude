import { useAppStore } from '@/src/store/useAppStore';

interface DayNightToggleProps {
  className?: string;
}

/**
 * Animated Sun/Moon sky toggle that smoothly transitions the whole app between Day and Night (~1.5s).
 * Sun sets, moon rises, sky gradient fades, and tiny stars appear at night.
 */
export function DayNightToggle({ className = '' }: DayNightToggleProps) {
  const { theme, toggleTheme } = useAppStore();
  const isNight = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      role="switch"
      aria-checked={isNight}
      aria-label={isNight ? 'Switch to day mode' : 'Switch to night mode'}
      title={isNight ? 'Switch to Day' : 'Switch to Night'}
      className={`relative w-16 h-9 rounded-full overflow-hidden shrink-0 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer transition-[border-color,box-shadow] duration-[1500ms] ease-in-out ${
        isNight
          ? 'border-indigo-400/50 shadow-[0_2px_10px_rgba(79,70,229,0.35)]'
          : 'border-sky-300 shadow-[0_2px_10px_rgba(56,189,248,0.28)]'
      } ${className}`}
    >
      {/* Day sky backdrop */}
      <span
        aria-hidden="true"
        className={`absolute inset-0 bg-gradient-to-b from-sky-400 via-sky-300 to-amber-100 transition-opacity duration-[1500ms] ease-in-out ${
          isNight ? 'opacity-0' : 'opacity-100'
        }`}
      />
      {/* Night sky backdrop */}
      <span
        aria-hidden="true"
        className={`absolute inset-0 bg-gradient-to-b from-[#090E23] via-[#131C42] to-[#233063] transition-opacity duration-[1500ms] ease-in-out ${
          isNight ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Twinkling stars (fade in at night) */}
      <svg
        viewBox="0 0 64 36"
        aria-hidden="true"
        className={`absolute inset-0 w-full h-full pointer-events-none transition-opacity duration-[1500ms] ease-in-out ${
          isNight ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <circle cx="14" cy="9" r="1.1" fill="#FEF9C3" className="daynight-star" />
        <circle cx="24" cy="18" r="0.85" fill="#E0E7FF" className="daynight-star-delay" />
        <circle cx="31" cy="7" r="1.0" fill="#FFFFFF" className="daynight-star" />
        <circle cx="18" cy="26" r="0.9" fill="#FEF08A" className="daynight-star-delay" />
      </svg>

      {/* Fluffy day clouds (drift gently and fade out at night) */}
      <svg
        viewBox="0 0 64 36"
        aria-hidden="true"
        className={`absolute inset-0 w-full h-full pointer-events-none transition-all duration-[1500ms] ease-in-out ${
          isNight ? 'opacity-0 translate-y-3' : 'opacity-90 translate-y-0'
        }`}
      >
        <ellipse cx="44" cy="24" rx="8" ry="4.5" fill="#FFFFFF" />
        <ellipse cx="50" cy="22" rx="6" ry="4" fill="#FFFFFF" />
        <ellipse cx="36" cy="27" rx="5.5" ry="3" fill="#FFFFFF" />
      </svg>

      {/* Rising / setting Sun */}
      <span
        aria-hidden="true"
        className="absolute w-6 h-6 rounded-full bg-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.9)] transition-all duration-[1500ms] ease-in-out"
        style={{
          left: isNight ? '6px' : '6px',
          top: isNight ? '40px' : '5px',
          opacity: isNight ? 0 : 1,
          transform: isNight ? 'scale(0.65)' : 'scale(1)',
        }}
      />

      {/* Rising / setting Moon (crescent via soft mask circle) */}
      <span
        aria-hidden="true"
        className="absolute w-6 h-6 rounded-full bg-amber-50 shadow-[0_0_10px_rgba(224,231,255,0.85)] transition-all duration-[1500ms] ease-in-out overflow-hidden"
        style={{
          right: '6px',
          top: isNight ? '5px' : '40px',
          opacity: isNight ? 1 : 0,
          transform: isNight ? 'scale(1)' : 'scale(0.65)',
        }}
      >
        <span className="absolute -top-0.5 -right-1 w-4 h-4 rounded-full bg-[#151F49]" />
      </span>
    </button>
  );
}
