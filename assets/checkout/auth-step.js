// @ts-check
// Inline phone OTP authentication widget & static-preview account bar for checkout steps.

import { faDigits, h } from '../dom.js';
import { currentAccount, keepSession, sessionToken } from '../account.js';
import { IS_STATIC, T, call, failure, isOrdersView, latin, ordersHref, originKind } from './env.js';

function otpIntro(/** @type {string} */ phone, /** @type {string} */ delivery) {
  if (delivery === 'bale') return T.codeIntroBale(faDigits(phone));
  if (delivery === 'sms') return T.codeIntroSms(faDigits(phone));
  if (delivery === 'telegram') return T.codeIntroTelegram;
  if (delivery === 'telegram_bot') return T.codeIntroTelegramBot;
  return T.codeIntro(faDigits(phone));
}

function renderPhoneStep(
  /** @type {HTMLElement} */ box,
  /** @type {() => void} */ done,
  /** @type {(phone: string, delivery: string, demoCode: string | null, tgBot: string | null) => void} */ onSent,
) {
  const phone = /** @type {HTMLInputElement} */ (h('input', { class: 'w-input', type: 'tel', inputmode: 'numeric', autocomplete: 'tel', maxlength: '11', dir: 'ltr', placeholder: '09121234567', 'aria-label': T.phone }));
  const err = h('p', { class: 'w-error', role: 'alert' });
  const sendBtn = /** @type {HTMLButtonElement} */ (h('button', { class: 'btn btn-pill btn-dark w-go', type: 'submit' }, T.sendCode));
  const demoBtn = IS_STATIC
    ? h('button', {
        class: 'btn btn-pill btn-quiet-dark',
        type: 'button',
        onclick: async () => {
          try {
            const demo = await call('/customer/auth/demo', {});
            keepSession(demo.session_token, demo.shop.phone);
            done();
          } catch (e) {
            err.textContent = failure(e).message;
          }
        },
      }, 'ورود فوری با حساب آزمایشی آماده (۰۹۱۲۳۴۵۶۷۸۹)')
    : '';
  box.replaceChildren(
    h('h2', { class: 'co-title' }, T.signInTitle),
    h('p', { class: 'muted' }, T.signInBody),
    h('form', {
      class: 'w-form',
      onsubmit: async (/** @type {Event} */ event) => {
        event.preventDefault();
        err.textContent = '';
        const number = latin(phone.value).replace(/\s/g, '');
        if (!/^09\d{9}$/.test(number)) {
          err.textContent = T.phoneInvalid;
          return;
        }
        sendBtn.disabled = true;
        try {
          const info = await call('/customer/auth/code/request', { phone: number });
          onSent(number, info?.delivery ?? 'sms', info?.demo_code ?? null, info?.telegram_bot ?? null);
        } catch (e) {
          sendBtn.disabled = false;
          err.textContent = failure(e).message;
        }
      },
    }, h('label', { class: 'w-field' }, T.phone, phone), err, sendBtn, demoBtn),
  );
  phone.focus();
}

