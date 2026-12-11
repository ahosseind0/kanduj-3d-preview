// @ts-check
// Dedicated Product Detail Page orchestrator (/products/<id> & /products/<id>.html).
// Displays gallery, specs, transparent bag/kg/Toman pricing, cart CTA, reviews, and other Kanduj products.

import { content as C } from './content.js';
import { faDigits, h, money } from './dom.js';
import { bar, footer, tabbar } from './frame.js';
import { cartLines, notifyButton, onCartChange, stepper } from './cart.js';
import { gallery, packLine } from './product-view.js';
import { sessionToken } from './account.js';
import {
  assetUrl,
  backToStoreLabel,
  catalogueUrl,
  checkoutUrl,
  homeUrl,
} from './site-context.js';
import { loadProduct, metaOf, priceBreakdown, resolveProductId } from './product/specs.js';
import { notifySignIn, reviewForm, reviewList, stars } from './product/reviews.js';
import { relatedProductsSection } from './product/related.js';

const R = C.reviews;
const root = /** @type {HTMLElement} */ (document.getElementById('site'));
document.body.classList.add('front', 'is-reading');
const id = resolveProductId();

function renderPriceBox(/** @type {any} */ product) {
  const p = priceBreakdown(product);
  if (!p) {
    return h('div', { class: 'product-price-box' }, h('p', { class: 'muted' }, C.catalogue.askPrice));
  }
  return h(
    'div',
    { class: 'product-price-box' },
    p.festive ? h('span', { class: 'product-discount-pill num' }, `٪${faDigits(p.discountPct)} تخفیف جشنواره`) : null,
    h(
      'div',
      { class: 'product-price-main num' },
      p.festive ? h('s', { class: 'price-was' }, `${money(p.listBagRial)} ${C.catalogue.rial}`) : null,
      h('strong', null, money(p.bagRial)),
      h('span', { class: 'price-cur' }, ` ${C.catalogue.rial}`),
      h('span', { class: 'price-unit-tag' }, p.packed ? ` / ${product.pack_unit}` : ` / ${product.unit}`),
    ),
    h(
      'div',
      { class: 'product-price-meta num' },
      h('span', null, `معادل ${money(p.bagToman)} تومان`),
      p.packed ? h('span', null, `کیلویی ${money(p.unitRial)} ریال (${money(p.unitToman)} تومان)`) : null,
      p.perPortionToman ? h('span', null, `هر پُرس حدود ${money(p.perPortionToman)} تومان`) : null,
    ),
  );
}

function renderSpecsGrid(/** @type {ReturnType<typeof metaOf>} */ meta) {
  return h(
    'div',
    { class: 'product-specs-grid' },
    h('div', { class: 'product-spec-cell' }, h('span', null, 'عطر طبیعی'), h('strong', null, meta.aroma)),
    h('div', { class: 'product-spec-cell' }, h('span', null, 'قدکشیدن (ری)'), h('strong', { class: 'num' }, meta.elongation)),
    h('div', { class: 'product-spec-cell' }, h('span', null, 'بافت پخت'), h('strong', null, meta.texture)),
    h('div', { class: 'product-spec-cell' }, h('span', null, 'بهترین پخت'), h('strong', null, meta.cook)),
  );
}

async function draw() {
  const main = h('main', { class: 'wrap product-page' }, h('div', { class: 'skeleton' }));
  root.replaceChildren(bar(true), main, footer(), tabbar('catalogue'));

  let product;
  /** @type {any[]} */
  let allItems = [];
  try {
    const loaded = await loadProduct(id, sessionToken());
    product = loaded.product;
    allItems = loaded.all;
  } catch {
    main.replaceChildren(
      h('p', { class: 'muted' }, R.missing),
      h('a', { class: 'btn btn-pill btn-dark', href: catalogueUrl() }, backToStoreLabel()),
    );
    return;
  }

  const meta = metaOf(product);
  document.title = `${product.name} — قیمت و خرید | ${C.brand}`;

  const summary = h('div', { class: 'rating-summary' });
  const list = h('div');
  const redraw = (/** @type {any} */ p) => {
    summary.replaceChildren(
      ...(p.rating?.count ? [stars(p.rating.average, 'lg')] : []),
      h('strong', null, p.rating?.count ? faDigits(String(p.rating.average)) : R.noneYet),
      h('small', { class: 'muted' }, R.count(faDigits(p.rating?.count ?? 0))),
    );
    list.replaceChildren(reviewList(p));
  };
  redraw(product);

  const available = product.availability === 'available';
  const notifyBox = h('div', { class: 'notify-box' });
  if (!available) {
    notifyBox.append(notifyButton(product, () => notifySignIn(product, notifyBox)));
    if (location.hash === '#notify' && !sessionToken()) queueMicrotask(() => notifySignIn(product, notifyBox));
  }

  const pics = [...(product.pictures ?? [])];
  const platter = assetUrl('/assets/media/hero/00-5.webp');
  if (pics.length && !pics.includes(platter)) pics.push(platter);

  const goCheckout = h('a', { class: 'btn btn-pill btn-dark product-checkout-btn', href: checkoutUrl('cart') }, `${C.cart.checkout} ←`);
  const syncGoBtn = () => {
    const inCart = cartLines().some((l) => String(l.id) === String(product.id) && l.n > 0);
    goCheckout.hidden = !inCart;
  };
  syncGoBtn();
  onCartChange(syncGoBtn);

  const buyActions = available && product.list_price !== null
    ? h('div', { class: 'product-buy-row' }, stepper(product), goCheckout)
    : available
      ? null
      : notifyBox;

  const crumb = h(
    'nav',
    { class: 'product-crumb', 'aria-label': 'مسیر صفحه' },
    h('a', { class: 'back-link', href: catalogueUrl() }, `→ ${backToStoreLabel()}`),
    h(
      'div',
      { class: 'crumb-trail' },
      h('a', { href: homeUrl() }, C.brand),
      h('span', { 'aria-hidden': 'true' }, ' › '),
      h('a', { href: catalogueUrl() }, C.nav.catalogue),
      h('span', { 'aria-hidden': 'true' }, ' › '),
      h('span', { 'aria-current': 'page' }, product.name),
    ),
  );

  const related = relatedProductsSection(product.id, allItems);
  main.replaceChildren(
    crumb,
    h(
      'section',
      { class: 'product-top-grid product-hero-card' },
      h('div', { class: 'product-gallery' }, gallery(pics, product.name, product.name.slice(0, 1))),
      h(
        'div',
        { class: 'product-info' },
        h('span', { class: 'kicker' }, meta.origin),
        h('h1', null, product.name),
        summary,
        h(
          'div',
          { class: 'product-badges' },
          h('span', { class: `chip ${available ? 'chip-good' : 'chip-muted'}` }, available ? C.catalogue.available : C.catalogue.unavailable),
          packLine(product) ? h('span', { class: 'chip chip-pack' }, packLine(product)) : null,
        ),
        renderSpecsGrid(meta),
        renderPriceBox(product),
        buyActions,
      ),
    ),
    h(
      'section',
      { class: 'product-about' },
      h('h2', null, R.about),
      h('p', null, product.description || meta.desc),
    ),
    h('section', { class: 'product-reviews' }, h('h2', null, R.title), list, reviewForm(product.id, redraw)),
    ...(related ? [related] : []),
  );
}

draw();
