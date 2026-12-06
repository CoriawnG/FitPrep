// Workout page - weekly plan, set logging, rest timer, swaps
import { get, put } from '../db.js';
import { loadExercises, filterExercises } from '../exercises.js';
import { generateWorkoutPlan, getLocalDateKey, getWeekStartDate } from '../planner.js';
import { navLinkActive, toast } from '../ui.js';

let currentPlan = [];
let currentDayIdx = 0;
let restSeconds = 0;
let restTimer = null;
let exercises = [];
const WORKOUT_PLAN_VERSION = 5;

function getWorkoutProfileKey(profile) {
  return JSON.stringify({
    primaryGoal: profile.primaryGoal,
    experience: profile.experience,
    daysPerWeek: profile.daysPerWeek,
    preferredDays: profile.preferredDays || [],
    minutesPerSession: profile.minutesPerSession,
    equipment: profile.equipment || [],
    injuries: profile.injuries || []
  });
}

export async function initWorkout(container) {
  navLinkActive('workout');
  const profile = await get('profile', 'profile');
  if (!profile || !profile.onboarded) {
    container.innerHTML = '<div class="card alert alert--info">Complete onboarding first.</div>';
    return;
  }

  exercises = await loadExercises();
  const now = new Date();
  const today = getLocalDateKey(now);
  const weekStart = getWeekStartDate(now);
  const weekStartKey = getLocalDateKey(weekStart);
  const planId = 'plan_' + weekStartKey;
  const existing = await get('workouts', planId);
  const profileKey = getWorkoutProfileKey(profile);
  if (existing && existing.planVersion === WORKOUT_PLAN_VERSION
    && existing.profileKey === profileKey
    && existing.weekStart === weekStartKey
    && Array.isArray(existing.days)) {
    currentPlan = existing.days;
  } else {
    currentPlan = generateWorkoutPlan(profile, exercises, weekStart).plan;
    await put('workouts', {
      id: planId,
      planVersion: WORKOUT_PLAN_VERSION,
      weekStart: weekStartKey,
      profileKey,
      days: currentPlan,
      createdAt: new Date().toISOString()
    });
  }

  currentDayIdx = currentPlan.findIndex((workout) => workout.date === today);
  if (currentDayIdx < 0) {
    throw new Error(`Workout plan for week ${weekStartKey} does not include today's date (${today}).`);
  }
  await renderWorkout(container);
}

