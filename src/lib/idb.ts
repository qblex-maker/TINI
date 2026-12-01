/**
 * Minimal IndexedDB sarmalayıcısı — doly oflan, üç depo:
 *  - "handles": File System Access papka tutamaçları (masaüstü, hemişelik)
 *  - "covers" : 256px gapak görselleri (dataURL)
 *  - "blobs"  : TELEFONDA saýlanan ses faýllarynyň özi (Blob)
 *
 * Telefonda brauzer faýl tutamacyny hemişe saklap bilmeýär; şonuň üçin
 * saýlanan ses faýllarynyň mazmunyny şu ýerde saklaýarys. Şeýlelikde
 * programma ýapylanda-da aýdymlar ýitmeýär. Hiç bir zat tor bilen iberilmeýär.
 */
const DB_NAME = "tini-offline-player";
const DB_VERSION = 2;
const STORE_HANDLES = "handles";
const STORE_COVERS = "covers";
const STORE_BLOBS = "blobs";

/** Saklanan ses faýlynyň ýazgysy */
export interface StoredAudio {
  name: string;
  type: string;
  blob: Blob;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_HANDLES)) db.createObjectStore(STORE_HANDLES);
      if (!db.objectStoreNames.contains(STORE_COVERS)) db.createObjectStore(STORE_COVERS);
      if (!db.objectStoreNames.contains(STORE_BLOBS)) db.createObjectStore(STORE_BLOBS);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function withStore<T>(
  storeName: string,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const req = run(tx.objectStore(storeName));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const idb = {
  // ---- Papka tutamaçlary ----
  putHandle(key: string, handle: FileSystemDirectoryHandle) {
    return withStore(STORE_HANDLES, "readwrite", (s) => s.put(handle, key));
  },
  getHandle(key: string) {
    return withStore<FileSystemDirectoryHandle | undefined>(STORE_HANDLES, "readonly", (s) =>
      s.get(key) as IDBRequest<FileSystemDirectoryHandle | undefined>
    );
  },
  deleteHandle(key: string) {
    return withStore(STORE_HANDLES, "readwrite", (s) => s.delete(key));
  },

  // ---- Gapak görselleri ----
  putCover(trackId: string, dataUrl: string) {
    return withStore(STORE_COVERS, "readwrite", (s) => s.put(dataUrl, trackId));
  },
  getCover(trackId: string) {
    return withStore<string | undefined>(STORE_COVERS, "readonly", (s) =>
      s.get(trackId) as IDBRequest<string | undefined>
    );
  },
  deleteCover(trackId: string) {
    return withStore(STORE_COVERS, "readwrite", (s) => s.delete(trackId));
  },

  // ---- Telefon: ses faýlynyň özi ----
  putAudio(trackId: string, rec: StoredAudio) {
    return withStore(STORE_BLOBS, "readwrite", (s) => s.put(rec, trackId));
  },
  getAudio(trackId: string) {
    return withStore<StoredAudio | undefined>(STORE_BLOBS, "readonly", (s) =>
      s.get(trackId) as IDBRequest<StoredAudio | undefined>
    );
  },
  deleteAudio(trackId: string) {
    return withStore(STORE_BLOBS, "readwrite", (s) => s.delete(trackId));
  },
};
