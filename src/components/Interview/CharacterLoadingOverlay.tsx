import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { AnimalId } from '@/src/constants/animalCast';
import { ThinLoadingBar } from '@/src/components/Common/ThinLoadingBar';

interface CharacterLoadingOverlayProps {
  animalId: AnimalId;
  reducedMotion?: boolean;
  progress?: number;
  stageLabel?: string;
  onRetry: () => void;
}

/**
 * Minimal interview loading state using the single thin loading bar.
 * Shows a quiet Retry button only if loading genuinely stalls past 8 seconds.
 */
export function CharacterLoadingOverlay({
  animalId,
  progress,
  stageLabel,
  onRetry,
}: CharacterLoadingOverlayProps) {
  const [stalled, setStalled] = useState(false);

  useEffect(() => {
    setStalled(false);
    const timer = window.setTimeout(() => setStalled(true), 8000);
    return () => window.clearTimeout(timer);
  }, [animalId]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white/95 dark:bg-[#0F172A]/95 px-4"
    >
      <ThinLoadingBar progress={progress} label={stageLabel || 'Loading interview'} />
      {stalled && (
        <div className="flex flex-col items-center gap-3 text-center">
          <p className="text-sm text-[#16243E] dark:text-[#F1F5F9]">Still loading. Check your connection and try again.</p>
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[44px] px-5 rounded-[8px] bg-[#0F766E] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      )}
    </div>
  );
}
