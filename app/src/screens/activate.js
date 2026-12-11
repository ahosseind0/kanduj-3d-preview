// @ts-check
// Activation (ADR 008 §6): the mobile number already on the shop's file, then a
// one-time code. Nobody registers here. How the code reaches the customer — SMS
// or handed over by the owner — is the server's configuration; this screen only
// words its hint by what the server says it did.
//
// One flow, drawn three ways (ADR 016 §6): the stylesheet reads
// <html data-device> — the installed app, a phone's browser, a desktop — and
// lays the same scene and sheet out as an app screen, a phone page, or a page
// in the site's own form.

import { h, mount } from '../core/dom.js';
import { faDigits, latinDigits } from '../core/money.js';
import { ApiError } from '../api/errors.js';
import { S } from '../strings.js';
import { leaveForGoogle } from './google.js';
import { installBox } from '../core/install.js';

const PHONE = /^09\d{9}$/;
const CODE = /^\d{5}$/;
/** The sample customer: an ordinary one, until the owner approves them (ADR 014). */
const DEMO_PHONE = '09130000000';
const DEMO_CODE = '12345';

/**
 * @param {{
 *   api: import('../api/client.js').Client,
 *   demo: boolean,
 *   shop?: { home: string, products: string, articles: string },
 *   notice: string | null,
 *   onActivated: (session: { token: string, phone: string }) => void,
 * }} options
 */
export function activateScreen({ api, demo, shop, notice, onActivated }) {
  /** Where the form is drawn; the scene around it stays while the steps change. */
  const sheet = h('section', { class: 'gate-sheet' });
  const root = h('main', { class: 'gate gate-sign' }, deskBar(shop?.home ?? '/'), scene(), sheet);
  let timer = 0;

  const message = (/** @type {unknown} */ failure) =>
    failure instanceof ApiError ? failure.messageFa ?? S.app.failed : S.app.offline;

  /** @param {string} phone @param {string} code */
  async function verify(phone, code) {
    const activated = await api.verifyCode(phone, code, S.activate.deviceLabel);
    clearInterval(timer);
    onActivated({ token: activated.session_token, phone });
  }

  function phoneStep(/** @type {string} */ prefill = '') {
    clearInterval(timer);
    /** The sample customer, in one press. Drawn only against the fake server. */
    const demoButton = (/** @type {string} */ phone, /** @type {string} */ label) =>
      h(
        'button',
        {
          class: 'btn btn-quiet',
          type: 'button',
          onclick: async () => {
            try {
              await api.requestCode(phone);
              await verify(phone, DEMO_CODE);
            } catch (failure) {
              error.textContent = message(failure);
            }
          },
        },
        label,
      );
    const input = /** @type {HTMLInputElement} */ (
      h('input', { class: 'input code', type: 'tel', inputmode: 'numeric', autocomplete: 'tel', maxlength: '11', dir: 'ltr', value: prefill, 'aria-label': S.activate.phone, placeholder: S.activate.phoneHint })
    );
    const error = h('p', { class: 'field-error', role: 'alert' });
    const send = h('button', { class: 'btn btn-primary', type: 'submit' }, S.activate.send);
    // Only where the server has Google set up; asking is no reason to hold the form back.
    const googleBox = h('div');
    api.googleOptions().then(({ enabled }) => {
      if (!enabled) return;
      mount(
        googleBox,
        h(
          'div',
          { class: 'card stack' },
          h(
            'button',
            {
              class: 'btn btn-quiet',
              type: 'button',
              onclick: () => leaveForGoogle(api, 'login').catch(() => { error.textContent = S.google.failed; }),
            },
            S.google.signIn,
          ),
          h('small', null, S.google.signInNote),
        ),
      );
    }, () => {});

    mount(
      sheet,
      notice ? h('p', { class: 'note note-warn' }, notice) : null,
      h(
        'form',
        {
          class: 'card stack',
          onsubmit: async (/** @type {Event} */ event) => {
            event.preventDefault();
            const phone = latinDigits(input.value).replace(/\s/g, '');
            if (!PHONE.test(phone)) {
              error.textContent = S.activate.phoneInvalid;
              return;
            }
            error.textContent = '';
            send.setAttribute('disabled', '');
            try {
              const issued = await api.requestCode(phone);
              codeStep(phone, issued.expires_in_s, issued.delivery, issued.telegram_bot ?? null);
            } catch (failure) {
              send.removeAttribute('disabled');
              error.textContent = message(failure);
            }
          },
        },
        h('h2', null, S.activate.title),
        h('p', null, S.activate.intro),
        input,
        error,
        send,
        h('small', null, S.activate.noRegister),
      ),
      googleBox,
      installBox(),
      demo
        ? h(
            'div',
            { class: 'card stack demo' },
            h('small', null, S.app.demo),
            h('small', null, S.activate.demoHint),
            demoButton(DEMO_PHONE, S.activate.demoEnter),
          )
        : null,
    );
    input.focus();
  }

  /** @param {string} phone @param {number} expiresInS @param {string} delivery @param {string | null} [telegramBot] */
  function codeStep(phone, expiresInS, delivery, telegramBot = null) {
    const deadline = Date.now() + expiresInS * 1000;
    const input = /** @type {HTMLInputElement} */ (
      h('input', { class: 'otp-input', type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '5', dir: 'ltr', 'aria-label': S.activate.code })
    );
    const error = h('p', { class: 'field-error', role: 'alert' });
    const clock = h('small', null);
    const submit = h('button', { class: 'btn btn-primary', type: 'submit' }, S.activate.verify);
    const intro =
      delivery === 'bale'
        ? S.activate.codeIntroBale
        : delivery === 'sms'
          ? S.activate.codeIntroSms
          : delivery === 'telegram'
            ? S.activate.codeIntroTelegram
            : delivery === 'telegram_bot'
              ? S.activate.codeIntroTelegramBot
              : S.activate.codeIntroOwner;

    function tick() {
      const left = Math.max(0, Math.round((deadline - Date.now()) / 1000));
      clock.textContent = left > 0 ? S.activate.expiresIn(faDigits(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`)) : S.activate.expired;
      if (left === 0) {
        clearInterval(timer);
        submit.setAttribute('disabled', '');
      }
    }
    clearInterval(timer);
    timer = window.setInterval(tick, 1000);
    tick();

    mount(
      sheet,
      h(
        'form',
        {
          class: 'card stack',
          onsubmit: async (/** @type {Event} */ event) => {
            event.preventDefault();
            const code = latinDigits(input.value).trim();
            if (!CODE.test(code)) {
              error.textContent = S.activate.codeInvalid;
              return;
            }
            error.textContent = '';
            submit.setAttribute('disabled', '');
            try {
              await verify(phone, code);
            } catch (failure) {
              submit.removeAttribute('disabled');
              error.textContent = message(failure);
              input.select();
            }
          },
        },
        h('h2', null, S.activate.codeTitle),
        h('p', null, intro),
        h('small', null, h('bdi', { class: 'num', dir: 'ltr' }, faDigits(phone))),
        codeBoxes(input),
        clock,
        error,
        submit,
        telegramBot
          ? h('a', { class: 'btn btn-quiet', href: `https://t.me/${encodeURIComponent(telegramBot)}?start=otp`, target: '_blank', rel: 'noopener noreferrer' }, S.activate.telegramFallback)
          : null,
        h(
          'div',
          { class: 'row-actions' },
          h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => phoneStep(phone) }, S.activate.changePhone),
          h(
            'button',
            {
              class: 'btn btn-quiet',
              type: 'button',
              onclick: async () => {
                try {
                  const issued = await api.requestCode(phone);
                  codeStep(phone, issued.expires_in_s, issued.delivery, issued.telegram_bot ?? telegramBot);
                } catch (failure) {
                  error.textContent = message(failure);
                }
              },
            },
            S.activate.resend,
          ),
        ),
      ),
      demo ? h('div', { class: 'card demo' }, h('small', null, S.activate.demoHint)) : null,
    );
    input.focus();
  }

  phoneStep();
  return root;
}

