import type { RecentDocumentItem } from '@/types/editor';

const DB_NAME = 'fxth_browser_data';
const DB_VERSION = 1;
const STORE_NAME = 'recent_lessons';
const LS_FALLBACK_KEY = 'fxth_recent_docs_v2';
const MAX_RECENTS = 12;

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openRecentsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDb()) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'filename' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export function readRecentsSnapshotSync(): RecentDocumentItem[] {
  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_RECENTS) : [];
  } catch {
    return [];
  }
}

function writeRecentsSnapshotSync(items: RecentDocumentItem[]): void {
  try {
    const compact = items.slice(0, MAX_RECENTS).map((item) => ({
      ...item,
      html: item.html && item.html.length <= 250_000 ? item.html : undefined,
    }));
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(compact));
  } catch {
    // Ignore localStorage quota limits; IndexedDB holds full payloads
  }
}

export async function loadAllRecentLessons(): Promise<RecentDocumentItem[]> {
  try {
    const db = await openRecentsDb();
    const items = await new Promise<RecentDocumentItem[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as RecentDocumentItem[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    const sorted = items
      .sort(
        (a, b) =>
          new Date(b.updatedAt || b.openedAt).getTime() -
          new Date(a.updatedAt || a.openedAt).getTime(),
      )
      .slice(0, MAX_RECENTS);
    if (sorted.length > 0) {
      writeRecentsSnapshotSync(sorted);
    }
    return sorted;
  } catch {
    return readRecentsSnapshotSync();
  }
}

export async function saveRecentLesson(
  item: RecentDocumentItem,
): Promise<RecentDocumentItem[]> {
  const existing = readRecentsSnapshotSync();
  const merged = [
    item,
    ...existing.filter((d) => d.filename !== item.filename),
  ].slice(0, MAX_RECENTS);
  writeRecentsSnapshotSync(merged);

  try {
    const db = await openRecentsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return await loadAllRecentLessons();
  } catch {
    return merged;
  }
}

export async function getRecentLessonByFilename(
  filename: string,
): Promise<RecentDocumentItem | null> {
  try {
    const db = await openRecentsDb();
    const record = await new Promise<RecentDocumentItem | null>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(filename);
        req.onsuccess = () =>
          resolve((req.result as RecentDocumentItem | undefined) ?? null);
        req.onerror = () => reject(req.error);
      },
    );
    db.close();
    if (record) return record;
  } catch {
    // Fallback to localStorage snapshot
  }
  return (
    readRecentsSnapshotSync().find((item) => item.filename === filename) ?? null
  );
}

export async function removeRecentLesson(
  filename: string,
): Promise<RecentDocumentItem[]> {
  const next = readRecentsSnapshotSync().filter(
    (item) => item.filename !== filename,
  );
  writeRecentsSnapshotSync(next);

  try {
    const db = await openRecentsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(filename);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return await loadAllRecentLessons();
  } catch {
    return next;
  }
}

export async function clearAllRecentLessons(): Promise<void> {
  try {
    localStorage.removeItem(LS_FALLBACK_KEY);
  } catch {
    // ignore
  }
  try {
    const db = await openRecentsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}
