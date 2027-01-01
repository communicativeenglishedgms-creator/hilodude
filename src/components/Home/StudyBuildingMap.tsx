import type { KeyboardEvent } from 'react';
import { ArrowRight } from 'lucide-react';

export type BuildingRoomId =
  | 'interview'
  | 'learn'
  | 'talk'
  | 'cinema'
  | 'tamil'
  | 'progress'
  | 'word';

export interface StudyBuildingMapProps {
  completedLessons?: number;
  totalLessons?: number;
  /** Actual saved report scores (oldest → newest, 0–100). Empty array shows honest empty state. */
  reportScores?: number[];
  /** Today's real word from illustratedWordBank (or null while loading). */
  todayWord?: string | null;
  /** Formatted short date for the calendar header, e.g. "Dec 31". */
  todayDateLabel?: string;
  onSelectRoom: (room: BuildingRoomId) => void;
}

/**
 * Rich flat-vector architectural cutaway of the HILO DUDE study building at golden hour.
 * - Original SVG artwork created specifically for HILO DUDE (zero external images or mascots).
 * - Desktop / tablet (>= 768px): full architectural cutaway with roof, walls, floors, doors,
 *   central staircase, trees, sky, realistic adult figures, and hover/focus micro-actions.
 * - Phones (< 768px): stacked large accessible room cards with dedicated SVG vignettes.
 * - Animations use strictly transform & opacity, paused in Lite mode & prefers-reduced-motion.
 */
