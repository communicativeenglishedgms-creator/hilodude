import type { KeyboardEvent } from 'react';

export type BuildingRoomId =
  | 'interview'
  | 'learn'
  | 'talk'
  | 'cinema'
  | 'tamil'
  | 'progress'
  | 'word';

interface StudyBuildingMapProps {
  completedLessons?: number;
  totalLessons?: number;
  reportsCount?: number;
  onSelectRoom: (room: BuildingRoomId) => void;
}

/**
 * Architectural cutaway of the HILO DUDE study building at golden hour.
 * Flat SVG + CSS transforms only (no glow, blur, mascots, or heavy assets).
 * Every room is keyboard accessible and paired with labelled controls below.
 */
export function StudyBuildingMap({
  completedLessons = 0,
  totalLessons = 24,
  reportsCount = 0,
  onSelectRoom,
}: StudyBuildingMapProps) {
  const safeTotal = Math.max(1, totalLessons);
  const fillRatio = Math.min(1, Math.max(0, completedLessons / safeTotal));
  const filledBooks = Math.round(fillRatio * 12);

  const handleKey = (room: BuildingRoomId) => (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelectRoom(room);
    }
  };

  return (
    <div className="w-full rounded-[6px] overflow-hidden border border-[var(--hd-rule)] bg-[#F2DFB6] dark:bg-[#23201B]">
      <svg
        viewBox="0 0 800 420"
        className="w-full h-auto block select-none"
        role="img"
        aria-label="Cutaway map of the study building showing Interview Room, Learning Library, Real-Life Talk street, Cinema Screening Room, Tamil Study Room, Progress Office, and Word of the Day calendar."
      >
        {/* Golden-hour flat sky bands (no gradients with glow/blur) */}
        <rect x="0" y="0" width="800" height="420" fill="#EBD3A3" />
        <rect x="0" y="0" width="800" height="120" fill="#E4C488" />
        <circle cx="702" cy="76" r="34" fill="#F8E7BE" />
        <rect x="0" y="376" width="800" height="44" fill="#C9B28B" />
        <rect x="0" y="376" width="800" height="6" fill="#16243E" />

        {/* Distant roofline silhouette */}
        <path d="M0 376 L0 318 L46 318 L46 376 Z M748 376 L748 304 L800 304 L800 376 Z" fill="#D4B584" />

        {/* Building outer shell */}
        <polygon points="62,92 400,26 738,92 738,108 62,108" fill="#16243E" />
        <rect x="74" y="108" width="652" height="268" fill="#FFFBF3" stroke="#16243E" strokeWidth="4" />

        {/* Rooftop Word Calendar gable plaque */}
        <g
          role="button"
          tabIndex={0}
          aria-label="Open Word of the Day calendar"
          onClick={() => onSelectRoom('word')}
          onKeyDown={handleKey('word')}
          className="cursor-pointer transition-opacity duration-150 hover:opacity-85 focus:outline-none"
        >
          <rect x="334" y="54" width="132" height="48" rx="4" fill="#FFFBF3" stroke="#16243E" strokeWidth="3" />
          <rect x="334" y="54" width="132" height="16" fill="#C83A28" />
          <text x="400" y="66" textAnchor="middle" fill="#FFFBF3" fontSize="9" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            WORD OF THE DAY
          </text>
          <text x="400" y="88" textAnchor="middle" fill="#16243E" fontSize="13" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
            Daily Calendar
          </text>
        </g>

        {/* FLOOR DIVIDER */}
        <rect x="74" y="252" width="652" height="8" fill="#16243E" />

        {/* 1. INTERVIEW ROOM — Largest centerpiece room (upper left + center) */}
        <g
          role="button"
          tabIndex={0}
          aria-label="Open Interview Room"
          onClick={() => onSelectRoom('interview')}
          onKeyDown={handleKey('interview')}
          className="cursor-pointer transition-opacity duration-150 hover:opacity-90 focus:outline-none"
        >
          <rect x="80" y="114" width="382" height="138" fill="#F8EED8" />
          {/* Tall window & flat golden-hour sun shaft */}
          <rect x="116" y="130" width="84" height="88" fill="#F6D99C" stroke="#16243E" strokeWidth="2.5" />
          <line x1="158" y1="130" x2="158" y2="218" stroke="#16243E" strokeWidth="2" />
          <line x1="116" y1="174" x2="200" y2="174" stroke="#16243E" strokeWidth="2" />
          <polygon points="116,218 200,218 320,252 178,252" fill="#EBD095" opacity="0.7" />

          {/* Calm wooden interview desk */}
          <rect x="218" y="206" width="152" height="10" fill="#8E5A33" stroke="#16243E" strokeWidth="2" />
          <rect x="232" y="216" width="10" height="36" fill="#6F4425" />
          <rect x="346" y="216" width="10" height="36" fill="#6F4425" />

          {/* Seated calm listener silhouette (left) */}
          <circle cx="242" cy="170" r="11" fill="#16243E" />
          <path d="M225 206 C225 186 259 186 259 206 Z" fill="#16243E" />
          {/* Seated speaker silhouette (right) */}
          <circle cx="348" cy="172" r="11" fill="#1D4ED8" />
          <path d="M331 206 C331 188 365 188 365 206 Z" fill="#1D4ED8" />
          {/* Table microphone */}
          <rect x="292" y="186" width="6" height="14" rx="3" fill="#16243E" />
          <rect x="294" y="200" width="2" height="6" fill="#16243E" />
          <rect x="286" y="204" width="18" height="3" fill="#16243E" />

          {/* Room label band */}
          <rect x="92" y="122" width="144" height="22" rx="3" fill="#1D4ED8" />
          <text x="102" y="137" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
            1. Interview Room
          </text>
          <text x="382" y="137" fill="#16243E" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            PRIMARY
          </text>
          <rect x="462" y="114" width="6" height="138" fill="#16243E" />
        </g>

        {/* 2. LEARNING LIBRARY — Bookshelf that fills with real progress (upper center-right) */}
        <g
          role="button"
          tabIndex={0}
          aria-label={`Open Learning Library (${completedLessons} of ${totalLessons} lessons done)`}
          onClick={() => onSelectRoom('learn')}
          onKeyDown={handleKey('learn')}
          className="cursor-pointer transition-opacity duration-150 hover:opacity-90 focus:outline-none"
        >
          <rect x="468" y="114" width="150" height="138" fill="#F2E6CE" />
          {/* Bookshelf frame */}
          <rect x="488" y="152" width="110" height="86" fill="#FFFBF3" stroke="#16243E" strokeWidth="2.5" />
          <line x1="488" y1="194" x2="598" y2="194" stroke="#16243E" strokeWidth="2.5" />
          {/* 12 book slots showing completed ratio */}
          {Array.from({ length: 12 }).map((_, i) => {
            const row = i < 6 ? 0 : 1;
            const col = i % 6;
            const filled = i < filledBooks;
            const bx = 496 + col * 16;
            const by = row === 0 ? 161 : 203;
            const bh = row === 0 ? 31 : 33;
            const palette = ['#1D4ED8', '#C83A28', '#16243E', '#B87A19', '#2F6B4F', '#3D6A99'];
            return (
              <rect
                key={i}
                x={bx}
                y={by}
                width="12"
                height={bh}
                rx="1"
                fill={filled ? palette[i % palette.length] : '#E6DCC8'}
                stroke="#16243E"
                strokeWidth="1"
              />
            );
          })}
          <rect x="476" y="122" width="134" height="22" rx="3" fill="#16243E" />
          <text x="486" y="137" fill="#FFFBF3" fontSize="11" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
            2. Learning Library
          </text>
          <rect x="618" y="114" width="6" height="138" fill="#16243E" />
        </g>

        {/* 3. PROGRESS OFFICE — Skill bars reflecting real saved reports (upper far right) */}
        <g
          role="button"
          tabIndex={0}
          aria-label="Open Progress Office"
          onClick={() => onSelectRoom('progress')}
          onKeyDown={handleKey('progress')}
          className="cursor-pointer transition-opacity duration-150 hover:opacity-90 focus:outline-none"
        >
          <rect x="624" y="114" width="96" height="138" fill="#EFE4CC" />
          {/* Chart board */}
          <rect x="636" y="156" width="72" height="60" rx="2" fill="#FFFBF3" stroke="#16243E" strokeWidth="2" />
          <line x1="646" y1="204" x2="698" y2="204" stroke="#16243E" strokeWidth="1.5" />
          <rect x="649" y={reportsCount > 0 ? 190 : 200} width="10" height={reportsCount > 0 ? 14 : 4} fill="#1D4ED8" />
          <rect x="666" y={reportsCount > 1 ? 178 : 200} width="10" height={reportsCount > 1 ? 26 : 4} fill="#B87A19" />
          <rect x="683" y={reportsCount > 2 ? 168 : 200} width="10" height={reportsCount > 2 ? 36 : 4} fill="#2F6B4F" />
          <text x="672" y="238" textAnchor="middle" fill="#16243E" fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {reportsCount} {reportsCount === 1 ? 'report' : 'reports'}
          </text>
          <rect x="632" y="122" width="80" height="22" rx="3" fill="#16243E" />
          <text x="672" y="137" textAnchor="middle" fill="#FFFBF3" fontSize="10.5" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
            Progress
          </text>
        </g>

        {/* 4. REAL-LIFE STREET — Ground floor left arcade */}
        <g
          role="button"
          tabIndex={0}
          aria-label="Open Real-Life Talk"
          onClick={() => onSelectRoom('talk')}
          onKeyDown={handleKey('talk')}
          className="cursor-pointer transition-opacity duration-150 hover:opacity-90 focus:outline-none"
        >
          <rect x="80" y="260" width="214" height="110" fill="#F6EBDA" />
          {/* Striped awning */}
          <path d="M98 294 L276 294 L268 310 L106 310 Z" fill="#C83A28" stroke="#16243E" strokeWidth="2" />
          {/* Doorway arch & counter */}
          <rect x="118" y="310" width="52" height="60" fill="#16243E" />
          <rect x="192" y="328" width="66" height="42" fill="#8E5A33" stroke="#16243E" strokeWidth="2" />
          {/* Two speakers */}
          <circle cx="152" cy="336" r="8" fill="#FFFBF3" />
          <path d="M140 370 C140 350 164 350 164 370 Z" fill="#FFFBF3" />
          <circle cx="224" cy="316" r="8" fill="#1D4ED8" />
          <rect x="88" y="267" width="134" height="21" rx="3" fill="#16243E" />
          <text x="97" y="281" fill="#FFFBF3" fontSize="10.5" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
            3. Real-Life Talk
          </text>
          <rect x="294" y="260" width="6" height="110" fill="#16243E" />
        </g>

        {/* 5. CINEMA SCREENING ROOM — Ground floor center */}
        <g
          role="button"
          tabIndex={0}
          aria-label="Open Cinema practice"
          onClick={() => onSelectRoom('cinema')}
          onKeyDown={handleKey('cinema')}
          className="cursor-pointer transition-opacity duration-150 hover:opacity-90 focus:outline-none"
        >
          <rect x="300" y="260" width="218" height="110" fill="#23314A" />
          {/* Screen frame */}
          <rect x="328" y="295" width="162" height="58" rx="2" fill="#F2DFB6" stroke="#D9931E" strokeWidth="3" />
          {/* Subtitle phrase bar inside screen */}
          <rect x="348" y="334" width="122" height="10" rx="2" fill="#16243E" />
          {/* Two subtle chairs */}
          <rect x="334" y="356" width="28" height="14" rx="2" fill="#C83A28" />
          <rect x="374" y="356" width="28" height="14" rx="2" fill="#C83A28" />
          <rect x="414" y="356" width="28" height="14" rx="2" fill="#C83A28" />
          <rect x="454" y="356" width="28" height="14" rx="2" fill="#C83A28" />
          <rect x="310" y="267" width="110" height="21" rx="3" fill="#D9931E" />
          <text x="320" y="281" fill="#16243E" fontSize="10.5" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
            4. Cinema Room
          </text>
          <rect x="518" y="260" width="6" height="110" fill="#16243E" />
        </g>

        {/* 6. TAMIL STUDY ROOM — Ground floor right */}
        <g
          role="button"
          tabIndex={0}
          aria-label="Open Tamil Study Room"
          onClick={() => onSelectRoom('tamil')}
          onKeyDown={handleKey('tamil')}
          className="cursor-pointer transition-opacity duration-150 hover:opacity-90 focus:outline-none"
        >
          <rect x="524" y="260" width="196" height="110" fill="#F4EAD5" />
          {/* Sentence block rearranging visual */}
          <rect x="546" y="308" width="44" height="22" rx="3" fill="#1D4ED8" />
          <text x="568" y="323" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            S
          </text>
          <rect x="598" y="308" width="44" height="22" rx="3" fill="#D9931E" />
          <text x="620" y="323" textAnchor="middle" fill="#16243E" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            O
          </text>
          <rect x="650" y="308" width="44" height="22" rx="3" fill="#C83A28" />
          <text x="672" y="323" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            V
          </text>
          <text x="622" y="352" textAnchor="middle" fill="#16243E" fontSize="11" fontWeight="700" fontFamily="Noto Sans Tamil, sans-serif">
            தமிழ் → English
          </text>
          <rect x="534" y="267" width="118" height="21" rx="3" fill="#16243E" />
          <text x="544" y="281" fill="#FFFBF3" fontSize="10.5" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
            5. Tamil Room
          </text>
        </g>

        {/* Ground label strip */}
        <text x="400" y="402" textAnchor="middle" fill="#16243E" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
          A DAY OF SPEAKING — CHOOSE ANY ROOM TO BEGIN
        </text>
      </svg>
    </div>
  );
}
