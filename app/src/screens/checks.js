// @ts-check
// My checks (D7.12): number, bank, amount, due date and where each one stands.
// Who a check was passed on to is the owner's business and is not in the model.

import { h } from '../core/dom.js';
import { S } from '../strings.js';
import { amount, card, checkCard, empty, pair } from './parts.js';

/** @type {import('./parts.js').Screen} */
export const checks = {
  title: S.checks.title,
  tab: 'checks',
  needs: 'checks',
  async render(ctx) {
    const { items } = await ctx.api.checks();
    if (items.length === 0) return empty(S.checks.empty);

    const pending = items.filter((check) => check.status === 'received' || check.status === 'deposited');
    const settled = items.filter((check) => !pending.includes(check));
    // Pending first and soonest first: the next one to fall due is what is asked about.
    pending.sort((a, b) => a.due_date.localeCompare(b.due_date));

    return h(
      'div',
      { class: 'stack' },
      pending.length > 0
        ? card(
            S.home.pendingChecks,
            pair(S.home.checkCount(pending.length), amount(ctx, pending.reduce((sum, check) => sum + check.amount, 0)), 'strong'),
            h('div', { class: 'list' }, pending.map((check) => checkCard(ctx, check))),
            h('small', null, S.checks.pendingNote),
          )
        : null,
      settled.length > 0 ? card(null, h('div', { class: 'list' }, settled.map((check) => checkCard(ctx, check)))) : null,
    );
  },
};
