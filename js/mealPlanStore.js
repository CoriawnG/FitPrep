import { get, put } from './db.js';
import { loadRecipes } from './recipes.js';
import { generateMealPlan, getMealPlanProfileKey } from './planner.js';

const MEAL_PLAN_VERSION = 5;

export async function getCurrentMealPlan(profile) {
  const today = new Date().toISOString().slice(0, 10);
  const id = 'plan_' + today;
  const profileKey = getMealPlanProfileKey(profile);
  const existing = await get('mealplans', id);
  if (existing?.mealPlanVersion === MEAL_PLAN_VERSION
    && existing.profileKey === profileKey
    && Array.isArray(existing.meals)) {
    return existing;
  }

  const recipes = await loadRecipes();
  const mealPlan = generateMealPlan(profile, recipes, new Date(), 7);
  const savedPlan = {
    id,
    ...mealPlan,
    createdAt: new Date().toISOString()
  };
  await put('mealplans', savedPlan);
  return savedPlan;
}
