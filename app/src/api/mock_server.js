// @ts-check
// A fake server in the page, answering the paths of
// docs/05-customer-api-contract.md until the real one exists (Stage B). It is a
// transport like `http_transport.js`, so the client and every screen run the
// same code against either.
//
// What a customer does here — an order, a message, an answer to an invoice — is
// kept in this browser only. Nothing reaches the owner.

import { ApiError } from './errors.js';
import { buildData } from './mock_data.js';
import { tehranDay } from '../core/jalali.js';
import { priceOf } from '../core/quantity.js';
import { uuidV7 } from '../core/uuid.js';

const KEY = 'vansales.portal.mock.v1';
const POINT_REWARDS = [
  { id: 'off-500k', points: 100, amount: 500_000, min_total: 10_000_000, valid_days: 60 },
  { id: 'off-1500k', points: 250, amount: 1_500_000, min_total: 20_000_000, valid_days: 60 },
  { id: 'off-4m', points: 500, amount: 4_000_000, min_total: 40_000_000, valid_days: 90 },
];
const CODE_TTL_S = 300;
const MAX_ATTEMPTS = 5;
const SUBJECTS = ['order', 'balance_dispute', 'check', 'delivery', 'other'];
const PENDING = ['received', 'deposited'];

/**
 * What each class of customer may use (ADR 013). On the real server this is a
 * table the owner edits; here it is two rows.
 */
const CLASSES = /** @type {Record<string, Record<string, boolean>>} */ ({
  special: { account: true, checks: true, orders: true, messages: true, acknowledgement: true, dashboard: true },
  regular: { account: false, checks: false, orders: true, messages: true, acknowledgement: false, dashboard: false },
  // A buyer who signed up on the site (ADR 017 §1): no ledger.
  personal: { account: false, checks: false, orders: true, messages: true, acknowledgement: false, dashboard: false },
});

/** The look each class wears (ADR 014): a column of the same table on the real server. */
const THEMES = /** @type {Record<string, string>} */ ({ special: 'premium', regular: 'standard', personal: 'standard' });

/** The feature a path belongs to. A path of a feature the caller's class lacks does not exist for them. */
const PATH_FEATURES = /** @type {[RegExp, string][]} */ ([
  [/\/acknowledgement$/, 'acknowledgement'],
  [/^\/customer\/(home|statement|transactions)\b/, 'account'],
  [/^\/customer\/checks\b/, 'checks'],
  [/^\/customer\/(orders|catalogue)\b/, 'orders'],
  [/^\/customer\/messages\b/, 'messages'],
  [/^\/customer\/dashboard\b/, 'dashboard'],
]);

const fail = (/** @type {number} */ status, /** @type {string} */ code, /** @type {string} */ messageFa, retryable = false) =>
  new ApiError(status, code, messageFa, retryable);

/**
 * @param {{
 *   storage: import('../core/store.js').KeyValue,
 *   now?: () => Date,
 *   latencyMs?: number,
 * }} options
 * @returns {import('./client.js').Transport & { demo: { approved(token: string | null): boolean, setApproved(token: string | null, approved: boolean): void, setChecks(token: string | null, enabled: boolean): void } }}
 */
