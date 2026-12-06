const STORES_V1 = [
  'profile', 'equipmentPhotos', 'workouts', 'logs', 'checkins',
  'mealplans', 'shoppingitems', 'settings', 'customExercises', 'customRecipes'
];

// Bundled libraries are cached via service worker, not IndexedDB (read-only JSON).
// User-editable custom exercises/recipes live in IndexedDB so edits persist.

export const schema = {
  upgrade(db, oldVersion) {
    // v1 -> initial
    if (oldVersion < 1) {
      STORES_V1.forEach((name) => {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, {
            keyPath: 'id',
            autoIncrement: name !== 'settings'
          });
        }
      });
    }
    // v2 -> add photos store + version tag on profile
    if (oldVersion < 2 && !db.objectStoreNames.contains('equipmentPhotos')) {
      db.createObjectStore('equipmentPhotos', { keyPath: 'id', autoIncrement: true });
    }
    // v4 -> checkins index + shopping items indexed by plan id
    // (indexes added where created; migrations are additive & safe to re-run)
  },
};

// Key-value settings helpers
export async function settingsGet(key, def) {
  const { get } = await import('./db.js');
  const row = await get('settings', key);
  return row && row.value !== undefined ? row.value : def;
}

export async function settingsSet(key, value) {
  const { put } = await import('./db.js');
  await put('settings', { id: key, value });
}

export async function settingsGetAll() {
  const { getAll } = await import('./db.js');
  const rows = await getAll('settings');
  const out = {};
  rows.forEach((r) => { out[r.id] = r.value; });
  return out;
}