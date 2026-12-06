// Shopping list – auto-generated from meal plan, grouped by aisle, check-off
import { get } from '../db.js';
import { getCurrentMealPlan } from '../mealPlanStore.js';
import { buildShoppingList, formatAmount } from '../shopping.js';
import { navLinkActive } from '../ui.js';

export async function initShopping(container) {
  navLinkActive('shopping');
  const profile = await get('profile', 'profile');
  const mealPlan = profile?.onboarded ? await getCurrentMealPlan(profile) : null;
  const meals = mealPlan?.meals || [];
  const servings = (profile && profile.servings) || 2;
  const items = buildShoppingList(meals, servings);

  let html = `<div class="section-header"><h1>Shopping list</h1>
    <p class="small muted">Scaled for ${servings} servings. Grouped by aisle. Tap to check off.</p></div>`;
  if (!items.length) {
    html += `<div class="card alert alert--info">No meals yet. Go to Meals to generate a plan.</div>`;
  } else {
    // group by aisle
    const byAisle = {};
    for (const it of items) { if (!byAisle[it.aisle]) byAisle[it.aisle] = []; byAisle[it.aisle].push(it); }
    for (const aisle of Object.keys(byAisle)) {
      html += `<div class="card"><div class="card-title">${aisle}</div>`;
      for (const it of byAisle[aisle]) {
        html += `<label class="choice" style="width:100;justify-content:space-between;align-items:flex-start;padding:8px 10px;border-radius:10px">
          <input type="checkbox" id="chk_${it.name.replace(/[^a-z0-9]/gi,'_')}" ${it.checked?'checked':''}>
          <div><div style="font-weight:600">${it.name}</div><div class="small muted">${formatAmount(it)}</div></div>
        </label>`;
      }
      html += `</div>`;
    }
  }
  container.innerHTML = html;
}