export function createMockServer({ storage, now = () => new Date(), latencyMs = 250 }) {
  const data = buildData(now());

  /** What survives a reload: sessions and what the customer wrote. */
  const saved = (() => {
    const blank = {
      sessions: /** @type {string[]} */ ([]),
      /** The class a session was given when it signed in. Kept for sessions older than `phones`. */
      classes: /** @type {Record<string, string>} */ ({}),
      /** Whose session a token is. */
      phones: /** @type {Record<string, string>} */ ({}),
      /** A class the owner gave a shop after the seed, by the shop's phone. */
      classOf: /** @type {Record<string, string>} */ ({}),
      /** Explicit per-account check toggle, by phone (`checks_enabled`). */
      checksOf: /** @type {Record<string, boolean>} */ ({}),
      codes: /** @type {Record<string, { expires: number, attempts: number }>} */ ({}),
      /** Accounts made by signing up, by phone (ADR 017 §1). */
      personal: /** @type {Record<string, any>} */ ({}),
      orders: /** @type {any[]} */ ([]),
      /** A buyer's addresses (ADR 026), with the pin kept beside them and never answered. */
      addresses: /** @type {any[]} */ ([]),
      messages: /** @type {any[]} */ ([]),
      acknowledgements: /** @type {Record<string, any>} */ ({}),
      readAt: /** @type {string | null} */ (null),
      /** A buyer's request to be made «ویژه» (ADR 027), by shop. */
      levelRequests: /** @type {Record<string, string>} */ ({}),
      pointsSpent: /** @type {Record<string, number>} */ ({}),
      pointCodes: /** @type {Record<string, any[]>} */ ({}),
      orderSeq: 7,
    };
    try {
      const raw = storage.getItem(KEY);
      return raw ? { ...blank, ...JSON.parse(raw) } : blank;
    } catch {
      return blank;
    }
  })();
  const persist = () => storage.setItem(KEY, JSON.stringify(saved));

  const isoNow = () => now().toISOString();
  // A session belongs to a shop, and a shop has a class. The class is the
  // owner's to change while the customer stays signed in (ADR 014), so it is
  // looked up on every request and never frozen into the session.
  const phoneOf = (/** @type {string | null} */ token) =>
    (token && saved.phones[token]) || (token && saved.classes[token] === 'regular' ? data.regularShop.phone : data.shop.phone);
  const shopOf = (/** @type {string | null} */ token) =>
    saved.personal[phoneOf(token)] ?? (phoneOf(token) === data.regularShop.phone ? data.regularShop : data.shop);
  const classOf = (/** @type {string | null} */ token) =>
    saved.classOf[phoneOf(token)] ??
    (saved.personal[phoneOf(token)] ? 'personal' : phoneOf(token) === data.regularShop.phone ? 'regular' : 'special');
  const checksEnabled = (/** @type {string} */ phone) =>
    saved.checksOf[phone] ?? (phone === data.shop.phone);
  const featuresOf = (/** @type {string | null} */ token) => {
    const phone = phoneOf(token);
    const cls = classOf(token);
    const row = CLASSES[cls];
    const hasLedger = !saved.personal[phone];
    return /** @type {Record<string, boolean>} */ ({
      account: Boolean(row.account) && hasLedger,
      checks: Boolean(row.checks) && checksEnabled(phone),
      orders: Boolean(row.orders),
      messages: Boolean(row.messages),
      acknowledgement: Boolean(row.acknowledgement) && hasLedger,
      dashboard: Boolean(row.dashboard) && hasLedger,
    });
  };
  // The seeded rows are the first shop's; what a customer wrote carries whose it is.
  const ownerOf = (/** @type {any} */ row) => row.owner_shop ?? (row.owner_class === 'regular' ? data.regularShop.id : data.shop.id);
  const mine = (/** @type {string} */ shopId) => (/** @type {any} */ row) => ownerOf(row) === shopId;
  const strip = (/** @type {any} */ { owner_shop, owner_class, ...row }) => row;
  const allOrders = (/** @type {string} */ shopId) => [...saved.orders, ...data.orders].filter(mine(shopId)).map(strip);
  /** A buyer's addresses as the server answers them: `has_pin`, never the pin. */
  const addressList = (/** @type {string} */ shopId) => ({
    items: saved.addresses
      .filter(mine(shopId))
      .sort((/** @type {any} */ a, /** @type {any} */ b) => Number(b.is_default) - Number(a.is_default) || a.created_at.localeCompare(b.created_at))
      .map((/** @type {any} */ { pin, created_at, owner_shop, ...row }) => ({ ...row, has_pin: Boolean(pin) })),
  });
  const allMessages = (/** @type {string} */ shopId) => [...data.messages, ...saved.messages].filter(mine(shopId)).map(strip);
  const ackOf = (/** @type {string} */ id) => saved.acknowledgements[id] ?? /** @type {any} */ (data.acknowledgements)[id] ?? null;
  const isReversed = (/** @type {string} */ id) => data.transactions.some((t) => t.reverses_id === id);

  /** The state a list shows: an invoice with no answer is awaiting one. */
  const ackState = (/** @type {any} */ t) => {
    if (t.type !== 'invoice') return null;
    const answer = ackOf(t.id);
    if (answer) return answer.state;
    return isReversed(t.id) ? null : 'awaiting';
  };

  const brief = (/** @type {any} */ t) => ({ ...t, reversed: isReversed(t.id), acknowledgement_state: ackState(t) });
  const balance = () => data.transactions.reduce((sum, t) => sum + t.amount, 0);
  const pendingChecks = () => {
    const pending = data.checks.filter((c) => PENDING.includes(c.status));
    return { count: pending.length, total: pending.reduce((sum, c) => sum + c.amount, 0) };
  };
  const byNewest = (/** @type {{ occurred_at: string }} */ a, /** @type {{ occurred_at: string }} */ b) =>
    b.occurred_at.localeCompare(a.occurred_at);

  const notifications = () =>
    data.notifications
      .map((n) => ({ ...n, read_at: saved.readAt && n.created_at <= saved.readAt ? saved.readAt : null }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));

  const document = (/** @type {any} */ t, /** @type {boolean} */ checksOn = true) => ({
    ...brief(t),
    check: checksOn && t.check_id ? data.checks.find((c) => c.id === t.check_id) ?? null : null,
    acknowledgement: ackOf(t.id),
  });

  /** @param {string} from @param {string} to */
  const inPeriod = (from, to) => (/** @type {{ occurred_at: string }} */ t) => {
    const day = tehranDay(t.occurred_at);
    return day >= from && day <= to;
  };

  /** @param {URLSearchParams} query */
  const period = (query) => {
    const from = query.get('from') ?? '';
    const to = query.get('to') ?? '';
    const day = /^\d{4}-\d{2}-\d{2}$/;
    if (!day.test(from) || !day.test(to) || from > to) {
      throw fail(400, 'validation_failed', 'بازه‌ی تاریخ درست نیست.');
    }
    return { from, to };
  };

  /** The ladder as the server answers it; kilos from the shop's own invoices less returns. */
  const level = (/** @type {string} */ cls, /** @type {any} */ shop) => {
    const tiers = [
      { name: 'khousheh', from_kg: 500, early_hours: 1 },
      { name: 'dasteh', from_kg: 1000, early_hours: 2 },
      { name: 'kharman', from_kg: 2000, early_hours: 3 },
    ];
    const milli = shop.id !== data.shop.id ? 0 : data.transactions
      .filter((/** @type {any} */ t) => (t.type === 'invoice' || t.type === 'return') && !isReversed(t.id))
      .flatMap((/** @type {any} */ t) => t.items.filter((/** @type {any} */ i) => i.unit === 'کیلوگرم').map((/** @type {any} */ i) => (t.type === 'return' ? -1 : 1) * i.quantity_milli))
      .reduce((/** @type {number} */ sum, /** @type {number} */ q) => sum + q, 0);
    const kg = Math.floor(Math.max(0, milli) / 1000);
    const reached = tiers.filter((tier) => kg >= tier.from_kg).length;
    const next = tiers[reached] ?? null;
    return {
      tier: reached ? tiers[reached - 1].name : 'none',
      kg,
      window_months: 24,
      next_tier: next ? next.name : null,
      next_from_kg: next ? next.from_kg : null,
      keep_by: null,
      tiers,
      is_special: cls === 'special',
      request: cls === 'special' ? 'approved' : (saved.levelRequests?.[shop.id] ?? 'none'),
    };
  };

  // Points (ADR 027 §4), the demo's own: a fixed start, spent here and remembered.
  const points = (/** @type {any} */ shop) => {
    const spent = saved.pointsSpent?.[shop.id] ?? 0;
    const codes = saved.pointCodes?.[shop.id] ?? [];
    return {
      balance: (shop.id === data.shop.id ? 185 : 0) - spent,
      multiplier_percent: 100,
      lapsing: 0,
      lapses_on: null,
      paused_until: null,
      habits: [
        { kind: 'payment', points: 20 }, { kind: 'check', points: 30 }, { kind: 'order', points: 10 },
        { kind: 'ack', points: 5 }, { kind: 'review', points: 5 },
      ],
      missions: [
        { id: 'orders3', need: 3, done: 1, points: 30, ready: false },
        { id: 'reviews2', need: 2, done: 0, points: 15, ready: false },
      ],
      rewards: POINT_REWARDS,
      codes,
      history: shop.id === data.shop.id
        ? [{ kind: 'payment', points: 20, created_at: new Date(Date.now() - 86_400_000).toISOString().replace(/\.\d+Z$/, 'Z') }]
        : [],
    };
  };

  // --- Routes ---------------------------------------------------------------

  /** @type {[method: string, pattern: RegExp, auth: boolean, handler: (ctx: { match: RegExpExecArray, query: URLSearchParams, body: any, token: string | null, cls: string, shop: any, features: Record<string, boolean> }) => unknown][]} */
  const routes = [
    ['POST', /^\/customer\/auth\/code\/request$/, false, ({ body }) => {
      const phone = String(body?.phone ?? '');
      // Every number gets a code (ADR 017 §1), and the same answer, so the
      // endpoint does not tell a stranger which phones belong to a shop.
      if (/^09\d{9}$/.test(phone)) {
        saved.codes[phone] = { expires: now().getTime() + CODE_TTL_S * 1000, attempts: 0 };
        persist();
      }
      return { expires_in_s: CODE_TTL_S, delivery: 'owner_issued' };
    }],

    ['POST', /^\/customer\/auth\/code\/verify$/, false, ({ body }) => {
      const phone = String(body?.phone ?? '');
      const issued = saved.codes[phone];
      if (!issued) throw fail(401, 'otp_invalid', 'کد درست نیست.');
      if (now().getTime() > issued.expires) {
        throw fail(410, 'otp_expired', 'مهلت این کد تمام شده است. کد تازه بگیرید.');
      }
      if (issued.attempts >= MAX_ATTEMPTS) {
        throw fail(429, 'rate_limited', 'تلاش بیش از حد. کد تازه بگیرید.', true);
      }
      if (String(body?.code ?? '') !== data.code) {
        issued.attempts += 1;
        persist();
        throw fail(401, 'otp_invalid', 'کد درست نیست.');
      }
      delete saved.codes[phone];
      // A number on no shop's file signs up: a personal buyer, made only now that the code was right.
      if (phone !== data.shop.phone && phone !== data.regularShop.phone && !saved.personal[phone]) {
        const seq = Object.keys(saved.personal).length + 1;
        saved.personal[phone] = { id: `personal-${uuidV7(now().getTime())}`, code: `P-${String(seq).padStart(5, '0')}`, name: '', owner_name: null, phone, address: null, salesperson_name: null, credit_limit: 0 };
      }
      const token = `mock-${uuidV7(now().getTime())}`;
      saved.sessions.push(token);
      saved.phones[token] = phone;
      persist();
      return { session_token: token, shop: shopOf(token), features: featuresOf(token) };
    }],

    ['POST', /^\/customer\/auth\/logout$/, true, ({ token }) => {
      saved.sessions = saved.sessions.filter((/** @type {string} */ s) => s !== token);
      persist();
      return null;
    }],

    ['GET', /^\/customer\/me$/, true, ({ cls, shop, features }) => ({
      customer_class: cls,
      theme: THEMES[cls],
      shop,
      features,
      unread_notifications: features.account ? notifications().filter((n) => !n.read_at).length : 0,
      awaiting_acknowledgement: features.acknowledgement ? data.transactions.filter((t) => ackState(t) === 'awaiting').map(brief) : [],
    })],

    ['GET', /^\/customer\/home$/, true, ({ features }) => ({
      balance: balance(),
      credit_limit: data.shop.credit_limit,
      pending_checks: features.checks ? pendingChecks() : { count: 0, total: 0 },
      next_checks: features.checks
        ? data.checks
            .filter((c) => PENDING.includes(c.status))
            .sort((a, b) => a.due_date.localeCompare(b.due_date))
            .slice(0, 3)
        : [],
      recent: [...data.transactions].sort(byNewest).slice(0, 5).map(brief),
    })],

    ['GET', /^\/customer\/statement$/, true, ({ query, features }) => {
      const { from, to } = period(query);
      const opening = data.transactions
        .filter((t) => tehranDay(t.occurred_at) < from)
        .reduce((sum, t) => sum + t.amount, 0);
      let running = opening;
      const rows = data.transactions
        .filter(inPeriod(from, to))
        .sort((a, b) => a.occurred_at.localeCompare(b.occurred_at))
        .map((t) => {
          running += t.amount;
          return { ...brief(t), running_balance: running };
        });
      return {
        from,
        to,
        opening_balance: opening,
        total_debit: rows.filter((r) => r.amount > 0).reduce((sum, r) => sum + r.amount, 0),
        total_credit: rows.filter((r) => r.amount < 0).reduce((sum, r) => sum - r.amount, 0),
        closing_balance: running,
        pending_checks: features.checks ? pendingChecks() : { count: 0, total: 0 },
        rows,
      };
    }],

    ['GET', /^\/customer\/transactions\/([^/]+)$/, true, ({ match, features }) => document(findTransaction(match[1]), features.checks)],

    ['POST', /^\/customer\/transactions\/([^/]+)\/acknowledgement$/, true, ({ match, body, features }) => {
      const t = findTransaction(match[1]);
      if (ackState(t) !== 'awaiting') {
        throw fail(409, 'already_acknowledged', 'پاسخ این فاکتور پیش‌تر ثبت شده است.');
      }
      const state = body?.state;
      const reason = typeof body?.reason === 'string' ? body.reason.trim() : '';
      if (state !== 'confirmed' && state !== 'objected') {
        throw fail(400, 'validation_failed', 'پاسخ نامعتبر است.');
      }
      if (state === 'objected' && (reason.length === 0 || reason.length > 500)) {
        throw fail(400, 'validation_failed', 'دلیل اعتراض را بنویسید.');
      }
      saved.acknowledgements[t.id] = { state, reason: state === 'objected' ? reason : null, decided_at: isoNow() };
      persist();
      return document(t, features.checks);
    }],

    ['GET', /^\/customer\/checks$/, true, () => ({
      items: [...data.checks].sort((a, b) => b.due_date.localeCompare(a.due_date)),
    })],

    ['GET', /^\/customer\/catalogue$/, true, () => ({
      items: data.products.map((p) => ({ ...p, availability: p.stock_milli > 0 ? 'available' : 'unavailable' })),
    })],

    ['GET', /^\/customer\/orders$/, true, ({ shop }) => ({
      items: allOrders(shop.id).sort((a, b) => b.created_at.localeCompare(a.created_at)),
    })],

    ['POST', /^\/customer\/orders$/, true, ({ body, shop }) => {
      const id = String(body?.id ?? '');
      const existing = allOrders(shop.id).find((o) => o.id === id);
      if (existing) return existing; // the same id sent twice is the same order
      const requested = Array.isArray(body?.items) ? body.items : [];
      if (!id || requested.length === 0) throw fail(400, 'validation_failed', 'سفارش خالی است.');
      const seen = new Set();
      const items = requested.map((/** @type {any} */ entry) => {
        const product = data.products.find((p) => p.id === entry?.product_id);
        const quantity = entry?.quantity_milli;
        if (!product || !Number.isSafeInteger(quantity) || quantity <= 0 || quantity % product.quantity_step_milli !== 0) {
          throw fail(400, 'validation_failed', 'مقدار یکی از کالاها درست نیست.');
        }
        if (seen.has(product.id)) throw fail(400, 'validation_failed', 'هر کالا فقط یک بار در سفارش می‌آید.');
        seen.add(product.id);
        if (product.stock_milli <= 0) {
          throw fail(409, 'product_unavailable', `«${product.name}» فعلاً موجود نیست.`);
        }
        return {
          product_id: product.id,
          product_name: product.name,
          unit: product.unit,
          quantity_milli: quantity,
          indicative_price: product.list_price,
          pack_unit: product.pack_unit,
          pack_content_milli: product.pack_content_milli,
        };
      });
      const note = typeof body?.note === 'string' && body.note.trim() ? body.note.trim().slice(0, 500) : null;
      saved.orderSeq += 1;
      const order = {
        id,
        order_number: `S-${String(saved.orderSeq).padStart(4, '0')}`,
        status: 'submitted',
        created_at: isoNow(),
        note,
        indicative_total: items.reduce((/** @type {number} */ sum, /** @type {any} */ i) => sum + priceOf(i.indicative_price, i.quantity_milli), 0),
        resulting_transaction_id: null,
        // A shop's order is a request, as it always was (ADR 026 §2).
        flow: 'request',
        shipping: null,
        shipping_fee: null,
        address_text: null,
        discount_code: null,
        discount_amount: 0,
        items,
      };
      saved.orders.push({ ...order, owner_shop: shop.id });
      persist();
      return order;
    }],

    ['POST', /^\/customer\/orders\/([^/]+)\/cancel$/, true, ({ match, shop }) => {
      const order = saved.orders.filter(mine(shop.id)).find((/** @type {any} */ o) => o.id === decodeURIComponent(match[1]));
      if (!order && !allOrders(shop.id).some((o) => o.id === decodeURIComponent(match[1]))) {
        throw fail(404, 'not_found', 'این سفارش پیدا نشد.');
      }
      if (!order || !['submitted', 'awaiting_payment', 'waiting_stock'].includes(order.status)) {
        throw fail(409, 'order_not_cancellable', 'این سفارش دیگر قابل لغو نیست.');
      }
      order.status = 'cancelled';
      persist();
      return strip(order);
    }],

    ['GET', /^\/customer\/addresses$/, true, ({ shop }) => addressList(shop.id)],

    ['POST', /^\/customer\/addresses$/, true, ({ body, shop }) => {
      const text = (/** @type {string} */ key, /** @type {number} */ longest, required = true) => {
        const value = typeof body?.[key] === 'string' ? body[key].trim() : '';
        if ((required && !value) || value.length > longest) throw fail(400, 'validation_failed', 'عنوان، گیرنده، تلفن، شهر، نشانی و کد پستی را کامل کنید.');
        return value || null;
      };
      const fields = { title: text('title', 40), recipient: text('recipient', 80), phone: text('phone', 11), city: text('city', 60), line: text('line', 300), postal_code: text('postal_code', 10) };
      if (!/^09\d{9}$/.test(String(fields.phone))) throw fail(400, 'validation_failed', 'شماره‌ی گیرنده یازده رقم است و با ۰۹ شروع می‌شود.');
      if (!/^\d{10}$/.test(String(fields.postal_code))) throw fail(400, 'validation_failed', 'کد پستی ده رقم است.');
      const lat = body?.latitude;
      const lng = body?.longitude;
      if (body?.clear_pin === true) throw fail(400, 'validation_failed', 'موقعیت دقیق روی نقشه الزامی است و قابل حذف نیست.');
      const pin = typeof lat === 'number' && typeof lng === 'number' ? (lat >= 24 && lat <= 40 && lng >= 44 && lng <= 64 ? [lat, lng] : null) : undefined;
      if (pin === null || (lat !== undefined && pin === undefined)) throw fail(400, 'validation_failed', 'موقعیت روی نقشه درست نیست.');
      const theirs = saved.addresses.filter(mine(shop.id));
      if (body?.id !== undefined) {
        const row = theirs.find((/** @type {any} */ a) => a.id === body.id);
        if (!row) throw fail(404, 'not_found', 'پیدا نشد.');
        if (!pin && !row.pin) throw fail(400, 'validation_failed', 'ثبت موقعیت دقیق روی نقشه الزامی است.');
        Object.assign(row, fields);
        if (pin) row.pin = pin;
      } else {
        if (!pin) throw fail(400, 'validation_failed', 'ثبت موقعیت دقیق روی نقشه الزامی است.');
        if (theirs.length >= 10) throw fail(409, 'too_many_addresses', 'بیش از ده نشانی نمی‌شود ثبت کرد.');
        saved.addresses.push({ id: uuidV7(), ...fields, pin, is_default: theirs.length === 0, created_at: isoNow(), owner_shop: shop.id });
      }
      persist();
      return addressList(shop.id);
    }],

    ['POST', /^\/customer\/addresses\/([^/]+)\/default$/, true, ({ match, shop }) => {
      const theirs = saved.addresses.filter(mine(shop.id));
      if (!theirs.some((/** @type {any} */ a) => a.id === decodeURIComponent(match[1]))) throw fail(404, 'not_found', 'پیدا نشد.');
      for (const row of theirs) row.is_default = row.id === decodeURIComponent(match[1]);
      persist();
      return addressList(shop.id);
    }],

    ['POST', /^\/customer\/addresses\/([^/]+)\/delete$/, true, ({ match, shop }) => {
      const row = saved.addresses.filter(mine(shop.id)).find((/** @type {any} */ a) => a.id === decodeURIComponent(match[1]));
      if (!row) throw fail(404, 'not_found', 'پیدا نشد.');
      saved.addresses = saved.addresses.filter((/** @type {any} */ a) => a !== row);
      const left = saved.addresses.filter(mine(shop.id));
      if (row.is_default && left.length) left[0].is_default = true;
      persist();
      return addressList(shop.id);
    }],

    // A tier from the sample books (ADR 027): the demo shop's kilos, the others none.
    ['GET', /^\/customer\/level$/, true, ({ cls, shop }) => level(cls, shop)],

    ['GET', /^\/customer\/points$/, true, ({ shop }) => points(shop)],

    ['POST', /^\/customer\/points\/rewards\/([a-z0-9-]+)$/, true, ({ match, shop }) => {
      const reward = POINT_REWARDS.find((/** @type {any} */ r) => r.id === match[1]);
      if (!reward) throw fail(404, 'not_found', 'پیدا نشد.');
      if (points(shop).balance < reward.points) throw fail(409, 'points_short', 'امتیاز شما برای این جایزه کافی نیست.');
      saved.pointsSpent = { ...(saved.pointsSpent ?? {}), [shop.id]: (saved.pointsSpent?.[shop.id] ?? 0) + reward.points };
      const code = { code: `P-DEMO${(saved.pointCodes?.[shop.id] ?? []).length + 1}`, amount: reward.amount, min_total: reward.min_total, ends_on: new Date(Date.now() + reward.valid_days * 86_400_000).toISOString().slice(0, 10), used: false };
      saved.pointCodes = { ...(saved.pointCodes ?? {}), [shop.id]: [code, ...(saved.pointCodes?.[shop.id] ?? [])] };
      persist();
      return points(shop);
    }],

    ['POST', /^\/customer\/points\/missions\/([a-z0-9-]+)$/, true, () => {
      throw fail(409, 'mission_open', 'این مأموریت هنوز تمام نشده است.');
    }],

    ['POST', /^\/customer\/level\/request$/, true, ({ cls, shop }) => {
      if (cls === 'special') throw fail(409, 'already_special', 'شما خریدار ویژه هستید.');
      saved.levelRequests = { ...(saved.levelRequests ?? {}), [shop.id]: 'new' };
      persist();
      return level(cls, shop);
    }],

    ['GET', /^\/customer\/notifications$/, true, ({ features }) => ({
      items: features.account
        ? notifications().map((n) => (!features.checks && n.link_type === 'check' ? { ...n, link_type: null, link_id: null } : n))
        : [],
    })],

    ['POST', /^\/customer\/notifications\/read$/, true, () => {
      saved.readAt = isoNow();
      persist();
      return null;
    }],

    ['GET', /^\/customer\/messages$/, true, ({ shop }) => ({
      items: allMessages(shop.id).sort((a, b) => a.created_at.localeCompare(b.created_at)),
    })],

    ['POST', /^\/customer\/messages$/, true, ({ body, shop }) => {
      const id = String(body?.id ?? '');
      const existing = allMessages(shop.id).find((m) => m.id === id);
      if (existing) return existing;
      const text = typeof body?.body === 'string' ? body.body.trim() : '';
      if (!id || !SUBJECTS.includes(body?.subject) || text.length === 0 || text.length > 1000) {
        throw fail(400, 'validation_failed', 'موضوع و متن پیام را کامل کنید.');
      }
      const message = { id, subject: body.subject, body: text, sender_role: 'buyer', created_at: isoNow() };
      saved.messages.push({ ...message, owner_shop: shop.id });
      persist();
      return message;
    }],

    ['GET', /^\/customer\/dashboard$/, true, ({ query }) => {
      const { from, to } = period(query);
      const live = data.transactions.filter(inPeriod(from, to)).filter((t) => !isReversed(t.id));
      const invoices = live.filter((t) => t.type === 'invoice');
      const returns = live.filter((t) => t.type === 'return');
      /** @type {Map<string, { product_id: string, name: string, unit: string, quantity_milli: number, amount: number }>} */
      const products = new Map();
      for (const [rows, sign] of /** @type {[any[], number][]} */ ([[invoices, 1], [returns, -1]])) {
        for (const item of rows.flatMap((t) => t.items)) {
          const entry = products.get(item.product_id) ?? { product_id: item.product_id, name: item.product_name, unit: item.unit, quantity_milli: 0, amount: 0 };
          entry.quantity_milli += sign * item.quantity_milli;
          entry.amount += sign * item.line_total;
          products.set(item.product_id, entry);
        }
      }
      return {
        from,
        to,
        invoiced_total: invoices.reduce((sum, t) => sum + t.amount, 0) + returns.reduce((sum, t) => sum + t.amount, 0),
        paid_total: live.filter((t) => t.type === 'payment').reduce((sum, t) => sum - t.amount, 0),
        invoice_count: invoices.length,
        last_invoice_at: invoices.map((t) => t.occurred_at).sort().at(-1) ?? null,
        products: [...products.values()].filter((p) => p.quantity_milli > 0).sort((a, b) => b.amount - a.amount),
      };
    }],
  ];

  function findTransaction(/** @type {string} */ rawId) {
    const t = data.transactions.find((row) => row.id === decodeURIComponent(rawId));
    // Another shop's document and a document that does not exist are the same
    // answer, so the endpoint cannot be used to probe (doc 04 §7.1).
    if (!t) throw fail(404, 'not_found', 'این سند پیدا نشد.');
    return t;
  }

  return {
    async request({ method, path, body, token }) {
      if (latencyMs > 0) await new Promise((resolve) => setTimeout(resolve, latencyMs));
      const [pathname, search = ''] = path.split('?');
      for (const [routeMethod, pattern, auth, handler] of routes) {
        const match = routeMethod === method ? pattern.exec(pathname) : null;
        if (!match) continue;
        if (auth && !(token && saved.sessions.includes(token))) {
          throw fail(401, 'token_revoked', 'دوباره وارد شوید.');
        }
        const cls = classOf(token);
        const features = auth ? featuresOf(token) : CLASSES.regular;
        const feature = auth ? PATH_FEATURES.find(([prefix]) => prefix.test(pathname))?.[1] : undefined;
        // Not `403`: a part the class does not have is simply not there (contract §2).
        if (feature && !features[feature]) throw fail(404, 'not_found', 'نشانی پیدا نشد.');
        // Through JSON, as over a wire: no shared object, no Date, no undefined.
        const answer = handler({ match, query: new URLSearchParams(search), body: body === undefined ? null : JSON.parse(JSON.stringify(body)), token, cls, shop: shopOf(token), features });
        return answer === null ? null : JSON.parse(JSON.stringify(answer));
      }
      throw fail(404, 'not_found', 'نشانی پیدا نشد.');
    },

    // Not part of the customer API: the owner's side of the story, which on the
    // real server is a change to the shop's class in the admin panel. It is here
    // so the change can be watched arriving in a signed-in portal.
    demo: {
      approved: (token) => classOf(token) === 'special',
      setApproved(token, approved) {
        const phone = phoneOf(token);
        saved.classOf[phone] = approved ? 'special' : saved.personal[phone] ? 'personal' : 'regular';
        if (!approved) saved.checksOf[phone] = false;
        persist();
      },
      setChecks(token, enabled) {
        saved.checksOf[phoneOf(token)] = Boolean(enabled);
        persist();
      },
    },
  };
}
