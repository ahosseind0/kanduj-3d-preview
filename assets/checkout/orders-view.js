// @ts-check
// Static-preview orders history & fulfillment progression simulator (?step=orders).

import { faDigits, h, money } from '../dom.js';
import { IS_STATIC, T, call, failure, originKind, shopBackLabel, shopHref } from './env.js';
import { account, previewAccountBar } from './auth-step.js';

const STATUS_FA = /** @type {Record<string, string>} */ ({
  awaiting_payment: 'در انتظار پرداخت',
  paid: 'پرداخت‌شده',
  submitted: 'در انتظار بررسی',
  preparing: 'در حال آماده‌سازی',
  shipped: 'ارسال‌شده',
  delivered: 'تحویل‌شده',
  cancelled: 'لغوشده',
});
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

function renderOrderCard(/** @type {any} */ o, /** @type {() => void} */ onReload) {
  const pay = Math.max(0, (o.indicative_total ?? 0) - (o.discount_amount ?? 0)) + (o.shipping_fee ?? 0);
  const rank = TRACK_STEPS.findIndex((s) => s.key === o.status);
  const trackBar = rank >= 0
    ? h('ol', { class: 'co-track' }, TRACK_STEPS.map((s, idx) => h('li', { class: idx < rank || o.status === 'delivered' ? 'is-done' : idx === rank ? 'is-now' : '' }, `${idx <= rank ? '✓ ' : ''}${s.label}`)))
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
        ? h('a', { class: 'btn btn-pill btn-dark btn-small', href: `./index.html?step=payment&order=${encodeURIComponent(o.id)}&from=${originKind()}` }, 'ورود به درگاه و پرداخت سفارش')
        : h('a', { class: 'btn btn-pill btn-quiet-dark btn-small', href: `./index.html?step=payment&order=${encodeURIComponent(o.id)}&paid=${o.status === 'cancelled' ? '0' : '1'}&from=${originKind()}` }, 'مشاهده‌ی رسید سفارش'),
      nextLabel
        ? h('button', {
            class: 'btn btn-pill btn-dark btn-small',
            type: 'button',
            onclick: async () => {
              await call(`/customer/orders/${encodeURIComponent(o.id)}/advance`, {});
              onReload();
            },
          }, nextLabel)
        : null,
    ),
  );
}

export async function ordersView(/** @type {HTMLElement} */ main, /** @type {HTMLElement} */ side) {
  side.replaceChildren();
  document.body.classList.add('is-done');
  const me = await account(main, () => ordersView(main, side));
  if (!me) return;
  try {
    const res = await call('/customer/orders');
    const list = res?.items ?? [];
    if (!list.length) {
      main.replaceChildren(h('section', { class: 'co-card co-done' }, h('h2', null, 'هنوز سفارشی ثبت نکرده‌اید'), h('a', { class: 'btn btn-pill btn-dark', href: shopHref() }, shopBackLabel())));
      return;
    }
    main.replaceChildren(previewAccountBar(me) ?? '', h('h1', { class: 'co-title' }, 'سفارش‌های ثبت‌شده‌ی شما'), ...list.map((/** @type {any} */ o) => renderOrderCard(o, () => ordersView(main, side))));
  } catch (e) {
    main.replaceChildren(h('p', { class: 'co-notice' }, failure(e).message));
  }
}
