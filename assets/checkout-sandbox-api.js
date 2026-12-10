// @ts-check
// Strictly public client-side checkout & Shaparak sandbox adapter for static
// GitHub Pages preview ONLY (never loaded by the live Python server).
// Stores demo sessions, addresses, and orders in browser localStorage only.

const STORE_KEY = 'kanduj-preview-checkout-v1';
const REAL_FETCH = window.fetch.bind(window);
/** @type {any} */ (window).__KANDUJ_SANDBOX_API__ = true;

const DEMO_RATES = { post: 850_000, freight: 1_500_000 };
const DEMO_DISCOUNTS = /** @type {Record<string, { percent?: number, amount?: number, min_total: number }>} */ ({
  KANDUJ10: { percent: 10, min_total: 0 },
  NOWRUZ15: { percent: 15, min_total: 10_000_000 },
  RICE500: { amount: 500_000, min_total: 5_000_000 },
});

const FALLBACK_CATALOG = [
  { id: 'p-rice', name: 'طارم هاشمی', unit: 'کیلوگرم', pack_unit: 'کیسه', pack_content_milli: 10000, list_price: 1_900_000, picture: '../assets/media/products/p-rice.webp' },
  { id: 'p-rice-anbarbu', name: 'عنبربو', unit: 'کیلوگرم', pack_unit: 'کیسه', pack_content_milli: 10000, list_price: 1_350_000, picture: '../assets/media/products/p-rice-anbarbu.webp' },
  { id: 'p-rice-sadri', name: 'صدری دم‌سیاه', unit: 'کیلوگرم', pack_unit: 'کیسه', pack_content_milli: 10000, list_price: 2_100_000, picture: '../assets/media/products/p-rice-sadri.webp' },
  { id: 'p-rice-khoshpokht', name: 'خوش‌پخت', unit: 'کیلوگرم', pack_unit: 'کیسه', pack_content_milli: 10000, list_price: 1_200_000, picture: '../assets/media/products/p-rice-khoshpokht.webp' },
  { id: 'p-rice-hashemi-ekstra', name: 'هاشمی درجه‌یک', unit: 'کیلوگرم', pack_unit: 'کیسه', pack_content_milli: 10000, list_price: 2_000_000, picture: '../assets/media/products/p-rice-hashemi-ekstra.webp' },
];

/** @type {Promise<Map<string, any>> | null} */
let catalogPromise = null;
function loadCatalog() {
  if (!catalogPromise) {
    catalogPromise = REAL_FETCH('../theme1/catalogue.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const items = Array.isArray(d?.items) && d.items.length ? d.items : FALLBACK_CATALOG;
        return new Map(items.map((/** @type {any} */ p) => [String(p.id), p]));
      })
      .catch(() => new Map(FALLBACK_CATALOG.map((p) => [p.id, p])));
  }
  return catalogPromise;
}

function readState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) ?? 'null');
    if (raw && typeof raw === 'object') return raw;
  } catch {
    // fresh state
  }
  return { otp: {}, user: null, addresses: [], orders: [], attempts: {}, seq: 1 };
}

function writeState(/** @type {any} */ st) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(st));
  } catch {
    // private browsing fallback
  }
}

