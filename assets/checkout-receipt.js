// @ts-check
// Post-order confirmation, verified paid invoice receipt, and unpaid retry view
// for /checkout/payment (ADR 017 §2–3, ADR 026).
// Only trusts server-verified order status from the database — never URL query flags.

import { content as C } from './content.js';
import { faDigits, h, ltr, money, quantity } from './dom.js';
import { svg } from './frame.js';

const T = C.checkout;
const CHECK = 'M20 6 9 17l-5-5';
const ALERT = 'M12 9v4m0 4h.01M10.3 3.9 1.8 18.2A2 2 0 0 0 3.5 21h17a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z';

export const PAID_STATUSES = new Set(['paid', 'preparing', 'shipped', 'delivered']);
const PAID_STAGE_NOTE = /** @type {Record<string, string>} */ ({
  paid: 'سفارش شما ثبت قطعی شد و در صف آماده‌سازی و ارسال از حجره‌ی کندوج (بابل) قرار گرفت.',
  preparing: 'سفارش پرداخت‌شده‌ی شما در حال بسته‌بندی و آماده‌سازی در حجره‌ی کندوج است.',
  shipped: 'سفارش پرداخت‌شده‌ی شما تحویل شرکت ارسال شده و در مسیر مقصد است.',
  delivered: 'این سفارش پرداخت‌شده با موفقیت تحویل داده شده است.',
});

const toman = (/** @type {number} */ rials) => `${money(Math.round(rials / 10))} تومان`;

function payableOf(/** @type {any} */ order) {
  return Math.max(0, (order.indicative_total ?? 0) - (order.discount_amount ?? 0)) + (order.shipping_fee ?? 0);
}

function receiptItems(/** @type {any} */ order) {
  if (!Array.isArray(order.items) || !order.items.length) return null;
  return h(
    'ul',
    { class: 'co-receipt-items' },
    order.items.map((/** @type {any} */ item) => {
      const packs = item.pack_unit && item.pack_content_milli && item.quantity_milli % item.pack_content_milli === 0
        ? ` (${faDigits(Math.round(item.quantity_milli / item.pack_content_milli))} ${item.pack_unit})`
        : '';
      return h(
        'li',
        null,
        h('span', null, `${item.product_name} — ${quantity(item.quantity_milli)} ${item.unit}${packs}`),
        h('strong', { class: 'num' }, `${money(Math.round((item.indicative_price * item.quantity_milli) / 1000))} ${T.rial}`),
      );
    }),
  );
}

function receiptMeta(/** @type {any} */ order) {
  const payable = payableOf(order);
  const wayName = order.shipping && Object.hasOwn(T.ways, order.shipping)
    ? T.ways[/** @type {'post' | 'freight'} */ (order.shipping)].name
    : null;
  const cells = [
    order.order_number ? h('div', null, h('small', { class: 'muted' }, 'شماره‌ی سفارش'), h('strong', { class: 'num' }, ltr(faDigits(order.order_number)))) : null,
    order.payment_ref_id ? h('div', null, h('small', { class: 'muted' }, 'کد پیگیری بانکی'), h('strong', { class: 'num' }, ltr(faDigits(order.payment_ref_id)))) : null,
    h('div', null, h('small', { class: 'muted' }, T.payable), h('strong', { class: 'num' }, `${money(payable)} ${T.rial}`), h('small', { class: 'muted num' }, `(${toman(payable)})`)),
    wayName ? h('div', null, h('small', { class: 'muted' }, T.wayTitle), h('strong', null, wayName)) : null,
    order.address_text ? h('div', null, h('small', { class: 'muted' }, T.addressTitle), h('span', null, faDigits(order.address_text))) : null,
  ];
  return h('div', { class: 'co-receipt-meta' }, ...cells.filter(Boolean));
}

function renderPaidReceipt(/** @type {any} */ order, /** @type {string} */ shopHref, /** @type {string} */ ordersHref, /** @type {string} */ shopLabel) {
  const printBtn = h('button', { class: 'btn btn-pill btn-quiet-dark', type: 'button', onclick: () => window.print() }, 'چاپ رسید');
  return h(
    'section',
    { class: 'co-card co-done' },
    h('span', { class: 'co-done-mark' }, svg(CHECK)),
    h('h2', null, 'پرداخت شما با موفقیت انجام شد'),
    h('p', { class: 'muted' }, PAID_STAGE_NOTE[order.status] ?? PAID_STAGE_NOTE.paid),
    receiptMeta(order),
    receiptItems(order),
    h(
      'div',
      { class: 'co-actions' },
      h('a', { class: 'btn btn-pill btn-dark', href: ordersHref }, 'سفارش‌های من و پیگیری ارسال'),
      printBtn,
      h('a', { class: 'btn btn-pill btn-quiet-dark', href: shopHref }, shopLabel),
    ),
  );
}

function makeHoldCountdown(/** @type {string} */ createdAt) {
  const countdown = h('span', { class: 'co-countdown num' }, '');
  const expiresAt = Date.parse(createdAt) + 3600_000;
  const update = () => {
    const left = Math.max(0, expiresAt - Date.now());
    const mins = Math.floor(left / 60_000);
    const secs = Math.floor((left % 60_000) / 1000);
    countdown.textContent = left > 0
      ? `مهلت پرداخت و حفظ تخفیف: ${faDigits(String(mins).padStart(2, '0'))}:${faDigits(String(secs).padStart(2, '0'))}`
      : 'مهلت ۱ ساعته به پایان رسید';
  };
  update();
  const tmr = window.setInterval(update, 1000);
  window.addEventListener('pagehide', () => clearInterval(tmr), { once: true });
  return countdown;
}

