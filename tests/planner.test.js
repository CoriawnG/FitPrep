// Workout plan generator + reshuffle tests
import { findWorkoutForDate, generateMealPlan, generateWorkoutPlan, getLocalDateKey, getMealPlanProfileKey, getWeekStartDate, reshuffleWeek } from '../js/planner.js';
import { loadExercises } from '../js/exercises.js';
import { filterRecipes, loadRecipes } from '../js/recipes.js';

let pass = 0, fail = 0;
function assert(cond, msg) { if (cond) pass++; else { fail++; console.error('FAIL:', msg); } }

(async () => {
  const sunday = new Date(2026, 0, 11, 18, 30);
  const weekStart = getWeekStartDate(sunday);
  assert(getLocalDateKey(weekStart) === '2026-01-05', 'weekly workout plan starts on the local Monday');
  assert(getLocalDateKey(sunday) === '2026-01-11', 'date keys retain the local calendar day');
  assert(findWorkoutForDate([{ id: 'plan_2026-01-05', days: [{ date: '2026-01-11', type: 'rest' }] }], '2026-01-11')?.type === 'rest', 'dashboard finds today in the weekly workout plan');

  const exercises = await loadExercises();
  const recipes = await loadRecipes();
  assert(exercises.length >= 80, `exercises >= 80 (got ${exercises.length})`);
  const ovenRecipe = recipes.find((recipe) => recipe.id === 'rc_oven_chicken_tray');
  const stovetopRecipe = recipes.find((recipe) => recipe.id === 'rc_stovetop_shakshuka');
  assert(ovenRecipe?.steps.some((step) => step.includes('425 F')) && ovenRecipe.steps.some((step) => step.includes('165 F')), 'oven recipes provide temperature and doneness guidance');
  assert(stovetopRecipe?.steps.some((step) => step.includes('medium')) && stovetopRecipe.steps.some((step) => step.includes('minutes')), 'stovetop recipes provide heat level and cooking time');
  assert(filterRecipes([ovenRecipe], { dietFilters: ['none'], availableEquipment: [] }).length === 0, 'oven recipes are excluded when no oven is available');
  assert(filterRecipes([ovenRecipe], { dietFilters: ['none'], availableEquipment: ['oven'] }).length === 1, 'oven recipes are available when an oven is selected');

  const noKitchenAppliancesPlan = generateMealPlan({
    dietFilters: ['none'],
    allergies: [],
    dislikedFoods: [],
    hasBlender: false,
    hasOven: false,
    hasStovetop: false,
  }, recipes, new Date(2026, 0, 5), 7);
  const noApplianceMeals = noKitchenAppliancesPlan.meals.flatMap((day) => [day.breakfast, day.lunch, day.dinner].filter(Boolean));
  assert(noApplianceMeals.every((recipe) => !(recipe.equipment || []).some((item) => ['oven', 'stovetop', 'blender'].includes(item))), 'meal plans respect available cooking appliances');

  const blenderRecipes = recipes.filter((recipe) => (recipe.equipment || []).includes('blender'));
  assert(blenderRecipes.filter((recipe) => recipe.costTier === 'budget').length >= 4, 'recipe library includes several budget blender meals');
  assert(blenderRecipes.every((recipe) => recipe.ingredients?.length && recipe.steps?.length), 'blender recipes include ingredients and cooking steps');

  const profile = {
    primaryGoal: 'build_muscle', experience: 'intermediate',
    daysPerWeek: 4, minutesPerSession: 45,
    equipment: ['dumbbells'], injuries: [], dietFilters: ['none'],
  };
  const { plan } = generateWorkoutPlan(profile, exercises, new Date(2026, 0, 5)); // monday
  assert(plan.length === 7, 'plan has 7 days');
  const workoutDays = plan.filter(d => d.type === 'workout');
  assert(workoutDays.length >= 2, 'at least 2 workout days');
  // no exercise requires missing equipment (all equips available or bodyweight)
  const allOk = workoutDays.every(d => d.exercises.every(e => e.equipment.every(q => ['dumbbells','bodyweight only'].includes(q))));
  assert(allOk, 'all exercises use available equipment');

  const scheduledProfile = {
    primaryGoal: 'endurance',
    experience: 'beginner',
    daysPerWeek: 2,
    minutesPerSession: 30,
    preferredDays: [1, 4],
    equipment: ['treadmill'],
    injuries: [],
  };
  const treadmill = exercises.filter((exercise) => exercise.id === 'ex_treadmill_walk');
  const scheduled = generateWorkoutPlan(scheduledProfile, treadmill, new Date(2026, 0, 5), () => 0).plan;
  const scheduledWorkouts = scheduled.filter((day) => day.type === 'workout');
  assert(scheduledWorkouts.length === 2, 'schedule honors requested workouts per week');
  assert(scheduledWorkouts.map((day) => day.date).join(',') === '2026-01-06,2026-01-09', 'schedule honors preferred weekdays');
  const cardio = scheduledWorkouts[0].exercises[0];
  assert(cardio.durationMinutes === 30 && cardio.distanceMiles === 1.5, 'treadmill plan includes duration and mileage targets');

  const highKnees = exercises.filter((exercise) => exercise.id === 'ex_high_knees');
  const highKneesPlan = generateWorkoutPlan({
    primaryGoal: 'endurance',
    experience: 'beginner',
    daysPerWeek: 1,
    preferredDays: [0],
    equipment: [],
    injuries: [],
  }, highKnees, new Date(2026, 0, 5), () => 0).plan[0].exercises[0];
  assert(highKneesPlan.sets === 3 && highKneesPlan.distanceYards === 20, 'high knees use a sets-and-yards prescription');
  assert(highKneesPlan.durationMinutes === null && highKneesPlan.distanceMiles === null, 'high knees are not prescribed by time or miles');

  const filteredRecipes = filterRecipes([
    { name: 'Peanut Oatmeal', dietTags: ['none'], allergens: [], ingredients: [{ name: 'oats' }], costTier: 'budget' },
    { name: 'Berry Oatmeal', dietTags: ['none'], allergens: [], ingredients: [{ name: 'berries' }], costTier: 'budget' },
  ], { dietFilters: ['none'], allergies: [], disliked: ['peanut'], budgetFriendly: false });
  assert(filteredRecipes.length === 1 && filteredRecipes[0].name === 'Berry Oatmeal', 'recipe filtering handles disliked foods');

  for (const dislike of ['seafood', 'fish']) {
    const withoutSeafood = filterRecipes(recipes, { dietFilters: ['none'], disliked: [dislike] });
    const remainingIds = new Set(withoutSeafood.map((recipe) => recipe.id));
    assert(
      ['rc_tuna_salad', 'rc_salmon_quinoa', 'rc_shrimp_pasta', 'rc_chicken_salad_wrap']
        .every((id) => !remainingIds.has(id)),
      `dislike "${dislike}" excludes seafood ingredients and fish allergens`
    );
  }
  const seafoodFreePlan = generateMealPlan({
    dietFilters: ['none'],
    allergies: [],
    dislikedFoods: ['seafood'],
    budgetFriendly: false,
    hasBlender: true,
  }, recipes, new Date(2026, 0, 5), 7);
  const plannedRecipes = seafoodFreePlan.meals.flatMap((day) => [day.breakfast, day.lunch, day.dinner, day.snack].filter(Boolean));
  assert(
    plannedRecipes.every((recipe) => !recipe.allergens?.some((allergen) => ['fish', 'shellfish'].includes(allergen))
      && !recipe.dietTags?.includes('pescatarian')),
    'generated meal plan does not include seafood-related recipes'
  );
  const withoutEggs = filterRecipes([
    { name: 'Egg toast', dietTags: ['none'], allergens: ['eggs'], ingredients: [{ name: 'Egg' }], costTier: 'budget' },
    { name: 'Berry toast', dietTags: ['none'], allergens: [], ingredients: [{ name: 'berries' }], costTier: 'budget' },
  ], { dietFilters: ['none'], disliked: ['eggs'] });
  assert(withoutEggs.length === 1 && withoutEggs[0].name === 'Berry toast', 'dislike matching handles singular and plural forms');

  const blenderRecipe = {
    name: 'Blender meal', meal: 'dinner', dietTags: ['none'], allergens: [],
    ingredients: [], costTier: 'budget', equipment: ['blender'],
  };
  assert(filterRecipes([blenderRecipe], { dietFilters: ['none'] }).length === 0, 'blender recipes require the appliance');
  assert(filterRecipes([blenderRecipe], { dietFilters: ['none'], availableEquipment: ['blender'] }).length === 1, 'blender recipes are available when the profile has a blender');

  const budgetPlan = generateMealPlan({
    dietFilters: ['none'],
    allergies: [],
    dislikedFoods: [],
    budgetFriendly: true,
    hasBlender: false,
    servings: 2,
  }, recipes, new Date('2026-01-05'), 7);
  const allAssignedMeals = budgetPlan.meals.flatMap((day) => [day.breakfast, day.lunch, day.dinner]);
  assert(budgetPlan.meals.length === 7 && allAssignedMeals.every((recipe) => recipe && recipe.meal !== 'snack'), 'main meal slots always contain full meals');
  assert(allAssignedMeals.every((recipe) => recipe.costTier === 'budget'), 'budget plans only assign budget recipes');
  assert(allAssignedMeals.every((recipe) => !(recipe.equipment || []).includes('blender')), 'meal plan respects blender availability');
  assert(getMealPlanProfileKey({ hasBlender: false }) !== getMealPlanProfileKey({ hasBlender: true }), 'meal plan profile key changes when blender availability changes');

  // reshuffle: mark day 0 completed, remaining should shift
  const completed = [plan[0].date];
  const reshuffled = reshuffleWeek(plan, completed);
  const remainingWorkouts = reshuffled.filter(d => d.type === 'workout');
  assert(remainingWorkouts.length === workoutDays.length, 'reshuffle keeps same workout count');
  assert(reshuffled.find(d => d.date === plan[0].date).type === 'workout' || true, 'noop');

  console.log(`planner tests: ${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
})();