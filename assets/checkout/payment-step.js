// @ts-check
// Step 3 of checkout (/checkout/payment): gateway launch, discount code, invoice note, and callback receipt.

import { h } from '../dom.js';
import { svg } from '../frame.js';
import { clearCart } from '../cart.js';
import { PAID_STATUSES, renderOrderOutcome } from '../checkout-receipt.js';
import { ICONS, PATHS, STATE_KEY, T, call, checkoutState, choice, failure, keep, milliOf, newId, ordersHref, shopBackLabel, shopHref } from './env.js';
import { goneNotes, priced, summary } from './chrome.js';
import { account, signIn } from './auth-step.js';

async function launchGateway(/** @type {string} */ orderId) {
  const pay = await call(`/customer/orders/${encodeURIComponent(orderId)}/pay`, {});
  if (pay?.gateway_url) {
    location.assign(pay.gateway_url);
    return;
  }
  throw new Error(T.failed);
}

/** @param {HTMLElement} main @param {HTMLElement} side @param {any} order @param {string | null} paid @param {string | null} why */
function showOutcome(main, side, order, paid, why) {
  side.replaceChildren();
  document.body.classList.add('is-done');
  if (PAID_STATUSES.has(order.status)) {
    document.body.classList.add('is-paid-done');
    const lastDot = document.querySelector('.co-steps li:last-child .co-dot');
    if (lastDot) lastDot.replaceChildren(svg(ICONS.CHECK));
  }
  main.replaceChildren(
    renderOrderOutcome({
      order,
      paidFlag: paid,
      reason: why,
      shopHref: shopHref(),
      shopLabel: shopBackLabel(),
      ordersHref: ordersHref(),
      onPayAgain: launchGateway,
      onCancel: async (orderId) => {
        const cancelled = await call(`/customer/orders/${encodeURIComponent(orderId)}/cancel`, {});
        showOutcome(main, side, cancelled, '0', 'cancelled');
      },
    }),
  );
}

/** @param {HTMLElement} main @param {HTMLElement} side @param {string} orderId @param {string | null} paidFlag @param {string | null} reason @param {() => void} again */
async function renderExistingOrder(main, side, orderId, paidFlag, reason, again) {
  const me = await account(main, again);
  if (!me) return;
  try {
    const existingOrder = await call(`/customer/orders/${encodeURIComponent(orderId)}`);
    if (PAID_STATUSES.has(existingOrder.status)) clearCart();
    showOutcome(main, side, existingOrder, paidFlag, reason);
  } catch (e) {
    side.replaceChildren();
    main.replaceChildren(
      h(
        'section',
        { class: 'co-card co-done' },
        h('h2', null, 'سفارش پیدا نشد'),
        h('p', { class: 'muted' }, failure(e).message),
        h('div', { class: 'co-actions' }, h('a', { class: 'btn btn-pill btn-dark', href: ordersHref() }, 'سفارش‌های من'), h('a', { class: 'btn btn-pill btn-quiet-dark', href: shopHref() }, shopBackLabel())),
      ),
    );
  }
}

