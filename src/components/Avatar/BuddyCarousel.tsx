import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { BuddyId, CustomBuddyAsset } from '@/src/types';
import { BUDDY_LIST } from '@/src/constants/config';
import { BuddyAvatar } from './BuddyAvatar';

interface BuddyCarouselProps {
  selectedId: BuddyId;
  onSelect: (id: BuddyId) => void;
  accessory?: string;
  customBuddies?: CustomBuddyAsset[];
}

export function BuddyCarousel({
  selectedId,
  onSelect,
  accessory,
  customBuddies = [],
}: BuddyCarouselProps) {
  const idx = Math.max(
    0,
    BUDDY_LIST.findIndex((b) => b.id === selectedId)
  );
  const selected = BUDDY_LIST[idx];
  const dragStartX = useRef<number | null>(null);

  function prev() {
    const nextIdx = (idx - 1 + BUDDY_LIST.length) % BUDDY_LIST.length;
    onSelect(BUDDY_LIST[nextIdx].id);
  }

  function next() {
    const nextIdx = (idx + 1) % BUDDY_LIST.length;
    onSelect(BUDDY_LIST[nextIdx].id);
  }

  function onPointerDown(e: React.PointerEvent) {
    dragStartX.current = e.clientX;
  }

  function onPointerUp(e: React.PointerEvent) {
    if (dragStartX.current === null) return;
    const dx = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (dx > 40) prev();
    else if (dx < -40) next();
  }

  return (
    <div
      className="w-full select-none touch-pan-y"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        dragStartX.current = null;
      }}
    >
      <div className="flex items-center justify-center gap-3 sm:gap-7 py-2">
        <button
          type="button"
          onClick={prev}
          aria-label="Previous buddy"
          className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950 flex items-center justify-center transition-colors shrink-0 border border-slate-200/70 dark:border-slate-700"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center min-w-[220px] max-w-[300px] text-center">
          <BuddyAvatar
            buddyId={selected.id}
            activity="speaking"
            emotion="happy"
            size="xl"
            accessory={accessory}
            customBuddies={customBuddies}
          />
          <h2 className="font-display font-bold text-2xl mt-3">{selected.name}</h2>
          <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
            {selected.tagline}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-snug">
            {selected.personality || selected.catchphrase}
          </p>
          <p className="text-sm text-slate-700 dark:text-slate-300 mt-1.5 italic">
            “{selected.catchphrase}”
          </p>
        </div>

        <button
          type="button"
          onClick={next}
          aria-label="Next buddy"
          className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950 flex items-center justify-center transition-colors shrink-0 border border-slate-200/70 dark:border-slate-700"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Dot indicators */}
      <div className="flex justify-center gap-2 mt-2">
        {BUDDY_LIST.map((b, i) => (
          <button
            type="button"
            key={b.id}
            onClick={() => onSelect(b.id)}
            aria-label={`Choose ${b.name}`}
            className={`h-2.5 rounded-full transition-all ${
              i === idx ? 'w-7 bg-indigo-600' : 'w-2.5 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
