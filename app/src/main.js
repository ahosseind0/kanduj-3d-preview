// @ts-check
// Boot, the gate (activation → PIN), the router and the frame around a screen.

import { config } from './config.js';
import { S } from './strings.js';
import { h, icon, mount, toast } from './core/dom.js';
import { faDigits } from './core/money.js';
import { browserStorage, createStore } from './core/store.js';
import { watchDevice } from './core/device.js';
import { createClient } from './api/client.js';
import { ApiError, NetworkError } from './api/errors.js';
import { httpTransport } from './api/http_transport.js';
import { createMockServer } from './api/mock_server.js';
import { activateScreen } from './screens/activate.js';
import { lockScreen, pinOfferScreen } from './screens/lock.js';
import { home } from './screens/home.js';
import { statement } from './screens/statement.js';
import { documentScreen } from './screens/document.js';
import { checks } from './screens/checks.js';
import { orders } from './screens/orders.js';
import { orderNew } from './screens/order_new.js';
import { inbox } from './screens/inbox.js';
import { messages } from './screens/messages.js';
import { more } from './screens/more.js';
import { dashboard } from './screens/dashboard.js';
import { profile } from './screens/profile.js';
import { checkout } from './screens/checkout.js';
import { settings } from './screens/settings.js';
import { addressEdit, addresses } from './screens/addresses.js';
import { level } from './screens/level.js';
import { points } from './screens/points.js';
import { backFromGoogle } from './screens/google.js';

/** DEFAULTS · Session timeout: five idle minutes, then the PIN — when there is one. */
const IDLE_LOCK_MS = 5 * 60 * 1000;

/** How often an open page asks whether the owner changed what this customer has (ADR 014). */
const ACCESS_CHECK_MS = 60 * 1000;

/**
 * The looks the portal can wear, and the colour of the browser's own bar under
 * each. The server names one in `Me.theme`; the colours themselves are in
 * styles.css. A name not listed here is drawn as the first.
 */
const THEMES = /** @type {Record<string, string>} */ ({ standard: '#00695c', premium: '#1f2a44' });

/** @type {[pattern: RegExp, screen: import('./screens/parts.js').Screen][]} */
const ROUTES = [
  [/^\/home$/, home],
  [/^\/statement$/, statement],
  [/^\/doc\/([^/]+)$/, documentScreen],
  [/^\/checks$/, checks],
  [/^\/orders$/, orders],
  [/^\/orders\/new$/, orderNew],
  [/^\/inbox$/, inbox],
  [/^\/messages$/, messages],
  [/^\/more$/, more],
  [/^\/dashboard$/, dashboard],
  [/^\/profile$/, profile],
  [/^\/checkout$/, checkout],
  [/^\/settings$/, settings],
  [/^\/addresses$/, addresses],
  [/^\/addresses\/([^/]+)$/, addressEdit],
  [/^\/level$/, level],
  [/^\/points$/, points],
];

/** A tab, where it leads, its label, and the feature a customer's class must have to see it (ADR 013). */
const TABS = /** @type {const} */ ([
  ['home', '#/home', S.nav.home, 'account'],
  ['statement', '#/statement', S.nav.statement, 'account'],
  ['checks', '#/checks', S.nav.checks, 'checks'],
  ['orders', '#/orders', S.nav.orders, 'orders'],
  ['more', '#/more', S.nav.more, null],
]);

const storage = browserStorage();
const store = createStore(storage);
const demo = config.apiBase === null;
const mock = demo ? createMockServer({ storage }) : null;
const transport = mock ?? httpTransport(/** @type {string} */ (config.apiBase), config.appVersion);
const api = createClient(transport, () => store.session?.token ?? null);

// Remember which storefront (theme1 / theme2) brought the buyer here so return links AND color theme match it.
(() => {
  const from = new URLSearchParams(location.search).get('from');
  if (from === 'theme1' || from === 'theme2' || from === 'theme3') {
    store.setShopOrigin(from);
  } else {
    try {
      const ref = document.referrer ? new URL(document.referrer).pathname : '';
      if (ref.startsWith('/theme2')) store.setShopOrigin('theme2');
      else if (ref.startsWith('/theme3')) store.setShopOrigin('theme3');
    } catch {
      // ignore
    }
  }
  document.documentElement.dataset.siteTheme = store.shopOrigin === 'theme2' ? 'theme2' : 'theme1';
})();

