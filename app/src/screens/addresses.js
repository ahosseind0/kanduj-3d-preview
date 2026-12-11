// @ts-check
// A buyer's addresses and details (ADR 026 §6, the owner 2026-10-23): several
// addresses, one the default, each with an optional pin taken from the phone's
// location, as the owner's app takes a shop's. The pin is written here and never
// shown back — the server answers only whether there is one (§4). A shop's own
// details are the seller's (D14.4) and are shown, not edited.

import { confirmDialog, h, toast } from '../core/dom.js';
import { ApiError } from '../api/errors.js';
import { faDigits } from '../core/money.js';
import { S } from '../strings.js';
import { card, empty, ltr, pair } from './parts.js';

const A = S.addresses;

/** Persian and Arabic digits typed into a field, read as Latin ones. */
const latin = (/** @type {string} */ text) =>
  text.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

const said = (/** @type {unknown} */ failure) => (failure instanceof ApiError && failure.messageFa ? failure.messageFa : S.app.failed);

/** @type {import('./parts.js').Screen} */
export const addresses = {
  title: A.title,
  tab: 'more',
  back: '#/more',
  async render(ctx) {
    const shop = ctx.me.shop;
    const personal = ctx.me.account_kind === 'personal';
    const listBox = h('div', { class: 'stack' });

    /** @param {Awaited<ReturnType<typeof ctx.api.addresses>>['items']} items */
    function draw(items) {
      listBox.replaceChildren(
        items.length === 0
          ? empty(A.empty)
          : h(
              'div',
              { class: 'list' },
              items.map((a) =>
                h(
                  'div',
                  { class: 'row address-row' },
                  h(
                    'div',
                    { class: 'row-main' },
                    h('strong', null, a.title, ' ', a.is_default ? h('span', { class: 'chip chip-good' }, A.isDefault) : null),
                    h('span', null, a.recipient, '، ', ltr(a.phone)),
                    h('small', null, `${a.city}، ${a.line}`),
                    a.postal_code ? h('small', null, ltr(a.postal_code)) : null,
                    h('small', { class: a.has_pin ? 'pin-yes' : '' }, a.has_pin ? A.pinSaved : A.noPin),
                  ),
                  h(
                    'div',
                    { class: 'row-actions' },
                    a.is_default
                      ? null
                      : h('button', { class: 'btn btn-quiet btn-small', type: 'button', onclick: () => act(() => ctx.api.defaultAddress(a.id)) }, A.makeDefault),
                    h('a', { class: 'btn btn-quiet btn-small', href: `#/addresses/${encodeURIComponent(a.id)}` }, A.edit),
                    h(
                      'button',
                      {
                        class: 'btn btn-quiet btn-small btn-danger-text',
                        type: 'button',
                        onclick: async () => {
                          if (await confirmDialog(A.removeConfirm, { yes: A.remove, no: S.app.cancel })) {
                            await act(() => ctx.api.deleteAddress(a.id));
                            toast(A.removed);
                          }
                        },
                      },
                      A.remove,
                    ),
                  ),
                ),
              ),
            ),
        h('a', { class: 'btn btn-primary', href: '#/addresses/new' }, `+ ${A.add}`),
      );
    }

    /** @param {() => Promise<{ items: any[] }>} change */
    async function act(change) {
      try {
        draw((await change()).items);
      } catch (failure) {
        toast(said(failure));
      }
    }

    draw((await ctx.api.addresses()).items);
    return h(
      'div',
      { class: 'stack' },
      personal
        ? card(
            A.details,
            shop.owner_name ? pair(S.profile.fullName, shop.owner_name) : h('p', null, A.noDetails),
            shop.phone ? pair(S.more.phone, ltr(shop.phone)) : null,
            shop.address ? pair(S.profile.address, shop.address) : null,
            h('a', { class: 'link', href: '#/profile' }, A.editDetails),
          )
        : card(
            S.more.profile,
            pair(S.more.shopName, shop.name),
            pair(S.more.code, ltr(shop.code)),
            shop.owner_name ? pair(S.more.owner, shop.owner_name) : null,
            shop.phone ? pair(S.more.phone, ltr(shop.phone)) : null,
            shop.address ? pair(S.more.address, shop.address) : null,
            shop.salesperson_name ? pair(S.more.salesperson, shop.salesperson_name) : null,
            h('small', null, S.more.profileNote),
          ),
      card(A.list, listBox),
    );
  },
};

