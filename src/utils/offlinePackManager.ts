export type OfflinePackId = 'core-lessons' | 'real-life-talk' | 'tamil-phrases' | 'word-archive';

export interface OfflinePackMeta {
  id: OfflinePackId;
  title: string;
  description: string;
  itemCountLabel: string;
}

export interface DownloadedPackInfo {
  id: OfflinePackId;
  bytes: number;
  downloadedAt: string;
}

const CACHE_NAME = 'hilodude-lesson-packs-v1';
const META_KEY = 'hilodude_offline_packs_v1';

export const OFFLINE_PACK_CATALOG: OfflinePackMeta[] = [
  {
    id: 'core-lessons',
    title: 'Core English Lessons',
    description: 'Grammar rules, golden-rule summaries, examples, and review exercises.',
    itemCountLabel: '24 lessons',
  },
  {
    id: 'real-life-talk',
    title: 'Real-Life Talk Scenarios',
    description: 'Everyday conversation dialogues, goals, and key phrase prompts.',
    itemCountLabel: '20 scenarios',
  },
  {
    id: 'tamil-phrases',
    title: 'Tamil to English Pack',
    description: 'Tamil sentence patterns, Tanglish pronunciation, and memory tips.',
    itemCountLabel: 'Core phrase bank',
  },
  {
    id: 'word-archive',
    title: 'Word of the Day Archive',
    description: 'Words, simple meanings, Tamil meanings, and example sentences.',
    itemCountLabel: 'Illustrated bank',
  },
];

function readMeta(): Record<string, DownloadedPackInfo> {
  try {
    const raw = window.localStorage.getItem(META_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeMeta(map: Record<string, DownloadedPackInfo>): void {
  try {
    window.localStorage.setItem(META_KEY, JSON.stringify(map));
  } catch {
    // ignore quota issues
  }
}

export function getDownloadedPacks(): Record<string, DownloadedPackInfo> {
  return readMeta();
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

async function loadPackPayload(id: OfflinePackId): Promise<unknown> {
  if (id === 'core-lessons') {
    const mod = await import('@/src/constants/grammarLessons');
    return { id, lessons: mod.GRAMMAR_LESSONS, courses: mod.GRAMMAR_COURSES };
  }
  if (id === 'real-life-talk') {
    const mod = await import('@/src/constants/scenarios');
    return { id, scenarios: mod.REAL_LIFE_SCENARIOS };
  }
  if (id === 'tamil-phrases') {
    const mod = await import('@/src/constants/tamilEnglishBank');
    return { id, categories: mod.TAMIL_CATEGORIES, entries: mod.TAMIL_ENGLISH_ENTRIES };
  }
  const mod = await import('@/src/constants/illustratedWordBank');
  return { id, words: mod.ILLUSTRATED_WORDS };
}

export async function downloadOfflinePack(id: OfflinePackId): Promise<DownloadedPackInfo> {
  const payload = await loadPackPayload(id);
  const serialized = JSON.stringify(payload);
  const bytes = new Blob([serialized]).size;

  if (typeof window !== 'undefined' && 'caches' in window) {
    const cache = await window.caches.open(CACHE_NAME);
    await cache.put(
      `/__offline_packs/${id}.json`,
      new Response(serialized, {
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }),
    );
  } else if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
    globalThis.localStorage.setItem(`hilodude_pack_data_${id}`, serialized);
  }

  const info: DownloadedPackInfo = {
    id,
    bytes,
    downloadedAt: new Date().toISOString(),
  };
  const map = readMeta();
  map[id] = info;
  writeMeta(map);
  return info;
}

export async function removeOfflinePack(id: OfflinePackId): Promise<void> {
  if (typeof window !== 'undefined' && 'caches' in window) {
    const cache = await window.caches.open(CACHE_NAME);
    await cache.delete(`/__offline_packs/${id}.json`);
  }
  try {
    window.localStorage.removeItem(`hilodude_pack_data_${id}`);
  } catch {
    // ignore
  }
  const map = readMeta();
  delete map[id];
  writeMeta(map);
}

export async function readOfflinePack<T = unknown>(id: OfflinePackId): Promise<T | null> {
  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const cache = await window.caches.open(CACHE_NAME);
      const hit = await cache.match(`/__offline_packs/${id}.json`);
      if (hit) return (await hit.json()) as T;
    }
    const raw = window.localStorage.getItem(`hilodude_pack_data_${id}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function clearAllOfflinePacks(): Promise<void> {
  if (typeof window !== 'undefined' && 'caches' in window) {
    await window.caches.delete(CACHE_NAME);
  }
  for (const pack of OFFLINE_PACK_CATALOG) {
    try {
      window.localStorage.removeItem(`hilodude_pack_data_${pack.id}`);
    } catch {
      // ignore
    }
  }
  writeMeta({});
}