export async function renderWorkout(container) {
  if (!exercises.length) exercises = await loadExercises();
  const workout = currentPlan[currentDayIdx];
  if (!workout) {
    container.innerHTML = '<div class="card alert alert--info">No workout scheduled.</div>';
    return;
  }

  const previous = currentDayIdx > 0
    ? '<button class="btn small secondary" id="btnPrevDay">Prev day</button>'
    : '';
  const next = currentDayIdx < currentPlan.length - 1
    ? '<button class="btn small secondary" id="btnNextDay">Next day</button>'
    : '';

  if (workout.type === 'rest') {
    container.innerHTML = `<div class="card"><div class="card-title">${workout.day} - Rest day</div><p>${workout.note}</p>${previous}${next}</div>`;
    wireNav(container);
    return;
  }

  const items = workout.exercises.map((exercise) => {
    const isHighKnees = exercise.exerciseId === 'ex_high_knees';
    const isCardio = exercise.muscle === 'cardio' && !isHighKnees;
    const prescription = isHighKnees
      ? `<div class="field" style="margin:8px 0 0">
          <label>Sets &times; Distance (yards)</label>
          <input type="number" class="set-sets" value="${exercise.sets || 3}" min="1" max="20" style="width:70px" aria-label="High knees sets">
          <input type="number" class="distance-yards" value="${exercise.distanceYards || 20}" min="1" max="500" step="1" style="width:90px" aria-label="Distance in yards">
          <button class="btn small primary" id="log_${exercise.exerciseId}">Log high knees</button>
        </div>`
      : isCardio
      ? `<div class="field cardio-prescription" style="margin:8px 0 0">
          <label>Cardio targets</label>
          <label>Duration (minutes)
            <input type="number" class="duration-min" value="${exercise.durationMinutes || 30}" min="5" max="180" step="1">
          </label>
          ${exercise.distanceMiles !== null && exercise.distanceMiles !== undefined
            ? `<label>Distance (miles)
                <input type="number" class="distance-miles" value="${exercise.distanceMiles}" min="0.1" max="50" step="0.1">
              </label>`
            : ''}
          <p class="small muted">${exercise.intensity || 'Steady, comfortable pace'}</p>
          <button class="btn small primary" id="log_${exercise.exerciseId}">Log cardio</button>
        </div>`
      : `<div class="field" style="margin:8px 0 0">
          <label>Sets &times; Reps &times; Weight</label>
          <input type="number" class="set-sets" value="${exercise.sets}" min="1" max="20" style="width:60px">
          <input type="text" class="set-reps" value="${exercise.reps}" placeholder="reps" style="width:90px">
          <input type="number" class="set-weight" value="${exercise.weight}" placeholder="kg" step="any" style="width:80px">
          <button class="btn small primary" id="log_${exercise.exerciseId}">Log set</button>
        </div>
        <div class="field" style="margin:6px 0">
          <label>Rest timer</label>
          <button class="btn small secondary" id="rest_${exercise.exerciseId}">Start ${exercise.restSec}s rest</button>
          <span id="restdisp_${exercise.exerciseId}" class="small muted"></span>
        </div>`;
    return `
      <div class="card" data-id="${exercise.exerciseId}">
        <div><div style="font-weight:700">${exercise.name}</div><div class="small muted">${exercise.muscle} &middot; ${exercise.equipment.join(', ')}</div></div>
        ${prescription}
        <div class="small muted">${exercise.formTips || ''}</div>
        <a href="${exercise.demo || '#'}" target="_blank" rel="noopener" class="small">Demo &rarr;</a>
        <div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">
          <button class="btn small secondary" id="swap_${exercise.exerciseId}">Swap exercise</button>
          <button class="btn small secondary" id="busy_${exercise.exerciseId}">Equipment busy</button>
        </div>
        <div id="logged_${exercise.exerciseId}" class="small muted"></div>
      </div>`;
  }).join('');

  const dayLabel = workout.day.charAt(0).toUpperCase() + workout.day.slice(1);
  container.innerHTML = `<div class="section-header"><h1>${dayLabel}</h1></div>${items}<div style="display:flex;gap:8px">${previous}${next}</div>`;
  wireExercises(container, workout.exercises);
  wireNav(container);
}