/** @type {import('./parts.js').Screen} */
export const addressEdit = {
  title: A.list,
  tab: 'more',
  back: '#/addresses',
  async render(ctx, { id }) {
    const existing = id && id !== 'new' ? (await ctx.api.addresses()).items.find((a) => a.id === id) ?? null : null;
    if (id && id !== 'new' && !existing) return empty(S.app.failed, h('a', { class: 'btn btn-primary', href: '#/addresses' }, A.title));
    const shop = ctx.me.shop;
    const field = (/** @type {string} */ label, /** @type {string} */ value, /** @type {Record<string, string>} */ attrs = {}) => {
      const input = /** @type {HTMLInputElement} */ (h(attrs.rows ? 'textarea' : 'input', { class: 'input', ...attrs }));
      input.value = value;
      return { input, node: h('label', { class: 'field' }, h('span', null, label), input) };
    };
    const title = field(`${A.name} *`, existing?.title ?? '', { maxlength: '40', placeholder: A.titlePlaceholder });
    const recipient = field(`${A.recipient} *`, existing?.recipient ?? shop.owner_name ?? '', { maxlength: '80', autocomplete: 'name' });
    const phone = field(`${A.phone} *`, existing?.phone ?? shop.phone ?? '', { maxlength: '11', dir: 'ltr', inputmode: 'numeric', autocomplete: 'tel' });
    const city = field(`${A.city} *`, existing?.city ?? '', { maxlength: '60', autocomplete: 'address-level2' });
    const line = field(`${A.line} *`, existing?.line ?? '', { maxlength: '300', rows: '2', placeholder: A.linePlaceholder, autocomplete: 'street-address' });
    const postal = field(`${A.postalCode} *`, existing?.postal_code ?? '', { maxlength: '10', dir: 'ltr', inputmode: 'numeric', autocomplete: 'postal-code' });

    /** @type {{ latitude: number, longitude: number } | null} */
    let pin = null;
    const status = h('p', { class: 'note', role: 'status' }, existing?.has_pin ? A.pinKept : '');
    const locate = h(
      'button',
      {
        class: 'btn btn-quiet btn-small',
        type: 'button',
        onclick: () => {
          if (!navigator.geolocation) {
            status.textContent = A.noLocation;
            return;
          }
          status.textContent = A.locating;
          navigator.geolocation.getCurrentPosition(
            (where) => {
              pin = { latitude: where.coords.latitude, longitude: where.coords.longitude };
              status.textContent = A.located(faDigits(Math.round(where.coords.accuracy)));
            },
            () => (status.textContent = A.noLocation),
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
          );
        },
      },
      A.myLocation,
    );
    const error = h('p', { class: 'field-error', role: 'alert' });
    return h(
      'form',
      {
        class: 'card stack',
        onsubmit: async (/** @type {Event} */ event) => {
          event.preventDefault();
          error.textContent = '';
          try {
            await ctx.api.saveAddress({
              ...(existing ? { id: existing.id } : {}),
              title: title.input.value,
              recipient: recipient.input.value,
              phone: latin(phone.input.value).replace(/\s/g, ''),
              city: city.input.value,
              line: line.input.value,
              postal_code: latin(postal.input.value).replace(/\s/g, ''),
              ...(pin ?? {}),
            });
            toast(A.saved);
            ctx.go('#/addresses');
          } catch (failure) {
            error.textContent = said(failure);
          }
        },
      },
      h('h2', null, existing ? A.editTitle : A.newTitle),
      title.node,
      recipient.node,
      phone.node,
      city.node,
      line.node,
      postal.node,
      h('div', { class: 'field' }, h('span', null, A.pin), h('small', null, A.pinNote), h('div', { class: 'row-actions' }, locate), status),
      error,
      h('button', { class: 'btn btn-primary', type: 'submit' }, A.save),
    );
  },
};
