// @ts-check
// The buyer's own account (ADR 026 §6, ADR 029): who they are and the menu of what
// they control, beside a short report of their orders and account. Each figure is
// asked for separately: one failing leaves the rest of the page whole.

import { confirmDialog, h, icon } from '../core/dom.js';
import { faDigits } from '../core/money.js';
import { avatarOf } from '../core/person.js';
import { S } from '../strings.js';
import { amount, dateOf, ltr, pair } from './parts.js';
import { addressEdit, addresses } from './addresses.js';
import { dashboard } from './dashboard.js';
import { inbox } from './inbox.js';
import { level as levelScreen, progress, tierName } from './level.js';
import { points as pointsScreen } from './points.js';
import { messages } from './messages.js';
import { orders } from './orders.js';
import { profile } from './profile.js';
import { settings } from './settings.js';

/** Where an order stands, as the account's report counts it. */
const CURRENT = ['submitted', 'awaiting_payment', 'waiting_stock', 'approved', 'paid', 'preparing', 'shipped'];
const CLOSED = ['rejected', 'cancelled'];

/** On a desk these open beside the menu (`#/more?part=…`); on a phone, as their own page. */
const PARTS = /** @type {Record<string, import('./parts.js').Screen>} */ ({ orders, addresses, messages, inbox, dashboard, settings, profile, level: levelScreen, points: pointsScreen });

/** Where a link inside the pane goes: stays in the pane when it can. */
function inPane(/** @type {string} */ href) {
  const edit = /^#\/addresses\/(.+)$/.exec(href);
  if (edit) return `#/more?part=addresses&edit=${edit[1]}`;
  const name = /^#\/([a-z]+)$/.exec(href)?.[1];
  return name && Object.hasOwn(PARTS, name) ? `#/more?part=${name}` : href;
}

