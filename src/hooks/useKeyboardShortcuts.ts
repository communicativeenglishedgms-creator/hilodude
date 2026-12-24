import { useEffect } from 'react';

export interface ShortcutBinding {
  key: string; // e.g. ' ', 'r', 's', 'escape', '?'
  alt?: boolean;
  ctrl?: boolean;
  meta?: boolean;
  shift?: boolean;
  handler: (ev: KeyboardEvent) => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"]'));
}

/**
 * Registers keyboard shortcuts safely:
 * - Single-key shortcuts are strictly ignored inside input/textarea/select/contentEditable.
 * - Alt/Ctrl/Meta combinations still work so users can navigate quickly.
 */
export function useKeyboardShortcuts(bindings: ShortcutBinding[], enabled = true): void {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    const onKeyDown = (ev: KeyboardEvent) => {
      const pressed = ev.key.toLowerCase();
      const typing = isEditableTarget(ev.target);

      for (const b of bindings) {
        const wantAlt = Boolean(b.alt);
        const wantCtrl = Boolean(b.ctrl);
        const wantMeta = Boolean(b.meta);
        const matchKey = b.key.toLowerCase() === pressed;
        if (!matchKey) continue;
        if (ev.altKey !== wantAlt) continue;
        if (ev.ctrlKey !== wantCtrl) continue;
        if (ev.metaKey !== wantMeta) continue;
        if (b.shift !== undefined && ev.shiftKey !== b.shift) continue;

        const isModifierShortcut = wantAlt || wantCtrl || wantMeta;
        if (!isModifierShortcut && typing) {
          continue;
        }
        ev.preventDefault();
        b.handler(ev);
        return;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bindings, enabled]);
}
