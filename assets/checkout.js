// @ts-check
// Buying in three steps (ADR 026 §1): the cart, then where and how it goes,
// then payment. One page; the address says which step. The summary on the
// side is the same on all three — the server's figures, never the page's —
// and its button says what comes next; it is never a dead button.
//
// The path is the server's to decide (§2): this page shows what the account
// and the stock lead to, and the order itself is judged again when it is sent.

import { content as C } from './content.js';
import { attachImage, faDigits, h, money } from './dom.js';
import { bar, footer, svg } from './frame.js';
import { amountOf, cartLines, clearCart, laterLines, onCartChange, set, setAside } from './cart.js';
import { currentAccount, keepSession, sessionToken } from './account.js';
import { pinMap } from './pinmap.js';
import { PAID_STATUSES, renderOrderOutcome } from './checkout-receipt.js';

const T = C.checkout;
const IS_STATIC = /\/checkout\/(index\.html)?$/.test(location.pathname);
const STEP_KEYS = ['cart', 'shipping', 'payment'];
const PATHS = IS_STATIC
  ? ['./index.html?step=cart', './index.html?step=shipping', './index.html?step=payment']
  : ['/checkout/cart', '/checkout/shipping', '/checkout/payment'];
const qsInit = new URLSearchParams(location.search);
const isOrdersView = IS_STATIC && qsInit.get('step') === 'orders';
const step = IS_STATIC
  ? Math.max(0, STEP_KEYS.indexOf(qsInit.get('step') || 'cart'))
  : Math.max(0, PATHS.indexOf(location.pathname));
const root = /** @type {HTMLElement} */ (document.getElementById('site'));
document.body.classList.add('front', 'is-reading', 'checkout-page');

// Preserve whether the buyer entered checkout from Theme 2 (3D Hojreh) or Theme 1.
const ORIGIN_KEY = 'vs-shop-origin';
try {
  const fromParam = qsInit.get('from');
  if (fromParam === 'theme2') sessionStorage.setItem(ORIGIN_KEY, 'theme2');
  else if (fromParam === 'theme1') sessionStorage.setItem(ORIGIN_KEY, 'theme1');
} catch {
  // storage unavailable
}
function originKind() {
  try {
    const v = sessionStorage.getItem(ORIGIN_KEY);
    if (v === 'theme2' || v === '/theme2/') return 'theme2';
    return 'theme1';
  } catch {
    return 'theme1';
  }
}
const shopHref = () => (IS_STATIC ? (originKind() === 'theme2' ? '../' : '../theme1/#catalogue') : (originKind() === 'theme2' ? '/theme2/' : '/#catalogue'));
const homeHref = () => (IS_STATIC ? (originKind() === 'theme2' ? '../' : '../theme1/') : (originKind() === 'theme2' ? '/theme2/' : '/'));
const ordersHref = () => (IS_STATIC ? './index.html?step=orders' : '/app/#/orders');
const crestSrc = () => (IS_STATIC ? '../tex/kanduj_crest.svg' : '/theme2/tex/kanduj_crest.svg');
const productHref = (/** @type {string} */ id) => (IS_STATIC ? `../theme1/?open=${encodeURIComponent(id)}#catalogue` : `/products/${encodeURIComponent(id)}`);

const BIN = 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3';
const BAG = 'M4 7h16l-1.5 12.5a1 1 0 0 1-1 .5H6.5a1 1 0 0 1-1-.5zM9 7V5a3 3 0 0 1 6 0v2';
const CHECK = 'M20 6 9 17l-5-5';
/** Where the map opens before the buyer moves it: Babol, Mazandaran (Kanduj's home). */
const START = { lat: 36.5513, lng: 52.6790, zoom: 13 };
const CITY_PINS = [
  { name: 'بابل', lat: 36.5513, lng: 52.6790 },
  { name: 'ساری', lat: 36.5633, lng: 53.0601 },
  { name: 'تهران', lat: 35.6892, lng: 51.3890 },
  { name: 'رشت', lat: 37.2808, lng: 49.5832 },
  { name: 'اصفهان', lat: 32.6546, lng: 51.6680 },
  { name: 'مشهد', lat: 36.2605, lng: 59.6168 },
  { name: 'شیراز', lat: 29.5918, lng: 52.5837 },
];
/** Server payment gateway mode (`sandbox` or `zarinpal`). */
let payConfig = { provider: 'sandbox', sandbox: true, hold_minutes: 60 };

// --- What the buyer chose, for this visit only -------------------------------

const STATE = 'vs-checkout';
/** @typedef {{ shipping?: 'post' | 'freight', address_id?: string, order_id?: string, discount?: string }} Choice */
/** What each way of sending costs, from the server; unknown until it answers. */
/** @type {Record<string, number | null>} */
let rates = { post: null, freight: null };

/** A way's price in words, for the buyer. */
function feeWords(/** @type {number | null | undefined} */ fee) {
  if (fee === null || fee === undefined) return T.shippingLater;
  return fee === 0 ? T.shippingFree : `${money(fee)} ${T.rial}`;
}

/** @returns {Choice} */
function choice() {
  try {
    return JSON.parse(sessionStorage.getItem(STATE) ?? '{}') ?? {};
  } catch {
    return {};
  }
}
function keep(/** @type {Choice} */ patch) {
  try {
    sessionStorage.setItem(STATE, JSON.stringify({ ...choice(), ...patch }));
  } catch {
    // A private window may refuse; the choice then lasts for this page.
  }
}

/** An order's id, issued here so a retry is the same order (docs/05 §5). */
function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const x = [...b].map((n) => n.toString(16).padStart(2, '0')).join('');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}

/** Persian and Arabic digits typed into a field, read as Latin ones. */
const latin = (/** @type {string} */ text) =>
  text.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