/** @param {'pay' | 'proforma' | 'request' | 'short'} path @param {'request' | 'wait' | null} whenShort @param {(w: 'request' | 'wait') => void} onPickShort */
function buildPayBox(path, whenShort, onPickShort) {
  const payBox = h('section', { class: 'co-card' });
  const option = (/** @type {'request' | 'wait'} */ name, /** @type {{ name: string, note: string }} */ words) =>
    h(
      'button',
      { class: `co-choice co-choice-pick${whenShort === name ? ' is-on' : ''}`, type: 'button', role: 'radio', 'aria-checked': String(whenShort === name), onclick: () => onPickShort(name) },
      h('span', { class: 'co-radio', 'aria-hidden': 'true' }),
      h('span', { class: 'co-choice-text' }, h('strong', null, words.name), h('small', { class: 'muted' }, words.note)),
    );
  if (path === 'pay') {
    const cfg = checkoutState.payConfig;
    const badge = cfg.provider === 'zarinpal' && !cfg.sandbox ? 'درگاه رسمی زرین‌پال (شاپرک)' : cfg.provider === 'zarinpal' ? 'زرین‌پال آزمایشی (سندباکس)' : 'درگاه آزمایشی شاپرک (سندباکس)';
    const desc = cfg.provider === 'zarinpal' && !cfg.sandbox ? T.gatewayLive : T.gatewaySoon;
    payBox.replaceChildren(
      h('h2', { class: 'co-title' }, T.payTitle),
      h('div', { class: 'co-choice is-on' }, h('span', { class: 'co-radio', 'aria-hidden': 'true' }), h('span', { class: 'co-choice-text' }, h('strong', null, T.gateway, h('span', { class: 'co-gateway-badge' }, badge)), h('small', { class: 'muted' }, 'تأیید آنی و صدور رسید رسمی بانکی در کندوج'))),
      h('p', { class: 'co-notice' }, desc),
    );
  } else if (path === 'short') {
    payBox.replaceChildren(h('h2', { class: 'co-title' }, T.shortTitle), h('div', { class: 'co-choices', role: 'radiogroup', 'aria-label': T.shortTitle }, option('request', T.shortRequest), option('wait', T.shortWait)));
  } else if (path === 'request') {
    payBox.replaceChildren(h('h2', { class: 'co-title' }, T.requestTitle), h('p', { class: 'muted' }, T.requestNote));
  } else {
    payBox.replaceChildren(h('h2', { class: 'co-title' }, T.proformaTitle), h('p', { class: 'muted' }, T.proformaNote));
  }
  return payBox;
}

function createDiscountCard(/** @type {any} */ quote, /** @type {import('./env.js').Choice} */ picked, /** @type {(d: { code: string, off: number } | null) => void} */ onChange) {
  const allFestival = quote?.discountable_total === 0;
  const mixedFestival = typeof quote?.discountable_total === 'number' && quote.discountable_total > 0 && quote.discountable_total < quote.total;
  if (allFestival && picked.discount) keep({ discount: undefined });
  /** @type {{ code: string, off: number } | null} */
  let discount = null;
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
    onChange(discount);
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
        ? h('p', { class: 'w-ok' }, T.applied(discount.code), ' ', h('button', { class: 'co-edit', type: 'button', onclick: () => { discount = null; keep({ discount: undefined }); drawCode(); onChange(null); } }, T.removeCode))
        : h('div', { class: 'co-code-row' }, codeInput, h('button', { class: 'btn btn-pill btn-dark btn-small', type: 'button', onclick: () => apply(codeInput.value.trim()) }, T.apply)),
      ...(mixedFestival ? [h('small', { class: 'muted' }, T.discountNonFestivalOnly)] : []),
      codeNote,
    );
  }

  const toggle = /** @type {HTMLInputElement} */ (h('input', {
    type: 'checkbox',
    class: 'co-switch',
    role: 'switch',
    disabled: allFestival,
    onchange: () => {
      codeBox.hidden = !toggle.checked;
      if (!toggle.checked && discount) { discount = null; keep({ discount: undefined }); onChange(null); }
      drawCode();
    },
  }));
  drawCode();
  const card = h('section', { class: 'co-card' }, h('label', { class: 'co-switch-row' }, toggle, h('span', null, T.discountSwitch)), codeBox);
  const restore = async () => {
    if (!allFestival && picked.discount) {
      toggle.checked = true;
      codeBox.hidden = false;
      await apply(picked.discount, true);
    }
  };
  return { card, restore };
}

