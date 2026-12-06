// Dashboard – today's snapshot + quick actions
import { get, getAll } from '../db.js';
import { calculateNutrition, findWorkoutForDate, getLocalDateKey } from '../planner.js';
import { buildShoppingList } from '../shopping.js';
import { navLinkActive, toast } from '../ui.js';

export async function initDashboard(container) {
  navLinkActive('dashboard');
  const profile = await get('profile', 'profile') || {};
  const workouts = await getAll('workouts');
  const logs = await getAll('logs');
  const checkins = await getAll('checkins');
  const mealplans = await getAll('mealplans');

  const today = getLocalDateKey(new Date());
  const todaysWorkout = findWorkoutForDate(workouts, today);
  const todaysLog = logs.find((l) => l.date === today);
  const todaysCheckin = checkins.find((c) => c.date === today);

  const nutr = profile.onboarded ? calculateNutrition(profile) : null;

  let html = `<div class="section-header"><h1>Today</h1></div>`;

  if (!profile.onboarded) {
    html += `
      <div class="card alert alert--info">
        Welcome to FitPrep. Complete the setup to get your first plan.<br>
        <button class="btn primary small" id="btnStartOnboarding">Set up my profile</button>
      </div>`;
  } else {
    // Nutrition targets card
    html += `<div class="card"><div class="card-title">Today&rsquo;s nutrition targets</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <div style="flex:1;min-width:110px;background:var(--surface-hover);border:1px solid var(--border);border-radius:12px;padding:10px">
          <div class="small muted">Calories</div><div style="font-size:1.4rem;font-weight:700">${nutr ? nutr.calories : '—'} kcal</div>
        </div>
        <div style="flex:1;min-width:110px;background:var(--surface-hover);border:1px solid var(--border);border-radius:12px;padding:10px">
          <div class="small muted">Protein</div><div style="font-size:1.4rem;font-weight:700">${nutr ? nutr.protein : '—'} g</div>
        </div>
        <div style="flex:1;min-width:110px;background:var(--surface-hover);border:1px solid var(--border);border-radius:12px;padding:10px">
          <div class="small muted">Carbs / Fat</div><div style="font-size:1.2rem;font-weight:700">${nutr ? nutr.carbs : '—'} / ${nutr ? nutr.fat : '—'} g</div>
        </div>
      </div></div>`;

    // Today's workout
    html += `<div class="card"><div class="section-header"><h2>Today&rsquo;s workout</h2></div>`;
    if (todaysWorkout && todaysWorkout.type === 'workout') {
      html += `<div style="margin:8px 0">${todaysWorkout.exercises.length} exercises &middot; ${todaysWorkout.note}</div>`;
      html += `<button class="btn primary" id="btnStartWorkout">Start guided workout</button>`;
      if (todaysLog) html += `<span class="small muted" style="margin-left:8px">Logged today &mdash; well done!</span>`;
    } else if (todaysWorkout) {
      html += `<div style="margin:8px 0">Rest / recovery day &mdash; ${todaysWorkout.note}</div>`;
    } else {
      html += `<div style="margin:8px 0">No workout planned yet.</div>`;
      html += `<button class="btn primary" id="btnPlanWeek">Plan my week</button>`;
    }
    html += `</div>`;

    // Check-in
    html += `<div class="card"><div class="card-title">Daily check-in (30 sec)</div>`;
    if (todaysCheckin) {
      html += `<div class="small muted">Checked in today &mdash; score ${scoreLabel(todaysCheckin.values)}</div>`;
    } else {
      html += `<button class="btn secondary" id="btnCheckin">Check in now</button>`;
    }
    html += `</div>`;

    // Quick actions
    html += `<div class="card"><div class="card-title">Quick actions</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px">
        <button class="btn secondary full" id="btnMeals">Meals</button>
        <button class="btn secondary full" id="btnShopping">Shopping list</button>
        <button class="btn secondary full" id="btnPrepday">Prep day</button>
        <button class="btn secondary full" id="btnProgress">Progress</button>
      </div></div>`;
  }

  container.innerHTML = html;

  if (profile.onboarded) {
    const b = container.querySelector('#btnStartWorkout'); if (b) b.onclick = () => { location.hash = '#workout'; };
    const p = container.querySelector('#btnPlanWeek'); if (p) p.onclick = () => { location.hash = '#workout'; };
    const c = container.querySelector('#btnCheckin'); if (c) c.onclick = () => { location.hash = '#checkin'; };
    const m = container.querySelector('#btnMeals'); if (m) m.onclick = () => { location.hash = '#meals'; };
    const s = container.querySelector('#btnShopping'); if (s) s.onclick = () => { location.hash = '#shopping'; };
    const pd = container.querySelector('#btnPrepday'); if (pd) pd.onclick = () => { location.hash = '#prepday'; };
    const pr = container.querySelector('#btnProgress'); if (pr) pr.onclick = () => { location.hash = '#progress'; };
  } else {
    container.querySelector('#btnStartOnboarding').onclick = () => { location.hash = '#onboarding'; };
  }
}

function scoreLabel(v) {
  const s = ((v.sleep + (6 - v.soreness) + v.energy + v.mood) / 20) * 100;
  return Math.round(s) + '/100';
}