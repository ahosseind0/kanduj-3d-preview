// @ts-check
// The shop's own buying, this Jalali year to date (ADR 008 §4). Built from what
// the customer was invoiced — there is no cost or profit figure to show.

import { h } from '../core/dom.js';
import { faDigits, percentOf } from '../core/money.js';
import { jalaliOfDay, tehranDay, yearStart } from '../core/jalali.js';
import { formatQuantity } from '../core/quantity.js';
import { S } from '../strings.js';
import { amount, card, dateOf, empty, pair } from './parts.js';

/** @type {import('./parts.js').Screen} */
export const dashboard = {
  title: S.dashboard.title,
  tab: 'more',
  needs: 'dashboard',
  back: '#/more',
  async render(ctx) {
    const today = tehranDay(new Date());
    const year = jalaliOfDay(today).year;
    const data = await ctx.api.dashboard(yearStart(year), today);
    const top = data.products.reduce((max, product) => Math.max(max, product.amount), 0);

    return h(
      'div',
      { class: 'stack' },
      card(
        null,
        h('small', null, S.dashboard.period(faDigits(year))),
        pair(S.dashboard.invoiced, amount(ctx, data.invoiced_total, 'debit'), 'strong'),
        pair(S.dashboard.paid, amount(ctx, data.paid_total, 'credit'), 'strong'),
        pair(S.dashboard.invoiceCount, faDigits(data.invoice_count)),
        data.last_invoice_at ? pair(S.dashboard.lastInvoice, dateOf(data.last_invoice_at)) : null,
      ),
      card(
        S.dashboard.products,
        data.products.length === 0
          ? empty(S.dashboard.empty)
          : data.products.map((product) => {
              const bar = h('div', { class: 'meter plain' }, h('span'));
              /** @type {HTMLElement} */ (bar.firstChild).style.width = `${percentOf(product.amount, top)}%`;
              return h(
                'div',
                { class: 'product-bar' },
                h('div', { class: 'pair' }, h('span', null, product.name, ' ', h('small', null, `${formatQuantity(product.quantity_milli)} ${product.unit}`)), amount(ctx, product.amount)),
                bar,
              );
            }),
      ),
    );
  },
};
