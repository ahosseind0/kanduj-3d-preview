// The pieces a product is drawn with, on the home page and on its own page:
// its picture or its pictures, its pack, and its price.

import { content as C } from './content.js';
import { attachImage, h, money, quantity } from './dom.js';

/**
 * A picture when its file exists, and a quiet placeholder until it does — so
 * renders can be dropped into assets/media/ without touching the page.
 * @param {string | null} src @param {string} alt @param {string} fallback
 */
export function picture(src, alt, fallback) {
  const frame = h('div', { class: 'picture' }, h('span', { class: 'picture-note' }, fallback));
  if (src) attachImage(frame, src, { alt });
  return frame;
}

/**
 * A product's pictures side by side: the visitor swipes, or drags, left and
 * right; they never turn by themselves. One picture is the plain frame.
 * @param {string[]} sources @param {string} alt @param {string} fallback
 */
export function gallery(sources, alt, fallback) {
  if (sources.length < 2) return picture(sources[0] ?? null, alt, fallback);
  const strip = h(
    'div',
    { class: 'gallery-strip' },
    sources.map((src, idx) => h('img', { src, alt, loading: idx === 0 ? 'eager' : 'lazy', decoding: 'async', draggable: 'false' })),
  );
  const dots = sources.map((_, index) => h('span', { class: `gallery-dot${index === 0 ? ' is-on' : ''}` }));
  strip.addEventListener('scroll', () => {
    const at = Math.round(Math.abs(strip.scrollLeft) / Math.max(1, strip.clientWidth));
    dots.forEach((dot, index) => dot.classList.toggle('is-on', index === at));
  }, { passive: true });
  return h('div', { class: 'picture gallery' }, strip, h('div', { class: 'gallery-dots', 'aria-hidden': 'true' }, dots));
}

/** «کیسه‌ی ۱۰ کیلوگرمی» for a product sold in packs; nothing for one that is not. */
export function packLine(/** @type {any} */ product) {
  if (!product.pack_unit || !product.pack_content_milli) return null;
  return `${product.pack_unit}‌ی ${quantity(product.pack_content_milli)} ${product.unit}ی`;
}

/** The price of what is bought — a whole bag — large; the price of one unit small under it. */
export function priceOf(/** @type {any} */ product) {
  const packed = product.pack_unit && product.pack_content_milli;
  const bag = (/** @type {number} */ unitPrice) => (packed ? Math.round((unitPrice * product.pack_content_milli) / 1000) : unitPrice);
  const festive = typeof product.festival_price === 'number' && product.festival_price < product.list_price;
  const unitPrice = festive ? product.festival_price : product.list_price;
  return h(
    'div',
    { class: 'price' },
    festive ? h('s', { class: 'price-was num' }, `${money(bag(product.list_price))} ${C.catalogue.rial}`) : null,
    h('span', { class: 'price-main' }, h('strong', { class: 'num' }, money(bag(unitPrice))), ` ${C.catalogue.rial}`, packed ? h('span', { class: 'price-of' }, ` / ${product.pack_unit}`) : h('span', { class: 'price-per' }, ` / ${product.unit}`)),
    packed ? h('small', { class: 'price-unit' }, `${C.catalogue.per} ${product.unit} ${money(unitPrice)} ${C.catalogue.rial}`) : null,
  );
}
