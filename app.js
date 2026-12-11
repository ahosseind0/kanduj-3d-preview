import * as THREE from './vendor/three/three.module.js';
import { GLTFLoader } from './vendor/three/loaders/GLTFLoader.js';
import { OrbitControls } from './vendor/three/controls/OrbitControls.js';
import { RoomEnvironment } from './vendor/three/environments/RoomEnvironment.js';

// ============================================================================
// 1. STOREFRONT ENTRY STAGES, LIVE PRODUCTS & STORY WALL DATA
// ============================================================================
const CHAPTERS = [
  { t0: 0.00, t1: 0.42, title: 'سردر و حیاط' },
  { t0: 0.42, t1: 0.84, title: 'ورود به حجره' },
  { t0: 0.84, t1: 1.01, title: 'کیسه‌های برنج' },
];

const STORY_WALL = [
  { title: 'شالیزار در مهِ بامداد', desc: 'طلوع آفتاب روی شالیزارهای غرقاب شمال؛ جایی که انعکاس کلبهٔ چوبی کندوج در آبِ زلال می‌افتد.' },
  { title: 'دست‌هایی که زمین را می‌شناسند', desc: 'نشاءکاریِ دست‌به‌دست در آب آینه‌ای — شروعی اصیل برای یک برداشت یکدست و خوش‌عطر.' },
  { title: 'طلایی شدنِ خوشه‌ها', desc: 'هفته‌ها آفتاب و نسیم شمال، دشتِ زمردی را به دریایی از خوشه‌های طلایی و رسیده تبدیل می‌کند.' },
  { title: 'درو به رسمِ اصیل شمال', desc: 'دروِ خوشه‌های رسیده در نور گرم عصر؛ درست پیش از کارشناسی و خرید مستقیم کندوج.' },
  { title: 'عطرِ سفره‌ی ایرانی', desc: 'نتیجهٔ یک فصل زحمت بی‌واسطه: پلوی مجلسی خوش‌قد، ته‌دیگ طلایی و عطرِ شالیزار روی سفرهٔ شما.' },
];

const FALLBACK_PRODUCTS = [
  { id: 'p-rice', short: 'طارم هاشمی', name: 'طارم هاشمی', swatch: '#c5a578', region: 'فریدونکنار · کشت اول', category: 'majlesi', price_rials: 19000000, unit_price: 1900000, per: 10, unit: 'کیلوگرم', pack: 'کیسه ۱۰ کیلوگرمی', in_stock: true, aroma: 'تند و اصیل', elongation: '۲٫۲× ری', texture: 'مجلسی و نرم', note: 'دانهٔ استخوانی و خوش‌تراش؛ در آب جوش قد می‌کشد و عطر شالیزار بامداد را به سفره می‌آورد.' },
  { id: 'p-rice-anbarbu', short: 'عنبربو', name: 'عنبربو', swatch: '#c9763b', region: 'خوزستان · کشت اصیل', category: 'daily', price_rials: 13500000, unit_price: 1350000, per: 10, unit: 'کیلوگرم', pack: 'کیسه ۱۰ کیلوگرمی', in_stock: true, aroma: 'گرم و دلنشین', elongation: '۱٫۷× ری', texture: 'کته و دمی عالی', note: 'برنج طبع گرم و هضم آسان با دانه‌های کوتاه و تپل؛ بی‌رقیب برای کته و دمی روزمره.' },
  { id: 'p-rice-sadri', short: 'صدری دم‌سیاه', name: 'صدری دم‌سیاه', swatch: '#ddd2be', region: 'آستانه اشرفیه · ممتاز', category: 'premium', price_rials: 21000000, unit_price: 2100000, per: 10, unit: 'کیلوگرم', pack: 'کیسه ۱۰ کیلوگرمی', in_stock: true, aroma: 'ممتاز و ماندگار', elongation: '۲٫۳× ری', texture: 'شاهانه و یکدست', note: 'گل سرسبد برنج‌های گیلان؛ کشیده، سوزنی و بسیار معطر برای مهمانی‌های ویژه.' },
  { id: 'p-rice-khoshpokht', short: 'خوش‌پخت', name: 'خوش‌پخت', swatch: '#cfb68f', region: 'مازندران · سورت لیزری', category: 'daily', price_rials: 12000000, unit_price: 1200000, per: 10, unit: 'کیلوگرم', pack: 'کیسه ۱۰ کیلوگرمی', in_stock: true, aroma: 'ملایم و تمیز', elongation: '۱٫۹× ری', texture: 'مقاوم به شفته', note: 'انتخابی مطمئن و اقتصادی برای پخت روزانه؛ سورت لیزری و مقاوم در برابر شفته‌شدن.' },
  { id: 'p-rice-hashemi-ekstra', short: 'هاشمی درجه‌یک', name: 'هاشمی درجه‌یک', swatch: '#5e4335', region: 'رشت · سورتینگ الک‌شده', category: 'premium', price_rials: 20000000, unit_price: 2000000, per: 10, unit: 'کیلوگرم', pack: 'کیسه ۱۰ کیلوگرمی', in_stock: true, aroma: 'اصیل و عمیق', elongation: '۲٫۲× ری', texture: 'مجلسی و سبک', note: 'هاشمی درجه‌یک سورتینگ‌لیزری و الک‌شده؛ کاملاً یکدست بدون نیم‌دانه.' },
];

// Authentic per-variety optical grain tint & scale for our 52,000-kernel Cycles-baked rice PBR maps
const RICE_VARIETY_OPTICS = [
  { tint: '#f7f0df', repeat: 1.00, normalScale: 1.45 }, // 0: Tarom Hashemi (slender aromatic ivory-pearl)
  { tint: '#f2dfb8', repeat: 0.88, normalScale: 1.50 }, // 1: Anbarbo (warm creamy plump southern grain)
  { tint: '#faf7ee', repeat: 1.12, normalScale: 1.40 }, // 2: Sadri Domsiah (royal ultra-slender ivory)
  { tint: '#f5ebd4', repeat: 1.02, normalScale: 1.45 }, // 3: Khoshpokht (warm creamy long grain)
  { tint: '#f8f4e8', repeat: 1.06, normalScale: 1.45 }, // 4: Hashemi Extra (clean luminous pearl)
];

const VS_CART_KEY = 'vs-cart';
const INDOOR_STACK_CAP = 10;

const faNum = (n) => Number(n || 0).toLocaleString('fa-IR');
const cleanName = (p) => (p.name.startsWith('برنج') ? p.name : `برنج ${p.name}`);
const shortName = (p, fallback) => fallback.short || p.name.replace(/^برنج\s+/, '');
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

// ============================================================================
// 2. DOM ELEMENTS & SHARED STATE
// ============================================================================
const canvas = document.getElementById('world-canvas');
const sackPinsLayer = document.getElementById('sack-pins-layer');
const loaderEl = document.getElementById('loader');
const loaderStage = document.querySelector('.loader-stage');
const loaderCrestPaths = document.getElementById('loader-crest-paths');
const loaderRingPaths = [...document.querySelectorAll('.loader-ring-path')].map((el) => {
  const len = el.getTotalLength ? el.getTotalLength() : 220;
  el.style.strokeDasharray = `${len.toFixed(2)}`;
  el.style.strokeDashoffset = `${len.toFixed(2)}`;
  el.style.opacity = '0';
  return { el, len };
});
const loaderWordStroke = document.getElementById('loader-word-stroke');
const loaderWordClipL = document.getElementById('loader-word-clip-l');
const loaderWordClipR = document.getElementById('loader-word-clip-r');
const loaderStatus = document.getElementById('loader-status');
const loaderInteriorPaths = [];
let loaderTargetPct = 10;
let loaderVisualPct = 4;
let loaderWorldReady = false;
let loaderDismissed = false;

function paintLoaderProgress(pct) {
  const clamped = Math.max(0, Math.min(100, pct));
  const p = clamped / 100;
  const smooth = (x) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };

  // 1) Outer & Inner double ring: grow symmetrically from BOTH left (9 o'clock) & right (3 o'clock)
  const eRing = smooth(p / 0.88);
  for (const r of loaderRingPaths) {
    r.el.style.strokeDashoffset = (r.len * (1 - eRing)).toFixed(2);
    r.el.style.opacity = eRing > 0.005 ? '1' : '0';
  }

  // 2) All 74 interior crest lines: draw symmetrically from BOTH outer left & right sides inward toward center
  for (const item of loaderInteriorPaths) {
    const u = Math.max(0, Math.min(1, (p - item.t0) / (item.t1 - item.t0)));
    const e = smooth(u);
    item.el.style.strokeDashoffset = (item.len * (1 - e)).toFixed(2);
    const fillOp = u <= 0.45 ? 0 : Math.min(1, (u - 0.45) / 0.55);
    item.el.style.fillOpacity = fillOp.toFixed(3);
    item.el.style.strokeOpacity = u <= 0.005 ? '0' : (1 - fillOp * 0.72).toFixed(3);
  }

  // 3) Wordmark "کندوج": calligraphic gold outline + symmetric fill from BOTH sides inward
  const eWordStroke = smooth((p - 0.08) / 0.76);
  const eWordFill = smooth((p - 0.30) / 0.68);
  if (loaderWordStroke) {
    loaderWordStroke.style.strokeDashoffset = (280 * (1 - eWordStroke)).toFixed(2);
    loaderWordStroke.style.opacity = eWordStroke > 0.005 ? (1 - eWordFill * 0.65).toFixed(3) : '0';
  }
  const halfW = 120 * eWordFill;
  if (loaderWordClipL) loaderWordClipL.setAttribute('width', halfW.toFixed(2));
  if (loaderWordClipR) {
    loaderWordClipR.setAttribute('x', (240 - halfW).toFixed(2));
    loaderWordClipR.setAttribute('width', halfW.toFixed(2));
  }
  if (loaderStage) loaderStage.setAttribute('aria-valuenow', String(Math.round(clamped)));
}

// Mount the exact Kanduj crest interior vector paths from SVG for bilateral line-by-line completion
(async function mountLoaderCrestLines() {
  if (!loaderCrestPaths) return;
  try {
    const res = await fetch('./tex/kanduj_crest.svg');
    if (!res.ok) return;
    const txt = await res.text();
    const doc = new DOMParser().parseFromString(txt, 'image/svg+xml');
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const groups = [...doc.querySelectorAll('g')];
    groups.forEach((grp, gIdx) => {
      const fillCol = grp.getAttribute('fill') || '#d4ab55';
      const paths = [...grp.querySelectorAll('path')];
      paths.forEach((pNode, pIdx) => {
        // Skip first 2 closed ring paths in group 0 (already drawn symmetrically by loaderRingPaths!)
        if (gIdx === 0 && pIdx < 2) return;
        const d = pNode.getAttribute('d');
        if (!d) return;
        const el = document.createElementNS(SVG_NS, 'path');
        el.setAttribute('d', d);
        el.setAttribute('fill', fillCol);
        el.setAttribute('fill-rule', 'evenodd');
        el.setAttribute('stroke', fillCol);
        el.setAttribute('stroke-width', '1.6');
        el.setAttribute('stroke-linecap', 'round');
        el.setAttribute('stroke-linejoin', 'round');
        loaderCrestPaths.appendChild(el);
        let len = 60;
        let cx = 150;
        try {
          len = Math.max(4, el.getTotalLength());
          const bb = el.getBBox();
          cx = bb.x + bb.width * 0.5;
        } catch {}
        el.style.strokeDasharray = `${len.toFixed(2)}`;
        el.style.strokeDashoffset = `${len.toFixed(2)}`;
        el.style.strokeOpacity = '0';
        el.style.fillOpacity = '0';
        const dist = Math.min(1, Math.abs(cx - 150) / 138);
        const t0 = 0.04 + (1 - dist) * 0.42;
        const t1 = Math.min(0.96, t0 + 0.44);
        loaderInteriorPaths.push({ el, len, t0, t1 });
      });
    });
    paintLoaderProgress(loaderVisualPct);
  } catch {}
})();
paintLoaderProgress(loaderVisualPct);

function setLoaderTarget(pct) {
  loaderTargetPct = Math.max(loaderTargetPct, Math.min(100, pct));
}
window.__KANDUJ_PREVIEW_LOADER__ = (pct) => {
  if (!loaderEl) return;
  if (pct == null) {
    loaderEl.classList.add('is-done');
    return;
  }
  loaderDismissed = true;
  loaderEl.classList.remove('is-done');
  paintLoaderProgress(Number(pct));
};

const scrollPrompt = document.getElementById('scroll-prompt');
const shopGuide = document.getElementById('shop-guide');
const shopDock = document.getElementById('shop-dock');
const chapterRail = document.getElementById('chapter-rail');
const railDots = [...document.querySelectorAll('.rail-dot')];
const dockBtns = [...document.querySelectorAll('.dock-btn[data-cam]')];
const btnSkipShop = document.getElementById('btn-skip-shop');
const btnCatalog = document.getElementById('btn-catalog');
const dockCatalog = document.getElementById('dock-catalog');
const btnReplay = document.getElementById('btn-replay');
const btnCart = document.getElementById('btn-cart');
const btnGuideMenu = document.getElementById('btn-guide-menu');
const guideMenu = document.getElementById('guide-menu');
const guideScrim = document.getElementById('guide-scrim');
const guideMenuClose = document.getElementById('guide-menu-close');
const cartBadge = document.getElementById('cart-badge');

// Unified Expandable Brand Pill -> Full-Height Warm Menu Card (Extends Directly Downward From This Exact Pill!)
const brandMenuCard = document.getElementById('brand-menu-card');
const brandAnchor = document.getElementById('brand-anchor');
let guideMenuOpen = false;
let menuPushTarget = 0;
let menuPushCur = 0;
let menuPushAnim = null;

function syncMenuCardHeightVar() {
  const pad = window.innerWidth <= 820 ? 16 : 28;
  document.documentElement.style.setProperty('--card-open-h', `${Math.max(320, window.innerHeight - pad)}px`);
}
syncMenuCardHeightVar();

function getGuideMenuWidth() {
  return Math.round((brandMenuCard?.offsetWidth || 256) + 14);
}

function computeMenuPushTarget() {
  if (!guideMenuOpen || window.innerWidth < 860 || !guideMenu) return 0;
  return getGuideMenuWidth();
}

function setGuideMenuOpen(open) {
  if (!guideMenu || !btnGuideMenu) return;
  syncMenuCardHeightVar();
  const nextOpen = Boolean(open);
  if (nextOpen === guideMenuOpen && menuPushAnim === null) {
    guideMenu.classList.toggle('is-hidden', !nextOpen);
    guideScrim?.classList.toggle('is-hidden', !nextOpen);
    document.body.classList.toggle('guide-menu-open', nextOpen);
    return;
  }
  guideMenuOpen = nextOpen;
  guideMenu.classList.toggle('is-hidden', !guideMenuOpen);
  guideScrim?.classList.toggle('is-hidden', !guideMenuOpen);
  document.body.classList.toggle('guide-menu-open', guideMenuOpen);
  btnGuideMenu.setAttribute('aria-expanded', guideMenuOpen ? 'true' : 'false');
  if (typeof syncOrbitTouchMode === 'function') syncOrbitTouchMode();
  menuPushTarget = computeMenuPushTarget();
  if (window.innerWidth >= 860) {
    menuPushAnim = {
      from: menuPushCur,
      to: menuPushTarget,
      start: performance.now(),
      duration: guideMenuOpen ? 840 : 660,
    };
  } else {
    menuPushAnim = null;
    menuPushCur = 0;
    applyViewportLayout();
  }
}
btnGuideMenu?.addEventListener('click', (e) => {
  e.stopPropagation();
  setGuideMenuOpen(!guideMenuOpen);
});
guideMenuClose?.addEventListener('click', () => setGuideMenuOpen(false));
guideScrim?.addEventListener('click', () => setGuideMenuOpen(false));
document.addEventListener('click', (e) => {
  if (!guideMenuOpen || !guideMenu) return;
  if (!brandMenuCard?.contains(e.target) && !guideMenu.contains(e.target) && !brandAnchor?.contains(e.target)) {
    setGuideMenuOpen(false);
  }
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (guideMenuOpen) setGuideMenuOpen(false);
    if (grainLightbox && !grainLightbox.classList.contains('is-hidden')) closeGrainLightbox();
    if (catalogModal && !catalogModal.classList.contains('is-hidden')) closeCatalogModal();
  }
});
const hoverTip = document.getElementById('hover-tip');

