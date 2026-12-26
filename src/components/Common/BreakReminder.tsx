import { useEffect, useState } from 'react';
import { Coffee, X } from 'lucide-react';

const PREF_KEY = 'hilodude_break_reminders_enabled';
const INTERVAL_MS = 20 * 60 * 1000; // Gentle 20-minute stretch reminder

/**
 * Calm, switchable wellbeing break reminder with zero guilt messaging.
 */
export function BreakReminder() {
  const [enabled, setEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      return window.localStorage.getItem(PREF_KEY) !== '0';
    } catch {
      return true;
    }
  });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const id = window.setInterval(() => {
      if (!document.hidden) {
        setOpen(true);
      }
    }, INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [enabled]);

  function turnOff() {
    setEnabled(false);
    setOpen(false);
    try {
      window.localStorage.setItem(PREF_KEY, '0');
    } catch {
      // ignore storage errors
    }
  }

  if (!open || !enabled) return null;

  return (
    <div
      role="dialog"
      aria-label="Friendly break reminder"
      className="fixed bottom-24 md:bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-50 sm:max-w-sm rounded-3xl bg-white dark:bg-slate-900 border-2 border-teal-300 dark:border-teal-700 p-5 shadow-2xl space-y-3 no-print"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-300 flex items-center justify-center shrink-0">
            <Coffee className="w-5 h-5" />
          </span>
          <div>
            <p className="font-display font-bold text-base">Quick stretch break?</p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              You have been practicing for 20 minutes. Sip water and rest your eyes for a moment.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close reminder"
          className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="min-h-[44px] flex-1 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
        >
          Okay, keep going
        </button>
        <button
          type="button"
          onClick={turnOff}
          className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          Turn off reminders
        </button>
      </div>
    </div>
  );
}
