// @ts-check
// The inbox (ADR 008 §5): the record of every event about the customer's own
// account. Push and SMS, when the server has them, only announce what is here.

import { h } from '../core/dom.js';
import { S } from '../strings.js';
import { dateOf, empty, timeOf } from './parts.js';

const TONE = /** @type {Record<string, string>} */ ({
  check_bounced: 'bad',
  credit_limit_passed: 'warn',
  check_due_soon: 'warn',
  check_cleared: 'good',
  receipt_recorded: 'good',
  stock_back: 'good',
});

/** Where an event leads. A kind of link this build does not know leads nowhere. */
function target(/** @type {string | null} */ type, /** @type {string | null} */ id, /** @type {Record<string, boolean>} */ features) {
  if (type === 'transaction' && id) return `#/doc/${encodeURIComponent(id)}`;
  if (type === 'check') return features.checks ? '#/checks' : null;
  if (type === 'order') return '#/orders';
  // A product the buyer waited for is back (ADR 028): its page on the shop front.
  if (type === 'product' && id) return `/products/${encodeURIComponent(id)}`;
  return null;
}

/** @type {import('./parts.js').Screen} */
export const inbox = {
  title: S.inbox.title,
  tab: null,
  back: '#/home',
  async render(ctx) {
    const { items } = await ctx.api.notifications();
    if (items.length === 0) return empty(S.inbox.empty);

    // Opening the inbox is reading it. Not awaited: the list does not depend on it.
    if (items.some((item) => !item.read_at)) ctx.api.markNotificationsRead().catch(() => {});

    return h(
      'section',
      { class: 'card' },
      h(
        'div',
        { class: 'list' },
        items.map((item) => {
          const href = target(item.link_type, item.link_id, ctx.me.features);
          return h(
            href ? 'a' : 'div',
            { class: `row notice ${TONE[item.kind] ?? ''} ${item.read_at ? '' : 'unread'}`, href },
            h('div', { class: 'row-main' }, h('span', null, item.body_fa), h('small', null, dateOf(item.created_at), ' · ', timeOf(item.created_at))),
          );
        }),
      ),
    );
  },
};
