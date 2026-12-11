// @ts-check
// Progressive Web App registration + native install prompt + fallback Persian guide modal.
// Zero inline scripts/styles, zero innerHTML, works on both live server and GitHub Pages.

import { h } from './dom.js';

/** @type {any} */
let deferredPrompt = null;
let initialized = false;

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || Boolean(/** @type {any} */ (navigator).standalone);
}

function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function swPath() {
  const p = location.pathname;
  if (p.includes('/kanduj-3d-preview/theme1/') || p.includes('/kanduj-3d-preview/checkout/') || p.includes('/kanduj-3d-preview/products/')) return '../sw.js';
  if (p.includes('/kanduj-3d-preview/')) return './sw.js';
  return '/sw.js';
}

function syncButtons() {
  const installed = isStandalone();
  for (const el of document.querySelectorAll('[data-pwa-install]')) {
    if (installed) {
      el.classList.add('is-installed');
      el.setAttribute('aria-disabled', 'true');
      const labelEl = el.querySelector('[data-pwa-label]') || el;
      labelEl.textContent = 'اپ نصب شده ✓';
    }
  }
}

function showGuideModal() {
  document.getElementById('kanduj-pwa-modal')?.remove();
  const close = () => document.getElementById('kanduj-pwa-modal')?.remove();
  const iosFirst = isIos();
  const items = [
    h(
      'li',
      null,
      h('strong', null, 'اندروید و دسکتاپ (Chrome / Edge)'),
      'روی منوی مرورگر (⋮ بالا سمت چپ یا آیکون نصب در نوار آدرس) بزنید و گزینه «نصب برنامه / Install app» را انتخاب کنید.',
    ),
    h(
      'li',
      null,
      h('strong', null, 'آیفون و آیپد (Safari)'),
      'دکمه اشتراک‌گذاری (Share ⬆) در پایین صفحه را بزنید و سپس «Add to Home Screen / افزودن به صفحه اصلی» را لمس کنید.',
    ),
  ];
  if (iosFirst) items.reverse();
  const modal = h(
    'div',
    {
      id: 'kanduj-pwa-modal',
      class: 'pwa-modal-backdrop',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': 'نصب اپلیکیشن کندوج',
      onclick: (/** @type {MouseEvent} */ e) => { if (e.target === modal) close(); },
    },
    h(
      'div',
      { class: 'pwa-modal-card' },
      h(
        'div',
        { class: 'pwa-modal-head' },
        h('h3', null, 'نصب نرم‌افزار کندوج'),
        h('button', { type: 'button', class: 'pwa-modal-close', 'aria-label': 'بستن', onclick: close }, '×'),
      ),
      h('p', { class: 'pwa-modal-note' }, 'کندوج را بدون نیاز به دانلود از فروشگاه، مستقیماً روی صفحه اصلی گوشی یا دسکتاپ نصب کنید تا تمام‌صفحه و سریع باز شود:'),
      h('ul', { class: 'pwa-modal-steps' }, ...items),
      h('button', { type: 'button', class: 'pwa-modal-ok', onclick: close }, 'متوجه شدم'),
    ),
  );
  const onKey = (/** @type {KeyboardEvent} */ e) => {
    if (e.key === 'Escape') {
      close();
      window.removeEventListener('keydown', onKey);
    }
  };
  window.addEventListener('keydown', onKey);
  document.body.appendChild(modal);
}

export async function triggerPwaInstall() {
  if (isStandalone()) return;
  if (deferredPrompt) {
    try {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (choice?.outcome === 'accepted') syncButtons();
      return;
    } catch {
      deferredPrompt = null;
    }
  }
  showGuideModal();
}

export function initPwaInstall() {
  if (initialized) return;
  initialized = true;
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register(swPath()).catch(() => {});
  }
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    syncButtons();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    syncButtons();
  });
  document.addEventListener('click', (event) => {
    const target = /** @type {HTMLElement | null} */ (event.target);
    const btn = target?.closest?.('[data-pwa-install]');
    if (!btn) return;
    event.preventDefault();
    triggerPwaInstall();
  });
  syncButtons();
}

/** Creates a styled install button for programmatic headers (e.g. frame.js). */
export function pwaInstallButton(className = 'pwa-nav-tab', label = 'نصب نرم‌افزار') {
  initPwaInstall();
  return h(
    'button',
    { type: 'button', class: className, 'data-pwa-install': '1', title: 'نصب نسخه وب‌اپلیکیشن (PWA) روی گوشی یا دسکتاپ' },
    h('span', { 'data-pwa-label': '1' }, isStandalone() ? 'اپ نصب شده ✓' : label),
  );
}

initPwaInstall();
