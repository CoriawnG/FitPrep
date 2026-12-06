// Coach page – rules-based tips, FAQ, exercise swap, daily check-in
import { CoachService } from '../coach.js';
import { loadExercises } from '../exercises.js';
import { get, put } from '../db.js';
import { navLinkActive, toast } from '../ui.js';

let coach = null;
let exercises = [];

export async function initCoach(container) {
  navLinkActive('coach');
  exercises = await loadExercises();
  coach = new CoachService(exercises);
  const profile = await get('profile', 'profile');
  const checkins = await get('checkins', 'ci_' + new Date().toISOString().slice(0,10)) || null;

  let html = `<div class="section-header"><h1>Coach</h1></div>`;

  // Daily check-in
  html += `<div class="card"><div class="card-title">Daily check-in</div>`;
  if (checkins) {
    html += `<div class="small muted">Checked in today.</div>`;
  } else {
    html += `<div id="checkinUI">
      ${['sleep','soreness','energy','mood'].map(f=>`<div class="field"><label>${f.charAt(0).toUpperCase()+f.slice(1)} (1-5)</label>
        <input type="range" id="ci_${f}" min="1" max="5" value="3"></div>`).join('')}
      <button class="btn primary" id="btnSaveCheckin">Save check-in</button>
    </div>`;
  }
  html += `</div>`;

  // Tips
  html += `<div class="card"><div class="card-title">Coach tips</div><div id="tipsList"><div class="small muted">Tap below for your tip.</div></div>
    <button class="btn secondary" id="btnGetTip">Get today&rsquo;s tip</button></div>`;

  // FAQ
  html += `<div class="card"><div class="card-title">FAQ (rules-based)</div>
    <div class="field"><label>Ask a question</label><input type="text" id="faq_q" placeholder="e.g. No barbell today, what instead?"></div>
    <button class="btn secondary small" id="btnFaq">Ask</button>
    <div id="faqA" class="small muted" style="margin-top:8px"></div></div>`;

  container.innerHTML = html;

  container.querySelector('#btnSaveCheckin').onclick = async () => {
    const values = {};
    for (const f of ['sleep','soreness','energy','mood']) values[f] = Number(container.querySelector('#ci_'+f).value) || 3;
    const ci = { id: 'ci_' + new Date().toISOString().slice(0,10), date: new Date().toISOString().slice(0,10), values, createdAt: new Date().toISOString() };
    await put('checkins', ci);
    toast('Check-in saved', 'success');
    location.reload();
  };
  container.querySelector('#btnGetTip').onclick = async () => {
    const tips = await coach.tips(profile || {}, {});
    const list = container.querySelector('#tipsList');
    list.innerHTML = tips.map(t => `<div style="padding:6px 0;border-bottom:1px solid var(--border)">${t}</div>`).join('');
  };
  container.querySelector('#btnFaq').onclick = async () => {
    const q = container.querySelector('#faq_q').value;
    const a = await coach.faq(q);
    container.querySelector('#faqA').textContent = a;
  };
}