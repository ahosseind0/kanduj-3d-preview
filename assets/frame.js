// What every page of the shop front has around it: the bar at the top, the
// official Kanduj emblem, the footer, and on a phone the bar of tabs at the
// bottom. The links are written from the root (`/#catalogue`), so they work
// the same from an article, product, info, or about page.

import { content as C } from './content.js';
import { h } from './dom.js';
import { cartButton } from './cart.js';
import { showAccount } from './account.js';
import { pwaInstallButton } from './pwa-install.js';
import {
  IS_GH_PREVIEW,
  aboutUrl,
  articlesUrl,
  catalogueUrl,
  checkoutUrl,
  homeUrl,
  infoUrl,
  otherSiteSwitch,
  portalUrl,
} from './site-context.js';

/** Over how many pixels of scrolling the bar's shade changes, at the photograph's end. */
const SHADE_STRETCH = 240;

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * The official Kanduj emblem: Gilan thatched wooden stilt hut (کلبه‌ی گالی‌پوش
 * سرِ زمین) with crossed ridge poles, open golden veranda cradling a single rice
 * grain, tall stilts, and calm paddy water reflection lines.
 * Pure SVG DOM (zero innerHTML, CSP-safe) styled via `--mark-ink` and `--mark-gold`.
 * @param {string} [className]
 */
