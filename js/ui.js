// Shared UI helpers
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export function render(html) {
  const t = document.createElement('template'); t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export function show(el) { el.classList.remove('hidden'); el.removeAttribute('aria-hidden'); }
export function hide(el) { el.classList.add('hidden'); el.setAttribute('aria-hidden', 'true'); }

let toastTimer;
export function toast(msg, kind = 'info') {
  let el = $('#toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translatex(-50%);padding:10px 16px;border-radius:10px;color:#fff;font-size:0.9rem;z-index:200;opacity:0;transition:opacity .2s;pointer-events:none;';
    document.body.appendChild(el);
  }
  el.className = kind === 'success' ? 'alert--success' : (kind === 'danger' ? 'alert--danger' : 'alert--info');
  el.style.background = kind === 'success' ? 'var(--success)' : (kind === 'danger' ? 'var(--danger)' : 'var(--primary)');
  el.textContent = msg;
  el.style.opacity = 1;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.opacity = 0; }, 2500);
}

export function navLinkActive(section) {
  $$('.nav-link').forEach((a) => {
    const active = a.dataset.section === section;
    a.classList.toggle('nav-link--active', active);
    a.setAttribute('aria-current', active ? 'page' : 'false');
  });
}

export function openNav() {
  const drawer = $('#navDrawer');
  drawer.removeAttribute('inert');
  drawer.setAttribute('aria-hidden', 'false');
  drawer.classList.add('open');
  $('#overlay').classList.add('open');
  $('#navToggle').setAttribute('aria-expanded', 'true');
}
export function closeNav() {
  const drawer = $('#navDrawer');
  drawer.classList.remove('open');
  drawer.setAttribute('aria-hidden', 'true');
  drawer.setAttribute('inert', '');
  $('#overlay').classList.remove('open');
  $('#navToggle').setAttribute('aria-expanded', 'false');
}

export function escKey(closeCb) {
  const onKey = (e) => { if (e.key === 'Escape') closeCb(); };
  document.addEventListener('keydown', onKey);
  return () => document.removeEventListener('keydown', onKey);
}