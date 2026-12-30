import { useMemo, useState } from 'react';
import { Eye, EyeOff, Search } from 'lucide-react';
import { ILLUSTRATED_WORDS } from '@/src/constants/illustratedWordBank';
import { WordIllustration } from '@/src/components/WordOfTheDay/WordIllustration';
import type { AppSettings } from '@/src/types';
import { DataService } from '@/src/services/DataService';
import { useAppStore } from '@/src/store/useAppStore';

interface AdminWordsTabProps {
  settings: AppSettings;
  onSettingsUpdated: (next: AppSettings) => void;
}

/**
 * Admin preview & hide/show manager for all 64 illustrated Word of the Day entries.
 * Lazy-mounts SVG scenes as you scroll so the full gallery stays snappy.
 */
export function AdminWordsTab({ settings, onSettingsUpdated }: AdminWordsTabProps) {
  const pushToast = useAppStore((s) => s.pushToast);
  const setGlobalSettings = useAppStore((s) => s.setSettings);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'visible' | 'hidden'>('all');
  const [savingId, setSavingId] = useState<string | null>(null);

  const hiddenSet = useMemo(
    () => new Set((settings.hiddenWordIds || []).map((id) => id.trim().toLowerCase())),
    [settings.hiddenWordIds]
  );

  const hiddenCount = useMemo(
    () => ILLUSTRATED_WORDS.filter((w) => hiddenSet.has(w.id.toLowerCase())).length,
    [hiddenSet]
  );
  const visibleCount = ILLUSTRATED_WORDS.length - hiddenCount;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ILLUSTRATED_WORDS.filter((w) => {
      const isHidden = hiddenSet.has(w.id.toLowerCase());
      if (filter === 'visible' && isHidden) return false;
      if (filter === 'hidden' && !isHidden) return false;
      if (!q) return true;
      return (
        w.word.toLowerCase().includes(q) ||
        w.meaning.toLowerCase().includes(q) ||
        w.tamil.toLowerCase().includes(q)
      );
    });
  }, [query, filter, hiddenSet]);

  async function toggleWordVisibility(wordId: string, wordLabel: string) {
    const isHidden = hiddenSet.has(wordId.toLowerCase());
    if (!isHidden && visibleCount <= 1) {
      pushToast('At least 1 word must stay visible for learners.', 'warning');
      return;
    }

    const current = settings.hiddenWordIds || [];
    const nextHidden = isHidden
      ? current.filter((id) => id.trim().toLowerCase() !== wordId.toLowerCase())
      : Array.from(new Set([...current, wordId]));

    const nextSettings: AppSettings = { ...settings, hiddenWordIds: nextHidden };
    setSavingId(wordId);
    try {
      const res = await DataService.saveSettings(nextSettings);
      const saved = res.settings || nextSettings;
      onSettingsUpdated(saved);
      setGlobalSettings(saved);
      pushToast(
        isHidden ? `“${wordLabel}” is now visible.` : `“${wordLabel}” is now hidden from learners.`,
        'success'
      );
    } catch {
      pushToast('Could not save word visibility.', 'error');
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            Word of the Day Gallery
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {visibleCount} visible · {hiddenCount} hidden · {ILLUSTRATED_WORDS.length} total checked pictures
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search words…"
              className="w-full min-h-[48px] pl-10 pr-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            {(
              [
                ['all', `All (${ILLUSTRATED_WORDS.length})`],
                ['visible', `Visible (${visibleCount})`],
                ['hidden', `Hidden (${hiddenCount})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  filter === id
                    ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map((item) => {
          const isHidden = hiddenSet.has(item.id.toLowerCase());
          const busy = savingId === item.id;
          return (
            <article
              key={item.id}
              className={`rounded-2xl bg-white dark:bg-slate-900 border-2 p-3.5 flex flex-col gap-3 transition-opacity ${
                isHidden
                  ? 'border-rose-300 dark:border-rose-800 opacity-70'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <WordIllustration
                sceneId={item.sceneId}
                chunk={item.chunk}
                label={`${item.word}: ${item.meaning}`}
                bgDay={item.bgDay}
                bgNight={item.bgNight}
                eager={false}
              />

              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display font-bold text-xl capitalize text-slate-900 dark:text-white truncate">
                    {item.word}
                  </h4>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-lg shrink-0 ${
                      isHidden
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    }`}
                  >
                    {isHidden ? 'Hidden' : 'Visible'}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {item.meaning}
                </p>
                <p className="text-xs text-teal-700 dark:text-teal-300 font-tamil">{item.tamil}</p>
                <p className="text-[11px] italic text-slate-500 dark:text-slate-400">
                  “{item.example}”
                </p>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => void toggleWordVisibility(item.id, item.word)}
                className={`min-h-[48px] w-full rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 ${
                  isHidden
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:border-rose-300'
                }`}
              >
                {isHidden ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                <span>{busy ? 'Saving…' : isHidden ? 'Show word' : 'Hide word'}</span>
              </button>
            </article>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
          No words match your search.
        </div>
      )}
    </div>
  );
}
