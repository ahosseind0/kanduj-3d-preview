// @ts-check
// A personal buyer's details (ADR 017 §1): asked once, right after signing up,
// before anything else; changeable here later. A shop's details are the
// seller's (D14.4) — this screen is not offered to a shop.

import { h, toast } from '../core/dom.js';
import { S } from '../strings.js';

/** @type {import('./parts.js').Screen} */
export const profile = {
  title: S.profile.title,
  tab: 'more',
  back: '#/addresses',
  async render(ctx) {
    const shop = ctx.me.shop;
    // `address` comes back as «city، street»; split only on the first separator so commas in the street survive.
    const rawAddress = shop.address ?? '';
    const sep = rawAddress.indexOf('، ');
    const cityWas = sep >= 0 ? rawAddress.slice(0, sep) : '';
    const streetWas = sep >= 0 ? rawAddress.slice(sep + 2) : rawAddress;
    const field = (/** @type {string} */ label, /** @type {Record<string, any>} */ attrs) => {
      const input = /** @type {HTMLInputElement} */ (h(attrs.rows ? 'textarea' : 'input', { class: 'input', ...attrs }));
      return { input, node: h('label', { class: 'field' }, h('span', null, label), input) };
    };
    const name = field(`${S.profile.fullName} *`, { maxlength: '80', autocomplete: 'name', value: shop.owner_name ?? '' });
    const city = field(`${S.profile.city} *`, { maxlength: '60', autocomplete: 'address-level2', value: cityWas });
    const address = field(`${S.profile.address} *`, { maxlength: '300', autocomplete: 'street-address', rows: '2', value: streetWas });
    const shopName = field(S.profile.shopName, { maxlength: '80', autocomplete: 'organization', value: shop.name && shop.name !== shop.owner_name ? shop.name : '' });
    const error = h('p', { class: 'field-error', role: 'alert' });
    const first = !ctx.me.profile_complete;
    return h(
      'form',
      {
        class: 'card stack',
        onsubmit: async (/** @type {Event} */ event) => {
          event.preventDefault();
          error.textContent = '';
          try {
            await ctx.api.saveProfile({ full_name: name.input.value, city: city.input.value, address: address.input.value, shop_name: shopName.input.value });
            toast(S.profile.saved);
            // Someone who came to check out goes back to it.
            ctx.go(ctx.store.cart().length ? '#/checkout' : '#/home');
          } catch (failure) {
            error.textContent = /** @type {any} */ (failure).messageFa ?? S.app.failed;
          }
        },
      },
      h('h2', null, first ? S.profile.welcome : S.profile.title),
      h('p', null, first ? S.profile.intro : S.profile.change),
      name.node,
      city.node,
      address.node,
      shopName.node,
      error,
      first ? null : h('p', { class: 'muted' }, S.profile.addressesNote, ' ', h('a', { class: 'link', href: '#/addresses' }, S.profile.manageAddresses)),
      h('button', { class: 'btn btn-primary', type: 'submit' }, S.profile.save),
    );
  },
};
