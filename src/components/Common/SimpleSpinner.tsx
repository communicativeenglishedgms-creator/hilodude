interface SimpleSpinnerProps {
  label?: string;
  fullScreen?: boolean;
}

export function SimpleSpinner({ label, fullScreen = false }: SimpleSpinnerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={
        fullScreen
          ? 'min-h-[100dvh] w-full flex flex-col items-center justify-center gap-3 bg-[#FFFBF3] dark:bg-[#141A24] text-[#16243E] dark:text-[#F6F0E4]'
          : 'py-12 w-full flex flex-col items-center justify-center gap-2.5 text-[#5A6475] dark:text-[#B9C1CE]'
      }
    >
      <span
        aria-hidden="true"
        className="h-6 w-6 rounded-full border-2 border-current border-t-transparent animate-spin"
      />
      {label && <span className="text-sm font-medium">{label}</span>}
    </div>
  );
}
