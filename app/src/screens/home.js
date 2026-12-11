// @ts-check
// Home (D7.12): the balance, the credit limit, checks on their way, the last five rows.
// Laid out as a wallet (ADR 016 §2, after the owner's own app AD): the balance in a
// dark head with round actions, then a sheet with a grid of shortcuts and the cards.

import { h, icon } from '../core/dom.js';
import { balanceSide, faDigits, percentOf } from '../core/money.js';
import { S } from '../strings.js';
import { amount, balance, checkCard, empty, pair, txRow } from './parts.js';

/** D14.1: the customer is told at 85 % of the limit. */
const NEAR_LIMIT_PERCENT = 85;

/** A round action in the head. @param {Parameters<typeof icon>[0]} name @param {string} href @param {string} label */
function action(name, href, label, primary = false) {
  return h('a', { class: `round-action${primary ? ' primary' : ''}`, href }, h('span', { class: 'round' }, icon(name)), h('span', null, label));
}

/** A tile of the shortcut grid, in one of four soft tones. @param {Parameters<typeof icon>[0]} name @param {string} href @param {string} label @param {number} tone */
function tile(name, href, label, tone) {
  return h('a', { class: 'tile', href }, h('span', { class: `tile-icon tone-${tone}` }, icon(name)), h('span', null, label));
}

/** A section's title with its "all" link. @param {string} title @param {string | null} href */
function sectionTitle(title, href) {
  return h('div', { class: 'section-title' }, h('h2', null, title), href ? h('a', { class: 'link', href }, S.home.all) : null);
}

/** @type {import('./parts.js').Screen} */
export const home = {
  title: S.app.tagline,
  tab: 'home',
  needs: 'account',
  async render(ctx) {
    const data = await ctx.api.home();
    const f = ctx.me.features;
    const side = balanceSide(data.balance);
    const used = percentOf(data.balance, data.credit_limit);
    const unread = ctx.me.unread_notifications;

    const bar = h('div', { class: `meter ${used >= 100 ? 'over' : used >= NEAR_LIMIT_PERCENT ? 'near' : ''}` }, h('span'));
    /** @type {HTMLElement} */ (bar.firstChild).style.width = `${Math.min(used, 100)}%`;

    const shopProducts = ctx.shop?.products ?? '/#catalogue';
    const head = h(
      'section',
      { class: `wallet-head ${side}` },
      h(
        'div',
        { class: 'wallet-top' },
        h('span', { class: 'wallet-brand' }, S.app.name),
        h(
          'a',
          { class: 'icon-btn', href: '#/inbox', 'aria-label': S.nav.inbox },
          icon('bell'),
          unread > 0 ? h('span', { class: 'badge' }, faDigits(unread > 9 ? '9+' : unread)) : null,
        ),
      ),
      h(
        'div',
        { class: 'wallet-balance' },
        h('span', { class: 'label' }, S.home.balance),
        h('div', { class: 'big' }, amount(ctx, data.balance)),
        h('span', { class: 'chip chip-on-hero' }, S.home[side]),
      ),
      h(
        'div',
        { class: 'wallet-actions' },
        f.orders ? action('plus', shopProducts, S.home.newOrder, true) : null,
        action('statement', '#/statement', S.nav.statement),
        f.checks ? action('checks', '#/checks', S.nav.checks) : null,
      ),
    );

    const tiles = h(
      'nav',
      { class: 'tiles', 'aria-label': S.home.shortcuts },
      tile('statement', '#/statement', S.nav.statement, 1),
      f.checks ? tile('checks', '#/checks', S.nav.checks, 2) : null,
      f.orders ? tile('orders', '#/orders', S.nav.orders, 3) : null,
      f.orders ? tile('plus', shopProducts, S.home.newOrder, 4) : null,
      tile('inbox', '#/inbox', S.nav.inbox, 1),
      f.messages ? tile('messages', '#/messages', S.more.messages, 2) : null,
      f.dashboard ? tile('dashboard', '#/dashboard', S.more.dashboard, 3) : null,
      tile('profile', '#/more', S.home.profile, 4),
    );

    const credit =
      data.credit_limit > 0
        ? h(
            'section',
            { class: 'card pastel tone-1' },
            // «اعتبار من» (ADR 027 §3): what is left, large. The owner sets the limit; here it is only shown.
            h('h2', null, S.home.myCredit),
            pair(S.home.creditLeft, h('strong', { class: 'credit-left' }, amount(ctx, Math.max(0, data.credit_limit - Math.max(0, data.balance))))),
            pair(S.home.creditLimit, amount(ctx, data.credit_limit)),
            bar,
            h('small', null, S.home.creditUsed(used)),
            used >= 100
              ? h('p', { class: 'note note-bad' }, S.home.creditOver)
              : used >= NEAR_LIMIT_PERCENT
                ? h('p', { class: 'note note-warn' }, S.home.creditNear)
                : null,
            h('a', { class: 'link', href: '#/statement' }, S.home.creditMoves),
          )
        : null;

    // D11.4: a figure that is not the ledger balance is boxed apart and says so.
    const pending =
      f.checks && data.pending_checks.count > 0
        ? h(
            'section',
            { class: 'card pastel tone-4' },
            h('h2', null, S.home.pendingChecks),
            pair(S.home.checkCount(data.pending_checks.count), amount(ctx, data.pending_checks.total)),
            pair(S.home.afterClearing, balance(ctx, data.balance - data.pending_checks.total), 'derived'),
            h('small', null, S.home.derived),
            data.next_checks.length > 0 ? h('h3', null, S.home.nextChecks) : null,
            h('div', { class: 'list' }, data.next_checks.map((check) => checkCard(ctx, check))),
          )
        : null;

    const recent = h(
      'section',
      { class: 'stack' },
      sectionTitle(S.home.recent, data.recent.length === 0 ? null : '#/statement'),
      data.recent.length === 0 ? empty(S.home.noRows) : h('div', { class: 'card list' }, data.recent.map((t) => txRow(ctx, t))),
    );

    return h(
      'div',
      { class: 'wallet' },
      head,
      h(
        'div',
        { class: 'wallet-sheet' },
        tiles,
        h('div', { class: 'wallet-cols' }, recent, credit || pending ? h('div', { class: 'stack' }, credit, pending) : null),
      ),
    );
  },
};