function jsonResp(/** @type {number} */ status, /** @type {any} */ data) {
  return new Response(status === 204 ? null : JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function errResp(/** @type {number} */ status, /** @type {string} */ code, /** @type {string} */ message_fa) {
  return jsonResp(status, { error: { code, message_fa, retryable: false } });
}

function payableOf(/** @type {any} */ order) {
  return Math.max(0, (order.indicative_total ?? 0) - (order.discount_amount ?? 0)) + (order.shipping_fee ?? 0);
}

// Handle static preview gateway return before checkout.js boots (?cb_auth=...&cb_status=OK|NOK)
(function applyCallbackFromUrl() {
  const qs = new URLSearchParams(location.search);
  const auth = qs.get('cb_auth');
  if (!auth) return;
  const status = qs.get('cb_status') || 'NOK';
  const st = readState();
  const attempt = st.attempts[auth];
  if (!attempt) return;
  const order = st.orders.find((/** @type {any} */ o) => o.id === attempt.order_id);
  if (!order) return;
  const nowIso = new Date().toISOString();
  if (status === 'OK' && order.status === 'awaiting_payment') {
    const refId = `80${Math.floor(10_000_000 + Math.random() * 89_999_999)}`;
    attempt.status = 'verified';
    attempt.ref_id = refId;
    attempt.verified_at = nowIso;
    order.status = 'paid';
    order.payment_ref_id = refId;
    order.paid_at = nowIso;
    writeState(st);
    location.replace(`./index.html?step=payment&order=${encodeURIComponent(order.id)}&paid=1`);
    return;
  }
  if (attempt.status === 'pending') {
    attempt.status = 'cancelled';
    attempt.verified_at = nowIso;
    writeState(st);
  }
  location.replace(`./index.html?step=payment&order=${encodeURIComponent(order.id)}&paid=0&reason=cancelled`);
})();

async function handleApi(/** @type {string} */ method, /** @type {string} */ urlStr, /** @type {any} */ body) {
  const u = new URL(urlStr, location.origin);
  const path = u.pathname.replace(/^\/api\/v1/, '');
  const st = readState();
  const nowIso = new Date().toISOString();

  if (method === 'GET' && path === '/public/shipping') return jsonResp(200, DEMO_RATES);
  if (method === 'GET' && path === '/public/payment/config') {
    return jsonResp(200, { provider: 'sandbox', sandbox: true, hold_minutes: 60 });
  }
  if (method === 'GET' && path === '/public/payment/session') {
    const auth = u.searchParams.get('authority') || '';
    const attempt = st.attempts[auth];
    if (!attempt) return errResp(404, 'not_found', 'تراکنش پیدا نشد.');
    const order = st.orders.find((/** @type {any} */ o) => o.id === attempt.order_id);
    if (!order) return errResp(404, 'not_found', 'سفارش پیدا نشد.');
    return jsonResp(200, {
      authority: attempt.authority,
      provider: 'sandbox',
      amount: attempt.amount,
      status: attempt.status,
      order_id: order.id,
      order_number: order.order_number,
      order_status: order.status,
      expires_at: new Date(Date.parse(order.created_at) + 3600_000).toISOString(),
      ref_id: attempt.ref_id ?? null,
    });
  }

  if (method === 'POST' && path === '/public/checkout/quote') {
    const byId = await loadCatalog();
    const reqItems = Array.isArray(body?.items) ? body.items : [];
    const items = reqItems.map((/** @type {any} */ entry) => {
      const p = byId.get(String(entry.product_id));
      if (!p) return { product_id: entry.product_id, state: 'unavailable', in_festival: false, line_total: 0 };
      const unitPrice = Number(p.festival_price ?? p.list_price ?? 1_900_000);
      const lineTotal = Math.round((unitPrice * Number(entry.quantity_milli)) / 1000);
      return {
        product_id: p.id,
        name: p.name,
        unit: p.unit || 'کیلوگرم',
        pack_unit: p.pack_unit || 'کیسه',
        pack_content_milli: p.pack_content_milli || 10000,
        list_price: unitPrice,
        regular_price: p.festival_price ? p.list_price : null,
        in_festival: Boolean(p.festival_price),
        quantity_milli: Number(entry.quantity_milli),
        line_total: lineTotal,
        state: 'enough',
        picture: p.picture ? p.picture.replace(/^\.\.\//, '../') : `../assets/media/products/${p.id}.webp`,
      };
    });
    const total = items.reduce((s, x) => s + x.line_total, 0);
    const discountable = items.reduce((s, x) => s + (x.in_festival ? 0 : x.line_total), 0);
    return jsonResp(200, { items, total, discountable_total: discountable, all_enough: true });
  }

  if (method === 'POST' && path === '/public/discount') {
    const code = String(body?.code ?? '').trim().toUpperCase();
    const rule = DEMO_DISCOUNTS[code];
    if (!rule) return errResp(404, 'discount_unknown', 'کد تخفیف معتبر نیست (کد آزمایشی: KANDUJ10).');
    const total = Number(body?.total ?? 0);
    const discBase = Number(body?.discountable_total ?? total);
    if (discBase < rule.min_total) return errResp(409, 'discount_minimum', 'مبلغ سبد کمتر از حداقل مجاز این کد است.');
    const off = Math.min(discBase, rule.amount ?? Math.floor((discBase * (rule.percent ?? 0)) / 100));
    return jsonResp(200, { code, percent: rule.percent ?? null, amount_off: off, total_after: total - off });
  }

  if (method === 'POST' && path === '/customer/auth/code/request') {
    const phone = String(body?.phone ?? '').trim();
    if (!/^09\d{9}$/.test(phone)) return errResp(400, 'validation_failed', 'شماره‌ی موبایل یازده رقم است و با ۰۹ شروع می‌شود.');
    const code = String(Math.floor(10000 + Math.random() * 89999));
    st.otp[phone] = code;
    writeState(st);
    return jsonResp(200, { expires_in_s: 120, delivery: 'demo', demo_code: code });
  }

  if (method === 'POST' && path === '/customer/auth/code/verify') {
    const phone = String(body?.phone ?? '').trim();
    const code = String(body?.code ?? '').trim();
    if (!st.otp[phone] || st.otp[phone] !== code) return errResp(401, 'otp_invalid', 'کد درست نیست.');
    delete st.otp[phone];
    if (!st.user || st.user.phone !== phone) {
      st.user = { id: `demo-${phone}`, code: 'P-00001', name: '', owner_name: '', phone, address: '', salesperson_name: null, credit_limit: 0 };
    }
    const token = `demo-tok-${phone}-${Date.now().toString(36)}00000000`;
    st.token = token;
    writeState(st);
    return jsonResp(200, {
      session_token: token,
      shop: st.user,
      features: { account: false, checks: false, orders: true, messages: true, acknowledgement: false, dashboard: false },
    });
  }

  if (!st.user) return errResp(401, 'token_revoked', 'دوباره وارد شوید.');

  if (method === 'GET' && path === '/customer/me') {
    return jsonResp(200, {
      profile_complete: Boolean(st.user.owner_name && st.user.address),
      account_kind: 'personal',
      customer_class: 'personal',
      theme: 'standard',
      shop: st.user,
      features: { account: false, checks: false, orders: true, messages: true, acknowledgement: false, dashboard: false },
      unread_notifications: 0,
      awaiting_acknowledgement: [],
    });
  }

  if (method === 'POST' && path === '/customer/profile') {
    st.user.owner_name = String(body?.full_name ?? '').trim();
    st.user.name = st.user.owner_name;
    st.user.address = `${String(body?.city ?? '').trim()}، ${String(body?.address ?? '').trim()}`;
    writeState(st);
    return jsonResp(200, { shop: st.user, profile_complete: true });
  }

  if (method === 'GET' && path === '/customer/addresses') {
    return jsonResp(200, { items: st.addresses });
  }

  if (method === 'POST' && path === '/customer/addresses') {
    const id = body?.id || `addr-${Date.now().toString(36)}`;
    const idx = st.addresses.findIndex((/** @type {any} */ a) => a.id === id);
    const hasPin = body?.latitude != null && body?.longitude != null
      ? true
      : body?.clear_pin
        ? false
        : idx >= 0
          ? st.addresses[idx].has_pin
          : false;
    const record = {
      id,
      title: String(body?.title ?? 'خانه').trim(),
      recipient: String(body?.recipient ?? '').trim(),
      phone: String(body?.phone ?? '').trim(),
      city: String(body?.city ?? '').trim(),
      line: String(body?.line ?? '').trim(),
      postal_code: String(body?.postal_code ?? '').trim(),
      has_pin: hasPin,
      is_default: idx >= 0 ? st.addresses[idx].is_default : st.addresses.length === 0,
    };
    if (idx >= 0) st.addresses[idx] = record;
    else st.addresses.push(record);
    writeState(st);
    return jsonResp(200, { items: st.addresses });
  }

  if (method === 'GET' && path === '/customer/orders') {
    return jsonResp(200, { items: st.orders });
  }

  const orderMatch = path.match(/^\/customer\/orders\/([^/]+)$/);
  if (method === 'GET' && orderMatch) {
    const found = st.orders.find((/** @type {any} */ o) => o.id === decodeURIComponent(orderMatch[1]));
    return found ? jsonResp(200, found) : errResp(404, 'not_found', 'این سفارش پیدا نشد.');
  }

  if (method === 'POST' && path === '/customer/orders') {
    const existing = st.orders.find((/** @type {any} */ o) => o.id === body?.id);
    if (existing) return jsonResp(200, existing);
    const byId = await loadCatalog();
    const lines = (Array.isArray(body?.items) ? body.items : []).map((/** @type {any} */ it) => {
      const p = byId.get(String(it.product_id)) || FALLBACK_CATALOG[0];
      const unitPrice = Number(p.festival_price ?? p.list_price ?? 1_900_000);
      return {
        product_id: p.id,
        product_name: p.name,
        unit: p.unit || 'کیلوگرم',
        quantity_milli: Number(it.quantity_milli),
        indicative_price: unitPrice,
        pack_unit: p.pack_unit || 'کیسه',
        pack_content_milli: p.pack_content_milli || 10000,
      };
    });
    const total = lines.reduce((s, l) => s + Math.round((l.indicative_price * l.quantity_milli) / 1000), 0);
    let discountCode = null;
    let discountAmount = 0;
    if (body?.discount_code) {
      const c = String(body.discount_code).trim().toUpperCase();
      const rule = DEMO_DISCOUNTS[c];
      if (rule && total >= rule.min_total) {
        discountCode = c;
        discountAmount = Math.min(total, rule.amount ?? Math.floor((total * (rule.percent ?? 0)) / 100));
      }
    }
    const addr = st.addresses.find((/** @type {any} */ a) => a.id === body?.address_id);
    const shipping = body?.shipping === 'freight' ? 'freight' : 'post';
    const order = {
      id: body?.id || `ord-${Date.now().toString(36)}`,
      order_number: `S-${String(st.seq++).padStart(4, '0')}`,
      status: 'awaiting_payment',
      created_at: nowIso,
      note: body?.note || null,
      indicative_total: total,
      resulting_transaction_id: null,
      shipping,
      shipping_fee: DEMO_RATES[shipping],
      address_text: addr ? `${addr.recipient} (${addr.phone}) — ${addr.city}، ${addr.line}` : st.user.address,
      discount_code: discountCode,
      discount_amount: discountAmount,
      flow: 'pay',
      payment_ref_id: null,
      paid_at: null,
      items: lines,
    };
    st.orders.unshift(order);
    writeState(st);
    return jsonResp(200, order);
  }

  const payMatch = path.match(/^\/customer\/orders\/([^/]+)\/pay$/);
  if (method === 'POST' && payMatch) {
    const order = st.orders.find((/** @type {any} */ o) => o.id === decodeURIComponent(payMatch[1]));
    if (!order) return errResp(404, 'not_found', 'این سفارش پیدا نشد.');
    if (order.status === 'paid') {
      return jsonResp(200, {
        already_paid: true,
        order_id: order.id,
        order_number: order.order_number,
        amount: payableOf(order),
        provider: 'sandbox',
        payment_ref_id: order.payment_ref_id,
        gateway_url: `./index.html?step=payment&order=${encodeURIComponent(order.id)}&paid=1`,
      });
    }
    const authority = `KDJ-${Math.random().toString(36).slice(2, 12).toUpperCase()}`;
    st.attempts[authority] = {
      authority,
      order_id: order.id,
      amount: payableOf(order),
      status: 'pending',
      created_at: nowIso,
    };
    writeState(st);
    return jsonResp(200, {
      already_paid: false,
      order_id: order.id,
      order_number: order.order_number,
      amount: payableOf(order),
      provider: 'sandbox',
      authority,
      gateway_url: `./gateway.html?authority=${encodeURIComponent(authority)}`,
    });
  }

  const cancelMatch = path.match(/^\/customer\/orders\/([^/]+)\/cancel$/);
  if (method === 'POST' && cancelMatch) {
    const order = st.orders.find((/** @type {any} */ o) => o.id === decodeURIComponent(cancelMatch[1]));
    if (!order) return errResp(404, 'not_found', 'این سفارش پیدا نشد.');
    order.status = 'cancelled';
    writeState(st);
    return jsonResp(200, order);
  }

  return errResp(404, 'not_found', 'نشانی پیدا نشد.');
}

window.fetch = async function patchedFetch(input, init) {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const method = (init?.method || (typeof input === 'object' && 'method' in input ? input.method : 'GET') || 'GET').toUpperCase();
  if (url.startsWith('/api/v1/')) {
    let body = undefined;
    if (typeof init?.body === 'string' && init.body) {
      try {
        body = JSON.parse(init.body);
      } catch {
        body = {};
      }
    }
    return handleApi(method, url, body);
  }
  return REAL_FETCH(input, init);
};