/** @param {string} label @param {string} cls @param {() => Promise<void>} run @param {HTMLElement} errBox */
function makeAsyncBtn(label, cls, run, errBox) {
  const btn = /** @type {HTMLButtonElement} */ (h('button', {
    class: cls,
    type: 'button',
    onclick: async () => {
      btn.disabled = true;
      errBox.textContent = '';
      try {
        await run();
      } catch (e) {
        btn.disabled = false;
        errBox.textContent = e instanceof Error ? e.message : T.failed;
      }
    },
  }, label));
  return btn;
}

/** @param {{ order: any, paidFlag: string | null, reason: string | null, ordersHref: string, onPayAgain: (id: string) => Promise<void>, onCancel: (id: string) => Promise<void> }} opts */
function renderAwaitingPayment({ order, paidFlag, reason, ordersHref, onPayAgain, onCancel }) {
  const reasonText =
    reason === 'cancelled'
      ? 'از صفحه‌ی پرداخت انصراف دادید؛ اما سفارش شما هنوز ثبت و رزرو است.'
      : reason === 'failed' || reason === 'gateway_error'
        ? 'تأیید تراکنش از درگاه انجام نشد؛ اگر مبلغی کم شده ظرف ۷۲ ساعت به حساب شما برمی‌گردد.'
        : T.done.pay;
  const errBox = h('p', { class: 'w-error', role: 'alert' });
  const payBtn = makeAsyncBtn('ورود به درگاه و پرداخت سفارش', 'btn btn-pill btn-dark', () => onPayAgain(order.id), errBox);
  const cancelBtn = makeAsyncBtn('لغو سفارش', 'btn btn-pill btn-quiet-dark', () => onCancel(order.id), errBox);
  return h(
    'section',
    { class: 'co-card co-done' },
    h('span', { class: 'co-done-mark is-warn' }, svg(ALERT)),
    h('h2', null, paidFlag === '0' ? 'پرداخت تکمیل نشد' : 'سفارش در انتظار پرداخت است'),
    h('p', { class: 'muted' }, reasonText),
    makeHoldCountdown(order.created_at),
    receiptMeta(order),
    receiptItems(order),
    errBox,
    h('div', { class: 'co-actions' }, payBtn, cancelBtn, h('a', { class: 'btn btn-pill btn-quiet-dark', href: ordersHref }, T.toOrders)),
  );
}

function renderCancelledOrder(/** @type {any} */ order, /** @type {string | null} */ reason, /** @type {string} */ shopHref, /** @type {string} */ ordersHref, /** @type {string} */ shopLabel) {
  return h(
    'section',
    { class: 'co-card co-done' },
    h('span', { class: 'co-done-mark is-bad' }, svg(ALERT)),
    h('h2', null, reason === 'expired' ? 'مهلت پرداخت سفارش تمام شد' : 'سفارش لغو شد'),
    h('p', { class: 'muted' }, 'این سفارش لغو شده است و در صورت استفاده از کد تخفیف یا امتیاز، به حساب شما برگشت داده شد.'),
    receiptMeta(order),
    h('div', { class: 'co-actions' }, h('a', { class: 'btn btn-pill btn-dark', href: shopHref }, shopLabel), h('a', { class: 'btn btn-pill btn-quiet-dark', href: ordersHref }, 'سفارش‌های من')),
  );
}

/**
 * Renders the final order outcome card: verified paid invoice, unpaid retry with
 * 1-hour countdown, or submitted/proforma/waiting_stock confirmation.
 * @param {{
 *   order: any,
 *   paidFlag: string | null,
 *   reason: string | null,
 *   shopHref: string,
 *   shopLabel?: string,
 *   ordersHref: string,
 *   onPayAgain: (orderId: string) => Promise<void>,
 *   onCancel: (orderId: string) => Promise<void>,
 * }} opts
 */
export function renderOrderOutcome(opts) {
  const { order, reason, shopHref, ordersHref, shopLabel = T.toShop } = opts;
  if (PAID_STATUSES.has(order.status)) return renderPaidReceipt(order, shopHref, ordersHref, shopLabel);
  if (order.status === 'awaiting_payment') return renderAwaitingPayment(opts);
  if (order.status === 'cancelled') return renderCancelledOrder(order, reason, shopHref, ordersHref, shopLabel);
  const flowKey = /** @type {'pay' | 'proforma' | 'request' | 'wait'} */ (order.flow ?? 'request');
  return h(
    'section',
    { class: 'co-card co-done' },
    h('span', { class: 'co-done-mark' }, svg(CHECK)),
    h('h2', null, T.doneTitle),
    h('p', { class: 'muted' }, T.done[flowKey] ?? T.done.request),
    receiptMeta(order),
    receiptItems(order),
    h('div', { class: 'co-actions' }, h('a', { class: 'btn btn-pill btn-dark', href: ordersHref }, 'سفارش‌های من'), h('a', { class: 'btn btn-pill btn-quiet-dark', href: shopHref }, shopLabel)),
  );
}