const productDrawer = document.getElementById('product-drawer');
const drawerBackOverview = document.getElementById('drawer-back-overview');
const drawerMobZoom = document.getElementById('drawer-mob-zoom');
const drawerPrev = document.getElementById('drawer-prev');
const drawerNext = document.getElementById('drawer-next');
const drawerClose = document.getElementById('drawer-close');
const drawerSwitcher = document.getElementById('drawer-switcher');
const drawerRegion = document.getElementById('drawer-region');
const drawerName = document.getElementById('drawer-name');
const drawerGallery = document.getElementById('drawer-gallery');
const drawerImg = document.getElementById('drawer-img');
const drawerLoupe = document.getElementById('drawer-loupe');
const drawerDots = document.getElementById('drawer-dots');
const grainLightbox = document.getElementById('grain-lightbox');
const grainLbRegion = document.getElementById('grain-lb-region');
const grainLbTitle = document.getElementById('grain-lb-title');
const grainLbClose = document.getElementById('grain-lb-close');
const grainLbStage = document.getElementById('grain-lb-stage');
const grainLbImg = document.getElementById('grain-lb-img');
const grainLbLoupe = document.getElementById('grain-lb-loupe');
const grainLbTabs = [...document.querySelectorAll('.grain-lb-tab')];
const drawerNote = document.getElementById('drawer-note');
const drawerSpecs = document.getElementById('drawer-specs');
const drawerStock = document.getElementById('drawer-stock');
const drawerPrice = document.getElementById('drawer-price');
const drawerAdd = document.getElementById('drawer-add');
const drawerQtyRow = document.getElementById('drawer-qty-row');
const qtyMinus = document.getElementById('qty-minus');
const qtyPlus = document.getElementById('qty-plus');
const qtyVal = document.getElementById('qty-val');
const drawerFullLink = document.getElementById('drawer-full-link');

const frameModal = document.getElementById('frame-modal');
const frameClose = document.getElementById('frame-close');
const frameStep = document.getElementById('frame-step');
const frameTitle = document.getElementById('frame-title');
const frameDesc = document.getElementById('frame-desc');

const cartDrawer = document.getElementById('cart-drawer');
const cartClose = document.getElementById('cart-close');
const cartItemsEl = document.getElementById('cart-items');
const cartTotalEl = document.getElementById('cart-total');
const mobileRiceBar = document.getElementById('mobile-rice-bar');
const weatherMetaEl = document.getElementById('weather-meta');

const catalogModal = document.getElementById('catalog-modal');
const catalogControlsEl = document.querySelector('.catalog-controls');
const catalogClose = document.getElementById('catalog-close');
const catalogReturn3d = document.getElementById('catalog-return-3d');
const catalogCartPill = document.getElementById('catalog-cart-pill');
const catalogCartCount = document.getElementById('catalog-cart-count');
const catalogResultCount = document.getElementById('catalog-result-count');
const catalogFootTotal = document.getElementById('catalog-foot-total');
const catalogSearch = document.getElementById('catalog-search');
const catalogFilters = [...document.querySelectorAll('#catalog-filters .cat-chip')];
const catalogSort = document.getElementById('catalog-sort');
const catalogGrid = document.getElementById('catalog-grid');

let products = [...FALLBACK_PRODUCTS];
const cartQty = new Map();
let cartOrderQueue = [];
let activeProductIdx = -1;
let activeSlideIdx = 0;
let activeCamStation = 'CAM_SACKS';
let sackPinEls = [];
let catalogFilter = 'all';
let catalogQuery = '';
let catalogOrder = 'default';
let userZoomedOutCooldown = 0;
let focusedCamDist = 3.6;

function getTehranSolarNow() {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Tehran',
      hour: 'numeric',
      minute: 'numeric',
      hourCycle: 'h23',
    }).formatToParts(new Date());
    const h = Number(parts.find((p) => p.type === 'hour')?.value ?? 12);
    const m = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
    const hr = h + m / 60;
    const isDay = hr >= 6.2 && hr < 17.8;
    const phase = !isDay ? 'night' : (hr < 7.1 ? 'dawn' : (hr >= 16.5 ? 'golden' : 'day'));
    return { is_day: isDay, phase };
  } catch {
    return { is_day: true, phase: 'day' };
  }
}

const initSolar = getTehranSolarNow();
let liveWeather = {
  city_fa: 'بابل',
  live: false,
  is_day: initSolar.is_day,
  phase: initSolar.phase,
  condition: 'clear',
  label_fa: initSolar.is_day ? 'آفتابی' : 'شب صاف',
  temp_c: null,
  cloud_cover: 30,
  wind_kmh: 8,
  rain_intensity: 0,
  snow_intensity: 0,
};

// ============================================================================
// 3. THREE.JS r187 UNIFIED BAKED-CYCLES RENDERER & CALIBRATED HYBRID LIGHTING
// ============================================================================
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#c9d5c8');
scene.fog = new THREE.FogExp2('#d5ccb9', 0.0095);

const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTex;
scene.environmentIntensity = 0.42;

const isMobileView = () => window.innerWidth <= 820;
const isTabletView = () => window.innerWidth > 820 && window.innerWidth <= 1024;
const getResponsiveFov = () => {
  const asp = window.innerWidth / Math.max(1, window.innerHeight);
  if (asp < 0.72) return 58;
  if (asp < 1.05) return 50;
  return 44;
};

const camera = new THREE.PerspectiveCamera(getResponsiveFov(), window.innerWidth / window.innerHeight, 0.08, 190);
camera.position.set(-3.45, 2.02, -42.05);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.09;
controls.rotateSpeed = 0.36;
controls.zoomSpeed = 0.52;
controls.enablePan = false;
controls.enabled = false;
controls.minDistance = 1.8;
controls.maxDistance = 6.2;
controls.minPolarAngle = Math.PI * 0.30;
controls.maxPolarAngle = Math.PI * 0.52;
controls.minAzimuthAngle = -Infinity;
controls.maxAzimuthAngle = Infinity;

// Critical Android/iOS touch fix: OrbitControls sets canvas.style.touchAction='none' in its
// constructor, which blocks vertical finger scrolling over the full-screen canvas before entering
// the shop. Sync touchAction='pan-y' whenever walking the scroll track or viewing overlays!
function syncOrbitTouchMode() {
  const overlayOpen = guideMenuOpen
    || (catalogModal && !catalogModal.classList.contains('is-hidden'))
    || (grainLightbox && !grainLightbox.classList.contains('is-hidden'));
  const active = inShopInteractive && !overlayOpen;
  controls.enabled = active;
  canvas.style.touchAction = active ? 'none' : 'pan-y';
}
canvas.style.touchAction = 'pan-y';

// Calibrated Hybrid Lighting: Cycles LightMap supplies ~75% of soft GI + corner AO + doorway glow on architecture;
// real-time directional + specular accent lights add live metallic reflections, dynamic pickup/sack shadows, & normal-mapped rice gleam!
const hemiLight = new THREE.HemisphereLight('#ffeed4', '#2e3a28', 0.52);
scene.add(hemiLight);

// Matches baked Nishita late-afternoon sun direction (front-left diagonal across courtyard, pickup & facade!)
const sunLight = new THREE.DirectionalLight('#ffe4b8', 1.55);
sunLight.position.set(-14, 15, -31);
sunLight.target.position.set(0.5, 0.5, -50.5);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 52;
sunLight.shadow.camera.left = -16;
sunLight.shadow.camera.right = 16;
sunLight.shadow.camera.top = 16;
sunLight.shadow.camera.bottom = -16;
sunLight.shadow.bias = -0.00045;
sunLight.shadow.normalBias = 0.024;
scene.add(sunLight);
scene.add(sunLight.target);

// Subtle shadow-casting interior key light for dynamic shadows under open burlap sacks, scoops, abacus & order stack
const interiorShadowLight = new THREE.DirectionalLight('#ffd794', 0.58);
interiorShadowLight.position.set(1.9, 3.35, -54.2);
interiorShadowLight.target.position.set(-0.6, 0.45, -56.8);
interiorShadowLight.castShadow = true;
interiorShadowLight.shadow.mapSize.set(1024, 1024);
interiorShadowLight.shadow.camera.near = 0.4;
interiorShadowLight.shadow.camera.far = 14;
interiorShadowLight.shadow.camera.left = -5.2;
interiorShadowLight.shadow.camera.right = 5.2;
interiorShadowLight.shadow.camera.top = 5.2;
interiorShadowLight.shadow.camera.bottom = -5.2;
interiorShadowLight.shadow.bias = -0.0006;
interiorShadowLight.shadow.normalBias = 0.022;
scene.add(interiorShadowLight);
scene.add(interiorShadowLight.target);

const addWarmLight = (pos, intensity, dist, color = '#ffd38a') => {
  const l = new THREE.PointLight(color, intensity, dist, 2);
  l.position.set(...pos);
  scene.add(l);
  return l;
};

// Restrained real-time warm accent lights (harmonized with Cycles LightMap so brick shadows NEVER wash out!)
const extLanternLights = [
  addWarmLight([-1.04, 2.22, -50.45], 1.6, 8.5, '#ffc76b'),
  addWarmLight([ 1.04, 2.22, -50.45], 1.6, 8.5, '#ffc76b'),
  addWarmLight([-2.42, 2.40, -48.60], 1.5, 7.5, '#ffcf82'),
];
const extSignLamps = [
  addWarmLight([-1.64, 3.86, -49.95], 1.4, 5.0, '#ffd484'),
  addWarmLight([ 0.00, 4.00, -49.90], 1.8, 5.5, '#ffd98c'),
  addWarmLight([ 1.64, 3.86, -49.95], 1.4, 5.0, '#ffd484'),
];
// Window bay warm glow illuminating window rice sacks
addWarmLight([-2.05, 2.22, -51.62], 2.6, 5.5, '#ffdfa4');
addWarmLight([ 2.05, 2.22, -51.62], 2.6, 5.5, '#ffdfa4');
// Interior hanging lanterns (balanced to add live brass specular & sack shading atop Cycles GI)
addWarmLight([ 0.00, 2.86, -53.20], 3.4, 9.5, '#ffd48c');
addWarmLight([ 0.00, 2.86, -56.00], 3.8, 9.5, '#ffd48c');
addWarmLight([ 0.00, 2.86, -58.60], 3.4, 9.5, '#ffd082');
// Grazing warm light across the 5 open burlap sacks so 52k baked normal-map rice grains sparkle with crisp 3D depth!
addWarmLight([-0.75, 2.05, -53.85], 2.6, 6.2, '#ffe6ba');
addWarmLight([-0.75, 2.05, -56.55], 2.6, 6.2, '#ffe6ba');
// Gallery frames, counter samovar/abacus & rear 3D brass emblem accents
addWarmLight([ 2.05, 2.15, -55.50], 2.4, 7.2, '#ffe3ae');
addWarmLight([ 0.00, 2.68, -59.75], 1.8, 5.0, '#ffd68c');
addWarmLight([-0.90, 1.62, -58.95], 2.2, 5.0, '#ffc86e');
addWarmLight([ 0.45, 1.68, -58.75], 2.0, 4.4, '#ffe0a4');

// ============================================================================
// 4. SEAMLESS 360 ALBORZ HORIZON + FRAMING 3D NORTHERN TREES
// ============================================================================
const texLoader = new THREE.TextureLoader();
const loadTex = (url) => new Promise((resolve, reject) => texLoader.load(url, resolve, undefined, reject));

const panoTex = texLoader.load('./tex/alborz_360.webp');
panoTex.colorSpace = THREE.SRGBColorSpace;
panoTex.wrapS = THREE.RepeatWrapping;
panoTex.wrapT = THREE.ClampToEdgeWrapping;

const skyCylMat = new THREE.MeshBasicMaterial({ map: panoTex, side: THREE.BackSide, fog: false, color: '#ffffff' });
const skyCyl = new THREE.Mesh(new THREE.CylinderGeometry(78, 78, 42, 64, 1, true), skyCylMat);
skyCyl.position.set(0, 13.5, -48);
scene.add(skyCyl);

const skyCapMat = new THREE.MeshBasicMaterial({ color: '#e5d5bf', side: THREE.BackSide, fog: false });
const skyCap = new THREE.Mesh(new THREE.CircleGeometry(78.5, 48), skyCapMat);
skyCap.rotation.x = Math.PI / 2;
skyCap.position.set(0, 34.4, -48);
scene.add(skyCap);

function createSoftShadowTex() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, 'rgba(10, 14, 10, 0.56)');
  g.addColorStop(0.55, 'rgba(10, 14, 10, 0.24)');
  g.addColorStop(1, 'rgba(10, 14, 10, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
const shadowDiscTex = createSoftShadowTex();
const shadowDiscMat = new THREE.MeshBasicMaterial({ map: shadowDiscTex, transparent: true, depthWrite: false });

function addGroundShadow(x, y, z, rx, rz, opacity = 0.62) {
  const m = shadowDiscMat.clone();
  m.opacity = opacity;
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), m);
  disc.rotation.x = -Math.PI / 2;
  disc.position.set(x, y, z);
  scene.add(disc);
  return disc;
}

// Lush Botanical 3D Hyrcanian Alder & Poplar trees strictly OUTSIDE the courtyard garden walls
// framing the brick Hojreh parapet & 3/4 side silhouette against the Mazandaran sky (ZERO obstruction!)
const TREE_SPECS = [
  // Left garden flank outside wooden fence & left brick wall
  { kind: 'alder',  x:  -9.6, z: -38.5, h:  8.8, rot: 0.4 },
  { kind: 'poplar', x: -11.4, z: -44.2, h: 11.4, rot: 1.1 },
  { kind: 'alder',  x:  -9.8, z: -48.6, h:  8.4, rot: 2.1 },
  { kind: 'poplar', x: -11.2, z: -55.4, h: 11.8, rot: 0.6 },
  // Right garden flank behind the low brick courtyard wall & pickup
  { kind: 'alder',  x:   8.4, z: -39.5, h:  8.8, rot: 0.9 },
  { kind: 'poplar', x:   9.8, z: -45.2, h: 11.6, rot: 1.7 },
  { kind: 'alder',  x:   9.4, z: -50.2, h:  8.6, rot: 0.3 },
  { kind: 'poplar', x:  10.8, z: -56.0, h: 12.2, rot: 2.4 },
  // Backdrop Hyrcanian treeline rising gracefully behind the Hojreh brick parapet
  { kind: 'poplar', x:  -6.8, z: -63.5, h: 12.6, rot: 0.5 },
  { kind: 'alder',  x:  -1.8, z: -64.5, h: 10.2, rot: 1.3 },
  { kind: 'poplar', x:   3.2, z: -64.0, h: 12.4, rot: 2.0 },
  { kind: 'alder',  x:   7.6, z: -62.8, h:  9.8, rot: 0.8 },
  // Soft far-courtyard entry framing behind camera-left/right
  { kind: 'alder',  x:  -8.2, z: -32.2, h:  9.0, rot: 1.5 },
  { kind: 'poplar', x:   8.8, z: -33.0, h: 11.2, rot: 0.2 },
];

const instancedTreeGroups = [];
const _treeDummy = new THREE.Object3D();

function mountPhotorealistic3DTrees(treesScene) {
  const parts = {};
  treesScene.traverse((o) => {
    if (o.isMesh) parts[o.name] = o;
  });

  const tuneFoliageMat = (mat) => {
    const m = mat.clone();
    m.alphaTest = 0.44;
    m.transparent = false;
    m.side = THREE.DoubleSide;
    m.roughness = 0.66;
    m.metalness = 0.0;
    m.envMapIntensity = 0.65;
    if (m.map) {
      m.map.anisotropy = 8;
      m.map.colorSpace = THREE.SRGBColorSpace;
    }
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        'normal = normal * faceDirection;',
        '// preserve spherical canopy normal on both sides of curved leaf clusters',
      );
    };
    m.customProgramCacheKey = () => 'kanduj_3d_foliage_v1';
    return m;
  };

  const tuneBarkMat = (mat) => {
    const m = mat.clone();
    m.roughness = 0.88;
    m.metalness = 0.0;
    m.envMapIntensity = 0.5;
    if (m.map) {
      m.map.anisotropy = 8;
      m.map.colorSpace = THREE.SRGBColorSpace;
    }
    return m;
  };

  const speciesMap = [
    { kind: 'alder',  bark: parts.Alder_Bark,  leaf: parts.Alder_Foliage,  baseH: 8.4,  tints: ['#ffffff', '#eef4e4', '#f7f3e4', '#e4efdc'] },
    { kind: 'poplar', bark: parts.Poplar_Bark, leaf: parts.Poplar_Foliage, baseH: 11.1, tints: ['#ffffff', '#eef6ea', '#f4f8e8', '#e6f0e2'] },
  ];

  for (const spec of speciesMap) {
    if (!spec.bark || !spec.leaf) continue;
    const list = TREE_SPECS.filter((t) => t.kind === spec.kind);
    if (!list.length) continue;

    const barkMat = tuneBarkMat(spec.bark.material);
    const leafMat = tuneFoliageMat(spec.leaf.material);
    const barkInst = new THREE.InstancedMesh(spec.bark.geometry, barkMat, list.length);
    const leafInst = new THREE.InstancedMesh(spec.leaf.geometry, leafMat, list.length);
    barkInst.castShadow = true;
    barkInst.receiveShadow = true;
    leafInst.castShadow = true;
    leafInst.receiveShadow = true;
    barkInst.frustumCulled = false;
    leafInst.frustumCulled = false;

    if (leafMat.map) {
      leafInst.customDepthMaterial = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
        map: leafMat.map,
        alphaTest: 0.44,
      });
    }

    const entries = [];
    list.forEach((sp, idx) => {
      const sc = sp.h / spec.baseH;
      const sxz = sc * (0.94 + ((idx * 37) % 13) * 0.01);
      const entry = {
        x: sp.x, y: -0.09, z: sp.z,
        rotY: sp.rot, sx: sxz, sy: sc, sz: sxz,
        phase: idx * 1.31 + (spec.kind === 'poplar' ? 2.4 : 0.0),
      };
      entries.push(entry);
      _treeDummy.position.set(entry.x, entry.y, entry.z);
      _treeDummy.rotation.set(0, entry.rotY, 0);
      _treeDummy.scale.set(entry.sx, entry.sy, entry.sz);
      _treeDummy.updateMatrix();
      barkInst.setMatrixAt(idx, _treeDummy.matrix);
      leafInst.setMatrixAt(idx, _treeDummy.matrix);
      leafInst.setColorAt(idx, new THREE.Color(spec.tints[idx % spec.tints.length]));
      const sr = spec.kind === 'alder' ? sp.h * 0.32 : sp.h * 0.16;
      addGroundShadow(sp.x, -0.07, sp.z, sr, sr, 0.44);
    });

    barkInst.instanceMatrix.needsUpdate = true;
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    scene.add(barkInst, leafInst);
    instancedTreeGroups.push({ barkInst, leafInst, entries });
  }
}

