// @ts-check
// Checkout (ADR 017 §2): the cart the buyer filled on the shop front, the way it
// goes (post or freight), where it goes, and «ثبت نهایی». The order is priced
// again by the server from its own list; the cart's prices only show the sum.
// Payment by gateway comes with the gateway (ADR 017 §6 step 5).

import { h, toast } from '../core/dom.js';
import { faDigits } from '../core/money.js';
import { uuidV7 } from '../core/uuid.js';
import { S } from '../strings.js';
import { amount, card, empty } from './parts.js';

/** @type {import('./parts.js').Screen} */
export const checkout = {
  title: S.checkout.title,
  tab: 'orders',
  back: '#/orders',
  needs: 'orders',
  async render(ctx) {
    // Buying is the site's, in three steps (ADR 026 §1); this screen stays for the
    // demo, which runs without the site.
    if (!ctx.demo) {
      location.assign(`/checkout/cart?from=${ctx.store.shopOrigin}`);
      return h('div', { class: 'stack' });
    }
    const lines = ctx.store.cart();
    const shopUrl = ctx.shop?.products ?? '/#catalogue';
    if (lines.length === 0) {
      return h('div', { class: 'stack' }, empty(S.checkout.empty, h('a', { class: 'btn btn-primary', href: shopUrl }, S.checkout.toShop)));
    }
    const orderId = uuidV7();
    const total = lines.reduce((sum, l) => sum + Math.round(l.price * l.per * l.n), 0);
    let way = /** @type {'post' | 'freight'} */ ('post');
    const ways = /** @type {const} */ (['post', 'freight']).map((name) =>
      h(
        'label',
        { class: 'choice' },
        h('input', { type: 'radio', name: 'way', value: name, checked: name === way, onchange: () => (way = name) }),
        h('span', null, h('strong', null, S.checkout.ways[name]), h('small', null, S.checkout.waysNote[name])),
      ),
    );
    const note = /** @type {HTMLTextAreaElement} */ (h('textarea', { class: 'input', rows: '2', maxlength: '400', placeholder: S.checkout.notePlaceholder }));
    const submit = h('button', { class: 'btn btn-primary', type: 'submit' }, S.checkout.place);
    const shop = ctx.me.shop;
    return h(
      'form',
      {
        class: 'stack',
        onsubmit: async (/** @type {Event} */ event) => {
          event.preventDefault();
          submit.setAttribute('disabled', '');
          try {
            await ctx.api.createOrder({
              id: orderId,
              note: [`${S.checkout.wayLabel}: ${S.checkout.ways[way]}`, note.value.trim()].filter(Boolean).join(' — '),
              // A bag is `per` units: the server counts in thousandths of the unit.
              items: lines.map((l) => ({ product_id: l.id, quantity_milli: Math.round(l.per * l.n * 1000) })),
            });
            ctx.store.clearCart();
            toast(S.checkout.placed);
            ctx.go('#/orders');
          } catch (failure) {
            submit.removeAttribute('disabled');
            toast(/** @type {any} */ (failure).messageFa ?? S.app.failed);
          }
        },
      },
      card(
        S.checkout.items,
        h(
          'div',
          { class: 'list' },
          lines.map((l) =>
            h(
              'div',
              { class: 'row' },
              h('div', { class: 'row-main' }, h('strong', null, l.name), h('small', null, `${faDigits(l.n)} × ${l.pack ?? l.unit}`)),
              amount(ctx, Math.round(l.price * l.per * l.n)),
            ),
          ),
        ),
        h('div', { class: 'pair total' }, h('span', null, S.checkout.sum), amount(ctx, total)),
        h('a', { class: 'link', href: shopUrl }, S.checkout.edit),
      ),
      card(S.checkout.wayTitle, h('div', { class: 'choices' }, ways)),
      card(
        S.checkout.to,
        h('p', null, shop.owner_name || shop.name),
        h('p', null, shop.address || S.checkout.noAddress),
        h('a', { class: 'link', href: '#/profile' }, S.checkout.changeAddress),
      ),
      card(S.checkout.note, note),
      h('p', { class: 'note note-warn' }, S.checkout.payLater),
      submit,
    );
  },
};
