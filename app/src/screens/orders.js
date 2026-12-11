// @ts-check
// My orders (D8): the one thing a customer may write. An order is a request, not
// a sale — it moves no balance, and its prices bind nobody (D8.6).

import { confirmDialog, h, toast } from '../core/dom.js';
import { ApiError } from '../api/errors.js';
import { faDigits } from '../core/money.js';
import { formatQuantity } from '../core/quantity.js';
import { S } from '../strings.js';
import { amount, card, dateOf, empty, ltr, quantityLabel } from './parts.js';

const STATUS_TONE = /** @type {Record<string, string>} */ ({
  submitted: 'chip-info',
  awaiting_payment: 'chip-info',
  waiting_stock: 'chip-muted',
  approved: 'chip-good',
  paid: 'chip-good',
  preparing: 'chip-info',
  shipped: 'chip-info',
  delivered: 'chip-good',
  rejected: 'chip-bad',
  cancelled: 'chip-muted',
});

function statusChip(/** @type {string} */ status) {
  const labels = /** @type {Record<string, string>} */ (S.orders.status);
  return h('span', { class: `chip ${STATUS_TONE[status] ?? 'chip-muted'}` }, Object.hasOwn(labels, status) ? labels[status] : labels.unknown);
}

/** An order the buyer may still call off: nobody has acted on it (D8.3, ADR 026 §2). */
const OPEN = ['submitted', 'awaiting_payment', 'waiting_stock'];

/** @param {Record<string, string>} words @param {string | null} key */
const wordOf = (words, key) => (key && Object.hasOwn(words, key) ? words[key] : null);