// Warm golden dust motes drifting softly inside the sunlit Hojreh & courtyard
function createAtmosphereMotes() {
  const n = 180;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3 + 0] = (Math.random() - 0.5) * 12;
    pos[i * 3 + 1] = 0.5 + Math.random() * 3.4;
    pos[i * 3 + 2] = -39 - Math.random() * 21;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: '#ffebb8', size: 0.036, transparent: true, opacity: 0.36, depthWrite: false });
  const pts = new THREE.Points(g, m);
  scene.add(pts);
  return pts;
}
const motes = createAtmosphereMotes();

// Exterior Rain & Snow Systems (strictly outside Hojreh roof: Z >= -50.75!)
const RAIN_MAX_DROPS = 900;
const rainDrops = [];
const rainPositions = new Float32Array(RAIN_MAX_DROPS * 6);
function createBabolRainSystem() {
  for (let i = 0; i < RAIN_MAX_DROPS; i++) {
    rainDrops.push({
      x: (Math.random() - 0.5) * 20,
      y: Math.random() * 11,
      z: -34 - Math.random() * 16.7,
      speed: 11.5 + Math.random() * 5.0,
      len: 0.32 + Math.random() * 0.25,
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const m = new THREE.LineBasicMaterial({ color: '#dce8f2', transparent: true, opacity: 0.34, depthWrite: false });
  const lines = new THREE.LineSegments(g, m);
  lines.frustumCulled = false;
  lines.visible = false;
  scene.add(lines);
  return { lines, geom: g, mat: m };
}
const babolRain = createBabolRainSystem();

const SNOW_MAX_FLAKES = 700;
const snowFlakes = [];
const snowPositions = new Float32Array(SNOW_MAX_FLAKES * 3);
function createBabolSnowSystem() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const gRad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  gRad.addColorStop(0.0, 'rgba(255,255,255,0.98)');
  gRad.addColorStop(0.45, 'rgba(242,248,255,0.78)');
  gRad.addColorStop(1.0, 'rgba(240,248,255,0)');
  ctx.fillStyle = gRad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  for (let i = 0; i < SNOW_MAX_FLAKES; i++) {
    snowFlakes.push({
      x: (Math.random() - 0.5) * 20,
      y: Math.random() * 11,
      z: -34 - Math.random() * 16.7,
      speed: 1.05 + Math.random() * 0.95,
      sway: Math.random() * Math.PI * 2,
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const m = new THREE.PointsMaterial({ map: tex, color: '#f4f9ff', size: 0.14, transparent: true, opacity: 0.84, depthWrite: false });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  pts.visible = false;
  scene.add(pts);
  return { pts, geom: g, mat: m };
}
const babolSnow = createBabolSnowSystem();
const wetExteriorMats = [];
const interiorLmMats = [];
const exteriorLmMats = [];
let lightmapInteriorBase = 2.25;
let lightmapExteriorBase = 1.85;

// ============================================================================
// 5. LOAD UNIFIED BAKED-CYCLES GLB ASSETS & 52,000-GRAIN REAL RICE PBR MAPS
// ============================================================================
const gltfLoader = new GLTFLoader();
const loadGLB = (url, onProg) => new Promise((resolve, reject) => gltfLoader.load(url, resolve, onProg, reject));

let manifest = null;
let pickupRoot = null;
let pickupTarpGroup = null;
let pickupTarpMats = [];
let doorLeafL = null;
let doorLeafR = null;
let heroSackGroups = [];
let heroScoops = [];
let closedVarTemplates = [];
let orderSackPool = [];
let orderSackGroup = new THREE.Group();
scene.add(orderSackGroup);
let abacusBeads = Array.from({ length: 5 }, () => new Array(5).fill(null));
let clickableTargets = [];

function isExteriorArchMesh(name) {
  return /^(BazaarLane|HojrehSidewalk|StreetCurb|BazaarWing|BazaarShutter|SideWing|Courtyard|Fac_|Facade_|Wall_.*Outer|Fence|LampPost|LampArm|LampCap|StreetPlanter|OrderPallet_Out|ExtSign_)/.test(name);
}

function upgradeGlassAndShadows(root, bakedLightMap = null) {
  const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  const lmMatCloneCache = new Map();

  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;

    const wantsLM = Boolean(bakedLightMap && obj.userData?.kanduj_lightmapped === 1 && obj.geometry?.attributes?.uv1);
    const isExt = isExteriorArchMesh(obj.name);

    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const upgraded = mats.map((origM) => {
        let m = origM;
        if (wantsLM) {
          const cacheKey = `${origM.uuid}_${isExt ? 'ext' : 'int'}`;
          if (lmMatCloneCache.has(cacheKey)) {
            m = lmMatCloneCache.get(cacheKey);
          } else {
            m = origM.clone();
            m.lightMap = bakedLightMap;
            m.lightMapIntensity = isExt ? lightmapExteriorBase : lightmapInteriorBase;
            m.envMapIntensity = Math.min(m.envMapIntensity ?? 1.0, isExt ? 0.22 : 0.28);
            m.needsUpdate = true;
            lmMatCloneCache.set(cacheKey, m);
            if (isExt) exteriorLmMats.push(m);
            else interiorLmMats.push(m);
          }
        }
        for (const k of ['map', 'emissiveMap', 'normalMap']) {
          if (m[k]) {
            m[k].anisotropy = maxAniso;
            m[k].needsUpdate = true;
          }
        }
        if (obj.name === 'EXT_SIGN_PANEL' || obj.name === 'INT_SIGN_SUB') {
          m.envMapIntensity = 0.12;
          m.roughness = 0.88;
          m.metalness = 0.0;
          m.needsUpdate = true;
        }
        return m;
      });
      obj.material = Array.isArray(obj.material) ? upgraded : upgraded[0];
    }

    if (obj.name.startsWith('Glass_')) {
      obj.material = new THREE.MeshPhysicalMaterial({
        color: '#e3f1f7',
        transparent: true,
        opacity: 0.16,
        roughness: 0.06,
        metalness: 0.06,
        reflectivity: 0.9,
        depthWrite: false,
      });
      obj.castShadow = false;
      obj.raycast = () => {};
    }
  });
}

function buildSackPinsAndSwitcher() {
  sackPinsLayer.innerHTML = '';
  if (drawerSwitcher) drawerSwitcher.innerHTML = '';
  if (mobileRiceBar) mobileRiceBar.innerHTML = '';
  sackPinEls = [];

  products.slice(0, 5).forEach((p, idx) => {
    const label = shortName(p, FALLBACK_PRODUCTS[idx]);
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'sack-pin';
    pin.innerHTML = `<strong>${label}</strong><span>${faNum(p.price_rials)} ریال</span>`;
    pin.addEventListener('click', () => openProductDrawer(idx));
    pin.addEventListener('pointerenter', () => { hoveredSackIdx = idx; });
    pin.addEventListener('pointerleave', () => { if (hoveredSackIdx === idx) hoveredSackIdx = -1; });
    sackPinsLayer.appendChild(pin);
    sackPinEls.push(pin);

    if (mobileRiceBar) {
      const mchip = document.createElement('button');
      mchip.type = 'button';
      mchip.className = 'mob-rice-chip';
      mchip.dataset.idx = String(idx);
      mchip.innerHTML = `<i class="swatch-${idx % 5}"></i><span>${label}</span>`;
      mchip.addEventListener('click', () => openProductDrawer(idx));
      mobileRiceBar.appendChild(mchip);
    }
  });
}

async function fetchLiveBabolWeather() {
  try {
    const omUrl = 'https://api.open-meteo.com/v1/forecast?latitude=36.5513&longitude=52.6790&current=temperature_2m,relative_humidity_2m,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,wind_speed_10m&timezone=Asia%2FTehran';
    const ctrl = new AbortController();
    const tmr = setTimeout(() => ctrl.abort(), 3500);
    const omRes = await fetch(omUrl, { cache: 'no-store', signal: ctrl.signal }).finally(() => clearTimeout(tmr));
    if (omRes.ok) {
      const om = await omRes.json();
      const cur = om.current || {};
      const code = Number(cur.weather_code || 0);
      const rainMm = Math.max(Number(cur.rain || 0) + Number(cur.showers || 0), Number(cur.precipitation || 0));
      const snowCm = Number(cur.snowfall || 0);
      const cloudCover = Number(cur.cloud_cover ?? 50);
      const hStr = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tehran', hour: 'numeric', hourCycle: 'h23' }).format(new Date());
      const hr = Number(hStr);
      const isDay = cur.is_day != null ? Number(cur.is_day) === 1 : (hr >= 6 && hr < 18);
      const phase = !isDay ? 'night' : (hr < 7 ? 'dawn' : (hr >= 16.5 ? 'golden' : 'day'));
      let condition = 'clear';
      let labelFa = isDay ? 'آفتابی' : 'شب صاف';
      let rainIntensity = 0;
      let snowIntensity = 0;
      if (snowCm > 0.05 || [71, 73, 75, 77, 85, 86].includes(code)) {
        condition = 'snow'; labelFa = 'برفی'; snowIntensity = Math.min(1, Math.max(0.55, 0.5 + snowCm * 0.25));
      } else if (code >= 95) {
        condition = 'storm'; labelFa = 'رگبار و رعدوبرق'; rainIntensity = 1;
      } else if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82) || rainMm >= 1.2) {
        condition = 'rain'; labelFa = 'بارانی'; rainIntensity = Math.min(1, 0.65 + rainMm * 0.12);
      } else if ((code >= 51 && code <= 57) || rainMm > 0.05) {
        condition = 'drizzle'; labelFa = 'نم‌نم باران'; rainIntensity = Math.max(0.42, Math.min(0.75, 0.38 + rainMm * 0.45));
      } else if (code === 45 || code === 48) {
        condition = 'fog'; labelFa = 'مه‌آلود';
      } else if (code === 3 || cloudCover >= 80) {
        condition = 'cloudy'; labelFa = 'ابری';
      } else if (code === 1 || code === 2 || cloudCover >= 35) {
        condition = 'partly_cloudy'; labelFa = 'نیمه‌ابری';
      }
      liveWeather = {
        ...liveWeather,
        live: true,
        is_day: isDay,
        phase,
        condition,
        label_fa: labelFa,
        temp_c: cur.temperature_2m ?? null,
        cloud_cover: cloudCover,
        wind_kmh: Number(cur.wind_speed_10m ?? 8),
        rain_intensity: rainIntensity,
        snow_intensity: snowIntensity,
      };
      applyLiveWeatherSurfaceEffects();
      return;
    }
  } catch {}
  const solar = getTehranSolarNow();
  liveWeather.is_day = solar.is_day;
  liveWeather.phase = solar.phase;
  liveWeather.label_fa = solar.is_day ? 'آفتابی' : 'شب صاف';
  applyLiveWeatherSurfaceEffects();
}

function applyLiveWeatherSurfaceEffects() {
  const rain = clamp01(Number(liveWeather.rain_intensity || 0));
  const snow = clamp01(Number(liveWeather.snow_intensity || 0)) || (liveWeather.condition === 'snow' ? 0.8 : 0);
  const cond = String(liveWeather.condition || '');
  const needsTarp = rain > 0.05 || snow > 0.05 || ['rain', 'drizzle', 'storm', 'snow', 'sleet'].includes(cond);

  babolRain.lines.visible = rain > 0.05 && snow <= 0.05;
  babolRain.mat.opacity = 0.22 + rain * 0.26;
  babolSnow.pts.visible = snow > 0.05;
  babolSnow.mat.opacity = 0.52 + snow * 0.38;

  if (pickupTarpGroup) {
    pickupTarpGroup.visible = needsTarp;
  }
  for (const rec of pickupTarpMats) {
    if (snow > 0.05) {
      rec.mat.roughness = 0.56;
      rec.mat.color.copy(rec.baseColor).lerp(new THREE.Color('#8e9a98'), 0.24 * snow);
    } else if (rain > 0.05) {
      rec.mat.roughness = Math.max(0.22, rec.baseRoughness - rain * 0.24);
      rec.mat.color.copy(rec.baseColor).multiplyScalar(0.84);
    } else {
      rec.mat.roughness = rec.baseRoughness;
      rec.mat.color.copy(rec.baseColor);
    }
    rec.mat.needsUpdate = true;
  }

  for (const rec of wetExteriorMats) {
    rec.mat.roughness = Math.max(0.14, rec.baseRoughness - Math.max(rain, snow * 0.35) * 0.36);
  }

  if (weatherMetaEl) {
    const isNight = !liveWeather.is_day || liveWeather.phase === 'night';
    let lbl = String(liveWeather.label_fa || '').trim();
    if (isNight && lbl === 'آفتابی') lbl = 'شب صاف';
    if (!isNight && lbl === 'شب صاف') lbl = 'آفتابی';
    const tPart = liveWeather.temp_c != null ? `${faNum(Math.round(liveWeather.temp_c))}°` : '';
    const parts = [liveWeather.city_fa || 'بابل', tPart, lbl].filter(Boolean);
    weatherMetaEl.textContent = parts.join(' · ');
  }
  window.__KANDUJ_WEATHER__ = liveWeather;
}

const dynamicPlaqueCanvases = [];
const dynamicPlaqueTextures = [];
let lastCatalogueSig = '';

function parseCatalogueItems(items) {
  return items.map((item, i) => {
    const fb = FALLBACK_PRODUCTS[i % FALLBACK_PRODUCTS.length];
    const stepMilli = typeof item.quantity_step_milli === 'number' && item.quantity_step_milli > 0 ? item.quantity_step_milli : 1000;
    const usePack = Boolean(item.pack_unit && item.pack_content_milli && item.pack_content_milli % stepMilli === 0);
    const per = usePack ? item.pack_content_milli / 1000 : stepMilli / 1000;
    const hasFestival = typeof item.festival_price === 'number' && typeof item.list_price === 'number' && item.festival_price < item.list_price;
    const unitPrice = hasFestival
      ? item.festival_price
      : (typeof item.list_price === 'number' ? item.list_price : fb.unit_price);
    const listBagPrice = Math.round((typeof item.list_price === 'number' ? item.list_price : unitPrice) * per) || fb.price_rials;
    const pack = usePack
      ? `${item.pack_unit} ${faNum(item.pack_content_milli / 1000)} ${item.unit || 'کیلوگرم'}ی`
      : fb.pack;
    const bagPrice = Math.round(unitPrice * per) || fb.price_rials;
    const liveShort = item.name ? String(item.name).replace(/^برنج\s+/, '').trim() : fb.short;
    return {
      ...fb,
      ...item,
      short: liveShort || fb.short,
      swatch: fb.swatch,
      unit_price: unitPrice,
      list_bag_price: listBagPrice,
      has_festival: hasFestival,
      per,
      pack,
      unit: item.unit || fb.unit,
      price_rials: bagPrice,
      in_stock: item.availability ? item.availability !== 'out_of_stock' : (item.in_stock ?? true),
    };
  });
}

