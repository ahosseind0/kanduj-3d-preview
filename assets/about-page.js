// The «قصه‌ی کندوج» page (/about): what Kanduj means, why buy here, and the
// buyer web app showcase — moved off the home page so `/` stays a clean 2-act
// flagship (cinema hero + horizontal lookbook).

import { content as C } from './content.js';
import { h, money } from './dom.js';
import { bar, brandMark, footer, tabbar } from './frame.js';
import { backToStoreLabel, catalogueUrl, homeUrl, portalUrl } from './site-context.js';

const root = /** @type {HTMLElement} */ (document.getElementById('site'));
document.body.classList.add('front', 'is-reading', 'is-about');
document.title = `${C.about.title} — ${C.brand}`;

function head() {
  return h(
    'section',
    { class: 'page-head' },
    h(
      'div',
      { class: 'wrap page-head-row' },
      h('a', { class: 'back', href: homeUrl() }, h('span', { 'aria-hidden': 'true' }, '→ '), backToStoreLabel()),
      h('div', { class: 'about-emblem', 'aria-hidden': 'true' }, brandMark('about-mark')),
      h('span', { class: 'eyebrow' }, C.about.eyebrow),
      h('h1', null, C.about.title),
      h('p', { class: 'lead' }, C.about.lead),
    ),
  );
}

function story() {
  return h(
    'section',
    { class: 'wrap why', id: 'why' },
    h(
      'div',
      { class: 'why-story' },
      h(
        'div',
        { class: 'why-text' },
        h('h2', null, C.why.title),
        h('p', { class: 'lead' }, C.why.body),
        h('div', { class: 'why-meaning' }, h('h3', null, C.why.meaningTitle), h('p', null, C.why.meaning)),
      ),
      h(
        'ol',
        { class: 'stack' },
        C.points.map((point, index) =>
          h(
            'li',
            { class: `pill pill-${index + 1}` },
            h('span', { class: 'pill-mark', 'aria-hidden': 'true' }, money(index + 1)),
            h('div', null, h('h3', null, point.title), h('p', null, point.body)),
          ),
        ),
      ),
    ),
    h(
      'div',
      { class: 'why-app' },
      h(
        'div',
        { class: 'install' },
        h('div', null, h('strong', null, C.app.installTitle), h('p', null, C.app.installBody)),
        h(
          'div',
          { class: 'install-links' },
          h('a', { class: 'btn btn-pill btn-dark', href: portalUrl() }, C.app.install),
          h('a', { class: 'btn btn-pill btn-quiet-dark', href: catalogueUrl() }, backToStoreLabel()),
        ),
        h('small', { class: 'install-how' }, C.app.installHow),
      ),
      h(
        'div',
        { class: 'phones', 'aria-label': C.app.title },
        C.app.screens.map((screen, index) =>
          h(
            'figure',
            { class: `phone phone-${index + 1}` },
            h(
              'div',
              { class: 'phone-body' },
              h('span', { class: 'phone-notch', 'aria-hidden': 'true' }),
              h('img', { src: `/assets/media/app/${screen.file}.png`, alt: screen.caption, loading: 'lazy', decoding: 'async' }),
            ),
            h('figcaption', null, screen.caption),
          ),
        ),
      ),
    ),
  );
}

root.replaceChildren(bar(), h('main', null, head(), story()), footer(), tabbar('about'));
