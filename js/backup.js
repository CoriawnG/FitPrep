// Export / Import backup (JSON file) so users don't lose data
import { getAll, clear, put } from './db.js';

const STORES = ['profile','equipmentPhotos','workouts','logs','checkins','mealplans','shoppingitems','settings','customExercises','customRecipes'];

export async function exportBackup() {
  const data = { version: 1, exportedAt: new Date().toISOString(), stores: {} };
  for (const store of STORES) {
    try { data.stores[store] = await getAll(store); } catch (e) { data.stores[store] = []; }
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `fitprep-backup-${new Date().toISOString().slice(0,10)}.json`;
  a.style.display = 'none';
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return data;
}

export async function importBackup(file) {
  const text = await file.text();
  const data = JSON.parse(text);
  // clear existing then restore
  for (const store of STORES) {
    try { await clear(store); } catch (e) {}
  }
  for (const store of STORES) {
    const rows = data.stores && data.stores[store];
    if (Array.isArray(rows)) {
      for (const row of rows) {
        try { await put(store, row, row.id); } catch (e) {}
      }
    }
  }
  return data;
}