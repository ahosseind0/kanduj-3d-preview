// @ts-check
// Single source of truth for per-site origin (`theme1` Paddy Emerald vs `theme2` 3D Walnut),
// isolated return links across every shared page, and automatic `data-site-theme` application.
// Works identically on both live server (`127.0.0.1` / VPS) and static GitHub Pages subpath.

const ORIGIN_KEY = 'vs-shop-origin';

/** @typedef {'theme1' | 'theme2'} SiteOrigin */

export const IS_GH_PREVIEW = location.pathname.includes('/kanduj-3d-preview/');

function previewBase() {
  const idx = location.pathname.indexOf('/kanduj-3d-preview/');
  return idx >= 0 ? `${location.pathname.slice(0, idx)}/kanduj-3d-preview` : '';
}

function saveOrigin(/** @type {SiteOrigin} */ kind) {
  try { sessionStorage.setItem(ORIGIN_KEY, kind); } catch { /* ignore */ }
  try { localStorage.setItem(ORIGIN_KEY, kind); } catch { /* ignore */ }
}

/** @returns {SiteOrigin} */
function detectOrigin() {
  const qs = new URLSearchParams(location.search);
  const from = qs.get('from');
  if (from === 'theme1' || from === 'theme2') {
    saveOrigin(from);
    return from;
  }
  const p = location.pathname;
  if (IS_GH_PREVIEW) {
    const base = previewBase();
    if (p === `${base}/` || p === `${base}/index.html`) {
      saveOrigin('theme2');
      return 'theme2';
    }
    if (p === `${base}/theme1/` || p === `${base}/theme1/index.html`) {
      saveOrigin('theme1');
      return 'theme1';
    }
  } else {
    if (p === '/' || p === '/index.html') {
      saveOrigin('theme1');
      return 'theme1';
    }
    if (p.startsWith('/theme2')) {
      saveOrigin('theme2');
      return 'theme2';
    }
  }
  try {
    const saved = sessionStorage.getItem(ORIGIN_KEY) || localStorage.getItem(ORIGIN_KEY);
    if (saved === 'theme2' || saved === '/theme2/') return 'theme2';
    if (saved === 'theme1') return 'theme1';
  } catch { /* ignore */ }
  try {
    const ref = document.referrer ? new URL(document.referrer).pathname : '';
    if (ref.startsWith('/theme2') || (IS_GH_PREVIEW && (ref === `${previewBase()}/` || ref === `${previewBase()}/index.html`))) {
      saveOrigin('theme2');
      return 'theme2';
    }
  } catch { /* ignore */ }
  return 'theme1';
}

/** @type {SiteOrigin} */
export const SITE_ORIGIN = detectOrigin();

export function applySiteTheme(/** @type {SiteOrigin} */ kind = SITE_ORIGIN) {
  document.documentElement.dataset.siteTheme = kind;
  if (document.body) {
    document.body.dataset.siteTheme = kind;
  } else {
    document.addEventListener('DOMContentLoaded', () => {
      document.body.dataset.siteTheme = kind;
    }, { once: true });
  }
}
applySiteTheme(SITE_ORIGIN);

export const homeUrl = (/** @type {SiteOrigin} */ kind = SITE_ORIGIN) => {
  if (IS_GH_PREVIEW) {
    const b = previewBase();
    return kind === 'theme2' ? `${b}/` : `${b}/theme1/`;
  }
  return kind === 'theme2' ? '/theme2/' : '/';
};

export const catalogueUrl = (/** @type {SiteOrigin} */ kind = SITE_ORIGIN) => {
  if (IS_GH_PREVIEW) {
    const b = previewBase();
    return kind === 'theme2' ? `${b}/` : `${b}/theme1/#catalogue`;
  }
  return kind === 'theme2' ? '/theme2/' : '/#catalogue';
};

export const articlesUrl = (/** @type {string | null} */ slug = null, /** @type {SiteOrigin} */ kind = SITE_ORIGIN) => {
  if (IS_GH_PREVIEW) {
    const q = new URLSearchParams();
    if (slug) q.set('slug', slug);
    q.set('from', kind);
    return `${previewBase()}/theme1/articles.html?${q.toString()}`;
  }
  return `${slug ? `/articles/${encodeURIComponent(slug)}` : '/articles'}?from=${kind}`;
};

export const infoUrl = (/** @type {SiteOrigin} */ kind = SITE_ORIGIN) =>
  IS_GH_PREVIEW ? `${previewBase()}/theme1/info.html?from=${kind}` : `/info?from=${kind}`;

export const aboutUrl = (/** @type {SiteOrigin} */ kind = SITE_ORIGIN) =>
  IS_GH_PREVIEW ? `${previewBase()}/theme1/about.html?from=${kind}` : `/about?from=${kind}`;

export const productUrl = (/** @type {string} */ id, /** @type {SiteOrigin} */ kind = SITE_ORIGIN) =>
  IS_GH_PREVIEW
    ? `${previewBase()}/theme1/product.html?id=${encodeURIComponent(id)}&from=${kind}`
    : `/products/${encodeURIComponent(id)}?from=${kind}`;

export const checkoutUrl = (/** @type {'cart' | 'shipping' | 'payment' | 'orders'} */ step = 'cart', /** @type {SiteOrigin} */ kind = SITE_ORIGIN) =>
  IS_GH_PREVIEW
    ? `${previewBase()}/checkout/index.html?step=${step}&from=${kind}`
    : step === 'orders'
      ? `/app/?from=${kind}#/orders`
      : `/checkout/${step}?from=${kind}`;

export const portalUrl = (/** @type {string} */ hash = '', /** @type {SiteOrigin} */ kind = SITE_ORIGIN) =>
  IS_GH_PREVIEW
    ? `${previewBase()}/app/?demo&from=${kind}${hash}`
    : `/app/?from=${kind}${hash}`;

export const otherSiteSwitch = (/** @type {SiteOrigin} */ kind = SITE_ORIGIN) =>
  kind === 'theme2'
    ? { label: 'نمایش سایت اصلی', href: homeUrl('theme1') }
    : { label: 'نمایش حجره سه‌بعدی', href: homeUrl('theme2') };

export const backToStoreLabel = (/** @type {SiteOrigin} */ kind = SITE_ORIGIN) =>
  kind === 'theme2' ? 'بازگشت به حجره' : 'بازگشت به فروشگاه';

export const assetUrl = (/** @type {string} */ path) => (IS_GH_PREVIEW ? `${previewBase()}${path}` : path);