export function StudyBuildingMap({
  completedLessons = 0,
  totalLessons = 24,
  reportScores = [],
  todayWord,
  todayDateLabel,
  onSelectRoom,
}: StudyBuildingMapProps) {
  const safeTotal = Math.max(1, totalLessons);
  const fillRatio = Math.min(1, Math.max(0, completedLessons / safeTotal));
  const filledBooks = Math.round(fillRatio * 14);
  const hasReports = reportScores.length > 0;
  const chartBars = reportScores.slice(-5);

  const dateBadge = todayDateLabel || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const calendarWord = todayWord ? todayWord.charAt(0).toUpperCase() + todayWord.slice(1) : 'Daily word';

  const handleKey = (room: BuildingRoomId) => (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelectRoom(room);
    }
  };

  // Phone card metadata (rendered below md breakpoint so rooms stay large and readable at 360px)
  const phoneRooms: Array<{
    id: BuildingRoomId;
    title: string;
    detail: string;
    featured?: boolean;
    accent: string;
  }> = [
    {
      id: 'interview',
      title: 'Interview Room',
      detail: 'Speak across a calm desk with a listening interviewer, mic, resume, and feedback.',
      featured: true,
      accent: '#1D4ED8',
    },
    {
      id: 'learn',
      title: 'Learning Library',
      detail: `${completedLessons} of ${safeTotal} lessons on your shelf. Study grammar rules and review.`,
      accent: '#16243E',
    },
    {
      id: 'talk',
      title: 'Real-Life Talk',
      detail: 'Everyday conversations at shops, bus stops, offices, and clinics.',
      accent: '#C83A28',
    },
    {
      id: 'cinema',
      title: 'Cinema Room',
      detail: 'Watch dialogue clips with subtitles, line repeat, and slow playback.',
      accent: '#B87A19',
    },
    {
      id: 'tamil',
      title: 'Tamil Room',
      detail: 'See how Tamil sentence pieces rearrange naturally into English.',
      accent: '#2F6B4F',
    },
    {
      id: 'progress',
      title: 'Progress',
      detail: hasReports
        ? `${reportScores.length} saved ${reportScores.length === 1 ? 'report' : 'reports'} plotted on your skill wall.`
        : 'Your real wall chart begins after your first interview.',
      accent: '#16243E',
    },
    {
      id: 'word',
      title: 'Word of the Day',
      detail: `${dateBadge}: ${calendarWord} — tap to read meaning, Tamil, and example.`,
      accent: '#C83A28',
    },
  ];

  return (
    <div className="w-full">
      {/* ===== TABLET & DESKTOP (>= 768px): FULL CUTAWAY ARCHITECTURAL BUILDING ===== */}
      <div className="hidden md:block w-full rounded-[6px] overflow-hidden border border-[var(--hd-rule)] bg-[#F2DFB6]">
        <svg
          viewBox="0 0 920 560"
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Architectural cutaway of the HILO DUDE study building at golden hour with seven clickable rooms: Word of the Day calendar, Interview Room, Learning Library, Progress Office, Real-Life Talk street arcade, Cinema Screening Room, and Tamil Room."
        >
          <defs>
            {/* Soft golden-hour sky & lighting linear gradients (zero blur/glow filters) */}
            <linearGradient id="sb-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#DEC290" />
              <stop offset="52%" stopColor="#F0D8AC" />
              <stop offset="100%" stopColor="#F8E7C6" />
            </linearGradient>
            <linearGradient id="sb-sun-shaft" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FCE7A7" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#FCE7A7" stopOpacity="0.06" />
            </linearGradient>
            <linearGradient id="sb-wall-warm" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FBF3E2" />
              <stop offset="100%" stopColor="#EFE1C5" />
            </linearGradient>
            <linearGradient id="sb-wall-lib" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F5E9D2" />
              <stop offset="100%" stopColor="#E6D5B6" />
            </linearGradient>
            <linearGradient id="sb-wall-cinema" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1D2B47" />
              <stop offset="100%" stopColor="#141F35" />
            </linearGradient>
            <linearGradient id="sb-roof-slate" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2A3E63" />
              <stop offset="100%" stopColor="#16243E" />
            </linearGradient>
            <linearGradient id="sb-wood" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#9A673D" />
              <stop offset="100%" stopColor="#6D4424" />
            </linearGradient>
            <linearGradient id="sb-proj-beam" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FDEAB0" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#FDEAB0" stopOpacity="0.08" />
            </linearGradient>
            <linearGradient id="sb-ground" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C8B088" />
              <stop offset="100%" stopColor="#A9906A" />
            </linearGradient>
          </defs>

          {/* ===== SKY, SUN, CLOUDS, HILLS & TREES ===== */}
          <rect x="0" y="0" width="920" height="560" fill="url(#sb-sky)" />
          {/* Warm low sun */}
          <circle cx="808" cy="112" r="54" fill="#FBE5B0" opacity="0.5" />
          <circle cx="808" cy="112" r="36" fill="#FFF3CF" />

          {/* Calm flat clouds */}
          <path d="M90 104 Q110 86 136 92 Q152 78 178 90 Q198 90 202 104 Z" fill="#FFF7E4" opacity="0.72" />
          <path d="M620 82 Q642 66 666 74 Q686 64 708 76 Q724 76 728 86 Z" fill="#FFF7E4" opacity="0.65" />

          {/* Distant rolling hills */}
          <path d="M0 440 Q140 350 310 410 Q520 340 720 400 Q820 365 920 398 L920 510 L0 510 Z" fill="#D5B889" opacity="0.75" />
          <path d="M0 470 Q170 420 390 462 Q640 415 920 458 L920 520 L0 520 Z" fill="#C4A678" opacity="0.85" />

          {/* Flanking garden trees behind building edges */}
          <g aria-hidden="true">
            {/* Left tree */}
            <rect x="34" y="396" width="12" height="114" fill="#6E4424" />
            <ellipse cx="40" cy="364" rx="44" ry="52" fill="#3C6848" />
            <ellipse cx="52" cy="352" rx="30" ry="38" fill="#4E7E58" />
            <ellipse cx="26" cy="382" rx="28" ry="26" fill="#32563C" />
            {/* Right tree */}
            <rect x="872" y="388" width="13" height="122" fill="#6E4424" />
            <ellipse cx="878" cy="354" rx="48" ry="58" fill="#355B40" />
            <ellipse cx="864" cy="342" rx="34" ry="42" fill="#4B7B54" />
            <ellipse cx="892" cy="378" rx="26" ry="24" fill="#2B4B34" />
            {/* Low shrubs */}
            <ellipse cx="56" cy="508" rx="30" ry="15" fill="#446F4E" />
            <ellipse cx="864" cy="508" rx="32" ry="16" fill="#3C6646" />
          </g>

          {/* Ground courtyard & pavement */}
          <rect x="0" y="508" width="920" height="52" fill="url(#sb-ground)" />
          <rect x="0" y="508" width="920" height="5" fill="#16243E" />
          {/* Subtle stone pavers */}
          <g opacity="0.35" stroke="#6E5739" strokeWidth="1.5">
            <line x1="120" y1="534" x2="210" y2="534" />
            <line x1="310" y1="524" x2="430" y2="524" />
            <line x1="510" y1="538" x2="640" y2="538" />
            <line x1="720" y1="526" x2="820" y2="526" />
          </g>

          {/* Building soft drop grounding strip */}
          <rect x="74" y="513" width="772" height="10" fill="#7D6444" opacity="0.45" />

          {/* ===== ROOF, CHIMNEY, CORNICE & EXTERIOR SHELL ===== */}
          {/* Brick chimney */}
          <rect x="196" y="42" width="34" height="68" fill="#9E4A36" stroke="#16243E" strokeWidth="2.5" />
          <rect x="190" y="38" width="46" height="9" rx="2" fill="#16243E" />
          {/* Main pitched roof */}
          <polygon points="56,144 176,58 744,58 864,144" fill="url(#sb-roof-slate)" stroke="#16243E" strokeWidth="3.5" strokeLinejoin="round" />
          {/* Roof tile courses */}
          <g stroke="#39527D" strokeWidth="1.4" opacity="0.65">
            <line x1="140" y1="84" x2="780" y2="84" />
            <line x1="108" y1="106" x2="812" y2="106" />
            <line x1="78" y1="128" x2="842" y2="128" />
          </g>
          {/* Roof cornice fascia */}
          <rect x="66" y="140" width="788" height="14" rx="2" fill="#FFFBF3" stroke="#16243E" strokeWidth="3" />
          {/* Left & right thick exterior masonry walls + foundation */}
          <rect x="76" y="154" width="768" height="354" fill="#FFFBF3" stroke="#16243E" strokeWidth="4" />
          <rect x="76" y="498" width="768" height="10" fill="#C9BA9E" />
          {/* Floor slab between upper & ground floors */}
          <rect x="76" y="328" width="768" height="12" fill="#8A5A35" stroke="#16243E" strokeWidth="2.5" />

          {/* ===== ROOFTOP DORMER: WORD OF THE DAY CALENDAR ===== */}
          <g
            role="button"
            tabIndex={0}
            aria-label={`Open Word of the Day: ${calendarWord}`}
            onClick={() => onSelectRoom('word')}
            onKeyDown={handleKey('word')}
            className="sb-room"
          >
            {/* Dormer gable roof */}
            <polygon points="374,80 460,24 546,80" fill="#2A3E63" stroke="#16243E" strokeWidth="3" strokeLinejoin="round" />
            <rect x="392" y="76" width="136" height="68" rx="3" fill="#FFFBF3" stroke="#16243E" strokeWidth="3" className="sb-room-frame" />
            {/* Warm highlight overlay on hover */}
            <rect x="394" y="78" width="132" height="64" rx="2" fill="#FDE7A8" opacity="0.35" className="sb-warm-light" />
            {/* Hanging wall calendar leaf (tilts gently on hover/focus) */}
            <g className="sb-act-leaf">
              <rect x="404" y="84" width="112" height="52" rx="3" fill="#FFFFFF" stroke="#16243E" strokeWidth="2" />
              <rect x="404" y="84" width="112" height="17" fill="#C83A28" />
              {/* Binding rings */}
              <circle cx="424" cy="84" r="3.5" fill="#16243E" />
              <circle cx="496" cy="84" r="3.5" fill="#16243E" />
              <text x="460" y="96" textAnchor="middle" fill="#FFFBF3" fontSize="8.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                WORD OF THE DAY · {dateBadge.toUpperCase()}
              </text>
              <text x="460" y="122" textAnchor="middle" fill="#16243E" fontSize="14.5" fontWeight="800" fontFamily="Bricolage Grotesque, sans-serif">
                {calendarWord}
              </text>
            </g>
          </g>

          {/* ===== UPPER FLOOR ===== */}

          {/* 1. INTERVIEW ROOM (LARGEST ROOM: x=80..456, w=376) */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Open Interview Room"
            onClick={() => onSelectRoom('interview')}
            onKeyDown={handleKey('interview')}
            className="sb-room"
          >
            <rect x="80" y="156" width="376" height="172" fill="url(#sb-wall-warm)" className="sb-room-frame" />
            {/* Baseboard & wainscoting trim */}
            <rect x="80" y="294" width="376" height="34" fill="#E3D2B2" />
            <line x1="80" y1="294" x2="456" y2="294" stroke="#BFA984" strokeWidth="2" />

            {/* Tall golden-hour arched-top window + curtains */}
            <path d="M110 264 L110 202 Q110 176 148 176 Q186 176 186 202 L186 264 Z" fill="#FBE6B2" stroke="#16243E" strokeWidth="2.5" />
            <line x1="148" y1="176" x2="148" y2="264" stroke="#16243E" strokeWidth="2" />
            <line x1="110" y1="224" x2="186" y2="224" stroke="#16243E" strokeWidth="2" />
            {/* Soft golden window shaft */}
            <polygon points="112,264 184,264 344,328 192,328" fill="url(#sb-sun-shaft)" />
            {/* Subtle warm room light overlay on hover */}
            <rect x="82" y="158" width="372" height="168" fill="#FFE8A3" opacity="0.22" className="sb-warm-light" />

            {/* Framed certificate on right wall */}
            <rect x="378" y="176" width="52" height="40" rx="2" fill="#FFFBF3" stroke="#16243E" strokeWidth="2" />
            <rect x="386" y="184" width="36" height="24" fill="#E9DEC8" />
            <line x1="392" y1="193" x2="416" y2="193" stroke="#16243E" strokeWidth="1.5" />
            <line x1="394" y1="199" x2="414" y2="199" stroke="#C83A28" strokeWidth="1.5" />

            {/* Interior panelled door (far left shadow edge) */}
            <rect x="86" y="218" width="16" height="110" fill="#B68B5F" stroke="#16243E" strokeWidth="1.5" />

            {/* Potted corner fern */}
            <polygon points="418,328 438,328 434,306 422,306" fill="#B05B3B" stroke="#16243E" strokeWidth="1.5" />
            <path d="M428 306 Q418 286 410 294 Q422 298 428 306 Z" fill="#3B6B4A" />
            <path d="M428 306 Q426 276 436 278 Q434 294 428 306 Z" fill="#4D805A" />
            <path d="M428 306 Q442 292 446 300 Q436 304 428 306 Z" fill="#2F573C" />

            {/* Chairs behind interviewer & candidate */}
            <rect x="196" y="252" width="34" height="52" rx="4" fill="#2A3E63" stroke="#16243E" strokeWidth="1.5" />
            <rect x="328" y="252" width="34" height="52" rx="4" fill="#2A3E63" stroke="#16243E" strokeWidth="1.5" />

            {/* REALISTIC INTERVIEWER (left, seated calm, navy blazer + tie) */}
            <g className="sb-act-nod">
              {/* Legs / trousers */}
              <path d="M210 282 L244 282 L244 328 L230 328 L230 294 L210 294 Z" fill="#1C2A44" />
              {/* Blazer torso */}
              <path d="M198 284 L198 242 Q198 228 214 226 L228 226 Q238 228 240 242 L242 284 Z" fill="#16243E" />
              {/* Crisp shirt + tie */}
              <polygon points="222,226 232,226 230,256 225,256" fill="#FFFBF3" />
              <polygon points="227,229 231,254 226,254" fill="#C83A28" />
              {/* Natural resting arm on desk */}
              <path d="M214 244 L244 256 L262 254" fill="none" stroke="#16243E" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
              <ellipse cx="264" cy="254" rx="5.5" ry="4" fill="#C6956B" />
              {/* Neck & realistic head facing right */}
              <rect x="218" y="216" width="9" height="12" rx="3" fill="#B98459" />
              <ellipse cx="225" cy="204" rx="13" ry="15" fill="#C6956B" stroke="#16243E" strokeWidth="1.5" />
              {/* Sculpted dark hair */}
              <path d="M211 206 C210 189 232 185 237 198 C229 194 218 197 215 206 Z" fill="#1E2430" />
              {/* Nose, ear, calm eye & mouth */}
              <circle cx="215" cy="206" r="3" fill="#B98459" />
              <path d="M235 204 L239 208 L235 210" fill="#B98459" />
              <circle cx="231" cy="203" r="1.6" fill="#16243E" />
              <path d="M229 212 Q233 214 236 211" fill="none" stroke="#16243E" strokeWidth="1.4" strokeLinecap="round" />
            </g>

            {/* REALISTIC CANDIDATE (right, seated poised, crisp blue shirt/jacket) */}
            <g className="sb-act-nod">
              <path d="M352 282 L318 282 L318 328 L332 328 L332 294 L352 294 Z" fill="#2A303C" />
              {/* Jacket torso */}
              <path d="M320 284 L322 242 Q324 228 338 226 L350 226 Q362 228 362 242 L362 284 Z" fill="#1D4ED8" />
              {/* Collar */}
              <polygon points="332,226 342,226 335,244" fill="#FFFBF3" />
              {/* Expressive natural arm gesturing politely */}
              <path d="M342 244 L318 256 L305 248" fill="none" stroke="#1D4ED8" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
              <ellipse cx="303" cy="247" rx="5.5" ry="4" fill="#D5A479" />
              {/* Neck & head facing left */}
              <rect x="334" y="216" width="9" height="12" rx="3" fill="#C49166" />
              <ellipse cx="337" cy="204" rx="13" ry="15" fill="#D5A479" stroke="#16243E" strokeWidth="1.5" />
              {/* Hair */}
              <path d="M350 207 C351 187 328 184 325 198 C333 194 344 198 346 207 Z" fill="#2B211B" />
              <path d="M326 204 L322 208 L326 210" fill="#C49166" />
              <circle cx="331" cy="203" r="1.6" fill="#16243E" />
              <path d="M328 212 Q331 214 335 211" fill="none" stroke="#16243E" strokeWidth="1.4" strokeLinecap="round" />
            </g>

            {/* Wooden interview desk */}
            <rect x="228" y="264" width="108" height="10" rx="2" fill="url(#sb-wood)" stroke="#16243E" strokeWidth="2" />
            <rect x="238" y="274" width="9" height="54" fill="#6D4424" stroke="#16243E" strokeWidth="1.5" />
            <rect x="317" y="274" width="9" height="54" fill="#6D4424" stroke="#16243E" strokeWidth="1.5" />
            {/* Modesty panel */}
            <rect x="247" y="274" width="70" height="24" fill="#8A5A35" />

            {/* Resume sheet on desk */}
            <polygon points="244,264 268,264 264,258 240,258" fill="#FFFBF3" stroke="#16243E" strokeWidth="1.2" />
            <line x1="246" y1="261" x2="262" y2="261" stroke="#6E788C" strokeWidth="1" />

            {/* Condenser desk microphone */}
            <rect x="279" y="244" width="7" height="13" rx="3.5" fill="#16243E" />
            <line x1="282.5" y1="257" x2="282.5" y2="263" stroke="#16243E" strokeWidth="2" />
            <rect x="275" y="262" width="15" height="3" rx="1" fill="#16243E" />

            {/* Brass desk lamp + soft light cone (warms on hover) */}
            <polygon points="316,240 326,240 344,264 298,264" fill="#FDE6A0" className="sb-warm-light" />
            <path d="M322 264 L322 246 L316 239" fill="none" stroke="#16243E" strokeWidth="2.5" />
            <polygon points="308,240 326,240 322,232 312,232" fill="#D9931E" stroke="#16243E" strokeWidth="1.5" />
            <rect x="316" y="262" width="12" height="3" fill="#16243E" />

            {/* Clean room label plaque */}
            <rect x="92" y="164" width="108" height="22" rx="3" fill="#1D4ED8" />
            <text x="146" y="179" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
              Interview
            </text>
          </g>

          {/* Interior wall divider */}
          <rect x="456" y="154" width="8" height="174" fill="#16243E" />

          {/* 2. LEARNING LIBRARY (x=464..672, w=208) */}
          <g
            role="button"
            tabIndex={0}
            aria-label={`Open Learning Library (${completedLessons} of ${safeTotal} lessons completed)`}
            onClick={() => onSelectRoom('learn')}
            onKeyDown={handleKey('learn')}
            className="sb-room"
          >
            <rect x="464" y="156" width="208" height="172" fill="url(#sb-wall-lib)" className="sb-room-frame" />
            <rect x="464" y="294" width="208" height="34" fill="#DECAA8" />
            <rect x="466" y="158" width="204" height="168" fill="#FFE8A3" opacity="0.22" className="sb-warm-light" />

            {/* Floor-to-ceiling wooden bookcase */}
            <rect x="478" y="192" width="106" height="134" fill="#6F4425" stroke="#16243E" strokeWidth="2.2" />
            <rect x="484" y="198" width="94" height="34" fill="#3E2817" />
            <rect x="484" y="238" width="94" height="36" fill="#3E2817" />
            <rect x="484" y="280" width="94" height="38" fill="#3E2817" />
            {/* Varied books reflecting real completed lessons */}
            {Array.from({ length: 14 }).map((_, i) => {
              const row = i < 7 ? 0 : 1;
              const col = i % 7;
              const filled = i < filledBooks;
              const bx = 487 + col * 12.8;
              const bh = 25 + ((i * 3) % 7);
              const by = (row === 0 ? 232 : 274) - bh;
              const colors = ['#1D4ED8', '#C83A28', '#2F6B4F', '#D9931E', '#4C6B94', '#8A4F3E'];
              return (
                <rect
                  key={i}
                  x={bx}
                  y={by}
                  width="10.5"
                  height={bh}
                  rx="1"
                  fill={filled ? colors[i % colors.length] : '#C8BBA3'}
                  stroke="#16243E"
                  strokeWidth="0.9"
                />
              );
            })}
            {/* Bottom shelf extra reference volumes */}
            {[0, 1, 2, 3, 4].map((i) => (
              <rect key={`b-${i}`} x={488 + i * 14} y={290 + (i % 2) * 3} width="11" height={28 - (i % 2) * 3} fill={i % 2 === 0 ? '#16243E' : '#9C4D3B'} stroke="#16243E" strokeWidth="0.8" />
            ))}

            {/* Reading table + seated student with turning book page */}
            <rect x="596" y="276" width="66" height="8" rx="1" fill="url(#sb-wood)" stroke="#16243E" strokeWidth="1.5" />
            <rect x="602" y="284" width="7" height="44" fill="#6D4424" />
            <rect x="649" y="284" width="7" height="44" fill="#6D4424" />

            {/* Open book with animated page turn */}
            <polygon points="604,276 626,276 628,269 606,269" fill="#FFFBF3" stroke="#16243E" strokeWidth="1.2" />
            <polygon points="626,276 648,276 644,269 626,269" fill="#F2E7CF" stroke="#16243E" strokeWidth="1.2" className="sb-act-page" />

            {/* Seated student reading */}
            <path d="M626 276 L626 244 Q628 232 642 232 Q654 234 654 252 L654 276 Z" fill="#2F6B4F" />
            <path d="M636 250 L622 268" fill="none" stroke="#2F6B4F" strokeWidth="8" strokeLinecap="round" />
            <ellipse cx="639" cy="218" rx="11" ry="12.5" fill="#C9966D" stroke="#16243E" strokeWidth="1.4" />
            <path d="M628 218 C629 203 650 203 650 219 C646 210 634 210 628 218 Z" fill="#1E2430" />
            <circle cx="634" cy="218" r="1.4" fill="#16243E" />

            {/* Hanging warm pendant lamp */}
            <line x1="628" y1="156" x2="628" y2="188" stroke="#16243E" strokeWidth="2" />
            <path d="M614 196 L642 196 L634 186 L622 186 Z" fill="#D9931E" stroke="#16243E" strokeWidth="1.5" />
            <polygon points="614,196 642,196 664,274 592,274" fill="#FDE6A0" opacity="0.25" className="sb-warm-light" />

            {/* Clean room label plaque */}
            <rect x="476" y="164" width="132" height="22" rx="3" fill="#16243E" />
            <text x="542" y="179" textAnchor="middle" fill="#FFFBF3" fontSize="11.5" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
              Learning Library
            </text>
          </g>

          {/* Interior wall divider */}
          <rect x="672" y="154" width="8" height="174" fill="#16243E" />

          {/* 3. PROGRESS OFFICE (x=680..840, w=160) — REAL DATA OR FRIENDLY EMPTY STATE */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Open Progress Office"
            onClick={() => onSelectRoom('progress')}
            onKeyDown={handleKey('progress')}
            className="sb-room"
          >
            <rect x="680" y="156" width="160" height="172" fill="url(#sb-wall-warm)" className="sb-room-frame" />
            <rect x="680" y="294" width="160" height="34" fill="#E3D2B2" />
            <rect x="682" y="158" width="156" height="168" fill="#FFE8A3" opacity="0.22" className="sb-warm-light" />

            {/* Large mounted wall chart */}
            <rect x="698" y="200" width="124" height="84" rx="3" fill="#FFFBF3" stroke="#16243E" strokeWidth="2.5" />
            <line x1="712" y1="268" x2="808" y2="268" stroke="#16243E" strokeWidth="1.8" />
            <g className="sb-act-rise">
              {hasReports ? (
                chartBars.map((score, i) => {
                  const clamped = Math.max(8, Math.min(100, score));
                  const bh = Math.round((clamped / 100) * 50);
                  const bx = 716 + i * 18;
                  const fill = clamped >= 75 ? '#2F6B4F' : clamped >= 50 ? '#1D4ED8' : '#C83A28';
                  return (
                    <rect key={i} x={bx} y={268 - bh} width="12" height={bh} rx="1.5" fill={fill} />
                  );
                })
              ) : (
                <>
                  <line x1="716" y1="252" x2="804" y2="252" stroke="#9B907E" strokeWidth="1.8" strokeDasharray="5 4" />
                  <text x="760" y="232" textAnchor="middle" fill="#16243E" fontSize="10" fontWeight="700" fontFamily="Atkinson Hyperlegible, sans-serif">
                    Your chart starts
                  </text>
                  <text x="760" y="245" textAnchor="middle" fill="#16243E" fontSize="10" fontWeight="700" fontFamily="Atkinson Hyperlegible, sans-serif">
                    after session 1
                  </text>
                </>
              )}
            </g>

            {/* Small wooden console shelf beneath chart */}
            <rect x="706" y="294" width="108" height="7" fill="url(#sb-wood)" stroke="#16243E" strokeWidth="1.4" />
            <rect x="716" y="301" width="6" height="27" fill="#6D4424" />
            <rect x="798" y="301" width="6" height="27" fill="#6D4424" />
            {/* Small potted succulent */}
            <rect x="792" y="285" width="14" height="9" rx="1" fill="#C83A28" stroke="#16243E" strokeWidth="1.2" />
            <path d="M799 285 Q794 276 792 280 M799 285 Q804 276 806 280 M799 285 L799 276" stroke="#2F6B4F" strokeWidth="2.2" fill="none" strokeLinecap="round" />

            {/* Clean room label plaque */}
            <rect x="692" y="164" width="84" height="22" rx="3" fill="#16243E" />
            <text x="734" y="179" textAnchor="middle" fill="#FFFBF3" fontSize="11.5" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
              Progress
            </text>
          </g>

          {/* ===== GROUND FLOOR ===== */}

          {/* 4. REAL-LIFE TALK (x=80..366, w=286) — shop counter, bus stop, 2 realistic people */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Open Real-Life Talk"
            onClick={() => onSelectRoom('talk')}
            onKeyDown={handleKey('talk')}
            className="sb-room"
          >
            <rect x="80" y="340" width="286" height="162" fill="#F8EED8" className="sb-room-frame" />
            <rect x="82" y="342" width="282" height="158" fill="#FFE8A3" opacity="0.22" className="sb-warm-light" />
            {/* Side street wainscoting */}
            <rect x="80" y="462" width="286" height="40" fill="#E3D2B2" />

            {/* Striped cafe/shop awning */}
            <path d="M88 378 L254 378 L244 398 L98 398 Z" fill="#C83A28" stroke="#16243E" strokeWidth="2" />
            <g fill="#FFFBF3">
              <polygon points="116,378 134,378 128,398 110,398" />
              <polygon points="154,378 172,378 166,398 148,398" />
              <polygon points="192,378 210,378 204,398 186,398" />
              <polygon points="230,378 248,378 242,398 224,398" />
            </g>
            {/* Shop wooden door & counter */}
            <rect x="98" y="408" width="44" height="94" fill="#9E7147" stroke="#16243E" strokeWidth="2" />
            <rect x="106" y="418" width="28" height="34" fill="#D5E3EE" stroke="#16243E" strokeWidth="1.4" />
            <circle cx="135" cy="462" r="2.5" fill="#16243E" />

            <rect x="152" y="452" width="90" height="50" fill="url(#sb-wood)" stroke="#16243E" strokeWidth="2" />
            <rect x="148" y="446" width="98" height="8" rx="1" fill="#B98459" stroke="#16243E" strokeWidth="1.6" />
            {/* Tea cup & jar on counter */}
            <rect x="180" y="436" width="11" height="10" rx="1.5" fill="#FFFBF3" stroke="#16243E" strokeWidth="1.2" />
            <rect x="198" y="430" width="13" height="16" rx="2" fill="#D9931E" stroke="#16243E" strokeWidth="1.2" />

            {/* Person behind shop counter (smiling realistic vendor) */}
            <path d="M168 446 L168 416 Q172 406 184 406 Q196 406 198 418 L198 446 Z" fill="#16243E" />
            <ellipse cx="183" cy="396" rx="10" ry="11.5" fill="#B98359" stroke="#16243E" strokeWidth="1.3" />
            <path d="M173 396 C173 382 193 382 193 396 C188 389 178 389 173 396 Z" fill="#1E2430" />

            {/* Bus stop pole & blue sign */}
            <rect x="278" y="392" width="4" height="110" fill="#16243E" />
            <rect x="264" y="382" width="32" height="20" rx="3" fill="#1D4ED8" stroke="#16243E" strokeWidth="1.6" />
            <rect x="271" y="388" width="18" height="8" rx="1.5" fill="#FFFBF3" />
            {/* Bus stop wooden bench */}
            <rect x="292" y="476" width="60" height="7" fill="url(#sb-wood)" stroke="#16243E" strokeWidth="1.4" />
            <rect x="298" y="483" width="5" height="19" fill="#16243E" />
            <rect x="341" y="483" width="5" height="19" fill="#16243E" />

            {/* Standing customer / commuter talking warmly */}
            <rect x="308" y="466" width="9" height="36" fill="#2A303C" />
            <rect x="320" y="466" width="9" height="36" fill="#2A303C" />
            <path d="M304 468 L306 426 Q312 414 326 414 Q336 416 334 432 L332 468 Z" fill="#C83A28" />
            <path d="M308 428 L292 436" fill="none" stroke="#C83A28" strokeWidth="8" strokeLinecap="round" />
            <ellipse cx="318" cy="402" rx="10.5" ry="12" fill="#D5A479" stroke="#16243E" strokeWidth="1.3" />
            <path d="M307 402 C308 386 329 386 329 402 C324 394 313 394 307 402 Z" fill="#2B211B" />

            {/* Subtle conversation waves between speakers (animates opacity/transform on hover) */}
            <g className="sb-act-talk" stroke="#1D4ED8" strokeWidth="2.2" fill="none" strokeLinecap="round">
              <path d="M236 402 Q242 396 248 402" />
              <path d="M242 396 Q252 388 262 396" />
            </g>

            {/* Clean room label plaque */}
            <rect x="92" y="348" width="122" height="22" rx="3" fill="#16243E" />
            <text x="153" y="363" textAnchor="middle" fill="#FFFBF3" fontSize="11.5" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
              Real-Life Talk
            </text>
          </g>

          {/* Ground floor wall divider + central staircase */}
          <rect x="366" y="334" width="6" height="168" fill="#16243E" />

          {/* CENTRAL STAIRCASE connecting ground & upper floors (non-blocking architectural anchor) */}
          <g aria-hidden="true">
            <rect x="372" y="340" width="38" height="162" fill="#EADBC0" />
            {/* Wooden handrail diagonal */}
            <line x1="376" y1="472" x2="406" y2="352" stroke="#6D4424" strokeWidth="3.5" strokeLinecap="round" />
            {/* 7 stepped risers */}
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <rect
                key={i}
                x="375"
                y={484 - i * 21}
                width="32"
                height="6"
                fill="#8A5A35"
                stroke="#16243E"
                strokeWidth="1"
              />
            ))}
          </g>

          <rect x="410" y="334" width="6" height="168" fill="#16243E" />

          {/* 5. CINEMA ROOM (x=416..634, w=218) — projector beam, subtitle bar, seated viewers */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Open Cinema Room"
            onClick={() => onSelectRoom('cinema')}
            onKeyDown={handleKey('cinema')}
            className="sb-room"
          >
            <rect x="416" y="340" width="218" height="162" fill="url(#sb-wall-cinema)" className="sb-room-frame" />

            {/* Ceiling projector & light cone */}
            <rect x="515" y="342" width="20" height="10" rx="2" fill="#465A7E" stroke="#0E1729" strokeWidth="1.2" />
            <polygon points="518,352 532,352 606,442 444,442" fill="url(#sb-proj-beam)" className="sb-beam" />

            {/* Framed wide movie screen */}
            <rect x="438" y="382" width="174" height="66" rx="2" fill="#F2DFB6" stroke="#D9931E" strokeWidth="3" />
            {/* Simple film frame horizon scene inside screen */}
            <rect x="441" y="385" width="168" height="40" fill="#E3C48A" />
            <circle cx="576" cy="402" r="9" fill="#FFF7DE" />
            <path d="M441 425 L488 402 L532 425 L568 410 L609 425 Z" fill="#5D7496" />
            {/* Crisp subtitle bar */}
            <rect x="454" y="427" width="142" height="16" rx="2" fill="#16243E" />
            <text x="525" y="438" textAnchor="middle" fill="#FFFBF3" fontSize="8.5" fontWeight="700" fontFamily="Atkinson Hyperlegible, sans-serif">
              “Could you repeat that?”
            </text>

            {/* Seated viewers in cinema seats (back row silhouettes facing screen) */}
            <g>
              {[454, 496, 538, 580].map((cx, i) => (
                <g key={i}>
                  <rect x={cx - 14} y={472} width="28" height="28" rx="4" fill="#A62C1C" stroke="#16243E" strokeWidth="1.4" />
                  <circle cx={cx} cy={463} r="7.5" fill={i % 2 === 0 ? '#16243E' : '#2C221C'} />
                  <path d={`M${cx - 11} 494 C${cx - 11} 472 ${cx + 11} 472 ${cx + 11} 494 Z`} fill={i % 2 === 0 ? '#1D4ED8' : '#2F6B4F'} />
                </g>
              ))}
            </g>

            {/* Clean room label plaque */}
            <rect x="428" y="348" width="96" height="22" rx="3" fill="#D9931E" />
            <text x="476" y="363" textAnchor="middle" fill="#16243E" fontSize="11.5" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
              Cinema
            </text>
          </g>

          {/* Ground floor wall divider */}
          <rect x="634" y="334" width="6" height="168" fill="#16243E" />

          {/* 6. TAMIL ROOM (x=640..840, w=200) — board where Tamil pieces rearrange into English */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Open Tamil Room"
            onClick={() => onSelectRoom('tamil')}
            onKeyDown={handleKey('tamil')}
            className="sb-room"
          >
            <rect x="640" y="340" width="200" height="162" fill="#F5EBD6" className="sb-room-frame" />
            <rect x="640" y="462" width="200" height="40" fill="#E3D2B2" />
            <rect x="642" y="342" width="196" height="158" fill="#FFE8A3" opacity="0.22" className="sb-warm-light" />

            {/* Framed chalkboard showing Tamil SOV → English SVO */}
            <rect x="652" y="382" width="142" height="84" rx="3" fill="#1F3B36" stroke="#8A5A35" strokeWidth="5" />
            {/* Tamil row */}
            <rect x="662" y="394" width="32" height="20" rx="2" fill="#1D4ED8" />
            <text x="678" y="408" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700" fontFamily="Noto Sans Tamil, sans-serif">
              நான்
            </text>
            <rect x="702" y="394" width="40" height="20" rx="2" fill="#D9931E" />
            <text x="722" y="408" textAnchor="middle" fill="#16243E" fontSize="8.5" fontWeight="700" fontFamily="Noto Sans Tamil, sans-serif">
              தண்ணீர்
            </text>
            <rect x="750" y="394" width="34" height="20" rx="2" fill="#C83A28" />
            <text x="767" y="408" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="700" fontFamily="Noto Sans Tamil, sans-serif">
              குடி...
            </text>

            {/* Arrow divider */}
            <text x="723" y="429" textAnchor="middle" fill="#F2DFB6" fontSize="9" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
              ↓ English order
            </text>

            {/* English row — verb block visibly slides left on hover/focus */}
            <rect x="662" y="436" width="30" height="20" rx="2" fill="#1D4ED8" />
            <text x="677" y="450" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
              I
            </text>
            <g className="sb-act-slide-r">
              <rect x="700" y="436" width="38" height="20" rx="2" fill="#D9931E" />
              <text x="719" y="450" textAnchor="middle" fill="#16243E" fontSize="9" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
                water
              </text>
            </g>
            <g className="sb-act-slide">
              <rect x="744" y="436" width="40" height="20" rx="2" fill="#C83A28" />
              <text x="764" y="450" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
                drink
              </text>
            </g>

            {/* Standing instructor pointing toward the board */}
            <rect x="807" y="466" width="7.5" height="36" fill="#16243E" />
            <rect x="817" y="466" width="7.5" height="36" fill="#16243E" />
            <path d="M803 468 L805 426 Q810 416 822 416 Q831 418 829 432 L827 468 Z" fill="#2F6B4F" />
            <path d="M808 428 L790 418" fill="none" stroke="#2F6B4F" strokeWidth="7" strokeLinecap="round" />
            <ellipse cx="816" cy="404" rx="9.5" ry="11" fill="#C49166" stroke="#16243E" strokeWidth="1.2" />
            <path d="M806 404 C807 390 826 390 826 404 C821 397 812 397 806 404 Z" fill="#1E2430" />

            {/* Clean room label plaque */}
            <rect x="652" y="348" width="96" height="22" rx="3" fill="#16243E" />
            <text x="700" y="363" textAnchor="middle" fill="#FFFBF3" fontSize="11.5" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
              Tamil Room
            </text>
          </g>
        </svg>
      </div>

      {/* ===== PHONES (< 768px): LARGE STACKED ROOM CARDS WITH FOCUSED SVG VIGNETTES ===== */}
      <div className="grid grid-cols-1 gap-3 md:hidden" aria-label="Study building rooms">
        {phoneRooms.map((room) => (
          <button
            key={room.id}
            type="button"
            onClick={() => onSelectRoom(room.id)}
            className={`sb-room-card w-full text-left rounded-[6px] border border-[var(--hd-rule)] p-4 flex items-center gap-3.5 cursor-pointer ${
              room.featured
                ? 'bg-[#1D4ED8] text-white'
                : 'bg-[var(--nb-paper-card)] text-[var(--nb-ink)]'
            }`}
          >
            {/* Compact tailored SVG room emblem */}
            <span
              aria-hidden="true"
              className="w-16 h-16 rounded-[6px] shrink-0 overflow-hidden border border-[#16243E]/25 flex items-center justify-center bg-[#F6E9CB]"
            >
              <PhoneRoomMiniSvg
                room={room.id}
                calendarWord={calendarWord}
                filledRatio={fillRatio}
                hasReports={hasReports}
              />
            </span>

            <span className="min-w-0 flex-1 space-y-1">
              <span className="font-display font-bold text-lg leading-tight block">
                {room.title}
              </span>
              <span
                className={`text-sm leading-snug block ${
                  room.featured ? 'text-blue-100' : 'text-[var(--nb-ink-soft)]'
                }`}
              >
                {room.detail}
              </span>
            </span>

            <ArrowRight
              className={`w-5 h-5 shrink-0 ${
                room.featured ? 'text-white' : 'text-[var(--nb-ink-soft)]'
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

function PhoneRoomMiniSvg({
  room,
  calendarWord,
  filledRatio,
  hasReports,
}: {
  room: BuildingRoomId;
  calendarWord: string;
  filledRatio: number;
  hasReports: boolean;
}) {
  if (room === 'interview') {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <rect width="64" height="64" fill="#F8E7C0" />
        <rect x="6" y="10" width="18" height="24" fill="#FFF3CF" stroke="#16243E" strokeWidth="1.8" />
        <rect x="14" y="42" width="36" height="6" fill="#8A5A35" stroke="#16243E" strokeWidth="1.4" />
        <circle cx="22" cy="27" r="5" fill="#C6956B" />
        <path d="M15 42 C15 33 29 33 29 42 Z" fill="#16243E" />
        <circle cx="42" cy="27" r="5" fill="#D5A479" />
        <path d="M35 42 C35 33 49 33 49 42 Z" fill="#1D4ED8" />
        <rect x="30" y="34" width="4" height="8" rx="2" fill="#16243E" />
      </svg>
    );
  }
  if (room === 'learn') {
    const filled = Math.max(1, Math.round(filledRatio * 5));
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <rect width="64" height="64" fill="#F2E6CE" />
        <rect x="10" y="12" width="44" height="40" fill="#6F4425" stroke="#16243E" strokeWidth="2" />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect
            key={i}
            x={14 + i * 7.5}
            y={20 + (i % 2) * 3}
            width="6"
            height={26 - (i % 2) * 3}
            fill={i < filled ? ['#1D4ED8', '#C83A28', '#2F6B4F', '#D9931E', '#16243E'][i] : '#C8BBA3'}
          />
        ))}
      </svg>
    );
  }
  if (room === 'talk') {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <rect width="64" height="64" fill="#F6EBDA" />
        <path d="M6 22 L58 22 L54 30 L10 30 Z" fill="#C83A28" stroke="#16243E" strokeWidth="1.5" />
        <rect x="12" y="38" width="24" height="18" fill="#8A5A35" stroke="#16243E" strokeWidth="1.4" />
        <circle cx="46" cy="34" r="5" fill="#D5A479" />
        <path d="M39 56 C39 42 53 42 53 56 Z" fill="#1D4ED8" />
      </svg>
    );
  }
  if (room === 'cinema') {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <rect width="64" height="64" fill="#16243E" />
        <polygon points="28,8 36,8 54,36 10,36" fill="#FDEAB0" opacity="0.35" />
        <rect x="10" y="18" width="44" height="24" fill="#F2DFB6" stroke="#D9931E" strokeWidth="2" />
        <rect x="16" y="34" width="32" height="5" fill="#16243E" />
        <rect x="12" y="48" width="12" height="10" rx="2" fill="#C83A28" />
        <rect x="26" y="48" width="12" height="10" rx="2" fill="#C83A28" />
        <rect x="40" y="48" width="12" height="10" rx="2" fill="#C83A28" />
      </svg>
    );
  }
  if (room === 'tamil') {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <rect width="64" height="64" fill="#F5EBD6" />
        <rect x="8" y="12" width="48" height="40" rx="2" fill="#1F3B36" stroke="#8A5A35" strokeWidth="3" />
        <rect x="14" y="20" width="11" height="9" fill="#1D4ED8" />
        <rect x="27" y="20" width="11" height="9" fill="#D9931E" />
        <rect x="40" y="20" width="11" height="9" fill="#C83A28" />
        <rect x="14" y="35" width="11" height="9" fill="#1D4ED8" />
        <rect x="27" y="35" width="11" height="9" fill="#C83A28" />
        <rect x="40" y="35" width="11" height="9" fill="#D9931E" />
      </svg>
    );
  }
  if (room === 'progress') {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <rect width="64" height="64" fill="#F5E9D2" />
        <rect x="10" y="12" width="44" height="40" rx="2" fill="#FFFBF3" stroke="#16243E" strokeWidth="2" />
        {hasReports ? (
          <>
            <rect x="18" y="34" width="7" height="12" fill="#1D4ED8" />
            <rect x="29" y="26" width="7" height="20" fill="#B87A19" />
            <rect x="40" y="20" width="7" height="26" fill="#2F6B4F" />
          </>
        ) : (
          <line x1="18" y1="36" x2="46" y2="36" stroke="#9B907E" strokeWidth="2" strokeDasharray="4 3" />
        )}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <rect width="64" height="64" fill="#F5E9D2" />
      <rect x="10" y="12" width="44" height="40" rx="3" fill="#FFFFFF" stroke="#16243E" strokeWidth="2" />
      <rect x="10" y="12" width="44" height="13" fill="#C83A28" />
      <text x="32" y="42" textAnchor="middle" fill="#16243E" fontSize="9.5" fontWeight="800" fontFamily="Bricolage Grotesque, sans-serif">
        {calendarWord.slice(0, 7)}
      </text>
    </svg>
  );
}
