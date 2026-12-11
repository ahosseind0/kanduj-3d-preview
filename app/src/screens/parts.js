// @ts-check
// Pieces more than one screen draws: an amount, a date, a ledger row, a check.

import { h, icon } from '../core/dom.js';
import { faDigits, formatAmount } from '../core/money.js';
import { daysBetween, formatDay, formatInstantDay, formatInstantTime, tehranDay } from '../core/jalali.js';
import { formatQuantity, packCount } from '../core/quantity.js';
import { S } from '../strings.js';

/**
 * @typedef {{
 *   api: import('../api/client.js').Client,
 *   store: ReturnType<typeof import('../core/store.js').createStore>,
 *   me: ReturnType<typeof import('../api/models.js').Me>,
 *   go: (hash: string) => void,
 *   reload: () => void,
 *   signOut: () => Promise<void>,
 *   pinSupported: boolean,
 *   version: string,
 *   demo: boolean,
 *   shop: { home: string, products: string, articles: string },
 * }} Ctx
 * @typedef {{ title: string, tab: string | null, back?: string, needs?: 'account' | 'checks' | 'orders' | 'messages' | 'dashboard', render: (ctx: Ctx, params: { id: string | null, query: URLSearchParams }) => Promise<Node> }} Screen
 */

/**
 * An amount's magnitude with its unit. Sign is never drawn: the column, the
 * colour or a word beside it says which way the money went.
 * @param {Ctx} ctx
 * @param {number} rial
 * @param {string} [tone] `debit` | `credit` | ''
 */
export function amount(ctx, rial, tone = '') {
  const toman = ctx.store.toman;
  return h(
    'span',
    { class: `amount ${tone}` },
    h('bdi', { class: 'num' }, formatAmount(rial, { toman })),
    h('small', null, ' ', toman ? S.app.toman : S.app.rial),
  );
}

/** A balance: its magnitude, and the creditor word beside it when the shop is the one owed. */
export function balance(/** @type {Ctx} */ ctx, /** @type {number} */ rial) {
  return rial < 0 ? h('span', null, amount(ctx, rial), ' ', h('small', null, S.home.creditor)) : amount(ctx, rial);
}

/**
 * A document number, a phone, a check number: digits and dashes that must read
 * left to right inside right-to-left text. Without the isolate, the bidi rules
 * turn `1405-0237-0014` after a Persian word into `0014-0237-1405`.
 */
export function ltr(/** @type {string | number} */ text) {
  return h('bdi', { class: 'num', dir: 'ltr' }, faDigits(text));
}

export const dateOf = (/** @type {string} */ instant) => faDigits(formatInstantDay(instant));
export const dayOf = (/** @type {string} */ day) => faDigits(formatDay(day));
export const timeOf = (/** @type {string} */ instant) => faDigits(formatInstantTime(instant));

/** The Persian name of a ledger row's type; a type this build does not know is a plain "document". */
export function typeLabel(/** @type {string} */ type) {
  const labels = /** @type {Record<string, unknown>} */ (S.tx);
  return Object.hasOwn(labels, type) && typeof labels[type] === 'string' ? String(labels[type]) : S.tx.unknown;
}

export function methodLabel(/** @type {string | null} */ method) {
  const labels = /** @type {Record<string, string>} */ ({ cash: S.tx.cash, card: S.tx.card, transfer: S.tx.transfer, check: S.tx.check });
  return method && Object.hasOwn(labels, method) ? labels[method] : null;
}

/** @param {{ type: string, document_number: string | null, payment_method: string | null }} t */
export function txTitle(t) {
  const method = t.type === 'payment' ? methodLabel(t.payment_method) : null;
  return method ? `${typeLabel(t.type)} (${method})` : typeLabel(t.type);
}

/**
 * One ledger row in a list. A debit is amber, a credit green, as in the owner's app.
 * @param {Ctx} ctx
 * @param {{ id: string, type: string, document_number: string | null, occurred_at: string, amount: number, payment_method: string | null, reversed: boolean, running_balance?: number }} t
 */