function drawDynamicPlaqueCanvas(idx) {
  const p = products[idx] || FALLBACK_PRODUCTS[idx % 5];
  let c = dynamicPlaqueCanvases[idx];
  let tex = dynamicPlaqueTextures[idx];
  if (!c) {
    c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    dynamicPlaqueCanvases[idx] = c;
    tex = new THREE.CanvasTexture(c);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
    dynamicPlaqueTextures[idx] = tex;
  }

  const ctx = c.getContext('2d');
  const W = c.width, H = c.height;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1f150d');
  bg.addColorStop(0.55, '#170f09');
  bg.addColorStop(1, '#120b07');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#d4aa54';
  ctx.lineWidth = 10;
  ctx.strokeRect(20, 20, W - 40, H - 40);
  ctx.strokeStyle = 'rgba(228, 190, 108, 0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const title = p.short || shortName(p, FALLBACK_PRODUCTS[idx % 5]);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '700 92px Vazirmatn, Tahoma, sans-serif';
  ctx.fillText(title, W * 0.5, 148, W - 120);

  let subText = p.region || p.pack || 'برداشت مستقیم شمال';
  let subColor = '#c8b288';
  if (!p.in_stock) {
    subText = 'ناموجود در حجره';
    subColor = '#f0947d';
  } else if (p.has_festival) {
    subText = 'پیشنهاد ویژه جشنواره';
    subColor = '#ffd778';
  }
  ctx.fillStyle = subColor;
  ctx.font = '600 46px Vazirmatn, Tahoma, sans-serif';
  ctx.fillText(subText, W * 0.5, 250, W - 130);

  ctx.strokeStyle = 'rgba(218, 176, 88, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(150, 304);
  ctx.lineTo(W - 150, 304);
  ctx.stroke();

  const priceText = `${faNum(p.price_rials)} ریال`;
  if (!p.in_stock) {
    ctx.fillStyle = '#d98c76';
    ctx.font = '700 66px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText('فعلاً ناموجود', W * 0.5, 386, W - 120);
  } else if (p.has_festival && p.list_bag_price > p.price_rials) {
    ctx.fillStyle = '#f6cf73';
    ctx.font = '700 72px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(priceText, W * 0.5, 366, W - 130);
    const oldText = `${faNum(p.list_bag_price)} ریال`;
    ctx.fillStyle = 'rgba(215, 200, 174, 0.62)';
    ctx.font = '400 38px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(oldText, W * 0.5, 434, W - 160);
    const ow = Math.min(ctx.measureText(oldText).width, W - 180);
    ctx.strokeStyle = 'rgba(235, 130, 110, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(W * 0.5 - ow * 0.52, 434);
    ctx.lineTo(W * 0.5 + ow * 0.52, 434);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#f2ca70';
    ctx.font = '700 78px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText(priceText, W * 0.5, 390, W - 120);
  }

  tex.needsUpdate = true;
  return tex;
}

function syncDynamicProductDisplays() {
  for (let i = 0; i < Math.min(5, products.length); i++) {
    drawDynamicPlaqueCanvas(i);
    const p = products[i];
    const pin = sackPinEls[i];
    if (pin && p) {
      const strong = pin.querySelector('strong');
      const span = pin.querySelector('span');
      if (strong) strong.textContent = p.short;
      if (span) span.textContent = p.in_stock ? `${faNum(p.price_rials)} ریال` : 'ناموجود';
    }
    if (mobileRiceBar && mobileRiceBar.children[i] && p) {
      const sp = mobileRiceBar.children[i].querySelector('span');
      if (sp) sp.textContent = p.short;
    }
  }
  for (const t of clickableTargets) {
    if (t.kind === 'sack' && products[t.index]) {
      const p = products[t.index];
      t.label = `${cleanName(p)} — ${faNum(p.price_rials)} ریال`;
    }
  }
  if (activeProductIdx >= 0 && products[activeProductIdx]) {
    const p = products[activeProductIdx];
    drawerName.textContent = cleanName(p);
    drawerPrice.textContent = `${faNum(p.price_rials)} ریال`;
    drawerStock.textContent = p.in_stock ? 'موجود در حجره' : 'ناموجود';
  }
  writeVsCart();
  updateCartUI();
  renderCatalogGrid();
}

async function refreshLiveCatalogue() {
  try {
    const res = await Promise.resolve(null);
    if (!res.ok) return;
    const cat = await res.json();
    if (!Array.isArray(cat.items) || cat.items.length < 5) return;
    const parsed = parseCatalogueItems(cat.items);
    const sig = JSON.stringify(parsed.map((x) => [x.id, x.name, x.price_rials, x.list_bag_price, x.has_festival, x.in_stock]));
    if (sig === lastCatalogueSig) return;
    lastCatalogueSig = sig;
    products = parsed;
    syncDynamicProductDisplays();
  } catch {}
}

async function initWorld() {
  setLoaderTarget(16);

  // Fetch live Babol weather strictly non-blocking in background so external weather API NEVER stalls startup!
  fetchLiveBabolWeather().catch(() => {});

  try {
    const [mRes, cRes] = await Promise.all([
      fetch('./theme2_manifest.json'),
      Promise.resolve(null).catch(() => null),
      document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve(),
    ]);
    manifest = await mRes.json();
    if (cRes && cRes.ok) {
      const cat = await cRes.json();
      if (Array.isArray(cat.items) && cat.items.length >= 5) {
        products = parseCatalogueItems(cat.items);
        lastCatalogueSig = JSON.stringify(products.map((x) => [x.id, x.name, x.price_rials, x.list_bag_price, x.has_festival, x.in_stock]));
      }
    }
  } catch (err) {
    console.warn('Catalogue fallback active:', err);
  }

  setLoaderTarget(24);

  const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  const bt = manifest.baked_textures || {};

  // Weighted byte-level progress across all 3D models & Cycles textures (24% -> 88%)
  const assetWeights = [0.36, 0.16, 0.14, 0.16, 0.06, 0.04, 0.04, 0.04];
  const assetFracs = new Array(assetWeights.length).fill(0);
  const bumpAsset = (idx, f) => {
    assetFracs[idx] = Math.max(assetFracs[idx], Math.min(1, f));
    let sum = 0;
    for (let i = 0; i < assetWeights.length; i++) sum += assetWeights[i] * assetFracs[i];
    setLoaderTarget(24 + sum * 64);
  };
  const glbProg = (idx) => (xhr) => {
    if (xhr && xhr.total > 0) bumpAsset(idx, xhr.loaded / xhr.total);
  };
  const trackGLB = (idx, url) => loadGLB(url, glbProg(idx)).then((g) => { bumpAsset(idx, 1); return g; });
  const trackTex = (idx, url) => loadTex(url).then((t) => { bumpAsset(idx, 1); return t; }).catch(() => { bumpAsset(idx, 1); return null; });

  const [
    hojrehGltf,
    sacksGltf,
    pickupGltf,
    treesGltf,
    hojrehLightMap,
    riceAlbedoTex,
    riceNormalTex,
    riceRoughTex,
  ] = await Promise.all([
    trackGLB(0, manifest.models.hojreh),
    trackGLB(1, manifest.models.sacks),
    trackGLB(2, manifest.models.pickup),
    manifest.models.trees ? trackGLB(3, manifest.models.trees) : (bumpAsset(3, 1), Promise.resolve(null)),
    trackTex(4, bt.hojreh_lightmap || './tex/hojreh_lightmap.webp'),
    trackTex(5, bt.rice_albedo || './tex/rice_grains_albedo.webp'),
    trackTex(6, bt.rice_normal || './tex/rice_grains_normal.webp'),
    trackTex(7, bt.rice_rough || './tex/rice_grains_rough.webp'),
  ]);

  setLoaderTarget(92);

  if (hojrehLightMap) {
    hojrehLightMap.flipY = false;
    hojrehLightMap.channel = 1; // TEXCOORD_1 (UVMap_Light)
    hojrehLightMap.colorSpace = THREE.SRGBColorSpace;
    hojrehLightMap.anisotropy = maxAniso;
    hojrehLightMap.needsUpdate = true;
  }

  if (riceAlbedoTex) {
    riceAlbedoTex.flipY = false;
    riceAlbedoTex.colorSpace = THREE.SRGBColorSpace;
    riceAlbedoTex.wrapS = THREE.RepeatWrapping;
    riceAlbedoTex.wrapT = THREE.RepeatWrapping;
    riceAlbedoTex.anisotropy = maxAniso;
  }
  if (riceNormalTex) {
    riceNormalTex.flipY = false;
    riceNormalTex.wrapS = THREE.RepeatWrapping;
    riceNormalTex.wrapT = THREE.RepeatWrapping;
    riceNormalTex.anisotropy = maxAniso;
  }
  if (riceRoughTex) {
    riceRoughTex.flipY = false;
    riceRoughTex.wrapS = THREE.RepeatWrapping;
    riceRoughTex.wrapT = THREE.RepeatWrapping;
    riceRoughTex.anisotropy = maxAniso;
  }

  if (treesGltf?.scene) mountPhotorealistic3DTrees(treesGltf.scene);

  // 1) Mount Baked-Cycles Hojreh + Courtyard + Side Brick Walls + Fence + Street Lamps
  const hojreh = hojrehGltf.scene;
  upgradeGlassAndShadows(hojreh, hojrehLightMap);
  hojreh.traverse((o) => {
    // Shift foreground left lamppost & fence end subtly outward so the 3/4 establishing view is 100% unobstructed!
    if (/^Lamp(Post|Arm|Cap|Glass)_2$/.test(o.name)) {
      o.position.x -= 2.05;
    }
    if (/^Fence(Post|RailA|RailB)_(7|8)$/.test(o.name)) {
      o.visible = false;
    }
    if (o.isMesh && o.material && /Sidewalk|BazaarLane|StreetCurb|CourtyardGarden/.test(o.name)) {
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (typeof m.roughness === 'number' && !wetExteriorMats.some((r) => r.mat === m)) {
        wetExteriorMats.push({ mat: m, baseRoughness: m.roughness });
      }
    }
    if (o.name === 'DOOR_LEAF_L') doorLeafL = o;
    if (o.name === 'DOOR_LEAF_R') doorLeafR = o;
    const mBead = o.name.match(/^ABACUS_BEAD_(\d)_(\d)$/);
    if (mBead) {
      const r = Number(mBead[1]), c = Number(mBead[2]);
      o.userData.baseX = o.position.x;
      abacusBeads[r][c] = o;
    }
    if (o.name.startsWith('FrameArt_')) {
      const fi = Number(o.name.split('_')[1]);
      clickableTargets.push({ mesh: o, kind: 'frame', index: fi, label: `قاب ${faNum(fi + 1)}: ${STORY_WALL[fi].title}` });
    }
    if (o.name.startsWith('PlaqueFace_')) {
      const pi = Number(o.name.split('_')[1]);
      if (o.isMesh && o.material) {
        o.material = o.material.clone();
        o.material.map = drawDynamicPlaqueCanvas(pi);
        o.material.needsUpdate = true;
      }
      const p = products[pi];
      if (p) clickableTargets.push({ mesh: o, kind: 'sack', index: pi, label: `${cleanName(p)} — ${faNum(p.price_rials)} ریال` });
    } else if (o.name.startsWith('PlaqueBoard_')) {
      const pi = Number(o.name.split('_')[1]);
      const p = products[pi];
      if (p) clickableTargets.push({ mesh: o, kind: 'sack', index: pi, label: `${cleanName(p)} — ${faNum(p.price_rials)} ریال` });
    }
    if (o.name.startsWith('ABACUS_') || o.name.startsWith('Abacus_') || o.name.startsWith('Counter_') || o.name.startsWith('OrderPallet_In_')) {
      clickableTargets.push({ mesh: o, kind: 'counter', index: 0, label: 'میز حجره‌دار، چرتکه و سکوی چیدمان سفارش' });
    }
    if (o.name.startsWith('OrderPallet_Out_')) {
      clickableTargets.push({ mesh: o, kind: 'outdoor_pallet', index: 0, label: 'سکوی چیدمان سفارش بالای ۱۰ کیسه (کنار وانت)' });
    }
  });
  scene.add(hojreh);

  // 2) Mount Parked Blue Iranian Zamyad Pickup in the Courtyard (aligned 1:1 with baked Cycles ground shadow!)
  pickupRoot = pickupGltf.scene;
  upgradeGlassAndShadows(pickupRoot);
  const pkPos = manifest.pickup?.parked_pos || [2.85, 0.0, -45.6];
  const pkRot = manifest.pickup?.parked_rotY ?? -0.28;
  pickupRoot.position.set(pkPos[0], pkPos[1], pkPos[2]);
  pickupRoot.rotation.set(0, pkRot, 0);
  pickupRoot.traverse((o) => {
    if (o.name === 'PICKUP_TARP_GROUP') pickupTarpGroup = o;
    if (o.isMesh && o.material && (o.name === 'Tarp_MainShell' || o.name === 'Tarp_RearFlap')) {
      const m = o.material;
      if (!pickupTarpMats.some((r) => r.mat === m)) {
        pickupTarpMats.push({ mat: m, baseRoughness: m.roughness ?? 0.44, baseColor: m.color.clone() });
      }
    }
  });
  scene.add(pickupRoot);
  applyLiveWeatherSurfaceEffects();
  setInterval(fetchLiveBabolWeather, 900000);

  // 3) Extract Sack Templates & Upgrade ALL 5 Open Rice Mounds with our 52,000-Kernel Cycles-Baked 3D Rice PBR!
  const openTemplates = [];
  let closedTpl = null;
  sacksGltf.scene.traverse((o) => {
    const mOpen = o.name.match(/^OPEN_SACK_(\d)$/);
    if (mOpen) openTemplates[Number(mOpen[1])] = o;
    const mClosedVar = o.name.match(/^CLOSED_SACK_(\d)$/);
    if (mClosedVar) closedVarTemplates[Number(mClosedVar[1])] = o;
    const mSackLbl = o.name.match(/^ClosedSackLabel(?:Top|Front)_(\d)$/);
    if (mSackLbl && o.isMesh && o.material) {
      const li = Number(mSackLbl[1]);
      o.material = o.material.clone();
      o.material.map = drawDynamicPlaqueCanvas(li);
      o.material.needsUpdate = true;
    }
    const mRice = o.name.match(/^OpenSackRice_(\d)$/);
    if (mRice && o.isMesh && riceAlbedoTex && riceNormalTex) {
      const ri = Number(mRice[1]) % RICE_VARIETY_OPTICS.length;
      const opt = RICE_VARIETY_OPTICS[ri];
      const mapC = riceAlbedoTex.clone();
      mapC.needsUpdate = true;
      mapC.repeat.set(opt.repeat, opt.repeat);
      const nrmC = riceNormalTex.clone();
      nrmC.needsUpdate = true;
      nrmC.repeat.set(opt.repeat, opt.repeat);
      const rghC = riceRoughTex ? riceRoughTex.clone() : null;
      if (rghC) {
        rghC.needsUpdate = true;
        rghC.repeat.set(opt.repeat, opt.repeat);
      }
      o.material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(opt.tint),
        map: mapC,
        normalMap: nrmC,
        normalScale: new THREE.Vector2(opt.normalScale, opt.normalScale),
        roughnessMap: rghC || null,
        roughness: rghC ? 0.92 : 0.48,
        metalness: 0.0,
        envMapIntensity: 0.36,
      });
    }
    if (o.name === 'CLOSED_SACK') closedTpl = o;
  });

  const cloneClean = (tpl) => {
    const c = tpl.clone(true);
    c.position.set(0, 0, 0);
    c.rotation.set(0, 0, 0);
    c.scale.set(1, 1, 1);
    upgradeGlassAndShadows(c);
    return c;
  };

  // Load 6 stitched 10kg burlap sacks neatly seated inside the parked pickup's wooden slat bed
  if (closedTpl && pickupRoot) {
    const bedLocalSlots = [
      [-0.42, 0.67, 0.55], [0.00, 0.67, 0.55], [0.42, 0.67, 0.55],
      [-0.42, 0.67, 1.25], [0.00, 0.67, 1.25], [0.42, 0.67, 1.25],
    ];
    bedLocalSlots.forEach((bpos, idx) => {
      const sack = cloneClean(closedTpl);
      sack.position.set(bpos[0], bpos[1], bpos[2]);
      sack.rotation.set(0, 0.12 * (idx % 2 === 0 ? 1 : -1), 0);
      pickupRoot.add(sack);
    });
  }

  // 4) 6 Open Burlap Sacks behind the Hojreh storefront glass display windows
  for (const ws of manifest.window_open_sacks) {
    const s = cloneClean(openTemplates[ws.index % openTemplates.length]);
    s.position.set(...ws.pos);
    s.rotation.y = ws.rotY;
    s.scale.setScalar(1.06);
    scene.add(s);
  }

  // 5) 26 Stitched 10kg Warehouse Sacks on recessed Qazaqi brick shelves
  if (closedTpl) {
    manifest.warehouse_shelf_sacks.forEach((pos, idx) => {
      const s = cloneClean(closedTpl);
      s.position.set(...pos);
      s.rotation.y = idx < 18 ? (Math.PI * 0.5 + (idx % 3 - 1) * 0.12) : ((idx % 2 - 0.5) * 0.16);
      s.scale.setScalar(0.92);
      scene.add(s);
    });
  }

  // 6) 5 HERO INTERACTIVE OPEN BURLAP RICE SACKS on the Walnut Display Bench
  manifest.hero_sack_slots.forEach((slot, idx) => {
    const s = cloneClean(openTemplates[idx]);
    s.position.set(...slot.pos);
    s.rotation.y = slot.rotY;
    s.scale.setScalar(1.16);
    scene.add(s);
    heroSackGroups.push(s);

    addGroundShadow(slot.pos[0], slot.pos[1] + 0.008, slot.pos[2], 0.34, 0.34, 0.45);

    let scoop = null;
    s.traverse((child) => {
      if (child.name.startsWith('SCOOP_') && child.children.length > 0) {
        scoop = child;
        child.userData.baseY = child.position.y;
        child.userData.baseRotX = child.rotation.x;
      }
      if (child.isMesh) {
        const p = products[idx];
        clickableTargets.push({
          mesh: child,
          kind: 'sack',
          index: idx,
          label: `${cleanName(p)} — ${faNum(p.price_rials)} ریال (برای بررسی کلیک کنید)`,
        });
      }
    });
    heroScoops.push(scoop);
  });

  buildSackPinsAndSwitcher();
  readVsCartIntoState();
  syncDynamicProductDisplays();
  setInterval(refreshLiveCatalogue, 30000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshLiveCatalogue();
  });

  // Render first 3/4 establishing frame immediately before fading curtain
  updateAtmosphere(scrollSmooth);
  updateStoryChoreography(scrollSmooth, 0);
  sampleCameraSpline(scrollSmooth, camPosTmp, camTgtTmp);
  camera.position.copy(camPosTmp);
  controls.target.copy(camTgtTmp);
  camera.lookAt(camTgtTmp);
  renderer.render(scene, camera);

  setLoaderTarget(100);
  loaderWorldReady = true;
  window.__KANDUJ_THEME2_READY__ = true;
}