/** The site's own bar, drawn only on a desktop: the name leads back to the shop front. */
function deskBar(/** @type {string} */ homeUrl = '/') {
  return h(
    'header',
    { class: 'gate-bar' },
    h('a', { class: 'gate-brand', href: homeUrl }, S.app.name),
  );
}

/**
 * The first frame of the film the site was playing when the visitor came here
 * (`/app/?film=05`, put on the link by the site), or the first film's. Only two
 * digits are taken from the address; nothing is stored.
 */
function heroStill() {
  // The films are the site's: served alone (its own test server), the portal has none.
  if (!location.pathname.startsWith('/app/')) return null;
  const film = new URLSearchParams(location.search).get('film');
  return `/assets/media/hero/${film && /^\d{2}-\d$/.test(film) ? film : '00-1'}.webp`;
}

/**
 * The scene: the field, still, with the name and what the account is for. On a
 * phone it is the dark head above the sheet; on a desktop, the half beside the
 * form. The picture is the site's first frame when the site has one; without
 * it the scene is its own dark green.
 */
function scene() {
  /** @type {readonly string[]} */
  const points = S.activate.points;
  const src = heroStill();
  const still = src ? h('img', { class: 'gate-still', src, alt: '' }) : null;
  still?.addEventListener('error', () => still.remove());
  return h(
    'div',
    { class: 'gate-scene' },
    still,
    h(
      'div',
      { class: 'gate-scene-text' },
      h('span', { class: 'gate-mark', 'aria-hidden': 'true' }, S.activate.mark),
      h('h1', null, S.app.name),
      h('p', { class: 'tagline' }, S.activate.welcome),
      h('ul', { class: 'gate-points' }, points.map((point) => h('li', null, point))),
    ),
  );
}

/**
 * Five boxes for the five digits of the code, over one real field: the phone's
 * own one-time-code filling, pasting and a screen reader all meet a single input.
 * @param {HTMLInputElement} input
 */
function codeBoxes(input) {
  const boxes = Array.from({ length: 5 }, () => h('span', { class: 'otp-box', 'aria-hidden': 'true' }));
  const show = () => {
    const digits = faDigits(latinDigits(input.value).replace(/\D/g, '')).slice(0, 5);
    boxes.forEach((box, index) => {
      box.textContent = digits[index] ?? '';
      box.classList.toggle('is-next', index === Math.min(digits.length, 4) && document.activeElement === input);
    });
  };
  for (const name of ['input', 'focus', 'blur']) input.addEventListener(name, show);
  show();
  return h('label', { class: 'otp' }, boxes, input);
}
