import { useEffect, useState } from 'react';
import { CloudOff, RefreshCw, Wifi } from 'lucide-react';
import { useNetworkStatus } from '@/src/hooks/useNetworkStatus';
import {
  flushInterviewSaveQueue,
  subscribeInterviewSaveStatus,
  type SaveStatus,
} from '@/src/utils/interviewSaveQueue';

/**
 * Calm, zero-spinner connectivity strip shown only when offline, on a slow network,
 * or while queued answers are waiting to sync.
 */
export function OfflineBar() {
  const { isOnline, slowConnection } = useNetworkStatus();
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    return subscribeInterviewSaveStatus((status, info) => {
      setSaveStatus(status);
      setPendingCount(info.pendingCount);
    });
  }, []);

  if (isOnline && !slowConnection && saveStatus !== 'retry' && pendingCount === 0) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full border-b border-[var(--hd-rule)] bg-[#F2DFB6] dark:bg-[#3A3020] text-[#16243E] dark:text-[#F6F0E4] no-print"
    >
      <div className="max-w-[1320px] mx-auto px-3.5 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold">
        <span className="inline-flex items-center gap-2">
          {!isOnline ? (
            <CloudOff className="w-4 h-4 shrink-0 text-[#C83A28]" />
          ) : (
            <Wifi className="w-4 h-4 shrink-0 text-[#1D4ED8]" />
          )}
          {!isOnline
            ? 'Offline mode. Saved lessons and your answer queue stay on this device.'
            : pendingCount > 0 || saveStatus === 'retry'
              ? `${pendingCount || 1} saved ${pendingCount === 1 ? 'answer' : 'answers'} waiting to sync.`
              : 'Slow connection detected. Lite graphics and lower data mode are active.'}
        </span>

        {isOnline && (pendingCount > 0 || saveStatus === 'retry') && (
          <button
            type="button"
            onClick={() => void flushInterviewSaveQueue(true)}
            className="min-h-[36px] px-3 rounded-[6px] bg-[#16243E] text-[#F6F0E4] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry sync</span>
          </button>
        )}
      </div>
    </div>
  );
}
