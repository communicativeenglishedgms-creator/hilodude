import { useMemo, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import type { MangaPalette, RecallItem } from '@/src/data/mangaStoryTypes';
import { markRecallReviewed, readRecallItems } from '@/src/utils/mangaStorage';

interface MangaRecallViewProps {
  lessonId?: string;
  palette: MangaPalette;
  onRecallChanged: () => void;
}

function formatDueText(item: RecallItem, now: number): string {
  const diffMs = item.dueAt - now;
  if (diffMs <= 0) return 'Due now';
  const days = Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
  return days === 1 ? 'Due tomorrow' : `Due in ${days} days`;
}

export function MangaRecallView({ lessonId, palette, onRecallChanged }: MangaRecallViewProps) {
  const [items, setItems] = useState<RecallItem[]>(() => readRecallItems());
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const now = Date.now();

  const filtered = useMemo(
    () => items.filter((it) => !lessonId || it.lessonId === lessonId),
    [items, lessonId]
  );

  const dueItems = filtered.filter((it) => it.dueAt <= now);
  const upcomingItems = filtered.filter((it) => it.dueAt > now);

  function handleGrade(key: string, remembered: boolean) {
    const updated = markRecallReviewed(key, remembered);
    setItems(updated);
    onRecallChanged();
  }

  return (
    <div className="w-full space-y-8">
      <div className="space-y-1.5">
        <h3 className="font-display font-bold text-xl sm:text-2xl" style={{ color: palette.ink }}>
          Recall after 1, 3 and 7 days
        </h3>
        <p className="text-base leading-relaxed max-w-[65ch]" style={{ color: palette.muted }}>
          Every missed sentence from Practise lands here automatically. Review it after 1 day, then 3 days, then 7 days until it feels natural.
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="py-8" style={{ borderTop: `2px solid ${palette.rule}`, borderBottom: `2px solid ${palette.rule}` }}>
          <p className="text-lg font-bold" style={{ color: palette.ink }}>
            Nothing waiting for recall yet
          </p>
          <p className="text-base mt-1" style={{ color: palette.muted }}>
            Try the speech bubble and grammar checks in Practise — any tricky sentence will automatically appear here for 1, 3, and 7-day review.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {dueItems.length > 0 && (
            <div className="space-y-4">
              <p className="text-sm font-bold" style={{ color: palette.accent }}>
                Ready to review now · {dueItems.length}
              </p>
              {dueItems.map((item) => {
                const open = Boolean(revealedKeys[item.key]);
                return (
                  <div
                    key={item.key}
                    className="py-5 space-y-3"
                    style={{ borderTop: `2px solid ${palette.rule}` }}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm" style={{ color: palette.muted }}>
                      <span>{item.lessonTitle}</span>
                      <span>Step {item.intervalDays}d · {formatDueText(item, now)}</span>
                    </div>
                    <p className="text-lg font-bold leading-snug" style={{ color: palette.ink }}>
                      {item.prompt}
                    </p>

                    {!open ? (
                      <button
                        type="button"
                        onClick={() => setRevealedKeys((p) => ({ ...p, [item.key]: true }))}
                        className="min-h-[44px] px-5 py-2 font-bold text-sm cursor-pointer"
                        style={{ backgroundColor: palette.panel, color: palette.ink, borderBottom: `2px solid ${palette.rule}` }}
                      >
                        Reveal answer
                      </button>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-base sm:text-lg font-bold" style={{ color: '#256B45' }}>
                          {item.answer}
                        </p>
                        <p className="text-sm sm:text-base" style={{ color: palette.muted }}>
                          {item.explanation}
                        </p>
                        <div className="flex flex-wrap gap-3">
                          <button
                            type="button"
                            onClick={() => handleGrade(item.key, true)}
                            className="min-h-[44px] px-5 py-2 font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                            style={{ backgroundColor: '#256B45', color: '#FFFFFF' }}
                          >
                            <Check className="w-4 h-4" />
                            <span>Remembered it</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleGrade(item.key, false)}
                            className="min-h-[44px] px-5 py-2 font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                            style={{ backgroundColor: palette.panel, color: palette.ink }}
                          >
                            <RotateCcw className="w-4 h-4" />
                            <span>Repeat tomorrow</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {upcomingItems.length > 0 && (
            <div className="space-y-3 pt-2">
              <p className="text-sm font-bold" style={{ color: palette.muted }}>
                Scheduled next · {upcomingItems.length}
              </p>
              {upcomingItems.map((item) => {
                const open = Boolean(revealedKeys[item.key]);
                return (
                  <div
                    key={item.key}
                    className="py-4 space-y-2"
                    style={{ borderTop: `1px solid ${palette.rule}` }}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm" style={{ color: palette.muted }}>
                      <span>{item.lessonTitle}</span>
                      <span>{item.intervalDays}-day step · {formatDueText(item, now)}</span>
                    </div>
                    <p className="text-base font-bold" style={{ color: palette.ink }}>
                      {item.prompt}
                    </p>
                    <button
                      type="button"
                      onClick={() => setRevealedKeys((p) => ({ ...p, [item.key]: !p[item.key] }))}
                      className="text-sm font-bold underline underline-offset-4 cursor-pointer"
                      style={{ color: palette.ink }}
                    >
                      {open ? 'Hide' : 'Practice early'}
                    </button>
                    {open && (
                      <div className="space-y-2 pt-1">
                        <p className="text-base font-bold" style={{ color: '#256B45' }}>{item.answer}</p>
                        <p className="text-sm" style={{ color: palette.muted }}>{item.explanation}</p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleGrade(item.key, true)}
                            className="min-h-[42px] px-4 py-1.5 font-bold text-sm cursor-pointer"
                            style={{ backgroundColor: '#256B45', color: '#FFFFFF' }}
                          >
                            Got it
                          </button>
                          <button
                            type="button"
                            onClick={() => handleGrade(item.key, false)}
                            className="min-h-[42px] px-4 py-1.5 font-bold text-sm cursor-pointer"
                            style={{ backgroundColor: palette.panel, color: palette.ink }}
                          >
                            Reset to 1 day
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