/** @param {string} path @param {unknown} [body] */
async function call(path, body) {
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

const rial = (/** @type {number} */ n) => [h('strong', { class: 'num' }, money(n)), ` ${T.rial}`];
const milliOf = (/** @type {import('./cart.js').Line} */ line) => Math.round(line.per * line.n * 1000);
const failure = (/** @type {unknown} */ e) => /** @type {Error & { status?: number, code?: string }} */ (e);

// --- The server's figures ---------------------------------------------------

/**
 * The cart priced by the server (ADR 026 §2), kept for two minutes while the
 * cart is the same — moving between the steps does not ask again. A line that
 * became unavailable leaves the cart, and its name is returned to be told.
 * @returns {Promise<{ lines: import('./cart.js').Line[], quote: any, gone: string[] }>}
 */
async function priced() {
  const lines = cartLines();
  if (!lines.length) return { lines, quote: null, gone: /** @type {string[]} */ ([]) };
  const items = lines.map((line) => ({ product_id: line.id, quantity_milli: milliOf(line) }));
  const key = JSON.stringify({ signed: Boolean(sessionToken()), items });
  /** @type {any} */
  let quote = null;
  try {
    const kept = JSON.parse(sessionStorage.getItem('vs-quote') ?? 'null');
    if (kept?.key === key && Date.now() - kept.at < 120_000) quote = kept.quote;
  } catch {
    // nothing kept
  }
  if (!quote) {
    try {
      quote = await call('/public/checkout/quote', { items });
      try {
        sessionStorage.setItem('vs-quote', JSON.stringify({ key, at: Date.now(), quote }));
      } catch {
        // not kept; asked again next time
      }
    } catch {
      return { lines, quote: null, gone: /** @type {string[]} */ ([]) };
    }
  }
  const gone = [];
  for (const item of quote.items) {
    if (item.state !== 'unavailable') continue;
    const line = lines.find((l) => l.id === item.product_id);
    if (line) {
      gone.push(line.name);
      set(line, 0);
    }
  }
  if (gone.length) return { ...(await priced()), gone };
  return { lines, quote, gone };
}

// --- What every step has -------------------------------------------------------

function head() {
  const backHref = step === 0 ? shopHref() : PATHS[step - 1];
  const backText = step === 0 ? T.backTo[0] : T.back;
  return h(
    'header',
    { class: 'co-head' },
    h(
      'div',
      { class: 'wrap co-head-row' },
      h('a', { class: 'brand', href: homeHref() }, h('img', { src: crestSrc(), alt: C.brand }), C.brand),
      h('a', { class: 'co-back', href: backHref }, `→ ${backText}`),
    ),
  );
}

function stepsBar() {
  return h(
    'ol',
    { class: 'co-steps', 'aria-label': T.steps.join('، ') },
    T.steps.map((name, index) =>
      h(
        'li',
        { class: index < step ? 'is-done' : index === step ? 'is-here' : '', 'aria-current': index === step ? 'step' : null },
        index < step ? h('a', { href: PATHS[index] }, h('span', { class: 'co-dot' }, svg(CHECK)), name) : [h('span', { class: 'co-dot' }, faDigits(index + 1)), name],
      ),
    ),
  );
}

/**
 * The summary column, the same on all three steps.
 * @param {{ lines: import('./cart.js').Line[], quote: any, discount?: number,
 *   button: { label: string, href?: string, onclick?: () => void, busy?: boolean }, notes?: (string | Node)[] }} at
 */
function summary(at) {
  const count = at.lines.reduce((sum, line) => sum + line.n, 0);
  const total = at.quote ? at.quote.total : at.lines.reduce((sum, line) => sum + amountOf(line), 0);
  const off = at.discount ?? 0;
  // The way chosen, once there is a step that chooses it.
  const picked = step === 0 ? null : choice().shipping ?? null;
  const shipLabel = picked && Object.hasOwn(T.ways, picked) ? `${T.shipping} (${T.ways[picked].name})` : T.shipping;
  const finalAmount = Math.max(0, total - off) + (picked ? rates[picked] ?? 0 : 0);
  const finalToman = `${money(Math.round(finalAmount / 10))} تومان`;
  const row = (/** @type {string} */ label, /** @type {any} */ value, cls = '') => h('div', { class: `co-row ${cls}` }, h('span', null, label), h('span', null, value));
  const go = at.button.href
    ? h('a', { class: 'btn btn-pill btn-dark co-go', href: at.button.href }, at.button.label)
    : h('button', { class: 'btn btn-pill btn-dark co-go', type: 'button', disabled: at.button.busy ?? false, onclick: at.button.onclick }, at.button.label);
  return h(
    'div',
    { class: 'co-card co-summary-card' },
    row(T.goods(faDigits(count)), rial(total)),
    off ? row(T.discount, [h('strong', { class: 'num' }, `−${money(off)}`), ` ${T.rial}`], 'is-off') : null,
    row(shipLabel, h('span', { class: 'muted' }, feeWords(picked ? rates[picked] : null))),
    row(
      step === 0 ? T.cartTotal : T.payable,
      h('span', { class: 'co-total-val' }, ...rial(finalAmount), h('small', { class: 'co-toman num' }, `معادل ${finalToman}`)),
      'is-total',
    ),
    go,
    (at.notes ?? []).map((note) => (typeof note === 'string' ? h('small', { class: 'muted' }, note) : note)),
    at.quote ? null : h('small', { class: 'co-warn' }, T.offline),
  );
}

function thumb(/** @type {any} */ item, /** @type {import('./cart.js').Line} */ line) {
  const frame = h('span', { class: 'co-thumb' }, h('span', null, line.name.slice(0, 1)));
  if (item?.picture) attachImage(frame, item.picture);
  return frame;
}

/** What the buyer typed as their details a moment ago, offered for their first address. */
/** @type {{ city: string, address: string } | null} */
let typed = null;

const goneNotes = (/** @type {string[]} */ gone) => gone.map((name) => h('p', { class: 'co-notice', role: 'status' }, T.gone(name)));

// --- Step 1: the cart ------------------------------------------------------------

function emptyCart() {
  return h(
    'div',
    { class: 'co-card co-empty' },
    h('span', { class: 'co-empty-art' }, svg(BAG)),
    h('h2', null, T.empty),
    h('p', { class: 'muted' }, T.emptyBody),
    h('a', { class: 'btn btn-pill btn-dark', href: shopHref() }, T.toShop),
  );
}

function laterBox() {
  const lines = laterLines();
  if (!lines.length) return null;
  return h(
    'section',
    { class: 'co-card' },
    h('h2', { class: 'co-title' }, T.laterTitle),
    h(
      'ul',
      { class: 'co-lines' },
      lines.map((line) =>
        h(
          'li',
          { class: 'co-line' },
          thumb(null, line),
          h('div', { class: 'co-line-main' }, h('strong', null, line.name), h('small', { class: 'muted' }, line.pack ?? line.unit)),
          h('button', { class: 'btn btn-pill btn-quiet-dark btn-small', type: 'button', onclick: () => setAside(line, true) }, T.laterBack),
        ),
      ),
    ),
  );
}

function cartLine(/** @type {import('./cart.js').Line} */ line, /** @type {any} */ item) {
  const bag = Math.round(line.price * line.per);
  const eachUnit = !line.pack ? line.unit : /^[۰-۹0-9]/.test(line.pack) ? line.pack : line.pack.split(' ')[0];
  return h(
    'li',
    { class: 'co-line' },
    thumb(item, line),
    h(
      'div',
      { class: 'co-line-main' },
      h('a', { class: 'co-name', href: productHref(line.id) }, line.name),
      h('small', { class: 'muted' }, line.pack ?? line.unit),
      h('small', { class: 'muted' }, `${T.each} ${eachUnit}: `, h('span', { class: 'num' }, money(item ? Math.round(item.list_price * line.per) : bag)), ` ${T.rial}`),
      item?.in_festival ? h('span', { class: 'chip chip-gold' }, T.festivalPrice) : null,
      item?.state === 'short' ? h('span', { class: 'chip chip-gold' }, T.short) : null,
    ),
    h(
      'div',
      { class: 'co-line-end' },
      h(
        'div',
        { class: 'stepper' },
        h('button', { class: 'step', type: 'button', 'aria-label': T.more, onclick: () => set(line, line.n + 1) }, '+'),
        h('span', { class: 'step-n', 'aria-live': 'polite' }, faDigits(line.n)),
        line.n === 1
          ? h('button', { class: 'step', type: 'button', 'aria-label': T.remove, onclick: () => set(line, 0) }, svg(BIN))
          : h('button', { class: 'step', type: 'button', 'aria-label': T.less, onclick: () => set(line, line.n - 1) }, '−'),
      ),
      h('span', { class: 'co-amount' }, rial(item ? item.line_total : amountOf(line))),
      h('button', { class: 'co-later', type: 'button', onclick: () => setAside(line) }, T.later),
    ),
  );
}

async function cartStep(/** @type {HTMLElement} */ main, /** @type {HTMLElement} */ side) {
  const { lines, quote, gone } = await priced();
  if (!lines.length) {
    side.replaceChildren();
    main.replaceChildren(...goneNotes(gone), emptyCart(), laterBox() ?? '');
    return;
  }
  const byId = new Map((quote?.items ?? []).map((/** @type {any} */ item) => [item.product_id, item]));
  main.replaceChildren(
    ...goneNotes(gone),
    h('section', { class: 'co-card' }, h('h2', { class: 'co-title' }, T.cartTitle), h('ul', { class: 'co-lines' }, lines.map((line) => cartLine(line, byId.get(line.id))))),
    laterBox() ?? '',
  );
  side.replaceChildren(summary({ lines, quote, button: { label: T.toShipping, href: PATHS[1] }, notes: [T.notPaidYet, T.priceNote] }));
}

// --- Signing in, and the details asked once -----------------------------------------

function signIn(/** @type {() => void} */ done) {
  const box = h('section', { class: 'co-card' });
  const error = () => h('p', { class: 'w-error', role: 'alert' });
  /** @type {number | undefined} */
  let resendTimer;
  function clearResend() {
    if (resendTimer !== undefined) {
      clearInterval(resendTimer);
      resendTimer = undefined;
    }
  }
  function phoneStep() {
    clearResend();
    const phone = /** @type {HTMLInputElement} */ (h('input', { class: 'w-input', type: 'tel', inputmode: 'numeric', autocomplete: 'tel', maxlength: '11', dir: 'ltr', placeholder: '09121234567', 'aria-label': T.phone }));
    const err = error();
    const sendBtn = /** @type {HTMLButtonElement} */ (h('button', { class: 'btn btn-pill btn-dark w-go', type: 'submit' }, T.sendCode));
    box.replaceChildren(
      h('h2', { class: 'co-title' }, T.signInTitle),
      h('p', { class: 'muted' }, T.signInBody),
      h(
        'form',
        {
          class: 'w-form',
          onsubmit: async (/** @type {Event} */ event) => {
            event.preventDefault();
            err.textContent = '';
            const number = latin(phone.value).replace(/\s/g, '');
            if (!/^09\d{9}$/.test(number)) {
              err.textContent = T.phoneInvalid;
              return;
            }
            sendBtn.disabled = true;
            try {
              const info = await call('/customer/auth/code/request', { phone: number });
              codeStep(number, info?.delivery ?? 'sms', info?.demo_code ?? null, info?.telegram_bot ?? null);
            } catch (e) {
              sendBtn.disabled = false;
              err.textContent = failure(e).message;
            }
          },
        },
        h('label', { class: 'w-field' }, T.phone, phone),
        err,
        sendBtn,
        IS_STATIC
          ? h(
              'button',
              {
                class: 'btn btn-pill btn-quiet-dark',
                type: 'button',
                onclick: async () => {
                  try {
                    const demo = await call('/customer/auth/demo', {});
                    keepSession(demo.session_token, demo.shop.phone);
                    done();
                  } catch (e) {
                    err.textContent = failure(e).message;
                  }
                },
              },
              'ورود فوری با حساب آزمایشی آماده (۰۹۱۲۳۴۵۶۷۸۹)',
            )
          : '',
      ),
    );
    phone.focus();
  }
  function codeStep(/** @type {string} */ phone, /** @type {string} */ delivery, /** @type {string | null} */ demoCode, /** @type {string | null} */ telegramBot = null) {
    clearResend();
    const code = /** @type {HTMLInputElement} */ (h('input', { class: 'w-input', type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '5', dir: 'ltr', placeholder: '•••••', 'aria-label': T.code }));
    const err = error();
    const verifyBtn = /** @type {HTMLButtonElement} */ (h('button', { class: 'btn btn-pill btn-dark w-go', type: 'submit' }, T.verify));
    const resendBtn = /** @type {HTMLButtonElement} */ (
      h('button', {
        class: 'co-edit',
        type: 'button',
        disabled: true,
        onclick: async () => {
          resendBtn.disabled = true;
          err.textContent = '';
          try {
            const info = await call('/customer/auth/code/request', { phone });
            codeStep(phone, info?.delivery ?? delivery, info?.demo_code ?? null, info?.telegram_bot ?? telegramBot);
          } catch (e) {
            err.textContent = failure(e).message;
            resendBtn.disabled = false;
          }
        },
      }, T.resendWait(faDigits(60)))
    );
    let left = 60;
    resendTimer = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearResend();
        resendBtn.disabled = false;
        resendBtn.textContent = T.resendCode;
      } else {
        resendBtn.textContent = T.resendWait(faDigits(left));
      }
    }, 1000);
    const introText = delivery === 'bale'
      ? T.codeIntroBale(faDigits(phone))
      : delivery === 'sms'
        ? T.codeIntroSms(faDigits(phone))
        : delivery === 'telegram'
          ? T.codeIntroTelegram
          : delivery === 'telegram_bot'
            ? T.codeIntroTelegramBot
            : T.codeIntro(faDigits(phone));
    const hint = demoCode
      ? h('p', { class: 'co-notice', role: 'status' }, `کد تأیید آزمایشی شما: `, h('strong', { class: 'num', dir: 'ltr' }, faDigits(demoCode)))
      : delivery === 'owner_issued'
        ? h('p', { class: 'co-notice' }, T.codeOwnerHint)
        : null;
    const tgLink = telegramBot
      ? h('a', { class: 'btn btn-pill btn-quiet-dark btn-small', href: `https://t.me/${encodeURIComponent(telegramBot)}?start=otp`, target: '_blank', rel: 'noopener noreferrer' }, T.telegramFallback)
      : null;
    box.replaceChildren(
      h('h2', { class: 'co-title' }, T.signInTitle),
      h('p', { class: 'muted' }, introText),
      hint ?? '',
      h(
        'form',
        {
          class: 'w-form',
          onsubmit: async (/** @type {Event} */ event) => {
            event.preventDefault();
            err.textContent = '';
            verifyBtn.disabled = true;
            try {
              const signed = await call('/customer/auth/code/verify', { phone, code: latin(code.value).trim(), device_label: T.deviceLabel });
              clearResend();
              keepSession(signed.session_token, phone);
              done();
            } catch (e) {
              verifyBtn.disabled = false;
              err.textContent = failure(e).message;
            }
          },
        },
        h('label', { class: 'w-field' }, T.code, code),
        err,
        verifyBtn,
        tgLink ?? '',
        h('div', { class: 'co-otp-bar' }, resendBtn, h('button', { class: 'btn btn-pill btn-quiet-dark btn-small', type: 'button', onclick: phoneStep }, T.changePhone)),
      ),
    );
    code.focus();
  }
  phoneStep();
  return box;
}

