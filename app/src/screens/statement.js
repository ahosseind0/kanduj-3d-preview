// @ts-check
// The statement (D11): a running-balance ledger for one Jalali month, opening on
// the current one, with the pending checks boxed apart from the balance.

import { h } from '../core/dom.js';
import { faDigits } from '../core/money.js';
import { compareMonths, monthOf, monthRange, shiftMonth } from '../core/jalali.js';
import { S } from '../strings.js';
import { amount, balance, card, dayOf, empty, pair, txRow } from './parts.js';

/** `1405-07` in the address, so a month can be linked to and reloaded. */
function parseMonth(/** @type {string | null} */ text) {
  const match = /^(\d{4})-(\d{2})$/.exec(text ?? '');
  const month = match ? Number(match[2]) : 0;
  return match && month >= 1 && month <= 12 ? { year: Number(match[1]), month } : null;
}

/** @type {import('./parts.js').Screen} */
export const statement = {
  title: S.statement.title,
  tab: 'statement',
  needs: 'account',
  async render(ctx, { query }) {
    const current = monthOf(new Date());
    const month = parseMonth(query.get('m')) ?? current;
    const range = monthRange(month);
    const data = await ctx.api.statement(range.from, range.to);

    const link = (/** @type {number} */ by) => {
      const target = shiftMonth(month, by);
      return `#/statement?m=${target.year}-${String(target.month).padStart(2, '0')}`;
    };
    const isCurrent = compareMonths(month, current) >= 0;

    return h(
      'div',
      { class: 'stack' },
      h(
        'div',
        { class: 'month-picker no-print' },
        h('a', { class: 'btn btn-quiet', href: link(-1) }, S.statement.prev),
        h('strong', null, `${S.months[month.month - 1]} ${faDigits(month.year)}`),
        isCurrent ? h('span', { class: 'btn btn-quiet disabled', 'aria-disabled': 'true' }, S.statement.next) : h('a', { class: 'btn btn-quiet', href: link(1) }, S.statement.next),
      ),

      h(
        'section',
        { class: 'card' },
        h('div', { class: 'print-only print-head' }, h('strong', null, S.app.name), ' — ', ctx.me.shop.name),
        h('small', null, S.statement.period(dayOf(data.from), dayOf(data.to))),
        pair(S.statement.opening, balance(ctx, data.opening_balance), 'strong'),
        data.rows.length === 0 ? empty(S.statement.empty) : h('div', { class: 'list' }, data.rows.map((row) => txRow(ctx, row))),
        pair(S.statement.totalDebit, amount(ctx, data.total_debit, 'debit')),
        pair(S.statement.totalCredit, amount(ctx, data.total_credit, 'credit')),
        pair(S.statement.closing, balance(ctx, data.closing_balance), 'strong total'),
      ),

      // Pending checks belong to today, not to a past month: shown with the current one only.
      ctx.me.features.checks && isCurrent && data.pending_checks.count > 0
        ? card(
            S.home.pendingChecks,
            pair(S.home.checkCount(data.pending_checks.count), amount(ctx, data.pending_checks.total)),
            pair(S.home.afterClearing, balance(ctx, data.closing_balance - data.pending_checks.total), 'derived'),
            h('small', null, S.home.derived),
          )
        : null,

      h('button', { class: 'btn btn-quiet no-print', type: 'button', onclick: () => window.print() }, S.statement.print),
    );
  },
};
