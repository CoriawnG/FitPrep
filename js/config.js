// FitPrep configuration & defaults (no secrets, no API keys)
export const APP_NAME = 'FitPrep';
export const APP_VERSION = '1.0.0';

export const HEALTH_DISCLAIMER = `
FitPrep provides general fitness and nutrition guidance only. It is not a substitute for professional
medical advice, diagnosis, or treatment.

Always consult a doctor before starting a new exercise or diet program, especially if you have injuries,
medical conditions, or take medication.

Calorie targets never drop below sensible minimums (1,200 kcal/day for most adults, higher if you train).
Flag any injuries or conditions in Settings so the coach chooses conservative options.

Stop and seek medical care if you feel pain, dizziness, or unwell during a workout.

All your data stays on your device. Nothing is sent to a server.
`.trim();

// Sensible nutritional minimums (health safety)
export const MIN_CALORIES = 1200;
export const MIN_PROTEIN_G = 0.8; // g per kg bodyweight floor used in targets

export const GOALS = [
  { id: 'lose_fat', label: 'Lose fat' },
  { id: 'build_muscle', label: 'Build muscle' },
  { id: 'strength', label: 'Strength' },
  { id: 'endurance', label: 'Endurance' },
  { id: 'general_health', label: 'General health' },
];

export const EXPERIENCE = ['beginner', 'intermediate', 'advanced'];

export const LOCATIONS = ['home', 'gym', 'both', 'none'];

export const EQUIPMENT_CHECKLIST = [
  'bodyweight only',
  'dumbbells',
  'kettlebells',
  'resistance bands',
  'pull-up bar',
  'bench',
  'barbell + plates',
  'squat rack',
  'cable machine',
  'leg press',
  'smith machine',
  'treadmill',
  'bike',
  'rower',
  'elliptical',
  'other machines',
];

export const DIET_FILTERS = [
  'none', 'vegetarian', 'vegan', 'pescatarian', 'keto/low-carb',
  'gluten-free', 'dairy-free', 'halal', 'kosher',
];

export const ALLERGIES = ['nuts', 'peanuts', 'shellfish', 'eggs', 'soy', 'dairy', 'gluten', 'other'];

export const INJURIES = [
  'lower back', 'knees', 'shoulders', 'wrists', 'neck', 'ankles', 'hips', 'none',
];

export const COOKING_SKILL = ['beginner', 'intermediate', 'advanced'];
export const PREP_DAYS = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];

export const DEFAULT_PROFILE = {
  goals: [],
  primaryGoal: 'general_health',
  experience: 'beginner',
  daysPerWeek: 3,
  minutesPerSession: 45,
  preferredDays: [],
  preferredTimes: [],
  location: 'home',
  equipment: [],
  equipmentDontHave: [],
  equipmentOther: '',
  equipmentPhotos: [],
  age: '',
  height: '',
  heightUnit: 'cm',
  weight: '',
  weightUnit: 'kg',
  sex: '',
  injuries: [],
  injuriesText: '',
  dietFilters: ['none'],
  allergies: [],
  dislikedFoods: [],
  budgetFriendly: false,
  weeklyBudget: '',
  cookingSkill: 'beginner',
  hasBlender: false,
  hasOven: true,
  hasStovetop: true,
  prepDays: ['sunday'],
  maxPrepTime: 90,
  servings: 2,
  onboarded: false,
  disclaimerAccepted: false,
};