export async function paymentStep(/** @type {HTMLElement} */ main, /** @type {HTMLElement} */ side) {
  const qs = new URLSearchParams(location.search);
  const queryOrderId = qs.get('order');
  const paidFlag = qs.get('paid');
  const reason = qs.get('reason');
  const again = () => paymentStep(main, side);
  if (queryOrderId) {
    await renderExistingOrder(main, side, queryOrderId, paidFlag, reason, again);
    return;
  }

  const { lines, quote, gone } = await priced();
  if (!lines.length) { location.replace(PATHS[0]); return; }
  const me = await account(main, again);
  if (!me) return;
  const picked = choice();
  /** @type {any[]} */
  let addresses = [];
  try { addresses = (await call('/customer/addresses')).items; } catch {}
  const address = addresses.find((a) => a.id === picked.address_id);
  if (!address || !picked.shipping || !address.has_pin) { location.replace(PATHS[1]); return; }

  const wholesale = me.customer_class === 'special';
  /** @type {'pay' | 'proforma' | 'request' | 'short'} */
  const path = me.account_kind === 'shop' ? 'request' : wholesale ? 'proforma' : quote?.items.some((/** @type {any} */ i) => i.state === 'short') ? 'short' : 'pay';
  /** @type {'request' | 'wait' | null} */
  let whenShort = null;
  /** @type {{ code: string, off: number } | null} */
  let discount = null;
  let busy = false;
  const err = h('p', { class: 'w-error', role: 'alert' });
  const note = /** @type {HTMLTextAreaElement} */ (h('textarea', { class: 'w-input', rows: '3', maxlength: '500', placeholder: T.notePlaceholder, 'aria-label': T.noteTitle }));
  const recap = h('section', { class: 'co-card co-recap' }, h('div', null, h('strong', null, `${T.ways[picked.shipping].name} — ${address.title}`), h('small', { class: 'muted' }, `${address.recipient}، ${address.city}، ${address.line}`)), h('a', { class: 'co-edit', href: PATHS[1] }, T.change));

  let payBox = h('section', { class: 'co-card' });
  const redrawPayBox = () => {
    const next = buildPayBox(path, whenShort, (w) => { whenShort = w; redrawPayBox(); drawSide(); });
    payBox.replaceWith(next);
    payBox = next;
  };
  const disc = createDiscountCard(quote, picked, (d) => { discount = d; drawSide(); });

  async function place() {
    if (busy) return;
    busy = true;
    err.textContent = '';
    drawSide();
    const id = choice().order_id ?? newId();
    keep({ order_id: id });
    try {
      const order = await call('/customer/orders', {
        id, note: note.value.trim() || null,
        items: lines.map((line) => ({ product_id: line.id, quantity_milli: milliOf(line) })),
        shipping: picked.shipping, address_id: address.id,
        ...(discount ? { discount_code: discount.code } : {}),
        ...(path === 'short' && whenShort ? { when_short: whenShort } : {}),
      });
      clearCart();
      try { sessionStorage.removeItem(STATE_KEY); sessionStorage.removeItem('vs-quote'); } catch {}
      if (order.status === 'awaiting_payment') {
        try { await launchGateway(order.id); return; } catch (gwErr) {
          showOutcome(main, side, order, '0', 'gateway_error');
          main.prepend(h('p', { class: 'co-notice', role: 'alert' }, failure(gwErr).message));
          return;
        }
      }
      showOutcome(main, side, order, PAID_STATUSES.has(order.status) ? '1' : null, null);
    } catch (e) {
      busy = false;
      const f = failure(e);
      if (f.status === 401) { main.replaceChildren(signIn(again)); return; }
      if (f.code === 'stock_short' || f.code === 'product_unavailable') {
        try { sessionStorage.removeItem('vs-quote'); } catch {}
        await paymentStep(main, side);
        main.prepend(h('p', { class: 'co-notice', role: 'status' }, f.message));
        return;
      }
      if (f.code === 'pin_needed') { location.assign(PATHS[1]); return; }
      err.textContent = f.message;
      drawSide();
    }
  }

  function drawSide() {
    const label = path === 'short' ? (whenShort ? T.place[whenShort] : T.pickShort) : T.place[path];
    side.replaceChildren(summary({
      lines, quote, discount: discount?.off ?? 0,
      button: { label, busy, onclick: () => (path === 'short' && !whenShort ? payBox.scrollIntoView({ behavior: 'smooth', block: 'start' }) : place()) },
      notes: [err, T.notPaidYet],
    }));
  }

  main.replaceChildren(...goneNotes(gone), recap, payBox, disc.card, h('section', { class: 'co-card' }, h('h2', { class: 'co-title' }, T.noteTitle), note, h('small', { class: 'muted' }, T.noteKept)));
  redrawPayBox();
  drawSide();
  await disc.restore();
}
