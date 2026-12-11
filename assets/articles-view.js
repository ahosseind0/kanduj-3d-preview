// How an article looks: as a card (on the home page and in the list) and as
// a page of its own. Supports full SEO blocks: headings, paragraphs,
// ingredients, steps, lists, tips, comparison tables, FAQ accordions, and
// contextual links to Kanduj rice products.

import { content as C } from './content.js';
import { attachImage, h, faDigits } from './dom.js';
import { svg } from './frame.js';
import { articlesUrl, assetUrl, productUrl } from './site-context.js';

/** Static product catalog metadata for contextual internal linking inside articles. */
const PRODUCT_CARDS = {
  'p-rice': { name: 'برنج طارم هاشمی', origin: 'فریدونکنار · کشت اول', tag: 'عطر تند و اصیل · ۲٫۲× ری', img: '/assets/media/products/p-rice.webp' },
  'p-rice-sadri': { name: 'برنج صدری دم‌سیاه', origin: 'آستانه اشرفیه · گیلان', tag: 'ممتاز مهمانی · ۲٫۳× ری', img: '/assets/media/products/p-rice-sadri.webp' },
  'p-rice-hashemi-ekstra': { name: 'برنج هاشمی درجه‌یک', origin: 'رشت · الک‌شده و بوجاری', tag: 'صفر نیم‌دانه · یکدست', img: '/assets/media/products/p-rice-hashemi-ekstra.webp' },
  'p-rice-anbarbu': { name: 'برنج عنبربو', origin: 'خوزستان · برداشت تازه', tag: 'طبع گرم · عالی برای کته', img: '/assets/media/products/p-rice-anbarbu.webp' },
  'p-rice-khoshpokht': { name: 'برنج خوش‌پخت', origin: 'مازندران · سورت لیزری', tag: 'مقاوم به شفته · روزمره', img: '/assets/media/products/p-rice-khoshpokht.webp' },
};

/** A drawn mark for each kind of article, until it has a picture of its own. */
const MARKS = {
  'آموزش پخت': 'M4 12h16a8 8 0 0 1-16 0zM2 12h20M9 4c0 1.5 1 1.5 1 3M13 3c0 1.5 1 1.5 1 3',
  'نگهداری': 'M7 3h10v4H7zM5 7h14v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1zM9 12h6',
  'راهنمای خرید': 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5',
};
const TONES = ['tone-1', 'tone-2', 'tone-3'];

/** The cover: the article's picture when there is one, a drawn one until then. */
function cover(/** @type {any} */ article, /** @type {number} */ index, eager = false) {
  const frame = h(
    'div',
    { class: `cover ${TONES[index % TONES.length]}` },
    h('span', { class: 'cover-mark' }, svg(MARKS[/** @type {keyof typeof MARKS} */ (article.kind)] ?? MARKS['آموزش پخت'])),
  );
  attachImage(frame, assetUrl(`/assets/media/articles/${article.slug}.webp`), { alt: article.title, eager });
  return frame;
}

const minutes = (/** @type {any} */ article) => `${faDigits(article.minutes)} ${C.reading.minutes}`;

/** One article as a card that opens it. */
export function articleCard(/** @type {any} */ article, /** @type {number} */ index = 0) {
  return h(
    'a',
    { class: 'card', href: articlesUrl(article.slug) },
    cover(article, index),
    h(
      'div',
      { class: 'card-body' },
      h('div', { class: 'card-meta' }, h('span', { class: 'chip chip-good' }, article.kind), h('span', { class: 'muted small' }, minutes(article))),
      h('h3', null, article.title),
      h('p', { class: 'muted' }, article.summary),
      h('span', { class: 'card-go' }, C.reading.read, h('span', { 'aria-hidden': 'true' }, ' ←')),
    ),
  );
}

