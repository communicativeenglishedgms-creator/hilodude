import { useState } from 'react';
import { Check, Download, Trash2 } from 'lucide-react';
import {
  clearAllOfflinePacks,
  downloadOfflinePack,
  formatBytes,
  getDownloadedPacks,
  OFFLINE_PACK_CATALOG,
  removeOfflinePack,
  type DownloadedPackInfo,
  type OfflinePackId,
} from '@/src/utils/offlinePackManager';
import {
  readVideoQuality,
  saveVideoQuality,
  type VideoQualityPref,
} from '@/src/utils/deviceCapabilities';
import { usePWAInstall } from '@/src/hooks/useNetworkStatus';

export function OfflinePacksPanel() {
  const [downloaded, setDownloaded] = useState<Record<string, DownloadedPackInfo>>(() =>
    getDownloadedPacks(),
  );
  const [busyId, setBusyId] = useState<OfflinePackId | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [videoQuality, setVideoQuality] = useState<VideoQualityPref>(() => readVideoQuality());
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const totalBytes = Object.values(downloaded).reduce((sum, p) => sum + (p?.bytes || 0), 0);

  async function handleDownload(id: OfflinePackId) {
    setBusyId(id);
    setStatusMsg('');
    try {
      const info = await downloadOfflinePack(id);
      setDownloaded((prev) => ({ ...prev, [id]: info }));
      setStatusMsg(`Saved for offline use (${formatBytes(info.bytes)}).`);
    } catch {
      setStatusMsg('Could not save this pack on your device. Check storage space and retry.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(id: OfflinePackId) {
    setBusyId(id);
    try {
      await removeOfflinePack(id);
      setDownloaded((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      setStatusMsg('Removed pack from offline storage.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleClearAll() {
    await clearAllOfflinePacks();
    setDownloaded({});
    setStatusMsg('Cleared all offline lesson packs.');
  }

  function handleQuality(next: VideoQualityPref) {
    setVideoQuality(next);
    saveVideoQuality(next);
    setStatusMsg(
      next === 'low'
        ? 'Cinema video quality set to Low data (360p preferred).'
        : next === 'standard'
          ? 'Cinema video quality set to Standard.'
          : 'Cinema video quality set to Auto based on network speed.',
    );
  }

  return (
    <section
      aria-labelledby="offline-packs-heading"
      className="nb-surface border border-[var(--hd-rule)] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 id="offline-packs-heading" className="font-display font-bold text-xl sm:text-2xl text-[var(--nb-ink)]">
            Offline packs and data saver
          </h2>
          <p className="text-sm text-[var(--nb-ink-soft)]">
            Save lesson text on this device to study without mobile data. Total saved: <span className="font-mono-num font-bold text-[var(--nb-ink)]">{formatBytes(totalBytes)}</span>.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={() => void install()}
              className="min-h-[48px] px-4 btn-primary text-sm inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Install app</span>
            </button>
          )}
          {!isInstalled && !isInstallable && isIOS && (
            <button
              type="button"
              onClick={() => setShowIOSGuide((s) => !s)}
              className="min-h-[48px] px-4 btn-secondary text-sm"
            >
              Install on iPhone
            </button>
          )}
          {totalBytes > 0 && (
            <button
              type="button"
              onClick={() => void handleClearAll()}
              className="min-h-[48px] px-4 btn-secondary text-sm inline-flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>Clear packs</span>
            </button>
          )}
        </div>
      </div>

      {showIOSGuide && (
        <p className="p-3.5 rounded-[8px] bg-[var(--nb-paper)] border border-[var(--hd-rule)] text-sm text-[var(--nb-ink)]">
          Tap the Share button in Safari, then choose Add to Home Screen to open HILO DUDE offline like an app.
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {OFFLINE_PACK_CATALOG.map((pack) => {
          const saved = downloaded[pack.id];
          const busy = busyId === pack.id;
          return (
            <div
              key={pack.id}
              className="rounded-[8px] bg-[var(--nb-paper)] border border-[var(--hd-rule)] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display font-bold text-base text-[var(--nb-ink)]">{pack.title}</h3>
                  <span className="text-xs font-mono-num text-[var(--nb-ink-soft)] shrink-0">
                    {saved ? formatBytes(saved.bytes) : pack.itemCountLabel}
                  </span>
                </div>
                <p className="text-sm text-[var(--nb-ink-soft)] leading-snug">{pack.description}</p>
              </div>

              <div className="flex items-center gap-2">
                {saved ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2A6049] dark:text-[#79C7A1]">
                      <Check className="w-4 h-4" />
                      Saved offline
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRemove(pack.id)}
                      className="ml-auto min-h-[44px] px-3.5 btn-secondary text-xs"
                    >
                      Remove
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleDownload(pack.id)}
                    className="w-full sm:w-auto min-h-[48px] px-4 btn-secondary text-sm inline-flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>{busy ? 'Saving pack…' : 'Download pack'}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Video quality selector */}
      <div className="pt-3 border-t border-[var(--hd-rule)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="font-display font-bold text-base text-[var(--nb-ink)]">Cinema video quality</p>
          <p className="text-sm text-[var(--nb-ink-soft)]">Choose lower quality to save mobile data on slow networks.</p>
        </div>
        <div className="flex items-center gap-1.5 p-1 rounded-[8px] bg-[var(--nb-paper-muted)] shrink-0">
          {(
            [
              ['low', 'Low data'],
              ['auto', 'Auto'],
              ['standard', 'Standard'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => handleQuality(val)}
              aria-pressed={videoQuality === val}
              className={`min-h-[44px] px-3.5 rounded-[6px] text-sm font-bold whitespace-nowrap cursor-pointer transition-colors ${
                videoQuality === val
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-[var(--nb-ink-soft)] hover:text-[var(--nb-ink)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {statusMsg && (
        <p role="status" className="text-sm font-bold text-[var(--nb-ink)]">
          {statusMsg}
        </p>
      )}
    </section>
  );
}
