// Settings – edit every onboarding answer + backup + AI-coach placeholder (disabled)
import { get } from '../db.js';
import { settingsSet } from '../schema.js';
import { navLinkActive, toast } from '../ui.js';
import { initOnboarding } from './onboarding.js';

export async function initSettings(container) {
  navLinkActive('settings');
  let profile = await get('profile', 'profile') || {};

  const aiSection = `
  <div class="card" style="margin-top:14px">
    <div class="card-title">AI Coach (coming soon)</div>
  </div>`;

  container.innerHTML = `
    <div class="section-header"><h1>Settings</h1></div>
    <div class="card"><div class="card-title">Your profile</div>
      <p class="small muted">Change any answer. Workouts and meals regenerate from these settings.</p>
      <button class="btn primary" id="btnReonboard">Edit profile (onboarding)</button>
      <button class="btn secondary" id="btnExport" style="margin-left:8px">Export backup</button>
      <button class="btn secondary" id="btnImport" style="margin-left:8px">Import backup</button>
      <input type="file" id="importFile" accept=".json" style="display:none">
    </div>
    <div class="card"><div class="card-title">Data &amp; privacy</div>
      <p class="small muted">All data stays on this device (IndexedDB). Nothing is sent to a server. Export/Import is your only backup.</p>
      <button class="btn danger small" id="btnClearData">Clear all local data</button>
    </div>
    ${aiSection}
  `;

  container.querySelector('#btnReonboard').onclick = () => {
    initOnboarding(container, async (p) => { profile = p; toast('Profile saved'); });
  };
  container.querySelector('#btnExport').onclick = async () => {
    try {
      const { exportBackup } = await import('../backup.js');
      await exportBackup();
      toast('Backup exported', 'success');
    } catch (e) { toast('Export failed', 'danger'); }
  };
  container.querySelector('#btnImport').onclick = () => container.querySelector('#importFile').click();
  container.querySelector('#importFile').onchange = async (e) => {
    if (!e.target.files.length) return;
    try {
      const { importBackup } = await import('../backup.js');
      await importBackup(e.target.files[0]);
      toast('Backup imported — reload the page', 'success');
      setTimeout(() => location.reload(), 1200);
    } catch (err) { toast('Import failed', 'danger'); }
  };
  container.querySelector('#btnClearData').onclick = async () => {
    if (!confirm('This deletes ALL your local data and cannot be undone. Export a backup first. Continue?')) return;
    try {
      const { clear } = await import('../db.js');
      const stores = ['profile','equipmentPhotos','workouts','logs','checkins','mealplans','shoppingitems','settings','customExercises','customRecipes'];
      for (const s of stores) { try { await clear(s); } catch (_) {} }
      await settingsSet('profile', undefined);
      toast('Data cleared', 'success');
      setTimeout(() => location.reload(), 800);
    } catch (err) { toast('Clear failed', 'danger'); }
  };
}