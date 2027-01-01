import type { KeyboardEvent } from 'react';

interface BookshelfLesson {
  id: string;
  title: string;
  completed: boolean;
  courseIndex: number;
}

interface LearnBookshelfProps {
  lessons: BookshelfLesson[];
  onOpenLesson: (id: string) => void;
  onContinueNext?: () => void;
  nextTitle?: string;
}

const SPINE_COLORS = ['#1D4ED8', '#16243E', '#C83A28', '#B87A19', '#2F6B4F', '#3A6B9C'];

/**
 * Illustrated study bookshelf that fills book-by-book as lessons are completed.
 * Zero mascots, zero gradients, zero blur/glow. Every book spine is clickable
 * and keyboard accessible.
 */
export function LearnBookshelf({
  lessons,
  onOpenLesson,
  onContinueNext,
  nextTitle,
}: LearnBookshelfProps) {
  const completedCount = lessons.filter((l) => l.completed).length;
  const totalCount = Math.max(1, lessons.length);
  const topRow = lessons.slice(0, 12);
  const bottomRow = lessons.slice(12, 24);

  const handleKey = (id: string) => (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpenLesson(id);
    }
  };

  return (
    <div className="rounded-[6px] border border-[var(--hd-rule)] bg-[var(--nb-paper-card)] overflow-hidden">
      <div className="px-4 sm:px-6 py-4 bg-[var(--nb-paper-muted)] border-b border-[var(--hd-rule)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold font-mono-num text-[var(--nb-ink-soft)]">
            STUDY BOOKSHELF
          </p>
          <h2 className="font-display font-bold text-xl sm:text-2xl text-[var(--nb-ink)]">
            {completedCount} of {totalCount} lessons on your shelf
          </h2>
        </div>

        {onContinueNext && nextTitle && (
          <button
            type="button"
            onClick={onContinueNext}
            className="min-h-[48px] px-4 btn-primary text-sm font-bold whitespace-nowrap"
          >
            Resume: {nextTitle}
          </button>
        )}
      </div>

      <div className="p-3 sm:p-5 bg-[#F2DFB6]/55 dark:bg-[#221F1A]">
        <svg
          viewBox="0 0 760 220"
          className="w-full h-auto block select-none"
          role="img"
          aria-label={`Bookshelf progress showing ${completedCount} of ${totalCount} lessons completed.`}
        >
          {/* Outer cabinet */}
          <rect x="10" y="8" width="740" height="204" rx="4" fill="#FFFBF3" stroke="#16243E" strokeWidth="4" />
          {/* Top shelf interior */}
          <rect x="22" y="20" width="716" height="80" fill="#F2E7CF" />
          {/* Shelf plank */}
          <rect x="10" y="100" width="740" height="12" fill="#8E5A33" stroke="#16243E" strokeWidth="3" />
          {/* Bottom shelf interior */}
          <rect x="22" y="112" width="716" height="84" fill="#F2E7CF" />
          {/* Bottom base */}
          <rect x="10" y="196" width="740" height="16" fill="#6F4425" stroke="#16243E" strokeWidth="3" />

          {/* Top shelf books (1–12) */}
          {topRow.map((lesson, i) => {
            const x = 36 + i * 58;
            const height = 58 + (i % 3) * 6;
            const y = 100 - height;
            const fill = lesson.completed
              ? SPINE_COLORS[lesson.courseIndex % SPINE_COLORS.length]
              : '#E5DAC2';
            const stroke = lesson.completed ? '#16243E' : '#8A7E6B';
            return (
              <g
                key={lesson.id}
                role="button"
                tabIndex={0}
                aria-label={`${lesson.title} (${lesson.completed ? 'completed' : 'not completed'})`}
                onClick={() => onOpenLesson(lesson.id)}
                onKeyDown={handleKey(lesson.id)}
                className="cursor-pointer transition-opacity duration-150 hover:opacity-80 focus:outline-none"
              >
                <rect x={x} y={y} width="46" height={height} rx="2" fill={fill} stroke={stroke} strokeWidth="2" />
                <line x1={x + 6} y1={y + 10} x2={x + 40} y2={y + 10} stroke={lesson.completed ? '#FFFBF3' : '#9B8F7A'} strokeWidth="2" opacity="0.7" />
                <text
                  x={x + 23}
                  y={y + height / 2 + 6}
                  textAnchor="middle"
                  fill={lesson.completed ? '#FFFBF3' : '#16243E'}
                  fontSize="12"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {i + 1}
                </text>
              </g>
            );
          })}

          {/* Bottom shelf books (13–24) */}
          {bottomRow.map((lesson, i) => {
            const x = 36 + i * 58;
            const height = 60 + ((i + 1) % 3) * 6;
            const y = 196 - height;
            const fill = lesson.completed
              ? SPINE_COLORS[lesson.courseIndex % SPINE_COLORS.length]
              : '#E5DAC2';
            const stroke = lesson.completed ? '#16243E' : '#8A7E6B';
            return (
              <g
                key={lesson.id}
                role="button"
                tabIndex={0}
                aria-label={`${lesson.title} (${lesson.completed ? 'completed' : 'not completed'})`}
                onClick={() => onOpenLesson(lesson.id)}
                onKeyDown={handleKey(lesson.id)}
                className="cursor-pointer transition-opacity duration-150 hover:opacity-80 focus:outline-none"
              >
                <rect x={x} y={y} width="46" height={height} rx="2" fill={fill} stroke={stroke} strokeWidth="2" />
                <line x1={x + 6} y1={y + 10} x2={x + 40} y2={y + 10} stroke={lesson.completed ? '#FFFBF3' : '#9B8F7A'} strokeWidth="2" opacity="0.7" />
                <text
                  x={x + 23}
                  y={y + height / 2 + 6}
                  textAnchor="middle"
                  fill={lesson.completed ? '#FFFBF3' : '#16243E'}
                  fontSize="12"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {i + 13}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-semibold text-[var(--nb-ink-soft)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-[2px] bg-[#1D4ED8] border border-[#16243E]" aria-hidden="true" />
            Filled spine = completed lesson
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-[2px] bg-[#E5DAC2] border border-[#8A7E6B]" aria-hidden="true" />
            Outline spine = ready to study
          </span>
        </div>
      </div>
    </div>
  );
}
