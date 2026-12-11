// @ts-check
// Seeded localStorage state, catalog loader, and response helpers for the static preview sandbox API.

import { SITE_ORIGIN } from '../site-context.js';

const STORE_KEY = 'kanduj-preview-checkout-v1';
const APP_KEY = 'vansales.portal.v1';
const CART_KEY = 'vs-cart';
export const REAL_FETCH = window.fetch.bind(window);

export const DEMO_RATES = { post: 850_000, freight: 1_500_000 };
export const DEMO_DISCOUNTS = /** @type {Record<string, { percent?: number, amount?: number, min_total: number }>} */ ({
  KANDUJ10: { percent: 10, min_total: 0 },
  NOWRUZ15: { percent: 15, min_total: 10_000_000 },
  RICE500: { amount: 500_000, min_total: 5_000_000 },
});

export const FALLBACK_CATALOG = [
  { id: 'p-rice', name: 'طارم هاشمی', unit: 'کیلوگرم', pack_unit: 'کیسه', pack_content_milli: 10000, list_price: 1_900_000, picture: '../assets/media/products/p-rice.webp' },
  { id: 'p-rice-anbarbu', name: 'عنبربو', unit: 'کیلوگرم', pack_unit: 'کیسه', pack_content_milli: 10000, list_price: 1_350_000, picture: '../assets/media/products/p-rice-anbarbu.webp' },
  { id: 'p-rice-sadri', name: 'صدری دم‌سیاه', unit: 'کیلوگرم', pack_unit: 'کیسه', pack_content_milli: 10000, list_price: 2_100_000, picture: '../assets/media/products/p-rice-sadri.webp' },
  { id: 'p-rice-khoshpokht', name: 'خوش‌پخت', unit: 'کیلوگرم', pack_unit: 'کیسه', pack_content_milli: 10000, list_price: 1_200_000, picture: '../assets/media/products/p-rice-khoshpokht.webp' },
  { id: 'p-rice-hashemi-ekstra', name: 'هاشمی درجه‌یک', unit: 'کیلوگرم', pack_unit: 'کیسه', pack_content_milli: 10000, list_price: 2_000_000, picture: '../assets/media/products/p-rice-hashemi-ekstra.webp' },
];

const DEMO_USER = {
  id: 'demo-09123456789',
  code: 'P-00001',
  name: 'امیرحسین دهقان (حساب تست)',
  owner_name: 'امیرحسین دهقان',
  phone: '09123456789',
  address: 'بابل، خیابان مدرس، کوچه‌ی گلستان، پلاک ۱۴',
  salesperson_name: null,
  credit_limit: 0,
};

export function makeSeededState() {
  const now = Date.now();
  const yesterday = new Date(now - 86_400_000).toISOString();
  const recent = new Date(now - 300_000).toISOString();
  return {
    otp: /** @type {Record<string, string>} */ ({}),
    signedOut: false,
    token: 'demo-tok-09123456789-signed-in-ready',
    user: { ...DEMO_USER },
    addresses: [
      { id: 'addr-demo-babol', title: 'خانه (بابل)', recipient: 'امیرحسین دهقان', phone: '09123456789', city: 'بابل', line: 'خیابان مدرس، کوچه‌ی گلستان، پلاک ۱۴', postal_code: '4714855123', has_pin: true, is_default: true },
      { id: 'addr-demo-tehran', title: 'دفتر تهران', recipient: 'امیرحسین دهقان', phone: '09123456789', city: 'تهران', line: 'خیابان ولیعصر، بالاتر از پارک ساعی، پلاک ۲۱۰', postal_code: '1511944210', has_pin: true, is_default: false },
    ],
    orders: [
      {
        id: 'ord-demo-open-0002', order_number: 'S-0002', status: 'awaiting_payment', created_at: recent,
        note: 'سفارش آزمایشی آماده برای تست درگاه پرداخت', indicative_total: 21_000_000, resulting_transaction_id: null,
        shipping: 'post', shipping_fee: 850_000, address_text: 'امیرحسین دهقان (09123456789) — بابل، خیابان مدرس، کوچه‌ی گلستان، پلاک ۱۴',
        discount_code: null, discount_amount: 0, flow: 'pay', payment_ref_id: null, paid_at: null,
        items: [{ product_id: 'p-rice-sadri', product_name: 'برنج صدری دم‌سیاه', unit: 'کیلوگرم', quantity_milli: 10000, indicative_price: 2_100_000, pack_unit: 'کیسه', pack_content_milli: 10000 }],
      },
      {
        id: 'ord-demo-paid-0001', order_number: 'S-0001', status: 'paid', created_at: yesterday,
        note: 'لطفاً پیش از ارسال هماهنگ کنید.', indicative_total: 38_000_000, resulting_transaction_id: null,
        shipping: 'post', shipping_fee: 850_000, address_text: 'امیرحسین دهقان (09123456789) — بابل، خیابان مدرس، کوچه‌ی گلستان، پلاک ۱۴',
        discount_code: 'KANDUJ10', discount_amount: 3_800_000, flow: 'pay', payment_ref_id: '8054712390', paid_at: yesterday,
        items: [{ product_id: 'p-rice', product_name: 'برنج طارم هاشمی', unit: 'کیلوگرم', quantity_milli: 20000, indicative_price: 1_900_000, pack_unit: 'کیسه', pack_content_milli: 10000 }],
      },
    ],
    attempts: /** @type {Record<string, any>} */ ({}),
    seq: 3,
  };
}

