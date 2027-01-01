import type { CustomPdfLesson, RecallItem } from '@/src/data/mangaStoryTypes';

const DB_NAME = 'hilodude_manga_story_v1';
const DB_VERSION = 1;
const STORE_PANELS = 'panel_images';
const STORE_CUSTOM = 'custom_lessons';
const RECALL_STORAGE_KEY = 'hilodude_manga_recall_v1';
const COMPLETED_STORAGE_KEY = 'hilodude_manga_completed_v1';
const DAY_MS = 24 * 60 * 60 * 1000;

function openMangaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PANELS)) {
        db.createObjectStore(STORE_PANELS);
      }
      if (!db.objectStoreNames.contains(STORE_CUSTOM)) {
        db.createObjectStore(STORE_CUSTOM, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Database open failed'));
  });
}

/**
 * Compresses any uploaded image File or HTMLCanvasElement to a lightweight WebP data URL
 * (falls back to JPEG if the browser does not support WebP canvas encoding).
 */
export async function compressToWebpDataUrl(
  source: File | HTMLCanvasElement,
  maxWidth = 960,
  quality = 0.78
): Promise<string> {
  let canvas: HTMLCanvasElement;
  if (source instanceof HTMLCanvasElement) {
    canvas = document.createElement('canvas');
    const ratio = source.width > maxWidth ? maxWidth / source.width : 1;
    canvas.width = Math.max(1, Math.round(source.width * ratio));
    canvas.height = Math.max(1, Math.round(source.height * ratio));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  } else {
    const objectUrl = URL.createObjectURL(source);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Could not read image'));
        el.src = objectUrl;
      });
      canvas = document.createElement('canvas');
      const ratio = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
      canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  const webp = canvas.toDataURL('image/webp', quality);
  if (webp.startsWith('data:image/webp')) return webp;
  return canvas.toDataURL('image/jpeg', quality);
}

export async function savePanelImage(lessonId: string, panelId: string, dataUrl: string): Promise<void> {
  const db = await openMangaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PANELS, 'readwrite');
    tx.objectStore(STORE_PANELS).put(dataUrl, `${lessonId}::${panelId}`);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Could not save image'));
  });
}

export async function removePanelImage(lessonId: string, panelId: string): Promise<void> {
  const db = await openMangaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PANELS, 'readwrite');
    tx.objectStore(STORE_PANELS).delete(`${lessonId}::${panelId}`);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Could not remove image'));
  });
}

export async function loadLessonPanelImages(lessonId: string, panelIds: string[]): Promise<Record<string, string>> {
  try {
    const db = await openMangaDb();
    const out: Record<string, string> = {};
    await Promise.all(
      panelIds.map(
        (panelId) =>
          new Promise<void>((resolve) => {
            const tx = db.transaction(STORE_PANELS, 'readonly');
            const req = tx.objectStore(STORE_PANELS).get(`${lessonId}::${panelId}`);
            req.onsuccess = () => {
              if (typeof req.result === 'string' && req.result) out[panelId] = req.result;
              resolve();
            };
            req.onerror = () => resolve();
          })
      )
    );
    return out;
  } catch {
    return {};
  }
}

export async function saveCustomLesson(lesson: CustomPdfLesson): Promise<void> {
  const db = await openMangaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CUSTOM, 'readwrite');
    tx.objectStore(STORE_CUSTOM).put(lesson);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Could not save lesson'));
  });
}

export async function deleteCustomLesson(lessonId: string): Promise<void> {
  const db = await openMangaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CUSTOM, 'readwrite');
    tx.objectStore(STORE_CUSTOM).delete(lessonId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Could not delete lesson'));
  });
}

export async function listCustomLessons(): Promise<CustomPdfLesson[]> {
  try {
    const db = await openMangaDb();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_CUSTOM, 'readonly');
      const req = tx.objectStore(STORE_CUSTOM).getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? (req.result as CustomPdfLesson[]) : [];
        rows.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        resolve(rows);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

// --- 1, 3, 7 day spaced-repetition Recall queue (localStorage) ---

export function readRecallItems(): RecallItem[] {
  try {
    const raw = localStorage.getItem(RECALL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRecallItems(items: RecallItem[]): void {
  try {
    localStorage.setItem(RECALL_STORAGE_KEY, JSON.stringify(items.slice(0, 120)));
  } catch {
    // ignore storage quota errors
  }
}

export function recordMissedRecallItem(params: {
  key: string;
  lessonId: string;
  lessonTitle: string;
  prompt: string;
  answer: string;
  explanation: string;
}): void {
  const now = Date.now();
  const items = readRecallItems();
  const existing = items.find((it) => it.key === params.key);
  if (existing) {
    existing.intervalDays = 1;
    existing.dueAt = now + DAY_MS;
    existing.missedCount += 1;
    existing.prompt = params.prompt;
    existing.answer = params.answer;
    existing.explanation = params.explanation;
  } else {
    items.unshift({
      ...params,
      intervalDays: 1,
      dueAt: now + DAY_MS,
      missedCount: 1,
    });
  }
  writeRecallItems(items);
}

export function markRecallReviewed(key: string, remembered: boolean): RecallItem[] {
  const now = Date.now();
  const items = readRecallItems();
  const idx = items.findIndex((it) => it.key === key);
  if (idx === -1) return items;

  const item = items[idx];
  item.lastReviewedAt = now;
  if (!remembered) {
    item.intervalDays = 1;
    item.dueAt = now + DAY_MS;
    item.missedCount += 1;
  } else if (item.intervalDays === 1) {
    item.intervalDays = 3;
    item.dueAt = now + 3 * DAY_MS;
  } else if (item.intervalDays === 3) {
    item.intervalDays = 7;
    item.dueAt = now + 7 * DAY_MS;
  } else {
    // Completed 1 -> 3 -> 7 day cycle
    items.splice(idx, 1);
  }
  writeRecallItems(items);
  return items;
}

export function getDueRecallCount(lessonId?: string): number {
  const now = Date.now();
  return readRecallItems().filter(
    (it) => (!lessonId || it.lessonId === lessonId) && it.dueAt <= now
  ).length;
}

export function readCompletedLessonIds(): string[] {
  try {
    const raw = localStorage.getItem(COMPLETED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function markLessonCompleted(lessonId: string): string[] {
  const cur = readCompletedLessonIds();
  if (!cur.includes(lessonId)) {
    const next = [...cur, lessonId];
    try {
      localStorage.setItem(COMPLETED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    return next;
  }
  return cur;
}
