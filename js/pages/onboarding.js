// Onboarding questionnaire – multi-step. Saves to IndexedDB profile store.
import { get, put } from '../db.js';
import { settingsSet } from '../schema.js';
import { DEFAULT_PROFILE, GOALS, EXPERIENCE, LOCATIONS, EQUIPMENT_CHECKLIST, DIET_FILTERS, ALLERGIES, INJURIES, COOKING_SKILL, PREP_DAYS } from '../config.js';
import { $, hide, show } from '../ui.js';

let profile = { ...DEFAULT_PROFILE };
let step = 0;
const steps = [
  'goals','experience','schedule','equipment','body','injuries','diet','budget','cooking'
];

export async function initOnboarding(container, onFinish) {
  const savedProfile = await get('profile', 'profile');
  profile = {
    ...DEFAULT_PROFILE,
    ...(savedProfile || {}),
    goals: [...(savedProfile?.goals || [])],
    preferredDays: [...(savedProfile?.preferredDays || [])],
    preferredTimes: [...(savedProfile?.preferredTimes || [])],
    equipment: [...(savedProfile?.equipment || [])],
    equipmentPhotos: [...(savedProfile?.equipmentPhotos || [])],
    injuries: [...(savedProfile?.injuries || [])],
    dietFilters: [...(savedProfile?.dietFilters || DEFAULT_PROFILE.dietFilters)],
    allergies: [...(savedProfile?.allergies || [])],
    dislikedFoods: [...(savedProfile?.dislikedFoods || [])],
    prepDays: [...(savedProfile?.prepDays || DEFAULT_PROFILE.prepDays)],
  };
  step = 0;
  const form = $('#formOnboarding');
  const stepsEl = $('#onboardingSteps');
  const btnPrev = $('#btnOnboardingPrev');
  const btnNext = $('#btnOnboardingNext');
  const btnFinish = $('#btnOnboardingFinish');
  const modal = $('#modalOnboarding');
  const btnClose = $('#btnCloseOnboarding');

  function renderStep() {
    const s = steps[step];
    stepsEl.innerHTML = '';
    btnPrev.disabled = step === 0;
    btnFinish.classList.add('hidden');
    btnNext.classList.remove('hidden');
    btnNext.textContent = step === steps.length - 1 ? 'Finish' : 'Next';
    const section = document.createElement('div');
    section.className = 'field';
    section.innerHTML = buildStep(s);
    stepsEl.appendChild(section);
    section.querySelectorAll('.choice').forEach((choice) => {
      const input = choice.querySelector('input');
      if (!input) return;
      choice.classList.toggle('selected', input.checked);
      const label = document.createElement('label');
      label.className = choice.className;
      while (choice.firstChild) label.appendChild(choice.firstChild);
      choice.replaceWith(label);
    });
  }

  function parseHeight(value) {
    const match = value.match(/^\s*(\d+)\s*['′]\s*(\d{1,2})?\s*(?:"|″)?\s*$/);
    if (!match) return null;
    const feet = Number(match[1]);
    const inches = Number(match[2] || 0);
    if (feet < 3 || feet > 8 || inches >= 12) return null;
    return feet * 12 + inches;
  }

  function formatHeight(currentProfile) {
    const height = Number(currentProfile.height);
    if (!Number.isFinite(height) || height <= 0) return '';
    const totalInches = Math.round(currentProfile.heightUnit === 'cm' ? height / 2.54 : height);
    const feet = Math.floor(totalInches / 12);
    const inches = totalInches % 12;
    return `${feet}'${inches}&quot;`;
  }

  function buildStep(s) {
    switch (s) {
      case 'goals': return goalsHTML();
      case 'experience': return choiceHTML('Experience level', EXPERIENCE.map(e => ({ id: e, label: e.charAt(0).toUpperCase()+e.slice(1) })), profile.experience, 'single', 'experience');
      case 'schedule': return scheduleHTML();
      case 'equipment': return equipmentHTML();
      case 'body': return bodyHTML();
      case 'injuries': return injuriesHTML();
      case 'diet': return dietHTML();
      case 'budget': return budgetHTML();
      case 'cooking': return cookingHTML();
      default: return '';
    }
  }

  function injuriesHTML() {
    const chk = INJURIES.map(i => `<div class="choice"><input type="checkbox" name="inj" value="${i}" id="inj_${i}" ${profile.injuries.includes(i)?'checked':''}><span>${i.charAt(0).toUpperCase()+i.slice(1)}</span></div>`).join('');
    return `<div class="field"><label>Injuries / limitations</label><div class="choice-group">${chk}</div><div class="field"><label>Other details (free text)</label><textarea id="inj_text">${profile.injuriesText||''}</textarea></div><div class="alert alert--warn">We flag injuries toward conservative exercise choices.</div></div>`;
  }

  function dietHTML() {
    const diets = DIET_FILTERS.map(d => `<div class="choice"><input type="checkbox" name="diet" value="${d}" id="dt_${d}" ${profile.dietFilters.includes(d)?'checked':''}><span>${d.charAt(0).toUpperCase()+d.slice(1)}</span></div>`).join('');
    const allerg = ALLERGIES.map(a => `<div class="choice"><input type="checkbox" name="allergy" value="${a}" id="al_${a}" ${profile.allergies.includes(a)?'checked':''}><span>${a.charAt(0).toUpperCase()+a.slice(1)}</span></div>`).join('');
    return `<div class="field"><label>Dietary filters</label><div class="choice-group">${diets}</div><div class="field" style="margin-top:10px"><label>Allergies</label><div class="choice-group">${allerg}</div><div class="field"><label>Other allergy</label><input type="text" id="al_other" placeholder="e.g. sesame"><div class="field"><label>Disliked foods (comma-separated)</label><textarea id="disliked">${(profile.dislikedFoods||[]).join(', ')}</textarea></div></div></div></div>`;
  }

  function budgetHTML() {
    return `<div class="field"><div class="toggle-row"><label class="toggle"><input type="checkbox" id="bud_toggle" ${profile.budgetFriendly?'checked':''}><span class="toggle-track"><span class="toggle-thumb"></span></span><span class="toggle-label">Budget-friendly meals</span></label><span class="toggle-state" id="bud_toggle_state" aria-live="polite">${profile.budgetFriendly?'On':'Off'}</span></div><div class="field"><label>Optional weekly grocery budget</label><input type="text" id="bud_amt" placeholder="e.g. 80" value="${profile.weeklyBudget||''}"></div><div class="hint">When on, meals prioritize low-cost recipes.</div></div>`;
  }

  function cookingHTML() {
    return `<div class="field"><label>Cooking skill</label><div class="choice-group">${COOKING_SKILL.map(s => `<div class="choice"><input type="radio" name="cook_skill" value="${s}" id="cs_${s}" ${profile.cookingSkill===s?'checked':''}><span>${s.charAt(0).toUpperCase()+s.slice(1)}</span></div>`).join('')}</div><div class="field"><label>Kitchen equipment</label><div class="choice-group"><div class="choice"><input type="checkbox" id="cook_blender" ${profile.hasBlender?'checked':''}><span>I have a blender</span></div><div class="choice"><input type="checkbox" id="cook_oven" ${profile.hasOven !== false?'checked':''}><span>I have an oven</span></div><div class="choice"><input type="checkbox" id="cook_stovetop" ${profile.hasStovetop !== false?'checked':''}><span>I have a stovetop</span></div></div><div class="hint small">We will only suggest recipes that use equipment you have.</div></div><div class="field" style="margin-top:10px"><label>Prep day(s)</label><div class="choice-group">${PREP_DAYS.map(d => `<div class="choice"><input type="checkbox" name="cook_day" value="${d}" id="cd_${d}" ${profile.prepDays.includes(d)?'checked':''}><span>${d.charAt(0).toUpperCase()+d.slice(1)}</span></div>`).join('')}</div><div class="field"><label>Max prep time (minutes)</label><input type="number" id="cook_maxtime" min="15" max="240" value="${profile.maxPrepTime||90}"><div class="field"><label>Servings / people</label><input type="number" id="cook_servings" min="1" max="12" value="${profile.servings||2}"></div></div></div>`;
  }

  function scheduleHTML() {
    return `<div class="field"><label>Days per week</label><input type="number" id="sch_days" min="1" max="7" value="${profile.daysPerWeek||3}"><div class="field"><label>Minutes per session</label><input type="number" id="sch_min" min="15" max="180" value="${profile.minutesPerSession||45}"></div><div class="field" style="margin-top:10px"><label>Preferred days</label><div class="choice-group">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d,i) => `<div class="choice"><input type="checkbox" name="sch_day" value="${i}" id="sd_${i}" ${profile.preferredDays.includes(i)?'checked':''}><span>${d}</span></div>`).join('')}</div></div><div class="field"><label>Preferred times</label><div class="choice-group">${['morning','afternoon','evening'].map(t => `<div class="choice"><input type="checkbox" name="sch_time" value="${t}" id="st_${t}" ${profile.preferredTimes.includes(t)?'checked':''}><span>${t.charAt(0).toUpperCase()+t.slice(1)}</span></div>`).join('')}</div></div></div>`;
  }

  function equipmentHTML() {
    const loc = LOCATIONS.map(l => `<div class="choice"><input type="radio" name="location" value="${l}" id="loc_${l}" ${profile.location===l?'checked':''}><span>${l.charAt(0).toUpperCase()+l.slice(1)}</span></div>`).join('');
    const chk = EQUIPMENT_CHECKLIST.map(e => `<div class="choice"><input type="checkbox" name="equip" value="${e}" id="eq_${e.replace(/[^a-z]/gi,'')}" ${profile.equipment.includes(e)?'checked':''}><span>${e}</span></div>`).join('');
    return `<div class="field"><label>Where do you work out?</label><div class="choice-group">${loc}</div><div class="field" style="margin-top:10px"><label>Equipment you HAVE</label><div class="choice-group">${chk}</div><div class="field"><label>Other equipment (free text)</label><input type="text" id="eq_other" value="${profile.equipmentOther||''}"></div><div class="field"><label>Equipment photos (optional, stored locally)</label><input type="file" id="eq_photos" accept="image/*" multiple><div class="hint">Photos stay on your device. Future AI recognition may read them.</div></div></div>`;
  }

  function bodyHTML() {
    return `<div class="field"><label>Age</label><input type="number" id="body_age" min="13" max="100" value="${profile.age||''}"><div class="field"><label for="body_height">Height</label><input type="text" id="body_height" inputmode="text" placeholder="e.g. 5'3&quot;" value="${formatHeight(profile)}" aria-describedby="heightHint"><div class="hint small" id="heightHint">Enter feet and inches, for example 5'3".</div></div><div class="field"><label>Weight</label><input type="number" id="body_weight" min="20" max="300" step="0.1" value="${profile.weight||''}"><select id="body_weight_unit" style="width:auto;display:inline-block;margin-left:8px"><option value="kg" ${profile.weightUnit==='kg'?'selected':''}>kg</option><option value="lbs" ${profile.weightUnit==='lbs'?'selected':''}>lbs</option></select></div><div class="field"><label>Sex (for calorie estimates)</label><div class="choice-group">${['male','female','other'].map(s => `<div class="choice"><input type="radio" name="body_sex" value="${s}" id="sex_${s}" ${profile.sex===s?'checked':''}><span>${s.charAt(0).toUpperCase()+s.slice(1)}</span></div>`).join('')}</div></div><div class="hint small">Body stats are optional but improve calorie targets.</div></div>`;
  }

  function goalsHTML() {
    const opts = GOALS.map(g => `<div class="choice"><input type="checkbox" name="goal" value="${g.id}" id="g_${g.id}" ${profile.goals.includes(g.id)?'checked':''}><span>${g.label}</span></div>`).join('');
    const primary = GOALS.map(g => `<div class="choice choice--radio"><input type="radio" name="primaryGoal" value="${g.id}" id="pg_${g.id}" ${profile.primaryGoal===g.id?'checked':''}><span>${g.label}</span></div>`).join('');
    return `<div class="field"><label>Goals (pick all that apply)</label><div class="choice-group">${opts}</div><div class="hint">Choose your main goal below</div><div class="choice-group" style="margin-top:8px">${primary}</div></div>`;
  }

  function choiceHTML(title, items, value, mode, name) {
    const html = items.map(it => `<div class="choice"><input type="${mode==='single'?'radio':'checkbox'}" name="${name}" value="${it.id}" id="${name}_${it.id}" ${value===it.id||(Array.isArray(value)&&value.includes(it.id))?'checked':''}><span>${it.label}</span></div>`).join('');
    return `<div class="field"><label>${title}</label><div class="choice-group">${html}</div></div>`;
  }

  function readStep() {
    const s = steps[step];
    if (s === 'goals') {
      profile.goals = [...form.querySelectorAll('input[name="goal"]:checked')].map(i => i.value);
      profile.primaryGoal = form.querySelector('input[name="primaryGoal"]:checked')?.value || 'general_health';
    } else if (s === 'experience') {
      profile.experience = form.querySelector('input[name="experience"]:checked')?.value || 'beginner';
    } else if (s === 'schedule') {
      profile.daysPerWeek = Number(form.querySelector('#sch_days').value) || 3;
      profile.minutesPerSession = Number(form.querySelector('#sch_min').value) || 45;
      profile.preferredDays = [...form.querySelectorAll('input[name="sch_day"]:checked')].map(i => Number(i.value));
      profile.preferredTimes = [...form.querySelectorAll('input[name="sch_time"]:checked')].map(i => i.value);
    } else if (s === 'equipment') {
      profile.location = form.querySelector('input[name="location"]:checked')?.value || 'home';
      profile.equipment = [...form.querySelectorAll('input[name="equip"]:checked')].map(i => i.value);
      profile.equipmentOther = form.querySelector('#eq_other').value || '';
    } else if (s === 'body') {
      profile.age = form.querySelector('#body_age').value || '';
      const heightInput = form.querySelector('#body_height');
      const heightInches = parseHeight(heightInput.value);
      if (heightInput.value.trim() && heightInches === null) {
        heightInput.setCustomValidity(`Enter height as feet and inches, such as 5'3".`);
        heightInput.reportValidity();
        return false;
      }
      heightInput.setCustomValidity('');
      profile.height = heightInches === null ? '' : heightInches;
      profile.heightUnit = 'in';
      profile.weight = form.querySelector('#body_weight').value || '';
      profile.weightUnit = form.querySelector('#body_weight_unit').value;
      profile.sex = form.querySelector('input[name="body_sex"]:checked')?.value || '';
    } else if (s === 'injuries') {
      profile.injuries = [...form.querySelectorAll('input[name="inj"]:checked')].map(i => i.value);
      profile.injuriesText = form.querySelector('#inj_text').value || '';
    } else if (s === 'diet') {
      profile.dietFilters = [...form.querySelectorAll('input[name="diet"]:checked')].map(i => i.value);
      if (profile.dietFilters.length === 0) profile.dietFilters = ['none'];
      profile.allergies = [...form.querySelectorAll('input[name="allergy"]:checked')].map(i => i.value);
      const alOther = form.querySelector('#al_other').value?.trim();
      if (alOther && !profile.allergies.includes('other')) profile.allergies.push('other');
      profile.dislikedFoods = form.querySelector('#disliked').value.split(',').map(s => s.trim()).filter(Boolean);
    } else if (s === 'budget') {
      profile.budgetFriendly = form.querySelector('#bud_toggle').checked;
      profile.weeklyBudget = form.querySelector('#bud_amt').value || '';
    } else if (s === 'cooking') {
      profile.cookingSkill = form.querySelector('input[name="cook_skill"]:checked')?.value || 'beginner';
      profile.hasBlender = form.querySelector('#cook_blender').checked;
      profile.hasOven = form.querySelector('#cook_oven').checked;
      profile.hasStovetop = form.querySelector('#cook_stovetop').checked;
      profile.prepDays = [...form.querySelectorAll('input[name="cook_day"]:checked')].map(i => i.value);
      profile.maxPrepTime = Number(form.querySelector('#cook_maxtime').value) || 90;
      profile.servings = Number(form.querySelector('#cook_servings').value) || 2;
    }
    return true;
  }

  async function saveProfile() {
    await put('profile', { id: 'profile', ...profile });
    await settingsSet('profile', profile);
  }

  btnNext.onclick = async () => {
    if (readStep() === false) return;
    if (step < steps.length - 1) {
      step++;
      renderStep();
    } else {
      profile.onboarded = true;
      await saveProfile();
      modal.classList.remove('open');
      hide(modal);
      await onFinish(profile);
    }
  };

  btnPrev.onclick = () => {
    if (step > 0) {
      step--;
      renderStep();
    }
  };

  btnClose.onclick = () => {
    modal.classList.remove('open');
    hide(modal);
  };

  form.onchange = (e) => {
    if (e.target.id === 'bud_toggle') {
      form.querySelector('#bud_toggle_state').textContent = e.target.checked ? 'On' : 'Off';
    }
    if (e.target.matches('.choice input')) {
      form.querySelectorAll('.choice').forEach((choice) => {
        const input = choice.querySelector('input');
        choice.classList.toggle('selected', input.checked);
      });
    }
    if (e.target.id === 'eq_photos') {
      const files = [...e.target.files];
      profile.equipmentPhotos = profile.equipmentPhotos || [];
      files.forEach((f) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          profile.equipmentPhotos.push({ name: f.name, dataUrl: ev.target.result, addedAt: new Date().toISOString() });
        };
        reader.readAsDataURL(f);
      });
    }
  };

  renderStep();
  modal.classList.add('open');
  show(modal);
  modal.setAttribute('aria-hidden', 'false');
}
