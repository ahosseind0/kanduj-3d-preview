// @ts-check
// A new order, picked from the catalogue: name, unit, pack, list price, and
// whether it can be had — never how much is in the warehouse (ADR 013 §1). A product sold in packs is counted in its usual pack; one
// sold loose moves by its selling step.

import { h, toast } from '../core/dom.js';
import { latinDigits } from '../core/money.js';
import { formatQuantity, priceOf } from '../core/quantity.js';
import { uuidV7 } from '../core/uuid.js';
import { ApiError } from '../api/errors.js';
import { S } from '../strings.js';
import { amount, empty } from './parts.js';

/** One press of + or −, in milli-units. */
const stepOf = (/** @type {{ pack_unit: string | null, pack_content_milli: number | null, quantity_step_milli: number }} */ p) =>
  p.pack_unit && p.pack_content_milli ? p.pack_content_milli : p.quantity_step_milli;

/** For matching what is typed: Arabic letter forms and digits folded, case and spacing ignored. */
const fold = (/** @type {string} */ text) =>
  latinDigits(text).replace(/\u064a/g, '\u06cc').replace(/\u0643/g, '\u06a9').replace(/\u200c/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

/** @type {import('./parts.js').Screen} */
export const orderNew = {
  title: S.orders.newTitle,
  tab: 'orders',
  needs: 'orders',
  back: '#/orders',
  async render(ctx, { query }) {
    const repeatId = query.get('repeat');
    const [{ items: products }, previous] = await Promise.all([
      ctx.api.catalogue(),
      repeatId ? ctx.api.orders().then((list) => list.items.find((order) => order.id === repeatId) ?? null) : null,
    ]);

    /** @type {Map<string, number>} product id → quantity in milli */
    const basket = new Map();
    for (const item of previous?.items ?? []) {
      const product = products.find((p) => p.id === item.product_id);
      // A repeated line is re-cut to today's step; a product no longer listed or not to be had is left out.
      if (product && product.availability !== 'unavailable') basket.set(product.id, Math.max(stepOf(product), Math.round(item.quantity_milli / stepOf(product)) * stepOf(product)));
    }
    // One id for this basket: a second press of submit after a timeout is the same order.
    const orderId = uuidV7();

    const totalBox = h('span');
    const note = /** @type {HTMLTextAreaElement} */ (h('textarea', { rows: '2', maxlength: '500', 'aria-label': S.orders.note, placeholder: S.orders.note }));
    const submit = h('button', { class: 'btn btn-primary', type: 'button' }, S.orders.submit);
    const listBox = h('div', { class: 'list' });

    const total = () => products.reduce((sum, p) => sum + priceOf(p.list_price, basket.get(p.id) ?? 0), 0);

    function refreshTotal() {
      totalBox.replaceChildren(amount(ctx, total()));
      if (basket.size === 0) submit.setAttribute('disabled', '');
      else submit.removeAttribute('disabled');
    }

    /** @param {typeof products[number]} product */
    function productRow(product) {
      const step = stepOf(product);
      const quantityBox = h('span', { class: 'stepper-value' });
      const row = h('div', { class: 'row product' });

      function draw() {
        const quantity = basket.get(product.id) ?? 0;
        quantityBox.textContent = quantity === 0 ? '' : `${formatQuantity(quantity)} ${product.unit}`;
        row.classList.toggle('picked', quantity > 0);
        refreshTotal();
      }

      /** @param {number} by */
      const move = (by) => () => {
        const next = (basket.get(product.id) ?? 0) + by * step;
        if (next <= 0) basket.delete(product.id);
        else basket.set(product.id, next);
        draw();
      };

      const available = product.availability !== 'unavailable';

      row.append(
        h(
          'div',
          { class: 'row-main' },
          h('strong', null, product.name),
          h(
            'small',
            null,
            S.orders.perUnit(product.unit),
            ' ',
            amount(ctx, product.list_price),
            product.pack_unit && product.pack_content_milli ? ` · ${product.pack_unit} ${S.orders.packOf(formatQuantity(product.pack_content_milli), product.unit)}` : '',
          ),
          available ? null : h('span', { class: 'chip chip-bad' }, S.orders.outOfStock),
        ),
        h(
          'div',
          { class: 'stepper' },
          h('button', { class: 'btn-round', type: 'button', disabled: !available, 'aria-label': `${S.orders.more} ${product.name}`, onclick: move(1) }, '+'),
          quantityBox,
          h('button', { class: 'btn-round', type: 'button', 'aria-label': `${S.orders.less} ${product.name}`, onclick: move(-1) }, '−'),
        ),
      );
      draw();
      return row;
    }

    function drawList(/** @type {string} */ needle) {
      const wanted = fold(needle);
      const shown = products.filter((p) => !wanted || fold(p.name).includes(wanted) || fold(p.category_name ?? '').includes(wanted));
      listBox.replaceChildren(...(shown.length === 0 ? [empty(S.orders.noMatch)] : shown.map(productRow)));
    }

    let debounce = 0;
    const search = h('input', {
      type: 'search',
      class: 'input',
      placeholder: S.orders.search,
      'aria-label': S.orders.search,
      oninput: (/** @type {Event} */ event) => {
        clearTimeout(debounce);
        const value = /** @type {HTMLInputElement} */ (event.target).value;
        debounce = window.setTimeout(() => drawList(value), 300);
      },
    });

    submit.addEventListener('click', async () => {
      if (basket.size === 0) {
        toast(S.orders.emptyBasket);
        return;
      }
      submit.setAttribute('disabled', '');
      try {
        await ctx.api.createOrder({
          id: orderId,
          note: note.value.trim() || null,
          items: [...basket].map(([product_id, quantity_milli]) => ({ product_id, quantity_milli })),
        });
        toast(S.orders.submitted);
        ctx.go('#/orders');
      } catch (failure) {
        submit.removeAttribute('disabled');
        toast(failure instanceof ApiError && failure.messageFa ? failure.messageFa : S.app.offline);
      }
    });

    drawList('');
    refreshTotal();

    return h(
      'div',
      { class: 'stack' },
      h('p', { class: 'note note-warn' }, S.orders.notBinding),
      search,
      h('section', { class: 'card' }, listBox),
      h('section', { class: 'card sticky-foot' }, note, h('div', { class: 'pair strong' }, h('span', null, S.orders.total), totalBox), submit),
    );
  },
};