/** The body of an article, part by part. */
function part(/** @type {any} */ block) {
  if (block.h) return h('h2', null, block.h);
  if (block.p) return h('p', null, block.p);
  if (block.ingredients) {
    return h(
      'div',
      { class: 'ingredients' },
      h('h2', null, C.reading.ingredients),
      h('ul', null, block.ingredients.map((/** @type {string} */ line) => h('li', null, line))),
    );
  }
  if (block.steps) {
    return h(
      'div',
      { class: 'method' },
      h('h2', null, C.reading.method),
      h(
        'ol',
        { class: 'method-steps' },
        block.steps.map((/** @type {string} */ line, /** @type {number} */ i) =>
          h('li', null, h('span', { class: 'step-mark', 'aria-hidden': 'true' }, faDigits(i + 1)), h('p', null, line)),
        ),
      ),
    );
  }
  if (block.list) return h('ul', { class: 'plain-list' }, block.list.map((/** @type {string} */ line) => h('li', null, line)));
  if (block.tip) return h('aside', { class: 'tip' }, h('strong', null, C.reading.tip), h('p', null, block.tip));
  if (block.table && Array.isArray(block.table.headers) && Array.isArray(block.table.rows)) {
    return h(
      'div',
      { class: 'article-table-wrap' },
      h(
        'table',
        { class: 'article-table' },
        h('thead', null, h('tr', null, block.table.headers.map((/** @type {string} */ th) => h('th', { scope: 'col' }, th)))),
        h(
          'tbody',
          null,
          block.table.rows.map((/** @type {string[]} */ row) => h('tr', null, row.map((cell) => h('td', null, cell)))),
        ),
      ),
    );
  }
  if (Array.isArray(block.faq) && block.faq.length) {
    return h(
      'div',
      { class: 'article-faq' },
      block.faq.map((/** @type {{ q: string, a: string }} */ item, /** @type {number} */ idx) =>
        h(
          'details',
          { class: 'article-faq-item', open: idx === 0 },
          h('summary', null, item.q),
          h('p', null, item.a),
        ),
      ),
    );
  }
  if (Array.isArray(block.relatedProducts) && block.relatedProducts.length) {
    const cards = block.relatedProducts
      .map((/** @type {string} */ id) => {
        const meta = PRODUCT_CARDS[/** @type {keyof typeof PRODUCT_CARDS} */ (id)];
        if (!meta) return null;
        return h(
          'a',
          { class: 'article-prod-card', href: productUrl(id) },
          h('img', { src: assetUrl(meta.img), alt: meta.name, loading: 'lazy', decoding: 'async' }),
          h(
            'div',
            { class: 'article-prod-info' },
            h('strong', null, meta.name),
            h('small', null, meta.origin),
            h('span', null, `${meta.tag} ←`),
          ),
        );
      })
      .filter(Boolean);
    if (!cards.length) return null;
    return h(
      'section',
      { class: 'article-products', 'aria-label': 'برنج‌های پیشنهادی مرتبط' },
      h('h2', null, 'برنج‌های پیشنهادی کندوج برای این راهنما'),
      h('div', { class: 'article-prod-grid' }, ...cards),
    );
  }
  return null;
}

/** An article as a page: a dark head, the cover, the text and a few more to read. */
export function articlePage(/** @type {any} */ article, /** @type {any[]} */ all) {
  const facts = [
    minutes(article),
    article.serves ? `${C.reading.serves} ${faDigits(article.serves)} ${C.reading.people}` : null,
    article.time ? `${C.reading.time}: ${article.time}` : null,
    article.author ? article.author : null,
  ].filter(Boolean);
  const index = all.indexOf(article);
  const others = all.filter((a) => a !== article).slice(0, 3);
  return [
    h(
      'section',
      { class: 'page-head' },
      h(
        'div',
        { class: 'wrap page-head-row' },
        h('a', { class: 'back', href: articlesUrl() }, h('span', { 'aria-hidden': 'true' }, '→ '), C.reading.back),
        h('span', { class: 'eyebrow' }, article.kind),
        h('h1', null, article.title),
        h('p', { class: 'lead' }, article.summary),
        h('div', { class: 'facts' }, facts.map((fact) => h('span', null, fact))),
      ),
    ),
    h('article', { class: 'wrap article' }, cover(article, index, true), h('div', { class: 'article-body' }, article.blocks.map(part))),
    others.length
      ? h('section', { class: 'wrap section reading' }, h('h2', null, C.reading.more), h('div', { class: 'cards' }, others.map((a) => articleCard(a, all.indexOf(a)))))
      : null,
  ];
}
