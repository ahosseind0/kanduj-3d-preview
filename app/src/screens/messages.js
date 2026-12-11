// @ts-check
// The shop's one thread with the seller (D13): text only, append-only, a subject
// from a fixed list, and said plainly not to be live.

import { h, toast } from '../core/dom.js';
import { uuidV7 } from '../core/uuid.js';
import { ApiError } from '../api/errors.js';
import { S } from '../strings.js';
import { dateOf, empty, timeOf } from './parts.js';

/** @type {import('./parts.js').Screen} */
export const messages = {
  title: S.messages.title,
  tab: 'more',
  needs: 'messages',
  back: '#/more',
  async render(ctx) {
    const { items } = await ctx.api.messages();
    const subjects = /** @type {Record<string, string>} */ (S.messages.subjects);

    const subject = /** @type {HTMLSelectElement} */ (
      h('select', { class: 'input', 'aria-label': S.messages.subject }, Object.entries(subjects).map(([value, label]) => h('option', { value }, label)))
    );
    const body = /** @type {HTMLTextAreaElement} */ (h('textarea', { rows: '3', maxlength: '1000', 'aria-label': S.messages.body, placeholder: S.messages.body }));
    const error = h('p', { class: 'field-error', role: 'alert' });
    const send = h('button', { class: 'btn btn-primary', type: 'button' }, S.messages.send);
    let messageId = uuidV7();

    send.addEventListener('click', async () => {
      const text = body.value.trim();
      if (!text) {
        error.textContent = S.messages.bodyRequired;
        return;
      }
      error.textContent = '';
      send.setAttribute('disabled', '');
      try {
        await ctx.api.sendMessage({ id: messageId, subject: subject.value, body: text });
        messageId = uuidV7();
        ctx.reload();
      } catch (failure) {
        send.removeAttribute('disabled');
        toast(failure instanceof ApiError && failure.messageFa ? failure.messageFa : S.app.offline);
      }
    });

    return h(
      'div',
      { class: 'stack' },
      h('p', { class: 'note' }, S.messages.notRealtime),
      items.length === 0
        ? empty(S.messages.empty)
        : h(
            'div',
            { class: 'thread' },
            items.map((message) =>
              h(
                'div',
                { class: `bubble ${message.sender_role === 'buyer' ? 'mine' : 'theirs'}` },
                h('small', null, message.sender_role === 'buyer' ? S.messages.you : S.messages.seller, ' · ', Object.hasOwn(subjects, message.subject) ? subjects[message.subject] : subjects.other),
                h('p', null, message.body),
                h('small', null, dateOf(message.created_at), ' · ', timeOf(message.created_at)),
              ),
            ),
          ),
      h('section', { class: 'card stack' }, subject, body, error, send),
    );
  },
};
