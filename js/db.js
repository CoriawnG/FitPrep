// FitPrep local database (IndexedDB, versioned, migration-ready)
// All user data lives on-device. No server.
import { schema } from './schema.js';
const DB_NAME = 'FitPrep';
const DB_VERSION = 5; // bump on schema changes; see schema.js migrations

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (e) => {
      const db = request.result;
      const oldVersion = e.oldVersion;
      schema.upgrade(db, oldVersion);
    };
    request.onsuccess = () => {
      request.result.onversionchange = () => {
        request.result.close();
        dbPromise = null;
      };
      resolve(request.result);
    };
    request.onerror = () => {
      dbPromise = null;
      reject(request.error);
    };
    request.onblocked = () => {
      // warn but don't fail; close other tabs
      console.warn('[db] blocked - close other FitPrep tabs');
    };
  });
  return dbPromise;
}

function closeDB() {
  if (dbPromise) {
    dbPromise.then((db) => db.close());
    dbPromise = null;
  }
}

async function tx(storeNames, mode, fn) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const t = db.transaction(storeNames, mode);
    let result;
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('transaction aborted'));
    try {
      result = fn(t);
    } catch (error) {
      reject(error);
    }
  });
}

async function get(store, key) {
  return await tx([store], 'readonly', (t) => {
    return new Promise((r, rej) => {
      const request = t.objectStore(store).get(key);
      request.onsuccess = () => r(request.result);
      request.onerror = () => rej(request.error);
    });
  });
}

async function getAll(store) {
  return await tx([store], 'readonly', (t) => {
    return new Promise((r, rej) => {
      const r2 = t.objectStore(store).getAll();
      r2.onsuccess = () => r(r2.result);
      r2.onerror = () => rej(r2.error);
    });
  });
}

async function put(store, value, key) {
  return await tx([store], 'readwrite', (t) => {
    return new Promise((r, rej) => {
      const request = key !== undefined ? t.objectStore(store).put(value, key) : t.objectStore(store).put(value);
      request.onsuccess = () => r(request.result);
      request.onerror = () => rej(request.error);
    });
  });
}

async function del(store, key) {
  return await tx([store], 'readwrite', (t) => {
    return new Promise((r, rej) => {
      const request = t.objectStore(store).delete(key);
      request.onsuccess = () => r();
      request.onerror = () => rej(request.error);
    });
  });
}

async function clear(store) {
  return await tx([store], 'readwrite', (t) => new Promise((r, rej) => {
    const request = t.objectStore(store).clear();
    request.onsuccess = () => r();
    request.onerror = () => rej(request.error);
  }));
}

export { openDB, closeDB, tx, get, getAll, put, del, clear, DB_NAME, DB_VERSION };