function storefrontUrls() {
  const origin = store.shopOrigin;
  if (demo) {
    return origin === 'theme2'
      ? { home: '../', products: '../', articles: '../theme1/articles.html?from=theme2' }
      : { home: '../theme1/', products: '../theme1/#catalogue', articles: '../theme1/articles.html?from=theme1' };
  }
  if (origin === 'theme2') return { home: '/theme2/', products: '/theme2/', articles: '/articles?from=theme2' };
  if (origin === 'theme3') return { home: '/theme3/', products: '/theme3/', articles: '/articles?from=theme3' };
  return { home: '/', products: '/#catalogue', articles: '/articles?from=theme1' };
}
const pinSupported = Boolean(globalThis.crypto?.subtle);
const root = /** @type {HTMLElement} */ (document.getElementById('app'));
watchDevice();

let locked = store.pin !== null;
let lastActive = Date.now();
/** Guards against a slow answer drawing over a newer page. */
let navigation = 0;
/** @type {string | null} */
let gateNotice = null;
/**
 * The features of the last answer, so the tab bar is right before the next one arrives.
 * @type {Record<string, boolean> | null}
 */
let features = null;
/** What the last answer granted — the switches and the look — as one comparable line. */
let granted = /** @type {string | null} */ (null);

const grantOf = (/** @type {{ features: Record<string, boolean>, theme: string }} */ me) =>
  `${me.theme}|${Object.keys(me.features).sort().filter((name) => me.features[name]).join(',')}`;

function applyTheme(/** @type {string | null} */ name) {
  const theme = name && Object.hasOwn(THEMES, name) ? name : 'standard';
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEMES[theme]);
}

/** Leaves the account: nothing of the last customer's class stays on the page. */
function forgetAccess() {
  features = null;
  granted = null;
  applyTheme(null);
}

function go(/** @type {string} */ hash) {
  if (location.hash === hash) route();
  else location.hash = hash;
}

async function signOut(/** @type {string | null} */ notice = null) {
  // Best effort: the session is forgotten here whether or not the server hears of it.
  if (store.session) await api.logout().catch(() => {});
  store.signOut();
  locked = false;
  forgetAccess();
  gateNotice = notice;
  go('#/home');
}

function parseHash() {
  const [path, search = ''] = (location.hash.slice(1) || '/home').split('?');
  return { path, query: new URLSearchParams(search) };
}

