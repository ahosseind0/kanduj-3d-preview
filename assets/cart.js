// The cart of the shop front (ADR 017 §1): filled without signing in, kept in
// this browser only, and turned into an order only after the visitor signs in
// and completes their details — in the three steps of /checkout/ (ADR 026).
// It holds a product's id, how many, and the name and price it was shown with;
// the server prices the order again from its own list, never from here.

import { content as C } from './content.js';
import { faDigits, h, money, quantity } from './dom.js';
import { svg } from './frame.js';
import { sessionToken } from './account.js';
import { checkoutUrl } from './site-context.js';

const KEY = 'vs-cart';
/** «بعداً می‌خرم»: lines set aside, kept the same way as the cart. */
const LATER = 'vs-later';
const BAG = 'M4 7h16l-1.5 12.5a1 1 0 0 1-1 .5H6.5a1 1 0 0 1-1-.5zM9 7V5a3 3 0 0 1 6 0v2';
const MAX = 99;

/** @typedef {{ id: string, name: string, price: number, unit: string, pack: string | null, per: number, n: number }} Line */

/** @returns {Record<string, Line>} */
function read(key = KEY) {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? '{}');
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
}

/** @param {Record<string, Line>} lines */
function write(lines, key = KEY) {
  try {
    localStorage.setItem(key, JSON.stringify(lines));
  } catch {
    // A private window may refuse; the cart then lives only on this page.
  }
  listeners.forEach((fn) => fn());
}

/** @type {Set<() => void>} */
const listeners = new Set();
const onChange = (/** @type {() => void} */ fn) => listeners.add(fn);

const fa = (/** @type {number} */ n) => faDigits(n);

/** What one step adds: a pack when its size fits the product's step, else one quantity step. */
function lineOf(/** @type {any} */ product) {
  const stepMilli = typeof product.quantity_step_milli === 'number' && product.quantity_step_milli > 0 ? product.quantity_step_milli : 1000;
  const usePack = Boolean(product.pack_unit && product.pack_content_milli && product.pack_content_milli % stepMilli === 0);
  const per = usePack ? product.pack_content_milli / 1000 : stepMilli / 1000;
  const pack = usePack
    ? `${product.pack_unit} ${quantity(product.pack_content_milli)} ${product.unit}ی`
    : stepMilli === 1000
      ? null
      : `${quantity(stepMilli)} ${product.unit}`;
  const price = typeof product.festival_price === 'number' && product.festival_price < product.list_price ? product.festival_price : product.list_price;
  return { id: String(product.id), name: product.name, price, unit: product.unit, pack, per, n: 0 };
}

export const amountOf = (/** @type {Line} */ line) => Math.round(line.price * line.per * line.n);
const count = () => Object.values(read()).reduce((sum, line) => sum + line.n, 0);

export function set(/** @type {Line} */ line, /** @type {number} */ n) {
  const lines = read();
  if (n <= 0) delete lines[line.id];
  else lines[line.id] = { ...line, n: Math.min(n, MAX) };
  write(lines);
}

/** What the checkout reads and changes. */
export const cartLines = () => Object.values(read());
export const laterLines = () => Object.values(read(LATER));
export const clearCart = () => write({});
export const onCartChange = onChange;

/** Out of the cart into «بعداً می‌خرم», or back. */
export function setAside(/** @type {Line} */ line, back = false) {
  const [from, to] = back ? [LATER, KEY] : [KEY, LATER];
  const source = read(from);
  const target = read(to);
  delete source[line.id];
  target[line.id] = { ...line, n: Math.max(target[line.id]?.n ?? 0, line.n) };
  write(source, from);
  write(target, to);
}

/** «افزودن» until the product is in the cart, then − n +. */
export function stepper(/** @type {any} */ product) {
  const line = lineOf(product);
  const box = h('div', { class: 'stepper' });
  let mounted = false;
  const draw = () => {
    if (mounted && !box.isConnected) {
      listeners.delete(draw);
      return;
    }
    if (box.isConnected) mounted = true;
    const n = read()[line.id]?.n ?? 0;
    if (n === 0) {
      box.replaceChildren(h('button', { class: 'btn btn-pill btn-add', type: 'button', onclick: () => set(line, 1) }, C.cart.add));
      return;
    }
    box.replaceChildren(
      h('button', { class: 'step', type: 'button', 'aria-label': C.cart.more, onclick: () => set(line, n + 1) }, '+'),
      h('span', { class: 'step-n', 'aria-live': 'polite' }, fa(n)),
      h('button', { class: 'step', type: 'button', 'aria-label': C.cart.less, onclick: () => set(line, n - 1) }, '−'),
    );
  };
  onChange(draw);
  draw();
  return box;
}

const BELL = 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0';

/**
 * «موجود شد، خبرم کن» in place of the stepper on a product that is out (ADR 028).
 * A signed-in buyer waits at once; anyone else is handed to `onGuest`, which
 * proves their phone and comes back through `wait`.
 * @param {any} product @param {() => void} onGuest
 */
