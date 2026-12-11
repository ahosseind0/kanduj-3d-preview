// @ts-check
// Shared checkout layout chrome: header, step bar, server cart quoting, thumbnails, and summary card.

import { content as C } from '../content.js';
import { attachImage, faDigits, h, money } from '../dom.js';
import { svg } from '../frame.js';
import { amountOf, cartLines, set } from '../cart.js';
import { sessionToken } from '../account.js';
import {
  ICONS,
  PATHS,
  T,
  call,
  checkoutState,
  choice,
  crestSrc,
  feeWords,
  homeHref,
  milliOf,
  ordersHref,
  rial,
  shopBackLabel,
  shopHref,
  step,
} from './env.js';

/**
 * The cart priced by the server (ADR 026 §2), cached 2 minutes while unchanged.
 * @returns {Promise<{ lines: import('../cart.js').Line[], quote: any, gone: string[] }>}
 */
export async function priced() {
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
        // not kept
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

export function head() {
  const backHref = step === 0 ? shopHref() : PATHS[step - 1];
  const backText = step === 0 ? shopBackLabel() : T.back;
  return h(
    'header',
    { class: 'co-head' },
    h(
      'div',
      { class: 'wrap co-head-row' },
      h('a', { class: 'brand', href: homeHref() }, h('img', { src: crestSrc(), alt: C.brand }), C.brand),
      h(
        'div',
        { class: 'co-head-links' },
        h('a', { class: 'co-orders-pill', href: ordersHref() }, 'سفارش‌های من'),
        h('a', { class: 'co-back', href: backHref }, `→ ${backText}`),
      ),
    ),
  );
}

export function stepsBar() {
  return h(
    'ol',
    { class: 'co-steps', 'aria-label': T.steps.join('، ') },
    T.steps.map((name, index) =>
      h(
        'li',
        { class: index < step ? 'is-done' : index === step ? 'is-here' : '', 'aria-current': index === step ? 'step' : null },
        index < step
          ? h('a', { href: PATHS[index] }, h('span', { class: 'co-dot' }, svg(ICONS.CHECK)), name)
          : [h('span', { class: 'co-dot' }, faDigits(index + 1)), name],
      ),
    ),
  );
}

/**
 * The summary column, identical across all three steps.
 * @param {{ lines: import('../cart.js').Line[], quote: any, discount?: number,
 *   button: { label: string, href?: string, onclick?: () => void, busy?: boolean }, notes?: (string | Node)[] }} at
 */
export function summary(at) {
  const count = at.lines.reduce((sum, line) => sum + line.n, 0);
  const total = at.quote ? at.quote.total : at.lines.reduce((sum, line) => sum + amountOf(line), 0);
  const off = at.discount ?? 0;
  const picked = step === 0 ? null : choice().shipping ?? null;
  const shipLabel = picked && Object.hasOwn(T.ways, picked) ? `${T.shipping} (${T.ways[picked].name})` : T.shipping;
  const finalAmount = Math.max(0, total - off) + (picked ? checkoutState.rates[picked] ?? 0 : 0);
  const finalToman = `${money(Math.round(finalAmount / 10))} تومان`;
  const row = (/** @type {string} */ label, /** @type {any} */ value, cls = '') =>
    h('div', { class: `co-row ${cls}` }, h('span', null, label), h('span', null, value));
  const go = at.button.href
    ? h('a', { class: 'btn btn-pill btn-dark co-go', href: at.button.href }, at.button.label)
    : h('button', { class: 'btn btn-pill btn-dark co-go', type: 'button', disabled: at.button.busy ?? false, onclick: at.button.onclick }, at.button.label);
  return h(
    'div',
    { class: 'co-card co-summary-card' },
    row(T.goods(faDigits(count)), rial(total)),
    off ? row(T.discount, [h('strong', { class: 'num' }, `−${money(off)}`), ` ${T.rial}`], 'is-off') : null,
    row(shipLabel, h('span', { class: 'muted' }, feeWords(picked ? checkoutState.rates[picked] : null))),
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

export function thumb(/** @type {any} */ item, /** @type {import('../cart.js').Line} */ line) {
  const frame = h('span', { class: 'co-thumb' }, h('span', null, line.name.slice(0, 1)));
  if (item?.picture) attachImage(frame, item.picture);
  return frame;
}

export const goneNotes = (/** @type {string[]} */ gone) =>
  gone.map((name) => h('p', { class: 'co-notice', role: 'status' }, T.gone(name)));