export function signIn(/** @type {() => void} */ done) {
  const box = h('section', { class: 'co-card' });
  /** @type {number | undefined} */
  let resendTimer;
  const clearResend = () => {
    if (resendTimer !== undefined) {
      clearInterval(resendTimer);
      resendTimer = undefined;
    }
  };
  const showPhone = () => {
    clearResend();
    renderPhoneStep(box, done, showCode);
  };
  /** @param {string} phone @param {string} delivery @param {string | null} demoCode @param {string | null} telegramBot */
  function showCode(phone, delivery, demoCode, telegramBot = null) {
    clearResend();
    const code = /** @type {HTMLInputElement} */ (h('input', { class: 'w-input', type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '5', dir: 'ltr', placeholder: '•••••', 'aria-label': T.code }));
    const err = h('p', { class: 'w-error', role: 'alert' });
    const verifyBtn = /** @type {HTMLButtonElement} */ (h('button', { class: 'btn btn-pill btn-dark w-go', type: 'submit' }, T.verify));
    const resendBtn = /** @type {HTMLButtonElement} */ (h('button', {
      class: 'co-edit',
      type: 'button',
      disabled: true,
      onclick: async () => {
        resendBtn.disabled = true;
        err.textContent = '';
        try {
          const info = await call('/customer/auth/code/request', { phone });
          showCode(phone, info?.delivery ?? delivery, info?.demo_code ?? null, info?.telegram_bot ?? telegramBot);
        } catch (e) {
          err.textContent = failure(e).message;
          resendBtn.disabled = false;
        }
      },
    }, T.resendWait(faDigits(60))));
    let left = 60;
    resendTimer = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearResend();
        resendBtn.disabled = false;
        resendBtn.textContent = T.resendCode;
      } else {
        resendBtn.textContent = T.resendWait(faDigits(left));
      }
    }, 1000);
    const hint = demoCode
      ? h('p', { class: 'co-notice', role: 'status' }, 'کد تأیید آزمایشی شما: ', h('strong', { class: 'num', dir: 'ltr' }, faDigits(demoCode)))
      : delivery === 'owner_issued' ? h('p', { class: 'co-notice' }, T.codeOwnerHint) : null;
    const tgLink = telegramBot
      ? h('a', { class: 'btn btn-pill btn-quiet-dark btn-small', href: `https://t.me/${encodeURIComponent(telegramBot)}?start=otp`, target: '_blank', rel: 'noopener noreferrer' }, T.telegramFallback)
      : null;
    box.replaceChildren(
      h('h2', { class: 'co-title' }, T.signInTitle),
      h('p', { class: 'muted' }, otpIntro(phone, delivery)),
      hint ?? '',
      h('form', {
        class: 'w-form',
        onsubmit: async (/** @type {Event} */ event) => {
          event.preventDefault();
          err.textContent = '';
          verifyBtn.disabled = true;
          try {
            const signed = await call('/customer/auth/code/verify', { phone, code: latin(code.value).trim(), device_label: T.deviceLabel });
            clearResend();
            keepSession(signed.session_token, phone);
            done();
          } catch (e) {
            verifyBtn.disabled = false;
            err.textContent = failure(e).message;
          }
        },
      }, h('label', { class: 'w-field' }, T.code, code), err, verifyBtn, tgLink ?? '', h('div', { class: 'co-otp-bar' }, resendBtn, h('button', { class: 'btn btn-pill btn-quiet-dark btn-small', type: 'button', onclick: showPhone }, T.changePhone))),
    );
    code.focus();
  }
  showPhone();
  return box;
}

export async function account(/** @type {HTMLElement} */ main, /** @type {() => void} */ again) {
  const me = sessionToken() ? await currentAccount() : null;
  if (!me) main.replaceChildren(signIn(again));
  return me;
}

export function previewAccountBar(/** @type {any} */ me) {
  if (!IS_STATIC || !me?.shop) return null;
  const name = (me.shop.owner_name || me.shop.name || 'خریدار آزمایشی').trim();
  const phone = faDigits(me.shop.phone || '');
  return h(
    'div',
    { class: 'co-card co-account-bar' },
    h('div', null, h('span', { class: 'co-gateway-badge' }, 'حساب آزمایشی واردشده'), ' ', h('strong', null, name), phone ? h('small', { class: 'muted num', dir: 'ltr' }, ` (${phone})`) : null),
    h(
      'div',
      { class: 'co-actions' },
      !isOrdersView ? h('a', { class: 'co-edit', href: ordersHref() }, 'سفارش‌های من') : null,
      h('button', {
        class: 'co-edit',
        type: 'button',
        onclick: async () => {
          await call('/customer/auth/logout', {}).catch(() => {});
          location.assign(`./index.html?step=shipping&demo_logout=1&from=${originKind()}`);
        },
      }, 'خروج و تست ثبت‌نام با شماره جدید'),
    ),
  );
}
