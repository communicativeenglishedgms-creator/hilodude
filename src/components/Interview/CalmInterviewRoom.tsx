import type { InterviewState } from '@/src/constants/animalCast';

interface QuestionStep {
  label: string;
  status: 'done' | 'current' | 'skipped' | 'upcoming';
}

interface CalmInterviewRoomProps {
  listenerName: string;
  state: InterviewState;
  micLevel: number;
  listening: boolean;
  steps: QuestionStep[];
  thinkLeftSec: number;
}

/**
 * Calm golden-hour interview room (flat SVG + CSS transform only).
 * Features a composed listening interviewer silhouette (no mascot),
 * a compositor-animated live microphone level meter, and a visual question path.
 */
export function CalmInterviewRoom({
  listenerName,
  state,
  micLevel,
  listening,
  steps,
  thinkLeftSec,
}: CalmInterviewRoomProps) {
  const statusLabel =
    state === 'speaking'
      ? `${listenerName} is asking`
      : state === 'thinking'
        ? 'Reviewing response'
        : listening
          ? 'Listening to you'
          : 'Ready for your answer';

  const barMultipliers = [0.45, 0.72, 1.0, 0.85, 0.6, 0.92, 0.5];

  return (
    <div className="relative w-full h-full flex flex-col justify-between bg-[#F2DFB6] dark:bg-[#1E2533] overflow-hidden">
      {/* Top Visual Question Path */}
      <div
        className="w-full px-3 sm:px-6 pt-3 pb-2 flex items-center justify-between gap-3 z-10"
        aria-label="Interview question progress"
      >
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto max-w-full py-0.5">
          {steps.map((step, idx) => {
            const bg =
              step.status === 'done'
                ? 'bg-[#2F6B4F] text-[#FFFBF3] border-[#2F6B4F]'
                : step.status === 'current'
                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                  : step.status === 'skipped'
                    ? 'bg-[#C83A28]/20 text-[#C83A28] border-[#C83A28]'
                    : 'bg-[#FFFBF3]/85 text-[#16243E] border-[#16243E]/35';
            return (
              <div key={idx} className="flex items-center gap-1.5 shrink-0">
                <span
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-[6px] border text-xs font-bold font-mono-num flex items-center justify-center ${bg}`}
                  title={`Question ${idx + 1}: ${step.status}`}
                >
                  {idx + 1}
                </span>
                {idx < steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`w-3 sm:w-5 h-[2px] ${
                      step.status === 'done' ? 'bg-[#2F6B4F]' : 'bg-[#16243E]/25'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>

        <span className="text-xs font-bold font-mono-num px-2.5 py-1 rounded-[4px] bg-[#16243E] text-[#F6F0E4] whitespace-nowrap shrink-0">
          {statusLabel}
          {state !== 'speaking' && state !== 'thinking' ? ` · ${thinkLeftSec}s` : ''}
        </span>
      </div>

      {/* Main Architectural Golden-Hour Interview Room SVG */}
      <div className="flex-1 min-h-0 flex items-end justify-center px-2 sm:px-6">
        <svg
          viewBox="0 0 800 380"
          className="w-full h-full max-h-[420px] block"
          role="img"
          aria-label="Calm golden-hour interview room with a listening interviewer seated at a wooden desk beside a window."
        >
          {/* Wall & flat golden sunlight shaft */}
          <rect x="0" y="0" width="800" height="380" fill="#EBD6A8" />
          <rect x="0" y="0" width="800" height="296" fill="#F6E9CB" />
          <rect x="0" y="296" width="800" height="84" fill="#C9B086" />
          <rect x="0" y="294" width="800" height="4" fill="#16243E" />

          {/* Tall arched-style rectangular window */}
          <rect x="64" y="42" width="166" height="196" fill="#F8E2AF" stroke="#16243E" strokeWidth="4" />
          <line x1="147" y1="42" x2="147" y2="238" stroke="#16243E" strokeWidth="3" />
          <line x1="64" y1="140" x2="230" y2="140" stroke="#16243E" strokeWidth="3" />
          <circle cx="192" cy="86" r="24" fill="#FFF7DF" />
          {/* Diagonal flat light beam */}
          <polygon points="64,238 230,238 510,360 198,360" fill="#EED296" opacity="0.55" />

          {/* Quiet framed wall print (right) */}
          <rect x="576" y="68" width="144" height="98" rx="2" fill="#FFFBF3" stroke="#16243E" strokeWidth="3" />
          <rect x="596" y="88" width="104" height="58" fill="#16243E" />
          <rect x="614" y="106" width="68" height="22" fill="#D9931E" />

          {/* Composed seated interviewer silhouette behind desk */}
          <g
            style={{
              transformOrigin: '400px 210px',
              transform: state === 'speaking' ? 'translateY(-2px)' : listening ? 'translateY(1px)' : 'translateY(0)',
              transition: 'transform 220ms ease',
            }}
          >
            {/* Chair back */}
            <rect x="336" y="140" width="128" height="132" rx="16" fill="#2A3A57" stroke="#16243E" strokeWidth="3" />
            {/* Shoulders & tailored jacket */}
            <path
              d="M322 276 C322 204 478 204 478 276 Z"
              fill="#16243E"
            />
            {/* Shirt collar & calm tie accent */}
            <polygon points="384,218 400,256 416,218" fill="#FFFBF3" />
            <polygon points="396,226 400,256 404,226" fill="#C83A28" />
            {/* Head silhouette */}
            <circle cx="400" cy="176" r="34" fill="#D5B08C" stroke="#16243E" strokeWidth="2.5" />
            {/* Hair cap */}
            <path d="M366 174 C366 138 434 138 434 174 C422 158 378 158 366 174 Z" fill="#16243E" />
            {/* Composed eyes & slight listening smile */}
            <circle cx="388" cy="177" r="2.6" fill="#16243E" />
            <circle cx="412" cy="177" r="2.6" fill="#16243E" />
            <path
              d={
                state === 'speaking'
                  ? 'M391 193 Q400 200 409 193'
                  : 'M391 194 Q400 198 409 194'
              }
              fill="none"
              stroke="#16243E"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>

          {/* Wooden desk */}
          <rect x="190" y="272" width="420" height="18" rx="2" fill="#8E5A33" stroke="#16243E" strokeWidth="3" />
          <rect x="218" y="290" width="364" height="72" fill="#6F4425" stroke="#16243E" strokeWidth="3" />

          {/* Notebook & pen on desk */}
          <rect x="242" y="264" width="66" height="8" rx="1" fill="#FFFBF3" stroke="#16243E" strokeWidth="2" />
          <line x1="252" y1="268" x2="294" y2="268" stroke="#1D4ED8" strokeWidth="2" />

          {/* Desk microphone silhouette */}
          <rect x="392" y="236" width="16" height="24" rx="8" fill="#16243E" />
          <rect x="398" y="260" width="4" height="10" fill="#16243E" />
          <rect x="382" y="268" width="36" height="5" rx="2" fill="#16243E" />

          {/* Simple brass-style desk lamp */}
          <rect x="526" y="266" width="32" height="6" rx="2" fill="#16243E" />
          <line x1="542" y1="266" x2="542" y2="220" stroke="#16243E" strokeWidth="4" />
          <path d="M518 220 L566 220 L554 198 L530 198 Z" fill="#D9931E" stroke="#16243E" strokeWidth="2.5" />
        </svg>
      </div>

      {/* Bottom Live Compositor Mic Level Meter (scaleY only) */}
      <div className="px-4 pb-3 flex items-center justify-center gap-2 z-10">
        <div
          className="px-3 py-1.5 rounded-[6px] bg-[#16243E] text-[#F6F0E4] flex items-center gap-2.5"
          aria-live="polite"
        >
          <span className="text-[11px] font-bold font-mono-num">
            {listening ? 'MIC LIVE' : state === 'speaking' ? 'SPEAKING' : 'STANDBY'}
          </span>
          <div className="flex items-end gap-[3px] h-4" aria-hidden="true">
            {barMultipliers.map((mult, idx) => {
              const scale = listening
                ? Math.min(1, Math.max(0.2, micLevel * mult * 1.4 + 0.18))
                : state === 'speaking'
                  ? 0.45 + (idx % 2) * 0.25
                  : 0.18;
              return (
                <span
                  key={idx}
                  className={`w-[3px] h-full rounded-[1px] mic-meter-bar ${
                    listening ? 'bg-[#79C7A1]' : state === 'speaking' ? 'bg-[#F2DFB6]' : 'bg-[#6B7A96]'
                  }`}
                  style={{ transform: `scaleY(${scale.toFixed(2)})` }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
