import { HilodudeLogo } from '@/src/components/Brand/HilodudeLogo';

interface ThinLoadingBarProps {
  /** Optional real progress percentage (0–100). If omitted, shows a smooth minimal indeterminate bar. */
  progress?: number;
  label?: string;
}

/**
 * Single clean loading view used across the entire app:
 * Logo + one thin horizontal progress bar, nothing else.
 * Tied to real progress (no fake delay) and respects prefers-reduced-motion.
 */
export function ThinLoadingBar({ progress, label }: ThinLoadingBarProps) {
  const hasProgress = typeof progress === 'number' && Number.isFinite(progress);
  const clamped = hasProgress ? Math.max(0, Math.min(100, Math.round(progress))) : 0;

  return (
    <div
      role="progressbar"
      aria-label={label || 'Loading'}
      aria-valuemin={hasProgress ? 0 : undefined}
      aria-valuemax={hasProgress ? 100 : undefined}
      aria-valuenow={hasProgress ? clamped : undefined}
      className="fixed inset-0 z-[140] bg-[var(--nb-paper)] flex flex-col items-center justify-center gap-4 px-6 pointer-events-none"
    >
      <HilodudeLogo size="sm" />
      <div className="h-[3px] w-44 max-w-[70vw] rounded-full bg-[#E2E8F0] dark:bg-[#1E293B] overflow-hidden">
        {hasProgress ? (
          <div
            className="h-full bg-[#0F766E] dark:bg-[#2DD4BF] transition-[width] duration-200 ease-out"
            style={{ width: `${clamped}%` }}
          />
        ) : (
          <div className="h-full w-1/3 bg-[#0F766E] dark:bg-[#2DD4BF] thin-loading-bar-indeterminate motion-reduce:w-1/2 motion-reduce:animate-none" />
        )}
      </div>
    </div>
  );
}
