// @ts-check
// Bottom «سایر برنج‌های کندوج» recommended-products grid with live prices and origin-preserving URLs.

import { content as C } from '../content.js';
import { faDigits, h, money } from '../dom.js';
import { packLine } from '../product-view.js';
import { productUrl } from '../site-context.js';
import { metaOf, priceBreakdown } from './specs.js';

/** Build a single recommended-product card with photo, origin, availability, bag/kg prices, and CTA. */
function relatedCard(/** @type {any} */ item) {
  const meta = metaOf(item);
  const price = priceBreakdown(item);
  const available = item.availability === 'available';
  const pack = packLine(item) || item.unit || 'کیسهٔ ۱۰ کیلوگرمی';

  const priceBlock = price
    ? h(
        'div',
        { class: 'rel-price' },
        price.festive
          ? h('span', { class: 'rel-discount num' }, `٪${faDigits(price.discountPct)} تخفیف`)
          : null,
        h(
          'div',
          { class: 'rel-price-main num' },
          price.festive ? h('s', { class: 'rel-was' }, money(price.listBagRial)) : null,
          h('strong', null, money(price.bagRial)),
          h('span', null, ` ${C.catalogue.rial}`),
        ),
        h(
          'div',
          { class: 'rel-price-sub num' },
          `${money(price.bagToman)} تومان · کیلویی ${money(price.unitRial)} ریال`,
        ),
      )
    : h('div', { class: 'rel-price' }, h('span', { class: 'muted' }, C.catalogue.askPrice));

  return h(
    'a',
    { class: 'rel-card', href: productUrl(item.id) },
    h(
      'div',
      { class: 'rel-media' },
      item.picture
        ? h('img', { src: item.picture, alt: item.name, decoding: 'async' })
        : h('span', { class: 'rel-fallback' }, String(item.name || 'ک').slice(0, 1)),
      h('span', { class: `rel-badge ${available ? 'is-ok' : 'is-out'}` }, available ? C.catalogue.available : C.catalogue.unavailable),
    ),
    h(
      'div',
      { class: 'rel-body' },
      h('span', { class: 'rel-origin' }, meta.origin),
      h('h3', null, item.name),
      h('p', { class: 'rel-note' }, `${meta.aroma} · ${meta.elongation} · ${pack}`),
      priceBlock,
      h('span', { class: 'rel-go' }, 'مشاهده قیمت و مشخصات ←'),
    ),
  );
}

/** Render the bottom «سایر محصولات کندوج» grid (excludes the currently viewed product). */
export function relatedProductsSection(/** @type {string} */ currentId, /** @type {any[]} */ allItems) {
  const others = (allItems || []).filter((p) => String(p.id) !== String(currentId));
  if (!others.length) return null;
  return h(
    'section',
    { class: 'product-related', 'aria-label': 'سایر برنج‌های کندوج' },
    h(
      'div',
      { class: 'rel-head' },
      h('span', { class: 'kicker' }, 'پیشنهاد کندوج برای مقایسه و خرید'),
      h('h2', null, 'سایر برنج‌های اصیل کندوج'),
      h('p', { class: 'muted' }, 'قیمت روز و مشخصات کامل سایر ارقام برداشت مستقیم کندوج را مقایسه کنید:'),
    ),
    h('div', { class: 'rel-grid' }, ...others.map(relatedCard)),
  );
}
