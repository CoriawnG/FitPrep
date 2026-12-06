// Nutrition calculator tests (rules-based, health safety)
import { calculateNutrition } from '../js/planner.js';
import { MIN_CALORIES } from '../js/config.js';

let pass = 0, fail = 0;
function assert(cond, msg) {
  if (cond) { pass++; } else { fail++; console.error('FAIL:', msg); }
}

const base = { age: 30, height: 170, weight: 70, heightUnit: 'cm', weightUnit: 'kg', sex: 'male', primaryGoal: 'general_health', daysPerWeek: 3 };

// lose fat -> deficit but never below MIN_CALORIES
const lose = calculateNutrition({ ...base, primaryGoal: 'lose_fat' });
assert(lose.calories >= MIN_CALORIES, 'lose fat calories >= minimum');
assert(lose.calories < calculateNutrition({ ...base }).calories, 'lose fat < maintenance');

// build muscle -> surplus
const build = calculateNutrition({ ...base, primaryGoal: 'build_muscle' });
assert(build.calories > calculateNutrition({ ...base }).calories, 'build muscle > maintenance');

// training days slightly more calories than rest days
assert(lose.trainingDayCalories >= lose.restDayCalories, 'training day >= rest day');

const heightInInches = calculateNutrition({ ...base, height: 63, heightUnit: 'in' });
const heightInCentimeters = calculateNutrition({ ...base, height: 160.02, heightUnit: 'cm' });
assert(heightInInches.bmr === heightInCentimeters.bmr, 'height stored as 63 inches converts correctly for nutrition');

// extreme deficit is clamped: very low weight shouldn't crash; calories still >= min
const extreme = calculateNutrition({ ...base, weight: 40, primaryGoal: 'lose_fat' });
assert(extreme.calories >= MIN_CALORIES, 'extreme low weight still >= min');

// protein present
assert(lose.protein > 0, 'protein > 0');

console.log(`nutrition tests: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);