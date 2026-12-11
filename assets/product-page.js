// @ts-check
// A product's own page (ADR 024): its pictures, price, the cart, its words, and
// what buyers said. Anyone reads; to write, a buyer proves their phone with a
// code here — the session lives in this page's memory only — then rates.

import { content as C } from './content.js';
import { faDigits, h } from './dom.js';
import { bar, footer, tabbar } from './frame.js';
import { notifyButton, notifyDone, stepper, waitFor } from './cart.js';
import { gallery, packLine, priceOf } from './product-view.js';
import { keepSession, sessionToken } from './account.js';
import { IS_GH_PREVIEW, assetUrl, backToStoreLabel, catalogueUrl, portalUrl } from './site-context.js';

const R = C.reviews;
const root = /** @type {HTMLElement} */ (document.getElementById('site'));
document.body.classList.add('front', 'is-reading');
const id =
  (location.pathname.match(/^\/products\/([A-Za-z0-9_-]{1,64})$/) ?? [])[1]
  ?? (new URLSearchParams(location.search).get('id') || '').replace(/[^A-Za-z0-9_-]/g, '')
  ?? '';

/** Persian and Arabic digits typed into a field, read as Latin ones. */
const latin = (/** @type {string} */ text) =>
  text.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

/** @param {string} path @param {unknown} [body] @param {string | null} [token] */
async function call(path, body, token = null) {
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
function stars(/** @type {number} */ value, size = 'md') {
  const full = Math.round(value);
  return h('span', { class: `stars stars-${size}`, 'aria-label': R.outOf(faDigits(value.toFixed(1).replace(/\.0$/, ''))) }, [1, 2, 3, 4, 5].map((n) => h('span', { class: n <= full ? 'on' : '' }, '★')));
}

const when = (/** @type {string} */ instant) => new Date(instant).toLocaleDateString('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' });