/** @type {import('./parts.js').Screen} */
export const more = {
  title: S.more.title,
  tab: 'more',
  async render(ctx, { query }) {
    const desk = document.documentElement.dataset.device === 'desk';
    const partName = desk ? query.get('part') : null;
    const part = partName && Object.hasOwn(PARTS, partName) && (!PARTS[partName].needs || ctx.me.features[PARTS[partName].needs]) ? partName : null;
    const shop = ctx.me.shop;
    const name = (shop.owner_name || shop.name || '').trim();
    const classes = /** @type {Record<string, string>} */ (S.more.classes);
    const level = Object.hasOwn(classes, ctx.me.customer_class) ? classes[ctx.me.customer_class] : null;
    const f = ctx.me.features;
    const [tier, score, orderList, home, google] = await Promise.all([
      ctx.api.level().catch(() => null),
      ctx.api.points().catch(() => null),
      f.orders ? ctx.api.orders().catch(() => null) : null,
      f.account ? ctx.api.home().catch(() => null) : null,
      ctx.api.google().catch(() => null),
    ]);
    const here = (/** @type {string} */ href) => (href === '#/more' ? !part : href === `#/${part}`);
    const row = (/** @type {string} */ href, /** @type {Parameters<typeof icon>[0]} */ iconName, /** @type {string} */ label, /** @type {string | null} */ note = null) =>
      h(
        'a',
        { class: `row menu-row${here(href) ? ' is-here' : ''}`, href: desk && href !== '#/more' ? `#/more?part=${href.slice(2)}` : href, 'aria-current': here(href) ? 'page' : null },
        h('span', { class: 'menu-icon' }, icon(iconName)),
        h('div', { class: 'row-main' }, h('strong', null, label), note ? h('small', null, note) : null),
        icon('chevron'),
      );
    const count = (/** @type {string[]} */ states) => orderList?.items.filter((o) => states.includes(o.status)).length ?? 0;
    const tally = (/** @type {Parameters<typeof icon>[0]} */ iconName, /** @type {number} */ tone, /** @type {string} */ label, /** @type {number} */ n) =>
      h(
        'a',
        { class: 'tally', href: desk ? '#/more?part=orders' : '#/orders' },
        h('span', { class: `tile-icon tone-${tone}` }, icon(iconName)),
        h('span', { class: 'tally-text' }, h('strong', null, S.more.orderCount(faDigits(n))), h('small', null, label)),
      );

    const side = h(
      'aside',
      { class: 'account-side stack' },
      h(
        'div',
        { class: 'card who' },
        h('span', { class: 'who-mark', 'aria-hidden': 'true' }, icon(avatarOf(shop.owner_name))),
        h(
          'div',
          { class: 'who-text' },
          h('strong', null, name || S.more.title),
          shop.phone ? h('small', null, ltr(shop.phone)) : null,
          level ? h('span', { class: 'chip chip-good' }, level) : null,
        ),
        h('a', { class: 'icon-btn who-edit', href: desk ? '#/more?part=profile' : '#/profile', 'aria-label': S.more.edit }, icon('edit')),
      ),
      h(
        'nav',
        { class: 'card list', 'aria-label': S.more.title },
        desk ? row('#/more', 'dashboard', S.more.summary) : null,
        f.orders ? row('#/orders', 'orders', S.more.orders) : null,
        row('#/addresses', 'pin', S.more.addresses),
        f.messages ? row('#/messages', 'messages', S.more.messages) : null,
        row('#/inbox', 'inbox', S.more.inbox),
        f.dashboard ? row('#/dashboard', 'dashboard', S.more.dashboard) : null,
        row('#/settings', 'settings', S.more.settings, S.more.settingsNote),
      ),
      h(
        'button',
        {
          class: 'btn btn-quiet btn-danger-text',
          type: 'button',
          onclick: async () => {
            if (await confirmDialog(S.more.signOutConfirm, { yes: S.more.signOut, no: S.app.cancel })) await ctx.signOut();
          },
        },
        S.more.signOut,
      ),
      h('small', { class: 'center' }, S.more.version(faDigits(ctx.version))),
    );

    if (part) {
      const edit = part === 'addresses' ? query.get('edit') : null;
      const screen = edit ? addressEdit : PARTS[part];
      const body = await screen.render({ ...ctx, go: (hash) => ctx.go(inPane(hash)) }, { id: edit, query });
      for (const link of /** @type {Element} */ (body).querySelectorAll('a[href^="#/"]')) {
        link.setAttribute('href', inPane(link.getAttribute('href') ?? ''));
      }
      return h('div', { class: 'account' }, side, h('section', { class: 'account-main account-part' }, h('h2', { class: 'account-part-title' }, screen.title), body));
    }

    const recent = orderList?.items.slice(0, 5) ?? [];
    const statuses = /** @type {Record<string, string>} */ (S.orders.status);
    const main = h(
      'div',
      { class: 'account-main account-summary' },
      google?.enabled && !google.linked
        ? h('a', { class: 'card google-nudge', href: desk ? '#/more?part=settings' : '#/settings' }, h('span', null, S.google.nudge), icon('chevron'))
        : null,
      orderList
        ? h(
            'section',
            { class: 'card' },
            h('div', { class: 'section-title' }, h('h2', null, S.more.orders), h('a', { class: 'link', href: desk ? '#/more?part=orders' : '#/orders' }, S.home.all)),
            h(
              'div',
              { class: 'tallies' },
              tally('orders', 1, S.more.ordersCurrent, count(CURRENT)),
              tally('statement', 2, S.more.ordersDelivered, count(['delivered'])),
              tally('inbox', 4, S.more.ordersClosed, count(CLOSED)),
            ),
          )
        : null,
      h(
        'section',
        { class: 'card' },
        h('h2', null, S.more.report),
        home ? pair(S.home.balance, amount(ctx, home.balance)) : null,
        f.checks && home && home.pending_checks.count > 0 ? pair(S.home.pendingChecks, amount(ctx, home.pending_checks.total)) : null,
        tier ? pair(S.more.boughtKg, `${faDigits(tier.kg)} ${S.level.kg}`) : null,
        pair(S.more.unread, faDigits(ctx.me.unread_notifications)),
      ),
      tier
        ? h(
            'a',
            { class: 'card level-tile', href: desk ? '#/more?part=level' : '#/level' },
            h('small', null, S.level.card),
            h('strong', null, tier.tier === 'none' ? S.level.none : tierName(tier.tier)),
            tier.next_tier && tier.next_from_kg !== null
              ? [
                  progress(tier.kg, tier.next_from_kg),
                  h('small', null, S.level.toNext(`${faDigits(Math.max(0, tier.next_from_kg - tier.kg))} ${S.level.kg}`, tierName(tier.next_tier))),
                ]
              : h('small', null, S.level.top),
            icon('chevron'),
          )
        : null,
      score
        ? h(
            'a',
            { class: 'card level-tile', href: desk ? '#/more?part=points' : '#/points' },
            h('small', null, S.points.card),
            h('strong', null, `${faDigits(score.balance.toLocaleString('en-US').replace(/,/g, '٬'))} ${S.points.unit}`),
            h('small', null, S.points.tileNote),
            icon('chevron'),
          )
        : null,
      orderList
        ? h(
            'section',
            { class: 'card account-recent' },
            h('h2', null, S.more.recent),
            recent.length
              ? recent.map((o) => pair(`${o.order_number ?? ''} ${dateOf(o.created_at)}`.trim(), Object.hasOwn(statuses, o.status) ? statuses[o.status] : statuses.unknown))
              : [h('p', { class: 'muted' }, S.orders.empty), h('a', { class: 'btn btn-primary', href: ctx.shop?.products ?? '/#catalogue' }, S.orders.create)],
          )
        : null,
    );

    return h('div', { class: 'account' }, side, main);
  },
};