function wireExercises(container, selectedExercises) {
  for (const exercise of selectedExercises) {
    container.querySelector('#log_' + exercise.exerciseId).onclick = async () => {
      const card = container.querySelector('[data-id="' + exercise.exerciseId + '"]');
      const isHighKnees = exercise.exerciseId === 'ex_high_knees';
      const isCardio = exercise.muscle === 'cardio' && !isHighKnees;
      const durationMinutes = isCardio ? Number(card.querySelector('.duration-min').value) : null;
      const distanceMiles = isCardio ? Number(card.querySelector('.distance-miles')?.value) || null : null;
      const setCount = isHighKnees ? Number(card.querySelector('.set-sets').value) : null;
      const distanceYards = isHighKnees ? Number(card.querySelector('.distance-yards').value) : null;
      const reps = isCardio || isHighKnees ? null : card.querySelector('.set-reps').value || '-';
      const weight = isCardio || isHighKnees ? '' : card.querySelector('.set-weight').value || '';
      const log = {
        id: 'log_' + currentPlan[currentDayIdx].date + '_' + exercise.exerciseId + '_' + Date.now(),
        date: currentPlan[currentDayIdx].date,
        exerciseId: exercise.exerciseId,
        sets: isCardio
          ? [{ durationMinutes, distanceMiles }]
          : isHighKnees
            ? [{ sets: setCount, distanceYards }]
          : [{ reps, weight }],
        loggedAt: new Date().toISOString()
      };
      await put('logs', log);
      exercise.loggedSets.push(isCardio
        ? { durationMinutes, distanceMiles }
        : isHighKnees
          ? { sets: setCount, distanceYards }
          : { reps, weight });
      container.querySelector('#logged_' + exercise.exerciseId).textContent = isCardio
        ? 'Logged: ' + durationMinutes + ' min' + (distanceMiles ? ' · ' + distanceMiles + ' mi' : '')
        : isHighKnees
          ? 'Logged: ' + setCount + ' sets × ' + distanceYards + ' yd'
          : 'Logged: ' + reps + ' reps' + (weight ? ' @ ' + weight + ' kg' : '');
      toast(isCardio ? 'Cardio logged' : isHighKnees ? 'High knees logged' : 'Set logged', 'success');
    };

    const restButton = container.querySelector('#rest_' + exercise.exerciseId);
    if (restButton) {
      restButton.onclick = () =>
        startRest(exercise.restSec, container.querySelector('#restdisp_' + exercise.exerciseId));
    }

    container.querySelector('#swap_' + exercise.exerciseId).onclick = async () => {
      const profile = await get('profile', 'profile');
      const swaps = filterExercises(exercises, {
        availableEquipment: [...new Set(profile.equipment || [])],
        injuries: profile.injuries || [],
        difficulty: 'beginner',
        muscle: exercise.muscle
      }).filter((item) => item.id !== exercise.exerciseId).slice(0, 3);
      if (!swaps.length) {
        toast('No swap available', 'info');
        return;
      }
      Object.assign(exercise, buildEntry(swaps[0]));
      await renderWorkout(container);
      toast('Swapped to ' + swaps[0].name, 'success');
    };

    container.querySelector('#busy_' + exercise.exerciseId).onclick = async () => {
      const profile = await get('profile', 'profile');
      const alternative = filterExercises(exercises, {
        availableEquipment: [...new Set(profile.equipment || [])],
        injuries: profile.injuries || [],
        difficulty: 'beginner',
        muscle: exercise.muscle
      }).find((item) => item.id !== exercise.exerciseId);
      if (!alternative) {
        toast('No alternative', 'info');
        return;
      }
      Object.assign(exercise, buildEntry(alternative));
      await renderWorkout(container);
      toast('Swapped to ' + alternative.name + ' (equipment free)', 'success');
    };
  }
}

function buildEntry(exercise) {
  if (exercise.id === 'ex_high_knees') {
    return {
      exerciseId: exercise.id,
      name: exercise.name,
      muscle: exercise.muscle,
      sets: 3,
      distanceYards: 20,
      restSec: 45,
      loggedSets: [],
      formTips: exercise.formTips,
      demo: exercise.demo,
      equipment: exercise.equipment
    };
  }
  if (exercise.muscle === 'cardio') {
    const durationMinutes = 30;
    const treadmillSpeedMph = exercise.id === 'ex_treadmill_walk' ? 3 : exercise.id === 'ex_treadmill_run' ? 5 : null;
    return {
      exerciseId: exercise.id,
      name: exercise.name,
      muscle: exercise.muscle,
      durationMinutes,
      distanceMiles: treadmillSpeedMph
        ? Math.round(durationMinutes * treadmillSpeedMph / 60 * 10) / 10
        : null,
      intensity: 'Steady, conversational pace (about 4-6/10 effort)',
      restSec: 0,
      loggedSets: [],
      formTips: exercise.formTips,
      demo: exercise.demo,
      equipment: exercise.equipment
    };
  }
  return {
    exerciseId: exercise.id,
    name: exercise.name,
    muscle: exercise.muscle,
    sets: 3,
    reps: '10-12',
    weight: '',
    restSec: 90,
    loggedSets: [],
    formTips: exercise.formTips,
    demo: exercise.demo,
    equipment: exercise.equipment
  };
}

function startRest(seconds, display) {
  restSeconds = seconds;
  clearInterval(restTimer);
  restTimer = setInterval(() => {
    restSeconds--;
    if (display) display.textContent = 'Rest: ' + restSeconds + 's';
    if (restSeconds <= 0) {
      clearInterval(restTimer);
      if (display) display.textContent = 'Rest complete';
      if (navigator.vibrate) navigator.vibrate([200]);
    }
  }, 1000);
}

function wireNav(container) {
  const previous = container.querySelector('#btnPrevDay');
  if (previous) previous.onclick = () => {
    currentDayIdx--;
    renderWorkout(container);
  };
  const next = container.querySelector('#btnNextDay');
  if (next) next.onclick = () => {
    currentDayIdx++;
    renderWorkout(container);
  };
}
