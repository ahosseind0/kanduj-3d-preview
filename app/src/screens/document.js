// @ts-check
// One document in full, and — for an invoice — the customer's answer to it
// (ADR 008 §7). The answer is a fact beside the invoice: it moves no balance and
// locks nothing.

import { h, toast } from '../core/dom.js';
import { ApiError } from '../api/errors.js';
import { S } from '../strings.js';
import { amount, card, checkCard, dateOf, ltr, methodLabel, pair, quantityLabel, timeOf, txTitle } from './parts.js';

const MAX_REASON = 500;

/** @type {import('./parts.js').Screen} */
export const documentScreen = {
  title: S.tx.unknown,
  tab: null,
  needs: 'account',
  back: '#/statement',
  async render(ctx, { id }) {
    const doc = await ctx.api.document(id ?? '');
    const method = methodLabel(doc.payment_method);

    return h(
      'div',
      { class: 'stack' },
      h(
        'section',
        { class: `card ${doc.reversed ? 'voided' : ''}` },
        h('h2', null, txTitle(doc), doc.reversed ? h('span', { class: 'chip chip-muted' }, S.tx.voided) : null),
        h('small', null, doc.document_number ? [S.tx.number, ' ', ltr(doc.document_number), ' · '] : null, dateOf(doc.occurred_at), ' · ', timeOf(doc.occurred_at)),
        doc.reversed ? h('p', { class: 'note' }, S.doc.voidedNote) : null,
        doc.reverses_id ? h('p', { class: 'note' }, h('a', { class: 'link', href: `#/doc/${encodeURIComponent(doc.reverses_id)}` }, S.doc.reverses)) : null,
        doc.items.length === 0 ? pair(S.doc.total, amount(ctx, doc.amount, doc.amount >= 0 ? 'debit' : 'credit'), 'strong') : null,
        method ? pair(S.doc.method, method) : null,
      ),

      doc.items.length > 0
        ? card(
            S.doc.lines,
            h(
              'div',
              { class: 'list' },
              doc.items.map((line) =>
                h(
                  'div',
                  { class: 'row' },
                  h(
                    'div',
                    { class: 'row-main' },
                    h('strong', null, line.product_name),
                    h('small', null, quantityLabel(line)),
                    h('small', null, S.doc.unitPrice, ' ', amount(ctx, line.unit_price), line.discount_amount > 0 ? [' · ', S.doc.discount, ' ', amount(ctx, line.discount_amount)] : null),
                  ),
                  h('div', { class: 'row-side' }, amount(ctx, line.line_total)),
                ),
              ),
            ),
            doc.subtotal === null ? null : pair(S.doc.subtotal, amount(ctx, doc.subtotal)),
            doc.discount_total ? pair(S.doc.discount, amount(ctx, doc.discount_total)) : null,
            pair(S.doc.total, amount(ctx, doc.total ?? Math.abs(doc.amount)), 'strong total'),
          )
        : null,

      doc.check ? card(S.doc.checkInfo, h('div', { class: 'list' }, checkCard(ctx, doc.check))) : null,

      doc.remarks.length > 0
        ? card(S.doc.remarks, doc.remarks.map((remark) => h('p', { class: 'remark' }, remark.body, h('small', null, ' — ', dateOf(remark.created_at)))))
        : null,

      doc.type === 'invoice' && ctx.me.features.acknowledgement && !doc.reversed ? acknowledgement(ctx, doc) : null,
    );
  },
};

/**
 * @param {import('./parts.js').Ctx} ctx
 * @param {ReturnType<typeof import('../api/models.js').Document>} doc
 */
function acknowledgement(ctx, doc) {
  const answer = doc.acknowledgement;
  if (answer) {
    const text = answer.state === 'confirmed' ? S.doc.ackConfirmed : answer.state === 'objected' ? S.doc.ackObjected : S.doc.ackAuto;
    return card(
      S.doc.ackTitle,
      h('p', { class: `note ${answer.state === 'objected' ? 'note-warn' : 'note-good'}` }, text, ' ', S.doc.ackAt(dateOf(answer.decided_at))),
      answer.reason ? h('p', { class: 'remark' }, answer.reason) : null,
    );
  }

  const error = h('p', { class: 'field-error', role: 'alert' });
  const reason = /** @type {HTMLTextAreaElement} */ (h('textarea', { rows: '3', maxlength: String(MAX_REASON), 'aria-label': S.doc.ackReason, placeholder: S.doc.ackReason }));
  const objection = h('div', { class: 'stack', hidden: true }, reason, error);
  const confirm = h('button', { class: 'btn btn-primary', type: 'button' }, S.doc.ackConfirm);
  const object = h('button', { class: 'btn btn-quiet', type: 'button' }, S.doc.ackObject);

  /** @param {'confirmed' | 'objected'} state */
  async function send(state) {
    const text = reason.value.trim();
    if (state === 'objected' && text.length === 0) {
      error.textContent = S.doc.ackReasonRequired;
      return;
    }
    confirm.setAttribute('disabled', '');
    object.setAttribute('disabled', '');
    try {
      await ctx.api.acknowledge(doc.id, state, state === 'objected' ? text : null);
      ctx.reload();
    } catch (failure) {
      confirm.removeAttribute('disabled');
      object.removeAttribute('disabled');
      toast(failure instanceof ApiError && failure.messageFa ? failure.messageFa : S.app.failed);
    }
  }

  confirm.addEventListener('click', () => send('confirmed'));
  object.addEventListener('click', () => {
    if (objection.hidden) {
      objection.hidden = false;
      object.textContent = S.doc.ackSend;
      reason.focus();
    } else {
      send('objected');
    }
  });

  return card(S.doc.ackTitle, h('p', null, S.doc.ackAsk), objection, h('div', { class: 'row-actions' }, object, confirm), h('small', null, S.doc.ackNote));
}