export function brandMark(className = 'brand-mark') {
  const mark = document.createElementNS(SVG_NS, 'svg');
  mark.setAttribute('viewBox', '0 0 180 165');
  mark.setAttribute('fill', 'none');
  mark.setAttribute('class', className);
  mark.setAttribute('aria-hidden', 'true');

  /** @param {string} tag @param {Record<string, string>} attrs */
  const el = (tag, attrs) => {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    mark.append(node);
  };

  // Crossed golden wooden ridge poles
  el('path', { d: 'M68 18L78 32M79 18L69 32M106 26L114 38M115 27L107 38', stroke: 'var(--mark-gold, #c6a45e)', 'stroke-width': '2.4', 'stroke-linecap': 'round' });
  el('path', { d: 'M74 25L110 33M73 30L109 38', stroke: 'var(--mark-gold, #c6a45e)', 'stroke-width': '2.2', 'stroke-linecap': 'round' });
  // Sweeping concave thatched roof
  el('path', { d: 'M72 31C65 57 46 83 14 96C34 96 57 92 77 83C86 93 109 98 142 95C122 81 112 60 107 38', stroke: 'var(--mark-ink, #f6f2ea)', 'stroke-width': '3', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  el('path', { d: 'M77 32C82 56 95 82 131 94', stroke: 'var(--mark-ink, #f6f2ea)', 'stroke-width': '2.4', 'stroke-linecap': 'round' });
  el('path', { d: 'M69 42C60 65 44 82 25 93M72 52C64 71 52 84 38 92M90 41C97 62 108 78 130 91M99 39C106 59 116 74 137 91', stroke: 'var(--mark-ink, #f6f2ea)', 'stroke-width': '1.5', 'stroke-linecap': 'round' });
  // Open wooden veranda & single glowing golden rice grain in doorway
  el('path', { d: 'M38 94V119M53 92V119M69 87V119M87 90V119M101 94V119M114 95V119M126 96V119', stroke: 'var(--mark-gold, #c6a45e)', 'stroke-width': '1.9', 'stroke-linecap': 'round' });
  el('path', { d: 'M38 109H53M69 109H126', stroke: 'var(--mark-gold, #c6a45e)', 'stroke-width': '1.9', 'stroke-linecap': 'round' });
  el('path', { d: 'M61 97.5C63.8 100.3 63.8 104.5 61 106.8C58.2 104.5 58.2 100.3 61 97.5Z', fill: 'var(--mark-gold, #c6a45e)' });
  // Timber deck & stilts
  el('rect', { x: '34', y: '119', width: '96', height: '4.8', rx: '1.5', stroke: 'var(--mark-gold, #c6a45e)', 'stroke-width': '2.2' });
  el('path', { d: 'M41 123.8V147M48 123.8V147M65 123.8V147M84 123.8V154M90 123.8V154M109 123.8V147M122 123.8V147', stroke: 'var(--mark-gold, #c6a45e)', 'stroke-width': '2.2', 'stroke-linecap': 'round' });
  // Flooded paddy water reflections
  el('path', { d: 'M18 148H68M80 148H116M126 148H162', stroke: 'var(--mark-ink, #f6f2ea)', 'stroke-width': '1.9', 'stroke-linecap': 'round' });
  el('path', { d: 'M38 154.5H78M94 154.5H138', stroke: 'var(--mark-ink, #f6f2ea)', 'stroke-opacity': '0.52', 'stroke-width': '1.6', 'stroke-linecap': 'round' });
  el('path', { d: 'M62 160.5H112', stroke: 'var(--mark-gold, #c6a45e)', 'stroke-opacity': '0.82', 'stroke-width': '1.6', 'stroke-linecap': 'round' });

  return mark;
}

/** On the home page the brand returns to Act 0 / top; from other pages it navigates to `/`. */
function toTheTop(/** @type {MouseEvent} */ event) {
  if (location.pathname !== '/' || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  history.replaceState(null, '', '/');
  window.scrollTo({ top: 0 });
}

/**
 * The bar: on the home page (`opts.home`), a centered 3-column classic flagship
 * header; on all other pages, the matching dark-emerald bar with the official emblem.
 * @param {boolean} [solid]
 * @param {{ home?: boolean, onAct?: (act: number) => void }} [opts]
 */
export function bar(solid = false, opts = {}) {
  const isHome = Boolean(opts.home);
  const onAct = opts.onAct;
  const brandLink = h(
    'a',
    {
      class: 'brand brand-lockup',
      href: homeUrl(),
      onclick: (/** @type {MouseEvent} */ event) => {
        if (isHome && onAct && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
          event.preventDefault();
          onAct(0);
          return;
        }
        toTheTop(event);
      },
    },
    brandMark('brand-mark'),
    h('span', { class: 'brand-words' }, h('strong', null, C.brand), h('small', null, C.tagline)),
  );

  const sw = otherSiteSwitch();
  const nav = isHome
    ? h(
        'nav',
        { class: 'bar-links', 'aria-label': C.brand },
        h('button', { type: 'button', class: 'nav-act is-on', 'data-act': '0', onclick: () => onAct?.(0) }, C.nav.paddy),
        h('button', { type: 'button', class: 'nav-act', 'data-act': '1', onclick: () => onAct?.(1) }, C.nav.catalogue),
        h('a', { href: articlesUrl() }, C.nav.articles),
        h('a', { href: infoUrl() }, C.nav.info),
        h('a', { href: aboutUrl() }, C.nav.about),
        pwaInstallButton('pwa-nav-tab', 'نصب نرم‌افزار'),
      )
    : h(
        'nav',
        { class: 'bar-links', 'aria-label': C.brand },
        h('a', { href: catalogueUrl() }, C.nav.catalogue),
        h('a', { href: articlesUrl() }, C.nav.articles),
        h('a', { href: infoUrl() }, C.nav.info),
        h('a', { href: aboutUrl() }, C.nav.about),
        pwaInstallButton('pwa-nav-tab', 'نصب نرم‌افزار'),
      );

  const end = isHome
    ? h('div', { class: 'bar-end' }, pwaInstallButton('pwa-nav-tab pwa-mobile-only', 'نصب نرم‌افزار'), h('a', { class: 'nav-account', href: sw.href }, sw.label), h('a', { class: 'nav-account', href: portalUrl() }, C.hero.secondary), cartButton(true))
    : h('div', { class: 'bar-end' }, pwaInstallButton('pwa-nav-tab pwa-mobile-only', 'نصب نرم‌افزار'), h('a', { class: 'btn btn-pill btn-light', href: sw.href }, sw.label), cartButton(), h('a', { class: 'btn btn-pill btn-light', href: portalUrl() }, C.hero.secondary));

  const node = h(
    'header',
    { class: `bar${solid ? ' is-solid is-fixed-solid' : ''}${isHome ? ' is-home-bar' : ''}` },
    isHome
      ? h('div', { class: 'home-bar-row' }, nav, brandLink, end)
      : h('div', { class: 'wrap bar-row' }, brandLink, nav, end),
  );

  // Once the page is drawn, a signed-in buyer sees their own name, not «ورود».
  setTimeout(showAccount, 0);
  const help = assistant();
  if (help) document.body.append(help);

  if (!solid && !isHome) {
    let queued = false;
    const look = () => {
      queued = false;
      const photo = document.querySelector('.film-frame') ?? document.getElementById('top');
      const left = photo ? photo.getBoundingClientRect().bottom - node.offsetHeight : SHADE_STRETCH - window.scrollY;
      const past = Math.min(1, Math.max(0, 1 - left / SHADE_STRETCH));
      node.style.setProperty('--past', String(past));
      node.classList.toggle('is-solid', past === 1);
    };
    window.addEventListener(
      'scroll',
      () => {
        if (!queued) {
          queued = true;
          requestAnimationFrame(look);
        }
      },
      { passive: true },
    );
    look();
  }
  return node;
}

/**
 * The foot of every inner page: official Kanduj emblem, shop links, guides,
 * contact (only once filled in), and trust seal (only once filled in).
 */
export function footer() {
  const F = C.foot;
  const contact = /** @type {[string, string][]} */ ([
    [F.phone, C.contact.phone],
    [F.address, C.contact.address],
    [F.hours, C.contact.hours],
  ]).filter(([, value]) => value);
  const column = (/** @type {string} */ title, /** @type {any[]} */ items) => h('div', { class: 'foot-col' }, h('h3', null, title), ...items);
  const link = (/** @type {string} */ href, /** @type {string} */ label) => h('a', { href }, label);
  return h(
    'footer',
    { class: 'foot foot-full' },
    h(
      'div',
      { class: 'wrap foot-grid' },
      h(
        'div',
        { class: 'foot-col foot-brand' },
        h('div', { class: 'foot-brand-head' }, brandMark('foot-mark'), h('strong', null, C.brand)),
        h('p', null, F.about),
      ),
      column(F.shop, [link(catalogueUrl(), C.nav.catalogue), link(checkoutUrl('cart'), C.cart.title), link(portalUrl(), C.hero.secondary)]),
      column(F.guide, [link(articlesUrl(), C.nav.articles), link(aboutUrl(), C.nav.about), link(infoUrl(), C.nav.info)]),
      contact.length ? column(F.contact, contact.map(([label, value]) => h('p', null, h('span', { class: 'foot-label' }, `${label}: `), value))) : null,
      C.contact.trust ? column(F.trust, [h('div', { class: 'foot-seal', 'aria-label': F.trust }, C.contact.trust)]) : null,
    ),
    h(
      'div',
      { class: 'wrap foot-bottom' },
      h('small', null, C.footer),
      h('a', { class: 'foot-top', href: '#top' }, F.top, ' ↑'),
    ),
  );
}

/**
 * On a phone, the way around the page is a bar of tabs at the bottom, within
 * reach of a thumb. `here` marks a tab as the current place from the start.
 * @param {string | null} [here] 'top' | 'catalogue' | 'articles' | 'info' | 'about'
 */
export function tabbar(here = null) {
  const tab = (/** @type {string} */ href, /** @type {string} */ part, /** @type {string} */ label, /** @type {string} */ path) =>
    h('a', { href, 'data-for': part, 'aria-current': part === here ? 'true' : null }, svg(path), h('span', null, label));
  return h(
    'nav',
    { class: 'tabbar', 'aria-label': C.brand },
    tab(homeUrl(), 'top', C.nav.home, 'M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'),
    tab(catalogueUrl(), 'catalogue', C.nav.catalogue, 'M4 7h16l-1.5 12.5a1 1 0 0 1-1 .5H6.5a1 1 0 0 1-1-.5zM9 7V5a3 3 0 0 1 6 0v2'),
    tab(articlesUrl(), 'articles', C.nav.articles, 'M5 4h10l4 4v12H5zM14 4v5h5M8 13h8M8 17h6'),
    tab(infoUrl(), 'info', C.nav.info, 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.5V14M12 17.5v.01'),
    tab(IS_GH_PREVIEW ? checkoutUrl('orders') : portalUrl(), 'account', C.nav.account, 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0'),
  );
}

/** A small line icon; the drawing is ours, written here, never a visitor's text. */
export function svg(/** @type {string} */ path) {
  const icon = document.createElementNS(SVG_NS, 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  const line = document.createElementNS(SVG_NS, 'path');
  line.setAttribute('d', path);
  icon.append(line);
  return icon;
}

const CHAT = 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5';

/**
 * The assistant's place (ADR 026 §5): a round button above the tab bar, and a
 * sheet that asks the server. Nothing at all while it is switched off.
 * @returns {HTMLElement | null}
 */
export function assistant() {
  const A = C.assistant;
  if (!A.on) return null;
  const answer = h('div', { class: 'assist-answer', 'aria-live': 'polite' });
  const question = /** @type {HTMLInputElement} */ (h('input', { class: 'w-input', maxlength: '300', placeholder: A.placeholder, 'aria-label': A.placeholder }));
  const sheet = /** @type {HTMLDialogElement} */ (
    h(
      'dialog',
      { class: 'assist-sheet', 'aria-label': A.title },
      h('div', { class: 'cart-head' }, h('h2', null, A.title), h('button', { class: 'cart-close', type: 'button', 'aria-label': A.close, onclick: () => sheet.close() }, '×')),
      h('p', { class: 'muted' }, A.intro),
      answer,
      h(
        'form',
        {
          class: 'assist-ask',
          onsubmit: async (/** @type {Event} */ event) => {
            event.preventDefault();
            const text = question.value.trim();
            if (!text) return;
            try {
              const response = await fetch('/api/v1/public/assistant', {
                method: 'POST',
                credentials: 'omit',
                headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
                body: JSON.stringify({ question: text }),
              });
              const body = await response.json().catch(() => null);
              answer.textContent = response.ok ? String(body?.answer ?? '') : body?.error?.message_fa ?? A.failed;
            } catch {
              answer.textContent = A.failed;
            }
          },
        },
        question,
        h('button', { class: 'btn btn-pill btn-dark', type: 'submit' }, A.send),
      ),
    )
  );
  return h('div', null, h('button', { class: 'assist-btn', type: 'button', 'aria-label': A.open, onclick: () => sheet.showModal() }, svg(CHAT)), sheet);
}
