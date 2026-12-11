// @ts-check
// Rating stars, buyer review list, OTP review submission form, and out-of-stock notification sign-in.

import { content as C } from '../content.js';
import { faDigits, h } from '../dom.js';
import { notifyDone, waitFor } from '../cart.js';
import { keepSession, sessionToken } from '../account.js';
import { IS_GH_PREVIEW, portalUrl } from '../site-context.js';

const R = C.reviews;

const latin = (/** @type {string} */ text) =>
  text.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

/** @param {string} path @param {unknown} [body] @param {string | null} [token] */
async function callApi(path, body, token = null) {
  const response = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'omit',
    headers: { Accept: 'application/json', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const answer = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw Object.assign(new Error(answer?.error?.message_fa ?? R.failed), { status: response.status });
  return answer;
}

/** Five stars, filled to `value` (halves rounded). */
export function stars(/** @type {number} */ value, size = 'md') {
  const full = Math.round(value);
  return h(
    'span',
    { class: `stars stars-${size}`, 'aria-label': R.outOf(faDigits(value.toFixed(1).replace(/\.0$/, ''))) },
    [1, 2, 3, 4, 5].map((n) => h('span', { class: n <= full ? 'on' : '' }, '★')),
  );
}

const when = (/** @type {string} */ instant) =>
  new Date(instant).toLocaleDateString('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' });

export function reviewList(/** @type {any} */ product) {
  if (!product.reviews?.length) return h('p', { class: 'muted' }, R.none);
  return h(
    'ul',
    { class: 'reviews' },
    product.reviews.map((/** @type {any} */ r) =>
      h(
        'li',
        null,
        h('div', { class: 'review-head' }, h('strong', null, r.author_name), stars(r.rating, 'sm'), h('small', { class: 'muted' }, when(r.updated_at ?? r.created_at))),
        r.body ? h('p', null, r.body) : null,
      ),
    ),
  );
}

/** Buyer review form (OTP-authenticated on live server; clean preview note on static GH Pages). */
export function reviewForm(/** @type {string} */ id, /** @type {(product: any) => void} */ redraw) {
  if (IS_GH_PREVIEW) {
    return h(
      'div',
      { class: 'review-form' },
      h('h3', null, R.write),
      h('p', { class: 'muted' }, 'ثبت نظر خریداران پس از تأیید شماره همراه در نسخه آنلاین فروشگاه فعال است.'),
    );
  }
  const box = h('div', { class: 'review-form' });
  /** @type {{ rating: number, body: string, author_name: string } | null} */
  let pending = null;
  const errEl = () => h('p', { class: 'w-error', role: 'alert' });

  async function send(/** @type {string} */ token, /** @type {HTMLElement} */ err) {
    try {
      const updated = await callApi(`/api/v1/public/products/${encodeURIComponent(id)}/review`, pending, token);
      redraw(updated);
      box.replaceChildren(h('p', { class: 'w-ok' }, R.thanks));
    } catch (failure) {
      if (/** @type {any} */ (failure).status === 401) phoneStep(R.signInFirst);
      else err.textContent = /** @type {Error} */ (failure).message;
    }
  }

  function writeStep() {
    let rating = 0;
    const picks = [1, 2, 3, 4, 5].map((n) =>
      h('button', { type: 'button', class: 'star-pick', 'aria-label': R.nStars(faDigits(n)), onclick: () => { rating = n; picks.forEach((p, i) => p.classList.toggle('on', i < n)); } }, '★'),
    );
    const name = /** @type {HTMLInputElement} */ (h('input', { class: 'w-input', maxlength: '30', autocomplete: 'given-name', placeholder: R.namePlaceholder, 'aria-label': R.name }));
    const text = /** @type {HTMLTextAreaElement} */ (h('textarea', { class: 'w-input', rows: '4', maxlength: '1000', placeholder: R.bodyPlaceholder, 'aria-label': R.body }));
    const err = errEl();
    box.replaceChildren(
      h('h3', null, R.write),
      h(
        'form',
        {
          class: 'w-form',
          onsubmit: async (/** @type {Event} */ event) => {
            event.preventDefault();
            if (!rating) { err.textContent = R.pickStars; return; }
            pending = { rating, body: text.value, author_name: name.value };
            const token = sessionToken();
            if (token) await send(token, err);
            else phoneStep(R.signInFirst);
          },
        },
        h('div', { class: 'star-picks' }, picks),
        name,
        text,
        err,
        h('button', { class: 'btn btn-pill btn-dark', type: 'submit' }, R.send),
        h('small', { class: 'muted' }, R.whoMay),
      ),
    );
  }

  function phoneStep(/** @type {string} */ note) {
    const phone = /** @type {HTMLInputElement} */ (h('input', { class: 'w-input', type: 'tel', inputmode: 'numeric', autocomplete: 'tel', maxlength: '11', dir: 'ltr', placeholder: '09121234567', 'aria-label': R.phone }));
    const err = errEl();
    box.replaceChildren(
      h('h3', null, R.signInTitle),
      h('p', { class: 'w-ok' }, note),
      h(
        'form',
        {
          class: 'w-form',
          onsubmit: async (/** @type {Event} */ event) => {
            event.preventDefault();
            const number = latin(phone.value).replace(/\s/g, '');
            if (!/^09\d{9}$/.test(number)) { err.textContent = R.phoneInvalid; return; }
            try {
              await callApi('/api/v1/customer/auth/code/request', { phone: number });
              codeStep(number);
            } catch (failure) { err.textContent = /** @type {Error} */ (failure).message; }
          },
        },
        phone,
        err,
        h('button', { class: 'btn btn-pill btn-dark', type: 'submit' }, R.sendCode),
        h('a', { class: 'btn btn-pill btn-quiet-dark', href: portalUrl() }, R.toApp),
      ),
    );
    phone.focus();
  }

  function codeStep(/** @type {string} */ phone) {
    const code = /** @type {HTMLInputElement} */ (h('input', { class: 'w-input', type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '5', dir: 'ltr', 'aria-label': R.code }));
    const err = errEl();
    box.replaceChildren(
      h('h3', null, R.signInTitle),
      h('p', { class: 'muted' }, R.codeIntro(phone)),
      h(
        'form',
        {
          class: 'w-form',
          onsubmit: async (/** @type {Event} */ event) => {
            event.preventDefault();
            try {
              const signed = await callApi('/api/v1/customer/auth/code/verify', { phone, code: latin(code.value).trim(), device_label: R.deviceLabel });
              keepSession(signed.session_token, phone);
              await send(signed.session_token, err);
            } catch (failure) { err.textContent = /** @type {Error} */ (failure).message; }
          },
        },
        code,
        err,
        h('button', { class: 'btn btn-pill btn-dark', type: 'submit' }, R.verifyAndSend),
      ),
    );
    code.focus();
  }

  writeStep();
  return box;
}

