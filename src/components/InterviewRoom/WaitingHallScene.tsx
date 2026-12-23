import { useEffect, useRef, useState } from 'react';
import { SkipForward, Volume2 } from 'lucide-react';
import { SpeechService } from '@/src/services/SpeechService';
import { AmbienceService } from '@/src/services/AmbienceService';

interface WaitingHallSceneProps {
  candidateName: string;
  reducedMotion?: boolean;
  onEnterRoom: () => void;
}

/**
 * Calm, illustrated 6–8 second waiting hall transition before entering the live interview room.
 * Features original illustrated receptionist Ms. Rekha Nair checking the candidate's name card,
 * speaking the welcome cue, a gentle knock, and the door opening into the room.
 */
export function WaitingHallScene({ candidateName, reducedMotion = false, onEnterRoom }: WaitingHallSceneProps) {
  const [phase, setPhase] = useState<'check' | 'call' | 'door' | 'done'>('check');
  const enteredRef = useRef(false);
  const safeName = candidateName.trim() || 'Candidate';

  const finishNow = () => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    SpeechService.stopSpeaking();
    onEnterRoom();
  };

  useEffect(() => {
    let t1: number | undefined;
    let t2: number | undefined;
    let t3: number | undefined;

    if (reducedMotion) {
      t1 = window.setTimeout(() => setPhase('call'), 200);
      t2 = window.setTimeout(() => finishNow(), 900);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }

    // Quick, calm 2.2-second entry cue so students don't wait around during calibration
    AmbienceService.playCue('paper');

    t1 = window.setTimeout(() => {
      setPhase('call');
      SpeechService.speak(`${safeName}, the panel is ready. Please step in.`, {
        lang: 'en-IN',
        englishOnly: true,
        pitch: 1.04,
        rate: 1.05,
        preferFemale: true,
      });
    }, 350);

    t2 = window.setTimeout(() => {
      setPhase('door');
      AmbienceService.playCue('chair');
    }, 1500);

    t3 = window.setTimeout(() => {
      setPhase('done');
      finishNow();
    }, 2200);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      SpeechService.stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeName, reducedMotion]);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1F1712] flex flex-col items-center justify-center overflow-hidden select-none"
      role="dialog"
      aria-label="Waiting hall"
    >
      {/* Prominent Instant Entry / Skip Button */}
      <button
        type="button"
        onClick={finishNow}
        aria-label="Enter interview room immediately"
        className="absolute top-4 right-4 z-40 inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-extrabold shadow-lg transition-colors"
      >
        <span>Start Now</span>
        <SkipForward className="w-4 h-4" />
      </button>

      {/* Main Illustrated Waiting Hall SVG */}
      <div className="relative w-full h-full max-w-6xl flex items-center justify-center px-3">
        <svg
          viewBox="0 0 1200 700"
          className="w-full h-full max-h-[82vh] rounded-3xl shadow-2xl border border-amber-200/15"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="whWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F5E9D6" />
              <stop offset="68%" stopColor="#E6D2B5" />
              <stop offset="100%" stopColor="#CBB08D" />
            </linearGradient>
            <linearGradient id="whFloor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7C5336" />
              <stop offset="100%" stopColor="#4A2F1C" />
            </linearGradient>
            <linearGradient id="whDesk" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6D4327" />
              <stop offset="100%" stopColor="#3E2414" />
            </linearGradient>
            <linearGradient id="whDoorLight" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFF5DB" />
              <stop offset="100%" stopColor="#F2C879" />
            </linearGradient>
            <radialGradient id="whSun" cx="15%" cy="18%" r="55%">
              <stop offset="0%" stopColor="#FFF6DF" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#FFF6DF" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Wall & Floor */}
          <rect x="0" y="0" width="1200" height="515" fill="url(#whWall)" />
          <rect x="0" y="515" width="1200" height="185" fill="url(#whFloor)" />
          <rect x="0" y="498" width="1200" height="18" fill="#5A3A22" />
          <rect x="0" y="0" width="1200" height="515" fill="url(#whSun)" />

          {/* Calm wall wainscot panels */}
          {[70, 290, 510].map((x) => (
            <rect key={x} x={x} y="345" width="190" height="125" rx="6" fill="none" stroke="#B99C76" strokeWidth="3" opacity="0.6" />
          ))}

          {/* Left framed artwork */}
          <g transform="translate(115 145)">
            <rect width="175" height="130" rx="8" fill="#5C3B23" />
            <rect x="10" y="10" width="155" height="110" rx="3" fill="#F9F3E7" />
            <circle cx="52" cy="48" r="18" fill="#F2BE5C" />
            <path d="M12 118 Q55 68 95 92 T163 72 L163 118 Z" fill="#4D7A6E" />
            <path d="M12 118 Q70 84 163 102 L163 118 Z" fill="#35584F" />
          </g>

          {/* Wall clock */}
          <g transform="translate(465 130)">
            <circle r="38" fill="#4A2F1C" />
            <circle r="31" fill="#FFF9EE" />
            <line x1="0" y1="0" x2="0" y2="-18" stroke="#2D1E13" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="0" y1="0" x2="14" y2="6" stroke="#2D1E13" strokeWidth="2.8" strokeLinecap="round" />
            <circle r="3.5" fill="#C48E3F" />
          </g>

          {/* Potted indoor plant */}
          <g transform="translate(755 375)">
            <path d="M-24 124 L24 124 L34 65 L-34 65 Z" fill="#A65E3F" />
            <rect x="-38" y="55" width="76" height="14" rx="4" fill="#BA6F4D" />
            <path d="M0 58 C-5 15 -42 -15 -68 -4 C-42 20 -20 40 0 58 Z" fill="#3E6B4B" />
            <path d="M0 58 C-2 8 -20 -44 -2 -74 C14 -44 10 8 0 58 Z" fill="#4B7F58" />
            <path d="M0 58 C8 14 44 -14 70 -2 C44 22 22 40 0 58 Z" fill="#365D42" />
            <path d="M0 56 C-12 22 -52 10 -66 28 C-42 40 -22 48 0 56 Z" fill="#4D845B" />
            <path d="M0 56 C16 24 54 12 68 30 C44 42 24 48 0 56 Z" fill="#467652" />
          </g>

          {/* Interview Room Door (right side) */}
          <g transform="translate(880 120)">
            {/* Doorframe */}
            <rect x="-14" y="-12" width="236" height="408" rx="6" fill="#472A16" />
            {/* Warm light inside interview room */}
            <rect x="0" y="0" width="208" height="396" fill="url(#whDoorLight)" />
            {/* Door plaque above */}
            <rect x="26" y="-56" width="156" height="34" rx="7" fill="#3A2212" stroke="#D4A356" strokeWidth="2" />
            <text x="104" y="-34" textAnchor="middle" fill="#FBE6B8" fontSize="14" fontWeight="700" fontFamily="sans-serif" letterSpacing="1.6">
              INTERVIEW ROOM
            </text>

            {/* Animated swinging wooden door leaf */}
            <g
              style={{
                transformOrigin: '0px 198px',
                transform: phase === 'door' || phase === 'done' ? 'scaleX(0.32)' : 'scaleX(1)',
                transition: 'transform 1.15s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <rect x="0" y="0" width="208" height="396" fill="#6F4425" />
              <rect x="22" y="28" width="164" height="145" rx="4" fill="#5E381E" stroke="#855635" strokeWidth="3" />
              <rect x="22" y="202" width="164" height="162" rx="4" fill="#5E381E" stroke="#855635" strokeWidth="3" />
              {/* Frosted glass inset */}
              <rect x="44" y="48" width="120" height="104" rx="4" fill="#EADBBF" opacity="0.55" />
              {/* Brass handle */}
              <circle cx="180" cy="204" r="9" fill="#E1B25A" />
              <rect x="156" y="199" width="24" height="10" rx="4" fill="#C9973E" />
            </g>
          </g>

          {/* Receptionist Ms. Rekha Nair (original illustration) */}
          <g transform="translate(360 245)">
            {/* Chair back */}
            <rect x="-56" y="34" width="112" height="130" rx="22" fill="#3B2B26" />
            {/* Shoulders & saree/blouse */}
            <path d="M-76 200 C-72 130 -44 102 0 102 C44 102 72 130 76 200 Z" fill="#2A6B6E" />
            {/* Decorative shawl drape */}
            <path d="M-64 128 C-26 112 28 134 62 195 L22 198 C-8 164 -38 144 -70 156 Z" fill="#D98B4E" />
            {/* Neck */}
            <rect x="-15" y="76" width="30" height="32" rx="10" fill="#D29A73" />
            {/* Hair bun behind head */}
            <circle cx="0" cy="24" r="24" fill="#221915" />
            <circle cx="0" cy="52" r="40" fill="#281D18" />
            {/* Face */}
            <ellipse cx="0" cy="48" rx="34" ry="40" fill="#DEAA84" />
            {/* Soft blush */}
            <ellipse cx="-18" cy="58" rx="6" ry="3.5" fill="#D97E73" opacity="0.35" />
            <ellipse cx="18" cy="58" rx="6" ry="3.5" fill="#D97E73" opacity="0.35" />
            {/* Bindi */}
            <circle cx="0" cy="34" r="2.6" fill="#B53838" />
            {/* Glasses */}
            <rect x="-25" y="42" width="19" height="12" rx="5" fill="none" stroke="#4D3526" strokeWidth="2.4" />
            <rect x="6" y="42" width="19" height="12" rx="5" fill="none" stroke="#4D3526" strokeWidth="2.4" />
            <line x1="-6" y1="47" x2="6" y2="47" stroke="#4D3526" strokeWidth="2.2" />
            {/* Eyes */}
            <circle cx="-15.5" cy="48" r="2.6" fill="#241A15" />
            <circle cx="15.5" cy="48" r="2.6" fill="#241A15" />
            {/* Warm smile (slightly open when calling) */}
            {phase === 'call' ? (
              <ellipse cx="0" cy="67" rx="8" ry="4.5" fill="#8C3E37" />
            ) : (
              <path d="M-11 65 Q0 74 11 65" fill="none" stroke="#7A3A32" strokeWidth="2.6" strokeLinecap="round" />
            )}
            {/* Hand holding candidate name card */}
            <g
              style={{
                transformOrigin: '60px 142px',
                transform: phase === 'check' ? 'rotate(-10deg) translateY(0px)' : 'rotate(4deg) translateY(-10px)',
                transition: 'transform 0.6s ease',
              }}
            >
              <rect x="44" y="112" width="54" height="36" rx="4" fill="#FFFDF8" stroke="#C8B69A" strokeWidth="2" />
              <line x1="52" y1="124" x2="90" y2="124" stroke="#6E5A46" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="52" y1="134" x2="78" y2="134" stroke="#9B8974" strokeWidth="2" strokeLinecap="round" />
              <circle cx="48" cy="142" r="9" fill="#DEAA84" />
            </g>
          </g>

          {/* Reception Desk Foreground */}
          <g transform="translate(80 412)">
            <rect x="0" y="0" width="560" height="24" rx="6" fill="#8A5734" />
            <rect x="10" y="24" width="540" height="175" rx="4" fill="url(#whDesk)" />
            <rect x="28" y="42" width="504" height="136" rx="6" fill="none" stroke="#9E6A42" strokeWidth="2" opacity="0.45" />
            {/* Desk nameplate */}
            <rect x="180" y="-14" width="200" height="34" rx="6" fill="#2A1A10" stroke="#E0B15A" strokeWidth="2" />
            <text x="280" y="8" textAnchor="middle" fill="#FCE9BF" fontSize="13.5" fontWeight="700" fontFamily="sans-serif" letterSpacing="0.8">
              Ms. Rekha Nair
            </text>
          </g>

          {/* Receptionist Speech Bubble */}
          <g
            style={{
              opacity: phase === 'call' || phase === 'door' ? 1 : 0.92,
              transition: 'opacity 0.35s ease',
            }}
          >
            <rect x="468" y="198" width="352" height="92" rx="22" fill="#FFFDF8" stroke="#3D2618" strokeWidth="3" />
            <path d="M468 256 L444 268 L472 276 Z" fill="#FFFDF8" stroke="#3D2618" strokeWidth="3" strokeLinejoin="round" />
            <rect x="466" y="246" width="12" height="30" fill="#FFFDF8" />
            <text x="494" y="233" fill="#8F6339" fontSize="12" fontWeight="700" fontFamily="sans-serif" letterSpacing="1.2">
              RECEPTION
            </text>
            <text x="494" y="259" fill="#241913" fontSize="19" fontWeight="700" fontFamily="sans-serif">
              {phase === 'check'
                ? `Checking file for ${safeName.slice(0, 18)}...`
                : `${safeName.slice(0, 16)}, please go in.`}
            </text>
            <text x="494" y="279" fill="#5B4B3E" fontSize="14.5" fontWeight="600" fontFamily="sans-serif">
              {phase === 'check' ? 'One moment while the panel gets ready.' : 'The panel is ready for you.'}
            </text>
          </g>
        </svg>
      </div>

      {/* Bottom caption strip */}
      <div className="absolute bottom-6 inset-x-4 flex justify-center pointer-events-none">
        <div className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-2xl bg-black/60 backdrop-blur-md border border-amber-200/20 text-amber-50 text-sm font-semibold shadow-xl">
          <Volume2 className="w-4 h-4 text-amber-300" />
          <span>
            {phase === 'check'
              ? 'Waiting Hall · Ms. Rekha Nair is checking your name card'
              : phase === 'door'
              ? 'Stepping into the interview room...'
              : `${safeName}, please go in. The panel is ready.`}
          </span>
        </div>
      </div>
    </div>
  );
}