/** The signed-in account, or a sign-in in `main` that draws the step again once done. */
async function account(/** @type {HTMLElement} */ main, /** @type {() => void} */ again) {
  const me = sessionToken() ? await currentAccount() : null;
  if (!me) main.replaceChildren(signIn(again));
  return me;
}

function previewAccountBar(/** @type {any} */ me) {
  if (!IS_STATIC || !me?.shop) return null;
  const name = (me.shop.owner_name || me.shop.name || 'خریدار آزمایشی').trim();
  const phone = faDigits(me.shop.phone || '');
  return h(
    'div',
    { class: 'co-card co-account-bar' },
    h(
      'div',
      null,
      h('span', { class: 'co-gateway-badge' }, 'حساب آزمایشی واردشده'),
      ' ',
      h('strong', null, name),
      phone ? ' ' : null,
      phone ? h('small', { class: 'muted num', dir: 'ltr' }, `(${phone})`) : null,
    ),
    h(
      'div',
      { class: 'co-actions' },
      !isOrdersView ? h('a', { class: 'co-edit', href: ordersHref() }, 'سفارش‌های من') : null,
      h(
        'button',
        {
          class: 'co-edit',
          type: 'button',
          onclick: async () => {
            await call('/customer/auth/logout', {}).catch(() => {});
            location.assign('./index.html?step=shipping&demo_logout=1');
          },
        },
        'خروج و تست ثبت‌نام با شماره جدید',
      ),
    ),
  );
}

