/** Live wallpapers: a short video kept in IndexedDB on this computer, one per place (home or server). */

export const LIVE_MAX_BYTES = 40 * 1024 * 1024;
const LIVE_TYPES = ['video/mp4', 'video/webm'];
const DB_NAME = 'ava-wallpaper';
const STORE = 'videos';
export const LIVE_CHANGED = 'ava-live-wallpaper-changed';

export type LiveSlot = 'home' | 'server';
export type LiveError = 'type' | 'size' | 'failed';

export class LiveFailure extends Error {
  code: LiveError;
  constructor(code: LiveError) {
    super(code);
    this.code = code;
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

/** Stores a picked video for one place. Only MP4 and WebM up to the size limit are kept. */
export async function saveLive(file: File, slot: LiveSlot): Promise<void> {
  if (!LIVE_TYPES.includes(file.type)) throw new LiveFailure('type');
  if (file.size > LIVE_MAX_BYTES) throw new LiveFailure('size');
  try {
    await run('readwrite', (s) => s.put(file, slot));
  } catch {
    throw new LiveFailure('failed');
  }
  window.dispatchEvent(new Event(LIVE_CHANGED));
}

/** The stored video for one place, or null. Never throws. */
export async function loadLive(slot: LiveSlot): Promise<Blob | null> {
  try {
    const blob = await run<Blob | undefined>('readonly', (s) => s.get(slot));
    return blob ?? null;
  } catch {
    return null;
  }
}

export async function clearLive(slot: LiveSlot): Promise<void> {
  try {
    await run('readwrite', (s) => s.delete(slot));
  } catch {
    /* nothing stored is fine */
  }
  window.dispatchEvent(new Event(LIVE_CHANGED));
}
