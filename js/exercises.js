// Bundled exercise library loader (cached by service worker for offline use)
let EXERCISES = null;

export async function loadExercises() {
  if (EXERCISES) return EXERCISES;
  const isNode = typeof process !== 'undefined' && process.versions && process.versions.node;
  if (isNode) {
    const fs = await import('fs');
    const path = await import('path');
    const filePath = path.join(process.cwd(), 'data', 'exercises.json');
    EXERCISES = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return EXERCISES;
  }
  const res = await fetch('data/exercises.json');
  if (!res.ok) throw new Error('Failed to load exercise library');
  EXERCISES = await res.json();
  return EXERCISES;
}

export function filterExercises(exercises, { availableEquipment, injuries, difficulty, muscle, excludeIds = [] }) {
  const injSet = new Set(injuries.filter(i => i !== 'none'));
  return exercises.filter((e) => {
    if (excludeIds.includes(e.id)) return false;
    if (difficulty && e.difficulty !== difficulty) return false;
    if (muscle && e.muscle !== muscle) return false;
    // contraindications: skip if user has that injury
    if (e.contraindications.some(c => injSet.has(c))) return false;
    // equipment: all required equipment must be available (bodyweight always ok)
    const need = new Set(e.equipment);
    const have = new Set(availableEquipment);
    have.add('bodyweight only');
    for (const n of need) if (!have.has(n)) return false;
    return true;
  });
}

export function pickRandom(list, n, rng = Math.random) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}

export function getExerciseById(exercises, id) {
  return exercises.find((e) => e.id === id);
}

export const MUSCLE_GROUPS = ['chest','back','legs','shoulders','arms','core','full body','cardio'];