// ============================================================================
// 6. SMOOTH 3/4 COURTYARD CORNER -> OPEN DOORS -> 5 RICE SACKS CAMERA SPLINE
// ============================================================================
const CAM_KEYS = [
  { t: 0.00, pos: new THREE.Vector3(-3.45, 2.02, -42.05), tgt: new THREE.Vector3( 0.48, 1.94, -50.60) }, // Unobstructed 3/4 Side Courtyard + Pickup + Brick Wings + Open Doors
  { t: 0.30, pos: new THREE.Vector3(-1.75, 1.94, -44.85), tgt: new THREE.Vector3( 0.16, 1.96, -51.40) }, // Diagonal sweep keeping full brass KANDUJ sign framed!
  { t: 0.54, pos: new THREE.Vector3(-0.24, 1.80, -48.10), tgt: new THREE.Vector3( 0.00, 1.66, -55.00) }, // Aligning straight with wide-open glowing doorway
  { t: 0.76, pos: new THREE.Vector3( 0.24, 1.76, -51.70), tgt: new THREE.Vector3(-0.48, 1.32, -56.40) }, // Gliding inside onto Persian carpet
  { t: 0.90, pos: new THREE.Vector3( 1.68, 1.84, -54.20), tgt: new THREE.Vector3(-1.58, 0.94, -55.90) }, // Sweeping toward walnut rice bench
  { t: 1.00, pos: new THREE.Vector3( 2.68, 1.90, -55.65), tgt: new THREE.Vector3(-2.10, 0.78, -55.65) }, // Exact CAM_SACKS interactive arrival!
];

function sampleCameraSpline(t, outPos, outTgt) {
  const ct = clamp01(t);
  let idx = 0;
  for (let i = 0; i < CAM_KEYS.length - 1; i++) {
    if (ct >= CAM_KEYS[i].t && ct <= CAM_KEYS[i + 1].t) { idx = i; break; }
  }
  const k0 = CAM_KEYS[Math.max(0, idx - 1)];
  const k1 = CAM_KEYS[idx];
  const k2 = CAM_KEYS[Math.min(CAM_KEYS.length - 1, idx + 1)];
  const k3 = CAM_KEYS[Math.min(CAM_KEYS.length - 1, idx + 2)];
  const u = (ct - k1.t) / Math.max(0.0001, k2.t - k1.t);
  const cr = (p0, p1, p2, p3, s) => {
    const s2 = s * s, s3 = s2 * s;
    return 0.5 * ((2 * p1) + (-p0 + p2) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s2 + (-p0 + 3 * p1 - 3 * p2 + p3) * s3);
  };
  outPos.set(cr(k0.pos.x, k1.pos.x, k2.pos.x, k3.pos.x, u), cr(k0.pos.y, k1.pos.y, k2.pos.y, k3.pos.y, u), cr(k0.pos.z, k1.pos.z, k2.pos.z, k3.pos.z, u));
  outTgt.set(cr(k0.tgt.x, k1.tgt.x, k2.tgt.x, k3.tgt.x, u), cr(k0.tgt.y, k1.tgt.y, k2.tgt.y, k3.tgt.y, u), cr(k0.tgt.z, k1.tgt.z, k2.tgt.z, k3.tgt.z, u));
}

let scrollTarget = 0;
let scrollSmooth = 0;
let inShopInteractive = false;
let manualCamGoal = null;
let lastChapterIdx = -1;

// REAL-TIME BABOL ATMOSPHERE HARMONIZED WITH BAKED CYCLES LIGHTMAP
const ATMO_TMP = {
  bg: new THREE.Color(),
  fog: new THREE.Color(),
  sun: new THREE.Color(),
  pano: new THREE.Color(),
  hemiSky: new THREE.Color(),
  hemiGnd: new THREE.Color(),
};

function getLiveAtmosphereTarget() {
  const phase = liveWeather.phase || (liveWeather.is_day ? 'day' : 'night');
  const rain = clamp01(Number(liveWeather.rain_intensity || 0));
  const clouds = clamp01(Number(liveWeather.cloud_cover ?? 55) / 100);
  const foggy = liveWeather.condition === 'fog';
  const snow = clamp01(Number(liveWeather.snow_intensity || 0)) || (liveWeather.condition === 'snow' ? 0.8 : 0);

  if (phase === 'night') {
    return { bg: '#1c2230', fog: '#202634', fogD: 0.011, sun: '#9eb6db', sunI: 0.30, pano: '#444b5e', hemiSky: '#3b4a68', hemiGnd: '#1b221a', hemiI: 0.34, extLantern: 4.8, intLmMul: 1.04, extLmMul: 0.38 };
  }
  if (phase === 'dawn' || phase === 'golden') {
    return { bg: '#ddb892', fog: '#d7b694', fogD: 0.010, sun: '#ffcf88', sunI: 1.50, pano: '#ffe4c4', hemiSky: '#ffdfb8', hemiGnd: '#36412d', hemiI: 0.52, extLantern: 2.6, intLmMul: 1.02, extLmMul: 0.88 };
  }
  if (snow > 0.05) {
    return { bg: '#cad6df', fog: '#d5e0e8', fogD: 0.014, sun: '#eef5fb', sunI: 1.20, pano: '#dde7ef', hemiSky: '#e8f1f8', hemiGnd: '#6b7578', hemiI: 0.68, extLantern: 2.2, intLmMul: 1.00, extLmMul: 0.78 };
  }
  if (rain > 0.05) {
    return { bg: '#b6c3cc', fog: '#c1cdd5', fogD: 0.0125, sun: '#e6eff6', sunI: 1.18, pano: '#cfdbe3', hemiSky: '#dfeaf2', hemiGnd: '#3c4b39', hemiI: 0.64, extLantern: 2.2, intLmMul: 1.02, extLmMul: 0.74 };
  }
  if (foggy || clouds >= 0.72) {
    return { bg: '#c8d3d8', fog: '#d2dbd8', fogD: foggy ? 0.015 : 0.0095, sun: '#f5ead6', sunI: 1.40, pano: '#e3eae9', hemiSky: '#e4eef4', hemiGnd: '#3a4a34', hemiI: 0.58, extLantern: 1.6, intLmMul: 1.00, extLmMul: 0.88 };
  }
  return { bg: '#c2d7e5', fog: '#d2e0dc', fogD: 0.0075, sun: '#fff1d2', sunI: 1.62, pano: '#ffffff', hemiSky: '#e6f2ff', hemiGnd: '#3b4f2e', hemiI: 0.54, extLantern: 1.3, intLmMul: 1.00, extLmMul: 0.96 };
}

function updateAtmosphere(p) {
  const t = getLiveAtmosphereTarget();
  const indoorBlend = smoothstep(0.60, 0.88, p);

  ATMO_TMP.bg.set(t.bg);
  ATMO_TMP.fog.set(t.fog);
  ATMO_TMP.sun.set(t.sun);
  ATMO_TMP.pano.set(t.pano);
  ATMO_TMP.hemiSky.set(t.hemiSky);
  ATMO_TMP.hemiGnd.set(t.hemiGnd);

  scene.background.copy(ATMO_TMP.bg);
  scene.fog.color.copy(ATMO_TMP.fog);
  scene.fog.density = THREE.MathUtils.lerp(t.fogD, 0.0018, indoorBlend);
  sunLight.color.copy(ATMO_TMP.sun);
  sunLight.intensity = THREE.MathUtils.lerp(t.sunI, Math.min(t.sunI, 0.42), indoorBlend);
  hemiLight.color.copy(ATMO_TMP.hemiSky);
  hemiLight.groundColor.copy(ATMO_TMP.hemiGnd);
  hemiLight.intensity = THREE.MathUtils.lerp(t.hemiI, 0.34, indoorBlend);
  skyCylMat.color.copy(ATMO_TMP.pano);
  skyCapMat.color.copy(ATMO_TMP.bg);
  for (const el of extLanternLights) el.intensity = t.extLantern;
  for (const sl of extSignLamps) sl.intensity = Math.max(1.2, Math.min(2.6, t.extLantern * 0.9));
  const intLm = lightmapInteriorBase * t.intLmMul;
  const extLm = lightmapExteriorBase * t.extLmMul;
  for (const m of interiorLmMats) m.lightMapIntensity = intLm;
  for (const m of exteriorLmMats) m.lightMapIntensity = extLm;
}

function updateBabolRain(dt) {
  const rain = clamp01(Number(liveWeather.rain_intensity || 0));
  const snow = clamp01(Number(liveWeather.snow_intensity || 0)) || (liveWeather.condition === 'snow' ? 0.8 : 0);

  if (snow > 0.05) {
    babolRain.lines.visible = false;
    babolSnow.pts.visible = true;
    const activeFlakes = Math.floor(SNOW_MAX_FLAKES * (0.4 + snow * 0.6));
    const windDrift = ((liveWeather.wind_kmh || 8) / 22) * 0.35;
    const sarr = babolSnow.geom.attributes.position.array;
    const nowT = performance.now() * 0.0014;
    for (let i = 0; i < SNOW_MAX_FLAKES; i++) {
      const idx = i * 3;
      if (i >= activeFlakes) { sarr[idx + 1] = -99; continue; }
      const f = snowFlakes[i];
      f.y -= f.speed * (0.75 + snow * 0.35) * dt;
      f.x += (windDrift + Math.sin(nowT + f.sway) * 0.45) * dt;
      if (f.y < 0.05) {
        f.y = 9.5 + Math.random() * 2.5;
        f.z = -34.0 - Math.random() * 16.75;
        f.x = (Math.random() - 0.5) * 18;
      }
      sarr[idx + 0] = f.x; sarr[idx + 1] = f.y; sarr[idx + 2] = f.z;
    }
    babolSnow.geom.attributes.position.needsUpdate = true;
    return;
  }

  babolSnow.pts.visible = false;
  if (rain <= 0.05) {
    babolRain.lines.visible = false;
    return;
  }
  babolRain.lines.visible = true;
  const activeDrops = Math.floor(RAIN_MAX_DROPS * (0.35 + rain * 0.65));
  const windDrift = ((liveWeather.wind_kmh || 8) / 18) * 0.16;
  const arr = babolRain.geom.attributes.position.array;
  for (let i = 0; i < RAIN_MAX_DROPS; i++) {
    const idx = i * 6;
    if (i >= activeDrops) { arr[idx + 1] = -99; arr[idx + 4] = -99; continue; }
    const d = rainDrops[i];
    d.y -= d.speed * (0.78 + rain * 0.35) * dt;
    d.x += windDrift * d.speed * dt * 0.25;
    if (d.y < 0.05) {
      d.y = 9.8 + Math.random() * 2.5;
      d.z = -34.0 - Math.random() * 16.75;
      d.x = (Math.random() - 0.5) * 18;
    }
    arr[idx + 0] = d.x; arr[idx + 1] = d.y; arr[idx + 2] = d.z;
    arr[idx + 3] = d.x - windDrift * d.len; arr[idx + 4] = d.y + d.len; arr[idx + 5] = d.z;
  }
  babolRain.geom.attributes.position.needsUpdate = true;
}

function updateStoryChoreography(p) {
  // Walnut double doors start wide-inviting (~80 deg) showing the Persian carpet & glowing Hojreh interior from Frame 0,
  // and open smoothly all the way flush (~104 deg) as you walk up toward the doorway!
  const doorAngle = THREE.MathUtils.lerp(1.40, 1.80, smoothstep(0.05, 0.46, p));
  if (doorLeafL) doorLeafL.rotation.y =  doorAngle;
  if (doorLeafR) doorLeafR.rotation.y = -doorAngle;

  let chIdx = 0;
  for (let i = 0; i < CHAPTERS.length; i++) {
    if (p >= CHAPTERS[i].t0 && p < CHAPTERS[i].t1) { chIdx = i; break; }
  }
  if (chIdx !== lastChapterIdx) {
    lastChapterIdx = chIdx;
    railDots.forEach((d, idx) => d.classList.toggle('is-active', idx === chIdx));
  }
  if (scrollPrompt) {
    scrollPrompt.classList.toggle('is-hidden', p >= 0.045);
  }

  const shouldBeInteractive = p >= 0.94;
  if (shouldBeInteractive !== inShopInteractive) {
    inShopInteractive = shouldBeInteractive;
    syncOrbitTouchMode();
    shopDock.classList.toggle('is-hidden', !inShopInteractive);
    shopGuide.classList.toggle('is-hidden', !inShopInteractive || activeProductIdx >= 0);
    sackPinsLayer.classList.toggle('is-hidden', !inShopInteractive);
    btnSkipShop.classList.toggle('is-hidden', inShopInteractive);
    btnCatalog.classList.toggle('is-hidden', !inShopInteractive);
    btnReplay.classList.toggle('is-hidden', !inShopInteractive);
    if (chapterRail) chapterRail.style.opacity = inShopInteractive ? '0.32' : '1';
    if (inShopInteractive && manifest) {
      activeCamStation = 'CAM_SACKS';
      dockBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.cam === 'CAM_SACKS'));
      const preset = getResponsiveCamPreset('CAM_SACKS');
      if (preset) {
        controls.target.copy(preset.tgt);
        applyStationOrbitLimits('CAM_SACKS');
        controls.update();
      }
    } else {
      manualCamGoal = null;
      closeAllDrawers(false);
    }
  }
}

// ============================================================================
// 7. SCROLL, STATION GLIDE, SMART ZOOM-OUT & QA HOOKS
// ============================================================================
function getScrollFraction() {
  const se = document.scrollingElement || document.documentElement;
  const maxY = Math.max(1, Math.max(se.scrollHeight, document.body.scrollHeight) - window.innerHeight);
  const y = window.scrollY || se.scrollTop || document.body.scrollTop || 0;
  return clamp01(y / maxY);
}

window.addEventListener('scroll', () => {
  scrollTarget = getScrollFraction();
  if (scrollTarget < 0.92) manualCamGoal = null;
}, { passive: true });

function scrollToFraction(frac, instant = false) {
  wheelTargetY = null;
  const se = document.scrollingElement || document.documentElement;
  const maxY = Math.max(1, Math.max(se.scrollHeight, document.body.scrollHeight) - window.innerHeight);
  const top = Math.round(clamp01(frac) * maxY);
  window.scrollTo({ top, behavior: instant ? 'instant' : 'smooth' });
  scrollTarget = clamp01(frac);
  if (instant) scrollSmooth = scrollTarget;
}