export function syncPortalSession(/** @type {string | null} */ token, /** @type {string | null} */ phone) {
  try {
    const prev = JSON.parse(localStorage.getItem(APP_KEY) ?? 'null') ?? {};
    if (token && phone) localStorage.setItem(APP_KEY, JSON.stringify({ ...prev, session: { token, phone } }));
    else { delete prev.session; localStorage.setItem(APP_KEY, JSON.stringify(prev)); }
  } catch {}
}

export function writeState(/** @type {any} */ st) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(st)); } catch {}
}

export function readState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) ?? 'null');
    if (raw && typeof raw === 'object') return raw;
  } catch {}
  const seeded = makeSeededState();
  writeState(seeded);
  return seeded;
}

/** @type {Promise<Map<string, any>> | null} */
let catalogPromise = null;
export function loadCatalog() {
  if (!catalogPromise) {
    catalogPromise = REAL_FETCH('../theme1/catalogue.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => new Map((Array.isArray(d?.items) && d.items.length ? d.items : FALLBACK_CATALOG).map((/** @type {any} */ p) => [String(p.id), p])))
      .catch(() => new Map(FALLBACK_CATALOG.map((p) => [p.id, p])));
  }
  return catalogPromise;
}

export const jsonResp = (/** @type {number} */ status, /** @type {any} */ data) =>
  new Response(status === 204 ? null : JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });

export const errResp = (/** @type {number} */ status, /** @type {string} */ code, /** @type {string} */ message_fa) =>
  jsonResp(status, { error: { code, message_fa, retryable: false } });

export const payableOf = (/** @type {any} */ order) =>
  Math.max(0, (order.indicative_total ?? 0) - (order.discount_amount ?? 0)) + (order.shipping_fee ?? 0);

export function bootstrapPreviewSession() {
  const qs = new URLSearchParams(location.search);
  const st = readState();
  if (qs.get('demo_logout') === '1') {
    st.signedOut = true; st.user = null; st.token = null;
    writeState(st); syncPortalSession(null, null); return;
  }
  if (qs.get('demo_login') === '1' || (!st.signedOut && st.user && st.token)) {
    const active = st.user && st.token ? (st.signedOut = false, writeState(st), st) : (writeState(makeSeededState()), readState());
    syncPortalSession(active.token, active.user.phone);
    if (qs.get('demo_login') === '1') {
      try {
        const curCart = JSON.parse(localStorage.getItem(CART_KEY) || '{}');
        if (!curCart || Object.keys(curCart).length === 0) {
          localStorage.setItem(CART_KEY, JSON.stringify({ 'p-rice': { id: 'p-rice', name: 'طارم هاشمی', price: 1_900_000, unit: 'کیلوگرم', pack: 'کیسه ۱۰ کیلوگرمی', per: 10, n: 2 } }));
        }
      } catch {}
    }
  }
}

export function applyPreviewCallbackFromUrl() {
  const qs = new URLSearchParams(location.search);
  const auth = qs.get('cb_auth');
  if (!auth) return;
  const status = qs.get('cb_status') || 'NOK';
  const st = readState();
  const attempt = st.attempts[auth];
  const order = attempt ? st.orders.find((/** @type {any} */ o) => o.id === attempt.order_id) : null;
  if (!attempt || !order) return;
  const nowIso = new Date().toISOString();
  if (status === 'OK' && order.status === 'awaiting_payment') {
    const refId = `80${Math.floor(10_000_000 + Math.random() * 89_999_999)}`;
    attempt.status = 'verified'; attempt.ref_id = refId; attempt.verified_at = nowIso;
    order.status = 'paid'; order.payment_ref_id = refId; order.paid_at = nowIso;
    writeState(st);
    location.replace(`./index.html?step=payment&order=${encodeURIComponent(order.id)}&paid=1&from=${SITE_ORIGIN}`);
    return;
  }
  if (attempt.status === 'pending') {
    attempt.status = status === 'FAILED' ? 'failed' : 'cancelled';
    attempt.verified_at = nowIso;
    writeState(st);
  }
  location.replace(`./index.html?step=payment&order=${encodeURIComponent(order.id)}&paid=0&reason=${status === 'FAILED' ? 'failed' : 'cancelled'}&from=${SITE_ORIGIN}`);
}
