import { DataService } from '@/src/services/DataService';
import type { InterviewTurnRecord, Report } from '@/src/types';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'retry';

export interface SaveTimingSnapshot {
  localSaveMs: number;
  lastSyncMs: number;
  pendingCount: number;
}

type QueueItem =
  | {
      key: string;
      kind: 'turn';
      interviewId: string;
      payload: InterviewTurnRecord & { totalElapsedSec?: number };
      attempts: number;
      nextRetryAt: number;
      createdAt: number;
    }
  | {
      key: string;
      kind: 'eval';
      turnId: string;
      evalJson: unknown;
      attempts: number;
      nextRetryAt: number;
      createdAt: number;
    }
  | {
      key: string;
      kind: 'interview';
      interviewId: string;
      payload: {
        currentIndex?: number;
        summary?: string;
        durationSec?: number;
        status?: 'in_progress' | 'completed';
      };
      attempts: number;
      nextRetryAt: number;
      createdAt: number;
    }
  | {
      key: string;
      kind: 'report';
      report: Report;
      attempts: number;
      nextRetryAt: number;
      createdAt: number;
    };

const QUEUE_KEY = 'hilodude_interview_save_queue_v1';
const RETRY_DELAYS_MS = [2000, 5000, 12000, 30000];

let flushing = false;
let retryTimer: number | null = null;
let lastLocalSaveMs = 0;
let lastSyncMs = 0;
let listenersAttached = false;

const statusListeners = new Set<(status: SaveStatus, info: SaveTimingSnapshot) => void>();
const reportListeners = new Set<(saved: Awaited<ReturnType<typeof DataService.saveReport>>) => void>();

