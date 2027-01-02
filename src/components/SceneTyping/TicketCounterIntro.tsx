import { useEffect, useState } from 'react';
import { Scissors, SkipForward, Ticket } from 'lucide-react';
import { isLowEndDevice, prefersReducedMotion } from '@/src/utils/deviceCapabilities';

const SEEN_TICKET_COUNTER_KEY = 'hilodude_cinema_ticket_seen_v1';

interface TicketCounterIntroProps {
  levelTitle: string;
  ticketNumber: string;
  genre: string;
  lineCount: number;
  onTearDone: () => void;
}

/**
 * Tamil Nadu single-screen FDFS ticket counter intro.
 * Prints the chosen level as a theatre ticket; tap to tear so the hall doors open.
 * Skippable anytime and shorter after the learner's first visit.
 */
export function TicketCounterIntro({
  levelTitle,
  ticketNumber,
  genre,
  lineCount,
  onTearDone,
}: TicketCounterIntroProps) {
  const still = prefersReducedMotion() || isLowEndDevice();
  const [hasSeenBefore] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SEEN_TICKET_COUNTER_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [tearing, setTearing] = useState(false);

  const finish = () => {
    try {
      localStorage.setItem(SEEN_TICKET_COUNTER_KEY, '1');
    } catch {
      // ignore storage errors
    }
    onTearDone();
  };

  // Shorter automatic tear on repeat visits (zero forced long wait)
  useEffect(() => {
    if (!hasSeenBefore) return;
    const t = window.setTimeout(() => {
      setTearing(true);
      const t2 = window.setTimeout(finish, still ? 80 : 320);
      return () => window.clearTimeout(t2);
    }, still ? 120 : 520);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasSeenBefore, still]);

  const handleTear = () => {
    if (tearing) return;
    setTearing(true);
    window.setTimeout(finish, still ? 60 : 380);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Theatre ticket counter"
      className="fixed inset-0 z-[70] bg-[#16080A] text-[#F5E6C8] flex flex-col items-center justify-center p-4"
    >
      <div className="w-full max-w-md space-y-5 text-center">
        {/* Counter Header Sign */}
        <div className="space-y-1">
          <p className="font-tamil text-sm font-bold text-[#D4AF6A] tracking-wide">
            டிக்கெட் கவுண்டர் · முதல் நாள் முதல் காட்சி
          </p>
          <p className="text-xs uppercase tracking-[0.2em] text-[#CBB593] font-bold">
            Single Screen Entry
          </p>
        </div>

        {/* Perforated Theatre Ticket */}
        <button
          type="button"
          onClick={handleTear}
          className={`group relative w-full text-left flex rounded-[10px] overflow-hidden border-2 border-[#D4AF6A] bg-[#2D1418] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A] ${
            still ? '' : 'transition-transform duration-300'
          } ${tearing ? 'scale-[0.98]' : 'hover:-translate-y-0.5'}`}
        >
          {/* Main ticket body */}
          <div className="flex-1 p-5 space-y-2.5 border-r-2 border-dashed border-[#D4AF6A]/65">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono-num font-bold text-[#D4AF6A]">
                <Ticket className="w-4 h-4" />
                SHOW #{ticketNumber}
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#CBB593]">
                {genre || 'Cinema'}
              </span>
            </div>
            <h2 className="font-display font-bold text-xl sm:text-2xl text-[#F5E6C8] leading-tight">
              {levelTitle}
            </h2>
            <p className="text-xs text-[#E4CFA8]">
              {lineCount} timed lines · Balcony Seat · Sound optional
            </p>
          </div>

          {/* Tear-off stub */}
          <div
            className={`w-24 shrink-0 bg-[#4A121C] flex flex-col items-center justify-center p-2 gap-1.5 ${
              still ? '' : 'transition-transform duration-300 origin-top-left'
            } ${tearing ? 'translate-x-4 translate-y-3 rotate-12 opacity-0' : ''}`}
          >
            <Scissors className="w-5 h-5 text-[#D4AF6A]" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#F5E6C8]">
              Tap to Tear
            </span>
          </div>
        </button>

        {/* Actions */}
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleTear}
            className="min-h-[46px] px-6 rounded-[8px] bg-[#D4AF6A] hover:bg-[#E2C282] text-[#1A090C] font-display font-bold text-sm cursor-pointer transition-colors"
          >
            Tear Ticket &amp; Enter Hall
          </button>
          <button
            type="button"
            onClick={finish}
            className="min-h-[46px] px-4 rounded-[8px] border border-[#6E4736] text-[#E4CFA8] hover:text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>Skip</span>
          </button>
        </div>
      </div>
    </div>
  );
}
