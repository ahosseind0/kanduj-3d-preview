// @ts-check
// The daily lock, and the one-time offer of a PIN right after activation.

import { confirmDialog, h } from '../core/dom.js';
import { verifyPin } from '../core/pin.js';
import { S } from '../strings.js';
import { pinForm, pinInput, pinValue } from './pin_form.js';

const MAX_TRIES = 5;

/**
 * @param {{
 *   pin: { salt: string, hash: string },
 *   onUnlocked: () => void,
 *   onLockedOut: (notice: string | null) => void,
 * }} options `onLockedOut` ends the session: the code, not the PIN, is what proves who this is.
 */
export function lockScreen({ pin, onUnlocked, onLockedOut }) {
  const input = pinInput(S.pin.enter);
  const error = h('p', { class: 'field-error', role: 'alert' });
  let tries = 0;

  const root = h(
    'main',
    { class: 'gate' },
    h('h1', null, S.app.name),
    h(
      'form',
      {
        class: 'card stack',
        onsubmit: async (/** @type {Event} */ event) => {
          event.preventDefault();
          if (await verifyPin(pinValue(input), pin)) {
            onUnlocked();
            return;
          }
          tries += 1;
          if (tries >= MAX_TRIES) {
            onLockedOut(S.pin.lockedOut);
            return;
          }
          error.textContent = S.pin.wrong(MAX_TRIES - tries);
          input.value = '';
          input.focus();
        },
      },
      h('h2', null, S.pin.lockTitle),
      h('p', null, S.pin.lockBody),
      input,
      error,
      h('button', { class: 'btn btn-primary', type: 'submit' }, S.pin.unlock),
      h(
        'button',
        {
          class: 'btn btn-quiet',
          type: 'button',
          onclick: async () => {
            if (await confirmDialog(S.pin.forgotConfirm, { yes: S.more.signOut, no: S.app.cancel })) onLockedOut(null);
          },
        },
        S.pin.forgot,
      ),
    ),
  );
  queueMicrotask(() => input.focus());
  return root;
}

/**
 * @param {{ onSet: (record: { salt: string, hash: string }) => void, onSkip: () => void }} options
 */
export function pinOfferScreen({ onSet, onSkip }) {
  return h(
    'main',
    { class: 'gate' },
    h('h1', null, S.app.name),
    h(
      'div',
      { class: 'card stack' },
      h('h2', null, S.pin.offerTitle),
      h('p', null, S.pin.offerBody),
      pinForm(onSet),
      h('button', { class: 'btn btn-quiet', type: 'button', onclick: onSkip }, S.pin.skip),
    ),
  );
}
