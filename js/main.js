// FitPrep main – router, PWA setup, offline status, install prompt, health disclaimer
import { openDB, closeDB } from './db.js';
import { settingsGet, settingsSet } from './schema.js';
import { navLinkActive, openNav, closeNav, toast, $, $$ } from './ui.js';
import { initDashboard } from './pages/dashboard.js';
import { initOnboarding } from './pages/onboarding.js';
import { initSettings } from './pages/settings.js';
import { initWorkout } from './pages/workout.js';
import { initMeals } from './pages/meals.js';
import { initShopping } from './pages/shopping.js';
import { initPrepDay } from './pages/prepday.js';
import { initCoach } from './pages/coach.js';
import { initProgress } from './pages/progress.js';

const PAGE_MAP = {
  dashboard: initDashboard,
  workout: initWorkout,
  meals: initMeals,
  shopping: initShopping,
  prepday: initPrepDay,
  coach: initCoach,
  progress: initProgress,
  settings: initSettings,
};

const container = $('#main');
let currentSection = null;

async function registerSW() {
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.register('sw.js');
      reg.addEventListener('updatefound', () => {
        const installing = reg.installing;
        if (installing) installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            toast('App updated offline. Refresh to apply.', 'info');
          }
        });
      });
    } catch (e) { console.warn('[pwa] sw registration failed', e); }
  }
}

function updateOnlineStatus() {
  const st = $('#statusText');
  const set = (online) => {
    st.textContent = online ? 'Online' : 'Offline (app works)';
    const statusDot = st.parentElement.querySelector('.status-dot');
    if (statusDot) statusDot.className = 'status-dot ' + (online ? 'online' : 'offline');
  };
  set(navigator.onLine);
  window.addEventListener('online', () => set(true));
  window.addEventListener('offline', () => set(false));
  // ensure dot element exists
  if (st && !st.parentElement.querySelector('.status-dot')) {
    const d = document.createElement('span');
    d.className = 'status-dot ' + (navigator.onLine ? 'online' : 'offline');
    st.parentElement.insertBefore(d, st);
  }
}

function setupNav() {
  $('#navToggle').onclick = () => { const d = $('#navDrawer'); const o = $('#overlay'); const expanded = $('#navToggle').getAttribute('aria-expanded') === 'true'; if (!expanded) openNav(); else closeNav(); };
  $('#navClose').onclick = closeNav;
  $('#overlay').onclick = closeNav;
  $('#btnInstall').onclick = () => { /* install handled by beforeinstallprompt */ toast('Use "Add to Home Screen" in your browser menu', 'info'); };
  $$('.nav-link').forEach((a) => {
    a.onclick = (e) => {
      const section = a.dataset.section;
      if (!section) return;
      e.preventDefault();
      closeNav();
      if (section === 'onboarding') { showOnboarding(); return; }
      if (location.hash === '#' + section) route(section);
      else location.hash = '#' + section;
    };
  });
}

async function showOnboarding() {
  closeNav();
  const modal = $('#modalOnboarding');
  const already = await settingsGet('profile', null);
  const disclaimerAccepted = await settingsGet('disclaimerAccepted', false);

  if (!disclaimerAccepted) {
    $('#modalDisclaimer').classList.add('open');
    $('#modalDisclaimer').setAttribute('aria-hidden', 'false');
    $('#btnAcceptDisclaimer').onclick = async () => {
      await settingsSet('disclaimerAccepted', true);
      $('#modalDisclaimer').classList.remove('open');
      $('#modalDisclaimer').setAttribute('aria-hidden', 'true');
      launchOnboarding();
    };
    $('#btnCloseDisclaimer').onclick = () => { $('#modalDisclaimer').classList.remove('open'); $('#modalDisclaimer').setAttribute('aria-hidden', 'true'); };
  } else {
    launchOnboarding();
  }

  async function launchOnboarding() {
    await initOnboarding(container, async (profile) => {
      currentSection = null;
      container.innerHTML = '';
      route('dashboard');
    });
  }
}

async function route(section) {
  if (section === 'onboarding') {
    await showOnboarding();
    return;
  }
  if (currentSection === section && section !== 'dashboard') return;
  currentSection = section;
  navLinkActive(section);
  container.innerHTML = '';
  const fn = PAGE_MAP[section];
  if (fn) await fn(container);
  else container.innerHTML = `<div class="card alert alert--info">Page coming soon.</div>`;
  // scroll top
  window.scrollTo(0, 0);
}

function handleHash() {
  const hash = (location.hash || '#dashboard').replace('#', '');
  const section = hash || 'dashboard';
  route(section);
}

window.addEventListener('hashchange', handleHash);
window.addEventListener('load', async () => {
  updateOnlineStatus();
  setupNav();
  await registerSW();
  await openDB();
  const profile = await settingsGet('profile', null);
  if (!profile) {
    history.replaceState(null, '', '#onboarding');
    await showOnboarding();
  } else {
    handleHash();
  }
});

// install prompt (Android)
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  const btn = $('#btnInstall');
  btn.textContent = 'Install App';
  btn.onclick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') toast('Installed!', 'success');
      deferredPrompt = null;
    }
  };
});