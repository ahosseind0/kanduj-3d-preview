// @ts-check
// Shared checkout environment, route links, session choices, formatting, and live API helper.

import { content as C } from '../content.js';
import { h, money } from '../dom.js';
import { sessionToken } from '../account.js';

export const T = C.checkout;
export const IS_STATIC = /\/checkout\/(index\.html)?$/.test(location.pathname);
export const STEP_KEYS = ['cart', 'shipping', 'payment'];
export const PATHS = IS_STATIC
  ? ['./index.html?step=cart', './index.html?step=shipping', './index.html?step=payment']
  : ['/checkout/cart', '/checkout/shipping', '/checkout/payment'];

const qsInit = new URLSearchParams(location.search);
export const isOrdersView = IS_STATIC && qsInit.get('step') === 'orders';
export const step = IS_STATIC
  ? Math.max(0, STEP_KEYS.indexOf(qsInit.get('step') || 'cart'))
  : Math.max(0, PATHS.indexOf(location.pathname));

const ORIGIN_KEY = 'vs-shop-origin';
/** @typedef {'theme1' | 'theme2' | 'theme3'} ShopOrigin */

function saveOrigin(/** @type {ShopOrigin} */ kind) {
  try { sessionStorage.setItem(ORIGIN_KEY, kind); } catch { /* ignore */ }
  try { localStorage.setItem(ORIGIN_KEY, kind); } catch { /* ignore */ }
}

function detectInitialOrigin() {
  const fromParam = qsInit.get('from');
  if (fromParam === 'theme1' || fromParam === 'theme2' || fromParam === 'theme3') {
    saveOrigin(fromParam);
    return;
  }
  try {
    const ref = document.referrer ? new URL(document.referrer).pathname : '';
    if (ref.startsWith('/theme2')) saveOrigin('theme2');
    else if (ref.startsWith('/theme3')) saveOrigin('theme3');
    else if (ref.includes('/theme1')) saveOrigin('theme1');
  } catch {
    // invalid referrer
  }
}
detectInitialOrigin();

/** @returns {ShopOrigin} */
export function originKind() {
  try {
    const v = sessionStorage.getItem(ORIGIN_KEY) || localStorage.getItem(ORIGIN_KEY);
    if (v === 'theme2' || v === '/theme2/') return 'theme2';
    if (v === 'theme3' || v === '/theme3/') return 'theme3';
    return 'theme1';
  } catch {
    return 'theme1';
  }
}

export const shopHref = () => {
  const kind = originKind();
  if (IS_STATIC) return kind === 'theme2' ? '../' : '../theme1/#catalogue';
  if (kind === 'theme2') return '/theme2/';
  if (kind === 'theme3') return '/theme3/';
  return '/#catalogue';
};
export const homeHref = () => {
  const kind = originKind();
  if (IS_STATIC) return kind === 'theme2' ? '../' : '../theme1/';
  if (kind === 'theme2') return '/theme2/';
  if (kind === 'theme3') return '/theme3/';
  return '/';
};
export const shopBackLabel = () => {
  const kind = originKind();
  if (kind === 'theme2') return 'بازگشت به حجرهٔ سه‌بعدی';
  if (kind === 'theme3') return 'بازگشت به فروشگاه سینمایی';
  return T.toShop;
};
export const ordersHref = () => {
  const kind = originKind();
  return IS_STATIC ? `./index.html?step=orders&from=${kind}` : `/app/?from=${kind}#/orders`;
};
export const crestSrc = () => (IS_STATIC ? '../tex/kanduj_crest.svg' : '/theme2/tex/kanduj_crest.svg');
export const productHref = (/** @type {string} */ id) =>
  IS_STATIC ? `../theme1/?open=${encodeURIComponent(id)}#catalogue` : `/products/${encodeURIComponent(id)}`;

export const ICONS = {
  BIN: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  BAG: 'M4 7h16l-1.5 12.5a1 1 0 0 1-1 .5H6.5a1 1 0 0 1-1-.5zM9 7V5a3 3 0 0 1 6 0v2',
  CHECK: 'M20 6 9 17l-5-5',
};

export const checkoutState = {
  /** @type {Record<string, number | null>} */
  rates: { post: null, freight: null },
  payConfig: { provider: 'sandbox', sandbox: true, hold_minutes: 60 },
  /** @type {{ city: string, address: string } | null} */
  typed: null,
};

export async function loadCheckoutConfig() {
  await Promise.all([
    fetch('/api/v1/public/shipping', { credentials: 'omit', headers: { Accept: 'application/json' } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => { if (data) checkoutState.rates = data; })
      .catch(() => {}),
    fetch('/api/v1/public/payment/config', { credentials: 'omit', headers: { Accept: 'application/json' } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => { if (data) checkoutState.payConfig = data; })
      .catch(() => {}),
  ]);
}

export function feeWords(/** @type {number | null | undefined} */ fee) {
  if (fee === null || fee === undefined) return T.shippingLater;
  return fee === 0 ? T.shippingFree : `${money(fee)} ${T.rial}`;
}

export const STATE_KEY = 'vs-checkout';
/** @typedef {{ shipping?: 'post' | 'freight', address_id?: string, order_id?: string, discount?: string }} Choice */

/** @returns {Choice} */
export function choice() {
  try {
    return JSON.parse(sessionStorage.getItem(STATE_KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

export function keep(/** @type {Choice} */ patch) {
  try {
    sessionStorage.setItem(STATE_KEY, JSON.stringify({ ...choice(), ...patch }));
  } catch {
    // private window fallback
  }
}

export function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const x = [...b].map((n) => n.toString(16).padStart(2, '0')).join('');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}

export const latin = (/** @type {string} */ text) =>
  text.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

/** @param {string} path @param {unknown} [body] */
export async function call(path, body) {
  const token = sessionToken();
  const response = await fetch(`/api/v1${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'omit',
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const answer = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    throw Object.assign(new Error(answer?.error?.message_fa ?? T.failed), { status: response.status, code: answer?.error?.code ?? '' });
  }
  return answer;
}

export const rial = (/** @type {number} */ n) => [h('strong', { class: 'num' }, money(n)), ` ${T.rial}`];
export const milliOf = (/** @type {import('../cart.js').Line} */ line) => Math.round(line.per * line.n * 1000);
export const failure = (/** @type {unknown} */ e) => /** @type {Error & { status?: number, code?: string }} */ (e);
