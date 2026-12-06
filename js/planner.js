// FitPrep plan generator (rules-based). Pure functions; easy to test.
import { filterExercises, pickRandom, MUSCLE_GROUPS } from './exercises.js';
import { filterRecipes, pickRandom as pickRecipes } from './recipes.js';
import { MIN_CALORIES } from './config.js';

const WEEK_DAYS = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];

export function getLocalDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getWeekStartDate(date) {
  const weekStart = new Date(date);
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  return weekStart;
}

export function findWorkoutForDate(plans, dateKey) {
  for (const plan of plans) {
    const days = Array.isArray(plan.days) ? plan.days : [plan];
    const workout = days.find((day) => day.date === dateKey);
    if (workout) return workout;
  }
  return null;
}

// ---------- Nutrition ----------
export function calculateNutrition(profile) {
  const age = Number(profile.age) || 30;
  const weightKg = (profile.weightUnit === 'lbs' ? (Number(profile.weight) || 70) * 0.453592 : (Number(profile.weight) || 70));
  const heightCm = (profile.heightUnit === 'in' ? (Number(profile.height) || 170) * 2.54 : (Number(profile.height) || 170));
  const sex = profile.sex || 'male';
  const goal = profile.primaryGoal || 'general_health';
  const active = (profile.daysPerWeek || 3) >= 3;

  let bmr = (10 * weightKg) + (6.25 * heightCm) - (5 * age) + (sex === 'male' ? 5 : -161);
  const tdee = bmr * 1.375;
  let target = tdee;
  if (goal === 'lose_fat') target = tdee - 400;
  else if (goal === 'build_muscle' || goal === 'strength') target = tdee + 250;
  target = Math.max(target, MIN_CALORIES);
  const proteinG = Math.round(weightKg * 1.8);
  const fatG = Math.round(weightKg * 0.8);
  const carbsG = Math.round((target - (proteinG * 4) - (fatG * 9)) / 4);
  const trainingDayCalories = Math.round(target + (active ? 150 : 0));
  const restDayCalories = Math.round(target - (active ? 100 : 0));
  return {
    calories: Math.round(target), protein: proteinG, carbs: carbsG, fat: fatG,
    trainingDayCalories, restDayCalories, bmr: Math.round(bmr), tdee: Math.round(tdee),
  };
}
// ---------- Missed workout handling ----------
export function reshuffleWeek(plan, completedDates) {
  const remaining = plan.filter((d) => d.type === 'workout' && !completedDates.includes(d.date));
  const newPlan = plan.map((d) => ({ ...d }));
  let ri = 0;
  for (const d of newPlan) {
    if (d.type === 'workout' && !completedDates.includes(d.date)) {
      if (ri < remaining.length) {
        d.exercises = remaining[ri].exercises;
        d.note = remaining[ri].note;
        d.type = 'workout';
        ri++;
      } else {
        d.type = 'rest'; d.exercises = []; d.note = 'Recovery day';
      }
    }
  }
  return newPlan;
}
// ---------- Meal plan ----------
export function generateMealPlan(profile, recipes, startDate = new Date(), days = 7) {
  const dietFilters = profile.dietFilters || ['none'];
  const allergies = profile.allergies || [];
  const disliked = profile.dislikedFoods || [];
  const budget = profile.budgetFriendly;
  const servings = Number(profile.servings) || 2;
  const availableEquipment = [
    ...(profile.hasBlender ? ['blender'] : []),
    ...(profile.hasOven !== false ? ['oven'] : []),
    ...(profile.hasStovetop !== false ? ['stovetop'] : [])
  ];
  const eligible = filterRecipes(recipes, {
    dietFilters,
    allergies,
    disliked,
    budgetFriendly: budget,
    maxCostTier: budget ? 'budget' : undefined,
    availableEquipment
  });
  const mainMeals = eligible.filter((recipe) => recipe.meal !== 'snack');
  if (mainMeals.length === 0) return { meals: [], note: 'No full meals match your filters. Try relaxing them in Settings.' };
  const mealPlanProfileKey = getMealPlanProfileKey(profile);
  const meals = [];
  const assignMainMeal = (mealType) => {
    const candidates = mainMeals.filter((recipe) => recipe.meal === mealType);
    const choices = candidates.length ? candidates : mainMeals;
    return choices[Math.floor(Math.random() * choices.length)];
  };
  const snacks = eligible.filter((recipe) => recipe.meal === 'snack');
  const assignSnack = () => snacks.length ? snacks[Math.floor(Math.random() * snacks.length)] : null;
  for (let d = 0; d < days; d++) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + d);
    const dayStr = WEEK_DAYS[d % WEEK_DAYS.length];
    meals.push({
      day: dayStr,
      date: getLocalDateKey(date),
      breakfast: assignMainMeal('breakfast'),
      lunch: assignMainMeal('lunch'),
      dinner: assignMainMeal('dinner'),
      snack: assignSnack(),
      servings
    });
  }
  return { meals, note: '', mealPlanVersion: 5, profileKey: mealPlanProfileKey };
}