async function route() {
  const ticket = (navigation += 1);
  window.scrollTo(0, 0);

  // Back from Google (ADR 030): the ticket leaves the address before anything else.
  if (parseHash().path === '/google') {
    const { query } = parseHash();
    history.replaceState(null, '', location.pathname + location.search);
    const { next, notice } = await backFromGoogle(api, query, (session) => {
      store.signIn(session);
      lastActive = Date.now();
    });
    if (notice && store.session) toast(notice);
    else gateNotice = notice;
    go(next);
    return;
  }

  if (!store.session) {
    mount(root, activateScreen({
      api,
      demo,
      shop: storefrontUrls(),
      notice: gateNotice,
      onActivated: (session) => {
        gateNotice = null;
        store.signIn(session);
        lastActive = Date.now();
        route();
      },
    }));
    return;
  }

  if (!pinSupported && store.pin) store.setPin(null);
  if (pinSupported && !store.pin && !store.pinOffered) {
    mount(root, pinOfferScreen({
      onSet: (record) => { store.setPin(record); route(); },
      onSkip: () => { store.declinePin(); route(); },
    }));
    return;
  }

  if (locked && store.pin) {
    mount(root, lockScreen({
      pin: store.pin,
      onUnlocked: () => { locked = false; lastActive = Date.now(); route(); },
      onLockedOut: (notice) => signOut(notice),
    }));
    return;
  }

  const { path, query } = parseHash();
  let match = null;
  let screen = null;
  for (const [pattern, candidate] of ROUTES) {
    match = pattern.exec(path);
    if (match) {
      screen = candidate;
      break;
    }
  }
  if (!screen) {
    go('#/home');
    return;
  }

  const content = h('main', { class: 'content', 'aria-busy': 'true' }, skeleton());
  const header = h('header', { class: 'top no-print' });
  const siteBar = h('header', { class: 'site-bar no-print' });
  const banner = h('div', { class: 'no-print' });
  drawHeader(header, screen, 0);
  drawSiteBar(siteBar, screen.tab, 0);
  const tabs = h('div', { class: 'no-print' }, tabBar(screen.tab));
  mount(root, siteBar, demoBar(), header, banner, content, tabs);

  try {
    const me = await api.me();
    if (ticket !== navigation) return;
    // The owner may have changed this customer's class since the last answer:
    // the look and the tabs follow at once, and the customer is told why.
    const grant = grantOf(me);
    if (granted !== null && granted !== grant) toast(S.app.accessChanged);
    granted = grant;
    applyTheme(me.theme);
    store.setTheme(me.theme);
    drawHeader(header, screen, me.unread_notifications);
    features = me.features;
    drawSiteBar(siteBar, screen.tab, me.unread_notifications);
    mount(tabs, tabBar(screen.tab));

    // A personal buyer gives their details first, once (ADR 017 §1).
    if (me.account_kind === 'personal' && me.profile_complete === false && screen !== profile) {
      go('#/profile');
      return;
    }

    // A part this customer's class does not have is not reachable by its address
    // either. The server refuses it too; this only saves the customer an error page.
    if (screen.needs && !me.features[screen.needs]) {
      go('#/more');
      return;
    }

    const awaiting = me.features.acknowledgement && me.features.account ? me.awaiting_acknowledgement : [];
    // A new invoice opens first, once; after that the banner keeps saying so.
    const fresh = awaiting.find((t) => !store.wasShown(t.id));
    if (fresh && screen !== documentScreen) {
      store.markShown(fresh.id);
      go(`#/doc/${encodeURIComponent(fresh.id)}`);
      return;
    }
    if (screen === documentScreen && match?.[1]) store.markShown(decodeURIComponent(match[1]));
    if (awaiting.length > 0) {
      mount(banner, h('a', { class: 'banner', href: `#/doc/${encodeURIComponent(awaiting[0].id)}` }, h('span', null, S.banner.awaiting(awaiting.length)), h('strong', null, S.banner.open)));
    }

    const node = await screen.render(
      { api, store, me, go, reload: route, signOut: () => signOut(), pinSupported, version: config.appVersion, demo, shop: storefrontUrls() },
      { id: match?.[1] ? decodeURIComponent(match[1]) : null, query },
    );
    if (ticket !== navigation) return;
    mount(content, node);
  } catch (failure) {
    if (ticket !== navigation) return;
    if (failure instanceof ApiError && failure.sessionEnded) {
      store.signOut();
      locked = false;
      forgetAccess();
      gateNotice = S.app.sessionEnded;
      route();
      return;
    }
    mount(content, errorView(failure));
  } finally {
    content.removeAttribute('aria-busy');
  }
}

/**
 * Asks again what this customer has, without a navigation, and redraws the page
 * only if it changed — so an approval reaches a portal that is simply left open,
 * and a customer who is typing is not interrupted for nothing.
 */
async function checkAccess() {
  if (!store.session || locked || granted === null || document.visibilityState !== 'visible') return;
  const before = navigation;
  try {
    const me = await api.me();
    if (before === navigation && grantOf(me) !== granted) route();
  } catch {
    // The next page the customer opens will say what is wrong.
  }
}

/** The fake server's notice, and — signed in — the owner's approval to try by hand. */
function demoBar() {
  if (!mock) return null;
  const token = store.session?.token ?? null;
  const approved = mock.demo.approved(token);
  return h(
    'div',
    { class: 'demo-bar no-print' },
    h('span', null, S.app.demo),
    h(
      'button',
      {
        type: 'button',
        onclick: () => {
          mock.demo.setApproved(token, !approved);
          checkAccess();
        },
      },
      approved ? S.app.demoRevoke : S.app.demoApprove,
    ),
  );
}

/** @param {HTMLElement} header @param {import('./screens/parts.js').Screen} screen @param {number} unread */
function drawHeader(header, screen, unread) {
  mount(
    header,
    screen.back ? h('a', { class: 'icon-btn', href: screen.back, 'aria-label': S.app.back }, icon('back')) : h('span', { class: 'brand' }, S.app.name),
    h('h1', null, screen.title),
    h(
      'a',
      { class: 'icon-btn', href: '#/inbox', 'aria-label': S.nav.inbox },
      icon('bell'),
      unread > 0 ? h('span', { class: 'badge' }, faDigits(unread > 9 ? '9+' : unread)) : null,
    ),
  );
}

