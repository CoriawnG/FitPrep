// Meals – weekly meal plan from bundled recipes
import { get } from '../db.js';
import { getCurrentMealPlan } from '../mealPlanStore.js';
import { navLinkActive } from '../ui.js';

export async function initMeals(container) {
  navLinkActive('meals');
  const profile = await get('profile', 'profile');
  if (!profile || !profile.onboarded) {
    container.innerHTML = `<div class="card alert alert--info">Complete onboarding first.</div>`;
    return;
  }
  const mealPlan = await getCurrentMealPlan(profile);
  render(container, mealPlan.meals, mealPlan.note, mealPlan.meals[0]?.servings || profile.servings || 1);
}

function render(container, meals, note, servings) {
  let html = `<div class="section-header"><h1>This week&rsquo;s meals</h1><p class="small muted">Open a recipe to see scaled ingredients and step-by-step cooking instructions.</p></div>`;
  if (!meals.length) {
    container.innerHTML = html + `<div class="card alert alert--info">${escapeHTML(note || 'No meal plan is available.')}</div>`;
    return;
  }
  for (const m of meals) {
    html += `<div class="card">
      <div style="display:flex;align-items:baseline;justify-content:space-between">
        <div><div style="font-weight:700">${m.day}</div><div class="small muted">${m.date}</div></div>
      </div>
      <div style="display:grid;gap:10px;margin-top:10px">
        ${mealRecipe('Breakfast', m.breakfast, m.servings || servings)}
        ${mealRecipe('Lunch', m.lunch, m.servings || servings)}
        ${mealRecipe('Dinner', m.dinner, m.servings || servings)}
        ${m.snack ? mealRecipe('Snack', m.snack, m.servings || servings) : ''}
      </div>
    </div>`;
  }
  container.innerHTML = html;
}

function mealRecipe(label, recipe, servings) {
  if (!recipe) return '';
  const multiplier = servings / (Number(recipe.servings) || 1);
  const cookingEquipment = (recipe.equipment || []).join(' + ');
  const cookingDetails = `${recipe.prepTime || 0} min prep · ${recipe.cookTime || 0} min cook`
    + (cookingEquipment ? ` · Uses ${cookingEquipment}` : recipe.cookTime ? '' : ' · No heat required');
  const ingredients = (recipe.ingredients || []).map((ingredient) => {
    const quantity = Number(ingredient.amount) * multiplier;
    const amount = Number.isFinite(quantity)
      ? `${quantity % 1 === 0 ? quantity : quantity.toFixed(1)} ${ingredient.unit || ''}`.trim()
      : '';
    return `<li>${escapeHTML(amount)} ${escapeHTML(ingredient.name)}</li>`;
  }).join('');
  const steps = (recipe.steps || []).map((step) => `<li>${escapeHTML(step)}</li>`).join('');
  return `<details class="recipe-detail">
    <summary><strong>${label}: ${escapeHTML(recipe.name)}</strong><span class="small muted"> ${recipe.calories} kcal per serving &middot; ${recipe.protein}g protein</span></summary>
    <div class="small muted" style="margin-top:8px">${escapeHTML(cookingDetails)}</div>
    <div class="small muted" style="margin-top:8px">Ingredients to buy for ${servings} servings</div>
    <ul>${ingredients}</ul>
    <div class="small muted">Step-by-step instructions</div>
    <ol>${steps}</ol>
  </details>`;
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}