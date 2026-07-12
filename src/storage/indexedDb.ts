import type { LabReport } from '../types/report';
import type { Session } from '../types/training';
const DB_NAME = 'tt-aiming';
const DB_VERSION = 1;
const openDb = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('sessions'))
        db.createObjectStore('sessions', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('reports'))
        db.createObjectStore('reports', { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
const transaction = <T>(
  storeName: 'sessions' | 'reports',
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
) =>
  openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const request = action(tx.objectStore(storeName));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        tx.oncomplete = () => db.close();
      }),
  );
export const putSession = (session: Session) =>
  transaction('sessions', 'readwrite', (store) => store.put(session));
export const putReport = (report: LabReport) =>
  transaction('reports', 'readwrite', (store) => store.put(report));
export const getSessions = () =>
  transaction<Session[]>('sessions', 'readonly', (store) => store.getAll());
export const getReports = () =>
  transaction<LabReport[]>('reports', 'readonly', (store) => store.getAll());
export const deleteSession = (id: string) =>
  transaction('sessions', 'readwrite', (store) => store.delete(id));
export const deleteReport = (id: string) =>
  transaction('reports', 'readwrite', (store) => store.delete(id));
export async function clearDatabase() {
  await transaction('sessions', 'readwrite', (store) => store.clear());
  await transaction('reports', 'readwrite', (store) => store.clear());
}
