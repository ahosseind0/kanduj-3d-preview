// @ts-check
// Who is signed in, on every page of the shop front. The app (same site) keeps
// its session under its own key; when there is one the server still knows, no
// page shows «ورود | ثبت‌نام» any more — the buyer's name stands there, until
// they sign out in the app. Nothing of the account is stored here.

import { content as C } from './content.js';

const APP_KEY = 'vansales.portal.v1';

/** The app's session token, if it has one. */
export function sessionToken() {
  try {
    const state = JSON.parse(localStorage.getItem(APP_KEY) ?? 'null');
    return typeof state?.session?.token === 'string' ? state.session.token : null;
  } catch {
    return null;
  }
}

/** Signing in on the site signs in to the app: the app's record, the rest of it kept. */
export function keepSession(/** @type {string} */ token, /** @type {string} */ phone) {
  try {
    const state = JSON.parse(localStorage.getItem(APP_KEY) ?? 'null') ?? {};
    localStorage.setItem(APP_KEY, JSON.stringify({ ...state, session: { token, phone } }));
    sessionStorage.removeItem('vs-quote');
  } catch {
    // A private window may refuse: the buyer stays signed in on this page only.
  }
  account = null;
  showAccount();
}

/** @type {Promise<any> | null} */
let account = null;

/** The signed-in account (`me`), or null — asked once per page. */
export function currentAccount() {
  if (!account) {
    const token = sessionToken();
    account = token && window.__KANDUJ_SANDBOX_API__
      ? fetch('/api/v1/customer/me', { credentials: 'omit', headers: { Accept: 'application/json', Authorization: `Bearer ${token}` } })
          .then((response) => (response.ok ? response.json() : null))
          .catch(() => null)
      : Promise.resolve(null);
  }
  return account;
}

/** What the page calls a signed-in buyer: their first name, or the shop's name. */
export function displayName(/** @type {any} */ me) {
  const first = (me?.shop?.owner_name ?? '').trim().split(/\s+/)[0];
  return first || (me?.shop?.name ?? '').trim() || C.account.mine;
}

/**
 * Every «ورود | ثبت‌نام» on the page becomes the buyer's own: their name, to their
 * account — and, while their details are incomplete, to the form that completes them.
 */
export async function showAccount() {
  const me = await currentAccount();
  if (!me) return;
  const name = displayName(me);
  const target = me.profile_complete === false ? '/app/#/profile' : '/app/#/more';
  for (const link of document.querySelectorAll('a[href^="/app/"]')) {
    const label = link.textContent?.trim() ?? '';
    if (label !== C.hero.secondary && label !== C.nav.account) continue;
    link.setAttribute('href', target);
    link.classList.add('is-signed-in');
    // The tab bar has room for a word; the rest name the buyer.
    const words = link.querySelector('span');
    if (words) words.textContent = C.account.mine;
    else link.textContent = C.account.hello(name);
  }
}
