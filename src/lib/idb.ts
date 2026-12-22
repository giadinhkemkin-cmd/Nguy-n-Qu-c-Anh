/* Tiny promise wrapper around IndexedDB (a key/value store).
 * IndexedDB is used instead of localStorage because uploaded photos are stored
 * as data URLs and quickly exceed localStorage's ~5 MB limit. */

/* Storage id from the first version of the site. Never rename it: drafts and
 * photos already saved on a device are found under this name. */
const DB_NAME = 'ballon-dlove-2026';
const STORE = 'kv';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

let dbPromise: Promise<IDBDatabase> | null = null;
const db = () => (dbPromise ??= open());

export async function idbGet<T>(key: string): Promise<T | undefined> {
  try {
    const d = await db();
    return await new Promise<T | undefined>((resolve, reject) => {
      const req = d.transaction(STORE, 'readonly').objectStore(STORE).get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    console.warn('[idb] get failed', e);
    return undefined;
  }
}

/** Resolve on commit; reject on error AND on abort. A full disk / exceeded
 *  quota aborts the transaction without firing `error` on it, so listening to
 *  `abort` is what lets callers show "could not save" instead of hanging. */
function settle(tx: IDBTransaction, resolve: () => void, reject: (e: unknown) => void) {
  tx.oncomplete = () => resolve();
  tx.onerror = () => reject(tx.error ?? new DOMException('Transaction failed', 'UnknownError'));
  tx.onabort = () => reject(tx.error ?? new DOMException('Transaction aborted', 'AbortError'));
}

/** True when an IndexedDB failure was caused by the browser's storage quota. */
export const isQuotaError = (e: unknown) => (e as DOMException | null)?.name === 'QuotaExceededError';

export async function idbSet(key: string, value: unknown): Promise<void> {
  const d = await db();
  await new Promise<void>((resolve, reject) => {
    const tx = d.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(value, key);
    settle(tx, resolve, reject);
  });
}

export async function idbDel(key: string): Promise<void> {
  const d = await db();
  await new Promise<void>((resolve, reject) => {
    const tx = d.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(key);
    settle(tx, resolve, reject);
  });
}