function getResponsiveCamPreset(camKey) {
  const base = manifest?.cameras?.[camKey];
  if (!base) return null;
  const pos = new THREE.Vector3(...base.pos);
  const tgt = new THREE.Vector3(...base.target);
  if (isMobileView()) {
    if (camKey === 'CAM_SACKS') {
      pos.set(2.95, 1.56, -55.85);
      tgt.set(-2.10, 0.92, -55.85);
    } else if (camKey === 'CAM_COUNTER') {
      pos.set(0.15, 1.66, -55.60);
      tgt.set(0.08, 1.05, -59.05);
    } else if (camKey === 'CAM_STOREFRONT') {
      pos.set(-4.35, 2.15, -39.60);
      tgt.set(0.45, 1.85, -50.60);
    } else if (camKey === 'CAM_OUTDOOR_STACK') {
      pos.set(-0.65, 1.78, -43.40);
      tgt.set(-1.95, 0.96, -49.10);
    }
  } else if (isTabletView()) {
    if (camKey === 'CAM_SACKS') {
      pos.set(2.82, 1.92, -55.70);
      tgt.set(-2.10, 0.82, -55.70);
    }
  }
  return { pos, tgt };
}

const INDOOR_STATION_ORDER = ['CAM_INTERIOR', 'CAM_SACKS', 'CAM_GALLERY', 'CAM_COUNTER'];
function applyStationOrbitLimits(camKey, focusDist = null) {
  if (focusDist !== null) {
    controls.minAzimuthAngle = Math.PI * 0.30;
    controls.maxAzimuthAngle = Math.PI * 0.72;
    controls.minPolarAngle = Math.PI * 0.32;
    controls.maxPolarAngle = Math.PI * 0.52;
    controls.minDistance = 1.65;
    controls.maxDistance = Math.min(5.15, focusDist + 1.45);
    return;
  }
  switch (camKey) {
    case 'CAM_STOREFRONT':
    case 'CAM_OUTDOOR_STACK':
      controls.minAzimuthAngle = -Math.PI * 0.34;
      controls.maxAzimuthAngle =  Math.PI * 0.30;
      controls.minPolarAngle = Math.PI * 0.32;
      controls.maxPolarAngle = Math.PI * 0.52;
      controls.minDistance = 4.2;
      controls.maxDistance = 12.5;
      break;
    case 'CAM_INTERIOR':
      controls.minAzimuthAngle = -Math.PI * 0.14;
      controls.maxAzimuthAngle =  Math.PI * 0.38;
      controls.minPolarAngle = Math.PI * 0.34;
      controls.maxPolarAngle = Math.PI * 0.52;
      controls.minDistance = 2.1;
      controls.maxDistance = 4.65;
      break;
    case 'CAM_GALLERY':
      controls.minAzimuthAngle = -Math.PI * 0.68;
      controls.maxAzimuthAngle = -Math.PI * 0.32;
      controls.minPolarAngle = Math.PI * 0.38;
      controls.maxPolarAngle = Math.PI * 0.53;
      controls.minDistance = 1.65;
      controls.maxDistance = 3.80;
      break;
    case 'CAM_COUNTER':
      controls.minAzimuthAngle = -Math.PI * 0.20;
      controls.maxAzimuthAngle =  Math.PI * 0.20;
      controls.minPolarAngle = Math.PI * 0.36;
      controls.maxPolarAngle = Math.PI * 0.52;
      controls.minDistance = 2.2;
      controls.maxDistance = 5.0;
      break;
    case 'CAM_SACKS':
    default:
      controls.minAzimuthAngle = Math.PI * 0.32;
      controls.maxAzimuthAngle = Math.PI * 0.68;
      controls.minPolarAngle = Math.PI * 0.31;
      controls.maxPolarAngle = Math.PI * 0.52;
      controls.minDistance = 2.1;
      controls.maxDistance = 4.95;
      break;
  }
}

function goToStation(camKey, openCart = false) {
  const preset = getResponsiveCamPreset(camKey);
  if (!preset) return;
  activeCamStation = camKey;
  applyStationOrbitLimits(camKey);
  dockBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.cam === camKey));
  manualCamGoal = preset;
  if (openCart) openCartDrawer();
  else {
    closeAllDrawers(false);
    shopGuide.classList.toggle('is-hidden', !inShopInteractive || camKey !== 'CAM_SACKS');
  }
}

// Smooth Wheel Navigation: scrolling wheel FORWARD (deltaY < 0) moves FORWARD into the Hojreh!
let wheelTargetY = null;
window.addEventListener('wheel', (e) => {
  if (!catalogModal.classList.contains('is-hidden')) return;
  if (e.target && e.target.closest && e.target.closest('.drawer, .frame-modal')) return;
  if (inShopInteractive) {
    if (activeProductIdx >= 0 && e.deltaY > 24 && performance.now() > userZoomedOutCooldown) {
      e.preventDefault();
      userZoomedOutCooldown = performance.now() + 650;
      goToStation('CAM_SACKS');
    } else if (e.target !== canvas) {
      e.preventDefault();
    }
    return;
  }
  if (Math.abs(e.deltaY) > 0) {
    e.preventDefault();
    const maxY = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const step = Math.max(-115, Math.min(115, -e.deltaY * 0.44));
    if (wheelTargetY === null || Math.abs(wheelTargetY - window.scrollY) > 260) {
      wheelTargetY = window.scrollY;
    }
    wheelTargetY = Math.max(0, Math.min(maxY, wheelTargetY + step));
    window.scrollTo({ top: Math.round(wheelTargetY), behavior: 'auto' });
    scrollTarget = clamp01(wheelTargetY / maxY);
  }
}, { passive: false });

const heldKeys = new Set();
function isTypingInField(target) {
  return Boolean(target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable));
}

window.addEventListener('keydown', (e) => {
  if (isTypingInField(e.target)) return;
  if (!catalogModal.classList.contains('is-hidden')) {
    if (e.key === 'Escape') closeCatalogModal();
    return;
  }

  if (inShopInteractive) {
    if (e.key === 'Escape') {
      if (activeProductIdx >= 0) goToStation('CAM_SACKS');
      else closeAllDrawers(false);
      return;
    }
    if (activeProductIdx >= 0) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        openProductDrawer((activeProductIdx + (e.key === 'ArrowRight' ? 1 : -1) + 5) % 5);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        goToStation('CAM_SACKS');
      }
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const curIdx = INDOOR_STATION_ORDER.indexOf(activeCamStation);
      const baseIdx = curIdx >= 0 ? curIdx : 1;
      const delta = e.key === 'ArrowLeft' ? 1 : -1;
      goToStation(INDOOR_STATION_ORDER[(baseIdx + delta + INDOOR_STATION_ORDER.length) % INDOOR_STATION_ORDER.length]);
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'PageDown') {
      e.preventDefault();
      if (activeCamStation === 'CAM_COUNTER' || activeCamStation === 'CAM_GALLERY') goToStation('CAM_SACKS');
      else if (activeCamStation === 'CAM_SACKS') goToStation('CAM_INTERIOR');
      return;
    }
    if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      if (activeCamStation === 'CAM_STOREFRONT' || activeCamStation === 'CAM_OUTDOOR_STACK' || activeCamStation === 'CAM_INTERIOR') goToStation('CAM_SACKS');
      else if (activeCamStation === 'CAM_SACKS' || activeCamStation === 'CAM_GALLERY') goToStation('CAM_COUNTER');
      return;
    }
    return;
  }

  if (['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'PageUp', 'PageDown'].includes(e.key)) {
    e.preventDefault();
    heldKeys.add(e.key);
    if (!e.repeat) {
      const forward = (e.key === 'ArrowUp' || e.key === 'ArrowRight' || e.key === 'PageUp');
      const tapStep = (e.key === 'PageUp' || e.key === 'PageDown') ? 0.22 : 0.055;
      const nextFrac = clamp01(scrollTarget + (forward ? tapStep : -tapStep));
      const maxY = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const nextTop = Math.round(nextFrac * maxY);
      wheelTargetY = nextTop;
      window.scrollTo({ top: nextTop, behavior: 'auto' });
      scrollTarget = nextFrac;
    }
  }
});

window.addEventListener('keyup', (e) => heldKeys.delete(e.key));
window.addEventListener('blur', () => heldKeys.clear());

// Deterministic QA Verification & Live Calibration Hooks
window.__KANDUJ_TUNE_LIGHTMAP__ = (intVal, extVal = null) => {
  lightmapInteriorBase = Number(intVal) || 2.25;
  if (extVal !== null) lightmapExteriorBase = Number(extVal);
  updateAtmosphere(scrollSmooth);
  renderer.render(scene, camera);
};
window.__KANDUJ_SET_SCROLL__ = (frac) => {
  manualCamGoal = null;
  scrollToFraction(frac, true);
  updateAtmosphere(scrollSmooth);
  updateStoryChoreography(scrollSmooth);
  const p = new THREE.Vector3(), t = new THREE.Vector3();
  sampleCameraSpline(scrollSmooth, p, t);
  camera.position.copy(p);
  camera.lookAt(t);
  controls.target.copy(t);
  controls.update();
  updateBabolRain(0.03);
  updateSackPinsProjection();
  renderer.render(scene, camera);
};
window.__KANDUJ_GO_CAM__ = (camName) => {
  window.__KANDUJ_SET_SCROLL__(1.0);
  closeAllDrawers(false);
  const preset = getResponsiveCamPreset(camName);
  if (preset) {
    activeCamStation = camName;
    applyStationOrbitLimits(camName);
    camera.position.copy(preset.pos);
    controls.target.copy(preset.tgt);
    camera.lookAt(preset.tgt);
    controls.update();
    manualCamGoal = null;
    shopGuide.classList.toggle('is-hidden', camName !== 'CAM_SACKS');
    dockBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.cam === camName));
    updateBabolRain(0.03);
    updateSackPinsProjection();
    renderer.render(scene, camera);
  }
};
window.__KANDUJ_SET_CAM__ = (pos, tgt) => {
  manualCamGoal = null;
  camera.position.set(pos[0], pos[1], pos[2]);
  controls.target.set(tgt[0], tgt[1], tgt[2]);
  camera.lookAt(tgt[0], tgt[1], tgt[2]);
  controls.update();
  updateBabolRain(0.03);
  renderer.render(scene, camera);
};
window.__KANDUJ_SET_WEATHER_OVERRIDE__ = (patch) => {
  liveWeather = { ...liveWeather, ...(patch || {}) };
  applyLiveWeatherSurfaceEffects();
  updateAtmosphere(scrollSmooth);
  updateBabolRain(0.04);
  renderer.render(scene, camera);
};
window.__KANDUJ_OPEN_SACK__ = (idx) => {
  openProductDrawer(idx);
  if (manualCamGoal) {
    camera.position.copy(manualCamGoal.pos);
    controls.target.copy(manualCamGoal.tgt);
    camera.lookAt(manualCamGoal.tgt);
    controls.update();
    manualCamGoal = null;
    updateSackPinsProjection();
    renderer.render(scene, camera);
  }
};
window.__KANDUJ_ADD_BAG__ = (idx) => adjustCart(idx, 1);
window.__KANDUJ_OPEN_CATALOG__ = () => openCatalogModal();
window.__KANDUJ_SET_CART__ = (countsObj) => {
  cartQty.clear();
  cartOrderQueue = [];
  for (const [k, v] of Object.entries(countsObj || {})) {
    const idx = Number(k);
    const n = Math.max(0, Math.min(30, Number(v) || 0));
    if (n > 0 && products[idx]) {
      cartQty.set(idx, n);
      for (let i = 0; i < n; i++) cartOrderQueue.push(idx);
    }
  }
  writeVsCart();
  updateCartUI();
  for (const item of orderSackPool) item.obj.position.y = item.targetY;
  renderDrawerQty();
  renderCatalogGrid();
};
window.__KANDUJ_GET_STACK_STATE__ = () => {
  const total = cartOrderQueue.length;
  let ls = {};
  try { ls = JSON.parse(localStorage.getItem(VS_CART_KEY) || '{}'); } catch {}
  return {
    total,
    indoorCount: Math.min(total, INDOOR_STACK_CAP),
    outdoorCount: Math.max(0, total - INDOOR_STACK_CAP),
    meshCount: orderSackPool.length,
    lsKeys: Object.keys(ls),
    lsTotal: Object.values(ls).reduce((s, l) => s + (l.n || 0), 0),
  };
};
window.__KANDUJ_TEST_LIVE_PRICE__ = (idx, newBagPriceRials, newShortName = null) => {
  if (!products[idx]) return;
  products[idx] = {
    ...products[idx],
    price_rials: newBagPriceRials,
    unit_price: Math.round(newBagPriceRials / (products[idx].per || 10)),
    ...(newShortName ? { short: newShortName, name: `برنج ${newShortName}` } : {}),
  };
  syncDynamicProductDisplays();
};

railDots.forEach((btn) => {
  btn.addEventListener('click', () => {
    manualCamGoal = null;
    scrollToFraction(Number(btn.dataset.scroll));
  });
});
btnSkipShop.addEventListener('click', () => scrollToFraction(1.0));
btnReplay.addEventListener('click', () => {
  closeAllDrawers(false);
  manualCamGoal = null;
  scrollToFraction(0.0);
});
dockBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const camKey = btn.dataset.cam;
    goToStation(camKey, camKey === 'CAM_COUNTER');
  });
});

// ============================================================================
// 8. INTERACTIVE RAYCASTING, DRAWER, 3D PINS, ABACUS & ADVANCED CATALOG
// ============================================================================
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let hoveredSackIdx = -1;

function closeAllDrawers(returnOverview = false) {
  const wasProduct = activeProductIdx >= 0;
  productDrawer.classList.add('is-hidden');
  cartDrawer.classList.add('is-hidden');
  frameModal.classList.add('is-hidden');
  activeProductIdx = -1;
  sackPinEls.forEach((el) => el.classList.remove('is-active'));
  if (returnOverview && wasProduct && manifest) {
    goToStation('CAM_SACKS');
  }
}

function getProductPhotos(idx) {
  const idMap = ['p-rice', 'p-rice-anbarbu', 'p-rice-sadri', 'p-rice-khoshpokht', 'p-rice-hashemi-ekstra'];
  const pid = products[idx]?.id || idMap[idx % idMap.length];
  return [
    `./assets/media/products/${pid}.webp`,
    `./assets/media/products/${pid}-2.webp`,
    `./tex/story_${idx % 5}.webp`,
  ];
}

function attachGrainLoupe(boxEl, imgEl, loupeEl, zoom = 2.65) {
  if (!boxEl || !imgEl || !loupeEl) return null;
  let lastPt = null;
  const paintAt = (clientX, clientY) => {
    const rect = boxEl.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
      loupeEl.classList.remove('is-active');
      boxEl.classList.remove('is-louping');
      return;
    }
    lastPt = { clientX, clientY };
    const nw = imgEl.naturalWidth || rect.width;
    const nh = imgEl.naturalHeight || rect.height;
    const boxAspect = rect.width / Math.max(1, rect.height);
    const imgAspect = nw / Math.max(1, nh);
    let dispW, dispH, offX, offY;
    if (imgAspect > boxAspect) {
      dispH = rect.height;
      dispW = dispH * imgAspect;
      offX = (rect.width - dispW) * 0.5;
      offY = 0;
    } else {
      dispW = rect.width;
      dispH = dispW / imgAspect;
      offX = 0;
      offY = (rect.height - dispH) * 0.5;
    }
    const bgW = dispW * zoom;
    const bgH = dispH * zoom;
    const lw = loupeEl.offsetWidth || 126;
    const lh = loupeEl.offsetHeight || 126;
    const bgX = lw * 0.5 - (x - offX) * zoom;
    const bgY = lh * 0.5 - (y - offY) * zoom;
    loupeEl.style.backgroundImage = `url("${imgEl.currentSrc || imgEl.src}")`;
    loupeEl.style.backgroundSize = `${bgW.toFixed(1)}px ${bgH.toFixed(1)}px`;
    loupeEl.style.backgroundPosition = `${bgX.toFixed(1)}px ${bgY.toFixed(1)}px`;
    loupeEl.style.left = `${x.toFixed(1)}px`;
    loupeEl.style.top = `${y.toFixed(1)}px`;
    loupeEl.classList.add('is-active');
    boxEl.classList.add('is-louping');
  };
  const hide = () => {
    lastPt = null;
    loupeEl.classList.remove('is-active');
    boxEl.classList.remove('is-louping');
  };
  boxEl.addEventListener('pointerdown', (e) => {
    if (e.target && e.target.closest('button')) return;
    if (e.pointerType === 'touch') {
      paintAt(e.clientX, e.clientY);
    }
  });
  boxEl.addEventListener('pointermove', (e) => {
    if (e.target && e.target.closest('button')) { hide(); return; }
    paintAt(e.clientX, e.clientY);
  });
  boxEl.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'touch') hide();
  });
  boxEl.addEventListener('pointerleave', hide);
  boxEl.addEventListener('pointercancel', hide);
  return {
    refresh: () => { if (lastPt) paintAt(lastPt.clientX, lastPt.clientY); },
    previewAtFrac: (fx = 0.52, fy = 0.48) => {
      const r = boxEl.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) paintAt(r.left + r.width * fx, r.top + r.height * fy);
    },
    hide,
  };
}
const drawerLoupeCtrl = attachGrainLoupe(drawerGallery, drawerImg, drawerLoupe, 2.65);
const lbLoupeCtrl = attachGrainLoupe(grainLbStage, grainLbImg, grainLbLoupe, 2.65);
let lbProductIdx = 0;

