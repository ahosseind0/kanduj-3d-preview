// The articles page: `/articles` lists them, `/articles/<slug>` shows one.
// The server sends the same page for both; the address says which.

import { content as C } from './content.js';
import { h } from './dom.js';
import { bar, footer, tabbar } from './frame.js';
import { articles } from './articles.js';
import { articleCard, articlePage } from './articles-view.js';
import { articlesUrl, backToStoreLabel, homeUrl } from './site-context.js';

const root = /** @type {HTMLElement} */ (document.getElementById('site'));
document.body.classList.add('front', 'is-reading');

const slug = (location.pathname.match(/^\/articles\/([a-z0-9-]+)$/) ?? [])[1] ?? new URLSearchParams(location.search).get('slug') ?? null;
const article = slug ? articles.find((a) => a.slug === slug) : null;

/** All of them, with a tab per kind. */
function list() {
  const kinds = [...new Set(articles.map((a) => a.kind))];
  const grid = h('div', { class: 'cards' });
  const tabs = h('div', { class: 'tabs', role: 'group' });
  const show = (/** @type {string | null} */ kind) => {
    grid.replaceChildren(...articles.filter((a) => kind === null || a.kind === kind).map((a) => articleCard(a, articles.indexOf(a))));
    tabs.replaceChildren(
      ...[null, ...kinds].map((name) =>
        h('button', { type: 'button', class: `tab${name === kind ? ' is-on' : ''}`, 'aria-pressed': String(name === kind), onclick: () => show(name) }, name ?? C.reading.allKinds),
      ),
    );
  };
  show(null);
  return [
    h('section', { class: 'page-head' }, h('div', { class: 'wrap page-head-row' }, h('a', { class: 'back', href: homeUrl() }, h('span', { 'aria-hidden': 'true' }, '→ '), backToStoreLabel()), h('h1', null, C.reading.pageTitle), h('p', { class: 'lead' }, C.reading.pageBody))),
    h('section', { class: 'wrap section reading' }, tabs, grid),
  ];
}

function missing() {
  return [h('section', { class: 'page-head' }, h('div', { class: 'wrap page-head-row' }, h('h1', null, C.reading.missing), h('a', { class: 'btn btn-pill btn-light', href: articlesUrl() }, C.reading.back)))];
}

document.title = article ? `${article.title} — ${C.brand}` : `${C.reading.pageTitle} — ${C.brand}`;
const body = slug ? (article ? articlePage(article, articles) : missing()) : list();

// One reading of this article, for the home page's «most read» (ADR 017 §2 of the site).
// The server counts an address once a day and keeps nothing else of it.
if (article) {
  fetch(`/api/v1/public/articles/${article.slug}/view`, { method: 'POST', credentials: 'omit', keepalive: true }).catch(() => {});
}
root.replaceChildren(bar(), h('main', null, body), footer(), tabbar('articles'));
