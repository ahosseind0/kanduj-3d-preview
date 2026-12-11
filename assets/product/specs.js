// @ts-check
// Rice variety metadata, URL ID resolution, live/static catalog loading, and price breakdown.

import { IS_GH_PREVIEW, assetUrl } from '../site-context.js';

/** @typedef {{ origin: string, aroma: string, elongation: string, texture: string, cook: string, desc: string }} RiceMeta */

/** @type {Record<string, RiceMeta>} */
export const RICE_META = {
  'p-rice': {
    origin: 'فریدونکنار · کشت اول',
    aroma: 'تند و اصیل',
    elongation: '۲٫۲× ری',
    texture: 'مجلسی و نرم',
    cook: 'چلو آبکش و کته مجلسی',
    desc: 'برنج طارم هاشمی کشت اول فریدونکنار با دانهٔ استخوانی و خوش‌تراش؛ هنگام پخت قد می‌کشد، نرم می‌ماند و عطر اصیل شالیزار شمال را به سفره می‌آورد.',
  },
  'p-rice-sadri': {
    origin: 'آستانه اشرفیه · گیلان',
    aroma: 'ممتاز و ماندگار',
    elongation: '۲٫۳× ری',
    texture: 'ابریشمی و شاهانه',
    cook: 'چلو مجلسی مهمانی',
    desc: 'صدری دم‌سیاه آستانه اشرفیه نگین شالیزارهای گیلان است؛ سوزنی، بلندترین قدکشیدن و عطر بسیار ماندگار برای سفره‌های ویژه و مهمانی‌ها.',
  },
  'p-rice-hashemi-ekstra': {
    origin: 'رشت · الک‌شده و بوجاری',
    aroma: 'اصیل و شفاف',
    elongation: '۲٫۲× ری',
    texture: 'صفر نیم‌دانه · یکدست',
    cook: 'چلو مجلسی و کته',
    desc: 'برنج هاشمی درجه‌یک رشت، سورتینگ‌لیزری و الک‌شده بدون نیم‌دانه؛ دانه‌های سفید و یکدست برای پخت بی‌نقص خانگی و رستورانی.',
  },
  'p-rice-anbarbu': {
    origin: 'خوزستان · برداشت تازه',
    aroma: 'گرم و دلنشین',
    elongation: '۱٫۷× ری (دانه کوتاه)',
    texture: 'سبک و هضم آسان',
    cook: 'کته و دمی روزمره',
    desc: 'برنج عنبربو اصیل جنوب با طبع گرم، عطر مطبوع و هضم بسیار سبک؛ بهترین گزینه برای کته، دمی و مصرف روزمره خانواده.',
  },
  'p-rice-khoshpokht': {
    origin: 'مازندران · سورت لیزری',
    aroma: 'ملایم و تمیز',
    elongation: '۱٫۹× ری',
    texture: 'مقاوم به شفته‌شدن',
    cook: 'پخت آسان روزمره',
    desc: 'برنج خوش‌پخت مازندران با سورت لیزری دقیق؛ مقاوم در برابر شفته‌شدن، خوش‌قد و اقتصادی برای پخت هرروزه.',
  },
};

/** @param {any} product @returns {RiceMeta} */
export function metaOf(product) {
  const known = RICE_META[String(product?.id ?? '')];
  if (known) return known;
  return {
    origin: [product?.category_name, product?.subcategory_name].filter(Boolean).join(' · ') || 'شمال ایران · برداشت مستقیم',
    aroma: 'طبیعی و اصیل',
    elongation: 'خوش‌قد',
    texture: 'یکدست و نرم',
    cook: 'چلو و کته',
    desc: product?.description || 'برنج اصیل ایرانی با سورتینگ یکدست و ارسال مستقیم از شالیکوبی کندوج.',
  };
}

/** Extract product ID from `/products/<id>`, `/products/<id>.html`, or `?id=<id>`. */
export function resolveProductId() {
  const fromPath = location.pathname.match(/\/products\/([A-Za-z0-9_-]{1,64})(?:\.html)?$/);
  if (fromPath?.[1]) return fromPath[1];
  const fromQuery = (new URLSearchParams(location.search).get('id') || '').replace(/[^A-Za-z0-9_-]/g, '');
  return fromQuery || 'p-rice';
}

/** Normalize picture URLs so static GitHub Pages subpaths and live server both load WebP photos. */
export function normalizeProduct(/** @type {any} */ p) {
  const rawPics = Array.isArray(p.pictures) && p.pictures.length
    ? p.pictures
    : p.picture
      ? [p.picture]
      : [`/assets/media/products/${p.id}.webp`, `/assets/media/products/${p.id}-2.webp`];
  const fixUrl = (/** @type {string} */ u) => {
    if (!u) return '';
    if (u.startsWith('../assets/')) return assetUrl(u.slice(2));
    if (u.startsWith('/')) return assetUrl(u);
    return u;
  };
  const pictures = rawPics.map(fixUrl).filter(Boolean);
  return {
    ...p,
    availability: p.availability ?? 'available',
    picture: pictures[0] ?? null,
    pictures,
    rating: p.rating ?? { count: 0, average: 0 },
    reviews: Array.isArray(p.reviews) ? p.reviews : [],
  };
}

/** @param {string} path @param {string | null} [token] */
async function getJson(path, token = null) {
  const res = await fetch(path, {
    credentials: 'omit',
    headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body) throw new Error(body?.error?.message_fa ?? 'بارگذاری ناموفق بود.');
  return body;
}

/** Load all public products for the «سایر محصولات پیشنهادی» section. */
export async function loadCatalogue() {
  const url = IS_GH_PREVIEW ? assetUrl('/theme1/catalogue.json') : '/api/v1/public/catalogue';
  try {
    const data = await getJson(url);
    const items = Array.isArray(data?.items) ? data.items : [];
    return items.map(normalizeProduct);
  } catch {
    return [];
  }
}

/** Load the active product (live API on server, static catalogue JSON on GitHub Pages). */
export async function loadProduct(/** @type {string} */ id, /** @type {string | null} */ token) {
  if (IS_GH_PREVIEW) {
    const all = await loadCatalogue();
    const found = all.find((/** @type {any} */ p) => String(p.id) === id) ?? all[0];
    if (!found) throw new Error('not_found');
    return { product: found, all };
  }
  const [product, all] = await Promise.all([
    getJson(`/api/v1/public/products/${encodeURIComponent(id)}`, token).then(normalizeProduct),
    loadCatalogue(),
  ]);
  return { product, all };
}

/** Compute bag & per-kg pricing in both Rial and Toman for clear storefront display. */
export function priceBreakdown(/** @type {any} */ product) {
  if (typeof product.list_price !== 'number') return null;
  const packed = Boolean(product.pack_unit && product.pack_content_milli);
  const festive = typeof product.festival_price === 'number' && product.festival_price < product.list_price;
  const unitRial = festive ? product.festival_price : product.list_price;
  const bagRial = packed ? Math.round((unitRial * product.pack_content_milli) / 1000) : unitRial;
  const listBagRial = packed ? Math.round((product.list_price * product.pack_content_milli) / 1000) : product.list_price;
  const discountPct = festive ? Math.round((1 - product.festival_price / product.list_price) * 100) : 0;
  const bagToman = Math.round(bagRial / 10);
  const unitToman = Math.round(unitRial / 10);
  const perPortionToman = packed && product.pack_content_milli >= 5000 ? Math.round(bagToman / 110 / 100) * 100 : null;
  return { bagRial, listBagRial, bagToman, unitRial, unitToman, perPortionToman, packed, festive, discountPct };
}