function reviewList(/** @type {any} */ product) {
  if (!product.reviews.length) return h('p', { class: 'muted' }, R.none);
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

/**
 * Writing a review: the stars and words first. On «ثبت نظر» it goes at once
 * for a buyer signed in to the app; anyone else proves their phone right here
 * — which signs them in — and what they wrote is sent then, not lost.
 */
function reviewForm(/** @type {(product: any) => void} */ redraw) {
  const box = h('div', { class: 'review-form' });
  /** @type {{ rating: number, body: string, author_name: string } | null} */
  let pending = null;
  const error = () => h('p', { class: 'w-error', role: 'alert' });

  async function send(/** @type {string} */ token, /** @type {HTMLElement} */ err) {
    try {
      const product = await call(`/api/v1/public/products/${id}/review`, pending, token);
      redraw(product);
      box.replaceChildren(h('p', { class: 'w-ok' }, R.thanks));
    } catch (failure) {
      // A session the server no longer knows: sign in again, the review kept.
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
    const err = error();
    box.replaceChildren(
      h('h3', null, R.write),
      h(
        'form',
        {
          class: 'w-form',
          onsubmit: async (/** @type {Event} */ event) => {
            event.preventDefault();
            if (!rating) {
              err.textContent = R.pickStars;
              return;
            }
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
    const err = error();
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
            if (!/^09\d{9}$/.test(number)) {
              err.textContent = R.phoneInvalid;
              return;
            }
            try {
              await call('/api/v1/customer/auth/code/request', { phone: number });
              codeStep(number);
            } catch (failure) {
              err.textContent = /** @type {Error} */ (failure).message;
            }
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
    const err = error();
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
              const signed = await call('/api/v1/customer/auth/code/verify', { phone, code: latin(code.value).trim(), device_label: R.deviceLabel });
              keepSession(signed.session_token, phone);
              await send(signed.session_token, err);
            } catch (failure) {
              err.textContent = /** @type {Error} */ (failure).message;
            }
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

/**
 * «موجود شد، خبرم کن» for a guest (ADR 028): they prove their phone here — which
 * signs them in — and the wait is written then. A card on the home page sends a
 * guest here with `#notify`.
 */
function notifySignIn(/** @type {any} */ product, /** @type {HTMLElement} */ box) {
  const N = C.notify;
  const error = () => h('p', { class: 'w-error', role: 'alert' });
  async function finish(/** @type {string} */ token, /** @type {HTMLElement} */ err) {
    const state = await waitFor(product.id, token);
    if (state === 'failed' || state === 'signed_out') err.textContent = N.failed;
    else box.replaceChildren(notifyDone(state));
  }
  function phoneStep() {
    const phone = /** @type {HTMLInputElement} */ (h('input', { class: 'w-input', type: 'tel', inputmode: 'numeric', autocomplete: 'tel', maxlength: '11', dir: 'ltr', placeholder: '09121234567', 'aria-label': R.phone }));
    const err = error();
    box.replaceChildren(
      h('p', { class: 'muted' }, N.signIn),
      h(
        'form',
        {
          class: 'w-form',
          onsubmit: async (/** @type {Event} */ event) => {
            event.preventDefault();
            const number = latin(phone.value).replace(/\s/g, '');
            if (!/^09\d{9}$/.test(number)) {
              err.textContent = R.phoneInvalid;
              return;
            }
            try {
              await call('/api/v1/customer/auth/code/request', { phone: number });
              codeStep(number);
            } catch (failure) {
              err.textContent = /** @type {Error} */ (failure).message;
            }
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
    const err = error();
    box.replaceChildren(
      h('p', { class: 'muted' }, R.codeIntro(phone)),
      h(
        'form',
        {
          class: 'w-form',
          onsubmit: async (/** @type {Event} */ event) => {
            event.preventDefault();
            try {
              const signed = await call('/api/v1/customer/auth/code/verify', { phone, code: latin(code.value).trim(), device_label: R.deviceLabel });
              keepSession(signed.session_token, phone);
              await finish(signed.session_token, err);
            } catch (failure) {
              err.textContent = /** @type {Error} */ (failure).message;
            }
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

async function loadPreviewProduct(/** @type {string} */ pid) {
  const res = await fetch(assetUrl('/theme1/catalogue.json'), { credentials: 'omit' });
  const data = res.ok ? await res.json().catch(() => null) : null;
  const items = Array.isArray(data?.items) ? data.items : [];
  const found = items.find((/** @type {any} */ p) => String(p.id) === pid) ?? items[0];
  if (!found) throw new Error('not_found');
  const rawPics = Array.isArray(found.pictures) && found.pictures.length
    ? found.pictures
    : [`/assets/media/products/${found.id}.webp`, `/assets/media/products/${found.id}-2.webp`];
  return {
    ...found,
    availability: found.availability ?? 'available',
    pictures: rawPics.map((/** @type {string} */ u) => (u.startsWith('/') ? assetUrl(u) : u)),
    rating: found.rating ?? { count: 0, average: 0 },
    reviews: Array.isArray(found.reviews) ? found.reviews : [],
  };
}

async function draw() {
  const main = h('main', { class: 'wrap product-page' }, h('div', { class: 'skeleton' }));
  root.replaceChildren(bar(true), main, footer(), tabbar('catalogue'));
  let product;
  try {
    product = IS_GH_PREVIEW
      ? await loadPreviewProduct(id)
      : await call(`/api/v1/public/products/${id}`, undefined, sessionToken());
  } catch {
    main.replaceChildren(h('p', { class: 'muted' }, R.missing), h('a', { class: 'btn btn-pill btn-dark', href: catalogueUrl() }, backToStoreLabel()));
    return;
  }
  document.title = `${product.name} — ${C.brand}`;
  const summary = h('div', { class: 'rating-summary' });
  const list = h('div');
  const redraw = (/** @type {any} */ p) => {
    summary.replaceChildren(
      ...(p.rating.count ? [stars(p.rating.average, 'lg')] : []),
      h('strong', null, p.rating.count ? faDigits(String(p.rating.average)) : R.noneYet),
      h('small', { class: 'muted' }, R.count(faDigits(p.rating.count))),
    );
    list.replaceChildren(reviewList(p));
  };
  redraw(product);
  const available = product.availability === 'available';
  const notifyBox = h('div', { class: 'notify-box' });
  if (!available) {
    notifyBox.append(notifyButton(product, () => notifySignIn(product, notifyBox)));
    // A guest sent here from a card's «خبرم کن»: straight to proving their phone.
    if (location.hash === '#notify' && !sessionToken()) queueMicrotask(() => notifySignIn(product, notifyBox));
  }
  main.replaceChildren(
    h('a', { class: 'back-link', href: catalogueUrl() }, `→ ${backToStoreLabel()}`),
    h(
      'section',
      { class: 'product-top-grid' },
      h('div', { class: 'product-gallery' }, gallery(product.pictures ?? [], product.name, product.name.slice(0, 1))),
      h(
        'div',
        { class: 'product-info' },
        h('span', { class: 'kicker' }, [product.category_name, product.subcategory_name].filter(Boolean).join(' · ')),
        h('h1', null, product.name),
        summary,
        packLine(product) ? h('p', { class: 'muted' }, packLine(product)) : null,
        h('span', { class: `chip ${available ? 'chip-good' : 'chip-muted'}` }, available ? C.catalogue.available : C.catalogue.unavailable),
        product.list_price === null ? h('p', { class: 'muted' }, C.catalogue.askPrice) : priceOf(product),
        available && product.list_price !== null ? stepper(product) : null,
        available ? null : notifyBox,
      ),
    ),
    h('section', { class: 'product-about' }, h('h2', null, R.about), h('p', null, product.description || R.noDescription)),
    h('section', { class: 'product-reviews' }, h('h2', null, R.title), list, reviewForm(redraw)),
  );
}

draw();