export function notifyButton(product, onGuest) {
  const box = h('div', { class: 'notify' });
  const button = /** @type {HTMLButtonElement} */ (
    h('button', { class: 'btn btn-pill btn-notify', type: 'button', onclick: () => go() }, svg(BELL), h('span', null, C.notify.ask))
  );
  async function go() {
    const token = sessionToken();
    if (!token) {
      onGuest();
      return;
    }
    button.disabled = true;
    const state = await waitFor(product.id, token);
    if (state === 'signed_out') onGuest();
    if (state === 'signed_out' || state === 'failed') {
      button.disabled = false;
      if (state === 'failed') box.replaceChildren(button, h('small', { class: 'notify-error', role: 'alert' }, C.notify.failed));
      return;
    }
    box.replaceChildren(notifyDone(state));
  }
  box.append(button);
  return box;
}

/** What the buyer is told once their wait is written: `waiting`, `already` or `available`. */
export function notifyDone(/** @type {string} */ state) {
  const text = state === 'available' ? C.notify.available : state === 'already' ? C.notify.already : C.notify.done;
  return h('p', { class: 'notify-done', role: 'status' }, `✓ ${text}`);
}

/**
 * Asks the server to tell this buyer when the product is back.
 * @returns {Promise<'waiting' | 'already' | 'available' | 'signed_out' | 'failed'>}
 */
export async function waitFor(/** @type {string} */ productId, /** @type {string} */ token) {
  try {
    const response = await fetch(`/api/v1/public/products/${encodeURIComponent(productId)}/notify`, {
      method: 'POST',
      credentials: 'omit',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: '{}',
    });
    if (response.status === 401) return 'signed_out';
    const answer = response.ok ? await response.json() : null;
    return ['waiting', 'already', 'available'].includes(answer?.state) ? answer.state : 'failed';
  } catch {
    return 'failed';
  }
}

/** The bag in the bar, with how many are in it; opens the cart drawer. */
export function cartButton(withLabel = false) {
  const badge = h('span', { class: withLabel ? 'bag-count num' : 'cart-badge' });
  const button = withLabel
    ? h('button', { class: 'cart-btn bag-trigger', type: 'button', 'aria-label': C.cart.title, onclick: () => openCart() }, `${C.cart.title} · `, badge)
    : h('button', { class: 'cart-btn', type: 'button', 'aria-label': C.cart.title, onclick: () => openCart() }, svg(BAG), badge);
  const draw = () => {
    const n = count();
    if (withLabel) {
      badge.textContent = fa(n);
    } else {
      badge.textContent = n > 0 ? fa(n) : '';
      badge.hidden = n === 0;
    }
  };
  onChange(draw);
  draw();
  return button;
}

/** @type {HTMLDialogElement | null} */
let dialog = null;

export function openCart() {
  if (!dialog) {
    dialog = /** @type {HTMLDialogElement} */ (h('dialog', { class: 'cart' }));
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog?.close();
    });
    document.body.append(dialog);
    onChange(drawCart);
  }
  drawCart();
  dialog.showModal();
}

function drawCart() {
  if (!dialog) return;
  const lines = Object.values(read());
  const total = lines.reduce((sum, line) => sum + amountOf(line), 0);
  const parts = [
    h('div', { class: 'cart-head' }, h('h2', null, C.cart.title), h('button', { class: 'cart-close', type: 'button', 'aria-label': C.cart.close, onclick: () => dialog?.close() }, '×')),
    lines.length === 0
      ? h('p', { class: 'muted cart-empty' }, C.cart.empty)
      : h(
          'ul',
          { class: 'cart-lines' },
          lines.map((line) =>
            h(
              'li',
              null,
              h('div', null, h('strong', null, line.name), h('small', { class: 'muted' }, line.pack ?? line.unit)),
              h(
                'div',
                { class: 'stepper' },
                h('button', { class: 'step', type: 'button', 'aria-label': C.cart.more, onclick: () => set(line, line.n + 1) }, '+'),
                h('span', { class: 'step-n' }, fa(line.n)),
                h('button', { class: 'step', type: 'button', 'aria-label': C.cart.less, onclick: () => set(line, line.n - 1) }, '−'),
              ),
              h('span', { class: 'cart-amount' }, h('strong', { class: 'num' }, money(amountOf(line))), ` ${C.catalogue.rial}`),
            ),
          ),
        ),
    lines.length === 0
      ? null
      : h(
          'div',
          { class: 'cart-foot' },
          h('div', { class: 'cart-total' }, h('span', null, C.cart.total), h('span', null, h('strong', { class: 'num' }, money(total)), ` ${C.catalogue.rial}`)),
          h('small', { class: 'muted' }, C.cart.shippingNote),
          h('a', { class: 'btn btn-pill btn-dark cart-go', href: checkoutUrl('cart') }, C.cart.checkout),
          h('small', { class: 'muted' }, C.cart.signInNote),
        ),
  ];
  // replaceChildren would write a skipped part as the word «null».
  dialog.replaceChildren(...parts.filter((part) => part !== null));
}
