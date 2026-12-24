import { Keyboard, X } from 'lucide-react';

interface ShortcutHelpModalProps {
  open: boolean;
  onClose: () => void;
}

const GROUPS = [
  {
    title: 'Everywhere',
    items: [
      { keys: '?', desc: 'Open this shortcut list' },
      { keys: 'Alt + 1', desc: 'Go to Home' },
      { keys: 'Alt + 2', desc: 'Go to Interview & Scenarios' },
      { keys: 'Alt + 3', desc: 'Go to Learn' },
      { keys: 'Alt + 4', desc: 'Go to Practice & Drills' },
      { keys: 'Alt + 5', desc: 'Go to Progress' },
    ],
  },
  {
    title: 'Interview Room',
    items: [
      { keys: 'Space', desc: 'Speak / Stop & submit' },
      { keys: 'R', desc: 'Repeat question' },
      { keys: 'S', desc: 'Speak slowly (0.78×)' },
      { keys: 'T', desc: 'Open / close typing box' },
      { keys: 'H', desc: 'Get a gentle hint' },
      { keys: 'N', desc: 'Skip to next question' },
      { keys: 'M', desc: 'Mute / unmute room sound' },
      { keys: 'Esc', desc: 'End interview (asks first)' },
    ],
  },
  {
    title: 'Real-Life Scenarios',
    items: [
      { keys: 'Space', desc: 'Speak / Stop & send' },
      { keys: 'R', desc: 'Replay last reply' },
      { keys: 'S', desc: 'Play slowly' },
      { keys: 'T', desc: 'Toggle typing box' },
      { keys: 'M', desc: 'Mute / unmute ambient sound' },
      { keys: 'Esc', desc: 'Leave scenario' },
    ],
  },
  {
    title: 'Login Screen',
    items: [
      { keys: 'Alt + N', desc: "I'm new" },
      { keys: 'Alt + B', desc: "I'm back" },
      { keys: 'Tab / Enter', desc: 'Move between fields / submit' },
    ],
  },
];

export function ShortcutHelpModal({ open, onClose }: ShortcutHelpModalProps) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center">
              <Keyboard className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display font-bold text-xl">Keyboard Shortcuts</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Single keys pause automatically while you are typing in a text box.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts"
            className="w-10 h-10 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {GROUPS.map((g) => (
            <div key={g.title} className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                {g.title}
              </h3>
              <ul className="space-y-1.5 text-sm">
                {g.items.map((it) => (
                  <li key={it.keys} className="flex items-center justify-between gap-2">
                    <span className="text-slate-600 dark:text-slate-300">{it.desc}</span>
                    <kbd className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 font-mono text-xs font-bold text-slate-800 dark:text-slate-200 shrink-0">
                      {it.keys}
                    </kbd>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