// --- Step 2: where and how -------------------------------------------------------------

/**
 * An address added or changed, with its pin. The pin is sent only when the buyer
 * placed it — dragged the map, confirmed its centre, or asked for their location —
 * and is never shown back: the site may write it, not read it (ADR 026 §4).
 * @param {any} me @param {any | null} existing @param {{ city: string, address: string } | null} typed
 * @param {(items: any[], id: string | null, advance: boolean) => void} saved @param {(() => void) | null} cancel
 * @param {{ requirePin?: () => boolean }} [opts]
 */
function addressForm(me, existing, typed, saved, cancel, opts) {
  const field = (/** @type {string} */ label, /** @type {string} */ value, /** @type {Record<string, string>} */ attrs = {}) =>
    /** @type {HTMLInputElement} */ (h('input', { class: 'w-input', value, required: '', 'aria-label': label, ...attrs }));
  const reqLabel = (/** @type {string} */ text) => [text, h('span', { class: 'co-req', 'aria-hidden': 'true' }, '*')];
  const profileAddress = String(me.shop.address ?? '').trim();
  const sep = profileAddress.indexOf('، ');
  const profileCity = sep > 0 ? profileAddress.slice(0, sep) : '';
  const profileLine = sep > 0 ? profileAddress.slice(sep + 2) : profileAddress;
  const title = field(T.title, existing?.title ?? (me.account_kind === 'shop' ? (me.shop.name ?? '') : ''), { maxlength: '40', placeholder: T.titlePlaceholder });
  const recipient = field(T.recipient, existing?.recipient ?? me.shop.owner_name ?? me.shop.name ?? '', { maxlength: '80', autocomplete: 'name' });
  const phone = field(T.recipientPhone, existing?.phone ?? me.shop.phone ?? '', { maxlength: '14', dir: 'ltr', inputmode: 'numeric', autocomplete: 'tel' });
  const city = field(T.addressCity, existing?.city ?? typed?.city ?? profileCity, { maxlength: '60', autocomplete: 'address-level2' });
  const line = /** @type {HTMLTextAreaElement} */ (h('textarea', { class: 'w-input', rows: '2', maxlength: '300', required: '', placeholder: T.linePlaceholder, autocomplete: 'street-address', 'aria-label': T.line }));
  line.value = existing?.line ?? typed?.address ?? profileLine;
  const postal = field(T.postalCode, existing?.postal_code ?? '', { maxlength: '14', dir: 'ltr', inputmode: 'numeric', autocomplete: 'postal-code' });

  /** @type {{ lat: number, lng: number } | null} */
  let pin = null;
  let submitting = false;
  const status = h('p', { class: 'co-pin-status', role: 'status' }, existing?.has_pin ? T.pinKept : '');
  const pinBox = h('div', { class: 'co-pin' });
  const err = h('p', { class: 'w-error', role: 'alert' });
  const map = pinMap({
    ...START,
    onMove: (at) => {
      pin = at;
      pinBox.classList.remove('is-invalid');
      err.textContent = '';
      status.textContent = T.pinPicked;
    },
  });
  const locate = h('button', { class: 'btn btn-pill btn-dark btn-small', type: 'button', onclick: () => {
    if (!navigator.geolocation) {
      status.textContent = T.noLocation;
      return;
    }
    status.textContent = T.locating;
    navigator.geolocation.getCurrentPosition(
      (where) => {
        map.goTo(where.coords.latitude, where.coords.longitude, 17);
        status.textContent = T.located(faDigits(Math.round(where.coords.accuracy)));
      },
      () => (status.textContent = T.noLocation),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  } }, T.myLocation);
  const confirmCenter = h('button', { class: 'btn btn-pill btn-quiet-dark btn-small', type: 'button', onclick: () => map.confirm() }, T.confirmPin);
  const cityChips = h(
    'div',
    { class: 'co-city-chips' },
    CITY_PINS.map((c) =>
      h('button', {
        type: 'button',
        class: 'co-city-chip',
        onclick: () => {
          map.goTo(c.lat, c.lng, 13);
          if (!city.value.trim()) city.value = c.name;
        },
      }, c.name),
    ),
  );
  pinBox.replaceChildren(h('strong', null, ...reqLabel(T.pinTitle)), h('small', { class: 'muted' }, T.pinBody), cityChips, map.node, h('div', { class: 'co-pin-actions' }, locate, confirmCenter), status);

  const saveBtn = /** @type {HTMLButtonElement} */ (h('button', { class: 'btn btn-pill btn-dark w-go', type: 'submit' }, T.saveAddress));
  const controls = [title, recipient, phone, city, line, postal];
  for (const el of controls) {
    el.addEventListener('input', () => el.classList.remove('is-invalid'));
  }

  /** @param {HTMLElement} target @param {string} msg */
  function failField(target, msg) {
    target.classList.add('is-invalid');
    err.textContent = msg;
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if ('focus' in target && typeof target.focus === 'function') target.focus();
  }

  async function submit(advance = false) {
    if (submitting) return;
    err.textContent = '';
    pinBox.classList.remove('is-invalid');
    for (const el of controls) el.classList.remove('is-invalid');

    const cleanPhone = latin(phone.value).replace(/[\s\-–—_]/g, '').replace(/^(\+98|0098)/, '0');
    const cleanPostal = latin(postal.value).replace(/[\s\-–—_]/g, '');
    /** @type {[HTMLInputElement | HTMLTextAreaElement, string, string][]} */
    const required = [
      [title, title.value.trim(), T.title],
      [recipient, recipient.value.trim(), T.recipient],
      [phone, cleanPhone, T.recipientPhone],
      [city, city.value.trim(), T.addressCity],
      [line, line.value.trim(), T.line],
      [postal, cleanPostal, T.postalCode],
    ];
    for (const [el, val, label] of required) {
      if (!val) {
        failField(el, T.missingField(label));
        return;
      }
    }
    if (!/^09\d{9}$/.test(cleanPhone)) {
      failField(phone, T.phoneInvalid);
      return;
    }
    if (!/^\d{10}$/.test(cleanPostal)) {
      failField(postal, T.postalInvalid);
      return;
    }
    const willHavePin = Boolean(pin) || Boolean(existing?.has_pin);
    if (!willHavePin) {
      failField(pinBox, T.pinRequiredForFreight);
      return;
    }

    const body = {
      ...(existing ? { id: existing.id } : {}),
      title: title.value.trim(),
      recipient: recipient.value.trim(),
      phone: cleanPhone,
      city: city.value.trim(),
      line: line.value.trim(),
      postal_code: cleanPostal,
      ...(pin ? { latitude: pin.lat, longitude: pin.lng } : {}),
    };
    submitting = true;
    saveBtn.disabled = true;
    saveBtn.textContent = T.saving;
    try {
      // Complete a brand-new personal buyer's profile automatically in the same single step (no double-typing!).
      if (me.account_kind === 'personal' && me.profile_complete === false) {
        const savedProfile = await call('/customer/profile', {
          full_name: recipient.value.trim(),
          city: city.value.trim(),
          address: line.value.trim(),
        });
        me.shop = { ...me.shop, ...(savedProfile?.shop ?? {}) };
        me.profile_complete = true;
      }
      const before = new Set((await call('/customer/addresses')).items.map((/** @type {any} */ a) => a.id));
      const answer = await call('/customer/addresses', body);
      const added = answer.items.find((/** @type {any} */ a) => !before.has(a.id));
      saved(answer.items, existing?.id ?? added?.id ?? null, advance);
    } catch (e) {
      err.textContent = failure(e).message;
      err.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } finally {
      submitting = false;
      saveBtn.disabled = false;
      saveBtn.textContent = T.saveAddress;
    }
  }

  const form = h(
    'form',
    {
      class: 'w-form co-address-form',
      novalidate: '',
      onsubmit: (/** @type {Event} */ event) => {
        event.preventDefault();
        submit(false);
      },
    },
    h('h3', null, existing ? T.editAddress : T.newAddress),
    h('small', { class: 'muted' }, T.allRequiredNote),
    h('div', { class: 'w-grid' }, h('label', { class: 'w-field' }, h('span', null, ...reqLabel(T.title)), title), h('label', { class: 'w-field' }, h('span', null, ...reqLabel(T.recipient)), recipient)),
    h('div', { class: 'w-grid' }, h('label', { class: 'w-field' }, h('span', null, ...reqLabel(T.recipientPhone)), phone), h('label', { class: 'w-field' }, h('span', null, ...reqLabel(T.addressCity)), city)),
    h('label', { class: 'w-field' }, h('span', null, ...reqLabel(T.line)), line),
    h('label', { class: 'w-field' }, h('span', null, ...reqLabel(T.postalCode)), postal),
    pinBox,
    err,
    h('div', { class: 'co-actions' }, saveBtn, cancel ? h('button', { class: 'btn btn-pill btn-quiet-dark', type: 'button', onclick: cancel }, T.cancel) : null),
  );
  return { node: form, submit, pinBox };
}

async function shippingStep(/** @type {HTMLElement} */ main, /** @type {HTMLElement} */ side) {
  const first = await priced();
  if (!first.lines.length) {
    location.replace(PATHS[0]);
    return;
  }
  const again = () => shippingStep(main, side);
  side.replaceChildren(summary({ ...first, button: { label: T.pickAddress, busy: true } }));
  const me = await account(main, again);
  if (!me) return;
  /** @type {any[]} */
  let addresses = [];
  /** @type {any} */
  let editing = null; // null, 'new', or the address being changed
  /** @type {{ node: HTMLElement, submit: (advance?: boolean) => Promise<void>, pinBox: HTMLElement } | null} */
  let activeForm = null;
  let wayHint = false;
  let picked = choice();

  const addressBox = h('section', { class: 'co-card', id: 'co-address' });
  const waysBox = h('section', { class: 'co-card', id: 'co-ways' });
  const selected = () => addresses.find((a) => a.id === picked.address_id) ?? null;

  function drawAddresses() {
    if (editing !== null || addresses.length === 0) {
      activeForm = addressForm(
        me,
        editing === 'new' ? null : editing,
        typed,
        (items, id, advance) => {
          addresses = items;
          editing = null;
          activeForm = null;
          if (id) {
            keep({ address_id: id });
            picked = choice();
          }
          drawAll();
          const addr = selected();
          if (advance && addr && picked.shipping && (picked.shipping !== 'freight' || addr.has_pin)) {
            location.assign(PATHS[2]);
            return;
          }
          if (!picked.shipping) {
            if (advance) {
              wayHint = true;
              drawWays();
            }
            waysBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
          } else if (picked.shipping === 'freight' && addr && !addr.has_pin) {
            waysBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        },
        addresses.length
          ? () => {
            editing = null;
            activeForm = null;
            drawAll();
          }
          : null,
        { requirePin: () => picked.shipping === 'freight' },
      );
      addressBox.replaceChildren(h('h2', { class: 'co-title' }, T.addressTitle), activeForm.node);
      return;
    }
    activeForm = null;
    addressBox.replaceChildren(
      h('h2', { class: 'co-title' }, T.addressTitle),
      h(
        'div',
        { class: 'co-choices', role: 'radiogroup', 'aria-label': T.addressTitle },
        addresses.map((a) =>
          h(
            'div',
            { class: `co-choice${a.id === picked.address_id ? ' is-on' : ''}` },
            h(
              'button',
              { class: 'co-choice-pick', type: 'button', role: 'radio', 'aria-checked': String(a.id === picked.address_id), onclick: () => choose(a.id) },
              h('span', { class: 'co-radio', 'aria-hidden': 'true' }),
              h(
                'span',
                { class: 'co-choice-text' },
                h('strong', null, a.title, a.is_default ? h('span', { class: 'chip chip-muted' }, T.isDefault) : null),
                h('span', null, a.recipient, '، ', h('bdi', { dir: 'ltr', class: 'num' }, faDigits(a.phone))),
                h('small', { class: 'muted' }, `${a.city}، ${a.line}`),
                h('small', { class: a.has_pin ? 'co-pin-yes' : 'muted' }, a.has_pin ? T.pinSaved : T.noPin),
              ),
            ),
            h('button', { class: 'co-edit', type: 'button', onclick: () => {
              editing = a;
              drawAll();
            } }, T.edit),
          ),
        ),
      ),
      h('button', { class: 'btn btn-pill btn-quiet-dark co-add', type: 'button', onclick: () => {
        editing = 'new';
        drawAll();
      } }, `+ ${T.addAddress}`),
    );
  }

  function drawWays() {
    const address = selected();
    waysBox.classList.toggle('is-attn', wayHint && !picked.shipping);
    waysBox.replaceChildren(
      h('h2', { class: 'co-title' }, T.parcel),
      h(
        'div',
        { class: 'co-parcel' },
        first.lines.map((line) =>
          h('span', { class: 'co-parcel-item', title: line.name }, thumb(first.quote?.items.find((/** @type {any} */ i) => i.product_id === line.id), line), h('span', { class: 'co-count' }, `×${faDigits(line.n)}`)),
        ),
        h('small', { class: 'muted' }, T.items(faDigits(first.lines.length))),
      ),
      h('h2', { class: 'co-title' }, T.wayTitle),
      h(
        'div',
        { class: 'co-choices', role: 'radiogroup', 'aria-label': T.wayTitle },
        /** @type {const} */ (['post', 'freight']).map((way) =>
          h(
            'button',
            { class: `co-choice co-choice-pick${picked.shipping === way ? ' is-on' : ''}`, type: 'button', role: 'radio', 'aria-checked': String(picked.shipping === way), onclick: () => {
              keep({ shipping: way });
              picked = choice();
              wayHint = false;
              // Never redraw addressBox here: if an address form is open, its typed fields and pin must stay intact.
              drawWays();
              drawSide();
            } },
            h('span', { class: 'co-radio', 'aria-hidden': 'true' }),
            h('span', { class: 'co-choice-text' }, h('strong', null, T.ways[way].name), h('small', { class: 'muted' }, T.ways[way].note), h('small', { class: 'co-fee' }, feeWords(rates[way]))),
          ),
        ),
      ),
      wayHint && !picked.shipping ? h('p', { class: 'co-notice', role: 'alert' }, T.pickWayPrompt) : '',
      picked.shipping === 'freight' && address && !address.has_pin
        ? h('div', { class: 'co-notice' }, T.needPin, ' ', h('button', { class: 'btn btn-pill btn-dark btn-small', type: 'button', onclick: () => {
          editing = address;
          drawAll();
          activeForm?.pinBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } }, T.addPin))
        : '', // replaceChildren would write a skipped part as the word «null»
    );
  }

  function next() {
    const address = selected();
    const to = (/** @type {HTMLElement} */ box) => box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (activeForm) {
      return {
        label: picked.shipping ? T.saveAndPay : T.saveAndContinue,
        onclick: () => activeForm?.submit(true),
      };
    }
    if (!address) return { label: T.pickAddress, onclick: () => to(addressBox) };
    if (!picked.shipping) {
      return {
        label: T.pickWay,
        onclick: () => {
          wayHint = true;
          drawWays();
          to(waysBox);
          /** @type {HTMLButtonElement | null} */ (waysBox.querySelector('.co-choice-pick'))?.focus();
        },
      };
    }
    if (!address.has_pin) {
      return {
        label: T.addPin,
        onclick: () => {
          editing = address;
          drawAll();
          activeForm?.pinBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        },
      };
    }
    return { label: T.toPayment, href: PATHS[2] };
  }

  function choose(/** @type {string} */ id) {
    keep({ address_id: id });
    picked = choice();
    drawAll();
  }

  function drawSide() {
    side.replaceChildren(summary({ ...first, button: next(), notes: [T.notPaidYet] }));
  }

  function drawAll() {
    drawAddresses();
    drawWays();
    drawSide();
  }

  async function load() {
    try {
      addresses = (await call('/customer/addresses')).items;
    } catch (e) {
      if (failure(e).status === 401) {
        main.replaceChildren(signIn(again));
        return;
      }
      main.replaceChildren(h('p', { class: 'co-notice' }, failure(e).message));
      return;
    }
    // The one chosen before, or the default.
    if (!addresses.some((a) => a.id === picked.address_id)) {
      const fallback = addresses.find((a) => a.is_default) ?? addresses[0];
      keep({ address_id: fallback?.id });
      picked = choice();
    }
    main.replaceChildren(previewAccountBar(me) ?? '', ...goneNotes(first.gone), addressBox, waysBox);
    drawAll();
  }
  await load();
}

// --- Step 3: payment ---------------------------------------------------------------------

async function paymentStep(/** @type {HTMLElement} */ main, /** @type {HTMLElement} */ side) {
  const qs = new URLSearchParams(location.search);
  const queryOrderId = qs.get('order');
  const paidFlag = qs.get('paid');
  const reason = qs.get('reason');
  const again = () => paymentStep(main, side);

  async function launchGateway(/** @type {string} */ orderId) {
    const pay = await call(`/customer/orders/${encodeURIComponent(orderId)}/pay`, {});
    if (pay?.gateway_url) {
      location.assign(pay.gateway_url);
      return;
    }
    throw new Error(T.failed);
  }

  function showOutcome(/** @type {any} */ order, /** @type {string | null} */ paid = paidFlag, /** @type {string | null} */ why = reason) {
    side.replaceChildren();
    document.body.classList.add('is-done');
    if (PAID_STATUSES.has(order.status)) {
      document.body.classList.add('is-paid-done');
      const lastDot = document.querySelector('.co-steps li:last-child .co-dot');
      if (lastDot) lastDot.replaceChildren(svg(CHECK));
    }
    main.replaceChildren(
      renderOrderOutcome({
        order,
        paidFlag: paid,
        reason: why,
        shopHref: shopHref(),
        ordersHref: ordersHref(),
        onPayAgain: launchGateway,
        onCancel: async (orderId) => {
          const cancelled = await call(`/customer/orders/${encodeURIComponent(orderId)}/cancel`, {});
          showOutcome(cancelled, '0', 'cancelled');
        },
      }),
    );
  }

  // Returning from bank/sandbox gateway callback (?order=<id>&paid=1|0) or paying an existing order
  if (queryOrderId) {
    const me = await account(main, again);
    if (!me) return;
    try {
      const existingOrder = await call(`/customer/orders/${encodeURIComponent(queryOrderId)}`);
      if (existingOrder.status === 'paid') clearCart();
      showOutcome(existingOrder);
      return;
    } catch (e) {
      side.replaceChildren();
      main.replaceChildren(
        h(
          'section',
          { class: 'co-card co-done' },
          h('h2', null, 'سفارش پیدا نشد'),
          h('p', { class: 'muted' }, failure(e).message),
          h('div', { class: 'co-actions' }, h('a', { class: 'btn btn-pill btn-dark', href: ordersHref() }, T.toOrders), h('a', { class: 'btn btn-pill btn-quiet-dark', href: shopHref() }, T.toShop)),
        ),
      );
      return;
    }
  }

  const { lines, quote, gone } = await priced();
  if (!lines.length) {
    location.replace(PATHS[0]);
    return;
  }
  const me = await account(main, again);
  if (!me) return;
  const picked = choice();
  /** @type {any[]} */
  let addresses = [];
  try {
    addresses = (await call('/customer/addresses')).items;
  } catch {
    // judged below as no address
  }
  const address = addresses.find((a) => a.id === picked.address_id);
  if (!address || !picked.shipping || !address.has_pin) {
    location.replace(PATHS[1]);
    return;
  }

  // What the account and the stock lead to (ADR 026 §2); the server judges it again.
  const wholesale = me.customer_class === 'special';
  /** @type {'pay' | 'proforma' | 'request' | 'short'} */
  const path = me.account_kind === 'shop' ? 'request' : wholesale ? 'proforma' : quote?.items.some((/** @type {any} */ i) => i.state === 'short') ? 'short' : 'pay';
  /** @type {'request' | 'wait' | null} */
  let whenShort = null;
  /** @type {{ code: string, off: number } | null} */
  let discount = null;
  let busy = false;
  const err = h('p', { class: 'w-error', role: 'alert' });

  const recap = h(
    'section',
    { class: 'co-card co-recap' },
    h('div', null, h('strong', null, `${T.ways[picked.shipping].name} — ${address.title}`), h('small', { class: 'muted' }, `${address.recipient}، ${address.city}، ${address.line}`)),
    h('a', { class: 'co-edit', href: PATHS[1] }, T.change),
  );

  const payBox = h('section', { class: 'co-card' });
  function drawPay() {
    const option = (/** @type {'request' | 'wait'} */ name, /** @type {{ name: string, note: string }} */ words) =>
      h(
        'button',
        { class: `co-choice co-choice-pick${whenShort === name ? ' is-on' : ''}`, type: 'button', role: 'radio', 'aria-checked': String(whenShort === name), onclick: () => {
          whenShort = name;
          drawPay();
          drawSide();
        } },
        h('span', { class: 'co-radio', 'aria-hidden': 'true' }),
        h('span', { class: 'co-choice-text' }, h('strong', null, words.name), h('small', { class: 'muted' }, words.note)),
      );
    if (path === 'pay') {
      const badgeText = payConfig.provider === 'zarinpal' && !payConfig.sandbox
        ? 'درگاه رسمی زرین‌پال (شاپرک)'
        : payConfig.provider === 'zarinpal'
          ? 'زرین‌پال آزمایشی (سندباکس)'
          : 'درگاه آزمایشی شاپرک (سندباکس)';
      const gatewayDesc = payConfig.provider === 'zarinpal' && !payConfig.sandbox ? T.gatewayLive : T.gatewaySoon;
      payBox.replaceChildren(
        h('h2', { class: 'co-title' }, T.payTitle),
        h(
          'div',
          { class: 'co-choice is-on' },
          h('span', { class: 'co-radio', 'aria-hidden': 'true' }),
          h('span', { class: 'co-choice-text' }, h('strong', null, T.gateway, h('span', { class: 'co-gateway-badge' }, badgeText)), h('small', { class: 'muted' }, 'تأیید آنی و صدور رسید رسمی بانکی در کندوج')),
        ),
        h('p', { class: 'co-notice' }, gatewayDesc),
      );
    } else if (path === 'short') {
      payBox.replaceChildren(
        h('h2', { class: 'co-title' }, T.shortTitle),
        h('div', { class: 'co-choices', role: 'radiogroup', 'aria-label': T.shortTitle }, option('request', T.shortRequest), option('wait', T.shortWait)),
      );
    } else if (path === 'request') {
      payBox.replaceChildren(h('h2', { class: 'co-title' }, T.requestTitle), h('p', { class: 'muted' }, T.requestNote));
    } else {
      payBox.replaceChildren(h('h2', { class: 'co-title' }, T.proformaTitle), h('p', { class: 'muted' }, T.proformaNote));
    }
  }

  // A discount code, behind a switch (§1); the server checks it, and again with the order.
  // Festival items never take a discount code: only non-festival lines (`discountable_total`).
  const allFestival = quote?.discountable_total === 0;
  const mixedFestival = typeof quote?.discountable_total === 'number' && quote.discountable_total > 0 && quote.discountable_total < quote.total;
  if (allFestival && picked.discount) keep({ discount: undefined });
  const codeBox = h('div', { class: 'co-code', hidden: !allFestival });
  const codeInput = /** @type {HTMLInputElement} */ (h('input', { class: 'w-input', dir: 'ltr', maxlength: '24', autocomplete: 'off', 'aria-label': T.discountCode }));
  const codeNote = h('p', { class: 'w-error', role: 'status' });
  async function apply(/** @type {string} */ code, quiet = false) {
    try {
      const answer = await call('/public/discount', {
        code,
        total: quote?.total ?? 0,
        ...(typeof quote?.discountable_total === 'number' ? { discountable_total: quote.discountable_total } : {}),
      });
      discount = { code: answer.code, off: answer.amount_off };
      keep({ discount: answer.code });
      drawCode();
    } catch (e) {
      discount = null;
      keep({ discount: undefined });
      if (!quiet) codeNote.textContent = failure(e).message;
    }
    drawSide();
  }
  function drawCode() {
    codeNote.textContent = '';
    if (allFestival) {
      discount = null;
      codeBox.hidden = false;
      codeBox.replaceChildren(h('p', { class: 'muted' }, T.discountFestivalNone));
      return;
    }
    codeBox.replaceChildren(
      discount
        ? h('p', { class: 'w-ok' }, T.applied(discount.code), ' ', h('button', { class: 'co-edit', type: 'button', onclick: () => {
          discount = null;
          keep({ discount: undefined });
          drawCode();
          drawSide();
        } }, T.removeCode))
        : h('div', { class: 'co-code-row' }, codeInput, h('button', { class: 'btn btn-pill btn-dark btn-small', type: 'button', onclick: () => apply(codeInput.value.trim()) }, T.apply)),
      ...(mixedFestival ? [h('small', { class: 'muted' }, T.discountNonFestivalOnly)] : []),
      codeNote,
    );
  }
  const toggle = /** @type {HTMLInputElement} */ (h('input', { type: 'checkbox', class: 'co-switch', role: 'switch', disabled: allFestival, onchange: () => {
    codeBox.hidden = !toggle.checked;
    if (!toggle.checked && discount) {
      discount = null;
      keep({ discount: undefined });
      drawSide();
    }
    drawCode();
  } }));

  const note = /** @type {HTMLTextAreaElement} */ (h('textarea', { class: 'w-input', rows: '3', maxlength: '500', placeholder: T.notePlaceholder, 'aria-label': T.noteTitle }));

  async function place() {
    if (busy) return;
    busy = true;
    err.textContent = '';
    drawSide();
    const id = choice().order_id ?? newId();
    keep({ order_id: id });
    try {
      const order = await call('/customer/orders', {
        id,
        note: note.value.trim() || null,
        // A bag is `per` units: the server counts in thousandths of the unit.
        items: lines.map((line) => ({ product_id: line.id, quantity_milli: milliOf(line) })),
        shipping: picked.shipping,
        address_id: address.id,
        ...(discount ? { discount_code: discount.code } : {}),
        ...(path === 'short' && whenShort ? { when_short: whenShort } : {}),
      });
      clearCart();
      try {
        sessionStorage.removeItem(STATE);
        sessionStorage.removeItem('vs-quote');
      } catch {
        // nothing to forget
      }
      if (order.status === 'awaiting_payment') {
        try {
          await launchGateway(order.id);
          return;
        } catch (gwErr) {
          showOutcome(order, '0', 'gateway_error');
          main.prepend(h('p', { class: 'co-notice', role: 'alert' }, failure(gwErr).message));
          return;
        }
      }
      showOutcome(order, order.status === 'paid' ? '1' : null, null);
    } catch (e) {
      busy = false;
      const f = failure(e);
      if (f.status === 401) {
        main.replaceChildren(signIn(again));
        return;
      }
      if (f.code === 'stock_short' || f.code === 'product_unavailable') {
        // The store changed since the cart was priced: price it again, and say so.
        try {
          sessionStorage.removeItem('vs-quote');
        } catch {
          // asked again anyway
        }
        await paymentStep(main, side);
        main.prepend(h('p', { class: 'co-notice', role: 'status' }, f.message));
        return;
      }
      if (f.code === 'pin_needed') {
        location.assign(PATHS[1]);
        return;
      }
      err.textContent = f.message;
      drawSide();
    }
  }

  function drawSide() {
    const label = path === 'short' ? (whenShort ? T.place[whenShort] : T.pickShort) : T.place[path];
    side.replaceChildren(
      summary({
        lines,
        quote,
        discount: discount?.off ?? 0,
        button: {
          label,
          busy,
          onclick: () => (path === 'short' && !whenShort ? payBox.scrollIntoView({ behavior: 'smooth', block: 'start' }) : place()),
        },
        notes: [err, T.notPaidYet],
      }),
    );
  }

  drawPay();
  drawCode();
  main.replaceChildren(
    ...goneNotes(gone),
    recap,
    payBox,
    h('section', { class: 'co-card' }, h('label', { class: 'co-switch-row' }, toggle, h('span', null, T.discountSwitch)), codeBox),
    h('section', { class: 'co-card' }, h('h2', { class: 'co-title' }, T.noteTitle), note, h('small', { class: 'muted' }, T.noteKept)),
  );
  drawSide();
  if (!allFestival && picked.discount) {
    toggle.checked = true;
    codeBox.hidden = false;
    await apply(picked.discount, true);
  }
}

async function ordersView(/** @type {HTMLElement} */ main, /** @type {HTMLElement} */ side) {
  side.replaceChildren();
  document.body.classList.add('is-done');
  const me = await account(main, () => ordersView(main, side));
  if (!me) return;
  try {
    const res = await call('/customer/orders');
    const list = res?.items ?? [];
    const STATUS_FA = /** @type {Record<string, string>} */ ({
      awaiting_payment: 'در انتظار پرداخت',
      paid: 'پرداخت‌شده',
      submitted: 'در انتظار بررسی',
      preparing: 'در حال آماده‌سازی',
      shipped: 'ارسال‌شده',
      delivered: 'تحویل‌شده',
      cancelled: 'لغوشده',
    });
    if (!list.length) {
      main.replaceChildren(
        h('section', { class: 'co-card co-done' }, h('h2', null, 'هنوز سفارشی ثبت نکرده‌اید'), h('a', { class: 'btn btn-pill btn-dark', href: shopHref() }, T.toShop)),
      );
      return;
    }
    const NEXT_LABEL = /** @type {Record<string, string>} */ ({
      paid: 'تست مرحله‌ی بعد: آماده‌سازی در حجره ←',
      preparing: 'تست مرحله‌ی بعد: ارسال با کد رهگیری ←',
      shipped: 'تست مرحله‌ی بعد: تحویل به خریدار ✓',
    });
    const TRACK_STEPS = [
      { key: 'paid', label: 'پرداخت‌شده' },
      { key: 'preparing', label: 'آماده‌سازی' },
      { key: 'shipped', label: 'ارسال‌شده' },
      { key: 'delivered', label: 'تحویل‌شده' },
    ];
    const rankOf = (/** @type {string} */ st) => TRACK_STEPS.findIndex((s) => s.key === st);
    main.replaceChildren(
      previewAccountBar(me) ?? '',
      h('h1', { class: 'co-title' }, 'سفارش‌های ثبت‌شده‌ی شما'),
      ...list.map((/** @type {any} */ o) => {
        const pay = Math.max(0, (o.indicative_total ?? 0) - (o.discount_amount ?? 0)) + (o.shipping_fee ?? 0);
        const rank = rankOf(o.status);
        const trackBar = rank >= 0
          ? h(
              'ol',
              { class: 'co-track' },
              TRACK_STEPS.map((s, idx) =>
                h('li', { class: idx < rank || o.status === 'delivered' ? 'is-done' : idx === rank ? 'is-now' : '' }, `${idx <= rank ? '✓ ' : ''}${s.label}`),
              ),
            )
          : null;
        const nextLabel = IS_STATIC ? NEXT_LABEL[o.status] : null;
        return h(
          'section',
          { class: 'co-card' },
          h('div', { class: 'co-row' }, h('strong', null, `سفارش ${faDigits(o.order_number || '')}`), h('span', { class: 'co-gateway-badge' }, STATUS_FA[o.status] ?? o.status)),
          trackBar ?? '',
          o.payment_ref_id ? h('small', { class: 'muted' }, `کد پیگیری بانکی: ${faDigits(o.payment_ref_id)}`) : null,
          o.tracking_code ? h('small', { class: 'co-pin-yes' }, `کد رهگیری مرسوله: ${faDigits(o.tracking_code)}`) : null,
          o.address_text ? h('small', { class: 'muted' }, faDigits(o.address_text)) : null,
          h('div', { class: 'co-row is-total' }, h('span', null, T.payable), h('strong', { class: 'num' }, `${money(pay)} ${T.rial}`)),
          h(
            'div',
            { class: 'co-actions' },
            o.status === 'awaiting_payment'
              ? h('a', { class: 'btn btn-pill btn-dark btn-small', href: `./index.html?step=payment&order=${encodeURIComponent(o.id)}` }, 'ورود به درگاه و پرداخت سفارش')
              : h('a', { class: 'btn btn-pill btn-quiet-dark btn-small', href: `./index.html?step=payment&order=${encodeURIComponent(o.id)}&paid=${o.status === 'cancelled' ? '0' : '1'}` }, 'مشاهده‌ی رسید سفارش'),
            nextLabel
              ? h(
                  'button',
                  {
                    class: 'btn btn-pill btn-dark btn-small',
                    type: 'button',
                    onclick: async () => {
                      await call(`/customer/orders/${encodeURIComponent(o.id)}/advance`, {});
                      ordersView(main, side);
                    },
                  },
                  nextLabel,
                )
              : null,
          ),
        );
      }),
    );
  } catch (e) {
    main.replaceChildren(h('p', { class: 'co-notice' }, failure(e).message));
  }
}

// --- The page ------------------------------------------------------------------------

async function draw() {
  const main = h('div', { class: 'co-main' }, h('div', { class: 'skeleton' }));
  const side = h('aside', { class: 'co-side', 'aria-label': T.cartTotal });
  root.replaceChildren(
    isOrdersView
      ? h('header', { class: 'co-head' }, h('div', { class: 'wrap co-head-row' }, h('a', { class: 'brand', href: homeHref() }, h('img', { src: crestSrc(), alt: C.brand }), C.brand), h('a', { class: 'co-back', href: shopHref() }, `→ ${T.toShop}`)))
      : head(),
    h(
      'main',
      { class: 'wrap checkout' },
      // A way back on every step, where the eye starts: the shop, the cart, the shipping step.
      h('a', { class: 'back-link co-step-back', href: isOrdersView || step === 0 ? shopHref() : PATHS[step - 1] }, `→ ${isOrdersView ? T.toShop : T.backTo[step]}`),
      isOrdersView ? '' : stepsBar(),
      h('div', { class: 'co-grid' }, main, side),
    ),
    // No tab bar: on a phone the summary holds the foot of the screen.
    ...(step === 0 && !isOrdersView && !IS_STATIC ? [footer()] : []),
  );
  document.title = `${isOrdersView ? 'سفارش‌های من' : T.steps[step]} — ${C.brand}`;
  if (isOrdersView) {
    ordersView(main, side);
    return;
  }
  const run = [cartStep, shippingStep, paymentStep][step];
  await Promise.all([
    fetch('/api/v1/public/shipping', { credentials: 'omit', headers: { Accept: 'application/json' } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) rates = data;
      })
      .catch(() => {}),
    fetch('/api/v1/public/payment/config', { credentials: 'omit', headers: { Accept: 'application/json' } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) payConfig = data;
      })
      .catch(() => {}),
  ]);
  run(main, side);
  if (step === 0) {
    // The cart's own buttons change it; the step is drawn again, a moment later.
    /** @type {number | undefined} */
    let timer;
    onCartChange(() => {
      clearTimeout(timer);
      timer = window.setTimeout(() => cartStep(main, side), 600);
    });
  }
}

draw();
