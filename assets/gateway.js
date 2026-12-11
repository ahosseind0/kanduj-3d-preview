// @ts-check
// Built-in Shaparak-style sandbox gateway UI (/checkout/gateway?authority=...).
// Zero inline scripts, zero card secrets, 100% CSP compliant.

import { content as C } from './content.js';
import { faDigits, h, ltr, money } from './dom.js';
import { SITE_ORIGIN, applySiteTheme, checkoutUrl } from './site-context.js';

applySiteTheme(SITE_ORIGIN);

const root = /** @type {HTMLElement} */ (document.getElementById('gateway'));
const authority = new URLSearchParams(location.search).get('authority') ?? '';
const IS_STATIC = /\/checkout\/gateway\.html$/.test(location.pathname);
const crestUrl = IS_STATIC ? '../tex/kanduj_crest.svg' : '/theme2/tex/kanduj_crest.svg';
const cartUrl = checkoutUrl('cart', SITE_ORIGIN);

const TEST_CARDS = [
  { bank: 'بانک ملی ایران (کارت آزمایشی)', pan: '6037-99**-****-4242' },
  { bank: 'بانک سامان (کارت آزمایشی)', pan: '6219-86**-****-9012' },
  { bank: 'بانک ملت (کارت آزمایشی)', pan: '6104-33**-****-1188' },
];

const tomanText = (/** @type {number} */ rials) => `${money(Math.round(rials / 10))} تومان`;

const paidRedirect = (/** @type {string} */ orderId) =>
  IS_STATIC
    ? `./index.html?step=payment&order=${encodeURIComponent(orderId)}&paid=1&from=${SITE_ORIGIN}`
    : `/checkout/payment?order=${encodeURIComponent(orderId)}&paid=1&from=${SITE_ORIGIN}`;

const callbackUrl = (/** @type {'OK' | 'NOK' | 'FAILED'} */ status, /** @type {string} */ card = '') => {
  if (IS_STATIC) {
    const q = new URLSearchParams({ step: 'payment', cb_auth: authority, cb_status: status, from: SITE_ORIGIN, ...(card ? { card } : {}) });
    return `./index.html?${q.toString()}`;
  }
  const q = new URLSearchParams({ Authority: authority, Status: status, from: SITE_ORIGIN, ...(card ? { card } : {}) });
  return `/checkout/payment/callback?${q.toString()}`;
};

function formatLeft(/** @type {number} */ ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  return `${faDigits(String(m).padStart(2, '0'))}:${faDigits(String(s % 60).padStart(2, '0'))}`;
}

function header() {
  return h(
    'header',
    { class: 'gateway-head' },
    h(
      'div',
      { class: 'wrap co-head-row' },
      h('span', { class: 'brand' }, h('img', { src: crestUrl, alt: C.brand }), 'درگاه پرداخت امن — کندوج'),
      h('span', { class: 'co-gateway-badge' }, 'محیط آزمایشی (سندباکس)'),
    ),
  );
}

function renderError(/** @type {string} */ msg) {
  root.replaceChildren(
    header(),
    h(
      'main',
      { class: 'gateway-shell' },
      h(
        'section',
        { class: 'gateway-card' },
        h('h1', { class: 'co-title' }, 'تراکنش پیدا نشد'),
        h('p', { class: 'muted' }, msg),
        h('a', { class: 'gateway-cancel-btn', href: cartUrl }, 'بازگشت به سبد خرید'),
      ),
    ),
  );
}