/**
 * The site's own bar, drawn only on a desktop (ADR 016 §6): the name back to the
 * shop front, the portal's tabs, the site's pages, and the bell. No «back to the
 * site» button: this already is the site.
 * @param {HTMLElement} bar @param {string | null} active @param {number} unread
 */
function drawSiteBar(bar, active, unread) {
  const links = storefrontUrls();
  mount(
    bar,
    h(
      'div',
      { class: 'site-bar-in' },
      h('a', { class: 'site-brand', href: links.home }, S.app.name),
      h(
        'nav',
        { class: 'site-tabs' },
        TABS.filter(([, , , feature]) => feature === null || !features || features[feature]).map(([name, href, label]) =>
          h('a', { class: name === active ? 'active' : '', href, 'aria-current': name === active ? 'page' : null }, label),
        ),
      ),
      h(
        'div',
        { class: 'site-links' },
        h('a', { href: links.products }, S.nav.products),
        h('a', { href: links.articles }, S.nav.articles),
        h(
          'a',
          { class: 'icon-btn', href: '#/inbox', 'aria-label': S.nav.inbox },
          icon('bell'),
          unread > 0 ? h('span', { class: 'badge' }, faDigits(unread > 9 ? '9+' : unread)) : null,
        ),
      ),
    ),
  );
}

function tabBar(/** @type {string | null} */ active) {
  return h(
    'nav',
    { class: 'tabs no-print' },
    TABS.filter(([, , , feature]) => feature === null || !features || features[feature]).map(([name, href, label]) =>
      h('a', { class: name === active ? 'active' : '', href, 'aria-current': name === active ? 'page' : null }, icon(name), h('span', null, label)),
    ),
  );
}

/** DEFAULTS · Loading: a skeleton where a list is coming. */
function skeleton() {
  return h('div', { class: 'stack', 'aria-label': S.app.loading }, h('div', { class: 'skeleton tall' }), h('div', { class: 'skeleton' }), h('div', { class: 'skeleton' }));
}

/** Never the exception's own text (DEFAULTS · Error text): a Persian sentence and a way on. */
function errorView(/** @type {unknown} */ failure) {
  const notFound = failure instanceof ApiError && failure.status === 404;
  const text =
    failure instanceof NetworkError ? S.app.offline : failure instanceof ApiError && failure.messageFa ? failure.messageFa : notFound ? S.app.notFound : S.app.failed;
  if (!(failure instanceof ApiError) && !(failure instanceof NetworkError)) console.error(failure);
  return h(
    'div',
    { class: 'empty' },
    h('p', null, text),
    notFound ? h('a', { class: 'btn btn-primary', href: '#/home' }, S.nav.home) : h('button', { class: 'btn btn-primary', type: 'button', onclick: route }, S.app.retry),
  );
}

window.addEventListener('hashchange', route);
for (const event of ['pointerdown', 'keydown', 'scroll']) {
  window.addEventListener(event, () => { lastActive = Date.now(); }, { passive: true, capture: true });
}
function lockIfIdle() {
  if (store.session && store.pin && !locked && Date.now() - lastActive > IDLE_LOCK_MS) {
    locked = true;
    route();
  }
}
setInterval(lockIfIdle, 15_000);
setInterval(checkAccess, ACCESS_CHECK_MS);
// A phone suspends timers in the background; coming back is when idleness is
// noticed, and when a change made meanwhile is picked up.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    lockIfIdle();
    checkAccess();
  }
});

// A secure page only (HTTPS, or this computer): the worker is what makes the app installable.
if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// `?demo` opens the sample account straight away. It exists only while there is no server.
if (demo && !store.session && new URLSearchParams(location.search).has('demo')) {
  try {
    await api.requestCode('09120000000');
    const activated = await api.verifyCode('09120000000', '12345', S.activate.deviceLabel);
    store.signIn({ token: activated.session_token, phone: '09120000000' });
    store.declinePin();
  } catch {
    // The gate is still there to use by hand.
  }
}

applyTheme(store.session ? store.theme : null);
route();
