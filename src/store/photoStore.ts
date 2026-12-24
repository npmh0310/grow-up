/** Photos on this device, in IndexedDB because localStorage is too small. `sentTo` is the sync code that already has it. */
export interface StoredPhoto { data: ArrayBuffer; sentTo?: string }

const STORE = "photos";
async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open("growup", 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const request = work(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = transaction.onerror = () => reject(transaction.error);
    });
  } finally { db.close(); }
}
export const getPhoto = (id: string) => run<StoredPhoto | undefined>("readonly", (store) => store.get(id));
export const putPhoto = (id: string, photo: StoredPhoto) => run("readwrite", (store) => store.put(photo, id));
export const removePhoto = (id: string) => run("readwrite", (store) => store.delete(id));
export const photoIds = () => run("readonly", (store) => store.getAllKeys()) as Promise<string[]>;
