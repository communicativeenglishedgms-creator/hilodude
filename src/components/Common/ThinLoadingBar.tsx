interface ThinLoadingBarProps {
  /** Optional real progress percentage (0–100). If omitted, shows a smooth indeterminate sweep. */
  progress?: number;
  label?: string;
}

/**
 * Single minimal, thin horizontal loading bar shared across the entire app.
 * Respects prefers-reduced-motion and pauses when the tab is hidden.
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
      className="fixed top-0 inset-x-0 z-[140] pointer-events-none"
    >
      <div className="h-[3px] w-full bg-[#E2E8F0] dark:bg-[#1E293B] overflow-hidden">
        {hasProgress ? (
          <div
            className="h-full bg-[#0F766E] transition-[width] duration-200 ease-out"
            style={{ width: `${clamped}%` }}
          />
        ) : (
          <div className="h-full w-1/3 bg-[#0F766E] thin-loading-bar-indeterminate" />
        )}
      </div>
    </div>
  );
}