/** Out-of-stock phone notification sign-in flow («موجود شد، خبرم کن»). */
export function notifySignIn(/** @type {any} */ product, /** @type {HTMLElement} */ box) {
  const N = C.notify;
  const errEl = () => h('p', { class: 'w-error', role: 'alert' });
  async function finish(/** @type {string} */ token, /** @type {HTMLElement} */ err) {
    const state = await waitFor(product.id, token);
    if (state === 'failed' || state === 'signed_out') err.textContent = N.failed;
    else box.replaceChildren(notifyDone(state));
  }
  function phoneStep() {
    const phone = /** @type {HTMLInputElement} */ (h('input', { class: 'w-input', type: 'tel', inputmode: 'numeric', autocomplete: 'tel', maxlength: '11', dir: 'ltr', placeholder: '09121234567', 'aria-label': R.phone }));
    const err = errEl();
    box.replaceChildren(
      h('p', { class: 'muted' }, N.signIn),
      h(
        'form',
        {
          class: 'w-form',
          onsubmit: async (/** @type {Event} */ event) => {
            event.preventDefault();
            const number = latin(phone.value).replace(/\s/g, '');
            if (!/^09\d{9}$/.test(number)) { err.textContent = R.phoneInvalid; return; }
            try { await callApi('/api/v1/customer/auth/code/request', { phone: number }); codeStep(number); }
            catch (failure) { err.textContent = /** @type {Error} */ (failure).message; }
          },
        },
        phone,
        err,
        h('button', { class: 'btn btn-pill btn-dark', type: 'submit' }, R.sendCode),
      ),
    );
    phone.focus();
  }
  function codeStep(/** @type {string} */ phone) {
    const code = /** @type {HTMLInputElement} */ (h('input', { class: 'w-input', type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '5', dir: 'ltr', 'aria-label': R.code }));
    const err = errEl();
    box.replaceChildren(
      h('p', { class: 'muted' }, R.codeIntro(phone)),
      h(
        'form',
        {
          class: 'w-form',
          onsubmit: async (/** @type {Event} */ event) => {
            event.preventDefault();
            try {
              const signed = await callApi('/api/v1/customer/auth/code/verify', { phone, code: latin(code.value).trim(), device_label: R.deviceLabel });
              keepSession(signed.session_token, phone);
              await finish(signed.session_token, err);
            } catch (failure) { err.textContent = /** @type {Error} */ (failure).message; }
          },
        },
        code,
        err,
        h('button', { class: 'btn btn-pill btn-dark', type: 'submit' }, N.verifyAndWait),
      ),
    );
    code.focus();
  }
  phoneStep();
  box.scrollIntoView({ block: 'center' });
}
