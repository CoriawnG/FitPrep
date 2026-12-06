// Prep day mode – step-by-step cooking timeline with timers
import { get } from '../db.js';
import { getCurrentMealPlan } from '../mealPlanStore.js';
import { navLinkActive, toast } from '../ui.js';

let timerId = null;
let remaining = 0;

export async function initPrepDay(container) {
  navLinkActive('prepDay');
  const profile = await get('profile', 'profile');
  const mealPlan = profile?.onboarded ? await getCurrentMealPlan(profile) : null;
  const meals = mealPlan?.meals || [];

  // Collect unique batch recipes across the week (lunch + dinner repeated)
  const seen = new Set();
  const recipes = [];
  for (const m of meals) {
    for (const key of ['breakfast','lunch','dinner','snack']) {
      const r = m[key];
      if (r && !seen.has(r.id)) { seen.add(r.id); recipes.push(r); }
    }
  }

  let html = `<div class="section-header"><h1>Prep day</h1>
    <p class="small muted">Cook batch recipes once, eat all week. Timers run in the background.</p></div>`;
  if (!recipes.length) {
    html += `<div class="card alert alert--info">No meals yet. Generate a plan in Meals first.</div>`;
  } else {
    html += `<div class="card"><div class="card-title">Recipes to prep (${recipes.length})</div>`;
    for (const r of recipes) {
      html += `<div style="display:flex;align-items:start;gap:10px;padding:8px 0;border-bottom:1px solid var(--border)">
        <div style="flex:1"><div style="font-weight:600">${r.name}</div>
          <div class="small muted">${r.calories} kcal &middot; ${r.prepTime + r.cookTime} min total</div>
          <div style="margin-top:4px">${r.ingredients.map(i=>i.name).join(', ')}</div></div>
        <div style="display:flex;gap:6px">
          <button class="btn small secondary" id="timer_${r.id}">Timer ${r.prepTime + r.cookTime}m</button>
        </div></div>`;
    }
    html += `<div id="timerBar" style="margin-top:10px;background:var(--surface-hover);border:1px solid var(--border);border-radius:10px;padding:10px;display:none">
      <div class="small muted" id="timerLabel">Timer</div>
      <div style="font-size:1.5rem;font-weight:700" id="timerDisp">0:00</div>
      <button class="btn small primary" id="timerStop">Stop</button>
    </div></div>`;
  }
  container.innerHTML = html;

  for (const r of recipes) {
    container.querySelector('#timer_' + r.id).onclick = () => startTimer(r.prepTime + r.cookTime, r.name, container);
  }
  const stop = container.querySelector('#timerStop');
  if (stop) stop.onclick = () => { clearInterval(timerId); container.querySelector('#timerBar').style.display='none'; toast('Timer stopped'); };
}

function startTimer(secs, name, container) {
  remaining = secs;
  const bar = container.querySelector('#timerBar');
  const lab = container.querySelector('#timerLabel');
  const disp = container.querySelector('#timerDisp');
  bar.style.display = 'block';
  lab.textContent = name;
  clearInterval(timerId);
  timerId = setInterval(() => {
    remaining--;
    const m = Math.floor(remaining / 60); const s = remaining % 60;
    disp.textContent = m + ':' + String(s).padStart(2,'0');
    if (remaining <= 0) { clearInterval(timerId); bar.style.display='none'; if (navigator.vibrate) navigator.vibrate([300,100,300]); toast(name + ' is ready!', 'success'); }
  }, 1000);
}