export function getMealPlanProfileKey(profile) {
  return JSON.stringify({
    dietFilters: profile.dietFilters || ['none'],
    allergies: profile.allergies || [],
    dislikedFoods: profile.dislikedFoods || [],
    budgetFriendly: Boolean(profile.budgetFriendly),
    servings: Number(profile.servings) || 2,
    hasBlender: Boolean(profile.hasBlender),
    hasOven: profile.hasOven !== false,
    hasStovetop: profile.hasStovetop !== false
  });
}
// ---------- Progressive overload ----------
export function suggestOverload(exerciseId, logs) {
  const exLogs = logs.filter((l) => l.exerciseId === exerciseId);
  if (exLogs.length === 0) return null;
  const last = exLogs[exLogs.length - 1];
  const prev = exLogs[exLogs.length - 2];
  const lastAvgWeight = averageWeight(last.sets);
  const prevAvgWeight = prev ? averageWeight(prev.sets) : lastAvgWeight;
  const lastReps = last.sets.reduce((a,s)=>a+(s.reps||0),0)/last.sets.length;
  const suggestion = {};
  if (prev && lastAvgWeight >= prevAvgWeight && lastReps >= 10) {
    suggestion.action = 'increase';
    suggestion.weight = Math.round((lastAvgWeight + 2.5) * 10) / 10;
    suggestion.reps = '8-10';
    suggestion.msg = 'You hit the top of the rep range — try +2.5 kg next time.';
  } else if (prev && lastAvgWeight < prevAvgWeight) {
    suggestion.action = 'maintain';
    suggestion.weight = lastAvgWeight;
    suggestion.msg = 'Keep the same weight, focus on clean reps.';
  } else {
    suggestion.action = 'maintain';
    suggestion.weight = lastAvgWeight;
    suggestion.msg = 'Build up reps before adding weight.';
  }
  return suggestion;
}
function averageWeight(sets) {
  const vals = sets.filter((s) => s.weight).map((s) => Number(s.weight));
  if (vals.length === 0) return 0;
  return vals.reduce((a,b)=>a+b,0)/vals.length;
}
// ---------- Workout plan ----------
function goalStructure(goal, experience) {
  const sessions = { beginner: 2, intermediate: 3, advanced: 4 }[experience] || 3;
  const splits = {
    lose_fat: ['full body','full body','cardio','full body','cardio','rest','rest'],
    build_muscle: ['upper','lower','rest','push','pull','legs','rest'],
    strength: ['lower','upper','rest','lower','upper','rest','rest'],
    endurance: ['cardio','cardio','rest','cardio','cardio','rest','rest'],
    general_health: ['full body','rest','full body','rest','full body','rest','rest'],
  };
  return { sessions, split: splits[goal] || splits.general_health };
}
function equipmentAvailable(profile) {
  const eq = new Set(profile.equipment || []);
  eq.add('bodyweight only');
  return eq;
}
function chooseExerciseForSlot(candidates, usedIds, rng) {
  const avail = candidates.filter((e) => !usedIds.has(e.id));
  if (avail.length === 0) return null;
  return pickRandom(avail, 1, rng)[0];
}
export function generateWorkoutPlan(profile, exercises, startDate = new Date(), random = Math.random) {
  const { sessions: experienceSessions, split } = goalStructure(profile.primaryGoal, profile.experience);
  const requestedSessions = Number(profile.daysPerWeek);
  const sessions = Number.isFinite(requestedSessions) && requestedSessions > 0
    ? Math.min(7, Math.max(1, Math.round(requestedSessions)))
    : experienceSessions;
  const sourceSlots = split.filter((slot) => slot !== 'rest');
  const workoutSlots = Array.from({ length: sessions }, (_, index) =>
    sourceSlots[index % sourceSlots.length] || 'full body'
  );
  const preferredDays = [...new Set((profile.preferredDays || [])
    .map(Number)
    .filter((day) => Number.isInteger(day) && day >= 0 && day < 7))]
    .sort((a, b) => a - b)
    .slice(0, sessions);
  const defaultDays = Array.from({ length: sessions }, (_, index) => Math.floor(index * 7 / sessions));
  for (const day of defaultDays) {
    if (preferredDays.length >= sessions) break;
    if (!preferredDays.includes(day)) preferredDays.push(day);
  }
  for (let day = 0; preferredDays.length < sessions; day++) {
    if (!preferredDays.includes(day)) preferredDays.push(day);
  }
  preferredDays.sort((a, b) => a - b);
  const slotByDay = new Map(preferredDays.map((day, index) => [day, workoutSlots[index]]));
  const injuries = profile.injuries || [];
  const equip = equipmentAvailable(profile);
  const difficulty = { beginner: 'beginner', intermediate: 'beginner', advanced: 'intermediate' }[profile.experience];
  const usedIds = new Set();
  const rng = random;
  const plan = [];
  for (let d = 0; d < 7; d++) {
    const day = WEEK_DAYS[d];
    const slot = slotByDay.get(d) || 'rest';
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + d);
    if (slot === 'rest') {
      plan.push({ day, date: getLocalDateKey(date), type: 'rest', exercises: [], note: 'Recovery day' });
      continue;
    }
    const dayExercises = [];
    if (slot === 'cardio') {
      const cardio = filterExercises(exercises, { availableEquipment: [...equip], injuries, difficulty, muscle: 'cardio' });
      const equipmentCardio = cardio.filter((exercise) =>
        exercise.equipment.some((item) => item !== 'bodyweight only')
      );
      const ex = chooseExerciseForSlot(equipmentCardio.length ? equipmentCardio : cardio, usedIds, rng);
      if (ex) {
        const durationMinutes = Math.min(60, Math.max(15, Number(profile.minutesPerSession) || 30));
        const treadmillSpeedMph = ex.id === 'ex_treadmill_walk' ? 3 : ex.id === 'ex_treadmill_run' ? 5 : null;
        const isHighKnees = ex.id === 'ex_high_knees';
        dayExercises.push({
          exerciseId: ex.id,
          name: ex.name,
          muscle: ex.muscle,
          durationMinutes: isHighKnees ? null : durationMinutes,
          distanceMiles: !isHighKnees && treadmillSpeedMph
            ? Math.round(durationMinutes * treadmillSpeedMph / 60 * 10) / 10
            : null,
          distanceYards: isHighKnees ? 20 : null,
          intensity: 'Steady, conversational pace (about 4-6/10 effort)',
          sets: isHighKnees ? 3 : 1,
          reps: '',
          weight: '',
          restSec: isHighKnees ? 45 : 0,
          note: 'Steady cardio',
          formTips: ex.formTips,
          demo: ex.demo,
          equipment: ex.equipment,
          loggedSets: []
        });
      }
    } else if (slot === 'full body') {
      const muscles = ['chest','back','legs','shoulders','core'];
      for (const m of muscles) {
        const cand = filterExercises(exercises, { availableEquipment: [...equip], injuries, difficulty, muscle: m });
        const ex = chooseExerciseForSlot(cand, usedIds, rng);
        if (ex) dayExercises.push(buildExerciseEntry(ex));
      }
    } else {
      let muscles = [];
      if (slot === 'upper') muscles = ['chest','back','shoulders','arms'];
      if (slot === 'lower') muscles = ['legs'];
      if (slot === 'push') muscles = ['chest','shoulders','arms'];
      if (slot === 'pull') muscles = ['back','arms'];
      const count = slot === 'lower' ? 4 : 3;
      let picked = 0;
      for (const m of muscles) {
        if (picked >= count) break;
        const cand = filterExercises(exercises, { availableEquipment: [...equip], injuries, difficulty, muscle: m });
        const ex = chooseExerciseForSlot(cand, usedIds, rng);
        if (ex) { dayExercises.push(buildExerciseEntry(ex)); picked++; }
      }
    }
    plan.push({ day, date: getLocalDateKey(date), type: 'workout', exercises: dayExercises, note: slot });
  }
  return { plan, sessions, generatedAt: new Date().toISOString() };
}
function buildExerciseEntry(ex) {
  const reps = { beginner: '10-12', intermediate: '8-10', advanced: '6-8' }[ex.difficulty] || '10-12';
  return {
    exerciseId: ex.id, name: ex.name, muscle: ex.muscle,
    sets: 3, reps, weight: '', restSec: 90,
    formTips: ex.formTips, demo: ex.demo, equipment: ex.equipment,
    contraindications: ex.contraindications, loggedSets: [],
  };
}