/** @type {import('./parts.js').Screen} */
export const orders = {
  title: S.orders.title,
  tab: 'orders',
  needs: 'orders',
  async render(ctx) {
    const { items } = await ctx.api.orders();
    const create = h('a', { class: 'btn btn-primary', href: ctx.shop?.products ?? '/#catalogue' }, S.orders.create);
    if (items.length === 0) return empty(S.orders.empty, create);

    /** @param {string} orderId */
    async function cancel(orderId) {
      if (!(await confirmDialog(S.orders.cancelConfirm, { yes: S.orders.cancel, no: S.app.cancel }))) return;
      try {
        await ctx.api.cancelOrder(orderId);
        toast(S.orders.cancelled);
      } catch (failure) {
        toast(failure instanceof ApiError && failure.messageFa ? failure.messageFa : S.app.failed);
      }
      ctx.reload();
    }

    /** @param {string} orderId */
    async function pay(orderId) {
      try {
        const res = await ctx.api.payOrder(orderId);
        if (res?.gateway_url) location.assign(res.gateway_url);
      } catch (failure) {
        toast(failure instanceof ApiError && failure.messageFa ? failure.messageFa : S.app.failed);
      }
    }

    return h(
      'div',
      { class: 'stack' },
      h(
        'div',
        { class: 'row-actions' },
        // D14.1: the usual order, one tap away.
        h(
          'button',
          {
            class: 'btn btn-quiet',
            type: 'button',
            // The last order back in the shop's cart with current catalogue prices/availability, then straight to checkout.
            onclick: async () => {
              const cat = await ctx.api.catalogue().catch(() => null);
              const byId = new Map((cat?.items ?? []).map((p) => [p.id, p]));
              let dropped = 0;
              const nextLines = [];
              for (const item of items[0].items) {
                const prod = byId.get(item.product_id);
                if (cat && (!prod || prod.availability === 'unavailable')) {
                  dropped += 1;
                  continue;
                }
                const stepMilli = prod && prod.quantity_step_milli > 0 ? prod.quantity_step_milli : null;
                const packUnit = prod ? prod.pack_unit : item.pack_unit;
                const packContent = prod ? prod.pack_content_milli : item.pack_content_milli;
                const packOk = Boolean(
                  packUnit &&
                    packContent &&
                    (!stepMilli || packContent % stepMilli === 0) &&
                    item.quantity_milli % packContent === 0,
                );
                let per;
                /** @type {string | null} */
                let pack;
                let n;
                if (packOk && packContent) {
                  per = packContent / 1000;
                  pack = `${packUnit} ${S.orders.packOf(formatQuantity(packContent), item.unit)}`;
                  n = Math.max(1, Math.round(item.quantity_milli / packContent));
                } else if (stepMilli) {
                  per = stepMilli / 1000;
                  pack = stepMilli === 1000 ? null : `${formatQuantity(stepMilli)} ${item.unit}`;
                  n = Math.max(1, Math.round(item.quantity_milli / stepMilli));
                } else if (item.quantity_milli % 1000 === 0) {
                  per = 1;
                  pack = null;
                  n = Math.max(1, Math.round(item.quantity_milli / 1000));
                } else {
                  per = item.quantity_milli / 1000;
                  pack = `${formatQuantity(item.quantity_milli)} ${item.unit}`;
                  n = 1;
                }
                nextLines.push({
                  id: item.product_id,
                  name: prod ? prod.name : item.product_name,
                  price: prod && typeof prod.list_price === 'number' ? prod.list_price : item.indicative_price,
                  unit: prod ? prod.unit : item.unit,
                  pack,
                  per,
                  n,
                });
              }
              if (nextLines.length === 0) {
                toast(S.orders.repeatNoneLeft);
                return;
              }
              if (dropped > 0) toast(S.orders.repeatSomeGone);
              ctx.store.fillCart(nextLines);
              ctx.go('#/checkout');
            },
          },
          S.orders.repeat,
        ),
        create,
      ),
      items.map((order) => {
        const discount = order.discount_amount ?? 0;
        const shipping = order.shipping_fee;
        const payable = Math.max(0, order.indicative_total - discount) + (shipping ?? 0);
        return card(
          null,
          h(
            'div',
            { class: 'pair strong' },
            h('span', null, order.order_number ? [S.orders.number, ' ', ltr(order.order_number)] : S.orders.title, ' ', statusChip(order.status)),
            h('small', null, dateOf(order.created_at)),
          ),
          h('ul', { class: 'lines' }, order.items.map((item) => h('li', null, h('span', null, item.product_name), h('small', null, quantityLabel(item))))),
          order.note ? h('p', { class: 'remark' }, order.note) : null,
          order.address_text
            ? h('small', null, `${S.orders.sentTo}${order.shipping ? ` (${wordOf(S.orders.ways, order.shipping) ?? order.shipping})` : ''}: ${faDigits(order.address_text)}`)
            : null,
          wordOf(S.orders.flows, order.flow) && order.flow !== 'request' ? h('small', null, wordOf(S.orders.flows, order.flow)) : null,
          h('div', { class: 'pair' }, h('span', null, S.orders.total), amount(ctx, order.indicative_total)),
          discount > 0
            ? h('div', { class: 'pair' }, h('span', null, `${S.orders.discount}${order.discount_code ? ` (${order.discount_code})` : ''}`), amount(ctx, discount, 'credit'))
            : null,
          shipping !== null
            ? h('div', { class: 'pair' }, h('span', null, S.orders.shippingFee), shipping === 0 ? h('span', null, S.orders.shippingFree) : amount(ctx, shipping))
            : null,
          discount > 0 || shipping !== null ? h('div', { class: 'pair strong' }, h('span', null, S.orders.payable), amount(ctx, payable)) : null,
          order.payment_ref_id ? h('div', { class: 'pair' }, h('span', null, S.orders.paymentRef), ltr(faDigits(order.payment_ref_id))) : null,
          order.resulting_transaction_id
            ? h('a', { class: 'link', href: `#/doc/${encodeURIComponent(order.resulting_transaction_id)}` }, S.orders.invoice)
            : null,
          // D8.3: a customer takes an order back only while nobody has acted on it;
          // awaiting_payment orders can also resume gateway payment inside the 1-hour hold.
          OPEN.includes(order.status)
            ? h(
                'div',
                { class: 'row-actions' },
                order.status === 'awaiting_payment' && !ctx.demo
                  ? h('button', { class: 'btn btn-primary', type: 'button', onclick: () => pay(order.id) }, S.orders.payNow)
                  : null,
                h('button', { class: 'btn btn-quiet btn-danger-text', type: 'button', onclick: () => cancel(order.id) }, S.orders.cancel),
              )
            : null,
        );
      }),
    );
  },
};
