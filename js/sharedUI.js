/**
 * js/sharedUI.js
 * Shared header drawer, auth status indicator, and toast helpers for GreetingHub.
 */

import { loadStore } from './store.js';

export function initSharedNav() {
  const toggle = document.getElementById('menuToggle');
  const drawer = document.getElementById('mobileDrawer');
  toggle?.addEventListener('click', () => {
    const open = drawer.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  drawer?.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      drawer.classList.remove('is-open');
      toggle?.setAttribute('aria-expanded', 'false');
    });
  });

  // Update header Login / Dashboard link dynamically from local store
  const store = loadStore();
  const authLink = document.getElementById('headerAuthLink');
  if (authLink) {
    if (store.user?.signedIn) {
      authLink.href = './dashboard.html';
      authLink.textContent = 'My Account';
    } else {
      authLink.href = './auth.html';
      authLink.textContent = 'Login / Sign Up';
    }
  }
}

let sharedToastTimer = null;
export function showSharedToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('is-visible');
  clearTimeout(sharedToastTimer);
  sharedToastTimer = setTimeout(() => el.classList.remove('is-visible'), 3200);
}
