// @ts-check
// Thin entry orchestrator for the 3-step checkout flow (ADR 026):
// Cart (/checkout/cart) -> Shipping (/checkout/shipping) -> Payment (/checkout/payment).

import { content as C } from './content.js';
import { h } from './dom.js';
import { footer } from './frame.js';
import { onCartChange } from './cart.js';
import { IS_STATIC, PATHS, T, crestSrc, homeHref, isOrdersView, loadCheckoutConfig, shopBackLabel, shopHref, step } from './checkout/env.js';
import { head, stepsBar } from './checkout/chrome.js';
import { cartStep } from './checkout/cart-step.js';
import { shippingStep } from './checkout/shipping-step.js';
import { paymentStep } from './checkout/payment-step.js';
import { ordersView } from './checkout/orders-view.js';

const root = /** @type {HTMLElement} */ (document.getElementById('site'));
document.body.classList.add('front', 'is-reading', 'checkout-page');

async function draw() {
  const main = h('div', { class: 'co-main' }, h('div', { class: 'skeleton' }));
  const side = h('aside', { class: 'co-side', 'aria-label': T.cartTotal });
  const backLabel = shopBackLabel();
  const headerNode = isOrdersView
    ? h('header', { class: 'co-head' }, h('div', { class: 'wrap co-head-row' }, h('a', { class: 'brand', href: homeHref() }, h('img', { src: crestSrc(), alt: C.brand }), C.brand), h('a', { class: 'co-back', href: shopHref() }, `→ ${backLabel}`)))
    : head();

  root.replaceChildren(
    headerNode,
    h(
      'main',
      { class: 'wrap checkout' },
      h('a', { class: 'back-link co-step-back', href: isOrdersView || step === 0 ? shopHref() : PATHS[step - 1] }, `→ ${isOrdersView || step === 0 ? backLabel : T.backTo[step]}`),
      isOrdersView ? '' : stepsBar(),
      h('div', { class: 'co-grid' }, main, side),
    ),
    ...(step === 0 && !isOrdersView && !IS_STATIC ? [footer()] : []),
  );
  document.title = `${isOrdersView ? 'سفارش‌های من' : T.steps[step]} — ${C.brand}`;

  if (isOrdersView) {
    ordersView(main, side);
    return;
  }
  await loadCheckoutConfig();
  const run = [cartStep, shippingStep, paymentStep][step];
  run(main, side);
  if (step === 0) {
    /** @type {number | undefined} */
    let timer;
    onCartChange(() => {
      clearTimeout(timer);
      timer = window.setTimeout(() => cartStep(main, side), 600);
    });
  }
}

draw();