export function txRow(ctx, t) {
  return h(
    'a',
    { class: `row ${t.reversed ? 'voided' : ''}`, href: `#/doc/${encodeURIComponent(t.id)}` },
    h(
      'div',
      { class: 'row-main' },
      h('strong', null, txTitle(t), t.reversed ? h('span', { class: 'chip chip-muted' }, S.tx.voided) : null),
      h('small', null, dateOf(t.occurred_at), t.document_number ? [' · ', S.tx.number, ' ', ltr(t.document_number)] : null),
    ),
    h(
      'div',
      { class: 'row-side' },
      amount(ctx, t.amount, t.amount >= 0 ? 'debit' : 'credit'),
      t.running_balance === undefined ? null : h('small', null, S.statement.running, ' ', balance(ctx, t.running_balance)),
    ),
    icon('chevron'),
  );
}

const CHECK_TONE = /** @type {Record<string, string>} */ ({ received: 'chip-info', deposited: 'chip-info', cleared: 'chip-good', bounced: 'chip-bad' });

export function checkStatus(/** @type {string} */ status) {
  const labels = /** @type {Record<string, string>} */ ({ received: S.checks.received, deposited: S.checks.deposited, cleared: S.checks.cleared, bounced: S.checks.bounced });
  return h('span', { class: `chip ${CHECK_TONE[status] ?? 'chip-muted'}` }, Object.hasOwn(labels, status) ? labels[status] : S.checks.unknown);
}

/**
 * @param {Ctx} ctx
 * @param {{ number: string, bank_name: string | null, amount: number, due_date: string, status: string }} check
 * @param {Date} [now]
 */
export function checkCard(ctx, check, now = new Date()) {
  const pending = check.status === 'received' || check.status === 'deposited';
  const days = daysBetween(tehranDay(now), check.due_date);
  const when = days === 0 ? S.checks.today : days > 0 ? S.checks.inDays(days) : S.checks.daysAgo(-days);
  return h(
    'div',
    { class: 'row' },
    h(
      'div',
      { class: 'row-main' },
      h('strong', null, S.checks.number, ' ', ltr(check.number), checkStatus(check.status)),
      h('small', null, check.bank_name ? `${S.checks.bank} ${check.bank_name} · ` : '', `${S.checks.due} ${dayOf(check.due_date)}`, pending ? ` (${when})` : ''),
    ),
    h('div', { class: 'row-side' }, amount(ctx, check.amount)),
  );
}

/**
 * How a line's quantity was made up: «۳ کیسه ۵ کیلوگرمی» for packs, else «۷ کیلوگرم».
 * @param {{ quantity_milli: number, unit: string, pack_unit: string | null, pack_content_milli: number | null }} line
 */
export function quantityLabel(line) {
  const plain = `${formatQuantity(line.quantity_milli)} ${line.unit}`;
  const packs = line.pack_unit ? packCount(line.quantity_milli, line.pack_content_milli) : null;
  if (packs === null || !line.pack_unit || !line.pack_content_milli) return plain;
  return `${plain} — ${S.doc.pack(faDigits(packs), line.pack_unit, formatQuantity(line.pack_content_milli), line.unit)}`;
}

/** @param {string | null} title @param {...import('../core/dom.js').Child} children */
export function card(title, ...children) {
  return h('section', { class: 'card' }, title ? h('h2', null, title) : null, ...children);
}

/** DEFAULTS: an empty state is a Persian sentence and, where there is one, the action. */
export function empty(/** @type {string} */ text, /** @type {Node | null} */ action = null) {
  return h('div', { class: 'empty' }, h('p', null, text), action);
}

/** A label and its value on one line. */
export function pair(/** @type {string} */ label, /** @type {import('../core/dom.js').Child} */ value, cls = '') {
  return h('div', { class: `pair ${cls}` }, h('span', null, label), h('span', null, value));
}
