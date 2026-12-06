// Progress page – weight trend, strength, streaks, .ics export
import { get, getAll } from '../db.js';
import { weightChart, strengthChart, streakChart, formatWeight } from '../progress.js';
import { generateICS, downloadICS } from '../ics.js';
import { navLinkActive, toast } from '../ui.js';

export async function initProgress(container) {
  navLinkActive('progress');
  const profile = await get('profile', 'profile');
  const logs = await getAll('logs');
  const checkins = await getAll('checkins');

  // weight logs (mock: use logs weight if present)
  const weightPts = logs.filter(l => l.sets && l.sets.some(s=>s.weight)).map(l => ({ date: l.date, weight: Number(l.sets[0].weight) || 0 })).filter(w => w.weight > 0);

  let html = `<div class="section-header"><h1>Progress</h1></div>`;

  // Streak stat
  html += `<div class="card"><div class="card-title">Consistency</div>
    <div style="display:flex;gap:12px">${streakChart(checkins)}</div></div>`;

  // Weight chart
  html += `<div class="card"><div class="card-title">Weight trend</div>${weightChart(weightPts)}</div>`;

  // Strength
  html += `<div class="card"><div class="card-title">Strength per lift (latest)</div>${strengthChart(logs)}</div>`;

  // Calendar export
  const workouts = await getAll('workouts');
  const events = workouts.filter(w => w.type === 'workout').map(w => ({
    uid: w.id,
    title: 'FitPrep: ' + (w.note || 'workout'),
    start: new Date(w.date + 'T09:00:00'),
    end: new Date(w.date + 'T10:00:00'),
    description: (w.exercises || []).map(e => e.name + ' ' + e.sets + 'x' + e.reps).join('; '),
  }));
  html += `<div class="card"><div class="card-title">Calendar export</div>
    <p class="small muted">Export your workout schedule as an .ics file.</p>
    <button class="btn secondary" id="btnIcs">Download .ics</button></div>`;

  container.innerHTML = html;
  container.querySelector('#btnIcs').onclick = () => {
    const ics = generateICS(events);
    downloadICS(ics, 'fitprep-workouts.ics');
    toast('Calendar exported', 'success');
  };
}