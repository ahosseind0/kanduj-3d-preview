// @ts-check
// Choosing the optional daily PIN: typed twice, kept as a hash (core/pin.js).

import { h } from '../core/dom.js';
import { latinDigits } from '../core/money.js';
import { hashPin, isValidPin } from '../core/pin.js';
import { S } from '../strings.js';

/** A four-digit field that takes Persian digits as readily as Latin ones. */
export function pinInput(/** @type {string} */ label) {
  return /** @type {HTMLInputElement} */ (
    h('input', { class: 'input code', type: 'password', inputmode: 'numeric', autocomplete: 'off', maxlength: '4', 'aria-label': label, placeholder: label })
  );
}

export const pinValue = (/** @type {HTMLInputElement} */ input) => latinDigits(input.value).trim();

/** @param {(record: { salt: string, hash: string }) => void | Promise<void>} onSet */
export function pinForm(onSet) {
  const first = pinInput(S.pin.enter);
  const second = pinInput(S.pin.repeat);
  const error = h('p', { class: 'field-error', role: 'alert' });

  return h(
    'form',
    {
      class: 'stack',
      onsubmit: async (/** @type {Event} */ event) => {
        event.preventDefault();
        const pin = pinValue(first);
        if (!isValidPin(pin)) error.textContent = S.pin.invalid;
        else if (pin !== pinValue(second)) error.textContent = S.pin.mismatch;
        else await onSet(await hashPin(pin));
      },
    },
    first,
    second,
    error,
    h('button', { class: 'btn btn-primary', type: 'submit' }, S.pin.set),
  );
}
