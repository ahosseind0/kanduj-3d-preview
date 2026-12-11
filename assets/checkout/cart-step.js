// @ts-check
// Step 1 of checkout (/checkout/cart): active basket lines, saved-for-later list, and empty state.

import { faDigits, h, money } from '../dom.js';
import { svg } from '../frame.js';
import { amountOf, laterLines, set, setAside } from '../cart.js';
import { ICONS, PATHS, T, ordersHref, productHref, rial, shopBackLabel, shopHref } from './env.js';
import { goneNotes, priced, summary, thumb } from './chrome.js';

function emptyCart() {
  return h(
    'div',
    { class: 'co-card co-empty' },
    h('span', { class: 'co-empty-art' }, svg(ICONS.BAG)),
    h('h2', null, T.empty),
    h('p', { class: 'muted' }, T.emptyBody),
    h(
      'div',
      { class: 'co-actions' },
      h('a', { class: 'btn btn-pill btn-dark', href: shopHref() }, shopBackLabel()),
      h('a', { class: 'btn btn-pill btn-quiet-dark', href: ordersHref() }, 'سفارش‌های من'),
    ),
  );
}

function laterBox() {
  const lines = laterLines();
  if (!lines.length) return null;
  return h(
    'section',
    { class: 'co-card' },
    h('h2', { class: 'co-title' }, T.laterTitle),
    h(
      'ul',
      { class: 'co-lines' },
      lines.map((line) =>
        h(
          'li',
          { class: 'co-line' },
          thumb(null, line),
          h('div', { class: 'co-line-main' }, h('strong', null, line.name), h('small', { class: 'muted' }, line.pack ?? line.unit)),
          h('button', { class: 'btn btn-pill btn-quiet-dark btn-small', type: 'button', onclick: () => setAside(line, true) }, T.laterBack),
        ),
      ),
    ),
  );
}

function cartLine(/** @type {import('../cart.js').Line} */ line, /** @type {any} */ item) {
  const bag = Math.round(line.price * line.per);
  const eachUnit = !line.pack ? line.unit : /^[۰-۹0-9]/.test(line.pack) ? line.pack : line.pack.split(' ')[0];
  return h(
    'li',
    { class: 'co-line' },
    thumb(item, line),
    h(
      'div',
      { class: 'co-line-main' },
      h('a', { class: 'co-name', href: productHref(line.id) }, line.name),
      h('small', { class: 'muted' }, line.pack ?? line.unit),
      h('small', { class: 'muted' }, `${T.each} ${eachUnit}: `, h('span', { class: 'num' }, money(item ? Math.round(item.list_price * line.per) : bag)), ` ${T.rial}`),
      item?.in_festival ? h('span', { class: 'chip chip-gold' }, T.festivalPrice) : null,
      item?.state === 'short' ? h('span', { class: 'chip chip-gold' }, T.short) : null,
    ),
    h(
      'div',
      { class: 'co-line-end' },
      h(
        'div',
        { class: 'stepper' },
        h('button', { class: 'step', type: 'button', 'aria-label': T.more, onclick: () => set(line, line.n + 1) }, '+'),
        h('span', { class: 'step-n', 'aria-live': 'polite' }, faDigits(line.n)),
        line.n === 1
          ? h('button', { class: 'step', type: 'button', 'aria-label': T.remove, onclick: () => set(line, 0) }, svg(ICONS.BIN))
          : h('button', { class: 'step', type: 'button', 'aria-label': T.less, onclick: () => set(line, line.n - 1) }, '−'),
      ),
      h('span', { class: 'co-amount' }, rial(item ? item.line_total : amountOf(line))),
      h('button', { class: 'co-later', type: 'button', onclick: () => setAside(line) }, T.later),
    ),
  );
}

export async function cartStep(/** @type {HTMLElement} */ main, /** @type {HTMLElement} */ side) {
  const { lines, quote, gone } = await priced();
  if (!lines.length) {
    side.replaceChildren();
    main.replaceChildren(...goneNotes(gone), emptyCart(), laterBox() ?? '');
    return;
  }
  const byId = new Map((quote?.items ?? []).map((/** @type {any} */ item) => [item.product_id, item]));
  main.replaceChildren(
    ...goneNotes(gone),
    h('section', { class: 'co-card' }, h('h2', { class: 'co-title' }, T.cartTitle), h('ul', { class: 'co-lines' }, lines.map((line) => cartLine(line, byId.get(line.id))))),
    laterBox() ?? '',
  );
  side.replaceChildren(summary({ lines, quote, button: { label: T.toShipping, href: PATHS[1] }, notes: [T.notPaidYet, T.priceNote] }));
}