async function fetchSession() {
  const res = await fetch(`/api/v1/public/payment/session?authority=${encodeURIComponent(authority)}`, {
    credentials: 'omit',
    headers: { Accept: 'application/json' },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error?.message_fa ?? 'تراکنش معتبر نیست.');
  return data;
}

function createCardPicker(/** @type {(pan: string) => void} */ onPick) {
  let selectedPan = TEST_CARDS[0].pan;
  const cardList = h('div', { class: 'gateway-card-list', role: 'radiogroup', 'aria-label': 'انتخاب کارت آزمایشی' });
  function drawCards() {
    cardList.replaceChildren(
      ...TEST_CARDS.map((card) =>
        h(
          'button',
          {
            type: 'button',
            class: `gateway-card-opt${selectedPan === card.pan ? ' is-on' : ''}`,
            role: 'radio',
            'aria-checked': String(selectedPan === card.pan),
            onclick: () => {
              selectedPan = card.pan;
              onPick(selectedPan);
              drawCards();
            },
          },
          h('strong', null, card.bank),
          ltr(faDigits(card.pan)),
        ),
      ),
    );
  }
  drawCards();
  return cardList;
}

function startCountdown(/** @type {any} */ session, /** @type {HTMLButtonElement} */ payBtn) {
  const el = h('span', { class: 'co-countdown num' }, 'در حال محاسبه ...');
  const expiresMs = Date.parse(session.expires_at);
  const tick = () => {
    const left = expiresMs - Date.now();
    if (left <= 0 || session.order_status !== 'awaiting_payment') {
      el.textContent = 'مهلت پرداخت به پایان رسیده است';
      payBtn.disabled = true;
      return;
    }
    el.textContent = `مهلت رزرو سفارش: ${formatLeft(left)}`;
  };
  tick();
  const timer = window.setInterval(tick, 1000);
  window.addEventListener('pagehide', () => clearInterval(timer));
  return el;
}

function renderSession(/** @type {any} */ session) {
  let selectedPan = TEST_CARDS[0].pan;
  const payBtn = /** @type {HTMLButtonElement} */ (h('button', {
    type: 'button',
    class: 'gateway-pay-btn',
    onclick: () => {
      payBtn.disabled = true;
      payBtn.textContent = 'در حال تأیید و صدور رسید ...';
      location.assign(callbackUrl('OK', selectedPan));
    },
  }, 'تأیید و پرداخت موفق (شبیه‌ساز شاپرک)'));

  const failBtn = /** @type {HTMLButtonElement} */ (h('button', {
    type: 'button',
    class: 'gateway-fail-btn',
    onclick: () => {
      failBtn.disabled = true;
      location.assign(callbackUrl('FAILED'));
    },
  }, 'تست خطای بانکی / تراکنش ناموفق'));

  const cancelBtn = /** @type {HTMLButtonElement} */ (h('button', {
    type: 'button',
    class: 'gateway-cancel-btn',
    onclick: () => {
      cancelBtn.disabled = true;
      location.assign(callbackUrl('NOK'));
    },
  }, 'انصراف و بازگشت به کندوج'));

  const countdownEl = startCountdown(session, payBtn);
  const cardList = createCardPicker((pan) => { selectedPan = pan; });

  root.replaceChildren(
    header(),
    h(
      'main',
      { class: 'gateway-shell' },
      h(
        'section',
        { class: 'gateway-card' },
        h(
          'div',
          { class: 'gateway-top' },
          h('div', null, h('strong', null, 'پذیرنده: فروشگاه تخصصی برنج کندوج'), h('br'), h('small', { class: 'muted' }, 'بابل، مازندران · شماره‌ی سفارش: ', ltr(faDigits(session.order_number)))),
          countdownEl,
        ),
        h(
          'div',
          { class: 'gateway-amount-box' },
          h('small', { class: 'muted' }, 'مبلغ قابل پرداخت'),
          h('span', { class: 'gateway-amount-main num' }, `${money(session.amount)} ریال`),
          h('span', { class: 'gateway-amount-sub num' }, `معادل ${tomanText(session.amount)}`),
        ),
        h('p', { class: 'co-notice' }, 'این درگاه آزمایشی برای بررسی کامل فرایند خرید تا صدور رسید است و هیچ وجهی از کارت بانکی کسر نمی‌شود. با اتصال کلید زرین‌پال در تنظیمات سرور، پرداخت به‌صورت خودکار به درگاه رسمی شاپرک هدایت می‌شود.'),
        h('div', null, h('strong', null, 'کارت بانکی آزمایشی برای شبیه‌سازی:')),
        cardList,
        h('div', { class: 'gateway-actions' }, payBtn, failBtn, cancelBtn),
      ),
    ),
  );
}

async function init() {
  if (!authority) {
    renderError('شناسه‌ی تراکنش در نشانی وجود ندارد.');
    return;
  }
  root.replaceChildren(header(), h('main', { class: 'gateway-shell' }, h('div', { class: 'skeleton' })));
  try {
    const session = await fetchSession();
    if (session.order_status === 'paid' || session.status === 'verified') {
      location.replace(paidRedirect(session.order_id));
      return;
    }
    renderSession(session);
  } catch (err) {
    renderError(err instanceof Error ? err.message : 'ارتباط با سرور پرداخت برقرار نشد.');
  }
}

init();