function readQueue(): QueueItem[] {
  try {
    const raw = window.localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeQueue(items: QueueItem[]): void {
  try {
    window.localStorage.setItem(QUEUE_KEY, JSON.stringify(items));
  } catch {
    // storage quota exceeded — keep graceful in-memory fallback via caller
  }
}

function emitStatus(status: SaveStatus, pendingCount: number): void {
  const snapshot: SaveTimingSnapshot = {
    localSaveMs: lastLocalSaveMs,
    lastSyncMs,
    pendingCount,
  };
  statusListeners.forEach((fn) => fn(status, snapshot));
}

export function subscribeInterviewSaveStatus(
  fn: (status: SaveStatus, info: SaveTimingSnapshot) => void,
): () => void {
  statusListeners.add(fn);
  ensureOnlineListener();
  const pending = readQueue().length;
  fn(pending > 0 ? 'retry' : 'idle', {
    localSaveMs: lastLocalSaveMs,
    lastSyncMs,
    pendingCount: pending,
  });
  return () => {
    statusListeners.delete(fn);
  };
}

export function subscribeSavedReports(
  fn: (saved: Awaited<ReturnType<typeof DataService.saveReport>>) => void,
): () => void {
  reportListeners.add(fn);
  return () => {
    reportListeners.delete(fn);
  };
}

function ensureOnlineListener(): void {
  if (listenersAttached || typeof window === 'undefined') return;
  listenersAttached = true;
  window.addEventListener('online', () => {
    void flushInterviewSaveQueue(true);
  });
}

function upsertQueueItem(item: QueueItem): number {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const items = readQueue();
  const idx = items.findIndex((existing) => existing.key === item.key);
  if (idx >= 0) {
    // Deduplicate & merge changed fields only
    const prev = items[idx];
    if (prev.kind === 'interview' && item.kind === 'interview') {
      items[idx] = {
        ...prev,
        payload: { ...prev.payload, ...item.payload },
        nextRetryAt: 0,
      };
    } else {
      items[idx] = { ...item, attempts: prev.attempts, nextRetryAt: 0 };
    }
  } else {
    items.push(item);
  }
  writeQueue(items);
  lastLocalSaveMs = Math.max(0.1, Number(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0).toFixed(1)));
  emitStatus('saving', items.length);
  return items.length;
}

export function enqueueTurnSave(
  interviewId: string,
  turn: InterviewTurnRecord & { totalElapsedSec?: number },
): void {
  ensureOnlineListener();
  upsertQueueItem({
    key: `turn:${turn.id}`,
    kind: 'turn',
    interviewId,
    payload: turn,
    attempts: 0,
    nextRetryAt: 0,
    createdAt: Date.now(),
  });
  void flushInterviewSaveQueue();
}

export function enqueueEvalSave(turnId: string, evalJson: unknown): void {
  ensureOnlineListener();
  upsertQueueItem({
    key: `eval:${turnId}`,
    kind: 'eval',
    turnId,
    evalJson,
    attempts: 0,
    nextRetryAt: 0,
    createdAt: Date.now(),
  });
  void flushInterviewSaveQueue();
}

export function enqueueInterviewUpdate(
  interviewId: string,
  payload: {
    currentIndex?: number;
    summary?: string;
    durationSec?: number;
    status?: 'in_progress' | 'completed';
  },
): void {
  ensureOnlineListener();
  upsertQueueItem({
    key: `iv:${interviewId}`,
    kind: 'interview',
    interviewId,
    payload,
    attempts: 0,
    nextRetryAt: 0,
    createdAt: Date.now(),
  });
  void flushInterviewSaveQueue();
}

export function enqueueReportSave(report: Report): void {
  ensureOnlineListener();
  upsertQueueItem({
    key: `report:${report.id}`,
    kind: 'report',
    report,
    attempts: 0,
    nextRetryAt: 0,
    createdAt: Date.now(),
  });
  void flushInterviewSaveQueue();
}

function scheduleRetry(delayMs: number): void {
  if (typeof window === 'undefined') return;
  if (retryTimer !== null) window.clearTimeout(retryTimer);
  retryTimer = window.setTimeout(() => {
    retryTimer = null;
    void flushInterviewSaveQueue();
  }, delayMs);
}

async function sendItem(item: QueueItem): Promise<void> {
  if (item.kind === 'turn') {
    await DataService.saveTurn(item.interviewId, item.payload);
  } else if (item.kind === 'eval') {
    await DataService.saveTurnEval(item.turnId, item.evalJson);
  } else if (item.kind === 'interview') {
    await DataService.updateInterview(item.interviewId, item.payload);
  } else if (item.kind === 'report') {
    const saved = await DataService.saveReport(item.report);
    reportListeners.forEach((fn) => fn(saved));
  }
}

export async function flushInterviewSaveQueue(force = false): Promise<void> {
  if (flushing || typeof window === 'undefined') return;
  const items = readQueue();
  if (items.length === 0) {
    emitStatus('saved', 0);
    return;
  }

  const now = Date.now();
  const ready = force ? items : items.filter((item) => item.nextRetryAt <= now);
  if (ready.length === 0) {
    const soonest = Math.min(...items.map((i) => i.nextRetryAt));
    scheduleRetry(Math.max(1000, soonest - now));
    emitStatus('retry', items.length);
    return;
  }

  flushing = true;
  let shouldReflush = false;
  emitStatus('saving', items.length);
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();

  try {
    // Run independent saves in parallel (turns, interviews, evals, reports)
    const results = await Promise.allSettled(ready.map((item) => sendItem(item)));
    const succeededKeys = new Set<string>();
    const failedAttempts = new Map<string, { attempts: number; nextRetryAt: number }>();

    ready.forEach((item, idx) => {
      if (results[idx].status === 'fulfilled') {
        succeededKeys.add(item.key);
      } else {
        const nextAttempts = item.attempts + 1;
        const delay = RETRY_DELAYS_MS[Math.min(RETRY_DELAYS_MS.length - 1, nextAttempts - 1)];
        failedAttempts.set(item.key, { attempts: nextAttempts, nextRetryAt: Date.now() + delay });
      }
    });

    const latest = readQueue();
    const remaining: QueueItem[] = [];
    for (const entry of latest) {
      if (succeededKeys.has(entry.key)) continue;
      const fail = failedAttempts.get(entry.key);
      if (fail) {
        remaining.push({ ...entry, attempts: fail.attempts, nextRetryAt: fail.nextRetryAt });
      } else {
        remaining.push(entry);
      }
    }
    writeQueue(remaining);

    lastSyncMs = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - start);

    if (remaining.length === 0) {
      emitStatus('saved', 0);
    } else {
      const nowAfter = Date.now();
      const hasImmediatelyReady = remaining.some((i) => i.nextRetryAt <= nowAfter);
      if (hasImmediatelyReady) {
        emitStatus('saving', remaining.length);
        shouldReflush = true;
      } else {
        const soonest = Math.min(...remaining.map((i) => i.nextRetryAt));
        scheduleRetry(Math.max(1500, soonest - nowAfter));
        emitStatus('retry', remaining.length);
      }
    }
  } finally {
    flushing = false;
    if (shouldReflush) {
      void flushInterviewSaveQueue();
    }
  }
}

export function getPendingInterviewSaveCount(): number {
  return readQueue().length;
}