function setGrainLightboxSlide(slideIdx) {
  const photos = getProductPhotos(lbProductIdx);
  if (grainLbImg) {
    grainLbImg.src = photos[slideIdx % photos.length];
    grainLbImg.onload = () => lbLoupeCtrl?.refresh();
  }
  grainLbTabs.forEach((t) => t.classList.toggle('is-on', Number(t.dataset.slide) === slideIdx));
}
function openGrainLightbox(idx, slideIdx = 1) {
  if (!grainLightbox || idx < 0 || !products[idx]) return;
  lbProductIdx = idx;
  const p = products[idx];
  if (grainLbRegion) grainLbRegion.textContent = p.region || 'برداشت مستقیم شمال';
  if (grainLbTitle) grainLbTitle.textContent = cleanName(p);
  setGrainLightboxSlide(slideIdx);
  grainLightbox.classList.remove('is-hidden');
  syncOrbitTouchMode();
}
function closeGrainLightbox() {
  if (!grainLightbox) return;
  lbLoupeCtrl?.hide();
  grainLightbox.classList.add('is-hidden');
  syncOrbitTouchMode();
}
drawerMobZoom?.addEventListener('click', () => openGrainLightbox(activeProductIdx, 1));
grainLbClose?.addEventListener('click', closeGrainLightbox);
grainLightbox?.addEventListener('click', (e) => { if (e.target === grainLightbox) closeGrainLightbox(); });
grainLbTabs.forEach((btn) => btn.addEventListener('click', () => setGrainLightboxSlide(Number(btn.dataset.slide))));
window.__KANDUJ_OPEN_GRAIN_LB__ = (idx = 0) => {
  openGrainLightbox(idx, 1);
  setTimeout(() => lbLoupeCtrl?.previewAtFrac(0.50, 0.48), 260);
};
window.__KANDUJ_PREVIEW_LOUPE__ = (slideIdx = 1, fx = 0.52, fy = 0.48) => {
  if (activeProductIdx < 0) return;
  activeSlideIdx = slideIdx;
  renderDrawerSlide();
  setTimeout(() => drawerLoupeCtrl?.previewAtFrac(fx, fy), 260);
};

function renderDrawerSlide() {
  if (activeProductIdx < 0) return;
  const photos = getProductPhotos(activeProductIdx);
  drawerImg.src = photos[activeSlideIdx % photos.length];
  drawerImg.onload = () => drawerLoupeCtrl?.refresh();
  drawerDots.innerHTML = '';
  photos.forEach((_, i) => {
    const b = document.createElement('button');
    b.className = 'drawer-dot' + (i === activeSlideIdx ? ' is-on' : '');
    b.type = 'button';
    b.addEventListener('click', () => { activeSlideIdx = i; renderDrawerSlide(); });
    drawerDots.appendChild(b);
  });
}

function renderDrawerQty() {
  if (activeProductIdx < 0) return;
  const q = cartQty.get(activeProductIdx) || 0;
  drawerAdd.classList.toggle('is-hidden', q > 0);
  drawerQtyRow.classList.toggle('is-hidden', q === 0);
  qtyVal.textContent = `${faNum(q)} کیسه در سبد`;
}

function openProductDrawer(idx) {
  const p = products[idx];
  if (!p || !manifest) return;
  closeAllDrawers(false);
  activeProductIdx = idx;
  activeSlideIdx = 0;
  activeCamStation = 'CAM_SACKS';
  shopGuide.classList.add('is-hidden');

  drawerRegion.textContent = p.region || 'برداشت مستقیم شمال · کشت اول';
  drawerName.textContent = cleanName(p);
  drawerNote.textContent = p.note || FALLBACK_PRODUCTS[idx % 5].note;
  drawerPrice.textContent = `${faNum(p.price_rials)} ریال`;
  drawerStock.textContent = p.in_stock ? 'موجود در حجره' : 'ناموجود';
  drawerFullLink.href = `./theme1/product.html?id=${encodeURIComponent(p.id)}&from=theme2`;
  drawerFullLink.style.display = '';

  drawerSpecs.innerHTML = `
    <div class="spec-cell"><span>عطر طبیعی</span><strong>${p.aroma || FALLBACK_PRODUCTS[idx % 5].aroma}</strong></div>
    <div class="spec-cell"><span>قدکشیدن</span><strong>${p.elongation || FALLBACK_PRODUCTS[idx % 5].elongation}</strong></div>
    <div class="spec-cell"><span>بافت پخت</span><strong>${p.texture || FALLBACK_PRODUCTS[idx % 5].texture}</strong></div>
  `;
  if (drawerSwitcher) {
    [...drawerSwitcher.children].forEach((c) => c.classList.toggle('is-on', Number(c.dataset.idx) === idx));
  }
  sackPinEls.forEach((el, i) => el.classList.toggle('is-active', i === idx));

  renderDrawerSlide();
  renderDrawerQty();
  productDrawer.classList.remove('is-hidden');

  const slot = manifest.hero_sack_slots[idx % 5];
  const palletZ = manifest.indoor_pallet_center ? manifest.indoor_pallet_center[2] : -57.76;
  if (isMobileView()) {
    const focusZ = idx === 4 ? (slot.pos[2] * 0.72 + palletZ * 0.28) : slot.pos[2];
    focusedCamDist = 2.65;
    manualCamGoal = {
      pos: new THREE.Vector3(slot.pos[0] + focusedCamDist, slot.pos[1] + 1.02, focusZ),
      tgt: new THREE.Vector3(slot.pos[0], slot.pos[1] - 0.12, focusZ),
    };
  } else {
    const zMax = slot.pos[2] + 0.34;
    const zMin = palletZ - 0.62;
    const span = Math.max(2.2, zMax - zMin);
    const camDist = Math.max(3.35, Math.min(4.85, span * 1.02));
    focusedCamDist = camDist;
    const centerRight = (zMax + zMin) * 0.5;
    const tgtZ = centerRight + camDist * 0.20;
    manualCamGoal = {
      pos: new THREE.Vector3(-2.10 + camDist, 1.78, tgtZ),
      tgt: new THREE.Vector3(-2.10, 0.74, tgtZ),
    };
  }
  applyStationOrbitLimits('CAM_SACKS', focusedCamDist);
  dockBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.cam === 'CAM_SACKS'));
}

function openStoryFrame(fi) {
  if (!manifest) return;
  closeAllDrawers(false);
  activeCamStation = 'CAM_GALLERY';
  applyStationOrbitLimits('CAM_GALLERY');
  shopGuide.classList.add('is-hidden');
  const s = STORY_WALL[fi];
  frameStep.textContent = `قاب ${faNum(fi + 1)} از ۵ · گالری دیوار حجره`;
  frameTitle.textContent = s.title;
  frameDesc.textContent = s.desc;
  frameModal.classList.remove('is-hidden');
  const f = manifest.story_frames[fi];
  manualCamGoal = { pos: new THREE.Vector3(...f.camPos), tgt: new THREE.Vector3(...f.pos) };
  dockBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.cam === 'CAM_GALLERY'));
}

function openCartDrawer() {
  closeAllDrawers(false);
  activeCamStation = 'CAM_COUNTER';
  applyStationOrbitLimits('CAM_COUNTER');
  shopGuide.classList.add('is-hidden');
  updateCartUI(false);
  cartDrawer.classList.remove('is-hidden');
  if (manifest && inShopInteractive) {
    const preset = getResponsiveCamPreset('CAM_COUNTER');
    if (preset) manualCamGoal = preset;
    dockBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.cam === 'CAM_COUNTER'));
  }
}

function readVsCartIntoState() {
  cartQty.clear();
  cartOrderQueue = [];
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(VS_CART_KEY) || '{}') || {}; } catch { saved = {}; }
  products.forEach((p, idx) => {
    const line = saved[String(p.id)];
    const n = Math.max(0, Math.min(99, Number(line?.n || 0)));
    if (n > 0) {
      cartQty.set(idx, n);
      for (let i = 0; i < n; i++) cartOrderQueue.push(idx);
    }
  });
}

function writeVsCart() {
  let lines = {};
  try { lines = JSON.parse(localStorage.getItem(VS_CART_KEY) || '{}') || {}; } catch { lines = {}; }
  products.forEach((p, idx) => {
    const n = cartQty.get(idx) || 0;
    const id = String(p.id);
    if (n <= 0) {
      delete lines[id];
    } else {
      lines[id] = {
        id,
        name: p.name,
        price: Number(p.unit_price || Math.round(p.price_rials / (p.per || 10))),
        unit: p.unit || 'کیلوگرم',
        pack: p.pack || 'کیسه ۱۰ کیلوگرمی',
        per: Number(p.per || 10),
        n: Math.min(99, n),
      };
    }
  });
  try { localStorage.setItem(VS_CART_KEY, JSON.stringify(lines)); } catch {}
}

window.addEventListener('storage', (e) => {
  if (e.key === VS_CART_KEY) {
    readVsCartIntoState();
    updateCartUI(false);
    renderDrawerQty();
    renderCatalogGrid();
  }
});

function syncOrderSacks3D() {
  if (!manifest || !closedVarTemplates.length) return;
  const inSlots = manifest.indoor_order_slots || [];
  const outSlots = manifest.outdoor_order_slots || [];
  const maxVisual = inSlots.length + outSlots.length;
  const desired = cartOrderQueue.slice(0, maxVisual);

  let matchLen = 0;
  while (matchLen < orderSackPool.length && matchLen < desired.length && orderSackPool[matchLen].varIdx === desired[matchLen]) {
    matchLen++;
  }
  while (orderSackPool.length > matchLen) {
    const popped = orderSackPool.pop();
    orderSackGroup.remove(popped.obj);
  }
  for (let i = matchLen; i < desired.length; i++) {
    const varIdx = desired[i] % closedVarTemplates.length;
    const tpl = closedVarTemplates[varIdx] || closedVarTemplates[0];
    if (!tpl) continue;
    const isOutdoor = i >= INDOOR_STACK_CAP;
    const slot = isOutdoor ? outSlots[i - INDOOR_STACK_CAP] : inSlots[i];
    if (!slot) continue;

    const sack = tpl.clone(true);
    sack.scale.setScalar(0.95);
    upgradeGlassAndShadows(sack);
    const targetY = slot.pos[1];
    sack.position.set(slot.pos[0], targetY + 0.42, slot.pos[2]);
    sack.rotation.set(0, slot.rotY || 0, 0);
    orderSackGroup.add(sack);
    orderSackPool.push({ obj: sack, varIdx, targetY, isOutdoor });
  }
}

function adjustCart(idx, delta) {
  const cur = cartQty.get(idx) || 0;
  const next = Math.max(0, Math.min(30, cur + delta));
  if (next === cur) return;
  if (next === 0) cartQty.delete(idx);
  else cartQty.set(idx, next);

  if (next > cur) {
    for (let k = 0; k < next - cur; k++) cartOrderQueue.push(idx);
  } else {
    for (let k = 0; k < cur - next; k++) {
      const pos = cartOrderQueue.lastIndexOf(idx);
      if (pos >= 0) cartOrderQueue.splice(pos, 1);
    }
  }
  writeVsCart();
  updateCartUI();
  renderDrawerQty();
  renderCatalogGrid();
}

function updateCartUI() {
  let totalBags = 0, totalRials = 0;
  cartItemsEl.innerHTML = '';
  for (const [idx, q] of cartQty.entries()) {
    const p = products[idx];
    if (!p) continue;
    totalBags += q;
    totalRials += q * p.price_rials;
    const row = document.createElement('div');
    row.className = 'cart-item';
    row.innerHTML = `
      <div class="cart-item-info">
        <i class="cart-swatch swatch-${idx % 5}"></i>
        <div><strong>${cleanName(p)}</strong><span>${faNum(q * p.price_rials)} ریال</span></div>
      </div>
      <div class="cart-mini-step">
        <button type="button" data-d="-1" aria-label="کم کردن">−</button>
        <b>${faNum(q)}</b>
        <button type="button" data-d="1" aria-label="افزودن">+</button>
      </div>
    `;
    row.querySelector('[data-d="-1"]').addEventListener('click', () => adjustCart(idx, -1));
    row.querySelector('[data-d="1"]').addEventListener('click', () => adjustCart(idx, 1));
    cartItemsEl.appendChild(row);
  }
  if (totalBags === 0) {
    cartItemsEl.innerHTML = '<div class="cart-empty">هنوز کیسه‌ای انتخاب نکرده‌اید؛ روی یکی از ۵ کیسهٔ کنفی باز در حجره کلیک کنید.</div>';
  }
  cartBadge.textContent = faNum(totalBags);
  cartTotalEl.textContent = `${faNum(totalRials)} ریال`;
  if (catalogCartCount) catalogCartCount.textContent = faNum(totalBags);
  if (catalogFootTotal) catalogFootTotal.textContent = `${faNum(totalRials)} ریال`;

  syncOrderSacks3D();

  sackPinEls.forEach((pin, idx) => {
    const existing = pin.querySelector('em');
    const q = cartQty.get(idx) || 0;
    if (q > 0) {
      if (existing) existing.textContent = `${faNum(q)} کیسه`;
      else {
        const em = document.createElement('em');
        em.textContent = `${faNum(q)} کیسه`;
        pin.appendChild(em);
      }
    } else if (existing) {
      existing.remove();
    }
  });
  if (mobileRiceBar) {
    [...mobileRiceBar.children].forEach((chip, idx) => {
      const q = cartQty.get(idx) || 0;
      const b = chip.querySelector('b');
      if (q > 0) {
        if (b) b.textContent = faNum(q);
        else {
          const nb = document.createElement('b');
          nb.textContent = faNum(q);
          chip.appendChild(nb);
        }
      } else if (b) b.remove();
    });
  }
}

function openCatalogModal() {
  renderCatalogGrid();
  catalogModal.classList.remove('is-hidden');
  syncOrbitTouchMode();
}
function closeCatalogModal() {
  catalogModal.classList.add('is-hidden');
  syncOrbitTouchMode();
}
function renderCatalogGrid() {
  if (catalogControlsEl) catalogControlsEl.classList.remove('is-hidden');

  const q = catalogQuery.trim();
  let list = products.map((p, idx) => ({ p, idx }));
  if (catalogFilter === 'majlesi') {
    list = list.filter(({ p }) => p.category === 'majlesi' || p.category === 'premium');
  } else if (catalogFilter !== 'all') {
    list = list.filter(({ p }) => p.category === catalogFilter);
  }
  if (q) list = list.filter(({ p }) => `${p.name} ${p.region || ''} ${p.aroma || ''} ${p.texture || ''} ${p.note || ''}`.includes(q));
  if (catalogOrder === 'price-asc') list.sort((a, b) => a.p.price_rials - b.p.price_rials);
  else if (catalogOrder === 'price-desc') list.sort((a, b) => b.p.price_rials - a.p.price_rials);

  if (catalogResultCount) catalogResultCount.textContent = `${faNum(list.length)} رقم برنج`;

  catalogGrid.innerHTML = '';
  if (list.length === 0) {
    catalogGrid.innerHTML = '<div class="cart-empty">برنجی با این فیلتر پیدا نشد.</div>';
    return;
  }

  for (const { p, idx } of list) {
    const photos = getProductPhotos(idx);
    const inBag = cartQty.get(idx) || 0;
    const card = document.createElement('article');
    card.className = 'cat-card';
    card.innerHTML = `
      <div class="cat-card-media">
        <img src="${photos[0]}" alt="${cleanName(p)}" />
        <div class="grain-loupe" aria-hidden="true"></div>
        <span class="cat-region-pill">${p.region || 'برداشت مستقیم شمال'}</span>
        <button class="cat-toggle-grain" type="button">نمای نزدیک دانه</button>
      </div>
      <div class="cat-card-body">
        <div class="cat-card-head">
          <h3>${cleanName(p)}</h3>
        </div>
        <p class="cat-card-note">${p.note || FALLBACK_PRODUCTS[idx % 5].note}</p>
        <div class="cat-specs-row">
          <div class="cat-spec"><span>عطر</span><strong>${p.aroma || 'اصیل'}</strong></div>
          <div class="cat-spec"><span>قدکشیدن</span><strong>${p.elongation || 'ری عالی'}</strong></div>
          <div class="cat-spec"><span>بافت پخت</span><strong>${p.texture || 'یکدست'}</strong></div>
        </div>
        <div class="cat-card-foot">
          <div class="cat-price-col">
            <strong>${faNum(p.price_rials)} ریال</strong>
            <span>${p.pack || 'کیسه ۱۰ کیلویی'}</span>
          </div>
          <div class="cat-card-btns">
            ${idx < 5 ? '<button class="cat-3d-btn" type="button">نمای ۳D</button>' : ''}
            ${inBag > 0
              ? `<div class="cat-card-step"><button type="button" data-d="-1" aria-label="کم کردن">−</button><b>${faNum(inBag)} کیسه</b><button type="button" data-d="1" aria-label="افزودن">+</button></div>`
              : '<button class="cat-add-btn" type="button">افزودن به سبد</button>'}
          </div>
        </div>
      </div>
    `;
    const mediaEl = card.querySelector('.cat-card-media');
    const imgEl = mediaEl.querySelector('img');
    const loupeEl = mediaEl.querySelector('.grain-loupe');
    const cardLoupe = attachGrainLoupe(mediaEl, imgEl, loupeEl, 2.5);
    const toggleBtn = card.querySelector('.cat-toggle-grain');
    let showingGrain = false;
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      showingGrain = !showingGrain;
      imgEl.src = showingGrain ? photos[1] : photos[0];
      imgEl.onload = () => cardLoupe?.refresh();
      imgEl.classList.toggle('is-grain', showingGrain);
      toggleBtn.textContent = showingGrain ? 'نمای کیسه کنفی' : 'نمای نزدیک دانه';
    });
    const btn3d = card.querySelector('.cat-3d-btn');
    if (btn3d) {
      btn3d.addEventListener('click', () => {
        closeCatalogModal();
        if (!inShopInteractive) scrollToFraction(1.0, true);
        openProductDrawer(idx);
      });
    }
    const addBtn = card.querySelector('.cat-add-btn');
    if (addBtn) addBtn.addEventListener('click', () => adjustCart(idx, 1));
    const stepMinus = card.querySelector('.cat-card-step [data-d="-1"]');
    const stepPlus = card.querySelector('.cat-card-step [data-d="1"]');
    if (stepMinus) stepMinus.addEventListener('click', () => adjustCart(idx, -1));
    if (stepPlus) stepPlus.addEventListener('click', () => adjustCart(idx, 1));
    catalogGrid.appendChild(card);
  }
}

