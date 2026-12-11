// The «بیشتر بدانید» page (/info): how special-buyer approval and tiers work.
// Kept on its own page so the shop front stays focused on browsing and buying.

import { content as C } from './content.js';
import { h, money } from './dom.js';
import { bar, footer, tabbar } from './frame.js';
import { backToStoreLabel, catalogueUrl, homeUrl, portalUrl } from './site-context.js';

const root = /** @type {HTMLElement} */ (document.getElementById('site'));
document.body.classList.add('front', 'is-reading');
document.title = `${C.info.title} — ${C.brand}`;

function head() {
  return h(
    'section',
    { class: 'page-head' },
    h(
      'div',
      { class: 'wrap page-head-row' },
      h('a', { class: 'back', href: homeUrl() }, h('span', { 'aria-hidden': 'true' }, '→ '), backToStoreLabel()),
      h('span', { class: 'eyebrow' }, C.info.eyebrow),
      h('h1', null, C.steps.title),
      h('p', { class: 'lead' }, C.info.lead),
    ),
  );
}

function specialGuide() {
  return h(
    'section',
    { class: 'band info-band', id: 'steps' },
    h(
      'div',
      { class: 'wrap section' },
      h(
        'ol',
        { class: 'steps' },
        C.steps.items.map((text, index) => h('li', null, h('span', { class: 'step-mark', 'aria-hidden': 'true' }, money(index + 1)), h('p', null, text))),
      ),
      h('h2', { class: 'tiers-title' }, C.steps.tiersTitle),
      h(
        'div',
        { class: 'tiers' },
        C.steps.tiers.map((tier, index) =>
          h('div', { class: `tier tier-${index + 1}` }, h('strong', null, tier.name), h('span', null, `${C.steps.tiersFrom} ${tier.from}`), h('b', null, tier.early)),
        ),
      ),
      h('p', { class: 'tiers-note' }, C.steps.tiersNote),
      h(
        'div',
        { class: 'info-actions' },
        h('a', { class: 'btn btn-pill btn-light', href: portalUrl('#/level') }, C.steps.action),
        h('a', { class: 'btn btn-pill btn-ghost', href: catalogueUrl() }, backToStoreLabel()),
      ),
    ),
  );
}

root.replaceChildren(bar(), h('main', null, head(), specialGuide()), footer(), tabbar('info'));
