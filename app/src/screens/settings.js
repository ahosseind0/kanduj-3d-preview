// @ts-check
// This browser's settings, one step behind the buyer's menu (ADR 026 §6):
// amounts in Toman, and the daily PIN.

import { confirmDialog, h, toast } from '../core/dom.js';
import { S } from '../strings.js';
import { card, pair } from './parts.js';
import { leaveForGoogle } from './google.js';
import { pinForm } from './pin_form.js';

/** @type {import('./parts.js').Screen} */
export const settings = {
  title: S.more.settings,
  tab: 'more',
  back: '#/more',
  async render(ctx) {
    const toman = /** @type {HTMLInputElement} */ (h('input', { type: 'checkbox', checked: ctx.store.toman }));
    toman.addEventListener('change', () => {
      ctx.store.setToman(toman.checked);
      ctx.reload();
    });

    // Signing in with Google (ADR 030): nothing here until the server has it set up.
    const google = await ctx.api.google().catch(() => null);
    const googleCard = google?.enabled
      ? card(
          S.google.title,
          google.linked
            ? [
                h('p', null, S.google.connected(google.email ?? '')),
                h(
                  'button',
                  {
                    class: 'btn btn-quiet',
                    type: 'button',
                    onclick: async () => {
                      if (!(await confirmDialog(S.google.disconnectConfirm, { yes: S.google.disconnect, no: S.app.cancel }))) return;
                      await ctx.api.googleUnlink().then(() => toast(S.google.unlinked), () => toast(S.app.failed));
                      ctx.reload();
                    },
                  },
                  S.google.disconnect,
                ),
              ]
            : [
                h('p', null, S.google.intro),
                h(
                  'button',
                  { class: 'btn btn-primary', type: 'button', onclick: () => leaveForGoogle(ctx.api, 'link').catch(() => toast(S.google.failed)) },
                  S.google.connect,
                ),
              ],
        )
      : null;

    const pinBox = h('div', { class: 'stack' });
    function drawPin() {
      if (!ctx.pinSupported) {
        pinBox.replaceChildren(h('small', null, S.pin.unsupported));
      } else if (ctx.store.pin) {
        pinBox.replaceChildren(
          pair(
            S.more.pinOn,
            h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => { ctx.store.setPin(null); toast(S.pin.removed); drawPin(); } }, S.more.pinRemove),
          ),
        );
      } else {
        pinBox.replaceChildren(
          h('small', null, S.more.pinOff),
          pinForm(async (record) => { ctx.store.setPin(record); toast(S.pin.saved); drawPin(); }),
        );
      }
    }
    drawPin();

    return h('div', { class: 'stack' }, googleCard, card(S.more.settings, h('label', { class: 'pair' }, h('span', null, S.more.showToman), toman), pinBox));
  },
};
