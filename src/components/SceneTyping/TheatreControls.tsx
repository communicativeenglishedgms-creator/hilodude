// Flat vector theatre controls and audience silhouettes (zero glow, zero gradients, >=44px touch targets)

export function FilmReelIcon({
  spinning = false,
  rewinding = false,
  paused = false,
  className = 'w-6 h-6',
}: {
  spinning?: boolean;
  rewinding?: boolean;
  paused?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={`${className} shrink-0 ${spinning ? 'cinema-reel-spin' : ''} ${rewinding ? 'cinema-reel-rewind' : ''}`}
    >
      <circle cx="16" cy="16" r="13" fill="#1E1815" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="16" cy="8.5" r="2.6" fill="currentColor" />
      <circle cx="23.5" cy="16" r="2.6" fill="currentColor" />
      <circle cx="16" cy="23.5" r="2.6" fill="currentColor" />
      <circle cx="8.5" cy="16" r="2.6" fill="currentColor" />
      <circle cx="16" cy="16" r="5" fill="#1E1815" stroke="currentColor" strokeWidth="1.5" />
      {paused ? (
        <>
          <rect x="13.5" y="13.5" width="1.9" height="5" fill="currentColor" />
          <rect x="16.6" y="13.5" width="1.9" height="5" fill="currentColor" />
        </>
      ) : (
        <polygon points="14.5,13 19.5,16 14.5,19" fill="currentColor" />
      )}
    </svg>
  );
}

export function SpeedAnimalIcon({ slow, walkKey }: { slow: boolean; walkKey: number }) {
  return (
    <span className="relative inline-flex items-center justify-center w-8 h-6 overflow-hidden shrink-0" aria-hidden="true">
      <svg
        key={`${slow ? 't' : 'r'}-${walkKey}`}
        viewBox="0 0 32 24"
        className={`w-7 h-5 ${walkKey > 0 ? 'cinema-speed-walk' : ''}`}
      >
        {slow ? (
          /* Turtle silhouette */
          <g fill="currentColor">
            <path d="M6 15 C6 9 11 6 16 6 C21 6 25 9 25 15 Z" />
            <circle cx="27.5" cy="13.5" r="2.3" />
            <rect x="8" y="15" width="3.5" height="4" rx="1" />
            <rect x="19" y="15" width="3.5" height="4" rx="1" />
            <path d="M6 14 L3 15.5 L6 16 Z" />
          </g>
        ) : (
          /* Rabbit silhouette */
          <g fill="currentColor">
            <ellipse cx="14" cy="15" rx="7" ry="4.8" />
            <circle cx="22.5" cy="11.5" r="3.4" />
            <ellipse cx="21" cy="6" rx="1.5" ry="4" transform="rotate(-12 21 6)" />
            <ellipse cx="24" cy="6.2" rx="1.4" ry="3.8" transform="rotate(10 24 6.2)" />
            <circle cx="6.2" cy="14.5" r="2" />
            <rect x="11" y="18.2" width="6" height="2.4" rx="1" />
            <rect x="19.5" y="17.5" width="3" height="2.8" rx="1" />
          </g>
        )}
      </svg>
    </span>
  );
}

export function ProjectorLampIcon({ flickerKey }: { flickerKey: number }) {
  return (
    <svg
      key={flickerKey}
      viewBox="0 0 32 28"
      aria-hidden="true"
      className={`w-6 h-5 shrink-0 ${flickerKey > 0 ? 'cinema-lamp-flicker' : ''}`}
    >
      {/* Lamp housing */}
      <rect x="3" y="8" width="12" height="12" rx="2" fill="currentColor" />
      <polygon points="15,10 20,8 20,20 15,18" fill="currentColor" />
      {/* Light beam triangles */}
      <polygon
        points="20,9 30,4 30,24 20,19"
        fill="#F2DFB6"
        className={flickerKey > 0 ? 'opacity-90' : 'opacity-45'}
      />
      <circle cx="9" cy="14" r="2.2" fill="#18120F" />
    </svg>
  );
}

export function ClapperboardIcon({ snapping }: { snapping: boolean }) {
  return (
    <svg viewBox="0 0 28 24" aria-hidden="true" className="w-5 h-4 shrink-0 overflow-visible">
      <g className={snapping ? 'cinema-clapper-snap' : ''} style={{ transformOrigin: '3px 9px' }}>
        <rect x="2" y="3" width="24" height="5" rx="1" fill="currentColor" />
        <polygon points="6,3 10,3 8,8 4,8" fill="#18120F" />
        <polygon points="14,3 18,3 16,8 12,8" fill="#18120F" />
        <polygon points="22,3 25,3 23,8 20,8" fill="#18120F" />
      </g>
      <rect x="2" y="9" width="24" height="13" rx="1.5" fill="currentColor" />
      <rect x="5" y="13" width="12" height="1.8" fill="#18120F" />
      <rect x="5" y="17" width="8" height="1.8" fill="#18120F" />
    </svg>
  );
}

const AUDIENCE_SEATS = [
  { x: 42, scale: 0.94, headR: 10 },
  { x: 108, scale: 1.0, headR: 10.5 },
  { x: 176, scale: 0.92, headR: 9.8 },
  { x: 244, scale: 1.02, headR: 10.5 },
  { x: 312, scale: 0.95, headR: 10 },
  { x: 382, scale: 0.98, headR: 10.2 },
  { x: 452, scale: 0.92, headR: 9.6 },
  { x: 522, scale: 1.03, headR: 10.6 },
  { x: 592, scale: 0.95, headR: 10 },
  { x: 662, scale: 1.0, headR: 10.4 },
  { x: 730, scale: 0.94, headR: 9.8 },
  { x: 798, scale: 0.98, headR: 10.2 },
];

export function AudienceSilhouettes({ applauding }: { applauding: boolean }) {
  return (
    <div
      className="relative w-full h-11 sm:h-14 overflow-hidden pointer-events-none select-none shrink-0"
      aria-hidden="true"
    >
      <svg viewBox="0 0 840 64" preserveAspectRatio="xMidYMax slice" className="w-full h-full block">
        {/* Back seat row base */}
        <rect x="0" y="48" width="840" height="16" fill="#0B090A" />
        {AUDIENCE_SEATS.map((seat, idx) => {
          const delayMs = (idx % 5) * 65;
          return (
            <g
              key={idx}
              transform={`translate(${seat.x}, 0)`}
              className={applauding ? 'cinema-audience-stand' : ''}
              style={applauding ? { animationDelay: `${delayMs}ms` } : undefined}
            >
              {/* Seat back */}
              <rect x="-20" y="34" width="40" height="28" rx="4" fill="#171113" />
              {/* Person torso */}
              <path
                d={`M -${14 * seat.scale} 58 C -${14 * seat.scale} 34, ${14 * seat.scale} 34, ${14 * seat.scale} 58 Z`}
                fill="#0D0B0D"
              />
              {/* Head */}
              <circle cx="0" cy={26 + (1 - seat.scale) * 8} r={seat.headR} fill="#0D0B0D" />
              {/* Clapping raised arms (visible when standing & applauding) */}
              {applauding && (
                <g
                  className="cinema-audience-clap"
                  style={{ animationDelay: `${(idx % 3) * 80}ms`, transformOrigin: '0px 30px' }}
                >
                  <path d="M -11 36 L -15 18 L -7 12" fill="none" stroke="#1E181B" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M 11 36 L 15 18 L 7 12" fill="none" stroke="#1E181B" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="-5" cy="11" r="2.6" fill="#292125" />
                  <circle cx="5" cy="11" r="2.6" fill="#292125" />
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