const projVec = new THREE.Vector3();
function updateSackPinsProjection() {
  if (!inShopInteractive || !manifest || !sackPinEls.length) {
    mobileRiceBar?.classList.add('is-hidden');
    return;
  }
  const modalClosed = catalogModal.classList.contains('is-hidden');
  const showPins = (activeCamStation === 'CAM_SACKS' || activeCamStation === 'CAM_INTERIOR') && modalClosed;
  sackPinsLayer.classList.toggle('is-hidden', !showPins);
  if (mobileRiceBar) {
    const showMobBar = isMobileView() && modalClosed && activeCamStation === 'CAM_SACKS' && activeProductIdx < 0 && cartDrawer.classList.contains('is-hidden');
    mobileRiceBar.classList.toggle('is-hidden', !showMobBar);
  }

  const w = window.innerWidth, h = window.innerHeight;
  const drawerLeftEdge = (!isMobileView() && (activeProductIdx >= 0 || !cartDrawer.classList.contains('is-hidden'))) ? Math.min(410, w * 0.28 + 30) : 0;
  const mobileBottomCut = (isMobileView() && activeProductIdx >= 0) ? h * 0.50 : h - 98;

  if (showPins) {
    manifest.hero_sack_slots.forEach((slot, idx) => {
      const pin = sackPinEls[idx];
      if (!pin) return;
      projVec.set(slot.pos[0], slot.pos[1] + 0.72, slot.pos[2]).project(camera);
      const sx = (projVec.x * 0.5 + 0.5) * w;
      const sy = (-projVec.y * 0.5 + 0.5) * h;
      const onScreen = projVec.z < 1 && sx > Math.max(36, drawerLeftEdge) && sx < w - 36 && sy > 62 && sy < mobileBottomCut;
      pin.style.display = onScreen ? 'flex' : 'none';
      if (onScreen) {
        pin.style.left = `${sx.toFixed(1)}px`;
        pin.style.top = `${sy.toFixed(1)}px`;
      }
    });
  }
}

drawerBackOverview.addEventListener('click', () => goToStation('CAM_SACKS'));
drawerClose.addEventListener('click', () => closeAllDrawers(true));
drawerPrev.addEventListener('click', () => openProductDrawer((activeProductIdx + 4) % 5));
drawerNext.addEventListener('click', () => openProductDrawer((activeProductIdx + 1) % 5));
cartClose.addEventListener('click', () => closeAllDrawers(false));
frameClose.addEventListener('click', () => closeAllDrawers(false));
drawerImg.addEventListener('click', () => { activeSlideIdx = (activeSlideIdx + 1) % 3; renderDrawerSlide(); });
drawerAdd.addEventListener('click', () => adjustCart(activeProductIdx, 1));
qtyPlus.addEventListener('click', () => adjustCart(activeProductIdx, 1));
qtyMinus.addEventListener('click', () => adjustCart(activeProductIdx, -1));
btnCart.addEventListener('click', () => {
  if (!inShopInteractive) scrollToFraction(1.0);
  setTimeout(openCartDrawer, inShopInteractive ? 0 : 450);
});
btnCatalog.addEventListener('click', openCatalogModal);
dockCatalog.addEventListener('click', openCatalogModal);
catalogClose.addEventListener('click', closeCatalogModal);
catalogReturn3d.addEventListener('click', closeCatalogModal);
catalogCartPill?.addEventListener('click', () => {
  closeCatalogModal();
  if (!inShopInteractive) scrollToFraction(1.0);
  setTimeout(openCartDrawer, inShopInteractive ? 0 : 400);
});
catalogSearch.addEventListener('input', (e) => { catalogQuery = e.target.value; renderCatalogGrid(); });
catalogSort.addEventListener('change', (e) => { catalogOrder = e.target.value; renderCatalogGrid(); });
catalogFilters.forEach((btn) => {
  btn.addEventListener('click', () => {
    catalogFilter = btn.dataset.filter;
    catalogFilters.forEach((b) => b.classList.toggle('is-on', b === btn));
    renderCatalogGrid();
  });
});

let touchStartX = 0, touchStartY = 0;
function bindSwipeNav(el, allowDownClose = false) {
  el.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });
  el.addEventListener('touchend', (e) => {
    if (!inShopInteractive || activeProductIdx < 0 || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (allowDownClose && dy > 64 && Math.abs(dy) > Math.abs(dx) * 1.4 && productDrawer.scrollTop <= 2) {
      goToStation('CAM_SACKS');
      return;
    }
    if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      openProductDrawer((activeProductIdx + (dx < 0 ? 1 : 4)) % 5);
    }
  }, { passive: true });
}
bindSwipeNav(productDrawer, true);
bindSwipeNav(canvas, false);

let pointerDownPos = { x: 0, y: 0 };
canvas.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
  manualCamGoal = null;
});

canvas.addEventListener('pointermove', (e) => {
  if (!inShopInteractive || !catalogModal.classList.contains('is-hidden')) {
    hoverTip.classList.add('is-hidden');
    return;
  }
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(clickableTargets.map((t) => t.mesh), false);
  if (hits.length > 0) {
    const target = clickableTargets.find((t) => t.mesh === hits[0].object);
    if (target) {
      canvas.style.cursor = 'pointer';
      if (target.kind !== 'sack' || sackPinsLayer.classList.contains('is-hidden')) {
        hoverTip.textContent = target.label;
        hoverTip.style.left = `${e.clientX}px`;
        hoverTip.style.top = `${e.clientY}px`;
        hoverTip.classList.remove('is-hidden');
      } else {
        hoverTip.classList.add('is-hidden');
      }
      hoveredSackIdx = target.kind === 'sack' ? target.index : -1;
      return;
    }
  }
  canvas.style.cursor = 'grab';
  hoverTip.classList.add('is-hidden');
  hoveredSackIdx = -1;
});

canvas.addEventListener('pointerup', (e) => {
  if (!inShopInteractive || !catalogModal.classList.contains('is-hidden')) return;
  if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 8) return;
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(clickableTargets.map((t) => t.mesh), false);
  if (hits.length > 0) {
    const target = clickableTargets.find((t) => t.mesh === hits[0].object);
    if (!target) return;
    if (target.kind === 'sack') openProductDrawer(target.index);
    else if (target.kind === 'frame') openStoryFrame(target.index);
    else if (target.kind === 'counter' || target.kind === 'outdoor_pallet') openCartDrawer();
  }
});

// ============================================================================
// 9. MAIN 60 FPS RENDER LOOP
// ============================================================================
const clock = new THREE.Clock();
const camPosTmp = new THREE.Vector3();
const camTgtTmp = new THREE.Vector3();

function applyViewportLayout(forceResize = false) {
  const isDesktop = window.innerWidth >= 860;
  const push = isDesktop ? menuPushCur : 0;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (forceResize || renderer.domElement.width !== Math.round(vw * renderer.getPixelRatio())) {
    canvas.style.left = '0px';
    canvas.style.right = '0px';
    canvas.style.width = '100vw';
    renderer.setSize(vw, vh, false);
  }
  const pushRatio = push / Math.max(1, vw);
  camera.fov = getResponsiveFov() + pushRatio * 4.5;
  camera.aspect = vw / Math.max(1, vh);
  if (push > 0.25) {
    // Re-center 3D scene smoothly into the left (vw - push) visible zone while keeping full 100vw canvas behind the unrolling vertical scroll!
    camera.setViewOffset(vw, vh, push * 0.5, 0, vw, vh);
  } else {
    camera.clearViewOffset();
  }
  camera.updateProjectionMatrix();

  if (isDesktop) {
    if (chapterRail) {
      chapterRail.style.transition = 'opacity 0.4s ease';
      chapterRail.style.right = `${(push + 20).toFixed(2)}px`;
    }
    const centerPx = `${((vw - push) * 0.5).toFixed(2)}px`;
    if (scrollPrompt) scrollPrompt.style.left = centerPx;
    if (shopDock) shopDock.style.left = centerPx;
    if (shopGuide) shopGuide.style.left = centerPx;
  } else {
    if (chapterRail) { chapterRail.style.transition = ''; chapterRail.style.right = ''; }
    if (scrollPrompt) scrollPrompt.style.left = '';
    if (shopDock) shopDock.style.left = '';
    if (shopGuide) shopGuide.style.left = '';
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;

  // Fluidly animate the Kanduj crest & wordmark completion from 0% -> 100% before dissolving curtain
  if (!loaderDismissed) {
    const rate = loaderWorldReady ? 5.2 : 3.2;
    loaderVisualPct += (loaderTargetPct - loaderVisualPct) * Math.min(1, dt * rate);
    if (loaderWorldReady && loaderVisualPct >= 99.2) {
      loaderVisualPct = 100;
      paintLoaderProgress(100);
      loaderDismissed = true;
      setTimeout(() => loaderEl?.classList.add('is-done'), 280);
    } else {
      paintLoaderProgress(loaderVisualPct);
    }
  }

  // Frame-locked velvety ease-in-out glide for BOTH sidebar & 3D WebGL viewport (0px gap!)
  if (menuPushAnim) {
    const t = Math.min(1, (performance.now() - menuPushAnim.start) / menuPushAnim.duration);
    const sine = 0.5 - 0.5 * Math.cos(Math.PI * t);
    const decel = 1 - Math.pow(1 - t, 2.5);
    const eased = t >= 1 ? 1 : (0.55 * sine + 0.45 * decel);
    menuPushCur = menuPushAnim.from + (menuPushAnim.to - menuPushAnim.from) * eased;
    if (t >= 1) {
      menuPushCur = menuPushAnim.to;
      menuPushAnim = null;
    }
    applyViewportLayout();
  }

  if (!inShopInteractive && heldKeys.size > 0 && catalogModal.classList.contains('is-hidden')) {
    const goFwd = heldKeys.has('ArrowUp') || heldKeys.has('ArrowRight') || heldKeys.has('PageUp');
    const goBack = heldKeys.has('ArrowDown') || heldKeys.has('ArrowLeft') || heldKeys.has('PageDown');
    const dir = (goFwd ? 1 : 0) - (goBack ? 1 : 0);
    if (dir !== 0) {
      const nextFrac = clamp01(scrollTarget + dir * dt * 0.20);
      const maxY = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const nextTop = Math.round(nextFrac * maxY);
      wheelTargetY = nextTop;
      window.scrollTo({ top: nextTop, behavior: 'auto' });
      scrollTarget = nextFrac;
    }
  }

  scrollSmooth = THREE.MathUtils.lerp(scrollSmooth, scrollTarget, Math.min(1, dt * 4.4));
  updateAtmosphere(scrollSmooth);
  updateStoryChoreography(scrollSmooth);
  updateBabolRain(dt);

  for (const grp of instancedTreeGroups) {
    const { barkInst, leafInst, entries } = grp;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const swayZ = Math.sin(elapsed * 0.72 + e.phase) * 0.010;
      const swayX = Math.cos(elapsed * 0.56 + e.phase * 1.3) * 0.005;
      _treeDummy.position.set(e.x, e.y, e.z);
      _treeDummy.rotation.set(swayX, e.rotY, swayZ);
      _treeDummy.scale.set(e.sx, e.sy, e.sz);
      _treeDummy.updateMatrix();
      barkInst.setMatrixAt(i, _treeDummy.matrix);
      leafInst.setMatrixAt(i, _treeDummy.matrix);
    }
    barkInst.instanceMatrix.needsUpdate = true;
    leafInst.instanceMatrix.needsUpdate = true;
  }

  for (const item of orderSackPool) {
    if (Math.abs(item.obj.position.y - item.targetY) > 0.002) {
      item.obj.position.y = THREE.MathUtils.lerp(item.obj.position.y, item.targetY, Math.min(1, dt * 11));
    }
  }

  motes.position.y = Math.sin(elapsed * 0.45) * 0.12;
  motes.position.x = Math.cos(elapsed * 0.30) * 0.20;

  heroScoops.forEach((sc, idx) => {
    if (!sc) return;
    const lifted = (idx === hoveredSackIdx || idx === activeProductIdx) ? 1 : 0;
    sc.position.y = THREE.MathUtils.lerp(sc.position.y, sc.userData.baseY + lifted * 0.065, Math.min(1, dt * 8));
    sc.rotation.x = THREE.MathUtils.lerp(sc.rotation.x, sc.userData.baseRotX - lifted * 0.24, Math.min(1, dt * 8));
  });

  for (let r = 0; r < 5; r++) {
    const activeCount = Math.min(5, cartQty.get(r) || 0);
    for (let c = 0; c < 5; c++) {
      const bead = abacusBeads[r][c];
      if (!bead) continue;
      const targetX = c < activeCount ? (-0.175 + c * 0.038) : bead.userData.baseX;
      bead.position.x = THREE.MathUtils.lerp(bead.position.x, targetX, Math.min(1, dt * 7.5));
    }
  }

  if (!inShopInteractive) {
    sampleCameraSpline(scrollSmooth, camPosTmp, camTgtTmp);
    camera.position.lerp(camPosTmp, Math.min(1, dt * 6.0));
    controls.target.lerp(camTgtTmp, Math.min(1, dt * 6.0));
    camera.lookAt(controls.target);
  } else {
    if (manualCamGoal) {
      camera.position.lerp(manualCamGoal.pos, Math.min(1, dt * 4.8));
      controls.target.lerp(manualCamGoal.tgt, Math.min(1, dt * 4.8));
      if (camera.position.distanceTo(manualCamGoal.pos) < 0.03 && controls.target.distanceTo(manualCamGoal.tgt) < 0.03) {
        manualCamGoal = null;
      }
    }
    controls.update();

    const isExteriorStation = (activeCamStation === 'CAM_STOREFRONT' || activeCamStation === 'CAM_OUTDOOR_STACK');
    if (isExteriorStation) {
      camera.position.x = Math.max(-5.2, Math.min(5.2, camera.position.x));
      camera.position.y = Math.max(1.05, Math.min(4.2, camera.position.y));
      camera.position.z = Math.max(-49.2, Math.min(-38.0, camera.position.z));
    } else {
      camera.position.x = Math.max(-1.55, Math.min(2.82, camera.position.x));
      camera.position.y = Math.max(1.05, Math.min(3.02, camera.position.y));
      camera.position.z = Math.max(-58.35, Math.min(-52.10, camera.position.z));
    }

    if (activeProductIdx >= 0 && !manualCamGoal && camera.position.distanceTo(controls.target) > focusedCamDist + 1.25) {
      goToStation('CAM_SACKS');
    }
    updateSackPinsProjection();
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  syncMenuCardHeightVar();
  menuPushTarget = computeMenuPushTarget();
  menuPushCur = menuPushTarget;
  menuPushAnim = null;
  applyViewportLayout(true);
});

initWorld().catch((err) => {
  console.error(err);
  if (loaderStatus) {
    loaderStatus.classList.remove('is-hidden');
    loaderStatus.textContent = 'خطا در بارگذاری صحنهٔ سه‌بعدی: ' + err.message;
  }
});
applyViewportLayout(true);
animate();
